import { describe, expect, it } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { lindeBenches } from '../src/world/linde/lindeBenches'

const ground = (x, z) => 3 + 0.024 * (x + 35) + 0.011 * (z - 143)

function survey() {
  const contacts = createContacts(),
    benches = [],
    boxes = [],
    cylinders = [],
    shapes = []
  const b = {
    contacts,
    box: (...a) => boxes.push(a),
    cyl: (...a) => cylinders.push(a),
    shape: (...a) => shapes.push(a),
    // The same registration build.js gives a seat.
    bench: (x, z, y, w, d, yaw) => {
      benches.push({ x, z, y, w, d, yaw })
      contacts.box(x, z, w, d, yaw, y - 0.65, y + 0.05)
    },
  }
  lindeBenches(b, ground)
  const blocked = (x, z, radius = 0.05) =>
    contacts.hits(x, z, radius, ground(x, z) + 0.1, ground(x, z) + 1.7)
  return { benches, boxes, cylinders, shapes, contacts, blocked }
}

describe('lindeBenches', () => {
  it('registers two south-facing seats above their own grade', () => {
    const { benches } = survey()
    expect(benches).toHaveLength(2)
    for (const [i, x] of [-35.875, -29.175].entries()) {
      expect(benches[i]).toMatchObject({ x, z: 142.75, w: 3.45, d: 0.49, yaw: 0 })
      expect(benches[i].y).toBeCloseTo(ground(x, 142.75) + 0.455)
    }
  })

  it('drops every steel foot to the grade beneath it', () => {
    const { boxes } = survey()
    const feet = boxes.filter((a) => a[6] === '#34322f')
    expect(feet).toHaveLength(6)
    for (const [x, y, z, , h] of feet) expect(y - h / 2).toBeCloseTo(ground(x, z))
  })

  it('keeps the seat boards from overlapping at the elbows', () => {
    const { boxes } = survey()
    const boards = boxes.filter((a) => a[6] === '#4a3527')
    expect(boards).toHaveLength(4)
    for (const [i, a] of boards.entries())
      for (const c of boards.slice(i + 1)) {
        const x = Math.min(a[0] + a[3] / 2, c[0] + c[3] / 2) - Math.max(a[0] - a[3] / 2, c[0] - c[3] / 2)
        const z = Math.min(a[2] + a[5] / 2, c[2] + c[5] / 2) - Math.max(a[2] - a[5] / 2, c[2] - c[5] / 2)
        expect(x > 1e-6 && z > 1e-6).toBe(false)
      }
  })

  it('blocks both elbows and their south returns', () => {
    const { blocked } = survey()
    for (const x of [-37.355, -27.695]) {
      expect(blocked(x, 142.75)).toBe(true)
      expect(blocked(x, 143.95)).toBe(true)
      expect(blocked(x, 144.2)).toBe(false)
    }
  })

  it('bounds the vessel without bounding the shrub above it', () => {
    const { contacts } = survey()
    const x = -32.52,
      z = 143.3,
      y = ground(x, z)
    expect(contacts.hits(x + 0.6, z, 0.01, y, y + 0.5)).toBe(true)
    expect(contacts.hits(x + 0.66, z, 0.01, y, y + 0.5)).toBe(false)
    expect(contacts.hits(x, z, 0.1, y + 0.67, y + 1.36)).toBe(false)
    expect(contacts.hits(x, z, 0.1, y - 0.5, y - 0.15)).toBe(false)
  })

  it('leaves a walkable gap on each side of the planter', () => {
    const { blocked } = survey()
    for (const x of [-33.56, -31.47])
      for (let z = 142.7; z <= 146.4; z += 0.05) expect(blocked(x, z, 0.34)).toBe(false)
  })

  it('tops the shrub about 1.36 above grade with one shared geometry', () => {
    const { shapes } = survey()
    expect(new Set(shapes.map(([g]) => g)).size).toBe(1)
    // Highest vertex of a unit icosahedron, unchanged by rotation about Y.
    const reach = shapes[0][0].attributes.position.array.reduce(
      (top, v, i) => (i % 3 === 1 ? Math.max(top, v) : top),
      0,
    )
    const top = Math.max(...shapes.map(([, , y, , , h]) => y + h * reach))
    expect(top - ground(-32.52, 143.3)).toBeCloseTo(1.36, 2)
  })
})
