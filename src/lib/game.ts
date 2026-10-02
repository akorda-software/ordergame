import { GEM_IDS, type GemId } from './gems'
import type { Rng } from './rng'

export const SLOTS = 5
export const MAX_ATTEMPTS = 7

export interface Attempt {
  order: GemId[]
  score: number
}

export function shuffled<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function scoreOrder(order: readonly GemId[], solution: readonly GemId[]): number {
  return order.reduce((total, gem, i) => total + (gem === solution[i] ? 1 : 0), 0)
}

export function sameOrder(a: readonly GemId[], b: readonly GemId[]): boolean {
  return a.length === b.length && a.every((gem, i) => gem === b[i])
}

export interface NewGame {
  solution: GemId[]
  /** the order the tray starts in, before the shuffle animation */
  start: GemId[]
  /** swaps (by index) that the shuffle animation plays, ending on `end` */
  swaps: [number, number][]
  end: GemId[]
}

/**
 * Picks the 5 gems of this round, a solution, and a scripted shuffle whose result
 * never equals the solution (so the game can't be won without playing).
 */
export function createGame(rng: Rng = Math.random, shuffleSteps = 10): NewGame {
  const pool = shuffled(GEM_IDS, rng).slice(0, SLOTS)
  const solution = shuffled(pool, rng)
  const start = shuffled(pool, rng)

  const swaps: [number, number][] = []
  let end = [...start]
  const swap = (i: number, j: number) => {
    swaps.push([i, j])
    ;[end[i], end[j]] = [end[j], end[i]]
  }

  let last = -1
  for (let s = 0; s < shuffleSteps; s++) {
    let i = Math.floor(rng() * SLOTS)
    // avoid moving the same slot twice in a row, it reads as a stutter
    while (i === last) i = Math.floor(rng() * SLOTS)
    let j = Math.floor(rng() * SLOTS)
    while (j === i) j = Math.floor(rng() * SLOTS)
    swap(i, j)
    last = j
  }
  if (sameOrder(end, solution)) swap(0, 1)

  return { solution, start, swaps, end }
}

export function shareText(history: readonly Attempt[], won: boolean, dailyKey?: string | null): string {
  const rows = history.map(({ score }) => '🟩'.repeat(score) + '⬛'.repeat(SLOTS - score))
  const result = won ? `${history.length}/${MAX_ATTEMPTS}` : `X/${MAX_ATTEMPTS}`
  const title = dailyKey ? `Order Game 💎 Reto ${dailyKey} ${result}` : `Order Game 💎 ${result}`
  return [title, '', ...rows].join('\n')
}
