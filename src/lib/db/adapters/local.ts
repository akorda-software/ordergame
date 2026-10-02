import { createArrayRepository } from './array'
import type { GameResult, ResultsRepository } from '../types'

const KEY = 'ordergame:results:v1'

/**
 * Default adapter: results live in this browser's localStorage. No backend needed;
 * the leaderboard therefore only ever contains players of this device.
 */
export function createLocalRepository(storage?: Pick<Storage, 'getItem' | 'setItem'>): ResultsRepository {
  const area = () => storage ?? window.localStorage
  return createArrayRepository('local', {
    load() {
      try {
        const raw = area().getItem(KEY)
        return raw ? (JSON.parse(raw) as GameResult[]) : []
      } catch {
        return []
      }
    },
    save(all) {
      try {
        area().setItem(KEY, JSON.stringify(all))
      } catch {
        // storage full or blocked: results are best-effort here
      }
    },
  })
}
