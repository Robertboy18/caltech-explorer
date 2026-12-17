import * as T from 'three'

// The batch builder identifies materials by their authored swatches.
const bulbs = new Set([
  '#f7efd9',
  '#fff3d4',
  '#fff8cf',
  '#fff0bc',
  '#ffe0a4',
  '#ffedc3',
  '#fff6c7',
  '#fff6ca',
  '#f8edce',
  '#aed3ce',
  '#ffebc0',
  '#ffe8ac',
  '#fff4cc',
  '#ffe0a1',
  '#fff2d7',
  '#ffe2a0',
  '#fffae3',
  '#fff1c8',
  '#fff4d5',
  '#ffd696',
  '#fff1cc',
  '#fff6de',
  '#ffedc7',
  '#fff2cd',
  '#ffe4a8',
  '#fff2ca',
  '#fff6da',
  '#fff3cf',
  '#ffdda0',
])
export const isBulb = (color) => bulbs.has(color)

// Stable across frames and detail changes. Large curtain walls use a
// per-room mask in the glazing shader instead of one switch per wall.
export function windowGlow(x, y, z, w, h) {
  if (h < 0.38 || w < 0.24) return 0
  if (w > 4.8 || (h > 5 && w > 1)) return -1
  const seed = Math.sin(x * 17.19 + y * 73.21 + z * 41.37) * 43758.545
  const f = seed - Math.floor(seed)
  return f < 0.61 ? 0 : 0.38 + (f - 0.61) * 1.2
}

// One static light map follows the terrain, even on slopes. No per-lamp
// draw calls, transparent discs or distance-dependent light selection.
export function lightMap(fixtures, ground) {
  const n = 4096,
    pixels = new Uint8Array(n * n),
    scale = n / 2000
  for (const [x, y, z] of fixtures) {
    const height = y - ground(x, z)
    if (height < 0.05 || height > 11) continue
    const r = Math.min(6.8, 1.55 + height * 1.26) * scale
    const u = n / 2 + x * scale - 0.5,
      v = n / 2 - z * scale - 0.5
    for (let j = Math.ceil(v - r); j <= v + r; j++) {
      for (let i = Math.ceil(u - r); i <= u + r; i++) {
        const t = ((i - u) ** 2 + (j - v) ** 2) / (r * r)
        if (t >= 1) continue
        const k = j * n + i
        pixels[k] = Math.min(
          255,
          pixels[k] + Math.round((183 * (1 - t) ** 2) / (1 + 3 * t)),
        )
      }
    }
  }
  const map = new T.DataTexture(pixels, n, n, T.RedFormat)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
