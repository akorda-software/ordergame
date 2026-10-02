'use client'

import { useEffect, useRef } from 'react'
import { GEMS } from '@/lib/gems'

interface ConfettiProps {
  /** increment to launch a new burst */
  burst: number
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  rot: number
  vr: number
  color: string
  shape: 'rect' | 'diamond' | 'circle'
  life: number
}

const COLORS = Object.values(GEMS).map((g) => g.base)

export function Confetti({ burst }: ConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (burst === 0) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = window.innerWidth
    const h = window.innerHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)

    const particles: Particle[] = []
    // two cannons from the lower corners plus a shower from above
    const spawn = (x: number, y: number, angle: number, spread: number, speed: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const a = angle + (Math.random() - 0.5) * spread
        const s = speed * (0.5 + Math.random() * 0.7)
        particles.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          size: 6 + Math.random() * 7,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.3,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          shape: (['rect', 'diamond', 'circle'] as const)[Math.floor(Math.random() * 3)],
          life: 1,
        })
      }
    }
    spawn(0, h, -Math.PI / 3, 0.7, 20, 70)
    spawn(w, h, (-2 * Math.PI) / 3, 0.7, 20, 70)
    spawn(w / 2, h * 0.35, -Math.PI / 2, Math.PI * 2, 9, 60)

    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 16.67, 2)
      last = now
      ctx.clearRect(0, 0, w, h)
      let alive = 0
      for (const p of particles) {
        p.vy += 0.38 * dt
        p.vx *= 0.992
        p.vy *= 0.992
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.rot += p.vr * dt
        if (p.y > h * 0.6) p.life -= 0.012 * dt
        if (p.life <= 0 || p.y > h + 40) continue
        alive++
        ctx.save()
        ctx.globalAlpha = Math.max(p.life, 0)
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rot)
        ctx.fillStyle = p.color
        if (p.shape === 'circle') {
          ctx.beginPath()
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2)
          ctx.fill()
        } else if (p.shape === 'diamond') {
          ctx.beginPath()
          ctx.moveTo(0, -p.size / 1.6)
          ctx.lineTo(p.size / 2.4, 0)
          ctx.lineTo(0, p.size / 1.6)
          ctx.lineTo(-p.size / 2.4, 0)
          ctx.fill()
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
        }
        ctx.restore()
      }
      if (alive > 0) raf = requestAnimationFrame(tick)
      else ctx.clearRect(0, 0, w, h)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      ctx.clearRect(0, 0, w, h)
    }
  }, [burst])

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-[60] h-full w-full" />
}
