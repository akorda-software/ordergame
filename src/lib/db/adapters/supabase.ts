import type { SupabaseClient } from '@supabase/supabase-js'
import { computeLeaderboard } from '../leaderboard'
import type { GameResult, LeaderboardQuery, NewGameResult, ResultsFilter, ResultsRepository } from '../types'

interface Row {
  id: string
  player_id: string
  player_name: string
  user_id: string | null
  mode: 'free' | 'daily'
  daily_key: string | null
  won: boolean
  attempts: number
  scores: number[]
  created_at: string
}

const toResult = (r: Row): GameResult => ({
  id: r.id,
  playerId: r.player_id,
  playerName: r.player_name,
  userId: r.user_id,
  mode: r.mode,
  dailyKey: r.daily_key,
  won: r.won,
  attempts: r.attempts,
  scores: r.scores,
  createdAt: r.created_at,
})

const toRow = (r: NewGameResult) => ({
  player_id: r.playerId,
  player_name: r.playerName,
  user_id: r.userId,
  mode: r.mode,
  daily_key: r.dailyKey,
  won: r.won,
  attempts: r.attempts,
  scores: r.scores,
})

/**
 * Supabase adapter. Receives the client instead of creating one, so the same code runs in the browser
 * (anon key + row level security) or on the server (service role key). Table: see db/schema.sql.
 * Nothing in the app instantiates it unless NEXT_PUBLIC_DB_ADAPTER / DB_ADAPTER is set to "supabase".
 */
export function createSupabaseRepository(client: SupabaseClient, table = 'order_game_results'): ResultsRepository {
  const select = async (filter: ResultsFilter & LeaderboardQuery, defaultLimit: number) => {
    let q = client.from(table).select('*').order('created_at', { ascending: false }).limit(filter.limit ?? defaultLimit)
    if (filter.playerId) q = q.eq('player_id', filter.playerId)
    if (filter.mode) q = q.eq('mode', filter.mode)
    if (filter.dailyKey) q = q.eq('daily_key', filter.dailyKey)
    const { data, error } = await q
    if (error) throw error
    return (data as Row[]).map(toResult)
  }

  return {
    name: 'supabase',

    async saveResult(result) {
      const { data, error } = await client.from(table).insert(toRow(result)).select().single()
      if (!error) return toResult(data as Row)
      // unique (player_id, daily_key): the daily was already stored, hand that one back
      if (error.code === '23505' && result.dailyKey) {
        const existing = await select({ playerId: result.playerId, dailyKey: result.dailyKey, limit: 1 }, 1)
        if (existing[0]) return existing[0]
      }
      throw error
    },

    listResults: (filter = {}) => select(filter, 100),

    // PostgREST has no GROUP BY: aggregate the newest rows here. For a big table add a SQL view or RPC and override this.
    async getLeaderboard(query = {}) {
      const rows = await select({ mode: query.mode, dailyKey: query.dailyKey, limit: 1000 }, 1000)
      return computeLeaderboard(rows, query.limit ?? 20)
    },
  }
}
