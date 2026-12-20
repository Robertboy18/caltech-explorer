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
const columns = [3, 8, 15].map((i) =>
  outer[i].map((u, j) => u * 0.87 + glass[i][j] * 0.13),
)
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
    cafe.p = [...inner, ...glass.slice().reverse()]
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
  const top = ([x, z]) => [x, y + 4.82, z]
  for (let i = 0; i < bays; i++) {
    b.quad(
      top(inner[i]),
      top(inner[i + 1]),
      top(outer[i + 1]),
      top(outer[i]),
      trim,
    )
  }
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
      c = glass[i + 1],
      e = glass[i]
    rim(a, d)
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
  rim(outer[0], glass[0])
  rim(outer[bays], glass[bays])
  for (const [x, z] of columns) {
    b.cyl(x, y + 0.04, z, 0.84, 0.12, trim)
    b.cyl(x, y + 2.16, z, 0.679, 4.34, '#837f76')
    for (let i = 0; i < 6; i++)
      b.cyl(x, y + 0.36 + i * 0.72, z, 0.69, 0.705, stone)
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
    if(i<14){
      panel(length/2,1.72,-.09,length,6.2,.18,"#f6f4ec")
      continue
    }
    panel(length / 2, 1.8, -0.06, length + 0.03, 5, 0.12, steel)
    panel(length / 2, 4.46, 0.025, length + 0.035, 0.55, 0.2, stone)
    panel(length / 2, 4.77, 0.035, length + 0.04, 0.1, 0.23, trim)
    panel(length / 2, 0.12, 0.04, length, 0.32, 0.18, stone)
    for (let j = 0; j < n; j++) {
      const u = ((j + 0.5) * length) / n
      panel(u, 2.2, 0.045, length / n - 0.06, 3.92, 0.08, '#466875')
      panel((j * length) / n, 2.2, 0.09, 0.075, 4, 0.1, steel)
      if (i === bays + 3 || i === bays + 4) {
        panel(u, 1.21, 0.12, length, 2.42, 0.08, steel)
        panel(u, 1.21, 0.165, length - 0.12, 2.27, 0.035, '#28424b')
        panel(
          i === bays + 3 ? length - 0.12 : 0.12,
          1.15,
          0.22,
          0.045,
          0.6,
          0.09,
          '#c9b789',
        )
      }
    }
    for (const v of [1.02, 3.02, 4.13])
      panel(length / 2, v, 0.1, length, 0.07, 0.1, steel)
  }
  // Service counter follows the tangent of the outer wall.
  for (const [v, w, h, d, color] of [
    [0.5, 5.1, 1, 0.86, steel],
    [1.05, 5.35, 0.1, 1.05, stone],
  ])
    b.box(
      x + 0.82 * Math.sin(angle),
      y + v,
      z + 0.82 * Math.cos(angle),
      w,
      h,
      d,
      color,
      angle,
    )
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
