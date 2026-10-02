/**
 * Fixed, purely decorative backdrop: drifting colour blobs and a faint dot grid.
 * Performance notes: the blobs are plain radial gradients (no `filter: blur`, which is re-rasterised on
 * big layers), each one lives on its own compositor layer (`will-change: transform`) and only animates
 * `transform`, so the page below never has to repaint because of them.
 */
const BLOB = 'pointer-events-none absolute rounded-full will-change-transform [contain:strict]'

export function Background() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        className={`${BLOB} -left-[15vw] -top-[20vh] h-[60vmax] w-[60vmax] animate-drift1`}
        style={{ background: 'radial-gradient(circle closest-side, #7c3aed, transparent)', opacity: 'var(--blob-opacity)' }}
      />
      <div
        className={`${BLOB} -right-[20vw] top-[10vh] h-[50vmax] w-[50vmax] animate-drift2`}
        style={{ background: 'radial-gradient(circle closest-side, #db2777, transparent)', opacity: 'calc(var(--blob-opacity) * 0.8)' }}
      />
      <div
        className={`${BLOB} -bottom-[25vh] left-[10vw] h-[55vmax] w-[55vmax] animate-drift3`}
        style={{ background: 'radial-gradient(circle closest-side, #0891b2, transparent)', opacity: 'calc(var(--blob-opacity) * 0.75)' }}
      />
      <div
        className="absolute inset-0 opacity-40"
        style={{ backgroundImage: 'radial-gradient(rgb(var(--line) / 0.12) 1px, transparent 1px)', backgroundSize: '26px 26px' }}
      />
    </div>
  )
}
