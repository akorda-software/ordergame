import { createMemoryRepository } from './adapters/memory'
import { createPostgresRepository } from './adapters/postgres'
import type { ResultsRepository, ResultsRepositoryFactory } from './types'

/** Thrown when the chosen server adapter lacks configuration; the route maps it to HTTP 501. */
export class AdapterConfigError extends Error {}

/**
 * Server-side registry used by /api/results. Chosen with DB_ADAPTER (default "memory", which forgets
 * everything on restart: fine to try the app, not for production):
 *   memory    in-process array
 *   postgres  DATABASE_URL, needs the `pg` package (pnpm add pg)
 *   supabase  SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) + SUPABASE_SERVICE_ROLE_KEY
 */
const factories: Record<string, ResultsRepositoryFactory> = {
  memory: () => createMemoryRepository(),

  postgres: () => {
    const url = process.env.DATABASE_URL
    if (!url) throw new AdapterConfigError('DB_ADAPTER=postgres requires DATABASE_URL')
    // Resolved at runtime so `pg` stays an optional dependency and the bundler never tries to include it.
    let Pool: new (config: { connectionString: string }) => { query: (t: string, v?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> }
    try {
      // eslint-disable-next-line no-eval
      Pool = eval('require')('pg').Pool
    } catch {
      throw new AdapterConfigError('DB_ADAPTER=postgres requires the "pg" package: pnpm add pg')
    }
    return createPostgresRepository(new Pool({ connectionString: url }))
  },

  supabase: async () => {
    const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key) throw new AdapterConfigError('DB_ADAPTER=supabase requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY')
    const [{ createClient }, { createSupabaseRepository }] = await Promise.all([
      import('@supabase/supabase-js'),
      import('./adapters/supabase'),
    ])
    return createSupabaseRepository(createClient(url, key, { auth: { persistSession: false } }))
  },
}

export function registerServerAdapter(name: string, factory: ResultsRepositoryFactory) {
  factories[name] = factory
}

// survive dev hot reloads: otherwise the memory adapter would be wiped on every edit
const globalForDb = globalThis as unknown as { __ordergameRepo?: Promise<ResultsRepository>; __ordergameRepoName?: string }

export function getServerRepository(): Promise<ResultsRepository> {
  const name = process.env.DB_ADAPTER || 'memory'
  if (!globalForDb.__ordergameRepo || globalForDb.__ordergameRepoName !== name) {
    const factory = factories[name]
    if (!factory) throw new AdapterConfigError(`unknown DB_ADAPTER "${name}"`)
    globalForDb.__ordergameRepoName = name
    globalForDb.__ordergameRepo = Promise.resolve().then(factory)
    // a failed init must not stay cached forever
    globalForDb.__ordergameRepo.catch(() => (globalForDb.__ordergameRepo = undefined))
  }
  return globalForDb.__ordergameRepo
}
