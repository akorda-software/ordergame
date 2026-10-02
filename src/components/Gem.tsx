import type { CSSProperties, ReactNode } from 'react'
import { GEMS, type GemId, type GemShape } from '@/lib/gems'

const SHAPES: Record<GemShape, ReactNode> = {
  diamond: <path d="M12 3.5 20.5 12 12 20.5 3.5 12Z" />,
  triangle: <path d="M12 4 21 19.5H3Z" strokeLinejoin="round" stroke="currentColor" strokeWidth="1.5" />,
  hexagon: <path d="M12 3 19.8 7.5v9L12 21l-7.8-4.5v-9Z" strokeLinejoin="round" stroke="currentColor" strokeWidth="1.5" />,
  star: <path d="m12 2.8 2.8 5.9 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9Z" strokeLinejoin="round" stroke="currentColor" strokeWidth="1" />,
  heart: <path d="M12 20.5C5 15.5 3 12 3 8.9 3 6.2 5 4.5 7.3 4.5c1.9 0 3.5 1 4.7 2.8 1.2-1.8 2.8-2.8 4.7-2.8C19 4.5 21 6.2 21 8.9c0 3.1-2 6.6-9 11.6Z" />,
  ring: <circle cx="12" cy="12" r="6.5" fill="none" stroke="currentColor" strokeWidth="3.2" />,
  cross: <path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6Z" strokeLinejoin="round" stroke="currentColor" strokeWidth="1" />,
  bolt: <path d="M13.5 2.5 5 13.5h6l-1 8 8.5-11h-6Z" strokeLinejoin="round" stroke="currentColor" strokeWidth="1" />,
}

interface GemProps {
  id: GemId
  className?: string
  style?: CSSProperties
}

/** One gem. Size comes from the `--gem` CSS variable of the nearest ancestor. */
export function Gem({ id, className = '', style }: GemProps) {
  const gem = GEMS[id]
  const vars = {
    '--g-light': gem.light,
    '--g-base': gem.base,
    '--g-dark': gem.dark,
    '--g-glow': gem.glow,
    ...style,
  } as CSSProperties

  return (
    <span className={`gem ${className}`} style={vars} aria-hidden>
      <svg viewBox="0 0 24 24" fill="rgb(255 255 255 / 0.92)" color="rgb(255 255 255 / 0.92)">
        {SHAPES[gem.shape]}
      </svg>
    </span>
  )
}
