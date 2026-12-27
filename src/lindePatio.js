// The east court between Linde Laboratory and Arms. The paving and steps
// already exist. Keep their through walk on the west side of the pool.
const iron = '#252529'

function arch(b, floor) {
  const x = -144.88, z = 127.53, r = 1.68, spring = floor + 2.34, top = floor + 4.57
  const plaster = '#eddfc9', depth = .43
  for (const [l, h] of [[-147.15, x - r], [x + r, -142.29]]) {
    b.box((l+h)/2, top/2, z, h-l, top, depth, plaster)
    b.contacts?.box((l+h)/2, z, h-l, depth, 0, 0, top)
  }
  const p = i => [x + r * Math.cos(i * Math.PI / 16), spring + r * Math.sin(i * Math.PI / 16)]
  for (let i = 0; i < 16; i++) {
    const [a, y] = p(i), [c, h] = p(i + 1)
    for (const s of [-1, 1]) {
      const d = z + s * depth / 2
      b.quad([a,y,d], [c,h,d], [c,top,d], [a,top,d], plaster)
    }
    const l = z - depth/2, t = z + depth/2
    b.quad([a,y,l], [a,y,t], [c,h,t], [c,h,l], '#c5ab8d')
    b.contacts?.box((a+c)/2, z, a-c, depth, 0, Math.min(y,h), top)
  }
  b.box(-144.72, top + .04, z, 4.9, .09, .5, '#d2b897')
}

// A rectangular rod aligned with a 3D segment. Fine connectors and wires
// use the batch's small-solid culling. No per-rod materials or meshes.
function rod(b, from, to, d, color) {
  const [x, y, z] = from, [X, Y, Z] = to
  const dx = X - x, dy = Y - y, dz = Z - z
  b.box((x+X)/2, (y+Y)/2, (z+Z)/2, Math.hypot(dx, dy, dz), d, d, color,
    Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz)))
}

// Draw the red silhouette with open strips so it stays in the reduced
// batch. The interior rods are regular fine detail at this scale.
function outerRod(b, a, c) {
  const [x,y,z] = c.map((v,k) => v - a[k])
  const length = Math.hypot(x,y,z), side = Math.hypot(x,z)
  const u = [-z/side, 0, x/side]
  const v = [x*y/(length*side), -side/length, z*y/(length*side)]
  const edge = (p,s,t) => p.map((q,k) => q + .0125 * (s*u[k] + t*v[k]))
  for (const s of [-1, 1]) {
    b.quad(edge(a,s,s), edge(c,s,s), edge(c,-s,s), edge(a,-s,s), '#a01f1b')
    b.quad(edge(a,-s,s), edge(c,-s,s), edge(c,-s,-s), edge(a,-s,-s), '#a01f1b')
  }
}

// Artist's statement, 2010–11. 32 rods, nested rhombohedra, axial tilt
// and Earth-scaled edges. Heading, pool height and placement are estimates.
// https://lindecenter.caltech.edu/our-building/linde-sculpture
function perception(b, floor) {
  const x = -140.9, z = 133.9, edge = 1.2714, phi = (1 + Math.sqrt(5))/2
  const size = edge * phi * phi, offset = size * (1/phi - .5)
  const base = [x - offset, floor + .18, z + offset]
  b.box(x, floor - .07, z, size, .36, size, '#1d1f24')
  b.box(x, floor + .11, z, size - .12, .036, size - .12, '#28373d')
  b.box(x - offset/phi, floor + .145, z + offset/phi, edge, .07, edge, iron)
  b.contacts?.box(x, z, size, size, 0, floor - .25, floor + .18)

  const angle = 23.4 * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle)
  // Three equal vectors, 120 degrees apart around their tilted diagonal.
  const h = Math.sqrt((1 + 2*s)/3), r = Math.sqrt(1 - h*h)
  const axes = [0, 1, 2].map(i => {
    const a = i * 2 * Math.PI / 3, u = r * Math.cos(a), v = r * Math.sin(a)
    const horizontal = h*s + u*c
    return [.5*horizontal + Math.sqrt(3)*v/2, h*c - u*s, -.5*Math.sqrt(3)*horizontal + .5*v]
  })
  const outer = Array.from({length: 8}, (_, i) =>
    base.map((start, k) => axes.reduce((u, axis, j) => u + (i & (1<<j) ? axis[k] * edge : 0), start)))
  const nucleus = base.map((u, k) => u + (outer[7][k] - u) / phi)
  const inner = outer.map(p => p.map((u, k) => nucleus[k] + (u - nucleus[k]) / phi))
  for (let i = 0; i < 8; i++) {
    for (const bit of [1, 2, 4]) if (!(i & bit)) {
      outerRod(b, outer[i], outer[i|bit])
      rod(b, inner[i], inner[i|bit], .025/phi, '#472d40')
    }
    rod(b, inner[i], outer[i], .012, '#584033')
  }
  b.contacts?.box(x, z, 2.35, 2.52, 0, floor + .18, outer[7][1])
}

function sails(b, floor) {
  // Four overlapping sight lines in the walking tour and FY20 cover.
  // Keep the open centre, cream cloth and cable returns to both walls.
  const point = (x,h,z) => [x, floor+h, z]
  const west = -147.13, east = -134.24
  const corners = [
    point(west,3.55,128.36), point(east,4.08,128.36),
    point(east,3.39,138.21), point(west,4.18,138.21),
  ]
  const tips = [
    point(-140.95,4.31,132.47), point(-139.65,3.92,133.46),
    point(-140.72,4.76,134.4), point(-142.06,4.15,133.48),
  ]
  for (let i = 0; i < 4; i++) {
    const points = [corners[i], corners[(i+1)%4], tips[i]]
    const perimeter = []
    const mid = points[0].map((u, k) => (u + points[1][k] + points[2][k])/3)
    const color = i % 2 ? '#f1e7d8' : '#eaddc8'
    for (let j = 0; j < 3; j++) {
      const a = points[j], c = points[(j+1)%3]
      const along = t => a.map((v,k) =>
        v + (c[k] - v)*t + (mid[k] - (v + c[k])/2)*.75*t*(1-t))
      for (let k = 0; k < 6; k++) {
        const left = along(k/6), right = along((k+1)/6)
        perimeter.push([left[0], left[2]])
        b.vertex(...mid, color, .96)
        b.vertex(...left, color)
        b.vertex(...right, color)
      }
    }
    rod(b, tips[i], tips[(i+1)%4], .012, iron)
    b.contacts?.canopy(points, perimeter)
  }
  const post = point(-138.8,3.88,138.2)
  b.cyl(post[0], floor + 1.8, post[2], .096, 4.18, '#d6c0a2')
  b.contacts?.circle(post[0], post[2], .096, floor-.29, post[1])
  rod(b, post, tips[2], .016, iron)
}

export function lindePatio(b, base) {
  // Heights over the mapped steps and the flat centre of the terrain grid.
  arch(b, base + 1.55)
  perception(b, base + 1.66)
  sails(b, base + 1.66)
}
