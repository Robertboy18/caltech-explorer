import encoded from './treeSites.bin?url&inline'

// One bit per potential tree in the procedural infill pass. Reading lawn
// colors from a phone's smaller canvas used to move subsequent trees and
// rescale their colliders. Surveyed and hand-placed trees stay separate.
const sites = atob(encoded.slice(encoded.indexOf(',') + 1))
const onLawn = (i) => sites.charCodeAt(i >> 3) & (1 << (i & 7))

export function scatterTrees(plant, allowed = onLawn) {
  // The full-resolution layout's starting state. Sample species and
  // height before applying current building, path and spacing exclusions.
  let seed = 1514565032
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 4800; i++) {
    const x = rnd() * 1150 - 540,
      z = rnd() * 1120 - 620
    if (!allowed(i, x, z)) continue
    plant(x, z, rnd() < 0.075 ? 1 : rnd() < 0.04 ? 2 : 0, 7 + rnd() * 9)
  }
  return seed
}

export const poolOpening = (x, z) => x === -26 && z === 76

// The north pool lawn is open all the way to the raised bed in the walk
// from the tower. Consume that trial height so later trees keep their size.
export function mallPalms(plant, rnd, reserve = () => {}) {
  for (let x = -96; x < -12; x += 14) {
    for (const z of [76, 108]) {
      if (x <= -66 && z !== 76) continue
      const height = 13 + rnd() * 7
      if (poolOpening(x, z)) reserve(x, z, 1, height)
      else plant(x, z, 1, height)
    }
  }
}
