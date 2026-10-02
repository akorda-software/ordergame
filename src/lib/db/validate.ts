import { MAX_ATTEMPTS, SLOTS } from '../game'
import type { NewGameResult } from './types'

const DAILY_KEY = /^\d{4}-\d{2}-\d{2}$/

type Validation = { ok: true; value: NewGameResult } | { ok: false; error: string }

const isInt = (n: unknown, min: number, max: number): n is number => Number.isInteger(n) && (n as number) >= min && (n as number) <= max

/** Shared by the API route and any adapter that wants to refuse garbage before storing it. */
export function validateNewResult(input: unknown): Validation {
  if (typeof input !== 'object' || input === null) return { ok: false, error: 'body must be an object' }
  const r = input as Record<string, unknown>

  if (typeof r.playerId !== 'string' || r.playerId.length < 1 || r.playerId.length > 64) return { ok: false, error: 'invalid playerId' }
  if (typeof r.playerName !== 'string' || !r.playerName.trim() || r.playerName.length > 40) return { ok: false, error: 'invalid playerName' }
  if (r.userId !== null && r.userId !== undefined && (typeof r.userId !== 'string' || r.userId.length > 64)) return { ok: false, error: 'invalid userId' }
  if (r.mode !== 'free' && r.mode !== 'daily') return { ok: false, error: 'invalid mode' }
  if (r.mode === 'daily' ? typeof r.dailyKey !== 'string' || !DAILY_KEY.test(r.dailyKey) : r.dailyKey !== null && r.dailyKey !== undefined) {
    return { ok: false, error: 'dailyKey is required for daily results (YYYY-MM-DD) and forbidden otherwise' }
  }
  if (typeof r.won !== 'boolean') return { ok: false, error: 'invalid won' }
  if (!isInt(r.attempts, 1, MAX_ATTEMPTS)) return { ok: false, error: 'invalid attempts' }
  if (!Array.isArray(r.scores) || r.scores.length !== r.attempts || !r.scores.every((s) => isInt(s, 0, SLOTS))) {
    return { ok: false, error: 'scores must hold one 0-5 value per attempt' }
  }
  const last = r.scores[r.scores.length - 1]
  const finished = r.won ? last === SLOTS : r.attempts === MAX_ATTEMPTS && last !== SLOTS
  if (!finished) return { ok: false, error: 'result is inconsistent: a win ends on 5, a loss uses every attempt' }

  return {
    ok: true,
    value: {
      playerId: r.playerId,
      playerName: r.playerName.trim(),
      userId: (r.userId as string | null | undefined) ?? null,
      mode: r.mode,
      dailyKey: r.mode === 'daily' ? (r.dailyKey as string) : null,
      won: r.won,
      attempts: r.attempts,
      scores: r.scores as number[],
    },
  }
}
