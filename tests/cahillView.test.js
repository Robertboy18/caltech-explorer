import { expect, test, vi } from 'vitest'
import * as T from 'three'
import { Batch } from '../src/engine/build'
import { cahill } from '../src/world/cahill/cahill'
import { cahillWindows } from '../src/world/cahill/cahillLobby'
import { cahillEntry as entry, cahillEyeHeight, glassAt } from '../src/world/cahill/cahillPlan'
import { createContacts } from '../src/gameplay/contacts'
import { finishTable } from '../src/materials/finishTable'
import { placeBuilding } from '../src/world/kit/foundations'
import data from '../public/data/campus.json'
import { grid } from './terrainFixture'

// The window view is the campus itself, drawn from the mirrored spot inside
// the building. Nothing modelled there may stand between it and the glass.
const building = { ...data.buildings.find((o) => o.code === '017') }
placeBuilding(building, grid.elevation)
const batch = new Batch({ contacts: createContacts(), solids: createContacts() })
cahill(batch, building)
const shell = batch.mesh(finishTable())
shell.material = new T.MeshBasicMaterial()

function outdoorEye(x, z) {
  const { through } = cahillWindows(new T.Scene(), vi.fn(), () => {})
  const cam = new T.PerspectiveCamera(68, 1.8, 0.033, 73)
  cam.position.set(x, cahillEyeHeight(x, z), z)
  cam.rotation.y = Math.PI
  let eye
  through(cam, true)({ shadowMap: {}, render: (_, lens) => (eye = lens.position.clone()) })
  return eye
}
// What stands between the eye and a pane, `u` metres west of the doors.
function blockers(eye, u) {
  return [0.9, 1.9, 2.9].flatMap((height) => {
    const x = entry.door - u
    const pane = new T.Vector3(x, entry.floor + 0.041 + height, glassAt(x))
    const way = pane.clone().sub(eye)
    const far = way.length() - 0.3
    return new T.Raycaster(eye, way.normalize(), 0.061, far)
      .intersectObject(shell)
      .map(({ point }) => [u, ...point.toArray().map((v) => +v.toFixed(2))])
  })
}

test.each([
  ['in the recess by the back door', 6.5, -6.5],
  ['along the left wall', 6.8, -3],
  ['in the back corner', 5.6, -7.5],
  ['inside the doors', 0, -1.47],
  ['up at the back of the stair', 0, -8.5],
  ['at the far end of the lobby', -15, -3.1],
])('the glass shows the street from %s', (_, x, z) => {
  const eye = outdoorEye(x, z)
  expect([-16, -12, -6, -2, 0, 2, 4.8].flatMap((u) => blockers(eye, u))).toEqual([])
})

test('away from the west wall the view stays true to where they stand', () => {
  const eye = outdoorEye(2, -2.5)
  expect(eye.x).toBeCloseTo(entry.door - 2)
  expect(eye.z).toBeCloseTo(entry.glass + 2.5)
})
