import { computeLeaderboard } from '../leaderboard'
import type { GameResult, LeaderboardQuery, NewGameResult, ResultsFilter, ResultsRepository } from '../types'

export interface ArrayStore {
  load(): GameResult[]
  save(all: GameResult[]): void
}

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

function matches(r: GameResult, f: ResultsFilter & LeaderboardQuery) {
  return (!f.playerId || r.playerId === f.playerId) && (!f.mode || r.mode === f.mode) && (!f.dailyKey || r.dailyKey === f.dailyKey)
}

/**
 * Repository on top of any synchronous array store. The in-memory and the localStorage
 * adapters are both just a different `ArrayStore`.
 */
export function createArrayRepository(name: string, store: ArrayStore, maxRows = 1000): ResultsRepository {
  return {
    name,

    async saveResult(input: NewGameResult) {
      const all = store.load()
      if (input.mode === 'daily') {
        const existing = all.find((r) => r.playerId === input.playerId && r.dailyKey === input.dailyKey)
        if (existing) return existing
      }
      const saved: GameResult = { ...input, id: newId(), createdAt: new Date().toISOString() }
      store.save([saved, ...all].slice(0, maxRows))
      return saved
    },

    async listResults(filter = {}) {
      return store.load().filter((r) => matches(r, filter)).slice(0, filter.limit ?? 100)
    },

    async getLeaderboard(query = {}) {
      return computeLeaderboard(store.load().filter((r) => matches(r, query)), query.limit ?? 20)
    },
  }
}
