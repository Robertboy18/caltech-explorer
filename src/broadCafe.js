// Estimated from the overhead sketch. Fit two arcs between the south and
// east edges of the plaza, with matching subdivisions for the roof.
const bays = 18
function arc(west, north, sweep) {
  const east = -130.32,
    south = -222.83
  const offset = 0.5 / Math.tan(sweep / 2)
  const cx = (west + east) / 2 + (south - north) * offset
  const cz = (south + north) / 2 + (east - west) * offset
  return Array.from({ length: bays + 1 }, (_, i) => {
    const a = (sweep * i) / bays,
      c = Math.cos(a),
      s = Math.sin(a)
    return [
      cx + (west - cx) * c - (south - cz) * s,
      cz + (west - cx) * s + (south - cz) * c,
    ]
  })
}
const outer = arc(-151, -242.5, Math.PI / 2)
// The service room fills the southeast corner. Subdivide the three
// straight runs to pair each roof bay with its public-side counterpart.
const inner = Array.from({length:bays+1},(_,i)=>{
  if(i<=7)return [-141.9+7.6*i/7,-222.83]
  if(i<=14)return [-134.3,-222.83-6.47*(i-7)/7]
  return [-134.3+3.98*(i-14)/4,-229.3]
})
// The street view shows a recessed storefront under the curved roof.
// Estimate the setback along each bay, keeping the receiving side fixed.
const glass = arc(-145.7, -233.2, (Math.PI * 4) / 9)
// The paired leaves meet three bays back from the north end of the arc.
const doorBay = 3
export const broadDoor = glass[bays - doorBay]
export const broadFloor = [...inner, ...glass.slice().reverse()]
const columns = [3, 8, 15].map((i) =>
  outer[i].map((u, j) => u * 0.87 + glass[i][j] * 0.13),
)
// Dining's entry photo shows daylight between the storefront and the
// curved shade. Its depth and the tie spacing are estimates.
const eave = outer.map((point, i) => point.map((u, j) => u * 0.64 + glass[i][j] * 0.36))
const roof = 5.94
export function broadSite(data) {
  // Keep the west connection to Broad. The July 2024 service-court view
  // places the east doors about three metres behind the old garage face.
  const receiving = data.buildings.find(o => o.code === "096R")
  if (receiving) receiving.p = [
    [-153.11,-218.96],[-153.1,-211.54],[-156.48,-211.54],[-156.48,-209.71],
    [-141.34,-209.73],[-141.34,-212.3],[-137.55,-212.3],[-137.55,-221.3],
    [-141.63,-221.3],[-141.62,-220.18],
  ]
  // The substation polygon is landscaped at street level in the Wilson view.
  data.buildings = data.buildings.filter(o => o.code !== '275')
  // Both survey polygons belong to one café. Replace them before indexing.
  const cafe = data.buildings.find(o => o.code === '096C')
  if (cafe) {
    data.buildings = data.buildings.filter(o => o.code !== '096C' || o === cafe)
    cafe.p = broadFloor.slice()
  }
  // Room links and procedural interiors use the original one-based order.
  // Keep those slots even when several refer to the same exterior.
  data.roomFootprints = data.buildings
  // Some overlapping county tiles repeat entire unnumbered buildings.
  // Keep just one mesh so different roof finishes cannot flicker in flight.
  const scenery = new Set()
  data.buildings = data.buildings.filter((o) => {
    if (o.code || o.name || o.cat) return true
    const key = JSON.stringify([o.p, o.holes])
    if (scenery.has(key)) return false
    scenery.add(key)
    return true
  })
}

