import type { GameResult, LeaderboardEntry, NewGameResult, ResultsRepository, ResultsRepositoryFactory } from './types'
import { createLocalRepository } from './adapters/local'
import { createHttpRepository } from './adapters/http'

export * from './types'

/**
 * Browser-side registry. The active adapter is picked by NEXT_PUBLIC_DB_ADAPTER (default: "local"):
 *   local    results stay in this browser (no backend)
 *   http     a REST service, by default the bundled /api/results route (NEXT_PUBLIC_DB_URL overrides it)
 *   supabase straight from the browser through supabase-js
 * Anything else can be plugged in with `registerAdapter` before the first use.
 */
const factories: Record<string, ResultsRepositoryFactory> = {
  local: () => createLocalRepository(),
  http: () => createHttpRepository({ baseUrl: process.env.NEXT_PUBLIC_DB_URL || '/api/results' }),
  // loaded on demand: choosing another adapter never touches Supabase
  supabase: async () => {
    const [{ createSupabaseRepository }, { supabase }] = await Promise.all([
      import('./adapters/supabase'),
      import('../supabaseClient'),
    ])
    return createSupabaseRepository(supabase)
  },
}

export function registerAdapter(name: string, factory: ResultsRepositoryFactory) {
  factories[name] = factory
  active = null
}

/** Defers building the real repository to the first call, so factories can be async. */
function lazy(name: string, build: ResultsRepositoryFactory): ResultsRepository {
  let ready: Promise<ResultsRepository> | null = null
  const repo = () => (ready ??= Promise.resolve(build()))
  return {
    name,
    saveResult: async (r) => (await repo()).saveResult(r),
    listResults: async (f) => (await repo()).listResults(f),
    getLeaderboard: async (q) => (await repo()).getLeaderboard(q),
  }
}

let active: ResultsRepository | null = null

export function getRepository(): ResultsRepository {
  if (active) return active
  const requested = process.env.NEXT_PUBLIC_DB_ADAPTER || 'local'
  if (!factories[requested]) console.warn(`[db] unknown adapter "${requested}", falling back to "local"`)
  const name = factories[requested] ? requested : 'local'
  return (active = lazy(name, factories[name]))
}

export const saveGameResult = (result: NewGameResult): Promise<GameResult> => getRepository().saveResult(result)
export const fetchLeaderboard = (...args: Parameters<ResultsRepository['getLeaderboard']>): Promise<LeaderboardEntry[]> =>
  getRepository().getLeaderboard(...args)
