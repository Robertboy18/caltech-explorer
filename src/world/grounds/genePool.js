import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three'
import { jets } from './flow'

// Rectify the slightly skewed GIS water outline around its long axis.
// The walkway and water are independent. Only the lip rises above both.
export const genePool = { x: -80.45, z: -166.3, y: 3.95, halfWidth: 19.85, halfDepth: 3.7 }
// July 2026 east-end views show steps several tiles wide, even at the
// bends. Bake one linear RGB sample per estimated 7.5 cm tile. Filtering
// happens in tile space so a receding strand fades instead of crawling.
export function poolMosaic() {
  const width = 528, height = 100
  const data = new Uint8Array(width * height * 4)
  const blue = [9, 25, 45], rust = [73, 17, 6], gold = [133, 118, 48]
  let previous
  for (let x = 0; x < width; x++) {
    const step = Math.floor(x / 4) - width / 8 + .5
    const bend = 4 * Math.round(8 * Math.sin(.147 * step + .27))
    // Fill the riser of each step. Adjacent blocks can be eight tiles
    // apart, which would otherwise leave blue gaps between them.
    const lo = Math.min(previous ?? bend, bend) - 2
    const hi = Math.max(previous ?? bend, bend) + 2
    previous = bend
    for (let z = 0; z < height; z++) {
      const row = z + .5 - height / 2
      const color = -row > lo && -row < hi ? rust : row > lo && row < hi ? gold : blue
      const i = (z * width + x) * 4
      // Deterministic variation within each run of glazed tiles.
      const glaze = .9 + .2 * ((Math.imul(i, 2654435761) >>> 0) / 4294967296)
      for (let k = 0; k < 3; k++) data[i + k] = Math.round(color[k] * glaze)
      data[i + 3] = 255
    }
  }
  const map = new DataTexture(data, width, height)
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

const sides = [-1, 1]
const limestone = ['#dcd5c7', '#d6cdbc', '#e0d8c8', '#e6dccb', '#d4cbbf']

function rim(b, side, along) {
  const { x, y, z, halfWidth: w, halfDepth: d } = genePool
  const length = along ? 2 * w + 0.68 : 2 * d - 0.14
  const span = along ? d : w
  function strip(u, h, offset, len, height, depth, color) {
    const cross = side * (span + offset)
    b.box(
      x + (along ? u : cross),
      y + h,
      z + (along ? cross : u),
      along ? len : depth,
      height,
      along ? depth : len,
      color,
    )
  }
  strip(0, -0.45, 0.116, length, 1.075, 0.288, '#ceb79e')
  strip(0, 0.074, -0.037, length, 0.128, 0.064, '#204866')
  strip(0, 0.096, 0.15, length, 0.026, 0.336, '#958475')
  const n = along ? 38 : 7,
    pitch = length / n
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5 - n * 0.5) * pitch
    strip(
      u,
      0.143,
      0.136,
      pitch - 0.006,
      0.076,
      0.408,
      limestone[(i * 7 + Math.abs((i % 3) - side)) % 5],
    )
  }
  const offset = side * (span + 0.136)
  b.contacts.box(
    x + (along ? 0 : offset),
    z + (along ? offset : 0),
    along ? length : 0.408,
    along ? 0.408 : length,
    0,
    y - 1,
    y + 0.181,
  )
}

// Rows of timber slats leave the hedge and the masonry lamp visible
// through the seat back. The back and arms are outside the sitting area.
function bench(b, x, y, z, s) {
  const oak = '#97633c',
    shade = '#734528',
    ends = [-0.946, 0.946]
  b.bench(x, z, y + 0.46, 1.994, 0.621, s > 0 ? Math.PI : 0)
  for (const u of ends) {
    for (const k of sides) b.box(x + u, y + 0.333, z + k * 0.229, 0.079, 0.667, 0.073, oak)
    b.box(x + u, y + 0.654, z, 0.09, 0.064, 0.621, oak)
    b.box(x + u, y + 0.354, z, 0.081, 0.132, 0.552, shade)
    b.box(x + u, y + 0.764, z + s * 0.276, 0.077, 0.485, 0.077, oak, 0, 0, 0.111 * s)
  }
  for (let i = -3; i <= 3; i++)
    b.box(x, y + 0.437, z + 0.073 * i, 1.836, 0.046, 0.065, i % 3 ? oak : '#a67448')
  for (const y0 of [0.517, 0.938])
    b.box(
      x,
      y + y0,
      z + s * (0.225 + (y0 - 0.414) * 0.127),
      1.842,
      0.088,
      0.069,
      oak,
      0,
      0,
      0.125 * s,
    )
  for (let i = -9; i <= 9; i++)
    b.box(
      x + i * 0.093,
      y + 0.724,
      z + s * 0.265,
      0.048,
      0.357,
      0.031,
      i % 3 ? oak : shade,
      0,
      0,
      0.125 * s,
    )
  b.contacts.box(x, z + s * 0.268, 1.961, 0.083, 0, y + 0.419, y + 0.987)
}

