import type { GameResult, LeaderboardEntry, LeaderboardQuery, NewGameResult, ResultsFilter, ResultsRepository } from '../types'

export interface HttpRepositoryOptions {
  /** endpoint implementing the REST contract below. Defaults to the bundled Next route. */
  baseUrl?: string
  headers?: () => Record<string, string> | Promise<Record<string, string>>
  fetch?: typeof fetch
}

/**
 * Talks to any service that implements:
 *   POST {baseUrl}                                  body: NewGameResult      -> GameResult
 *   GET  {baseUrl}?view=list&playerId&mode&dailyKey&limit    -> GameResult[]
 *   GET  {baseUrl}?view=leaderboard&mode&dailyKey&limit      -> LeaderboardEntry[]
 * The bundled `/api/results` route is one implementation; a Go, Rails or serverless backend can be another.
 */
export function createHttpRepository({ baseUrl = '/api/results', headers, fetch: fetchImpl }: HttpRepositoryOptions = {}): ResultsRepository {
  const request = async <T>(url: string, init?: RequestInit): Promise<T> => {
    const f = fetchImpl ?? fetch
    const extra = headers ? await headers() : {}
    const res = await f(url, { ...init, headers: { 'Content-Type': 'application/json', ...extra, ...init?.headers } })
    if (!res.ok) {
      const detail = await res.text().catch(() => '')
      throw new Error(`results service ${res.status}${detail ? `: ${detail}` : ''}`)
    }
    return (await res.json()) as T
  }

  const qs = (params: Record<string, string | number | undefined>) => {
    const search = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => v !== undefined && search.set(k, String(v)))
    return search.toString()
  }

  return {
    name: 'http',
    saveResult: (result: NewGameResult) => request<GameResult>(baseUrl, { method: 'POST', body: JSON.stringify(result) }),
    listResults: (filter: ResultsFilter = {}) => request<GameResult[]>(`${baseUrl}?${qs({ view: 'list', ...filter })}`),
    getLeaderboard: (query: LeaderboardQuery = {}) => request<LeaderboardEntry[]>(`${baseUrl}?${qs({ view: 'leaderboard', ...query })}`),
  }
}
