'use client'

import { memo, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Reorder, motion } from 'framer-motion'
import { Gem } from './Gem'
import { ScoreBadge } from './ScoreBadge'
import { GEMS, type GemId } from '@/lib/gems'
import { MAX_ATTEMPTS, SLOTS, type Attempt } from '@/lib/game'
import { play } from '@/lib/sound'
import { REVEAL_STAGGER_S, type Phase } from '@/hooks/useOrderGame'

interface GameBoardProps {
  tray: GemId[]
  history: Attempt[]
  phase: Phase
  onReorder: (next: GemId[]) => void
  onSwap: (a: number, b: number) => void
}

// module-level so the reference is stable and the pop doesn't replay on re-render
const LOCK_IN = { scale: [1, 1.22, 1], y: [0, -7, 0] }

const GAP = { gap: 'var(--gap)' }

function Row({ active, won, children }: { active?: boolean; won?: boolean; children: ReactNode }) {
  return (
    <div
      className={`glass relative flex items-center justify-between gap-2 rounded-2xl px-2.5 py-2 transition-shadow duration-500 sm:px-3.5 sm:py-2.5 ${
        active ? 'row-active' : ''
      } ${won ? 'row-won' : ''}`}
    >
      {children}
    </div>
  )
}

function RowNumber({ n }: { n: number }) {
  return <span className="hidden w-4 flex-none text-center font-display text-xs font-bold text-muted/70 sm:block">{n}</span>
}

interface DoneRowProps {
  attempt: Attempt
  n: number
  perfect: boolean
}

// Rows that are already played never change while the active row is being dragged, so skip re-rendering them.
const DoneRow = memo(function DoneRow({ attempt, n, perfect }: DoneRowProps) {
  return (
    <Row won={perfect}>
      <RowNumber n={n} />
      <ul className="flex" style={GAP}>
        {attempt.order.map((id, i) => (
          <motion.li
            key={id}
            className="list-none"
            animate={LOCK_IN}
            transition={{ duration: 0.5, delay: i * REVEAL_STAGGER_S, ease: 'easeOut' }}
          >
            <Gem id={id} />
          </motion.li>
        ))}
      </ul>
      <ScoreBadge score={attempt.score} delay={SLOTS * REVEAL_STAGGER_S + 0.05} />
    </Row>
  )
})

const EmptyRow = memo(function EmptyRow({ n }: { n: number }) {
  return (
    <Row>
      <RowNumber n={n} />
      <div className="flex opacity-80" style={GAP}>
        {Array.from({ length: SLOTS }, (_, i) => (
          <span key={i} className="slot-empty" />
        ))}
      </div>
      <div className="slot-empty !rounded-full opacity-60" />
    </Row>
  )
})

export function GameBoard({ tray, history, phase, onReorder, onSwap }: GameBoardProps) {
  const [selected, setSelected] = useState<GemId | null>(null)
  // A drag also ends in a pointer-up, which framer-motion reports as a tap. Without this guard the gem
  // that was just dropped would end up "selected" for a tap-to-swap.
  const dragging = useRef(false)
  const lastDragEnd = useRef(0)
  const locked = phase !== 'playing'
  const attemptIndex = phase === 'won' || phase === 'lost' ? -1 : history.length

  useEffect(() => {
    if (locked) setSelected(null)
  }, [locked])

  const handleReorder = (next: GemId[]) => {
    onReorder(next)
    play('tick', 2)
  }

  const handleTap = (id: GemId) => {
    if (locked || dragging.current || performance.now() - lastDragEnd.current < 250) return
    if (selected === null) {
      setSelected(id)
      play('pick')
    } else if (selected === id) {
      setSelected(null)
    } else {
      onSwap(tray.indexOf(selected), tray.indexOf(id))
      setSelected(null)
      play('swap')
    }
  }

  const handleKey = (e: KeyboardEvent, id: GemId) => {
    if (locked) return
    const i = tray.indexOf(id)
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      handleTap(id)
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      const j = i + (e.key === 'ArrowLeft' ? -1 : 1)
      if (j < 0 || j >= tray.length) return
      onSwap(i, j)
      play('swap')
      // the DOM node can be re-inserted by the reorder, so hand focus back afterwards
      requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-gem="${id}"]`)?.focus())
    }
  }

  return (
    <div className={`board mx-auto w-full max-w-lg space-y-1.5 sm:space-y-2 ${phase === 'lost' ? 'animate-shake' : ''}`}>
      {Array.from({ length: MAX_ATTEMPTS }, (_, row) => {
        const done = history[row]

        if (done) {
          return <DoneRow key={row} attempt={done} n={row + 1} perfect={done.score === SLOTS && phase !== 'revealing'} />
        }

        if (row === attemptIndex) {
          return (
            <Row key={row} active>
              <RowNumber n={row + 1} />
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                <Reorder.Group axis="x" values={tray} onReorder={handleReorder} as="ul" className="flex" style={GAP}>
                  {tray.map((id) => {
                    const isSelected = selected === id
                    return (
                      <Reorder.Item
                        key={id}
                        value={id}
                        as="li"
                        data-gem={id}
                        role="button"
                        tabIndex={locked ? -1 : 0}
                        aria-label={`Gema ${GEMS[id].name}, posición ${tray.indexOf(id) + 1} de ${SLOTS}`}
                        aria-pressed={isSelected}
                        dragListener={!locked}
                        className={`relative list-none touch-pan-y select-none outline-none ${locked ? '' : 'cursor-grab active:cursor-grabbing'}`}
                        style={{ WebkitTouchCallout: 'none' }}
                        whileDrag={{ scale: 1.16, zIndex: 30 }}
                        transition={{ type: 'spring', stiffness: 520, damping: 34 }}
                        onDragStart={() => {
                          dragging.current = true
                          setSelected(null)
                          play('pick')
                        }}
                        onDragEnd={() => {
                          dragging.current = false
                          lastDragEnd.current = performance.now()
                        }}
                        onTap={() => handleTap(id)}
                        onKeyDown={(e: KeyboardEvent) => handleKey(e, id)}
                      >
                        <motion.div
                          animate={{ y: isSelected ? -9 : 0, scale: isSelected ? 1.08 : 1 }}
                          whileHover={locked ? undefined : { y: isSelected ? -9 : -3 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                        >
                          <Gem id={id} />
                          {isSelected && (
                            <span className="pointer-events-none absolute -inset-[5px] animate-glowPulse rounded-[34%] border-2 border-white/90 shadow-[0_0_18px_rgb(255_255_255/0.6)]" />
                          )}
                        </motion.div>
                      </Reorder.Item>
                    )
                  })}
                </Reorder.Group>
              </motion.div>
              <ScoreBadge score={null} />
            </Row>
          )
        }

        return <EmptyRow key={row} n={row + 1} />
      })}
    </div>
  )
}
