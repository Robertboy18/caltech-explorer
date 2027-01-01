import { afterEach, expect, test, vi } from 'vitest'
import * as T from 'three'
import { grid } from './terrainFixture'
import { bikeRadius } from '../src/gameplay/motion'
import { createContacts } from '../src/gameplay/contacts'
import { streetLights, streetObjects, wilsonBlade } from '../src/world/grounds/streets'

const MAST = [-256, 188.7]
const POLE = 0.085
const SHEET = 1024
// Capital height of a bold grotesque as a fraction of its font size.
const CAP = 0.716
// Sloped, so a height sampled anywhere but the mast shows up.
const ground = (x, z) => 2 + 0.03 * x - 0.02 * z
const base = ground(...MAST)

afterEach(() => vi.unstubAllGlobals())

const multiply = (m, n) => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
]

// Records drawing in sheet pixels, following the canvas transform and state.
function recordingContext(log) {
  const stack = []
  let m = [1, 0, 0, 1, 0, 0]
  const place = (x, y) => multiply(m, [1, 0, 0, 1, x, y]).slice(4)
  const rect = (op) => (x, y, w, h) => {
    const [cx, cy] = place(x + w / 2, y + h / 2)
    log.push({ op, x: cx, y: cy, style: c.fillStyle })
  }
  const c = {
    save() {
      const { font, fillStyle, textAlign, textBaseline } = c
      stack.push([m, { font, fillStyle, textAlign, textBaseline }])
    },
    restore() {
      const [previous, state] = stack.pop()
      m = previous
      Object.assign(c, state)
    },
    translate(x, y) {
      m = multiply(m, [1, 0, 0, 1, x, y])
    },
    scale(x, y) {
      m = multiply(m, [x, 0, 0, y, 0, 0])
    },
    rotate(a) {
      m = multiply(m, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0])
    },
    fillRect: rect('fillRect'),
    strokeRect: rect('strokeRect'),
    fillText(text, x, y, maxWidth) {
      const [cx, cy] = place(x, y)
      log.push({
        op: 'fillText',
        text,
        x: cx,
        y: cy,
        style: c.fillStyle,
        half: (maxWidth * m[0]) / 2,
        sx: m[0],
        sy: m[3],
        size: Number(c.font.match(/([\d.]+)px/)[1]) * m[3],
        align: c.textAlign,
        baseline: c.textBaseline,
      })
    },
    beginPath() {},
    closePath() {},
    lineTo() {},
    arc() {},
    fill() {},
    stroke() {},
  }
  return c
}

function drawLights() {
  const log = []
  const context = recordingContext(log)
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
  vi.stubGlobal('Path2D', class {})
  const scene = new T.Scene()
  streetLights(scene, ground)
  const { position, uv } = scene.children[0].geometry.attributes
  const quads = []
  for (let k = 0; k < position.count; k += 6) {
    const p = Array.from({ length: 6 }, (_, j) =>
      new T.Vector3().fromBufferAttribute(position, k + j),
    )
    const t = Array.from({ length: 6 }, (_, j) => new T.Vector2().fromBufferAttribute(uv, k + j))
    const box = new T.Box3().setFromPoints(p)
    const us = t.map((q) => q.x * SHEET),
      vs = t.map((q) => (1 - q.y) * SHEET)
    quads.push({
      p,
      t,
      center: box.getCenter(new T.Vector3()),
      size: box.getSize(new T.Vector3()),
      normal: new T.Triangle(p[0], p[1], p[2]).getNormal(new T.Vector3()),
      left: Math.min(...us),
      right: Math.max(...us),
      top: Math.min(...vs),
      bottom: Math.max(...vs),
    })
  }
  const inside = (q) =>
    log.filter((d) => d.y > q.top && d.y < q.bottom && d.x > q.left && d.x < q.right)
  return { scene, log, quads, inside }
}

const near = (q, y, z) =>
  Math.abs(q.center.x - MAST[0]) < 0.15 &&
  Math.abs(q.center.y - base - y) < 0.05 &&
  Math.abs(q.center.z - z) < 0.05

const bladeZ = MAST[1] - POLE - wilsonBlade.width / 2
const bladeFaces = (quads) => quads.filter((q) => near(q, 3, bladeZ))

function drawObjects() {
  const boxes = [],
    cylinders = []
  streetObjects(
    {
      box: (x, y, z, w, h, d, color, a = 0) => boxes.push({ x, y, z, w, h, d, color, a }),
      cyl: (x, y, z, r, h) => cylinders.push({ x, y, z, r, h }),
    },
    ground,
  )
  return { boxes, cylinders }
}

