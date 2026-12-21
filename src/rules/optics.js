// A single-pass Michelson bench, ideal half-silvered splitter and matched
// return beams. Set zero travel at the dark output. This omits the arm and
// recycling cavities of the gravitational-wave observatories.
export const wavelengths = [
  { name: 'Red', nm: 633, color: '#ff6b52' },
  { name: 'Green', nm: 532, color: '#70eb9d' },
  { name: 'Blue', nm: 450, color: '#78adff' },
]

export function bench(nm, travel) {
  const phase = (4 * Math.PI * travel) / nm
  return { nm, travel, phase, power: Math.sin(phase / 2) ** 2 }
}

// The fixed return is one reference field. At balance the other return
// has the opposite sign at this port. Scale their sum to unit peak.
export function wave({ phase }, cycles) {
  const angle = 2 * Math.PI * cycles
  const reference = Math.sin(angle),
    moving = -Math.sin(angle - phase)
  return { reference, moving, output: 0.5 * (reference + moving) }
}

export function checkpoint(stage, { nm, travel, power }) {
  return stage === 0
    ? travel < nm / 2 && power >= 0.995
    : stage === 1 && travel > nm * 0.25 && travel < nm * 0.75 && power <= 0.001
}
