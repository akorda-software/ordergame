'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { loadMuted, setMuted as persistMuted } from '@/lib/sound'
import { HelpModal } from '@/components/HelpModal'
import { StatsModal } from '@/components/StatsModal'
import { LeaderboardModal } from '@/components/LeaderboardModal'

type ModalName = 'help' | 'stats' | 'leaderboard' | null

interface UIContextValue {
  modal: ModalName
  openModal: (name: Exclude<ModalName, null>) => void
  closeModal: () => void
  muted: boolean
  toggleMuted: () => void
}

const UIContext = createContext<UIContextValue | undefined>(undefined)

const SEEN_HELP_KEY = 'ordergame:seen-help'

export function UIProvider({ children }: { children: ReactNode }) {
  const [modal, setModal] = useState<ModalName>(null)
  const [muted, setMuted] = useState(false)

  useEffect(() => {
    setMuted(loadMuted())
    try {
      if (!localStorage.getItem(SEEN_HELP_KEY)) setModal('help')
    } catch {
      // storage blocked: skip the first-run tutorial rather than nag every visit
    }
  }, [])

  const closeModal = useCallback(() => {
    setModal(null)
    try {
      localStorage.setItem(SEEN_HELP_KEY, '1')
    } catch {
      // ignore
    }
  }, [])

  const openModal = useCallback((name: Exclude<ModalName, null>) => setModal(name), [])

  const toggleMuted = useCallback(() => {
    const next = !muted
    persistMuted(next)
    setMuted(next)
  }, [muted])

  const value = useMemo(
    () => ({ modal, openModal, closeModal, muted, toggleMuted }),
    [modal, openModal, closeModal, muted, toggleMuted],
  )

  return (
    <UIContext.Provider value={value}>
      {children}
      <HelpModal open={modal === 'help'} onClose={closeModal} />
      <StatsModal open={modal === 'stats'} onClose={closeModal} />
      <LeaderboardModal open={modal === 'leaderboard'} onClose={closeModal} />
    </UIContext.Provider>
  )
}

export function useUI() {
  const ctx = useContext(UIContext)
  if (!ctx) throw new Error('useUI must be used within a UIProvider')
  return ctx
}