test('the blade panel runs north from the edge of the northwest signal mast', () => {
  const { boxes, cylinders } = drawObjects()
  const mast = cylinders.find((c) => c.h > 6 && Math.hypot(c.x - MAST[0], c.z - MAST[1]) < 1e-6)
  expect(mast.r).toBe(POLE)

  const panels = boxes.filter((b) => b.w === wilsonBlade.width && b.h === wilsonBlade.tall)
  expect(panels).toHaveLength(1)
  const [panel] = panels
  expect(panel.x).toBeCloseTo(mast.x, 6)
  expect(panel.y).toBeCloseTo(base + 3, 6)
  // The long side lies along z, with its south end on the pole's north edge.
  expect(Math.abs(Math.sin(panel.a))).toBeCloseTo(1, 6)
  expect(panel.z + panel.w / 2).toBeCloseTo(mast.z - mast.r, 6)
  expect(panel.w / panel.h).toBeCloseTo(3.59, 2)
  expect(panel.w).toBeCloseTo(1.05, 1)
  expect(panel.h).toBeCloseTo(0.29, 6)
})

test('two straps join the pole to the panel', () => {
  const { boxes } = drawObjects()
  const straps = boxes.filter(
    (b) =>
      b.w < 0.2 &&
      b.x === wilsonBlade.x &&
      Math.abs(b.z - (MAST[1] - POLE)) < 0.05 &&
      Math.abs(b.y - base - 3) < 0.145,
  )
  expect(straps).toHaveLength(2)
  for (const s of straps) {
    expect(s.z + s.w / 2).toBeGreaterThan(MAST[1] - POLE)
    expect(s.z - s.w / 2).toBeLessThan(MAST[1] - POLE)
  }
})

test('both faces of the blade read left to right', () => {
  const { quads } = drawLights()
  const faces = bladeFaces(quads)
  expect(faces).toHaveLength(2)
  const west = faces.find((q) => q.normal.x < -0.99)
  const east = faces.find((q) => q.normal.x > 0.99)
  // Facing east, south (+z) is on the right. Facing west, north is.
  for (const [face, right] of [
    [west, 1],
    [east, -1],
  ]) {
    expect(face.size.z).toBeCloseTo(wilsonBlade.width, 3)
    expect(face.size.y).toBeCloseTo(wilsonBlade.tall, 3)
    const [start, end, above] = face.p
    const [startUv, endUv, aboveUv] = face.t
    expect(Math.sign(end.z - start.z)).toBe(right)
    expect(endUv.x).toBeGreaterThan(startUv.x)
    expect(above.y).toBeGreaterThan(end.y)
    expect(aboveUv.y).toBeGreaterThan(endUv.y)
    // Each face sits proud of its own side of the 18 mm panel.
    expect(Math.sign(face.center.x - MAST[0])).toBe(-right)
    expect(Math.abs(face.center.x - MAST[0])).toBeGreaterThan(0.009)
  }
})

test('Wilson fills the left 78% beside AVE over 500S, with no border', () => {
  const { quads, inside } = drawLights()
  const [face] = bladeFaces(quads)
  const drawn = inside(face)
  const texts = drawn.filter((d) => d.op === 'fillText')
  expect(texts.map((d) => d.text).sort()).toEqual(['500S', 'AVE', 'Wilson'])
  expect(drawn.some((d) => d.op === 'strokeRect')).toBe(false)
  expect(drawn.filter((d) => d.op === 'fillRect')).toHaveLength(1)

  const [wilson, ave, block] = ['Wilson', 'AVE', '500S'].map((s) => texts.find((d) => d.text === s))
  for (const d of texts) {
    expect(d.style).toBe('white')
    expect(d.align).toBe('center')
    expect(d.baseline).toBe('alphabetic')
  }
  const split = face.left + 0.78 * (face.right - face.left)
  expect(wilson.x - wilson.half).toBeGreaterThan(face.left)
  expect(wilson.x + wilson.half).toBeLessThan(split)
  expect(wilson.x).toBeCloseTo((face.left + split) / 2, 0)
  for (const d of [ave, block]) {
    expect(d.x - d.half).toBeGreaterThan(split)
    expect(d.x + d.half).toBeLessThan(face.right)
  }

  const capTop = (d) => d.y - CAP * d.size
  expect(Math.abs(capTop(ave) - capTop(wilson))).toBeLessThan(1)
  expect(block.y).toBeCloseTo(wilson.y, 6)
  expect(capTop(block)).toBeGreaterThan(ave.y)
  expect(capTop(wilson)).toBeGreaterThan(face.top)
  expect(wilson.y).toBeLessThan(face.bottom)

  // Letters keep their shape once the row is mapped onto the panel.
  const pixelRatio = (face.right - face.left) / (face.bottom - face.top)
  expect(wilson.sx / wilson.sy).toBeCloseTo((pixelRatio * wilsonBlade.tall) / wilsonBlade.width, 2)
})

