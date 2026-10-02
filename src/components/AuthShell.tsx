'use client'

import type { ReactNode } from 'react'
import { motion } from 'framer-motion'

/** Centered, animated card used by login, register and profile. */
export function AuthShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <main className="grid min-h-[calc(100dvh-4rem)] place-items-center px-4 py-8">
      <motion.div
        className={`glass-strong w-full rounded-3xl p-6 shadow-[0_30px_80px_-30px_rgb(0_0_0/0.6)] sm:p-8 ${wide ? 'max-w-lg' : 'max-w-md'}`}
        initial={{ opacity: 0, y: 28, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      >
        {children}
      </motion.div>
    </main>
  )
}
