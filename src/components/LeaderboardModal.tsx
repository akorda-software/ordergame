'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Modal } from './Modal'
import { useAuth } from '@/context/AuthContext'
import { todayKey } from '@/lib/daily'
import { getRepository, type LeaderboardEntry } from '@/lib/db'
import { identityFor } from '@/lib/player'

type Tab = 'daily' | 'global'
type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; entries: LeaderboardEntry[] }

const MEDALS = ['🥇', '🥈', '🥉']

export function LeaderboardModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth()
  const [tab, setTab] = useState<Tab>('daily')
  const [state, setState] = useState<State>({ status: 'loading' })
  const [me, setMe] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setState({ status: 'loading' })
    setMe(identityFor(user).playerId)
    getRepository()
      .getLeaderboard(tab === 'daily' ? { mode: 'daily', dailyKey: todayKey(), limit: 20 } : { limit: 20 })
      .then((entries) => !cancelled && setState({ status: 'ready', entries }))
      .catch((error) => {
        console.warn('[leaderboard]', error)
        if (!cancelled) setState({ status: 'error' })
      })
    return () => {
      cancelled = true
    }
  }, [open, tab, user])

  return (
    <Modal open={open} onClose={onClose} label="Ranking">
      <h2 className="mb-5 text-center font-display text-2xl font-bold">Ranking</h2>

      <div role="tablist" className="glass mb-5 flex rounded-full p-1">
        {(['daily', 'global'] as const).map((id) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`flex-1 rounded-full py-1.5 text-sm font-semibold transition-colors ${tab === id ? 'bg-fg/15 text-fg' : 'text-muted hover:text-fg'}`}
          >
            {id === 'daily' ? 'Reto de hoy' : 'Global'}
          </button>
        ))}
      </div>

      <div className="min-h-[14rem]">
        <AnimatePresence mode="wait" initial={false}>
          {state.status === 'loading' && (
            <motion.div key="loading" className="grid h-56 place-items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <span className="h-7 w-7 animate-spin rounded-full border-2 border-accent/30 border-t-accent" />
            </motion.div>
          )}

          {state.status === 'error' && (
            <motion.p key="error" className="grid h-56 place-items-center text-center text-sm text-bad" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              No se pudo cargar el ranking.
              <br />
              Inténtalo de nuevo más tarde.
            </motion.p>
          )}

          {state.status === 'ready' && state.entries.length === 0 && (
            <motion.p key="empty" className="grid h-56 place-items-center text-center text-sm text-muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {tab === 'daily' ? 'Nadie ha resuelto el reto de hoy todavía.' : 'Aún no hay partidas registradas.'}
              <br />
              ¡Sé el primero!
            </motion.p>
          )}

          {state.status === 'ready' && state.entries.length > 0 && (
            <motion.ol key={`list-${tab}`} className="space-y-1.5" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.04 } } }}>
              {state.entries.map((entry, i) => {
                const mine = entry.playerId === me
                return (
                  <motion.li
                    key={entry.playerId}
                    variants={{ hidden: { opacity: 0, x: -14 }, show: { opacity: 1, x: 0 } }}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${mine ? 'bg-accent/15 ring-1 ring-accent/50' : 'bg-fg/[0.04]'}`}
                  >
                    <span className="w-7 text-center font-display text-lg font-bold">{MEDALS[i] ?? <span className="text-muted">{i + 1}</span>}</span>
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {entry.playerName}
                      {mine && <span className="ml-1.5 text-xs font-semibold text-accent">tú</span>}
                    </span>
                    <span className="text-right text-sm leading-tight">
                      {tab === 'daily' ? (
                        entry.wins ? (
                          <b className="font-display text-base">{entry.bestAttempts}/7</b>
                        ) : (
                          <span className="text-muted">Falló</span>
                        )
                      ) : (
                        <>
                          <b className="font-display text-base">{entry.wins}</b>
                          <span className="text-muted"> victorias</span>
                          {entry.avgAttempts !== null && <div className="text-xs text-muted">media {entry.avgAttempts.toFixed(1)} intentos</div>}
                        </>
                      )}
                    </span>
                  </motion.li>
                )
              })}
            </motion.ol>
          )}
        </AnimatePresence>
      </div>

      <p className="mt-4 text-center text-xs text-muted">
        {getRepository().name === 'local' ? 'Ranking de este dispositivo.' : `Datos en: ${getRepository().name}`}
      </p>
    </Modal>
  )
}
