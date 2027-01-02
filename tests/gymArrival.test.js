import { Box3, CylinderGeometry, Matrix4, Scene, Triangle, Vector3 } from 'three'
import { afterEach, expect, test, vi } from 'vitest'
import { gymFacade, gymPlaza } from '../src/world/braun/braunPlaza'
import { Batch } from '../src/engine/build'
import { tileMesh } from '../src/engine/distance'
import { finishTable } from '../src/materials/finishTable'
import { cylinderLOD } from '../src/engine/packedGeometry'
import {
  bedDepth,
  bedRadius,
  glassLine,
  gymPitch,
  gymPoint,
  gymYaw,
  halfBay,
  gymBarrier,
  gymThreshold,
} from '../src/world/braun/braunPlan'
import { gym } from '../src/world/braun/braunGym'
import { court } from '../src/world/braun/braunCourt'
import { grid } from './terrainFixture'

function canvas() {
  const context = new Proxy({}, { get: (o, k) => o[k] || (() => ({ addColorStop() {} })) })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
}

afterEach(() => vi.unstubAllGlobals())

function garden() {
  canvas()
  const batch = new Batch({}, [])
  batch.posts = []
  const boxes = vi.spyOn(batch, 'box')
  const labels = []
  gymPlaza({ add(m) { labels.push(m) } }, batch, grid.elevation, grid.elevation(-185, 407) - .057)
  for (const m of labels) {
    m.geometry.dispose()
    m.material.map.dispose()
    m.material.dispose()
  }
  return { batch, labels, boxes: boxes.mock.calls }
}

test('the Bernoulli plaque faces the walk above the soil and reuses the plaza sign texture', () => {
  const { batch, labels } = garden()
  expect(labels).toHaveLength(1)
  const { position, normal } = labels[0].geometry.attributes
  const [x, z] = gymPoint(0, bedDepth)
  const soil = grid.elevation(x, z) + .5065
  const front = new Vector3(Math.sin(gymYaw), 0, Math.cos(gymYaw))
  const corners = []
  for (let i = 0; i < position.count; i++) {
    const p = new Vector3().fromBufferAttribute(position, i).sub(new Vector3(x, soil, z))
    if (Math.hypot(p.x, p.z) >= bedRadius) continue
    const n = new Vector3().fromBufferAttribute(normal, i)
    expect(n.y).toBeGreaterThan(.5)
    expect(n.dot(front)).toBeGreaterThan(.5)
    expect(p.y).toBeGreaterThan(0)
    expect(p.y).toBeLessThan(.4)
    expect(p.dot(front)).toBeGreaterThan(.59)
    corners.push(p)
  }
  expect(corners).toHaveLength(4)
  // Project nearby triangles into the frame of the actual lettering.
  const across = corners[1].clone().sub(corners[0])
  const up = corners[2].clone().sub(corners[0])
  const face = new Box3(new Vector3(0, 0, -.001), new Vector3(across.length(), up.length(), .012))
  const axes = new Matrix4().makeBasis(across.normalize(), up.normalize(), across.clone().cross(up))
    .setPosition(corners[0].clone().add(new Vector3(x, soil, z))).invert()
  const triangle = new Triangle()
  let occlusions = 0
  for (let i = 0; i < batch.count * 3; i += 9) {
    triangle.a.fromArray(batch.p, i).applyMatrix4(axes)
    triangle.b.fromArray(batch.p, i + 3).applyMatrix4(axes)
    triangle.c.fromArray(batch.p, i + 6).applyMatrix4(axes)
    if (face.intersectsTriangle(triangle)) occlusions++
  }
  expect(occlusions).toBe(0)
})

test('each twig starts inside the plinth and clears the plaque', () => {
  const { boxes } = garden()
  const [x, z] = gymPoint(0, bedDepth)
  const y = grid.elevation(x, z)
  const twigs = boxes.filter(([, , , , h, d]) => h === .014 && d === .018)
  expect(twigs.length).toBeGreaterThan(30)
  for (const [u, h, v, w, , , , yaw, roll] of twigs) {
    const dx = w / 2 * Math.cos(roll) * Math.cos(yaw)
    const dz = -w / 2 * Math.cos(roll) * Math.sin(yaw)
    const start = h - y - w / 2 * Math.sin(roll)
    expect(start).toBeGreaterThan(.506)
    expect(start).toBeLessThan(.614)
    expect(Math.hypot(u - x - dx, v - z - dz)).toBeLessThan(.612)
    const outward = (u - x + dx) * Math.sin(gymYaw) + (v - z + dz) * Math.cos(gymYaw)
    expect(outward).toBeLessThan(.70)
  }
})

