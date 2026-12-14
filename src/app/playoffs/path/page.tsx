"use client";

import { useCallback, useEffect, useState } from "react";
import {
  LineupModal,
  PlayoffSubNav,
  SlBadge,
  StageTracker,
} from "@/components/playoffs/PlayoffUI";
import type { PlayoffData, PlayoffRound } from "@/lib/playoffs";

function RoundColumn({ round }: { round: PlayoffRound }) {
  const live = round.state === "live";
  const upcoming = round.state === "upcoming";
  const [openManager, setOpenManager] = useState<string | null>(null);
  const open = openManager
    ? round.entries.find((e) => e.manager === openManager) ?? null
    : null;

  return (
    <div
      className={`bg-gray-900 border rounded-xl overflow-hidden flex flex-col ${
        live ? "border-amber-400/70" : "border-gray-800"
      }`}
    >
      <div
        className={`px-4 py-3 border-b ${
          live
            ? "bg-amber-400/10 border-amber-400/30"
            : "bg-gray-800/50 border-gray-800"
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="font-bold text-sm">Week {round.week}</div>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              round.state === "complete"
                ? "bg-gray-700 text-gray-300"
                : live
                ? "bg-amber-400 text-gray-950"
                : "bg-gray-800 text-gray-500"
            }`}
          >
            {round.state === "complete" ? "FINAL" : live ? "LIVE" : "UPCOMING"}
          </span>
        </div>
        <div className="text-xs text-gray-400 mt-0.5">{round.name}</div>
        <div className="text-[11px] text-gray-500 mt-1">
          {round.field} in → {round.advances} out
        </div>
      </div>

      <div className="divide-y divide-gray-800/70 flex-1">
        {round.entries.length === 0 && (
          <div className="px-4 py-6 text-center text-sm text-gray-600">
            Winners of Week {round.week - 1}
          </div>
        )}

        {round.entries.map((e) => {
          const survived = e.rank <= round.advances;
          return (
            <div
              key={e.manager}
              className={`px-3 py-2 flex items-center gap-2 text-sm ${
                upcoming
                  ? ""
                  : survived
                  ? "bg-emerald-500/5"
                  : "bg-red-500/[0.04] opacity-70"
              }`}
            >
              <span className="w-5 text-xs text-gray-500 tabular-nums">{e.rank}</span>
              <span className="flex-1 truncate">
                {e.lineup?.length ? (
                  <button
                    onClick={() => setOpenManager(e.manager)}
                    title={`${e.manager} — see lineup`}
                    className="block w-full text-left truncate hover:text-amber-300 hover:underline decoration-dotted underline-offset-2 transition"
                  >
                    {survived ? (
                      <span className="text-white font-medium">{e.manager}</span>
                    ) : (
                      <span className="text-gray-500 line-through decoration-red-500/60">
                        {e.manager}
                      </span>
                    )}
                  </button>
                ) : upcoming ? (
                  <span className="text-gray-300">{e.manager}</span>
                ) : survived ? (
                  <span className="text-white font-medium">{e.manager}</span>
                ) : (
                  <span className="text-gray-500 line-through decoration-red-500/60">
                    {e.manager}
                  </span>
                )}
              </span>
              <SlBadge sl={e.sl} />
              <span className="w-14 text-right tabular-nums text-xs leading-tight">
                <span className="font-semibold text-gray-300">
                  {upcoming ? "—" : e.points.toFixed(2)}
                </span>
                {e.projected !== null && (
                  <span className="block text-[10px] text-gray-500">
                    proj {e.projected.toFixed(2)}
                  </span>
                )}
              </span>
            </div>
          );
        })}
      </div>

      {open && (
        <LineupModal round={round} entry={open} onClose={() => setOpenManager(null)} />
      )}
    </div>
  );
}

export default function PlayoffsPathPage() {
  const [data, setData] = useState<PlayoffData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const preview = new URLSearchParams(window.location.search).get("preview");
      const res = await fetch(`/api/playoffs${preview ? `?preview=${preview}` : ""}`);
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      setData(await res.json());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load playoff data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const rounds = data?.rounds ?? [];
  const finalWeek = rounds.length ? rounds[rounds.length - 1].week : null;
  const ladder = rounds.length
    ? `60 managers → ${rounds.map((r) => r.field).join(" → ")} → 1`
    : "60 managers, one trophy";

  return (
    <main className="min-h-screen bg-gray-950 text-white px-4 py-10">
      <div className="max-w-6xl mx-auto">
        <PlayoffSubNav active="/playoffs/path" />

        <div className="text-center mb-8">
          <div className="text-xs font-bold tracking-[0.2em] text-amber-400 mb-2">
            🏆 THE GIVING LEAGUE
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
            ROAD TO THE TITLE
          </h1>
          <div className="mt-3 inline-block bg-amber-400 text-gray-950 font-bold text-sm px-5 py-1.5 rounded-md">
            {ladder}
          </div>
        </div>

        {loading && <p className="text-center text-gray-400 py-12">Loading the ladder…</p>}

        {error && (
          <div className="max-w-md mx-auto bg-red-500/10 border border-red-500/40 rounded-xl p-5 text-center">
            <p className="text-red-300 font-semibold">{error}</p>
            <button
              onClick={load}
              className="mt-3 bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded-lg text-sm"
            >
              Try again
            </button>
          </div>
        )}

        {data && !loading && (
          <>
            <StageTracker rounds={data.rounds} champion={data.champion} />

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 items-start">
              {data.rounds.map((r) => (
                <RoundColumn key={r.week} round={r} />
              ))}
            </div>

            {/* champion */}
            <div className="mt-8 flex justify-center">
              <div
                className={`rounded-2xl border px-10 py-8 text-center ${
                  data.champion
                    ? "border-amber-400 bg-amber-400/10 shadow-[0_0_40px_-10px] shadow-amber-500/60"
                    : "border-gray-800 bg-gray-900/40"
                }`}
              >
                <div className="text-5xl">🏆</div>
                <div className="mt-2 text-xs font-bold tracking-[0.2em] text-amber-400">
                  CHAMPION
                </div>
                <div className="mt-1 text-2xl font-extrabold">
                  {data.champion ?? `To be crowned in Week ${finalWeek}`}
                </div>
              </div>
            </div>

            <p className="text-center text-xs text-gray-600 mt-8">
              {data.fieldSource === "auto"
                ? `Field seeded by regular-season points across all 5 SLs, Weeks 1–${data.seedingThroughWeek}.`
                : `The ${data.rounds[0]?.field ?? 16}-team playoff field is locked.`}{" "}
              Each round advances on that week&apos;s points alone. PROJ is the projected
              final: banked points for finished starters plus projections for the rest.
              Currently Week{" "}
              {data.currentWeek}.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
