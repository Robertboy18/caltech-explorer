import { expect, test } from 'vitest'
import { districtSites, skyline } from '../src/world/city/skyline'
import terrain from '../public/data/terrain.json'

const flat = () => 0

// One background tree or block on level ground, with its own vertices only.
// The civic dome is always part of the mesh, far from these sites.
function alone(row) {
  const mesh = skyline(terrain.near, flat, { value: 0 }, [row])
  const { position: p, uv } = mesh.geometry.attributes
  const [x, z] = row
  const points = []
  for (let i = 0; i < p.count; i++) {
    const dx = p.getX(i) - x, dz = p.getZ(i) - z
    if (Math.hypot(dx, dz) > 30) continue
    points.push({ r: Math.hypot(dx, dz), angle: Math.atan2(dz, dx), y: p.getY(i), u: uv.getX(i), v: uv.getY(i) })
  }
  mesh.geometry.dispose()
  mesh.material.dispose()
  return points
}

// Sites just outside the playable rectangle and far across the district.
const near = [-236, 650, 0, 6, 18]
const far = [-1206, 1502, 0, 6, 18]

test.each([['near', near, 6], ['far', far, 5]])('a %s crown is an irregular rounded mass, not a five sided solid', (_, row, sides) => {
  const points = alone(row)
  const radius = row[3]
  const widest = points.filter(p => p.r > .72 * radius)
  expect(widest.length).toBeGreaterThanOrEqual(sides)
  // Jittered, but never past the radius the survey left clear.
  expect(new Set(widest.map(p => p.r.toFixed(2))).size).toBeGreaterThan(2)
  expect(Math.max(...points.map(p => p.r))).toBeLessThanOrEqual(radius + 1e-6)
  // A base, a broad middle and an upper tier. The top stays within the height.
  const heights = points.map(p => p.y)
  const span = Math.max(...heights) - Math.min(...heights)
  const upper = points.filter(p => p.y - Math.min(...heights) > .7 * span && p.r > .3 * radius)
  expect(upper.length).toBeGreaterThanOrEqual(3)
  expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(row[4] + 1.4 + 1e-6)
  // The upper tier turns against the middle, so edges do not line up.
  const turn = Math.PI * 2
  const apart = upper.map(a => Math.min(...widest.map(b => {
    const d = ((a.angle - b.angle) % turn + turn) % turn
    return Math.min(d, turn - d)
  })))
  expect(Math.max(...apart)).toBeGreaterThan(.2)
})

test('two trees of one size do not share a silhouette', () => {
  const shape = row => alone(row).map(p => p.r.toFixed(2)).join()
  expect(shape(near)).not.toBe(shape([near[0] + 24, near[1] + 8, 0, 6, 18]))
})

test('each block wall starts its window grid at its own whole bay', () => {
  const walls = row => {
    const lit = alone(row)
    const starts = []
    // Four vertices a wall: two at the ground, then two at the eaves.
    for (let i = 0; i + 3 < lit.length; i += 4) {
      const [a, b, c, d] = lit.slice(i, i + 4)
      if (a.v !== 0 || c.v <= 0) continue
      expect(Number.isInteger(a.u)).toBe(true)
      expect(d.u).toBe(a.u)
      expect(c.u).toBe(b.u)
      expect(b.u - a.u).toBe(i % 8 ? 5 : 6)
      starts.push(a.u)
    }
    return starts
  }
  const first = walls([800, 800, 16, 20, 12])
  const second = walls([840, 800, 16, 20, 12])
  expect(first).toHaveLength(4)
  expect(new Set([...first, ...second]).size).toBeGreaterThan(4)
})

test('night darkens walls and crowns before the windows are lit', () => {
  const mesh = skyline(terrain.near, flat, { value: 1 }, [near])
  const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <opaque_fragment>' }
  mesh.material.onBeforeCompile(shader)
  const code = shader.fragmentShader
  const dim = code.indexOf('outgoingLight*=mix(1.,.25,blockNight)')
  expect(dim).toBeGreaterThan(-1)
  expect(dim).toBeLessThan(code.indexOf('max(0.,-blockGrid.y)'))
  expect(dim).toBeLessThan(code.indexOf('window*blockNight'))
  // A lattice only slides along with a new offset; a hash gives a new pattern.
  expect(code).not.toContain('vec2(.413,.731)')
  mesh.geometry.dispose()
  mesh.material.dispose()
})

