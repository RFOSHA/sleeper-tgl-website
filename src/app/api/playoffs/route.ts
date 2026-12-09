import { NextRequest, NextResponse } from "next/server";
import {
  LEAGUES,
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
type SleeperMatchup = { roster_id: number; points: number };

type Manager = { manager: string; sl: string };

function get(url: string) {
  return fetch(url, { next: { revalidate } }).then((r) => (r.ok ? r.json() : null));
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
  // Lets MANUAL_FIELD be written with either a display name or a team name.
  const alias = new Map<string, string>(); // normalized name -> display name
  const norm = (s: string) => s.trim().toLowerCase();

  await Promise.all(
    Object.entries(LEAGUES).map(async ([leagueId, sl]) => {
      const [rosters, users] = await Promise.all([
        get(`https://api.sleeper.app/v1/league/${leagueId}/rosters`),
        get(`https://api.sleeper.app/v1/league/${leagueId}/users`),
      ]);
      if (!rosters || !users) return;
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
        });
      }
    })
  );

  // ---- every week we need, fetched once ---------------------------------
  const seedingWeeks = Array.from({ length: REGULAR_SEASON_END_WEEK }, (_, i) => i + 1);
  const neededWeeks = Array.from(
    new Set([...seedingWeeks, ...rounds.map((r) => r.week)])
  ).filter((w) => w <= currentWeek);

  // weekPoints[week][manager] = points
  const weekPoints = new Map<number, Map<string, number>>();
  await Promise.all(
    neededWeeks.flatMap((week) =>
      Object.keys(LEAGUES).map(async (leagueId) => {
        const matchups: SleeperMatchup[] | null = await get(
          `https://api.sleeper.app/v1/league/${leagueId}/matchups/${week}`
        );
        if (!matchups) return;
        if (!weekPoints.has(week)) weekPoints.set(week, new Map());
        const bucket = weekPoints.get(week)!;
        for (const m of matchups) {
          const who = rosterKey.get(`${leagueId}:${m.roster_id}`);
          if (who) bucket.set(who.manager, m.points ?? 0);
        }
      })
    )
  );

  const slOf = new Map<string, string>();
  for (const who of rosterKey.values()) slOf.set(who.manager, who.sl);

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

    const scored = field.map((manager) => ({
      manager,
      sl: slOf.get(manager) ?? "—",
      seed: seedOf.get(manager) ?? 0,
      points: pts?.get(manager) ?? 0,
    }));

    // A week that is "live" but has no points yet has not kicked off, so treat
    // it the same as upcoming rather than inventing a cut line at 0-0.
    const anyPoints = scored.some((e) => e.points > 0);
    const shown: PlayoffRound["state"] = state === "live" && !anyPoints ? "upcoming" : state;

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
      } else if (shown === "complete") {
        status = rank <= round.advances ? "advanced" : "eliminated";
      } else if (rank < round.advances) {
        status = "advancing";
      } else if (rank === round.advances) {
        status = "last_in";
      } else if (rank === round.advances + 1) {
        status = "first_out";
      } else {
        status = "eliminated";
      }
      return { ...e, rank, status };
    });

    out.push({ ...round, state: shown, entries });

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
