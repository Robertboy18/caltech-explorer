import { capital } from './cloister'
import { facade } from '../kit/campus'
import { arch } from '../athenaeum/east'

// Inner court edges follow the Facilities footprints. The depths, bay counts
// and mouldings are estimates from the Caltech tour images, particularly
// the carved imposts at Dabney and the narrower Blacker garden arches.
// Code, left, right, face, direction into court, spring elevation, bays.
export const residenceArcades = [
  ['057', 170.68, 191.62, 121, 1, 0.83, 7],
  ['059', 242.92, 255.8, 121, 1, 1.03, 5],
  ['058', 175.74, 191.76, 158.65, -1, -0.18, 5],
  ['060', 240.86, 261.55, 158.97, -1, 0.87, 7],
]
const wall = '#f2e8d3',
  stone = '#d7c7ac',
  ivory = '#f9f1de',
  iron = '#36312e'

// Trees and square wells in the court photographs. Species, spread and
// trunk positions are estimates. Keep the long axis of each gallery clear.
export const courtPlantings = [
  [175.15, 126.8, 0, 8.6, 0.039, 0, false, 0.83],
  [188.61, 127.23, 0, 7.5, -0.063, 0, false, 0.91],
  [245.98, 126.61, 3, 6.7, -0.09, 0, false, 1.03],
  [189.53, 151.3, 1, 9.73, 0.025, 0, false, 0.93],
  [243.54, 151.14, 0, 8.3, 0.094, 0, false, 0.86],
  // Mature tree beyond the Avery terrace tables. Position and size are
  // estimates from field footage and the B23 aerial.
  [159.4, -293.8, 0, 9.7, -0.09, 0, false, 1.44],
]

// The short paired rails descend east across the steps in the tour.
// Stop the upper returns on the first tread, clear of the central ramp.
function terraceRails(b,ground) {
  const steel = '#57534b'
  for (const z of [-291.35,-292.24]) {
    const height = x => 4.89 - (x - 156.95)*.27
    for (const x of [157.03,158.38]) {
      const low = ground(x,z)-.05
      b.box(x,(low+height(x))/2,z,.045,height(x)-low,.045,steel)
    }
    b.box(157.705,height(157.705),z,1.575,.046,.05,steel,0,-Math.atan(.27))
    for (const x of [156.95,158.46]) b.box(x,height(x)-.066,z,.042,.147,.049,steel)
    for (let i=0; i<5; i++) {
      const x = 157.08+i*.315
      b.contacts.box(x,z,.316,.06,0,ground(x,z)-.11,height(x)+.071)
    }
  }

  // The second pair in the 2024 courtyard view crosses the short north
  // stair. Keep both top returns on the landing, south of the columns.
  for(const x of [162.31,163.19]){
    const start=-294.19, span=1.71, drop=.53
    const height=z=>5.01-drop*(z-start)/span
    b.box(x,height(start+span/2),start+span/2,.046,.046,Math.hypot(span,drop),steel,0,0,Math.atan2(drop,span))
    for(const s of [-1,1]){
      const z=s<0 ? start : start+span
      const post=z+s*.22, bottom=ground(x,post)-.04
      b.box(x,height(z),z+s*.11,.046,.046,.26,steel)
      b.box(x,(bottom+height(z))/2,post,.046,height(z)-bottom,.046,steel)
      b.contacts.box(x,z+s*.11,.055,.28,0,bottom,height(z)+.03)
    }
    for(let i=0;i<6;i++){
      const z=start+(i+.5)*span/6
      b.contacts.box(x,z,.055,span/6+.005,0,ground(x,z)-.16,height(z)+.068)
    }
  }

  // Each group of four tiles spans less than two texels on
  // the campus map, so give the near view sharp edges in the decor batch.
  const colors = ['#ad604b','#b56349','#a9533f','#b9795e']
  function insert(x,z,i) {
    // The last panel meets the sloped joint between the two landings.
    const corner=(x,z)=>[x,ground(x,z)+.012,z]
    for (const dx of [-1,1]) for (const dz of [-1,1]) {
      const u = x + dx*.207, v = z + dz*.207
      b.quad(corner(u-.199,v+.199),corner(u+.199,v+.199),corner(u+.199,v-.199),corner(u-.199,v-.199),
        colors[(i + (dx+1) + (dz+1)/2)%4])
    }
  }
  for (const x of [153.12,158.36]) for (let i=0; i<4; i++)
    insert(x,-278.906-i*3.8,i)
  for (const x of [151.7,157.2,162.8,168.3]) insert(x,-294.94,0)
}

