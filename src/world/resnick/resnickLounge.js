import { LatheGeometry, Vector2 } from 'three'

const frame = '#352e2a'
const black = '#242529'
const leather = '#bd713e'

// Upright and inclined glulam in pairs with steel end shoes. Pale
// aluminium fins continue across the panes beyond the timber.
export function timberBays(box, bays, step, h, north) {
  const end = bays * step / 2, tilt = Math.atan2(step, h)
  for (let i = 0; i < bays; i += 2) {
    // The returns share one corner post. Keeping both at the outer
    // endpoints would drive the west post through the first north fin.
    const offset = north && !i ? .44 : 0
    const u = i * step - end + offset, run = step - offset
    const slope = Math.atan2(run, h)
    box(u, h / 2, .34, .227, h, .272, '#c68d58', 'wood')
    box(u + run / 2, h / 2, .34, .193, Math.hypot(h, run), .218, '#d5a46c', 'wood', 0, 0, -slope)
    box(u, .115, .34, .242, .23, .285, frame, 'metal')
    for (const t of [.046, .954]) {
      box(u + t * run, t * h, .34, .206, .31, .233, frame, 'metal', 0, 0, -slope)
      for (const v of [-.066, .066])
        box(u + (t + v / h) * run, t * h + v, .465, .03, .03, .03, '#948777', 'metal')
    }
  }
  if (north) box(end, h / 2, .34, .227, h, .272, '#c68d58', 'wood')
  for (let i = 0; i < bays; i++)
    box((i + .5) * step - end, h / 2, -.192, .091, Math.hypot(h, step), .28,
      '#d3d7d6', 'metal', 0, 0, -tilt)
  box(0, .18, .135, end * 2, .081, .123, '#9b9184', 'metal')
}

export function pendants(k) {
  // Continuous spun-metal silhouette. A cluster shares one shade mesh.
  const profile = [[.218, -.232], [.236, -.232], [.224, -.08], [.203, .046], [.164, .143],
    [.113, .198], [.059, .225], [0, .232]]
  const shade = k.profile('bell', 'metal', new LatheGeometry(profile.map(p => new Vector2(...p)), 20))
  for (const [x, y, z] of [
    [-2.7, 2.9, -.7], [-1.86, 2.62, -.48], [-1.33, 2.98, -1.45],
    [-2.48, 2.64, -2.12], [-1.82, 2.87, -2.45], [-2.91, 3.06, -3.05], [-1, 2.68, -2.91],
  ]) {
    k.drum(x, (k.h + y) / 2, z, .011, k.h - y, .011, black)
    shade(x, y, z, '#857968')
    k.drum(x, y - .228, z, .459, .019, .459, '#ffdfa2', 'light')
  }
}

function sofa(k, x, z, width, yaw, count) {
  const f = k.fixture(x, z, yaw)
  const span = (width - .2) / count
  f.solid(0, 0, width, .86, true, .92)
  f.rounded(0, .25, 0, width, .19, .84, leather, 'leather')
  f.rounded(0, .49, -.362, width, .664, .129, leather, 'leather')
  for (const s of [-1, 1]) {
    f.rounded(s * (width / 2 - .05), .443, .054, .094, .54, .739, leather, 'leather')
    for (const t of [-1, 1])
      f.box(s * (width / 2 - .113), .096, t * .325, .027, .192, .027, black, 'metal')
  }
  for (let i = 0; i < count; i++) {
    const u = (i - (count - 1) / 2) * span
    f.rounded(u, .412, .105, span - .012, .174, .657, leather, 'leather')
    f.rounded(u, .693, -.253, span - .012, .419, .156, '#b56a3c', 'leather', 0, -.088)
    k.seats.push({ x: x + u * Math.cos(yaw), y: 1.23, z: z - u * Math.sin(yaw), yaw: Math.PI - yaw })
  }
}

function lowTable(k, x, z) {
  k.solid(x, z, 1.48, .66, false, 0, .449)
  k.contact(x, z, 1.48, .66, .17)
  k.rounded(x, .409, z, 1.48, .042, .66, black, 'metal')
  for (const side of [-1, 1]) for (let i = -4; i <= 4; i++)
    k.box(x + side * .512, .195, z + i * .056, .076, .39, .033, black, 'metal')
}

function sideTable(k, x, z, width, h) {
  k.solid(x, z, width, width, false, 0, h + .023)
  k.contact(x, z, width, width, .17)
  k.rounded(x, h, z, width, .024, width, black, 'metal')
  k.drum(x, h / 2, z, .03, h, .03, black, 'metal')
  k.rounded(x, .013, z, width * .68, .026, width * .68, black, 'metal')
}

export function loungeFurniture(k) {
  sofa(k, -2.13, 1.04, 2.26, Math.PI, 2)
  sofa(k, -.15, -3.76, 2.67, -Math.PI / 2, 3)
  lowTable(k, -1.88, -1.45)
  sideTable(k, -2.73, .26, .51, .57)
  const x = -2.19, z = -3.87, yaw = .28, red = '#c02a1a'
  const f = k.fixture(x, z, yaw)
  f.solid(0, 0, .49, .49, true, .97)
  k.seats.push({ x, z, y: 1.19, yaw: Math.PI - yaw })
  f.rounded(0, .461, 0, .49, .064, .467, red)
  f.rounded(0, .779, -.228, .447, .302, .06, red, 'matte', 0, -.105)
  f.rounded(0, .571, -.206, .113, .283, .056, red)
  for (const u of [-1, 1]) for (const v of [-1, 1])
    f.drum(u * .186, .219, v * .183, .033, .452, .033, red, 'matte', 0, -.143 * v, .128 * u)
  sofa(k, 2.87, 1.7, 2.39, -Math.PI / 2, 2)
  sideTable(k, 1.89, 1.4, .73, .45)
}