test('the plaza keeps the beaver silhouette without sending every claw and twig into the distant batch', () => {
  const { batch } = garden()
  const [x, z] = gymPoint(0, bedDepth)
  const scene = new Scene(), post = new CylinderGeometry(1, 1, 1, 24)
  tileMesh(scene, batch.mesh(finishTable()), 86, batch.posts, cylinderLOD(post))
  post.dispose()
  let far = 0, highest = 0
  for (const mesh of scene.children) {
    mesh.userData.range?.(new Vector3(x, 900, z), true, false, 'performance')
    const { index, attributes: { position }, drawRange } = mesh.geometry
    const stop = Math.min(index.count, drawRange.start + drawRange.count)
    far += (stop - drawRange.start) / 3
    for (let i = drawRange.start; i < stop; i++) {
      const j = index.getX(i)
      if (Math.hypot(position.getX(j) - x, position.getZ(j) - z) < .57)
        highest = Math.max(highest, position.getY(j) - grid.elevation(x, z))
    }
    mesh.geometry.dispose()
  }
  expect(highest).toBeGreaterThan(1.96)
  expect(highest).toBeLessThan(2.03)
  // Before the new bed there were 12,960 triangles close and 12,216 far.
  expect(batch.count / 3).toBeLessThan(12500)
  expect(far).toBeLessThan(8000)
})

test('the divided lobby glazing spans the sidelights and keeps five clear thresholds', () => {
  const boxes = []
  gymFacade({ box: (...a) => boxes.push(a), quad() {}, cyl() {}, shape() {} }, 0)
  for (let bay = -2; bay <= 2; bay++) {
    const u = bay * gymPitch
    const [x, z] = gymPoint(u, 1.85)
    expect(gymThreshold({ x, z })).toBe(bay)
    expect(gymBarrier(x, z, 0, 0.24, 1.8)).toBe(false)
    const [X, Z] = gymPoint(u, glassLine)
    const rails = boxes.filter(([a, y, b, w]) =>
      Math.hypot(a - X, b - Z) < 0.1 && w >= 2 * halfBay && y > 0.3 && y < 2,
    )
    expect(rails.filter(([, y]) => y < 1)).toHaveLength(1)
    expect(rails.filter(([, y]) => y > 1.5)).toHaveLength(1)
  }
})

test('only the middle three entrances divide each door leaf into narrow panes', () => {
  const quads = []
  gymFacade({ box() {}, quad: (...a) => quads.push(a), cyl() {}, shape() {} }, 0)
  const s = Math.sin(gymYaw),
    c = Math.cos(gymYaw)
  const [X, Z] = gymPoint(0, 0)
  const local = ([x, y, z]) => [
    (x - X) * c - (z - Z) * s,
    y,
    (x - X) * s + (z - Z) * c,
  ]
  const span = (values) => [Math.min(...values), Math.max(...values)]
  const bars = quads
    .filter((q) => q[4] === '#292228' && q.slice(0, 4).every(([, y]) => y < 2.16))
    .map((q) => {
      const points = q.slice(0, 4).map(local)
      const [u, y, v] = [0, 1, 2].map((i) => span(points.map((p) => p[i])))
      const [a, b, d] = points
      // Counterclockwise in (u, y) faces out of the doorway.
      expect((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])).toBeGreaterThan(0)
      expect(v[1] - v[0]).toBeCloseTo(0)
      // In front of the dark glazing and behind the existing rails.
      expect(v[0]).toBeGreaterThan(glassLine)
      expect(v[1]).toBeLessThan(glassLine + 0.0185)
      return { u, y, v: v[0] }
    })
  expect(bars).toHaveLength(3 * 6)
  const near = (range, expected) => range.forEach((n, i) => expect(n).toBeCloseTo(expected[i]))
  for (let bay = -1; bay <= 1; bay++) {
    const u = bay * gymPitch
    const own = bars.filter((bar) => Math.abs((bar.u[0] + bar.u[1]) / 2 - u) < halfBay)
    const upright = own.filter(({ y }) => y[1] - y[0] > 1).sort((a, b) => a.u[0] - b.u[0])
    const level = own
      .filter(({ y }) => y[1] - y[0] < 0.1)
      .sort((a, b) => Math.round((a.y[0] - b.y[0]) * 100) || a.u[0] - b.u[0])
    expect(upright).toHaveLength(2)
    expect(level).toHaveLength(4)
    for (const [i, k] of [-1, 1].entries()) {
      near(upright[i].u, [u + k * 0.45 - 0.0155, u + k * 0.45 + 0.0155])
      near(upright[i].y, [0.26, 2.12])
    }
    for (const [i, bar] of level.entries()) {
      const h = i < 2 ? 1 : 1.4
      near(bar.u, i % 2 ? [u, u + 0.9] : [u - 0.9, u])
      near(bar.y, [h - 0.0155, h + 0.0155])
      // Crossing bars sit on separate planes.
      for (const post of upright) expect(Math.abs(bar.v - post.v)).toBeGreaterThan(0.001)
    }
  }
})