export function courtArcades(b, ground) {
  terraceRails(b,ground)
  for (const [x, z, k] of courtPlantings) {
    const y = ground(x, z)
    const w = k === 3 ? 2.32 : 1.45
    b.contacts.box(x, z, w + 0.14, w + 0.14, 0, y - 0.23, y + 0.27)
    // The Avery well straddles the final step. Keep the soil above
    // the upper tread, below the stone rim and the original base intact.
    const rise = Math.min(.1, Math.max(0, ground(x,z - .4*w) - y - .09))
    b.box(x, y - .075 + rise/2, z, w, .4 + rise, w, '#61472e')
    for (const s of [-1, 1]) {
      b.box(x + (s * w) / 2, y - 0.03, z, 0.16, 0.55, w + 0.16, stone)
      b.box(x, y - 0.03, z + (s * w) / 2, w - 0.16, 0.55, 0.16, stone)
    }
    for (let j = 0; j < 11; j++) {
      const angle = (j * 2 * Math.PI) / 11
      b.steps?.shrubs.push([
        x + w * 0.31 * Math.cos(angle),
        y + 0.08,
        z + w * 0.31 * Math.sin(angle),
        0.38 + 0.1 * Math.sin(j * 3.7),
        0.81,
      ])
    }
  }
  for (const [code, l, r, z, s, y, n] of residenceArcades) {
    const length = r - l,
      pitch = length / n,
      middle = (l + r) / 2
    const f = facade(b, middle, y, z, s > 0 ? 0 : Math.PI)
    const { box, pt } = f
    const rise = code === '060' ? 1.26 : 1.08
    const cap = rise + 0.29
    const radius = pitch / 2 - 0.23
    const deep = 3.44
    // Keep the roof and columns in the same collision index as benches,
    // so flying into a court does not snap the visitor up to the main roof.
    b.contacts.box(middle, z - s * 1.45, length + 0.45, 3.89, 0, y + cap - 0.14, y + cap + 0.52)
    box(0, cap, -1.45, length + 0.54, 0.24, 3.9, stone)
    box(0, cap + 0.12, 0.41, length + 0.67, 0.11, 0.24, ivory)
    for (const side of [-1, 1]) {
      const u = side * (length / 2 + 0.12)
      box(u, cap / 2, -0.28, 0.26, cap, 0.55, wall)
    }
    const roof = (u, d) => pt(u, cap + 0.19 + (0.56 - d) * 0.092, d)
    b.quad(
      roof(-length / 2 - 0.4, 0.56),
      roof(length / 2 + 0.4, 0.56),
      roof(length / 2 + 0.4, -deep),
      roof(-length / 2 - 0.4, -deep),
      '#ad5635',
    )
    box(0, cap + 0.198, 0.537, length + 0.79, 0.106, 0.13, '#98482e')
    for (let j = 0; j <= n; j++) {
      const u = j * pitch - length / 2,
        [x, , Z] = pt(u, 0, -0.27)
      const foot = ground(x, Z)
      b.contacts.circle(x, Z, 0.265, foot - 0.37, y + cap)
      b.box(x, foot - 0.045, Z, 0.55, 0.35, 0.55, stone)
      b.cyl(x, foot + 0.16, Z, 0.244, 0.095, ivory)
      b.cyl(x, (foot + y - 0.16) / 2, Z, 0.168, y - foot - 0.51, stone)
      capital(b, x, y, Z)
      box(u, cap / 2, -0.27, 0.465, cap, 0.54, wall)
      if (j === n) continue
      const center = u + pitch / 2
      arch(b, { ...f, back: true }, center, 0, rise, radius, cap, 0.54, wall, ivory)
      // Fit the overhead collision slices to the same ellipse as the
      // soffit. The clear opening is taller at the middle of each bay.
      for (let k = 0; k < 12; k++) {
        const t = (2 * (k + 0.5)) / 12 - 1
        const [X] = pt(center + t * radius, 0, 0)
        b.contacts.box(X, z - s * 0.27, radius / 6, 0.54, 0, y + rise * Math.sqrt(1 - t * t), y + cap)
      }
      for (const d of [-0.98, -2.21]) box(center, cap - 0.169, d, pitch, 0.1, 0.105, '#82604a')
      const [X, , L] = pt(center, 0, -1.67)
      if (j % 2 === 0) {
        b.cyl(X, y + cap - 0.28, L, 0.018, 0.36, iron)
        b.cyl(X, y + cap - 0.56, L, 0.115, 0.27, '#ffedc3')
        for (const v of [-0.72, -0.4]) b.cyl(X, y + cap + v, L, 0.162, 0.057, iron)
      }
      if (code === '058') {
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4
          b.box(
            x + 0.133 * Math.cos(a),
            y + cap - 0.233 + 0.133 * Math.sin(a),
            z - 0.05,
            0.18,
            0.088,
            0.08,
            ivory,
            0,
            a,
          )
        }
      }
    }
  }
}

export function courtPaving(c, atlas) {
  // Small lawn at Fleming, tiled patios with border courses on the other
  // side of the main court. The north and south entries stay unobstructed.
  for (const [l, t, r, d, lawn] of [
    [170.3, 117.85, 192, 132.9, true],
    [242.5, 117.9, 256.2, 132.9, true],
    [175.2, 145, 192.1, 162, false],
    [240, 145, 262, 162, false],
  ]) {
    c.fillStyle = atlas ? '#fff9e9' : '#cca17f'
    c.fillRect(l, t, r - l, d - t)
    const x = l + 2.65,
      z = t + (lawn ? 4.7 : 2.4),
      w = r - l - 5.3,
      h = d - t - 7
    c.fillStyle = atlas ? '#d4ba99' : '#ac7257'
    c.fillRect(x - 0.22, z - 0.22, w + 0.44, h + 0.44)
    c.fillStyle = lawn ? '#83a755' : atlas ? '#fff9e9' : '#c38b6b'
    c.fillRect(x, z, w, h)
  }
}
