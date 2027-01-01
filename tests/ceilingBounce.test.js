import { afterEach, expect, test, vi } from 'vitest'
import { Color, Matrix4, Vector3, Quaternion } from 'three'
import { stubRoomCanvas } from './roomCanvas'
import { campusRoom } from '../src/interiors/campusRooms'

afterEach(() => vi.unstubAllGlobals())

// The hemisphere ground colour is all that lights a ceiling from below.
function withRoom(code, level, read) {
  stubRoomCanvas()
  const room = campusRoom(code, level)
  try {
    return read(room)
  } finally {
    room.dispose()
  }
}
const bounce = (code, level) =>
  withRoom(code, level, (room) => {
    const { r, b } = room.scene.children.find((o) => o.isHemisphereLight).groundColor
    return r / b
  })

test('plaster ceilings get a near neutral bounce, so white does not render tan', () => {
  for (const code of ['021', '033E', '037', '046', '053', '054', '072', '074', '076', '077', '096', '099'])
    expect(bounce(code, 0), code).toBeLessThan(1.2)
  // Upper floors and basements of a timber building are ordinary plaster.
  for (const [code, level] of [['014', 1], ['040', 1], ['040', 2], ['054', 1], ['099', 1]])
    expect(bounce(code, level), code + ' level ' + level).toBeLessThan(1.2)
})

test('timber and gilded ceilings keep their warm bounce', () => {
  for (const code of ['001', '014', '016', '019', '023', '024', '026', '027', '040', '057', '061', '080', '091'])
    expect(bounce(code, 0), code).toBeGreaterThan(1.8)
})

test('ceiling beams are pale where the lecture halls are painted white', () => {
  for (const code of ['046', '076', '077']) {
    const beams = withRoom(code, 0, (room) => {
      const matrix = new Matrix4(), at = new Vector3(), size = new Vector3()
      const turn = new Quaternion(), colour = new Color(), found = []
      room.scene.traverse((mesh) => {
        if (!mesh.isInstancedMesh) return
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, matrix)
          matrix.decompose(at, turn, size)
          // A narrow strip running most of the room's depth, overhead.
          if (at.y < 4 || size.x > 0.1 || size.y > 0.2 || size.z < 8) continue
          mesh.getColorAt(i, colour)
          found.push(0.2126 * colour.r + 0.7152 * colour.g + 0.0722 * colour.b)
        }
      })
      return found
    })
    expect(beams.length, code).toBeGreaterThan(3)
    for (const light of beams) expect(light, code).toBeGreaterThan(0.5)
  }
})

test('the Bechtel concrete slab is not authored blue to cancel a tan bounce', () => {
  for (const level of [1, 2, 3]) {
    const tint = withRoom('014', level, (room) => {
      const matrix = new Matrix4(), at = new Vector3(), size = new Vector3()
      const turn = new Quaternion(), colour = new Color()
      let widest = 0, slab
      room.scene.traverse((mesh) => {
        if (!mesh.isInstancedMesh) return
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, matrix)
          matrix.decompose(at, turn, size)
          // The thin sheet just under the shell is the slab's visible face.
          if (at.y < 2.5 || size.y > 0.05 || size.x * size.z <= widest) continue
          widest = size.x * size.z
          mesh.getColorAt(i, colour)
          slab = colour.clone()
        }
      })
      return slab
    })
    expect(tint.b, 'level ' + level).toBeLessThanOrEqual(tint.r)
  }
})
