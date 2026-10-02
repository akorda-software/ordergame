'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FiMoon, FiSun } from 'react-icons/fi'
import { useTheme } from '@/context/ThemeContext'

export const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // the real theme is only known on the client
  useEffect(() => setMounted(true), [])

  return (
    <button onClick={toggleTheme} className="icon-btn overflow-hidden" aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}>
      {mounted && (
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={theme}
            className="grid place-items-center"
            initial={{ y: 14, opacity: 0, rotate: -60 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            exit={{ y: -14, opacity: 0, rotate: 60 }}
            transition={{ duration: 0.2 }}
          >
            {theme === 'dark' ? <FiSun size={18} className="text-amber-300" /> : <FiMoon size={18} className="text-violet-600" />}
          </motion.span>
        </AnimatePresence>
      )}
    </button>
  )
}
