import type { GameResult, LeaderboardEntry, LeaderboardQuery, NewGameResult, ResultsFilter, ResultsRepository } from '../types'

/**
 * The only thing the adapter needs from a Postgres driver. `pg`'s Pool satisfies it as-is,
 * and so do thin wrappers around postgres.js, PGlite, Neon, Vercel Postgres, etc.
 */
export interface PgPoolLike {
  query(text: string, values?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>
}

const COLUMNS = 'id, player_id, player_name, user_id, mode, daily_key, won, attempts, scores::int[] as scores, created_at'

const toResult = (r: Record<string, unknown>): GameResult => ({
  id: String(r.id),
  playerId: String(r.player_id),
  playerName: String(r.player_name),
  userId: (r.user_id as string | null) ?? null,
  mode: r.mode as GameResult['mode'],
  dailyKey: (r.daily_key as string | null) ?? null,
  won: Boolean(r.won),
  attempts: Number(r.attempts),
  scores: (r.scores as unknown[]).map(Number),
  createdAt: new Date(r.created_at as string | Date).toISOString(),
})

/** Builds `WHERE a = $1 AND b = $2` from the filters that are actually set. */
function where(conditions: [string, unknown | undefined][]) {
  const values: unknown[] = []
  const parts: string[] = []
  for (const [column, value] of conditions) {
    if (value === undefined) continue
    values.push(value)
    parts.push(`${column} = $${values.length}`)
  }
  return { sql: parts.length ? `WHERE ${parts.join(' AND ')}` : '', values }
}

/** Postgres adapter, server side. Schema: db/schema.sql. All values are bound parameters. */
export function createPostgresRepository(pool: PgPoolLike, table = 'order_game_results'): ResultsRepository {
  if (!/^[a-z_][a-z0-9_]*$/i.test(table)) throw new Error(`unsafe table name: ${table}`)

  const list = async (filter: ResultsFilter) => {
    const { sql, values } = where([
      ['player_id', filter.playerId],
      ['mode', filter.mode],
      ['daily_key', filter.dailyKey],
    ])
    values.push(Math.min(filter.limit ?? 100, 1000))
    const { rows } = await pool.query(`SELECT ${COLUMNS} FROM ${table} ${sql} ORDER BY created_at DESC LIMIT $${values.length}`, values)
    return rows.map(toResult)
  }

  return {
    name: 'postgres',

    async saveResult(r: NewGameResult) {
      const { rows } = await pool.query(
        `INSERT INTO ${table} (player_id, player_name, user_id, mode, daily_key, won, attempts, scores)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::smallint[])
         ON CONFLICT (player_id, daily_key) DO NOTHING
         RETURNING ${COLUMNS}`,
        [r.playerId, r.playerName, r.userId, r.mode, r.dailyKey, r.won, r.attempts, r.scores],
      )
      if (rows[0]) return toResult(rows[0])
      // conflict: the daily was already stored
      const existing = await list({ playerId: r.playerId, dailyKey: r.dailyKey ?? undefined, limit: 1 })
      if (!existing[0]) throw new Error('could not store result')
      return existing[0]
    },

    listResults: (filter = {}) => list(filter),

    async getLeaderboard(query: LeaderboardQuery = {}) {
      const { sql, values } = where([
        ['mode', query.mode],
        ['daily_key', query.dailyKey],
      ])
      values.push(Math.min(query.limit ?? 20, 100))
      const { rows } = await pool.query(
        `SELECT player_id,
                (array_agg(player_name ORDER BY created_at DESC))[1]  AS player_name,
                count(*)::int                                          AS played,
                count(*) FILTER (WHERE won)::int                       AS wins,
                avg(attempts) FILTER (WHERE won)::float8               AS avg_attempts,
                min(attempts) FILTER (WHERE won)::int                  AS best_attempts,
                min(created_at)                                        AS first_at
           FROM ${table} ${sql}
          GROUP BY player_id
          ORDER BY wins DESC, avg_attempts ASC NULLS LAST, first_at ASC
          LIMIT $${values.length}`,
        values,
      )
      return rows.map(
        (r): LeaderboardEntry => ({
          playerId: String(r.player_id),
          playerName: String(r.player_name),
          played: Number(r.played),
          wins: Number(r.wins),
          avgAttempts: r.avg_attempts === null ? null : Number(r.avg_attempts),
          bestAttempts: r.best_attempts === null ? null : Number(r.best_attempts),
          firstAt: new Date(r.first_at as string | Date).toISOString(),
        }),
      )
    },
  }
}
