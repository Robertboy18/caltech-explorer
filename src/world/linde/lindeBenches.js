import { IcosahedronGeometry } from 'three'

// Two backless L benches and the planter between them, from the campus
// garden tour eEnDLCdxopk, 37–42 s. Campus coordinates in metres.
const leaf = new IcosahedronGeometry(1, 0)
const timber = '#4a3527',
  steel = '#34322f',
  stone = '#c4bcab',
  rim = '#d0c9b9'
const seat = 0.455,
  board = 0.07,
  width = 0.49,
  length = 3.45,
  back = 142.75,
  reach = 1.035

function foot(b, ground, x, z, dx, dz, under) {
  const y = ground(x, z)
  b.box(x, (y + under) / 2, z, dx, under - y, dz, steel)
}

// `outer` points from the middle of the long board to its return.
function bench(b, ground, x, outer) {
  const top = ground(x, back) + seat,
    under = top - board,
    end = x + (outer * (length - width)) / 2,
    south = back + (width + reach) / 2
  b.box(x, top - board / 2, back, length, board, width, timber)
  b.box(end, top - board / 2, south, width, board, reach, timber)
  for (const u of [end, x - (outer * (length - width)) / 2])
    foot(b, ground, u, back, 0.06, 0.4, under)
  foot(b, ground, end, south + reach / 2 - 0.14, 0.4, 0.06, under)
  b.bench(x, back, top, length, width, 0)
  b.contacts?.box(end, south, width, reach, 0, top - 0.65, top + 0.05)
}

function planter(b, ground, x, z) {
  const y = ground(x, z)
  b.contacts?.circle(x, z, 0.625, y - 0.14, y + 0.66)
  // The foot reaches below grade so the slope never shows a gap under it.
  b.cyl(x, y + 0.03, z, 0.42, 0.18, stone)
  b.cyl(x, y + 0.32, z, 0.58, 0.4, stone)
  b.cyl(x, y + 0.55, z, 0.625, 0.06, rim)
  b.cyl(x, y + 0.582, z, 0.53, 0.012, '#4b3d2e')
  b.steps?.shrubs?.push([x,y+.58,z,.824,.92])
  b.shape(leaf, x, y + 1.02, z, 0.46, 0.4, 0.46, '#465f2f', 0.4)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.3
    b.shape(
      leaf,
      x + 0.24 * Math.cos(a),
      y + 0.8,
      z + 0.24 * Math.sin(a),
      0.34,
      0.32,
      0.34,
      i % 2 ? '#3b5424' : '#384e25',
      a,
    )
  }
}

export function lindeBenches(b, ground) {
  bench(b, ground, -35.875, -1)
  bench(b, ground, -29.175, 1)
  planter(b, ground, -32.52, 143.3)
}
