import { ExtrudeGeometry, Shape } from 'three'
import { painted } from '../../interiors/roomKit'

const ink = '#25262b'
const oak = '#a06945'

// Two continuous profiles keep the inlay and walnut nosing concentric.
// Coplanar box tops on adjacent bays would shimmer in the approach view.
function slab(inset, thickness) {
  const w = 1.868 - inset
  const path = new Shape()
  path.moveTo(-w, -4.867 + inset)
  path.lineTo(w, -4.867 + inset)
  for (let i = 0; i <= 28; i++) {
    const x = w * (1 - i / 14)
    path.lineTo(x, -5.73 + Math.sqrt((3.36 - inset) ** 2 - x * x))
  }
  path.closePath()
  const geometry = new ExtrudeGeometry(path, { depth: thickness, bevelEnabled: false })
  return geometry.rotateX(Math.PI / 2).translate(0, thickness, 0)
}

function checkout(frame, side, screen) {
  const f = frame.at(side * 4.16, -3.41)
  f.solid(0, 0, 1.36, 0.701)
  f.box(0, 0.462, -0.05, 1.19, 0.924, 0.568, oak, 'wood')
  f.box(0, 0.959, 0, 1.39, 0.071, 0.734, '#ddd2b8')
  f.box(0, 0.099, 0.237, 1.186, 0.187, 0.015, '#684029')
  const u = 0.148 * side
  f.box(u, 1.014, -0.09, 0.318, 0.039, 0.215, ink)
  f.box(u, 1.209, -0.119, 0.074, 0.424, 0.063, ink)
  f.box(u, 1.487, -0.058, 0.381, 0.621, 0.077, ink, 'matte', 0, -0.126)
  f.panel(u, 1.491, -0.015, 0.344, 0.564, screen, 0, -0.126).name = 'Self checkout ' + side
  f.box(u, 1.078, 0.059, 0.141, 0.158, 0.153, ink)
  f.box(u, 1.1, 0.139, 0.103, 0.029, 0.012, '#8bd1de', 'light')
  f.box(-side * 0.331, 1.006, 0.032, 0.391, 0.022, 0.458, '#4b5559')
  frame.sign(f, 'Self checkout', 0, 0.754, 0.244, 0.717, 0.141)
}

function cuttings(k, blade) {
  const top = 1.033
  function pot(x, z, d, color, stem) {
    k.drum(x, top + d * 0.45, z, d, d * 0.9, d, color)
    k.drum(x, top + d * 0.86, z, d * 1.07, 0.027, d * 1.07, color)
    k.drum(x, top + d * 0.89, z, d * 0.94, 0.02, d * 0.94, '#443632')
    const soil = top + d * 0.91
    k.drum(x, soil + stem / 2, z, 0.015, stem + 0.02, 0.015, '#616637')
    for (let i = 0; i < 8; i++)
      blade(x, soil + stem * (1 - i * 0.126), z, ['#5a823e', '#405e33', '#8ba949'][i % 3], i * 2.399 + z)
  }
  pot(-1.48, -3.22, 0.161, '#106779', 0.211)
  pot(1.417, -3.149, 0.167, '#e29729', 0.051)
  pot(1.316, -4.09, 0.242, '#b8a18c', 0.528)
  // Shallow propagation tray, two cuttings in cups and the hand-lettered card.
  const tray = k.fixture(-1.04, -2.916, -0.244)
  tray.box(0, 1.092, 0, 0.351, 0.118, 0.168, '#e6d5af')
  tray.box(0, 1.152, 0, 0.318, 0.008, 0.132, '#583c23')
  for (let i = 0; i < 15; i++) {
    const a = i * 2.399
    tray.oval(0.113 * Math.sin(a), 1.198, 0.051 * Math.cos(a), 0.021, 0.173, 0.034,
      i % 2 ? '#86a440' : '#adc255', 'matte', a, 0.747)
  }
  for (const u of [-0.103, 0.06]) {
    tray.drum(u, 1.067, 0.153, 0.07, 0.068, 0.07, '#c2d1ca')
    tray.oval(u, 1.129, 0.149, 0.021, 0.114, 0.029, '#839838', 'matte', 0, 0.41)
  }
  tray.box(0, 1.235, -0.076, 0.322, 0.212, 0.011, '#bd966b')
  tray.panel(0, 1.234, -0.068, 0.304, 0.185, painted(256, 152, c => {
    c.textAlign = 'center'
    c.fillStyle = '#48301e'
    c.font = 'italic 32px sans-serif'
    c.fillText('Free plant', 128, 49)
    c.fillText('cuttings', 128, 89)
  }))
}

