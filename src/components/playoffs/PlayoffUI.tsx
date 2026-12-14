"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  STATUS_LABEL,
  type EntryStatus,
  type LineupSlot,
  type PlayoffEntry,
  type PlayoffRound,
} from "@/lib/playoffs";

// ============================================================
// SUB NAV
// ============================================================

export function PlayoffSubNav({ active }: { active: string }) {
  const links = [
    { href: "/playoffs/live", label: "Live Standings" },
    { href: "/playoffs/path", label: "Road to the Title" },
    { href: "/playoffs", label: "Classic View" },
  ];
  return (
    <div className="flex flex-wrap justify-center gap-2 mb-8">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            active === l.href
              ? "bg-amber-400 text-gray-950"
              : "bg-gray-900 text-gray-400 border border-gray-800 hover:text-white hover:border-gray-700"
          }`}
        >
          {l.label}
        </Link>
      ))}
    </div>
  );
}

// ============================================================
// STATUS CHROME
// ============================================================

const STATUS_STYLE: Record<EntryStatus, string> = {
  advancing: "bg-emerald-500/15 text-emerald-400",
  advanced: "bg-emerald-500/15 text-emerald-400",
  last_in: "bg-amber-500/20 text-amber-300",
  first_out: "bg-red-500/20 text-red-300",
  currently_eliminated: "bg-red-500/10 text-red-400",
  eliminated: "bg-red-500/10 text-red-400",
  awaiting: "bg-gray-700/40 text-gray-400",
};

const STATUS_ICON: Record<EntryStatus, string> = {
  advancing: "✔",
  advanced: "✔",
  last_in: "⚠",
  first_out: "!",
  currently_eliminated: "✕",
  eliminated: "✕",
  awaiting: "•",
};

const ROW_TINT: Record<EntryStatus, string> = {
  advancing: "bg-emerald-500/5",
  advanced: "bg-emerald-500/5",
  last_in: "bg-amber-500/10 ring-1 ring-inset ring-amber-500/40",
  first_out: "bg-red-500/10 ring-1 ring-inset ring-red-500/40",
  currently_eliminated: "bg-red-500/[0.03]",
  eliminated: "bg-red-500/[0.03]",
  awaiting: "",
};

const STATUS_LABEL_SHORT: Record<EntryStatus, string> = {
  advancing: "IN NOW",
  currently_eliminated: "OUT NOW",
  last_in: "LAST IN",
  first_out: "FIRST OUT",
  advanced: "IN",
  eliminated: "OUT",
  awaiting: "AWAITING",
};

export function StatusPill({ status, short }: { status: EntryStatus; short?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide whitespace-nowrap ${STATUS_STYLE[status]}`}
    >
      <span aria-hidden>{STATUS_ICON[status]}</span>
      {short ? STATUS_LABEL_SHORT[status] : STATUS_LABEL[status]}
    </span>
  );
}

export function SlBadge({ sl }: { sl: string }) {
  return (
    <span className="px-2 py-0.5 rounded-md bg-gray-800 text-gray-300 text-xs font-semibold">
      {sl}
    </span>
  );
}

// ============================================================
// STAGE TRACKER — the road to the championship
// ============================================================