test('the shared sheet has room and the mast sign is unchanged', () => {
  const { scene, log, quads, inside } = drawLights()
  // One lettering mesh and one instanced mesh of lenses, as before.
  expect(scene.children).toHaveLength(2)
  for (const q of quads) {
    expect(q.top).toBeGreaterThanOrEqual(0)
    expect(q.bottom).toBeLessThanOrEqual(SHEET)
  }
  for (const d of log) expect(d.y).toBeLessThan(SHEET)

  const arm = quads.filter((q) => near(q, 5.68, MAST[1] + 3))
  expect(arm).toHaveLength(2)
  for (const q of arm) {
    expect(q.size.z).toBeCloseTo(3.7, 3)
    expect(q.size.y).toBeCloseTo(0.57, 3)
    const drawn = inside(q)
    expect(drawn.filter((d) => d.op === 'fillText').map((d) => d.text)).toEqual(['Wilson Ave'])
    expect(drawn.filter((d) => d.op === 'strokeRect')).toHaveLength(1)
  }
})

test('the pedestrian signal hangs below the blade and both clear the footway', () => {
  const contacts = createContacts()
  streetObjects({ box() {}, cyl() {}, contacts }, ground)
  const [x, z] = MAST
  expect(contacts.hits(x, z - 0.72, 0.03, base + 2.3, base + 2.49)).toBe(true)
  expect(contacts.hits(x, z - 0.72, 0.03, base + 2.96, base + 3.08)).toBe(true)
  expect(contacts.hits(x, z - 0.72, 0.28, base, base + 2.01)).toBe(false)
})

test('the unlit lens sits just inside a visor and two returns', () => {
  const { boxes } = drawObjects()
  const lens = boxes.find(
    (p) => p.color === '#222426' && p.z < MAST[1] && Math.abs(p.x - MAST[0]) < 0.2,
  )
  expect(lens).toBeDefined()
  const trim = boxes.filter(
    (b) =>
      b.x < lens.x &&
      lens.x - b.x < 0.09 &&
      Math.abs(b.z - lens.z) < 0.37 &&
      Math.abs(b.y - lens.y) < 0.3,
  )
  expect(trim.filter((b) => b.h > 0.44)).toHaveLength(2)
  expect(trim.some((b) => b.y > lens.y && b.w >= lens.w)).toBe(true)
  for (const part of trim) expect(part.x + part.d / 2).toBeGreaterThanOrEqual(lens.x - 0.01)
})

test('the real approach rises to the north and leaves full rider clearance below the signal', () => {
  const contacts = createContacts()
  streetObjects({ box() {}, cyl() {}, contacts }, grid.elevation)
  for (let i = 0; i < 10; i++) {
    const z = 187.25 + i * 0.05
    for (const x of [-256.44, -256.25, -256, -255.91]) {
      const h = grid.elevation(x, z)
      expect(contacts.hits(x, z, bikeRadius, h, h + 2.1), [x, z].join(',')).toBe(false)
    }
  }
})

test('street lettering keeps filtered edge coverage over the backing',()=>{
  const {scene}=drawLights()
  const sheet=scene.children[0].material
  expect(sheet.alphaTest).toBeLessThan(.02)
  expect(sheet.transparent).toBe(true)
  expect(sheet.depthWrite).toBe(false)
})

test('signal bulbs are uploaded, and ask for a repaint, only when a phase changes', () => {
  vi.stubGlobal('document', {
    createElement: () => ({ getContext: () => recordingContext([]) }),
  })
  vi.stubGlobal('Path2D', class {})
  const scene = new T.Scene()
  const update = streetLights(scene, ground)
  const bulbs = scene.children.find((m) => m.isInstancedMesh)
  const changes = []
  let uploads = 0
  for (let s = 0; s < 96; s++) {
    const before = bulbs.instanceColor?.version ?? 0
    if (update(s * 1000)) changes.push(s)
    if (bulbs.instanceColor.version > before) uploads++
  }
  expect(changes).toEqual([0, 19, 22, 24, 43, 46, 48, 67, 70, 72, 91, 94])
  expect(uploads).toBe(changes.length)
})

test('a phase change asks for a repaint only when a signal is in view', () => {
  vi.stubGlobal('document', {
    createElement: () => ({ getContext: () => recordingContext([]) }),
  })
  vi.stubGlobal('Path2D', class {})
  const scene = new T.Scene()
  const update = streetLights(scene, ground)
  const bulbs = scene.children.find((m) => m.isInstancedMesh)
  const first = new T.Matrix4()
  bulbs.getMatrixAt(0, first)
  const lamp = new T.Vector3().setFromMatrixPosition(first)
  const view = new T.PerspectiveCamera(62, 1.6, 0.2, 34000)
  const from = (z, toward) => {
    view.position.set(lamp.x, lamp.y, z)
    view.lookAt(lamp.x, lamp.y, toward)
    return view
  }
  // South of every signal, facing further south. The colours still change.
  expect(update(0, from(230, 1000))).toBe(false)
  expect(bulbs.instanceColor.version).toBe(1)
  // Turned round.
  expect(update(19000, from(230, lamp.z))).toBe(true)
  // So far off that a lamp is about a pixel across.
  expect(update(22000, from(1200, lamp.z))).toBe(false)
  expect(bulbs.instanceColor.version).toBe(3)
  // In view, but nothing has changed.
  expect(update(23000, from(230, lamp.z))).toBe(false)
})
