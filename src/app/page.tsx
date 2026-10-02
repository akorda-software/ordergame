'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { ModeSwitch } from '@/components/ModeSwitch'
import { saveGameResult } from '@/lib/db'
import { identityFor, toNewResult } from '@/lib/player'
import type { GameMode } from '@/lib/db/types'
import { AnimatePresence, motion } from 'framer-motion'
import { FiCheck, FiRotateCcw, FiEye } from 'react-icons/fi'
import { GameBoard } from '@/components/GameBoard'
import { Gem } from '@/components/Gem'
import { ResultModal } from '@/components/ResultModal'
import { Confetti } from '@/components/Confetti'
import { useOrderGame, type FinishedGame } from '@/hooks/useOrderGame'
import { MAX_ATTEMPTS } from '@/lib/game'
import { play } from '@/lib/sound'

const RESULT_DELAY_MS = 650
const SHOW_SOLUTION_TOGGLE = process.env.NODE_ENV === 'development'

const STATUS: Record<string, string> = {
  shuffling: 'Mezclando las gemas…',
  playing: 'Arrastra o toca para ordenar',
  revealing: 'Comprobando…',
}

export default function Home() {
  const { user } = useAuth()
  const userRef = useRef(user)
  userRef.current = user

  // Persist every finished round through the configured adapter. A storage failure must never get in the player's way.
  const onFinish = useCallback((game: FinishedGame) => {
    saveGameResult(toNewResult(identityFor(userRef.current), game)).catch((error) => console.warn('[results] could not save', error))
  }, [])

  const { solution, tray, history, phase, stats, round, mode, dailyKey, setTray, swap, submit, start } = useOrderGame({ onFinish })
  const [resultOpen, setResultOpen] = useState(false)
  const [confetti, setConfetti] = useState(0)
  const [notice, setNotice] = useState<string | null>(null)
  const [peek, setPeek] = useState(false)
  const noticeTimer = useRef<number>()

  const won = phase === 'won'
  const over = won || phase === 'lost'
  const used = history.length

  // Open the result modal shortly after the final reveal settles. Confetti only when the win just
  // happened, not when a finished daily is restored after a reload.
  const previousPhase = useRef(phase)
  useEffect(() => {
    const justWon = won && previousPhase.current === 'revealing'
    previousPhase.current = phase
    if (!over) {
      setResultOpen(false)
      return
    }
    const t = window.setTimeout(() => {
      setResultOpen(true)
      if (justWon) setConfetti((n) => n + 1)
    }, RESULT_DELAY_MS)
    return () => window.clearTimeout(t)
  }, [over, won, phase, round])

  const flash = useCallback((message: string) => {
    setNotice(message)
    window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(null), 2200)
  }, [])

  const check = useCallback(() => {
    const result = submit()
    if (result === 'duplicate') {
      play('error')
      flash('Ya probaste ese orden. ¡Prueba otro!')
    }
  }, [submit, flash])

  const playAgain = useCallback(() => {
    setResultOpen(false)
    setPeek(false)
    start('free')
  }, [start])

  const changeMode = useCallback(
    (next: GameMode) => {
      const inProgress = mode === 'free' && history.length > 0 && phase !== 'won' && phase !== 'lost'
      if (inProgress && !window.confirm('Se perderá la partida libre en curso. ¿Cambiar de modo?')) return
      setResultOpen(false)
      setPeek(false)
      start(next)
    },
    [mode, history.length, phase, start],
  )

  // Enter checks the current order (unless a dialog or button already owns the key)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat) return
      const target = e.target as HTMLElement | null
      if (target?.closest('button, a, input, [role="dialog"], [role="button"]')) return
      check()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [check])

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col items-center px-4 pb-10 pt-3 sm:pt-6">
      <Confetti burst={confetti} />

      <ModeSwitch mode={mode} onChange={changeMode} />

      {/* status strip: hint on the left, attempt pips on the right */}
      <div className="mb-3 flex w-full items-center justify-between gap-3 px-1">
        <div className="relative h-5 min-w-0 flex-1 overflow-hidden text-[0.8rem] font-medium text-muted sm:text-sm">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={over ? (won ? 'won' : 'lost') : phase}
              className="absolute inset-0 truncate"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              {over ? (won ? '¡Resuelto! 🎉' : 'Fin de la partida') : mode === 'daily' && phase === 'playing' ? `Reto del ${dailyKey}` : STATUS[phase]}
            </motion.p>
          </AnimatePresence>
        </div>
        <div className="flex flex-none items-center gap-1.5" aria-label={`Intento ${Math.min(used + 1, MAX_ATTEMPTS)} de ${MAX_ATTEMPTS}`}>
          {Array.from({ length: MAX_ATTEMPTS }, (_, i) => {
            const spent = i < used
            const danger = MAX_ATTEMPTS - used <= 2 && !spent
            return (
              <span
                key={i}
                className={`h-2 rounded-full transition-[width,background-color] duration-300 ${spent ? 'w-2 bg-fg/25' : danger ? 'w-4 bg-bad' : 'w-4 bg-gradient-to-r from-violet-500 to-fuchsia-500'}`}
              />
            )
          })}
        </div>
      </div>

      <GameBoard tray={tray} history={history} phase={phase} onReorder={setTray} onSwap={swap} />

      <div className="relative mt-5 flex min-h-[3.5rem] w-full max-w-sm flex-col items-center gap-3">
        <AnimatePresence mode="wait" initial={false}>
          {!over ? (
            <motion.button
              key="check"
              onClick={check}
              disabled={phase !== 'playing'}
              className="btn btn-primary w-full py-4 text-lg"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              whileTap={phase === 'playing' ? { scale: 0.96 } : undefined}
            >
              <FiCheck size={20} strokeWidth={3} />
              Comprobar
              <span className="ml-1 rounded-full bg-white/20 px-2.5 py-0.5 text-sm tabular-nums">
                {MAX_ATTEMPTS - used} {MAX_ATTEMPTS - used === 1 ? 'intento' : 'intentos'}
              </span>
            </motion.button>
          ) : (
            <motion.div
              key="again"
              className="flex w-full gap-2.5"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <button onClick={() => setResultOpen(true)} className="btn btn-ghost flex-1">
                <FiEye /> Resultado
              </button>
              <button onClick={playAgain} className={`btn flex-1 ${won ? 'btn-success' : 'btn-primary'}`}>
                <FiRotateCcw /> {mode === 'daily' ? 'Partida libre' : 'Nueva partida'}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {notice && (
            <motion.div
              role="status"
              className="glass-strong absolute -bottom-12 rounded-full px-4 py-2 text-sm font-medium shadow-lg"
              initial={{ opacity: 0, y: -8, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
            >
              {notice}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!over && used > 0 && mode === 'free' && (
        <button onClick={playAgain} className="mt-16 text-xs font-medium text-muted underline-offset-4 transition-colors hover:text-fg hover:underline">
          Empezar otra partida
        </button>
      )}

      {SHOW_SOLUTION_TOGGLE && (
        <div className="board mt-6 flex flex-col items-center gap-2 text-xs text-muted" style={{ ['--gem' as string]: '1.6rem' }}>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={peek} onChange={(e) => setPeek(e.target.checked)} /> [dev] ver solución
          </label>
          {peek && (
            <div className="flex gap-1.5">
              {solution.map((id) => (
                <span key={id} data-solution={id}>
                  <Gem id={id} />
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <ResultModal
        open={resultOpen}
        onClose={() => setResultOpen(false)}
        onPlayAgain={playAgain}
        won={won}
        solution={solution}
        history={history}
        stats={stats}
        mode={mode}
        dailyKey={dailyKey}
      />
    </main>
  )
}
