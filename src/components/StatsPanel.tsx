'use client'

import { motion } from 'framer-motion'
import { MAX_ATTEMPTS } from '@/lib/game'
import type { Stats } from '@/lib/stats'

interface StatsPanelProps {
  stats: Stats
  /** attempt count of the game that just ended, highlighted in the chart */
  highlight?: number
}

export function StatsPanel({ stats, highlight }: StatsPanelProps) {
  const winRate = stats.played ? Math.round((stats.wins / stats.played) * 100) : 0
  const max = Math.max(1, ...stats.distribution)
  const figures = [
    { label: 'Partidas', value: stats.played },
    { label: 'Victorias', value: `${winRate}%` },
    { label: 'Racha', value: stats.streak },
    { label: 'Mejor racha', value: stats.maxStreak },
  ]

  return (
    <div className="w-full">
      <div className="grid grid-cols-4 gap-2 text-center">
        {figures.map((f) => (
          <div key={f.label}>
            <div className="font-display text-3xl font-bold leading-none">{f.value}</div>
            <div className="mt-1.5 text-[0.68rem] font-medium uppercase leading-tight tracking-wider text-muted">{f.label}</div>
          </div>
        ))}
      </div>

      <h3 className="mb-3 mt-6 text-center text-xs font-semibold uppercase tracking-widest text-muted">
        Victorias por intentos
      </h3>
      <div className="space-y-1.5">
        {stats.distribution.map((count, i) => {
          const active = highlight === i + 1
          const fill = active
            ? 'bg-gradient-to-r from-emerald-500 to-green-400 text-white'
            : count
              ? 'bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white'
              : 'bg-fg/10 text-muted'
          return (
            <div key={i} className="flex items-center gap-2 text-sm">
              <span className="w-3 text-right font-display font-semibold text-muted">{i + 1}</span>
              <div className="flex-1">
                <motion.div
                  className={`flex h-6 items-center justify-end rounded-md px-2 text-xs font-bold ${fill}`}
                  style={{ minWidth: '1.75rem' }}
                  initial={{ width: '1.75rem' }}
                  animate={{ width: `${(count / max) * 100}%` }}
                  transition={{ duration: 0.7, delay: 0.1 + i * 0.05, ease: 'easeOut' }}
                >
                  {count}
                </motion.div>
              </div>
            </div>
          )
        })}
      </div>
      <p className="mt-3 text-center text-xs text-muted">Máximo {MAX_ATTEMPTS} intentos por partida</p>
    </div>
  )
}
