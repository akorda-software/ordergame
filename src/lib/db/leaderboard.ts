import type { GameResult, LeaderboardEntry } from './types'

/** Ranking order: most wins, then fewest attempts on average, then whoever got there first. */
export function compareEntries(a: LeaderboardEntry, b: LeaderboardEntry): number {
  if (a.wins !== b.wins) return b.wins - a.wins
  if (a.avgAttempts !== b.avgAttempts) {
    if (a.avgAttempts === null) return 1
    if (b.avgAttempts === null) return -1
    return a.avgAttempts - b.avgAttempts
  }
  return a.firstAt < b.firstAt ? -1 : a.firstAt > b.firstAt ? 1 : 0
}

/** Aggregates raw results per player. Adapters without server-side aggregation can reuse this. */
export function computeLeaderboard(results: readonly GameResult[], limit = 20): LeaderboardEntry[] {
  const byPlayer = new Map<string, GameResult[]>()
  for (const r of results) {
    const list = byPlayer.get(r.playerId)
    if (list) list.push(r)
    else byPlayer.set(r.playerId, [r])
  }

  const entries: LeaderboardEntry[] = []
  byPlayer.forEach((rows, playerId) => {
    const wins = rows.filter((r) => r.won)
    const newest = rows.reduce((a, b) => (a.createdAt >= b.createdAt ? a : b))
    entries.push({
      playerId,
      playerName: newest.playerName,
      played: rows.length,
      wins: wins.length,
      avgAttempts: wins.length ? wins.reduce((s, r) => s + r.attempts, 0) / wins.length : null,
      bestAttempts: wins.length ? Math.min(...wins.map((r) => r.attempts)) : null,
      firstAt: rows.reduce((a, b) => (a.createdAt <= b.createdAt ? a : b)).createdAt,
    })
  })
  return entries.sort(compareEntries).slice(0, limit)
}
