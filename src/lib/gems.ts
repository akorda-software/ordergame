export type GemId = 'violet' | 'blue' | 'cyan' | 'green' | 'yellow' | 'orange' | 'rose' | 'pearl'

export type GemShape = 'diamond' | 'triangle' | 'hexagon' | 'star' | 'heart' | 'ring' | 'cross' | 'bolt'

export interface GemDef {
  id: GemId
  name: string
  shape: GemShape
  /** highlight, body and shadow tones of the gem surface */
  light: string
  base: string
  dark: string
  /** colour of the glow cast around the gem */
  glow: string
}

// Every gem has its own symbol on top of its colour so the game stays playable for colour-blind players.
export const GEMS: Record<GemId, GemDef> = {
  violet: { id: 'violet', name: 'Violeta', shape: 'diamond', light: '#c4b5fd', base: '#8b5cf6', dark: '#5b21b6', glow: '139 92 246' },
  blue: { id: 'blue', name: 'Azul', shape: 'triangle', light: '#93c5fd', base: '#3b82f6', dark: '#1d4ed8', glow: '59 130 246' },
  cyan: { id: 'cyan', name: 'Cian', shape: 'hexagon', light: '#a5f3fc', base: '#22d3ee', dark: '#0e7490', glow: '34 211 238' },
  green: { id: 'green', name: 'Verde', shape: 'cross', light: '#bbf7d0', base: '#22c55e', dark: '#15803d', glow: '34 197 94' },
  yellow: { id: 'yellow', name: 'Amarillo', shape: 'star', light: '#fef08a', base: '#facc15', dark: '#a16207', glow: '250 204 21' },
  orange: { id: 'orange', name: 'Naranja', shape: 'bolt', light: '#fed7aa', base: '#fb923c', dark: '#c2410c', glow: '251 146 60' },
  rose: { id: 'rose', name: 'Rosa', shape: 'heart', light: '#fda4af', base: '#f43f5e', dark: '#9f1239', glow: '244 63 94' },
  pearl: { id: 'pearl', name: 'Perla', shape: 'ring', light: '#ffffff', base: '#cbd5e1', dark: '#64748b', glow: '203 213 225' },
}

export const GEM_IDS = Object.keys(GEMS) as GemId[]
