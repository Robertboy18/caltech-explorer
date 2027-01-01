import { expect, test, vi } from 'vitest'
import { Batch } from '../src/engine/build'

const corners = [[1.5, 2, -3], [4.25, 2, -3], [4.25, 3.75, -3], [1.5, 3.75, -3]]
// A skewed face: no corner flags for a window that is not an upright rectangle.
const skewed = [[0, 1, 0], [2, 1.5, 1], [2.5, 3, 1.25], [0.25, 2.5, 0]]
const faces = [
  [corners, '#c7b69f', 1],
  [corners, '#c7b69f', 0.52],
  [skewed, '#847360', 0.83],
  [corners, '#415c6b', 0.83],
  [skewed, '#415c6b', 0.83],
  [corners, 0x70533e, 0.7],
]

// The six corners of two triangles, emitted the long way through vertex().
// Only the near edge of a face is shaded.
function reference(batch, [a, b, c, d], color, m) {
  for (const p of [a, b, c, a, c, d]) batch.vertex(...p, color, p === a || p === b ? m : 1)
}

test('a quad writes the same corners, shading and glass as six vertex calls', () => {
  const quads = new Batch(),
    vertices = new Batch()
  // Enough faces to grow the builder several times.
  for (let n = 0; n < 200; n++)
    for (const [points, color, m] of faces) {
      const start = vertices.count
      quads.quad(...points, color, m, 0)
      reference(vertices, points, color, m)
      // Upright windows also carry their rectangle corners.
      if (color === '#415c6b' && points === corners) {
        const pane = vertices.panes[start]
        expect(pane).toBeGreaterThan(0)
        vertices.panes.set([32, 96, 224, 32, 224, 160].map((flag) => pane + flag), start)
      }
    }
  expect(quads.count).toBe(vertices.count)
  expect(quads.count).toBe(200 * faces.length * 6)
  const n = quads.count
  expect(quads.p.slice(0, 3 * n)).toEqual(vertices.p.slice(0, 3 * n))
  expect(quads.c.slice(0, 3 * n)).toEqual(vertices.c.slice(0, 3 * n))
  expect(quads.panes.slice(0, n)).toEqual(vertices.panes.slice(0, n))
  expect(quads.lamps).toEqual([])
})

test('a lit window quad records its lamp at its own first corner', () => {
  const b = new Batch()
  b.quad(...corners, '#c7b69f')
  b.quad(...corners, '#415c6b', 1, 0.7)
  expect(b.lamps).toEqual([[6, 6, 0.7]])
})

test('a quad reserves its six corners at once instead of one vertex at a time', () => {
  const b = new Batch()
  const vertex = vi.spyOn(b, 'vertex'),
    reserve = vi.spyOn(b, 'reserve')
  b.quad(...corners, '#c7b69f', 0.83)
  expect(vertex).not.toHaveBeenCalled()
  expect(reserve.mock.calls).toEqual([[6]])
})
