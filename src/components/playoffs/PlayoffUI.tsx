"use client";

import Link from "next/link";
import {
  STATUS_LABEL,
  type EntryStatus,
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
  eliminated: "bg-red-500/10 text-red-400",
  awaiting: "bg-gray-700/40 text-gray-400",
};

const STATUS_ICON: Record<EntryStatus, string> = {
  advancing: "✔",
  advanced: "✔",
  last_in: "⚠",
  first_out: "!",
  eliminated: "✕",
  awaiting: "•",
};

const ROW_TINT: Record<EntryStatus, string> = {
  advancing: "bg-emerald-500/5",
  advanced: "bg-emerald-500/5",
  last_in: "bg-amber-500/10 ring-1 ring-inset ring-amber-500/40",
  first_out: "bg-red-500/10 ring-1 ring-inset ring-red-500/40",
  eliminated: "bg-red-500/[0.03]",
  awaiting: "",
};

const STATUS_LABEL_SHORT: Record<EntryStatus, string> = {
  advancing: "IN",
  advanced: "ADVANCED",
  last_in: "LAST IN",
  first_out: "FIRST OUT",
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
const GRID =
  "grid grid-cols-[1.75rem_1fr_auto] sm:grid-cols-[3.5rem_1fr_4.5rem_6rem_10.5rem] gap-2 items-center";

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

function Row({ entry }: { entry: PlayoffEntry }) {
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
        <div className="font-medium truncate text-sm sm:text-base" title={entry.manager}>
          {entry.manager}
        </div>
        {/* On phones the SL and status columns ride under the name instead. */}
        <div className="sm:hidden mt-1 flex items-center gap-1.5">
          <SlBadge sl={entry.sl} />
          <StatusPill status={entry.status} short />
        </div>
      </div>
      <div className="hidden sm:block">
        <SlBadge sl={entry.sl} />
      </div>
      <div className="font-bold tabular-nums text-right pr-1 sm:pr-2 text-sm sm:text-base">
        {entry.points.toFixed(2)}
      </div>
      <div className="hidden sm:block">
        <StatusPill status={entry.status} />
      </div>
    </div>
  );
}

export function StandingsTable({ round }: { round: PlayoffRound }) {
  const advancing = round.entries.slice(0, round.advances);
  const out = round.entries.slice(round.advances);
  const upcoming = round.state === "upcoming";

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
      <div>
          <div
            className={`${GRID} px-2 sm:px-4 py-3 pl-8 sm:pl-[3.25rem] bg-gray-800/60 text-[10px] sm:text-[11px] font-bold tracking-wider text-gray-400`}
          >
            <div>#</div>
            <div>MANAGER</div>
            <div className="hidden sm:block">SL</div>
            <div className="text-right pr-1 sm:pr-2">POINTS</div>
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
                <Row key={e.manager} entry={e} />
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
                  <Row key={e.manager} entry={e} />
                ))}
              </div>
            </div>
          )}
      </div>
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