test('the whole district still fits one 16 bit draw', () => {
  const rows = districtSites()
  const mesh = skyline(terrain.near, flat, { value: 0 }, rows)
  const g = mesh.geometry
  expect(g.attributes.position.count).toBeLessThan(65536)
  expect(g.index.array).toBeInstanceOf(Uint16Array)
  expect(g.index.count / 3).toBeLessThan(45_000)
  // Every reserved slot is filled: a short write would leave points at the origin.
  const p = g.attributes.position
  let blank = 0
  for (let i = 0; i < p.count; i++) if (!p.getX(i) && !p.getY(i) && !p.getZ(i)) blank++
  expect(blank).toBe(0)
  g.dispose()
  mesh.material.dispose()
})

test('only crowns are marked as leaves, and their clumps fade before they can shimmer', () => {
  expect(new Set(alone(near).map(p => p.u))).toEqual(new Set([-1]))
  expect(alone([800, 800, 16, 20, 12]).every(p => p.u >= 0)).toBe(true)
  const mesh = skyline(terrain.near, flat, { value: 0 }, [near])
  const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <opaque_fragment>' }
  mesh.material.onBeforeCompile(shader)
  expect(shader.vertexShader).toContain('leafPoint=position')
  const code = shader.fragmentShader
  const leaves = code.slice(code.indexOf('if (blockGrid.x<-.5)'))
  expect(leaves).toContain('discard')
  expect(code.split('discard')).toHaveLength(2)
  // The fade follows range alone: a slope-dependent width spares edge-on sides.
  expect(code).toContain('length(vViewPosition)*length(fwidth(eye))')
  expect(code).not.toContain('fwidth(leafPoint)')
  mesh.geometry.dispose()
  mesh.material.dispose()
})

test.each([['near', near], ['far', far]])('a %s crown is lit as one rounded mass, not face by face', (_, row) => {
  const [x, z] = row
  const mesh = skyline(terrain.near, flat, { value: 0 }, [row])
  const { position: p, normal: n } = mesh.geometry.attributes
  let checked = 0
  for (let i = 0; i < p.count; i++) {
    const dx = p.getX(i) - x, dz = p.getZ(i) - z, r = Math.hypot(dx, dz)
    if (r < .35 * row[3] || r > 30) continue
    // Outward from the trunk line, so the silhouette turns away evenly.
    expect((n.getX(i) * dx + n.getZ(i) * dz) / (r * Math.hypot(n.getX(i), n.getZ(i)))).toBeCloseTo(1, 4)
    expect(Math.hypot(n.getX(i), n.getY(i), n.getZ(i))).toBeCloseTo(1, 4)
    checked++
  }
  expect(checked).toBeGreaterThan(6)
  mesh.geometry.dispose()
  mesh.material.dispose()
})

// Rings start at their own angles. A band stitched from the wrong corner
// stretches triangles through the middle of the crown.
test('every crown is a closed skin with no triangle reaching across it', () => {
  const rows = []
  for (let i = 0; i < 60; i++) rows.push([-602 - 24 * (i % 10), 702 + 24 * Math.floor(i / 10), 0, 6, 18])
  for (const row of rows.filter((_, i) => i % 3 === 0)) rows.push([row[0] - 900, row[1] + 900, 0, 6, 18])
  for (const row of rows) {
    const [x, z] = row
    const mesh = skyline(terrain.near, flat, { value: 0 }, [row])
    const { position: p, uv } = mesh.geometry.attributes
    const index = mesh.geometry.index.array
    const edges = new Map()
    for (let t = 0; t < index.length; t += 3) {
      const corners = [index[t], index[t + 1], index[t + 2]]
      if (uv.getX(corners[0]) !== -1) continue
      const angles = corners.filter(i => Math.hypot(p.getX(i) - x, p.getZ(i) - z) > .3 * row[3])
        .map(i => Math.atan2(p.getZ(i) - z, p.getX(i) - x))
      for (const a of angles) for (const b of angles)
        expect(Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))).toBeLessThan(2.7)
      for (let i = 0; i < 3; i++) {
        const key = corners[i] + '>' + corners[(i + 1) % 3]
        expect(edges.has(key)).toBe(false)
        edges.set(key, corners[(i + 1) % 3] + '>' + corners[i])
      }
    }
    // Each edge is walked once each way, except around the open foot.
    const open = [...edges].filter(([, back]) => !edges.has(back))
    const foot = Math.min(...open.flatMap(([key]) => key.split('>').map(i => p.getY(+i))))
    for (const [key] of open) for (const i of key.split('>')) expect(p.getY(+i)).toBeCloseTo(foot, 4)
    expect(open.length).toBeLessThanOrEqual(5)
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
})