test('the central welcome mat hugs the sloping apron without blocking the return', () => {
  canvas()
  const ground = grid.elevation
  const quads = []
  const b = { box() {}, cyl() {}, shape() {}, quad: (...args) => quads.push(args) }
  const scene = {
    add(m) {
      m.geometry.dispose()
      m.material.map.dispose()
      m.material.dispose()
    },
  }
  gymPlaza(scene, b, ground, ground(-185, 407) - 0.057)
  const [X, Z] = gymPoint(0, 2.5)
  const mat = quads.find(([a, b, c, d]) =>
    [a, b, c, d].every(([x, , z]) => Math.hypot(x - X, z - Z) < 1.8),
  )
  expect(mat).toBeDefined()
  const [a, , c] = mat
  const middle = a.map((v, i) => (v + c[i]) / 2)
  for (const [x, y, z] of [...mat.slice(0, 4), middle]) {
    expect(y - ground(x, z)).toBeGreaterThan(0)
    expect(y - ground(x, z)).toBeLessThan(0.03)
  }
  expect(Math.hypot(a[0] - c[0], a[2] - c[2])).toBeGreaterThan(2)
  expect(gymBarrier(X, Z, 0, 0.24, 1.8)).toBe(false)
})

test('two glazed gallery banks share the backboard batch above the end doors', () => {
  canvas()
  const room = gym()
  try {
    const batch = room.scene.getObjectByName('box glass')
    const m = new Matrix4()
    const banks = []
    for (let i = 0; i < batch.count; i++) {
      batch.getMatrixAt(i, m)
      const [x, y, z] = m.elements.slice(12, 15)
      if (y > 4 && Math.abs(z - court.center - court.halfDepth) < 0.25) {
        expect(Math.abs(m.elements[0])).toBeGreaterThan(3.9)
        banks.push(Math.sign(x))
      }
    }
    expect(banks.sort()).toEqual([-1, 1])
  } finally {
    room.dispose()
  }
})

test('fescue closes the ring around the beaver, parted only for the inscription', () => {
  const { batch } = garden()
  const [x, z] = gymPoint(0, bedDepth)
  const soil = grid.elevation(x, z) + .5065
  const front = Math.atan2(Math.cos(gymYaw), Math.sin(gymYaw))
  const tall = Array(36).fill(0)
  for (let i = 0; i < batch.count * 3; i += 3) {
    const dx = batch.p[i] - x, dz = batch.p[i + 2] - z, r = Math.hypot(dx, dz)
    if (r < .75 || r > 1.4) continue
    const turn = Math.atan2(dz, dx) - front
    const sector = Math.floor((turn / (2 * Math.PI) + 2) % 1 * 36)
    tall[sector] = Math.max(tall[sector], batch.p[i + 1] - soil)
  }
  // Sector 0 starts at the plaque's bearing. Leave five sectors either side.
  for (const height of tall.slice(5, 31)) expect(height).toBeGreaterThan(.15)
})

test('the sticks at the beaver’s feet lie across one another as a nest', () => {
  const { boxes } = garden()
  const [x, z] = gymPoint(0, bedDepth)
  const sticks = boxes.filter(([, , , , h, d]) => h === .014 && d === .018).map(([u, , v, w, , , , yaw, roll]) => {
    const half = [w / 2 * Math.cos(roll) * Math.cos(yaw), -w / 2 * Math.cos(roll) * Math.sin(yaw)]
    return [[u - x - half[0], v - z - half[1]], [u - x + half[0], v - z + half[1]]]
  })
  const side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))
  let crossings = 0
  for (let i = 0; i < sticks.length; i++) for (let j = i + 1; j < sticks.length; j++) {
    const [a, b] = sticks[i], [c, d] = sticks[j]
    const meet = side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0
    const ahead = (a[0] + b[0]) / 2 * Math.sin(gymYaw) + (a[1] + b[1]) / 2 * Math.cos(gymYaw)
    if (meet && ahead > .1) crossings++
  }
  expect(crossings).toBeGreaterThan(60)
})
