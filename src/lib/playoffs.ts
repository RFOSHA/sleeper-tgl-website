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
  // Provisional, while the week's games are still being played.
  | "advancing"
  | "last_in"
  | "first_out"
  | "currently_eliminated"
  // Settled, once every game for the week is final.
  | "advanced"
  | "eliminated"
  | "awaiting";

/** One starting slot in a manager's lineup for a given week. */
export type LineupSlot = {
  /** Lineup slot: QB, RB, WR, TE, FLEX, K, DEF. */
  slot: string;
  playerId: string;
  name: string;
  position: string;
  team: string;
  opponent: string | null;
  injury: string | null;
  /** Points actually scored so far. */
  points: number;
  /** Sleeper's projection, null when the player has no projection row. */
  projected: number | null;
  /** Whichever of the two feeds the manager's projected final. */
  counted: number;
  gameState: "final" | "in_game" | "pre_game" | "unknown";
};

export type PlayoffEntry = {
  manager: string;
  sl: string;
  seed: number;
  points: number;
  /**
   * Projected final for the week: points already banked by starters whose NFL
   * game is over, plus Sleeper's projection for every starter still to play.
   * Converges on `points` once every game is final. Null when no lineup is
   * published yet (future rounds) or projections are unavailable.
   */
  projected: number | null;
  /** Starters whose NFL game is already final, and the lineup size. */
  startersFinal: number | null;
  startersTotal: number | null;
  /** Player-by-player breakdown behind the numbers above. */
  lineup: LineupSlot[] | null;
  rank: number;
  status: EntryStatus;
};

export type PlayoffRound = {
  week: number;
  name: string;
  field: number;
  advances: number;
  state: "complete" | "live" | "upcoming";
  /** True once every NFL game for the week is final, so the order is settled. */
  finalized: boolean;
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
  advancing: "CURRENTLY ADVANCING",
  currently_eliminated: "CURRENTLY ELIMINATED",
  last_in: "LAST TEAM IN",
  first_out: "FIRST TEAM OUT",
  advanced: "ADVANCING",
  eliminated: "ELIMINATED",
  awaiting: "AWAITING KICKOFF",
};
