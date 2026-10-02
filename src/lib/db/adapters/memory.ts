import { createArrayRepository } from './array'
import type { GameResult, ResultsRepository } from '../types'

/** Volatile storage: tests, demos, and the default server-side backend of the API route. */
export function createMemoryRepository(initial: GameResult[] = []): ResultsRepository {
  let rows = [...initial]
  return createArrayRepository('memory', { load: () => rows, save: (all) => (rows = all) })
}
