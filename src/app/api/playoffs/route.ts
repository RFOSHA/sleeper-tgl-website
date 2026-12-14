import { NextRequest, NextResponse } from "next/server";
import {
  LEAGUES,
  type LineupSlot,
  MANUAL_FIELD,
  MANUAL_FIELD_IS_SEED_ORDER,
  PLAYOFF_ROUNDS,
  REGULAR_SEASON_END_WEEK,
  type EntryStatus,
  type PlayoffEntry,
  type PlayoffRound,
} from "@/lib/playoffs";

export const revalidate = 900; // 15 minutes

type SleeperRoster = { roster_id: number; owner_id: string };
type SleeperUser = {
  user_id: string;
  display_name: string;
  metadata?: { team_name?: string };
};
type SleeperMatchup = {
  roster_id: number;
  points: number;
  starters?: string[] | null;
  players_points?: Record<string, number> | null;
};

type SleeperProjection = {
  player_id: string;
  game_id?: string | null;
  team?: string | null;
  opponent?: string | null;
  stats?: Record<string, number> | null;
  player?: {
    first_name?: string | null;
    last_name?: string | null;
    position?: string | null;
    injury_status?: string | null;
  } | null;
};

type SleeperGame = { game_id: string; status: string };

type Lineup = { starters: string[]; playerPoints: Record<string, number> };

type Manager = { manager: string; sl: string; leagueId: string };

function get(url: string) {
  return fetch(url, { next: { revalidate } }).then((r) => (r.ok ? r.json() : null));
}

// Next's data cache rejects anything over 2MB and the projections payload is
// ~2.8MB, so it would be refetched on every request. Keep it in process with
// the same 15 minute lifetime instead.
const bigCache = new Map<string, { at: number; data: unknown }>();

async function getBig(url: string) {
  const hit = bigCache.get(url);
  if (hit && Date.now() - hit.at < revalidate * 1000) return hit.data;
  const data = await fetch(url, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null));
  if (data) bigCache.set(url, { at: Date.now(), data });
  return data;
}

