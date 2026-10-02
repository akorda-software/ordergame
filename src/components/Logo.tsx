import { Gem } from './Gem'

/** Three overlapping gems + wordmark. */
export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="relative block h-7 w-9" style={{ ['--gem' as string]: '1.35rem' }}>
        <span className="absolute left-0 top-1 -rotate-12"><Gem id="violet" /></span>
        <span className="absolute left-[0.7rem] top-0 z-10"><Gem id="yellow" /></span>
        <span className="absolute left-[1.4rem] top-1 rotate-12"><Gem id="rose" /></span>
      </span>
      <span className="hidden font-display text-base font-bold min-[380px]:inline min-[400px]:text-lg sm:text-xl leading-none tracking-tight">
        Order<span className="text-gradient">Game</span>
      </span>
    </span>
  )
}
