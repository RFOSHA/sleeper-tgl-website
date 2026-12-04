// ============================================================
// SHARED PLAYOFF CONFIG
// Used by /api/playoffs and the playoff pages.
// ============================================================

export const LEAGUES: Record<string, string> = {
  "1389753753145458688": "SL1",
  "1400221089191227392": "SL2",
  "1400222022256082944": "SL3",
  "1400222910773248000": "SL4",
  "1400223419777175552": "SL5",
};

/** Last week of the regular season. Seeding is points scored in weeks 1..this. */
export const REGULAR_SEASON_END_WEEK = 13;

/**
 * The playoff ladder. Each round takes `field` managers and advances `advances`
 * of them on that week's points alone.
 */
export const PLAYOFF_ROUNDS = [
  { week: 14, name: "Round of 16", field: 16, advances: 8 },
  { week: 15, name: "Quarterfinals", field: 8, advances: 4 },
  { week: 16, name: "Semifinals", field: 4, advances: 2 },
  { week: 17, name: "Championship", field: 2, advances: 1 },
] as const;

/**
 * Leave empty to seed the bracket automatically (top 16 by regular-season
 * points). To lock the field by hand instead, list exactly 16 Sleeper display
 * names here, best seed first — they then override the automatic seeding.
 */
export const MANUAL_FIELD: string[] = [];

export type EntryStatus =
  | "advancing"
  | "last_in"
  | "first_out"
  | "eliminated"
  | "advanced"
  | "awaiting";

export type PlayoffEntry = {
  manager: string;
  sl: string;
  seed: number;
  points: number;
  rank: number;
  status: EntryStatus;
};

export type PlayoffRound = {
  week: number;
  name: string;
  field: number;
  advances: number;
  state: "complete" | "live" | "upcoming";
  entries: PlayoffEntry[];
};

export type PlayoffData = {
  season: string;
  currentWeek: number;
  seedingThroughWeek: number;
  fieldSource: "auto" | "manual";
  rounds: PlayoffRound[];
  champion: string | null;
  updatedAt: string;
};

export const STATUS_LABEL: Record<EntryStatus, string> = {
  advancing: "ADVANCING",
  advanced: "ADVANCED",
  last_in: "LAST TEAM IN",
  first_out: "FIRST TEAM OUT",
  eliminated: "ELIMINATED",
  awaiting: "AWAITING KICKOFF",
};
