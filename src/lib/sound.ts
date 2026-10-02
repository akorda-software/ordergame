// Tiny synthesized sound kit: no audio assets, everything is generated with WebAudio.
export type SoundName = 'pick' | 'swap' | 'tick' | 'lock' | 'score' | 'perfect' | 'win' | 'lose' | 'error'

const MUTE_KEY = 'ordergame:muted'

let ctx: AudioContext | null = null
let muted = false

export function loadMuted(): boolean {
  try {
    muted = localStorage.getItem(MUTE_KEY) === '1'
  } catch {
    muted = false
  }
  return muted
}

export function setMuted(value: boolean) {
  muted = value
  try {
    localStorage.setItem(MUTE_KEY, value ? '1' : '0')
  } catch {
    // ignore
  }
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

interface ToneOptions {
  freq: number
  /** seconds from now */
  at?: number
  duration?: number
  type?: OscillatorType
  gain?: number
  glideTo?: number
}

function tone(c: AudioContext, { freq, at = 0, duration = 0.12, type = 'sine', gain = 0.12, glideTo }: ToneOptions) {
  const start = c.currentTime + at
  const osc = c.createOscillator()
  const amp = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, start + duration)
  amp.gain.setValueAtTime(0.0001, start)
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.012)
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.connect(amp).connect(c.destination)
  osc.start(start)
  osc.stop(start + duration + 0.02)
}

// C major pentatonic, so any sequence of gem notes sounds pleasant
const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51]

/**
 * @param variant picks a note for sounds that play several times in a row (reveal, score)
 */
export function play(name: SoundName, variant = 0) {
  if (muted) return
  const c = audio()
  if (!c) return

  switch (name) {
    case 'pick':
      tone(c, { freq: 620, duration: 0.07, type: 'triangle', gain: 0.1 })
      break
    case 'swap':
      tone(c, { freq: 420, duration: 0.08, type: 'triangle', gain: 0.1 })
      tone(c, { freq: 640, at: 0.05, duration: 0.1, type: 'triangle', gain: 0.1 })
      break
    case 'tick':
      tone(c, { freq: 300 + variant * 35, duration: 0.05, type: 'triangle', gain: 0.06 })
      break
    case 'lock':
      tone(c, { freq: SCALE[variant % SCALE.length] * 0.5, duration: 0.14, type: 'sine', gain: 0.09 })
      break
    case 'score':
      tone(c, { freq: SCALE[Math.min(variant, SCALE.length - 1)], duration: 0.3, type: 'sine', gain: 0.14 })
      tone(c, { freq: SCALE[Math.min(variant, SCALE.length - 1)] * 2, duration: 0.2, type: 'sine', gain: 0.04 })
      break
    case 'perfect':
    case 'win':
      ;[0, 2, 3, 5, 7].forEach((n, i) =>
        tone(c, { freq: SCALE[n], at: i * 0.09, duration: 0.45, type: 'triangle', gain: 0.12 }),
      )
      break
    case 'lose':
      tone(c, { freq: 392, duration: 0.5, type: 'sawtooth', gain: 0.06, glideTo: 196 })
      tone(c, { freq: 311, at: 0.18, duration: 0.6, type: 'sawtooth', gain: 0.06, glideTo: 130 })
      break
    case 'error':
      tone(c, { freq: 180, duration: 0.16, type: 'square', gain: 0.05, glideTo: 140 })
      break
  }
}
