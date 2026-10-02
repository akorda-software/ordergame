import { MAX_ATTEMPTS } from './game'

const KEY = 'ordergame:stats:v1'

export interface Stats {
  played: number
  wins: number
  streak: number
  maxStreak: number
  /** distribution[n - 1] = games won in n attempts */
  distribution: number[]
}

export const emptyStats = (): Stats => ({
  played: 0,
  wins: 0,
  streak: 0,
  maxStreak: 0,
  distribution: Array(MAX_ATTEMPTS).fill(0),
})

export function loadStats(): Stats {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptyStats()
    const parsed = JSON.parse(raw) as Partial<Stats>
    const base = emptyStats()
    return {
      played: parsed.played ?? 0,
      wins: parsed.wins ?? 0,
      streak: parsed.streak ?? 0,
      maxStreak: parsed.maxStreak ?? 0,
      distribution: base.distribution.map((_, i) => parsed.distribution?.[i] ?? 0),
    }
  } catch {
    return emptyStats()
  }
}

export function recordGame(won: boolean, attempts: number): Stats {
  const stats = loadStats()
  stats.played += 1
  if (won) {
    stats.wins += 1
    stats.streak += 1
    stats.maxStreak = Math.max(stats.maxStreak, stats.streak)
    stats.distribution[attempts - 1] += 1
  } else {
    stats.streak = 0
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(stats))
  } catch {
    // storage unavailable (private mode): stats just don't persist
  }
  return stats
}