function lamp(b, x, y, z) {
  b.cyl(x, y + 0.359, z, 0.124, 0.732, '#ad9474')
  b.cyl(x, y + 0.806, z, 0.103, 0.183, '#fff6c7')
  for (let i = 0; i < 5; i++) b.cyl(x, y + 0.716 + i * 0.046, z, 0.129, 0.018, '#534d43')
  b.cyl(x, y + 0.926, z, 0.132, 0.056, '#3c403a')
  b.contacts.circle(x, z, 0.134, y - 0.218, y + 0.954)
}

// Pale backing behind the easternmost benches (D92 PTS499.98). Its size is
// an estimate. The stepped cap stands in for a gentle bevel.
function backing(b, x, y, z) {
  b.box(x, y + 0.425, z, 2.2, 1.35, 0.32, '#bfb8ad')
  b.box(x, y + 1.132, z, 2.22, 0.064, 0.34, '#cbc5ba')
  b.box(x, y + 1.177, z, 2.18, 0.026, 0.3, '#d3cdc2')
  b.contacts.box(x, z, 2.22, 0.34, 0, y - 1.25, y + 1.19)
}

function planting(b, g, side) {
  const { x, z } = genePool
  // Keep the bed edge behind the mapped paths (97 and 376). Recess each
  // section independently instead of pushing chairs into the walkway.
  function row(a, end, start, depth, height, back = false) {
    const v = z + side * (start + depth / 2),
      center = (a + end) / 2
    const n = Math.ceil((end - a) / 0.59),
      pitch = (end - a) / n
    const y = g(center, v)
    b.contacts.box(center, v, end - a, depth, 0, y - 1.25, y + height)
    for (let i = 0; i < n; i++) {
      const u = a + pitch * (0.5 + i),
        base = g(u, v)
      const H = height + 0.046 * Math.cos(u * 5.17 + v) + 0.037 * Math.sin(u * 1.28 - v)
      b.box(
        u,
        base + H * 0.41 - 0.216,
        v,
        pitch + 0.008,
        H * 0.865 + 0.454,
        depth * 0.807,
        back ? '#3f542e' : Math.cos(u * 2.79) > 0 ? '#536832' : '#4a632e',
      )
      b.steps.shrubs.push([u, base, v + 0.038 * Math.sin(u * 7), H, Math.min(end - a + 0.035, depth * 0.966)])
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = x - 16 + i * 6.4,
      v = z + side * 7.368
    lamp(b, a, g(a, v), v)
    row(a - 3.114, a - 0.25, 7.378, 1.034, 0.685)
    row(a - 0.25, a + 0.25, 7.611, 0.801, 0.698)
    if (i % 2 === 0) {
      const seat = z + side * 7.579
      bench(b, a + 1.972, g(a + 1.972, seat), seat, side)
      row(a + 0.25, a + 0.823, 7.378, 1.034, 0.68)
      // The end slab nearly fills its recess, leaving soil at the sides.
      if (i === 4) {
        const v = z + side * 8.3
        backing(b, a + 1.972, g(a + 1.972, v), v)
      } else row(a + 0.823, a + 3.128, 8.104, 0.396, 0.694)
    } else row(a + 0.25, a + 3.125, 7.378, 1.034, 0.686)
    row(a - 3.159, a + 3.159, 8.46, 1.138, 1.19, true)
  }
}

export function promenade(scene, b, ground) {
  const { x, y, z } = genePool
  const water = jets(scene, x, y, z)
  for (const s of sides) {
    rim(b, s, true)
    rim(b, s, false)
    planting(b, ground, s)
    for (let i = 0; i < 16; i++) {
      const u = -17.25 + i * 2.3
      b.cyl(x + u, y + 0.021, z + s * 3.55, 0.041, 0.06, '#4b595b')
      b.cyl(x + u, y + 0.055, z + s * 3.55, 0.022, 0.029, '#756b59')
      water.stream(
        u,
        0.068,
        s * 3.55,
        0,
        -0.068,
        -s * 3.55,
        0.824 + 0.093 * Math.sin(i * 3.51 + s),
        222,
      )
    }
  }
  water.build(21, 0.035, 0.34)
}

// B23 returns show the taller crowns to the southwest and northeast.
// Heights are approximate. The lean is from the two side-walk views.
export const poolTrees = [
  [-66.63, -175.63, 0, 17.86, -0.277, 0.079],
  [-81.83, -176.88, 0, 18.214, 0.193, 0.08],
  [-93.66, -176.95, 0, 17.45, -0.148, -0.179],
  [-68.62, -155.88, 0, 14.54, 0.173, -0.123],
  [-82.67, -156.81, 0, 16.792, -0.153, -0.124],
  [-95.58, -156.01, 0, 19.14, 0.059, 0.147],
]
