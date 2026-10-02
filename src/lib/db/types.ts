/**
 * Persistence contract of the game. The UI only ever talks to `ResultsRepository`;
 * where the data actually lives (browser, Supabase, Postgres, a REST service…) is an adapter detail.
 */

export type GameMode = 'free' | 'daily'

/** What the game reports when a round ends. */
export interface NewGameResult {
  /** stable id of the player: the auth user id, or an anonymous id generated on this device */
  playerId: string
  playerName: string
  /** set when the player is logged in, `null` for guests */
  userId: string | null
  mode: GameMode
  /** UTC date (YYYY-MM-DD) of the daily puzzle, `null` for free games */
  dailyKey: string | null
  won: boolean
  attempts: number
  /** exact-match count of every attempt, in order */
  scores: number[]
}

export interface GameResult extends NewGameResult {
  id: string
  /** ISO timestamp */
  createdAt: string
}

export interface ResultsFilter {
  playerId?: string
  mode?: GameMode
  dailyKey?: string
  /** newest first */
  limit?: number
}

export interface LeaderboardQuery {
  mode?: GameMode
  dailyKey?: string
  limit?: number
}

export interface LeaderboardEntry {
  playerId: string
  playerName: string
  played: number
  wins: number
  avgAttempts: number | null
  bestAttempts: number | null
  /** ISO timestamp of the player's earliest result in the queried set (tie-breaker) */
  firstAt: string
}

export interface ResultsRepository {
  /** short identifier, shown in logs and the leaderboard footer */
  readonly name: string
  /**
   * Stores a result. Daily results are idempotent per (playerId, dailyKey):
   * saving a second one returns the one already stored instead of duplicating it.
   */
  saveResult(result: NewGameResult): Promise<GameResult>
  listResults(filter?: ResultsFilter): Promise<GameResult[]>
  getLeaderboard(query?: LeaderboardQuery): Promise<LeaderboardEntry[]>
}

export type ResultsRepositoryFactory = () => ResultsRepository | Promise<ResultsRepository>
