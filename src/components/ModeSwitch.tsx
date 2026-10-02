'use client'

import { motion } from 'framer-motion'
import { FiCalendar, FiShuffle } from 'react-icons/fi'
import type { GameMode } from '@/lib/db/types'

const OPTIONS: { id: GameMode; label: string; icon: typeof FiShuffle }[] = [
  { id: 'free', label: 'Libre', icon: FiShuffle },
  { id: 'daily', label: 'Reto diario', icon: FiCalendar },
]

export function ModeSwitch({ mode, onChange }: { mode: GameMode; onChange: (mode: GameMode) => void }) {
  return (
    <div role="tablist" aria-label="Modo de juego" className="glass mb-4 flex w-full max-w-xs rounded-full p-1">
      {OPTIONS.map(({ id, label, icon: Icon }) => {
        const active = mode === id
        return (
          <button
            key={id}
            role="tab"
            aria-selected={active}
            onClick={() => !active && onChange(id)}
            className={`relative flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 font-display text-sm font-semibold transition-colors ${
              active ? 'text-white' : 'text-muted hover:text-fg'
            }`}
          >
            {active && (
              <motion.span
                layoutId="mode-pill"
                className="absolute inset-0 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 shadow-[0_6px_18px_-6px_rgb(168_85_247/0.8)]"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              />
            )}
            <span className="relative flex items-center gap-1.5">
              <Icon size={15} />
              {label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