const [x, z] = glass[bays / 2]
const angle = Math.atan2(
  glass[bays][1] - glass[0][1],
  glass[0][0] - glass[bays][0],
)
export function broadCafe(b, o) {
  const y = o.base,
    stone = '#d6cdbc',
    trim = '#aeb3b3',
    steel = '#9ba7a8'
  // A single square light on the east return toward the tables.
  b.box(-134.26,y+2.1,-227.2,.12,2.94,2.94,"#466875")
  for(let j=-1.5;j<=1.5;j++){
    b.box(-134.16,y+2.1,-227.2+j*.98,.08,3,.065,trim)
    b.box(-134.16,y+2.1+j*.98,-227.2,.08,.065,3,trim)
  }
  const deck = ([x, z]) => [x, y + roof, z]
  const top = ([x, z]) => [x, y + 4.82, z]
  const underside = ([x, z]) => [x, y + 4.32, z]
  function rim([x, z], [X, Z]) {
    b.box(
      (x + X) / 2,
      y + 4.565,
      (z + Z) / 2,
      Math.hypot(X - x, Z - z) + 0.018,
      0.51,
      0.085,
      '#bfc8cf',
      Math.atan2(z - Z, X - x),
    )
  }
  for (let i = 0; i < bays; i++) {
    const a = outer[i],
      d = outer[i + 1],
      c = eave[i + 1],
      e = eave[i]
    b.quad(deck(inner[i]), deck(inner[i + 1]), deck(glass[i + 1]), deck(glass[i]), trim)
    b.quad(top(e), top(c), top(d), top(a), trim)
    rim(a, d)
    rim(e, c)
    b.quad(underside(a), underside(d), underside(c), underside(e), '#747e85')
    if (i % 2 === 0)
      b.cyl(
        (a[0] + e[0]) / 2,
        y + 4.31,
        (a[1] + e[1]) / 2,
        0.09,
        0.035,
        '#fff3cf',
      )
  }
  rim(outer[0], eave[0])
  rim(outer[bays], eave[bays])
  b.contacts?.polygon([...outer, ...eave.slice().reverse()], y + 4.32, y + 4.82)
  for (const i of [0, 4, 8, 13, 17]) {
    const [x, z] = glass[i],
      [X, Z] = eave[i]
    const yaw = Math.atan2(z - Z, X - x)
    const w = Math.hypot(X - x, Z - z) + 0.08
    const u = (x + X) / 2,
      v = (z + Z) / 2
    b.box(u, y + 4.5, v, w, 0.44, 0.47, '#a9b4bb', yaw)
    b.contacts?.box(u, v, w, 0.47, yaw, y + 4.28, y + 4.72)
  }
  // Open stone courses share edges. The old stacked cylinders drew
  // concealed caps and a second core that only showed through the joints.
  for (const [x, z] of columns) {
    b.cyl(x, y + 0.04, z, 0.84, 0.12, trim)
    const edge = (i, h) => [
      x + 0.69 * Math.cos((i * Math.PI) / 7),
      y + h,
      z + 0.69 * Math.sin((i * Math.PI) / 7),
    ]
    for (let i = 0; i < 14; i++) {
      for (let j = 0; j < 6; j++) {
        const low = j * 0.72,
          high = low + 0.72,
          sill = low + (j ? 0.013 : 0)
        if (j) b.quad(edge(i, low), edge(i, sill), edge(i + 1, sill), edge(i + 1, low), '#837f76')
        b.quad(edge(i, sill), edge(i, high), edge(i + 1, high), edge(i + 1, sill), stone)
      }
    }
  }
  for (let i = 0; i < o.p.length; i++) {
    const [x, z] = o.p[i],
      [X, Z] = o.p[(i + 1) % o.p.length]
    const length = Math.hypot(X - x, Z - z),
      n = Math.max(1, Math.round(length / 1.38))
    const dx = (X - x) / length,
      dz = (Z - z) / length
    function panel(u, v, offset, w, h, d, c) {
      b.box(
        x + u * dx - dz * offset,
        y + v,
        z + u * dz + dx * offset,
        w,
        h,
        d,
        c,
        Math.atan2(-dz, dx),
      )
    }
    if (i < 14) {
      panel(length / 2, (roof - 1.38) / 2, -0.09, length, roof + 1.38, 0.18, '#f6f4ec')
      continue
    }
    const leaf = i === bays + doorBay || i === bays + doorBay + 1
    panel(length / 2, 1.8, -0.06, length + 0.03, 5, 0.12, steel)
    // The shallow joints are visible on the outer face alone.
    panel(length / 2, (4.13 + roof) / 2, 0, length + 0.035, roof - 4.13, 0.2, '#bfc8cf')
    b.fine?.(() => {
      const p = (u, v) => [x + u * dx - dz * 0.107, y + v, z + u * dz + dx * 0.107]
      for (const h of [4.85, 5.39])
        b.quad(p(0, h), p(length, h), p(length, h + 0.02), p(0, h + 0.02), '#76828b')
    })
    panel(length / 2, 0.12, 0.04, length, 0.32, 0.18, stone)
    for (let j = 0; j < n; j++) {
      const u = ((j + 0.5) * length) / n
      // The double door has one uninterrupted transom between its jambs.
      panel(u, 2.2, 0.045, leaf ? length + 0.012 : length / n - 0.06, 3.92, 0.08, '#466875')
      if (i !== bays + doorBay + 1)
        panel((j * length) / n, 2.2, 0.09, 0.075, 4, 0.1, steel)
      if (leaf) {
        panel(u, 1.21, 0.12, length, 2.42, 0.08, steel)
        panel(u, 1.21, 0.165, length - 0.12, 2.27, 0.035, '#28424b')
        panel(u, 0.137, 0.179, length - 0.04, 0.245, 0.033, trim)
        panel(u, 1.06, 0.226, length - 0.16, 0.036, 0.04, '#cfd3d1')
        const pull = i === bays + doorBay ? length - 0.095 : 0.095
        panel(pull, 1.28, 0.226, 0.036, 0.45, 0.04, '#cfd3d1')
        panel(pull, 1.48, 0.201, 0.034, 0.034, 0.068, '#cfd3d1')
        panel(length - pull, 1.06, 0.201, 0.034, 0.034, 0.068, '#cfd3d1')
      }
    }
    for (const v of leaf ? [3.18, 4.13] : [0.49, 1.38, 2.28, 3.18, 4.13])
      panel(length / 2, v, 0.1, length, 0.058, 0.084, steel)
  }
  // The service ledge projects into the walk, beyond the glass wall.
  const counterX = x + .82 * Math.sin(angle), counterZ = z + .82 * Math.cos(angle)
  b.contacts?.box(counterX, counterZ, 5.35, 1.05, angle, y - .08, y + 1.1)
  for (const [v, w, h, d, color] of [
    [0.5, 5.1, 1, 0.86, steel],
    [1.05, 5.35, 0.1, 1.05, stone],
  ])
    b.box(counterX, y + v, counterZ, w, h, d, color, angle)
  // Raised brick tree well with staggered joints and a coping course.
  b.cyl(-154, y + 0.18, -229, 2.5, 0.42, '#715040')
  for (let i = 0; i < 36; i++)
    for (let j = 0; j < 4; j++) {
      const a = ((i + (j % 2) * 0.5) * Math.PI) / 18
      b.box(
        -154 + 2.48 * Math.sin(a),
        y + 0.07 + j * 0.135,
        -229 + 2.48 * Math.cos(a),
        0.425,
        0.127,
        j === 3 ? 0.41 : 0.32,
        j === 3 ? '#d1b79d' : i % 3 ? '#964f37' : '#ac6347',
        a,
      )
    }
}

