import type { Attempt } from './game'

const KEY = 'ordergame:daily:v1'

/** The daily puzzle is identified by its UTC date so everyone, everywhere, gets the same one. */
export function todayKey(now = new Date()): string {
  return now.toISOString().slice(0, 10)
}

export function msUntilNextDaily(now = new Date()): number {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  return next - now.getTime()
}

interface DailyProgress {
  key: string
  history: Attempt[]
}

/** Progress of today's puzzle, so a reload can't be used to get fresh attempts. */
export function loadDaily(key: string): Attempt[] | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const saved = JSON.parse(raw) as DailyProgress
    return saved.key === key && Array.isArray(saved.history) ? saved.history : null
  } catch {
    return null
  }
}

export function saveDaily(key: string, history: Attempt[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ key, history } satisfies DailyProgress))
  } catch {
    // storage unavailable: the daily simply won't survive a reload
  }
}
