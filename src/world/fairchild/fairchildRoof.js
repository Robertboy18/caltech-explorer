import { libraryOrigin } from './fairchildPlan'

// USGS LA B23, elevations relative to 231.98 m. Register the ridge with
// the long axis of the campus footprint. The 2026 aerial places the light
// well south of centre and the recessed plant courts beyond both gables.
const { x, z } = libraryOrigin
const deck = 10.81,
  parapet = 11.51,
  eave = 13.76,
  ridge = 15.15,
  half = 4.61,
  length = 29.78
const light = 46.89,
  lightHalf = 1.04,
  lightDepth = 3.29
const slopes = (ridge - eave) / half
export const libraryPeak = 15.51
const sides = [-1, 1]
const stone = '#d3bfa4',
  coping = '#e2d2b8',
  membrane = '#bbb7ad'
const plant = [
  [-1.37, -1.419, 2.678, 1.38, 2.21],
  [1.74, 0.32, 1.53, 2.916, 2.95],
  [0.14, 1.916, 3.667, 0.825, 1.53],
]
const endCenter = 17.98

export function libraryHeight(u, v) {
  const fromRidge = Math.abs(u - x)
  if (fromRidge <= lightHalf && Math.abs(v - light) <= lightDepth / 2) return libraryPeak
  if (fromRidge <= half && Math.abs(v - z) <= length / 2) return ridge - slopes * fromRidge
  const dv = Math.abs(v - z) - endCenter
  if (Math.abs(dv) < 3.07 && fromRidge < 3.87) {
    if (fromRidge > 3.54 || dv > 2.767) return 13.12
    for (const [dx, dz, w, d, h] of plant)
      if (Math.abs(u - x - dx) < w / 2 + 0.041 && Math.abs(dv - dz) < d / 2 + 0.049)
        return deck + h + 0.048
  }
  if (fromRidge > 7.36 || Math.abs(v - z) > 21.04 || (Math.abs(v - z) < 5.1 && u < 39))
    return parapet
  return deck
}

// The eaves and skylight fit entirely inside the footprint. Sampling just
// its edges and centre can miss the ridge on oblique approaches.
const xBreaks = [x, x - 7.36, x + 7.36, x - half, x + half, x - lightHalf, x + lightHalf]
const zBreaks = [light - lightDepth / 2, light + lightDepth / 2]
for (const s of sides) {
  xBreaks.push(x + s * 3.54, x + s * 3.87)
  zBreaks.push(z + (s * length) / 2, z + s * (endCenter + 2.767), z + s * 21.04)
  for (const [dx, dz, w, d] of plant) {
    xBreaks.push(x + dx + s * (w / 2 + 0.041))
    for (const a of sides) zBreaks.push(z + s * (endCenter + dz + a * (d / 2 + 0.049)))
  }
}
export function libraryCuts(eye, dx, dz, start, end, times) {
  function add(coordinates, from, delta) {
    if (!delta) return
    for (const value of coordinates) {
      const t = (value - from) / delta
      if (t > start && t < end) times.push(t)
    }
  }
  add(xBreaks, eye.x, dx)
  add(zBreaks, eye.z, dz)
}

export function libraryRoof(b) {
  const angle = Math.atan(slopes)
  // Side service strips sit beneath the higher clerestory. Tile courses
  // come from the shared roof material, without individual tile geometry.
  b.box(x, deck - 0.116, z, 15.29, 0.232, 42.71, membrane)
  b.box(x, 12.201, z, 8.86, 2.881, length - 0.236, stone)
  for (const s of sides) {
    b.box(x + s * 7.52, 11.14, z, 0.26, 0.73, 42.72, stone)
    b.box(x + s * 7.52, parapet - 0.034, z, 0.313, 0.068, 42.73, coping)
    b.box(x, 11.12, z + s * 21.225, 15.03, 0.72, 0.257, stone)
    b.box(x, parapet - 0.04, z + s * 21.225, 15.13, 0.08, 0.316, coping)
    const pitch = (start, end, inner = 0) => {
      const mid = (half + inner) / 2
      b.box(
        x + s * mid,
        ridge - mid * slopes - 0.081,
        (start + end) / 2,
        (half - inner) / Math.cos(angle),
        0.157,
        end - start,
        '#a95d48',
        0,
        -s * angle,
      )
    }
    pitch(z - length / 2, light - lightDepth / 2)
    pitch(light - lightDepth / 2, light + lightDepth / 2, lightHalf - 0.032)
    pitch(light + lightDepth / 2, z + length / 2)
    b.box(x + s * 4.52, 13.55, z, 0.19, 0.188, length, '#795349')
    // Shallow strip of punched openings under the roof overhang.
    for (let i = -8; i <= 8; i++) {
      const X = x + s * 4.46,
        Z = z + i * 1.687
      b.box(X, 12.64, Z, 0.081, 0.921, 1.12, '#9b8d77')
      b.box(X + s * 0.047, 12.649, Z, 0.042, 0.81, 1.001, '#364543')
      b.box(X + s * 0.081, 12.64, Z, 0.039, 0.853, 0.048, '#3f3e3a')
    }
    const end = z + s * (length / 2 - 0.05)
    b.quad(
      [x - s * 4.43, 13.615, end],
      [x + s * 4.43, 13.615, end],
      [x, 15.072, end],
      [x, 15.072, end],
      stone,
    )
    // Enclosures and exhaust caps in the two end wells are estimates.
    const court = z + s * endCenter
    b.box(x, 11.91, court + s * 2.898, 7.41, 2.32, 0.26, stone)
    for (const a of sides) {
      b.box(x + a * 3.71, 11.91, court, 0.26, 2.32, 6.09, stone)
      b.box(x + a * 3.71, 13.08, court, 0.325, 0.076, 6.12, membrane)
    }
    for (const [dx, dz, w, d, h] of plant) {
      b.box(x + dx, deck + h / 2, court + s * dz, w, h, d, '#a3a19b')
      b.box(x + dx, deck + h, court + s * dz, w + 0.082, 0.095, d + 0.098, '#d9d6cb')
    }
    b.box(
      x,
      15.165,
      (end + light + (s * lightDepth) / 2) / 2,
      0.153,
      0.142,
      Math.abs(end - light) - lightDepth / 2,
      '#984c38',
    )
  }
  b.box(x, 15.16, light, 2 * lightHalf, 0.62, lightDepth, '#676c69')
  b.box(x, 15.474, light, 2 * lightHalf - 0.08, 0.043, lightDepth - 0.08, '#415c6b')
  for (const s of [-1, 0, 1]) {
    b.box(x + s * 1.018, libraryPeak - 0.021, light, 0.043, 0.042, lightDepth, '#c6cac5')
    b.box(x, libraryPeak - 0.021, light + s * 1.62, 2 * lightHalf, 0.042, 0.044, '#c6cac5')
  }
}
