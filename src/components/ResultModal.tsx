'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { FiCheck, FiRotateCw, FiShare2 } from 'react-icons/fi'
import { msUntilNextDaily } from '@/lib/daily'
import type { GameMode } from '@/lib/db/types'
import { Modal } from './Modal'
import { Gem } from './Gem'
import { StatsPanel } from './StatsPanel'
import { MAX_ATTEMPTS, shareText, type Attempt } from '@/lib/game'
import type { GemId } from '@/lib/gems'
import type { Stats } from '@/lib/stats'

interface ResultModalProps {
  open: boolean
  onClose: () => void
  onPlayAgain: () => void
  won: boolean
  solution: GemId[]
  history: Attempt[]
  stats: Stats | null
  mode: GameMode
  dailyKey: string | null
}

function NextDailyCountdown() {
  const [ms, setMs] = useState(msUntilNextDaily)
  useEffect(() => {
    const t = setInterval(() => setMs(msUntilNextDaily()), 1000)
    return () => clearInterval(t)
  }, [])
  const s = Math.floor(ms / 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    <p className="mt-5 text-center text-sm text-muted">
      Próximo reto en <b className="font-display tabular-nums text-fg">{pad(Math.floor(s / 3600))}:{pad(Math.floor((s % 3600) / 60))}:{pad(s % 60)}</b>
    </p>
  )
}

function verdict(attempts: number) {
  if (attempts === 1) return '¡A la primera! Eso es suerte o brujería.'
  if (attempts <= 3) return '¡Increíble! Tienes un ojo clínico.'
  if (attempts <= 5) return 'Gran partida. Buen razonamiento.'
  return '¡Por los pelos! Lo importante es ganar.'
}

export function ResultModal({ open, onClose, onPlayAgain, ...live }: ResultModalProps) {
  const [copied, setCopied] = useState(false)
  // Freeze what the dialog shows while it is open: when "play again" resets the game the
  // exit animation must not flash the next round's solution.
  const frozen = useRef(live)
  if (open) frozen.current = live
  const { won, solution, history, stats, mode, dailyKey } = frozen.current

  const share = async () => {
    const text = shareText(history, won, mode === 'daily' ? dailyKey : null) + '\n' + window.location.origin
    try {
      if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) {
        await navigator.share({ text })
        return
      }
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // share sheet dismissed or clipboard unavailable
    }
  }

  return (
    <Modal open={open} onClose={onClose} label={won ? 'Victoria' : 'Derrota'}>
      <div className="text-center">
        <motion.div
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.1 }}
          className="mb-1 text-5xl"
        >
          {won ? '🏆' : '💔'}
        </motion.div>
        <h2 className={`font-display text-3xl font-bold ${won ? '' : 'text-bad'}`}>
          {won ? <span className="text-gradient">¡Lo has resuelto!</span> : 'Sin intentos'}
        </h2>
        <p className="mt-2 text-sm text-muted">
          {won
            ? `${verdict(history.length)} Lo conseguiste en ${history.length} de ${MAX_ATTEMPTS} intentos.`
            : 'Esta vez se te escapó. El orden correcto era:'}
        </p>
      </div>

      <div className="board mt-5 flex justify-center gap-2" style={{ ['--gem' as string]: 'clamp(2.6rem, 13vw, 3.4rem)' }}>
        {solution.map((id, i) => (
          <motion.div
            key={id}
            initial={{ opacity: 0, y: 24, rotateY: 180, scale: 0.6 }}
            animate={{ opacity: 1, y: 0, rotateY: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 16, delay: 0.25 + i * 0.12 }}
            style={{ perspective: 600 }}
          >
            <Gem id={id} />
          </motion.div>
        ))}
      </div>

      {stats && (
        <div className="mt-7 border-t border-line/10 pt-6">
          <StatsPanel stats={stats} highlight={won ? history.length : undefined} />
        </div>
      )}

      {mode === 'daily' && <NextDailyCountdown />}

      <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
        <button onClick={share} className="btn btn-ghost flex-1">
          {copied ? <FiCheck /> : <FiShare2 />}
          {copied ? '¡Copiado!' : 'Compartir'}
        </button>
        <button onClick={onPlayAgain} className={`btn flex-1 ${won ? 'btn-success' : 'btn-primary'}`}>
          <FiRotateCw />
          {mode === 'daily' ? 'Partida libre' : 'Jugar de nuevo'}
        </button>
      </div>
    </Modal>
  )
}
