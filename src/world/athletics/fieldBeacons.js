import { engrave } from '../broad/broadLettering'

// Three field-side fixtures confirmed in the 2026 review of athletics A99.
// Their locations and dimensions are estimates. The blue beacon sits
// in a gray column beside the planting; the cap is wider than its mast.
const gray = '#999b96'
const capBlue = '#2b6fc4'
const panelGray = '#a9adae'
const metal = '#bcc0be'
const lens = '#fff0bc' // In the bulb palette, so it glows at night.

function phoneColumn(b, x, y, z) {
  b.box(x, y + 1.3, z, 0.28, 2.6, 0.28, gray)
  b.box(x, y + 1.35, z - 0.149, 0.18, 0.37, 0.024, '#343936')
  b.box(x, y + 1.39, z - 0.165, 0.146, 0.19, 0.013, panelGray)
  for (const s of [-1, 1]) {
    b.box(x + s * 0.142, y + 2.26, z, 0.013, 0.33, 0.192, capBlue)
    b.box(x, y + 2.26, z + s * 0.142, 0.192, 0.33, 0.013, capBlue)
  }
  b.fine?.(() => {
    const label = (points) =>
      b.quad(...points.map(([u, v]) => [x + 0.142, y + v, z - u]), '#fffafa')
    for (const [i, letter] of [...'EMERGENCY'].entries())
      engrave(label, ' ' + letter + ' ', -0.1, 0.2, 1.985 - i * 0.102, 0.084)
    for (const s of [-1, 1]) b.box(x + s * 0.147, y + 2.26, z, 0.008, 0.019, 0.203, gray)
  })
  b.cyl(x, y + 2.65, z, 0.193, 0.1, gray)
}

function diskLamp(b, x, y, z, height) {
  const head = height - 0.33
  b.cyl(x, y + head / 2, z, 0.05, head, '#686964')
  b.cyl(x, y + head + 0.04, z, 0.201, 0.08, lens)
  b.cyl(x, y + head + 0.205, z, 0.31, 0.25, metal)
}

export const beacons = [
  { x: -83.07, z: 414.21, r: 0.19, height: 2.7, draw: phoneColumn },
  { x: -85.99, z: 414.35, r: 0.05, height: 3.48, cap: { r: 0.31, bottom: 3.15 }, draw: diskLamp },
  { x: -99.4, z: 414.42, r: 0.05, height: 3.48, cap: { r: 0.31, bottom: 3.15 }, draw: diskLamp },
]
export function fieldBeacons(b, ground) {
  for (const { x, z, r, height, cap, draw } of beacons) {
    const y = ground(x, z)
    draw(b, x, y, z, height)
    b.contacts?.circle(x, z, r, y, y + height)
    if (cap) b.contacts?.circle(x, z, cap.r, y + cap.bottom, y + height)
  }
}
