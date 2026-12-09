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
 * The locked playoff field, best seed first. Leave this empty to fall back to
 * automatic seeding (top 16 by regular-season points).
 *
 * Names are matched against each manager's Sleeper display name OR their team
 * name, case-insensitively, so either spelling works. Anything that matches
 * nothing comes back in the API's `unmatched` list.
 */
/**
 * How the locked field above is seeded.
 *  false - seed the 16 by regular-season points, Weeks 1..REGULAR_SEASON_END_WEEK
 *          (the list below is then just the membership, order ignored).
 *  true  - the list below IS the seed order, best seed first.
 */
export const MANUAL_FIELD_IS_SEED_ORDER = false;

export const MANUAL_FIELD: string[] = [
  "claytonyingling",
  "Bartoneone",
  "JZarrella",
  "Max195848",
  "Jefferson Air Raid", // team name for CMarcellus87 (SL2)
  "lauradsports",
  "MD1340",
  "reyramos92",
  "dylanchorice",
  "eazybeasy",
  "shmets",
  "corybaldwin",
  "krausser",
  "PeakedInHighSkool",
  "JewaTagovailoa",
  "agiger",
];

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
  /** MANUAL_FIELD names that matched no Sleeper manager. */
  unmatched: string[];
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
