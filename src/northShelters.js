// Browne–Page and the Lloyd turn. B23 cap heights are campus elevations.
// Undersides, gate head and masonry widths are estimates from walking footage.
export const wallTop = 2.02,
  gateTop = 1.65
const gravel = '#726457',
  stone = '#b9ae9e'
const left = 158.985,
  rim = 159.135,
  foot = -0.77
function slab(b, l, r, t, d, lo, hi, tint) {
  b.box((l + r) / 2, (lo + hi) / 2, (t + d) / 2, r - l, hi - lo, d - t, tint)
}

export function pageWall(b, compact = false) {
  slab(b, 160.55, 160.91, 25.06, 36.3, foot, wallTop - 0.08, '#aaa69f')
  slab(b, 160.5, 160.96, 25.06, 36.3, wallTop - 0.08, wallTop, '#c1bcb2')
  // The light stone edge stays level as the sidewalk falls toward the gate.
  slab(b, left, rim, 22.46, 35.64, foot, 0.2, stone)
  slab(b, rim, 159.82, 22.46, 25.06, foot, 0.16, gravel)
  slab(b, rim, 160.55, 25.06, 35.64, foot, 0.16, gravel)
  slab(b, rim, 160.55, 35.64, 35.77, foot, 0.2, stone)
  if (compact) {
    slab(b, 160.26, 160.52, 27.06, 34.81, 0.55, 1.83, '#455b35')
    slab(b, 160.71, 160.76, 36.3, 38.66, foot, gateTop, '#423e39')
    return
  }
  b.contacts.box(160.73, 30.68, 0.38, 11.24, 0, foot, wallTop)
  b.contacts.box(160.73, 37.48, 0.09, 2.36, 0, foot, gateTop)
  for (const [t, d, r] of [
    [22.46, 25.06, 159.82],
    [25.06, 35.77, 160.55],
  ])
    b.contacts.box((left + r) / 2, (t + d) / 2, r - left, d - t, 0, foot, 0.2)

  // Vine runners hug the middle of the plaster and thin out at either end.
  for (let i = 0; i < 36; i++) {
    const z = 26.19 + i * 0.23
    const depth = Math.sin(i * 0.52) * 0.5 + 0.65 * Math.cos(i * 0.57) + 0.21 * Math.cos(i * 1.3)
    const centre = Math.min(1, i / 7, (35 - i) / 6)
    const high = 1.3 + centre * 0.5 + 0.08 * Math.sin(i)
    const low = Math.max(0.24, high - centre * 1.2 - depth * 0.54)
    for (let y = high; y >= low - 0.05; y -= 0.244) {
      const r = Math.sin(i * 19 + y * 37)
      b.box(
        160.46 + 0.045 * r,
        y,
        z + 0.092 * Math.sin(y + i),
        0.21,
        0.325,
        0.3,
        r > 0.4 ? '#75834d' : r < -0.3 ? '#40562d' : '#506c3b',
        r,
        0.43 * r,
        r * 0.6,
      )
    }
  }
}

// Lloyd east. The tiled eave meets a low flat shelter that continues
// south past the two grilles. Only its outer strip is survey-resolved.
export const lloydFence = [[251.18, 70.72, 260.29, 70.72], [260.29, 70.72, 260.29, 60.55]]
export const grilleHeight = 2.78

export function lloydShelter(b, g) {
  const soffit = 2.213,
    deck = 3.022,
    top = 3.317
  const west = 251.21,
    elbow = 257.175,
    east = 261.025,
    step = 260.565,
    end = 256.69
  const north = 60.425,
    bend = 68.05,
    join = 71.95,
    south = 76.77
  const parts = [
    [elbow, east, north, bend],
    [west, step, bend, join],
    [west, end, join, south],
  ]
  for (const [l, r, t, d] of parts) {
    slab(b, l, r, t, d, soffit, soffit + 0.08, '#eee7d9')
    slab(b, l, r, t, d, soffit + 0.08, deck, '#ccbea9')
    b.contacts.box((l + r) / 2, (t + d) / 2, r - l, d - t, 0, soffit, deck)
  }
  // Only the exposed perimeter has a lip. No transverse trim above the posts.
  const rim = 0.14
  for (const [l, r, t, d] of [
    [elbow, east, north, north + rim],
    [elbow, elbow + rim, north + rim, bend],
    [east - rim, east, north + rim, bend],
    [step - rim, east - rim, bend - rim, bend],
    [west, elbow, bend, bend + rim],
    [step - rim, step, bend, join],
    [end - rim, step - rim, join - rim, join],
    [end - rim, end, join, south - rim],
    [west, end, south - rim, south],
  ]) {
    slab(b, l, r, t, d, deck, top, '#ddd1bd')
    b.contacts.box((l + r) / 2, (t + d) / 2, r - l, d - t, 0, deck, top)
  }
  for (const z of [72, 75.97]) {
    const x = 256.22,
      low = g(x, z) - 0.12
    b.cyl(x, (low + soffit) / 2, z, 0.158, soffit - low, '#e6dbca')
    b.contacts.circle(x, z, 0.158, low, soffit)
  }
  // Restore a saved flight above both the bars and the low roof. Keep
  // the same centre lines as the walking barrier, with no extra padding.
  const base = g(256, 66) - 0.15
  for (const [x, z, X, Z] of lloydFence)
    b.contacts.box((x + X) / 2, (z + Z) / 2, Math.abs(X - x), Math.abs(Z - z), 0, base, base + grilleHeight)
  return base
}

// Fixed widths keep each canopy independent of unrelated plantings.
export function shelterTrees(trees, shade) {
  for (const [x, z, k, h, form, spread, r] of [
    [158.55, 29.08, 3, 2.92, false, 0.86, 1.32],
    [162.19, 27.88, 1, 7.32, false, 0.78, 1.01],
    [277.43, 79.77, 0, 25, 'redwood', 1.0, 4.21],
  ]) {
    trees.push([x, z, k, h, 0, 0, form, spread])
    shade(x, z, r, '#38291585', '#30261838')
  }
}

// Two pale cabinets visible below the narrower window at 402 s.
// The tops are behind the planting. Keep both on the wall side of bed 81.
export function pageUnits(b, g) {
  const x = 157.53
  for (const z of [50.89, 51.94]) {
    const y = g(x, z) + 0.07
    b.box(x, y + 0.335, z, 0.33, 0.67, 0.846, '#dbd9cb')
    b.box(x - 0.17, y + 0.34, z - 0.06, 0.033, 0.535, 0.54, '#686967')
    for (const s of [-1, 1]) b.box(x, y - 0.082, z + s * 0.3, 0.32, 0.165, 0.08, '#999185')
    b.fine?.(() => {
      for (let j = -3; j <= 3; j++)
        b.box(x - 0.19, y + 0.34 + j * 0.073, z - 0.06, 0.014, 0.014, 0.55, '#d3d1c0')
    })
    b.contacts.box(x, z, 0.39, 0.85, 0, y - 0.16, y + 0.67)
  }
}