// Short flowering trees west of the crossing, taller crowns over the
// east strip. Heights follow B23. The 2023 view gives relative positions,
// not a survey of individual stems. A fixed spread preserves the grove seed.
export const broadLawn = [
  [-161.72, -244.46, 3, 6.24, 0.072, 0.04, false, 0.86],
  [-160.96, -239.63, 3, 5.71, -0.039, -0.014, false, 0.91],
  [-145.34, -243.94, 3, 11.97, 0.028, -0.028, false, 0.68],
  [-141.68, -245.16, 3, 13.24, -0.025, 0.015, false, 0.58],
]

// Leave a clear approach from the north walk to the double doors.
export const broadTables = [
  [-161, -234, true],
  [-156, -234, true],
  [-151, -234, true],
  [-161, -229, true],
  [-161, -224.8, true],
  [-151, -224.8, true],
  [-132.5, -240, true],
  [-132.6, -236, true],
  [-137.05, -239.4],
  [-136.75, -236],
  [-141.2, -238],
  [-143.25, -235],
  [-146.7, -232],
]
export function broadBarrier(x, z, height, pad) {
  if (height<3.6 && x>-102.47-pad && x<-96.37+pad && Math.abs(z+240)<2.31+pad) return true
  if (height<1.7 && Math.abs(z+249.2)<.17+pad && (Math.abs(x+75.215)<1.775+pad || Math.abs(x+90.71)<11.6+pad)) return true
  if (height<2.2 && Math.abs(x+78)<.8+pad && Math.abs(z+215)<9+pad) return true
  if (x < -164 || x > -129 || z < -246 || z > -221 || height > 4.32)
    return false
  if (columns.some(([a, b]) => Math.hypot(x - a, z - b) < 0.69 + pad))
    return true
  if (height < 0.6 && Math.hypot(x + 154, z + 229) < 2.68 + pad) return true
  if (height > 2.69) return false
  return broadTables.some(([a, b, umbrella]) => {
    if (!umbrella && height > 0.9) return false
    const radius =
      height < 0.9
        ? 1.03
        : height < 2.27
          ? 0.033
          : (1.65 * (2.69 - height)) / 0.42
    return (x - a) ** 2 + (z - b) ** 2 < (radius + pad) ** 2
  })
}
