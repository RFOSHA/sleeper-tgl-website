"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AtAGlance,
  PlayoffSubNav,
  StageTracker,
  StandingsTable,
} from "@/components/playoffs/PlayoffUI";
import type { PlayoffData } from "@/lib/playoffs";

export default function PlayoffsLivePage() {
  const [data, setData] = useState<PlayoffData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [stamp, setStamp] = useState<string>("");

  const load = useCallback(async () => {
    try {
      const preview = new URLSearchParams(window.location.search).get("preview");
      const res = await fetch(`/api/playoffs${preview ? `?preview=${preview}` : ""}`);
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const json: PlayoffData = await res.json();
      setData(json);
      setStamp(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load playoff data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 15 * 60 * 1000);
    return () => clearInterval(t);
  }, [load]);

  // Default to the live round, else the first one not yet finished.
  useEffect(() => {
    if (!data || selected !== null) return;
    const live = data.rounds.find((r) => r.state === "live");
    const next = data.rounds.find((r) => r.state !== "complete");
    setSelected((live ?? next ?? data.rounds[0])?.week ?? null);
  }, [data, selected]);

  const round = data?.rounds.find((r) => r.week === selected) ?? null;

  return (
    <main className="min-h-screen bg-gray-950 text-white px-4 py-10">
      <div className="max-w-6xl mx-auto">
        <PlayoffSubNav active="/playoffs/live" />

        <div className="text-center mb-8">
          <div className="text-xs font-bold tracking-[0.2em] text-amber-400 mb-2">
            🏆 THE GIVING LEAGUE
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">PLAYOFFS</h1>
          <div className="mt-3 inline-block bg-amber-400 text-gray-950 font-bold text-sm px-5 py-1.5 rounded-md">
            The Road to the Championship
          </div>
        </div>

        {loading && (
          <p className="text-center text-gray-400 py-12">Loading playoff picture…</p>
        )}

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

            <div className="flex flex-wrap justify-center gap-3 mb-8">
              {data.rounds.map((r) => {
                const on = r.week === selected;
                return (
                  <button
                    key={r.week}
                    onClick={() => setSelected(r.week)}
                    className={`px-5 py-2.5 rounded-xl text-center border transition ${
                      on
                        ? "bg-amber-400 text-gray-950 border-amber-400 font-bold"
                        : "bg-gray-900 border-gray-800 text-gray-300 hover:border-gray-600"
                    }`}
                  >
                    <div className="text-sm font-bold">Week {r.week}</div>
                    <div className={`text-xs ${on ? "text-gray-800" : "text-gray-500"}`}>
                      {r.name}
                    </div>
                  </button>
                );
              })}
            </div>

            {round && (
              <>
                <div className="text-center mb-6">
                  <h2 className="text-3xl font-extrabold">
                    Week {round.week} — {round.name}
                  </h2>
                  <p className="italic text-gray-400 mt-1">
                    {round.finalized
                      ? "Final results"
                      : round.state === "live"
                      ? "Live playoff standings"
                      : round.entries.length === 0
                      ? `Field is set by the Week ${round.week - 1} results`
                      : "Seeded field — awaiting kickoff"}
                  </p>
                  <div className="flex items-center justify-center gap-2 mt-2 text-sm text-gray-500">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        round.state === "live" && !round.finalized
                          ? "bg-emerald-500 animate-pulse"
                          : "bg-gray-600"
                      }`}
                    />
                    Updates every 15 minutes
                    {stamp && <span className="italic">| Last updated {stamp}</span>}
                  </div>
                </div>

                {round.entries.length === 0 ? (
                  // The field for this round is whoever survives the one before it,
                  // so there is nothing to list until that round is final.
                  <div className="bg-gray-900 border border-gray-800 border-dashed rounded-xl px-6 py-12 text-center">
                    <div className="text-4xl">⏳</div>
                    <div className="mt-3 text-lg font-semibold text-white">
                      Waiting on Week {round.week - 1}
                    </div>
                    <p className="text-sm text-gray-400 mt-1 max-w-md mx-auto">
                      The top {round.field} from Week {round.week - 1} carry into{" "}
                      {round.name}. They appear here as soon as that week is final.
                    </p>
                  </div>
                ) : (
                  <div className="grid lg:grid-cols-3 gap-6 items-start">
                    <div className="lg:col-span-2">
                      <StandingsTable round={round} />
                    </div>
                    <AtAGlance round={round} />
                  </div>
                )}
              </>
            )}

            <p className="text-center text-xs text-gray-600 mt-8">
              {data.fieldSource === "auto"
                ? `Field seeded by regular-season points across all 5 SLs, Weeks 1–${data.seedingThroughWeek}.`
                : `The ${data.rounds[0]?.field ?? 16}-team playoff field is locked.`}{" "}
              Each round advances on that week&apos;s points alone. PROJ is the projected
              final: points already banked by starters whose NFL game is over, plus
              Sleeper&apos;s projection for everyone still to play.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
