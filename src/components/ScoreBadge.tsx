'use client'

import { motion } from 'framer-motion'
import { SLOTS } from '@/lib/game'

interface ScoreBadgeProps {
  /** `null` renders the "?" placeholder of the row being played */
  score: number | null
  /** seconds to wait before the reveal animation starts */
  delay?: number
  muted?: boolean
}

const R = 19
const C = 2 * Math.PI * R

function tone(score: number) {
  if (score === SLOTS) return 'text-ok'
  if (score >= 3) return 'text-accent'
  if (score >= 1) return 'text-warn'
  return 'text-muted'
}

/** Circular gauge showing how many gems are in their exact place. */
export function ScoreBadge({ score, delay = 0, muted = false }: ScoreBadgeProps) {
  const pending = score === null
  const perfect = score === SLOTS

  return (
    <motion.div
      className={`relative grid flex-none place-items-center ${pending || muted ? 'text-muted' : tone(score)}`}
      style={{ width: 'var(--gem)', height: 'var(--gem)' }}
      initial={pending ? false : { scale: 0, rotate: -90 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 420, damping: 16, delay }}
    >
      {perfect && (
        <motion.span
          className="absolute inset-[-6px] rounded-full bg-ok/30 blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: delay + 0.2 }}
        />
      )}
      <svg viewBox="0 0 44 44" className="absolute inset-0 h-full w-full -rotate-90">
        <circle cx="22" cy="22" r={R} fill="none" stroke="currentColor" strokeOpacity={pending ? 0.35 : 0.18} strokeWidth="3.5" strokeDasharray={pending ? '3 5' : undefined} strokeLinecap="round" />
        {!pending && score > 0 && (
          <motion.circle
            cx="22"
            cy="22"
            r={R}
            fill="none"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={C}
            initial={{ strokeDashoffset: C }}
            animate={{ strokeDashoffset: C * (1 - score / SLOTS) }}
            transition={{ duration: 0.6, delay: delay + 0.1, ease: 'easeOut' }}
          />
        )}
      </svg>
      <motion.span
        className="relative font-display text-[calc(var(--gem)*0.45)] font-bold leading-none"
        initial={pending ? false : { opacity: 0, scale: 0.4 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: delay + 0.15, type: 'spring', stiffness: 500, damping: 14 }}
      >
        {pending ? '?' : score}
      </motion.span>
    </motion.div>
  )
}