// The desk, checkouts and reading tables follow the library plans. The 2025
// tours show the counter finishes, display and plants. Bay widths and the
// changing handouts are approximate. All three footprints stay unchanged.
export function informationDesk(k, frame, blade) {
  const screen = painted(200, 320, c => {
    c.fillStyle = '#f8f6ec'
    c.fillRect(0, 0, 200, 320)
    c.fillStyle = '#322b49'
    c.fillRect(0, 0, 200, 51)
    c.fillStyle = '#fff3d1'
    c.font = 'bold 21px sans-serif'
    c.fillText('Self checkout', 23, 34)
    c.fillStyle = '#475573'
    c.fillRect(24, 92, 152, 99)
    c.fillStyle = '#ef9340'
    c.fillRect(47, 230, 106, 24)
    c.fillStyle = '#fff0c1'
    for (let i = 0; i < 28; i++) c.fillRect(44 + i * 4, 114, 1 + (i * 7) % 3, 54)
  })
  for (const s of [-1, 1]) checkout(frame, s, screen)
  k.solid(0, -3.859, 3.88, 2.53)
  k.box(0, 0.474, -3.86, 3.285, 0.948, 1.842, oak, 'wood')
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.107
    const bay = frame.at(3.11 * Math.sin(a), -5.73 + 3.07 * Math.cos(a), a)
    bay.box(0, 0.514, 0, 0.368, 0.864, 0.4, oak, 'wood')
    bay.box(0, 0.052, 0, 0.361, 0.104, 0.301, '#633d29')
    bay.box(0, 0.855, 0.201, 0.383, 0.029, 0.03, '#603721')
  }
  k.profile('Desk rim', 'matte', slab(0, 0.073))(0, 0.946, 0, '#b7784e')
  k.profile('Desk surface', 'matte', slab(0.068, 0.014))(0, 1.019, 0, '#797c7d')
  k.box(0, 0.607, -2.453, 1.31, 0.438, 0.044, '#b16d43', 'wood')
  k.panel(0, 0.71, -2.426, 1.047, 0.112, painted(512, 56, (c, w) => {
    c.fillStyle = '#39231c'
    c.textAlign = 'center'
    c.font = '600 47px sans-serif'
    c.fillText('I N F O R M A T I O N', w / 2, 48, w - 4)
  })).name = 'Information'

  // Staff workstations face away from the queue.
  for (const x of [-0.641, 0.59]) {
    const f = frame.at(x, -3.41, x / 4)
    f.box(0, 1.058, 0, 0.242, 0.049, 0.18, ink)
    f.box(0, 1.23, 0.048, 0.061, 0.342, 0.066, ink)
    f.box(0, 1.349, 0, 0.488, 0.304, 0.061, '#30343a')
    f.box(0, 1.365, 0.033, 0.258, 0.141, 0.028, '#21252b')
    f.box(0, 1.043, -0.278, 0.356, 0.02, 0.143, '#383432')
  }
  k.box(0, 1.239, -4.632, 2.647, 0.412, 0.313, oak, 'wood')
  k.box(0, 1.24, -4.476, 2.526, 0.336, 0.04, '#d9c8a8', 'spines')
  k.box(0, 1.461, -4.62, 2.713, 0.043, 0.368, oak, 'wood')
  k.box(0, 1.64, -4.601, 0.061, 0.342, 0.066, ink)
  k.box(0, 1.974, -4.569, 1.61, 0.926, 0.075, ink)
  k.panel(0, 1.974, -4.526, 1.536, 0.864, painted(512, 288, c => {
    c.fillStyle = '#aacedd'
    c.fillRect(0, 0, 512, 288)
    c.fillStyle = '#324770'
    c.font = 'bold 50px sans-serif'
    c.fillText('Caltech Library', 42, 129)
    c.fillStyle = '#ad5931'
    c.fillRect(44, 151, 184, 7)
    c.font = '32px sans-serif'
    c.fillStyle = '#353f60'
    c.fillText('Sherman Fairchild', 44, 210)
  })).name = 'Library display'
  cuttings(k, blade)
  for (let j = 0; j < 3; j++) {
    k.box(-0.315 + j * 0.317, 1.049, -2.773, 0.238, 0.032, 0.283, j === 2 ? '#cd9979' : '#e8e1cf', 'matte', j * 0.104)
  }
  k.box(-0.557, 1.196, -2.827, 0.162, 0.323, 0.018, '#e5e8df', 'matte', -0.125, -0.107)
  k.box(-0.56, 1.207, -2.813, 0.144, 0.125, 0.014, '#576d87', 'matte', -0.125, -0.107)
}