export function StageTracker({
  rounds,
  champion,
}: {
  rounds: PlayoffRound[];
  champion: string | null;
}) {
  // Whichever round is live, or failing that the next one still to be played.
  const liveIdx = rounds.findIndex((r) => r.state === "live");
  const nextIdx = rounds.findIndex((r) => r.state !== "complete");
  const activeIdx = liveIdx >= 0 ? liveIdx : nextIdx;

  const stages = [
    ...rounds.map((r, i) => ({
      week: `Week ${r.week}`,
      name: r.name,
      count: r.field,
      unit: r.field === 1 ? "team" : "teams",
      done: r.state === "complete",
      active: i === activeIdx,
      tag: liveIdx >= 0 && i === liveIdx ? "LIVE" : i === activeIdx ? "NEXT UP" : null,
      champ: false,
    })),
    {
      week: "Champion",
      name: "",
      count: 1,
      unit: "winner",
      done: !!champion,
      active: false,
      tag: null,
      champ: true,
    },
  ];

  return (
    <div className="sm:overflow-x-auto pt-3 pb-2 mb-8">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:items-stretch sm:w-max sm:mx-auto">
      {stages.map((s, i) => {
        // The trophy only lights up once somebody has actually won it.
        const gold = s.champ ? !!champion : s.active;
        return (
          // `contents` lets the card itself be the grid item on phones.
          <div key={i} className="contents sm:flex sm:items-stretch sm:gap-2 sm:shrink-0">
            <div
              className={`relative rounded-xl border px-3 py-4 sm:px-5 sm:min-w-[168px] flex flex-col items-center text-center transition ${
                s.champ ? "col-span-2 sm:col-span-1" : ""
              } ${
                gold
                  ? "border-amber-400 bg-amber-400/10 shadow-[0_0_24px_-6px] shadow-amber-500/50"
                  : s.done
                  ? "border-gray-700 bg-gray-900"
                  : "border-gray-800 bg-gray-900/40"
              }`}
            >
              {s.tag && (
                <span
                  className={`absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[9px] font-bold tracking-widest ${
                    s.tag === "LIVE"
                      ? "bg-emerald-500 text-gray-950"
                      : "bg-amber-400 text-gray-950"
                  }`}
                >
                  {s.tag}
                </span>
              )}

              <div
                className={`text-sm font-bold tracking-wide ${
                  gold ? "text-amber-300" : s.done ? "text-white" : "text-gray-400"
                }`}
              >
                {s.champ ? "🏆 CHAMPION" : s.week}
              </div>
              {s.name && <div className="text-xs text-gray-400 mt-0.5">{s.name}</div>}

              <div className="my-3 flex flex-wrap justify-center gap-1 max-w-[120px]">
                {Array.from({ length: s.count }).map((_, d) => (
                  <span
                    key={d}
                    className={`w-2.5 h-2.5 rounded-full ${
                      gold ? "bg-amber-400" : s.done ? "bg-gray-400" : "bg-gray-700"
                    }`}
                  />
                ))}
              </div>

              <div
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  gold ? "bg-amber-400/20 text-amber-300" : "bg-gray-800 text-gray-400"
                }`}
              >
                {s.champ ? champion ?? "TBD" : `${s.count} ${s.unit}`}
              </div>
            </div>

            {i < stages.length - 1 && (
              <div className="hidden sm:flex items-center text-gray-600 text-xl">›</div>
            )}
          </div>
        );
      })}
      </div>
    </div>
  );
}

// ============================================================
// STANDINGS TABLE
// ============================================================

// Phones get rank / manager / points; SL and status fold into the manager cell.
// Phones: rank / manager / points. sm: PROJ and STATUS join. lg: SL gets its
// own column too (xl) - below that it rides under the manager's name so long names
// such as PeakedInHighSkool are not truncated.
const GRID =
  "grid grid-cols-[1.75rem_1fr_auto] sm:grid-cols-[2.5rem_1fr_4.75rem_4.75rem_11.25rem] xl:grid-cols-[2.5rem_1fr_3.5rem_5rem_5rem_11.25rem] gap-2 items-center";

function RailLabel({
  text,
  shortText,
  tone,
}: {
  text: string;
  shortText: string;
  tone: "green" | "red";
}) {
  return (
    <div
      className={`w-6 sm:w-9 shrink-0 flex items-center justify-center ${
        tone === "green" ? "bg-emerald-800/70" : "bg-red-900/70"
      }`}
    >
      <span className="[writing-mode:vertical-rl] rotate-180 text-[9px] sm:text-[10px] font-bold tracking-widest text-white/90 py-3">
        <span className="sm:hidden">{shortText}</span>
        <span className="hidden sm:inline">{text}</span>
      </span>
    </div>
  );
}

function Row({ entry, onOpen }: { entry: PlayoffEntry; onOpen: () => void }) {
  // Once every starter's game is over the projection IS the score.
  const settled =
    entry.startersTotal !== null && entry.startersFinal === entry.startersTotal;
  const lockLabel =
    entry.startersTotal === null
      ? undefined
      : `${entry.startersFinal} of ${entry.startersTotal} starters finished`;
  const hasLineup = !!entry.lineup?.length;

  return (
    <div
      className={`${GRID} px-2 sm:px-4 py-2.5 border-b border-gray-800/80 ${
        ROW_TINT[entry.status]
      }`}
    >
      <div className="text-gray-400 font-semibold tabular-nums text-sm sm:text-base">
        {entry.rank}
      </div>
      <div className="min-w-0">
        {hasLineup ? (
          <button
            onClick={onOpen}
            title={`${entry.manager} — see lineup`}
            className="block w-full text-left font-medium truncate text-sm sm:text-base hover:text-amber-300 hover:underline decoration-dotted underline-offset-2 transition"
          >
            {entry.manager}
          </button>
        ) : (
          <div className="font-medium truncate text-sm sm:text-base" title={entry.manager}>
            {entry.manager}
          </div>
        )}
        <div className="xl:hidden mt-1 flex items-center gap-1.5">
          <SlBadge sl={entry.sl} />
          <span className="sm:hidden">
            <StatusPill status={entry.status} short />
          </span>
        </div>
      </div>
      <div className="hidden xl:block">
        <SlBadge sl={entry.sl} />
      </div>
      <div className="text-right pr-1 sm:pr-2">
        <div className="font-bold tabular-nums text-sm sm:text-base">
          {entry.points.toFixed(2)}
        </div>
        {/* Phones have no room for a PROJ column, so it tucks under the score. */}
        <div className="sm:hidden text-[11px] text-gray-500 tabular-nums">
          {entry.projected === null ? "—" : `proj ${entry.projected.toFixed(2)}`}
        </div>
      </div>
      <div
        className={`hidden sm:block tabular-nums text-right pr-2 leading-tight ${
          settled ? "text-gray-600" : "text-gray-300"
        }`}
        title={lockLabel}
      >
        <div className="font-semibold">
          {entry.projected === null ? "—" : entry.projected.toFixed(2)}
        </div>
        {entry.startersTotal ? (
          <div className="text-[10px] font-normal text-gray-500">
            {settled ? "final" : `${entry.startersFinal}/${entry.startersTotal} in`}
          </div>
        ) : null}
      </div>
      <div className="hidden sm:block">
        <StatusPill status={entry.status} />
      </div>
    </div>
  );
}

const GAME_STATE_LABEL: Record<LineupSlot["gameState"], string> = {
  final: "FINAL",
  in_game: "PLAYING",
  pre_game: "YET TO PLAY",
  unknown: "—",
};

const GAME_STATE_STYLE: Record<LineupSlot["gameState"], string> = {
  final: "bg-gray-700/50 text-gray-300",
  in_game: "bg-emerald-500/20 text-emerald-300",
  pre_game: "bg-amber-500/20 text-amber-300",
  unknown: "bg-gray-800 text-gray-500",
};

export function LineupModal({
  entry,
  round,
  onClose,
}: {
  entry: PlayoffEntry;
  round: PlayoffRound;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    // Keep the page behind the modal from scrolling under it.
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const lineup = entry.lineup ?? [];
  const banked = lineup
    .filter((p) => p.gameState === "final")
    .reduce((a, p) => a + p.points, 0);
  const remaining = lineup.filter((p) => p.gameState !== "final");

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="bg-gray-900 border border-gray-700 w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`${entry.manager} lineup`}
      >
        <div className="px-5 py-4 border-b border-gray-800 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-extrabold truncate">{entry.manager}</h3>
              <SlBadge sl={entry.sl} />
            </div>
            <div className="text-xs text-gray-400 mt-1">
              Week {round.week} — {round.name} · #{entry.seed} seed ·{" "}
              <StatusPill status={entry.status} short />
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 w-8 h-8 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 text-lg leading-none"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-3 divide-x divide-gray-800 border-b border-gray-800 text-center">
          <div className="py-3">
            <div className="text-[10px] font-bold tracking-wider text-gray-500">POINTS</div>
            <div className="text-lg font-extrabold tabular-nums">
              {entry.points.toFixed(2)}
            </div>
          </div>
          <div className="py-3">
            <div className="text-[10px] font-bold tracking-wider text-gray-500">PROJECTED</div>
            <div className="text-lg font-extrabold tabular-nums text-amber-300">
              {entry.projected === null ? "—" : entry.projected.toFixed(2)}
            </div>
          </div>
          <div className="py-3">
            <div className="text-[10px] font-bold tracking-wider text-gray-500">LOCKED IN</div>
            <div className="text-lg font-extrabold tabular-nums">
              {entry.startersFinal ?? "—"}
              <span className="text-gray-500 text-sm">/{entry.startersTotal ?? "—"}</span>
            </div>
          </div>
        </div>

        <div className="overflow-y-auto">
          {lineup.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-gray-500">
              No lineup published for this week yet.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-800/60 text-[10px] font-bold tracking-wider text-gray-400">
                <tr>
                  <th className="text-left px-3 py-2 w-12">SLOT</th>
                  <th className="text-left px-2 py-2">PLAYER</th>
                  <th className="text-right px-2 py-2 w-14">PTS</th>
                  <th className="text-right px-2 py-2 w-14">PROJ</th>
                  <th className="text-right px-3 py-2 w-24 hidden sm:table-cell">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {lineup.map((p, i) => {
                  const isFinal = p.gameState === "final";
                  return (
                    <tr key={`${p.playerId}-${i}`} className={isFinal ? "" : "bg-amber-500/5"}>
                      <td className="px-3 py-2 text-[11px] font-bold text-gray-500">{p.slot}</td>
                      <td className="px-2 py-2 min-w-0">
                        <div className="font-medium truncate">{p.name}</div>
                        <div className="text-[11px] text-gray-500">
                          {p.position} · {p.team}
                          {p.opponent ? ` vs ${p.opponent}` : ""}
                          {p.injury ? (
                            <span className="text-red-400 font-semibold"> · {p.injury}</span>
                          ) : null}
                          <span className="sm:hidden">
                            {" "}
                            ·{" "}
                            <span className={isFinal ? "text-gray-400" : "text-amber-300"}>
                              {GAME_STATE_LABEL[p.gameState]}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td
                        className={`px-2 py-2 text-right tabular-nums font-semibold ${
                          isFinal ? "text-white" : "text-gray-400"
                        }`}
                      >
                        {p.points.toFixed(2)}
                      </td>
                      <td
                        className={`px-2 py-2 text-right tabular-nums ${
                          isFinal ? "text-gray-600" : "text-amber-300 font-semibold"
                        }`}
                      >
                        {p.projected === null ? "—" : p.projected.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 text-right hidden sm:table-cell">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            GAME_STATE_STYLE[p.gameState]
                          }`}
                        >
                          {GAME_STATE_LABEL[p.gameState]}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {lineup.length > 0 && (
          <div className="px-5 py-3 border-t border-gray-800 text-xs text-gray-500">
            {banked.toFixed(2)} banked from {lineup.length - remaining.length} finished{" "}
            {lineup.length - remaining.length === 1 ? "starter" : "starters"}
            {remaining.length > 0 && (
              <>
                {" "}
                · {remaining.length} still to play, counted at projection (
                <span className="text-amber-300">
                  {remaining.map((p) => p.name.split(" ").slice(-1)[0]).join(", ")}
                </span>
                )
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function StandingsTable({ round }: { round: PlayoffRound }) {
  const advancing = round.entries.slice(0, round.advances);
  const out = round.entries.slice(round.advances);
  const upcoming = round.state === "upcoming";
  const [openManager, setOpenManager] = useState<string | null>(null);

  // Track by name rather than the object so the modal survives a data refresh.
  const open = openManager
    ? round.entries.find((e) => e.manager === openManager) ?? null
    : null;

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
      <div>
          <div
            className={`${GRID} px-2 sm:px-4 py-3 pl-8 sm:pl-[3.25rem] bg-gray-800/60 text-[10px] sm:text-[11px] font-bold tracking-wider text-gray-400`}
          >
            <div>#</div>
            <div>MANAGER</div>
            <div className="hidden xl:block">SL</div>
            <div className="text-right pr-1 sm:pr-2">POINTS</div>
            <div className="hidden sm:block text-right pr-2">PROJ</div>
            <div className="hidden sm:block">STATUS</div>
          </div>

          <div className="flex">
            <RailLabel
              text={upcoming ? `TOP ${round.advances} ADVANCE` : `ADVANCING (TOP ${round.advances})`}
              shortText={upcoming ? `TOP ${round.advances}` : "ADVANCING"}
              tone="green"
            />
            <div className="flex-1">
              {advancing.map((e) => (
                <Row key={e.manager} entry={e} onOpen={() => setOpenManager(e.manager)} />
              ))}
            </div>
          </div>

          {out.length > 0 && (
            <div className="relative">
              <div className="h-[3px] bg-red-600" />
              <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-gray-900 px-3 text-[10px] font-bold tracking-widest text-red-400">
                CUT LINE
              </span>
            </div>
          )}

          {out.length > 0 && (
            <div className="flex">
              <RailLabel
                text={upcoming ? "MUST CLIMB" : `ELIMINATED (BOTTOM ${out.length})`}
                shortText={upcoming ? "MUST CLIMB" : "ELIMINATED"}
                tone="red"
              />
              <div className="flex-1">
                {out.map((e) => (
                  <Row key={e.manager} entry={e} onOpen={() => setOpenManager(e.manager)} />
                ))}
              </div>
            </div>
          )}
      </div>

      {open && (
        <LineupModal round={round} entry={open} onClose={() => setOpenManager(null)} />
      )}
    </div>
  );
}

// ============================================================
// AT A GLANCE
// ============================================================

export function AtAGlance({ round }: { round: PlayoffRound }) {
  const lastIn = round.entries[round.advances - 1];
  const firstOut = round.entries[round.advances];
  const margin = lastIn && firstOut ? +(lastIn.points - firstOut.points).toFixed(2) : null;
  const upcoming = round.state === "upcoming";
  // The last round has nothing to advance *to* - the top score wins the title.
  const isFinal = round.advances === 1;

  return (
    <aside className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
      <div className="bg-gradient-to-b from-amber-400/15 to-transparent px-5 py-5 text-center border-b border-gray-800">
        <div className="text-3xl">🏆</div>
        <div className="mt-1 inline-block bg-amber-400 text-gray-950 font-bold text-sm px-4 py-1.5 rounded-md">
          Week {round.week} at a Glance
        </div>
      </div>

      <div className="divide-y divide-gray-800">
        <div className="px-5 py-4">
          <div className="flex items-start gap-3">
            <span className="text-lg">👥</span>
            <div>
              <div className="font-semibold text-white">
                {isFinal ? (
                  <>
                    Top 1 on points is the{" "}
                    <span className="text-amber-300">champion</span>
                  </>
                ) : (
                  <>Cutoff: Top {round.advances} advance</>
                )}
              </div>
              <p className="text-sm text-gray-400 mt-0.5">
                {isFinal ? (
                  <>
                    {round.field} managers left. No head-to-head tiebreaker — whoever scores
                    the most points in Week {round.week} wins the title outright.
                  </>
                ) : (
                  <>
                    {round.field} managers in {round.name}. The top {round.advances} on Week{" "}
                    {round.week} points move on.
                  </>
                )}
              </p>
            </div>
          </div>
        </div>

        {upcoming ? (
          <div className="px-5 py-4">
            <div className="flex items-start gap-3">
              <span className="text-lg">⏳</span>
              <div>
                <div className="font-semibold text-white">Not kicked off yet</div>
                <p className="text-sm text-gray-400 mt-0.5">
                  {isFinal
                    ? `Both finalists are locked in. Whoever puts up the most points in Week ${round.week} is the champion — it lights up once scoring starts.`
                    : `Seeds are locked. Live ranks, the cut line and the bubble math light up once Week ${round.week} scoring starts.`}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <>
            {lastIn && (
              <div className="px-5 py-4 bg-amber-500/5">
                <div className="flex items-start gap-3">
                  <span className="text-lg">⚠️</span>
                  <div>
                    <div className="font-semibold text-white">
                      {isFinal ? "Holding the trophy: " : "Danger zone: "}
                      <span className="text-amber-300">{lastIn.manager}</span>
                      {margin !== null && <span className="text-emerald-400"> +{margin}</span>}{" "}
                      {isFinal ? "ahead" : "above the line"}
                    </div>
                    <p className="text-sm text-gray-400 mt-0.5">
                      Currently #{lastIn.rank} with {lastIn.points.toFixed(2)} points
                      {margin !== null && firstOut
                        ? `, ${margin} ahead of #${firstOut.rank}.`
                        : "."}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {firstOut && (
              <div className="px-5 py-4 bg-red-500/5">
                <div className="flex items-start gap-3">
                  <span className="text-lg">❗</span>
                  <div>
                    <div className="font-semibold text-white">
                      {isFinal ? "Chasing the title: " : "On the bubble: "}
                      <span className="text-red-300">{firstOut.manager}</span> needs{" "}
                      {margin !== null && (
                        <span className="text-red-400">{+(margin + 0.01).toFixed(2)}</span>
                      )}{" "}
                      {isFinal ? "to take it" : "to move in"}
                    </div>
                    <p className="text-sm text-gray-400 mt-0.5">
                      Currently #{firstOut.rank} with {firstOut.points.toFixed(2)} points,{" "}
                      {margin} behind {isFinal ? "the leader." : "the cutoff."}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
