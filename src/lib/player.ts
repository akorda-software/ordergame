import type { User } from '@supabase/supabase-js'
import type { GameMode, NewGameResult } from './db/types'
import type { Attempt } from './game'

const ANON_KEY = 'ordergame:player-id'

export function getAnonymousId(): string {
  try {
    let id = localStorage.getItem(ANON_KEY)
    if (!id) {
      id = `anon-${crypto.randomUUID()}`
      localStorage.setItem(ANON_KEY, id)
    }
    return id
  } catch {
    return 'anon-ephemeral'
  }
}

export interface Identity {
  playerId: string
  playerName: string
  userId: string | null
}

/** Logged-in users are identified by their account, guests by an id generated on this device. */
export function identityFor(user: User | null): Identity {
  if (user) {
    const name = (user.user_metadata?.name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Jugador') as string
    return { playerId: user.id, playerName: name.slice(0, 40), userId: user.id }
  }
  const id = getAnonymousId()
  return { playerId: id, playerName: `Invitado ${id.replace('anon-', '').slice(0, 4)}`, userId: null }
}

export function toNewResult(
  identity: Identity,
  game: { mode: GameMode; dailyKey: string | null; won: boolean; history: Attempt[] },
): NewGameResult {
  return {
    ...identity,
    mode: game.mode,
    dailyKey: game.mode === 'daily' ? game.dailyKey : null,
    won: game.won,
    attempts: game.history.length,
    scores: game.history.map((a) => a.score),
  }
}
