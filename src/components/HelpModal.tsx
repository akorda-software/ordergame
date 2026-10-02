'use client'

import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Modal } from './Modal'
import { Gem } from './Gem'
import { ScoreBadge } from './ScoreBadge'
import { MAX_ATTEMPTS, SLOTS } from '@/lib/game'
import type { GemId } from '@/lib/gems'

const EXAMPLE: GemId[] = ['violet', 'yellow', 'rose', 'cyan', 'green']

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-500 font-display text-sm font-bold text-white">
        {n}
      </span>
      <p className="pt-0.5 text-[0.95rem] leading-snug text-fg/85">{children}</p>
    </li>
  )
}

export function HelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} label="Cómo se juega">
      <div className="text-center">
        <h2 className="font-display text-3xl font-bold">
          <span className="text-gradient">Cómo se juega</span>
        </h2>
        <p className="mt-2 text-sm text-muted">Descubre el orden secreto de las gemas.</p>
      </div>

      <div className="board mt-6 flex items-center justify-center gap-3 rounded-2xl bg-fg/[0.04] p-4" style={{ ['--gem' as string]: '2.6rem' }}>
        <div className="flex gap-1.5">
          {EXAMPLE.map((id, i) => (
            <motion.div
              key={id}
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.18, ease: 'easeInOut' }}
            >
              <Gem id={id} />
            </motion.div>
          ))}
        </div>
        <ScoreBadge score={2} delay={0.3} />
      </div>

      <ol className="mt-6 space-y-4">
        <Step n={1}>
          La solución es un orden secreto de estas {SLOTS} gemas. Se mezclan al empezar.
        </Step>
        <Step n={2}>
          <b>Arrastra</b> las gemas, o <b>toca dos</b> para intercambiarlas, y pulsa <b>Comprobar</b>.
        </Step>
        <Step n={3}>
          Te diremos <b>cuántas están en su sitio exacto</b>, pero no cuáles. ¡Deduce el resto!
        </Step>
        <Step n={4}>
          Tienes <b>{MAX_ATTEMPTS} intentos</b>. Cada gema tiene su propio símbolo, por si no distingues bien los colores.
        </Step>
      </ol>

      <button onClick={onClose} className="btn btn-primary mt-7 w-full">
        ¡A jugar!
      </button>
    </Modal>
  )
}
