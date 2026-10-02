'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FiAward, FiBarChart2, FiHelpCircle, FiLogIn, FiLogOut, FiUser, FiVolume2, FiVolumeX } from 'react-icons/fi'
import { ThemeToggle } from './ThemeToggle'
import { Logo } from './Logo'
import { useAuth } from '@/context/AuthContext'
import { useUI } from '@/context/UIContext'

export const NavBar = () => {
  const { user, signOut, loading } = useAuth()
  const { openModal, muted, toggleMuted } = useUI()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const displayName = (user?.user_metadata?.name || user?.user_metadata?.full_name || user?.email || '?') as string
  const initial = displayName.trim().charAt(0).toUpperCase()

  return (
    <header className="sticky top-0 z-30 border-b border-line/[0.07] bg-bg/95">
      <nav className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-2 px-3 sm:px-4">
        <Link href="/" aria-label="Order Game, inicio" className="rounded-xl transition-transform hover:scale-[1.03]">
          <Logo />
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          <button className="icon-btn" onClick={() => openModal('help')} aria-label="Cómo se juega">
            <FiHelpCircle size={18} />
          </button>
          <button className="icon-btn" onClick={() => openModal('leaderboard')} aria-label="Ranking">
            <FiAward size={18} />
          </button>
          <button className="icon-btn" onClick={() => openModal('stats')} aria-label="Estadísticas">
            <FiBarChart2 size={18} />
          </button>
          <button className="icon-btn" onClick={toggleMuted} aria-label={muted ? 'Activar sonido' : 'Silenciar'} aria-pressed={muted}>
            {muted ? <FiVolumeX size={18} className="text-muted" /> : <FiVolume2 size={18} />}
          </button>
          <ThemeToggle />

          {!loading && !user && (
            <Link href="/login" className="icon-btn" aria-label="Iniciar sesión">
              <FiLogIn size={18} />
            </Link>
          )}

          {!loading && user && (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setOpen((o) => !o)}
                aria-label="Menú de usuario"
                aria-expanded={open}
                className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br min-[400px]:h-9 min-[400px]:w-9 sm:h-10 sm:w-10 from-violet-600 to-fuchsia-500 font-display text-base font-bold text-white shadow-[0_6px_16px_-4px_rgb(168_85_247/0.7)] transition-transform hover:scale-105 active:scale-90"
              >
                {initial}
              </button>
              <AnimatePresence>
                {open && (
                  <motion.div
                    className="glass-strong absolute right-0 mt-2 w-56 origin-top-right overflow-hidden rounded-2xl p-1.5 shadow-2xl"
                    initial={{ opacity: 0, scale: 0.92, y: -6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.92, y: -6 }}
                    transition={{ duration: 0.15 }}
                  >
                    <div className="truncate px-3 pb-2 pt-1.5 text-xs text-muted">{user.email}</div>
                    <Link
                      href="/profile"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-fg/10"
                    >
                      <FiUser size={16} /> Mi perfil
                    </Link>
                    <button
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-bad transition-colors hover:bg-bad/10"
                      onClick={async () => {
                        setOpen(false)
                        await signOut()
                      }}
                    >
                      <FiLogOut size={16} /> Cerrar sesión
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </nav>
    </header>
  )
}
