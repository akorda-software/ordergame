'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { GemId } from '@/lib/gems'
import { MAX_ATTEMPTS, SLOTS, createGame, sameOrder, scoreOrder, type Attempt, type NewGame } from '@/lib/game'
import { loadDaily, saveDaily, todayKey } from '@/lib/daily'
import { seededRng } from '@/lib/rng'
import { play } from '@/lib/sound'
import { loadStats, recordGame, type Stats } from '@/lib/stats'
import type { GameMode } from '@/lib/db/types'

export type Phase = 'shuffling' | 'playing' | 'revealing' | 'won' | 'lost'

const SHUFFLE_DELAY_MS = 450
const SHUFFLE_STEP_MS = 95
/** per-gem stagger of the lock-in animation, mirrored in the board */
export const REVEAL_STAGGER_S = 0.09
const REVEAL_MS = (SLOTS * REVEAL_STAGGER_S + 0.75) * 1000
const MODE_KEY = 'ordergame:mode'

export type SubmitResult = 'ok' | 'duplicate' | 'busy'

export interface FinishedGame {
  mode: GameMode
  dailyKey: string | null
  won: boolean
  history: Attempt[]
}

interface Options {
  /** called once per round, at the moment it really ends (never for a daily restored from storage) */
  onFinish?: (game: FinishedGame) => void
}

export function useOrderGame({ onFinish }: Options = {}) {
  const [solution, setSolution] = useState<GemId[]>([])
  const [tray, setTrayState] = useState<GemId[]>([])
  const [history, setHistory] = useState<Attempt[]>([])
  const [phase, setPhase] = useState<Phase>('shuffling')
  const [stats, setStats] = useState<Stats | null>(null)
  const [round, setRound] = useState(0)
  const [mode, setMode] = useState<GameMode>('free')
  const [dailyKey, setDailyKey] = useState<string | null>(null)
  const timers = useRef<number[]>([])
  // always-fresh copies for callbacks that fire from timers
  const phaseRef = useRef(phase)
  phaseRef.current = phase
  const onFinishRef = useRef(onFinish)
  onFinishRef.current = onFinish

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }, [])

  const clearTimers = useCallback(() => {
    timers.current.forEach(window.clearTimeout)
    timers.current = []
  }, [])

  const playShuffle = useCallback(
    (game: NewGame) => {
      setTrayState(game.start)
      setPhase('shuffling')
      game.swaps.forEach(([i, j], step) => {
        later(() => {
          setTrayState((prev) => {
            const next = [...prev]
            ;[next[i], next[j]] = [next[j], next[i]]
            return next
          })
          play('tick', step % 5)
        }, SHUFFLE_DELAY_MS + step * SHUFFLE_STEP_MS)
      })
      later(() => setPhase('playing'), SHUFFLE_DELAY_MS + game.swaps.length * SHUFFLE_STEP_MS + 250)
    },
    [later],
  )

  const start = useCallback(
    (nextMode: GameMode) => {
      clearTimers()
      setMode(nextMode)
      setStats(null)
      setRound((r) => r + 1)
      try {
        localStorage.setItem(MODE_KEY, nextMode)
      } catch {
        // ignore
      }

      if (nextMode === 'free') {
        const game = createGame()
        setDailyKey(null)
        setSolution(game.solution)
        setHistory([])
        playShuffle(game)
        return
      }

      // daily: same puzzle for everyone (seeded by the UTC date), progress survives reloads
      const key = todayKey()
      const game = createGame(seededRng(key))
      setDailyKey(key)
      setSolution(game.solution)
      const saved = loadDaily(key)
      if (saved && saved.length > 0) {
        const last = saved[saved.length - 1]
        const won = last.score === SLOTS
        const lost = !won && saved.length >= MAX_ATTEMPTS
        setHistory(saved)
        setTrayState(last.order)
        setPhase(won ? 'won' : lost ? 'lost' : 'playing')
        if (won || lost) setStats(loadStats())
        return
      }
      setHistory([])
      playShuffle(game)
    },
    [clearTimers, playShuffle],
  )

  useEffect(() => {
    let saved: GameMode = 'free'
    try {
      if (localStorage.getItem(MODE_KEY) === 'daily') saved = 'daily'
    } catch {
      // ignore
    }
    start(saved)
    return clearTimers
  }, [start, clearTimers])

  const setTray = useCallback((next: GemId[]) => {
    if (phaseRef.current === 'playing') setTrayState(next)
  }, [])

  const swap = useCallback((a: number, b: number) => {
    if (phaseRef.current !== 'playing') return
    setTrayState((prev) => {
      const next = [...prev]
      ;[next[a], next[b]] = [next[b], next[a]]
      return next
    })
  }, [])

  const submit = useCallback((): SubmitResult => {
    if (phase !== 'playing') return 'busy'
    if (history.some((attempt) => sameOrder(attempt.order, tray))) return 'duplicate'

    const score = scoreOrder(tray, solution)
    const attempt: Attempt = { order: [...tray], score }
    const nextHistory = [...history, attempt]
    const won = score === SLOTS
    const lost = !won && nextHistory.length >= MAX_ATTEMPTS

    setHistory(nextHistory)
    setPhase('revealing')
    if (mode === 'daily' && dailyKey) saveDaily(dailyKey, nextHistory)

    for (let i = 0; i < SLOTS; i++) later(() => play('lock', i), i * REVEAL_STAGGER_S * 1000)
    later(() => play('score', score), SLOTS * REVEAL_STAGGER_S * 1000 + 120)

    later(() => {
      if (won || lost) {
        setStats(recordGame(won, nextHistory.length))
        play(won ? 'win' : 'lose')
        onFinishRef.current?.({ mode, dailyKey, won, history: nextHistory })
      }
      setPhase(won ? 'won' : lost ? 'lost' : 'playing')
    }, REVEAL_MS)

    return 'ok'
  }, [phase, history, tray, solution, mode, dailyKey, later])

  return { solution, tray, history, phase, stats, round, mode, dailyKey, setTray, swap, submit, start }
}