export async function GET(req: NextRequest) {
  // Optional preview: map the four playoff rounds onto already-played weeks so
  // the finished-state UI can be seen before Week 14 kicks off.
  // e.g. /api/playoffs?preview=10,11,12,13
  const previewParam = req.nextUrl.searchParams.get("preview");
  const previewWeeks = previewParam
    ? previewParam.split(",").map((w) => parseInt(w.trim(), 10)).filter(Boolean)
    : null;

  const state = await get("https://api.sleeper.app/v1/state/nfl");
  const season: string = state?.season ?? "";
  const currentWeek: number = state?.week ?? 1;

  const rounds = PLAYOFF_ROUNDS.map((r, i) => ({
    ...r,
    week: previewWeeks?.[i] ?? r.week,
  }));

  // ---- roster -> manager for every league -------------------------------
  const rosterKey = new Map<string, Manager>(); // `${leagueId}:${rosterId}`
  const starterSlots = new Map<string, string[]>(); // leagueId -> starting slots
  // Lets MANUAL_FIELD be written with either a display name or a team name.
  const alias = new Map<string, string>(); // normalized name -> display name
  const norm = (s: string) => s.trim().toLowerCase();

  await Promise.all(
    Object.entries(LEAGUES).map(async ([leagueId, sl]) => {
      const [rosters, users, league] = await Promise.all([
        get(`https://api.sleeper.app/v1/league/${leagueId}/rosters`),
        get(`https://api.sleeper.app/v1/league/${leagueId}/users`),
        get(`https://api.sleeper.app/v1/league/${leagueId}`),
      ]);
      if (!rosters || !users) return;
      const positions: string[] = Array.isArray(league?.roster_positions)
        ? league.roster_positions.filter((p: string) => p !== "BN")
        : [];
      starterSlots.set(leagueId, positions);
      const names = Object.fromEntries(
        (users as SleeperUser[]).map((u) => [u.user_id, u.display_name])
      );
      for (const u of users as SleeperUser[]) {
        alias.set(norm(u.display_name), u.display_name);
        const team = u.metadata?.team_name;
        // A display name always wins over somebody else's team name.
        if (team && !alias.has(norm(team))) alias.set(norm(team), u.display_name);
      }
      for (const r of rosters as SleeperRoster[]) {
        rosterKey.set(`${leagueId}:${r.roster_id}`, {
          manager: names[r.owner_id] ?? `Roster ${r.roster_id}`,
          sl,
          leagueId,
        });
      }
    })
  );

  const slOf = new Map<string, string>();
  const leagueOf = new Map<string, string>();
  for (const who of rosterKey.values()) {
    slOf.set(who.manager, who.sl);
    leagueOf.set(who.manager, who.leagueId);
  }

  // ---- every week we need, fetched once ---------------------------------
  const seedingWeeks = Array.from({ length: REGULAR_SEASON_END_WEEK }, (_, i) => i + 1);
  const neededWeeks = Array.from(
    new Set([...seedingWeeks, ...rounds.map((r) => r.week)])
  ).filter((w) => w <= currentWeek);

  // weekPoints[week][manager] = points, weekStarters[week][manager] = player ids
  const weekPoints = new Map<number, Map<string, number>>();
  const weekStarters = new Map<number, Map<string, Lineup>>();
  await Promise.all(
    neededWeeks.flatMap((week) =>
      Object.keys(LEAGUES).map(async (leagueId) => {
        const matchups: SleeperMatchup[] | null = await get(
          `https://api.sleeper.app/v1/league/${leagueId}/matchups/${week}`
        );
        if (!matchups) return;
        if (!weekPoints.has(week)) weekPoints.set(week, new Map());
        if (!weekStarters.has(week)) weekStarters.set(week, new Map());
        const bucket = weekPoints.get(week)!;
        const lineups = weekStarters.get(week)!;
        for (const m of matchups) {
          const who = rosterKey.get(`${leagueId}:${m.roster_id}`);
          if (!who) continue;
          bucket.set(who.manager, m.points ?? 0);
          lineups.set(who.manager, {
            // "0" is Sleeper's empty-slot placeholder.
            starters: (m.starters ?? []).filter((id) => id && id !== "0"),
            playerPoints: m.players_points ?? {},
          });
        }
      })
    )
  );

  // ---- projected finals for the weeks we can see lineups for --------------
  // Every SL is full PPR, so Sleeper's own pts_ppr projection is the right
  // number. Once a player's NFL game is final their actual score replaces the
  // projection, so this converges on the real total as the week plays out.
  // Capped at the two most recent round weeks to keep the fetch small.
  const projWeeks = [...new Set(rounds.map((r) => r.week))]
    .filter((w) => neededWeeks.includes(w))
    .sort((a, b) => a - b)
    .slice(-2);

  const POSITIONS = ["QB", "RB", "WR", "TE", "K", "DEF"]
    .map((p) => `position[]=${p}`)
    .join("&");

  // weekProjected[week][manager] = projected points for their starting lineup
  const weekProjected = new Map<number, Map<string, number>>();
  // How much of each lineup is already decided, for the UI.
  const weekLocked = new Map<number, Map<string, { locked: number; total: number }>>();
  // Player-by-player breakdown behind each manager's number.
  const weekLineups = new Map<number, Map<string, LineupSlot[]>>();
  // True once every NFL game that week is final.
  const weekAllFinal = new Map<number, boolean>();

  await Promise.all(
    projWeeks.map(async (week) => {
      const [rows, games] = await Promise.all([
        getBig(
          `https://api.sleeper.app/projections/nfl/${season}/${week}?season_type=regular&${POSITIONS}`
        ) as Promise<SleeperProjection[] | null>,
        get(
          `https://api.sleeper.app/scores/nfl/regular/${season}/${week}`
        ) as Promise<SleeperGame[] | null>,
      ]);
      if (!rows || !Array.isArray(rows)) return;

      // game_id -> that NFL game's status
      const gameState = new Map<string, string>();
      if (Array.isArray(games) && games.length > 0) {
        for (const g of games) gameState.set(String(g.game_id), g.status);
        weekAllFinal.set(
          week,
          games.every((g) => g.status === "complete")
        );
      }

      const byPlayer = new Map<
        string,
        {
          pts: number;
          gameId: string | null;
          name: string;
          position: string;
          team: string;
          opponent: string | null;
          injury: string | null;
        }
      >();
      for (const row of rows) {
        const pts = row.stats?.pts_ppr;
        if (typeof pts !== "number") continue;
        const first = row.player?.first_name ?? "";
        const last = row.player?.last_name ?? "";
        byPlayer.set(String(row.player_id), {
          pts,
          gameId: row.game_id ? String(row.game_id) : null,
          name: `${first} ${last}`.trim() || String(row.player_id),
          position: row.player?.position ?? "",
          team: row.team ?? "",
          opponent: row.opponent ?? null,
          injury: row.player?.injury_status ?? null,
        });
      }

      const bucket = new Map<string, number>();
      const lockBucket = new Map<string, { locked: number; total: number }>();
      const lineupBucket = new Map<string, LineupSlot[]>();

      for (const [manager, lineup] of weekStarters.get(week) ?? []) {
        const slots = starterSlots.get(leagueOf.get(manager) ?? "") ?? [];
        let total = 0;
        let locked = 0;
        const detail: LineupSlot[] = [];

        lineup.starters.forEach((pid, i) => {
          const actual = lineup.playerPoints[pid] ?? 0;
          const row = byPlayer.get(pid);
          // No projection row (bye, inactive, unlisted) -> all we know is what
          // they actually scored. A finished game locks the real number in;
          // anything else - not started or still playing - keeps the projection.
          const state = row?.gameId ? gameState.get(row.gameId) ?? "unknown" : "unknown";
          const isFinal = !row || state === "complete";
          total += isFinal ? actual : row.pts;
          if (isFinal) locked += 1;

          detail.push({
            slot: slots[i] ?? "FLEX",
            playerId: pid,
            name: row?.name ?? pid,
            position: row?.position ?? "",
            team: row?.team ?? "",
            opponent: row?.opponent ?? null,
            injury: row?.injury ?? null,
            points: +actual.toFixed(2),
            projected: row ? +row.pts.toFixed(2) : null,
            counted: +(isFinal ? actual : row.pts).toFixed(2),
            gameState:
              state === "complete"
                ? "final"
                : state === "in_game"
                ? "in_game"
                : state === "pre_game"
                ? "pre_game"
                : "unknown",
          });
        });

        bucket.set(manager, +total.toFixed(2));
        lockBucket.set(manager, { locked, total: lineup.starters.length });
        lineupBucket.set(manager, detail);
      }

      weekProjected.set(week, bucket);
      weekLocked.set(week, lockBucket);
      weekLineups.set(week, lineupBucket);
    })
  );

  // ---- seed the field ----------------------------------------------------
  const fieldSize = rounds[0].field;
  let seeds: string[];
  let fieldSource: "auto" | "manual" = "auto";

  const unmatched: string[] = [];

  const seasonTotals = new Map<string, number>();
  for (const week of seedingWeeks) {
    for (const [manager, pts] of weekPoints.get(week) ?? []) {
      seasonTotals.set(manager, (seasonTotals.get(manager) ?? 0) + pts);
    }
  }

  if (MANUAL_FIELD.length > 0) {
    fieldSource = "manual";
    seeds = [];
    for (const name of MANUAL_FIELD.slice(0, fieldSize)) {
      const resolved = alias.get(norm(name));
      if (resolved) seeds.push(resolved);
      else unmatched.push(name);
    }
    // The list is the membership; unless it is declared to be seed order,
    // rank it the way the rest of the site ranks - regular-season points.
    if (!MANUAL_FIELD_IS_SEED_ORDER) {
      seeds.sort((a, b) => (seasonTotals.get(b) ?? 0) - (seasonTotals.get(a) ?? 0));
    }
  } else {
    seeds = [...seasonTotals.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, fieldSize)
      .map(([manager]) => manager);
  }

  const seedOf = new Map(seeds.map((m, i) => [m, i + 1]));

  // ---- walk the ladder ---------------------------------------------------
  const out: PlayoffRound[] = [];
  let field = seeds;
  let champion: string | null = null;

  for (const round of rounds) {
    const state: PlayoffRound["state"] =
      round.week < currentWeek ? "complete" : round.week === currentWeek ? "live" : "upcoming";

    const pts = weekPoints.get(round.week);
    const proj = weekProjected.get(round.week);
    const locks = weekLocked.get(round.week);
    const lineups = weekLineups.get(round.week);

    const scored = field.map((manager) => {
      const lock = locks?.get(manager);
      return {
        manager,
        sl: slOf.get(manager) ?? "—",
        seed: seedOf.get(manager) ?? 0,
        points: pts?.get(manager) ?? 0,
        projected: proj?.get(manager) ?? null,
        startersFinal: lock?.locked ?? null,
        startersTotal: lock?.total ?? null,
        lineup: lineups?.get(manager) ?? null,
      };
    });

    // A week that is "live" but has no points yet has not kicked off, so treat
    // it the same as upcoming rather than inventing a cut line at 0-0.
    const anyPoints = scored.some((e) => e.points > 0);
    const shown: PlayoffRound["state"] = state === "live" && !anyPoints ? "upcoming" : state;

    // The order only stops being provisional once every game that week is done.
    // A past week is settled whether or not we fetched its scores.
    const finalized = state === "complete" || weekAllFinal.get(round.week) === true;

    // Before kickoff keep seed order; once there are points, rank by them.
    if (shown === "upcoming") {
      scored.sort((a, b) => a.seed - b.seed);
    } else {
      scored.sort((a, b) => b.points - a.points || a.seed - b.seed);
    }

    const entries: PlayoffEntry[] = scored.map((e, i) => {
      const rank = i + 1;
      let status: EntryStatus;
      if (shown === "upcoming") {
        status = "awaiting";
      } else if (finalized) {
        status = rank <= round.advances ? "advanced" : "eliminated";
      } else if (rank < round.advances) {
        status = "advancing";
      } else if (rank === round.advances) {
        status = "last_in";
      } else if (rank === round.advances + 1) {
        status = "first_out";
      } else {
        status = "currently_eliminated";
      }
      return { ...e, rank, status };
    });

    out.push({ ...round, state: shown, finalized, entries });

    // Only a finished round narrows the field for the next one.
    if (state === "complete") {
      field = entries.slice(0, round.advances).map((e) => e.manager);
      if (round === rounds[rounds.length - 1]) champion = entries[0]?.manager ?? null;
    } else {
      field = [];
    }
  }

  return NextResponse.json({
    season,
    currentWeek,
    seedingThroughWeek: REGULAR_SEASON_END_WEEK,
    fieldSource,
    unmatched,
    rounds: out,
    champion,
    updatedAt: new Date().toISOString(),
  });
}
