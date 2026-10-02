'use client'

import { useEffect, useState } from 'react'
import { Modal } from './Modal'
import { StatsPanel } from './StatsPanel'
import { emptyStats, loadStats, type Stats } from '@/lib/stats'

export function StatsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [stats, setStats] = useState<Stats>(emptyStats)

  useEffect(() => {
    if (open) setStats(loadStats())
  }, [open])

  return (
    <Modal open={open} onClose={onClose} label="Estadísticas">
      <h2 className="mb-6 text-center font-display text-2xl font-bold">Estadísticas</h2>
      <StatsPanel stats={stats} />
    </Modal>
  )
}
