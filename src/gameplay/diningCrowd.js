import { Box3, Frustum, Matrix4, Vector3 } from 'three'
import { figures } from './people'

export const patronCount = (day, seats) => Math.min(seats, day > .63 ? seats : day > .2 ? 5 : 3)

export function diningCrowd(scene, patrons, workstations) {
  const staff = figures(scene, workstations.length + patrons.length)
  const uniform = {
    shirt: 0x352e2d,
    pants: 0x31353b,
    hair: 0x211c19,
    skin: 0xb87757,
    id: 3,
    size: 0.99,
    stationary: true,
    serving: true,
  }
  // A generous box covers the sitter, feet, outstretched hands and head.
  // Its lower half also covers their image in the polished floor at y = 0.
  const boxes = [...workstations, ...patrons].map(
    ([x, z]) =>
      new Box3(new Vector3(x - 0.84, -2.3, z - 0.84), new Vector3(x + 0.84, 2.3, z + 0.84)),
  )
  const visible = new Array(boxes.length)
  let occupied
  const view = new Frustum()
  const clip = new Matrix4()
  return (day, cam) => {
    const count = patronCount(day,patrons.length)
    if (occupied !== count) {
      // Compute each batch's bounds once over its entire seating plan.
      // Changing the sort origin when someone leaves the view can flip
      // overlapping shirt and elbow pixels, even for an opaque material.
      const first = occupied === undefined
      occupied = count
      visible.fill(true)
      place(count)
      // On first entry the reflection probe also needs every seat.
      // Reuse the full upload before starting to trim the moving view.
      if (first) return
    }
    if (cam) {
      cam.updateMatrixWorld()
      view.setFromProjectionMatrix(
        clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
      )
    }
    let changed = false
    for (let i = 0; i < count + workstations.length; i++) {
      const draw = !cam || view.intersectsBox(boxes[i])
      if (visible[i] !== draw) {
        visible[i] = draw
        changed = true
      }
    }
    if (changed) place(count, true)
  }

  function place(count, subset = false) {
    staff.begin()
    for (const [i, [x, z, yaw]] of workstations.entries()) {
      if (!visible[i]) continue
      const server =
        i % 2 ? { ...uniform, id: 5, long: true, size: 0.965, skin: 0xdaa176 } : uniform
      staff.draw(server, x, 0, z, yaw, 0, true)
    }
    for (let j = 0; j < count; j++) {
      if (!visible[workstations.length + j]) continue
      const [x, z, yaw, seatHeight, tableHeight, footrest, tableReach] = patrons[j]
      staff.draw(
        {
          id: j + 9,
          seatHeight,
          tableHeight,
          footrest,
          tableReach,
          size: 0.945 + 0.032 * (j % 4),
          long: j % 3 === 1,
          shirt: [0x305675, 0x974536, 0x7e8b73, 0x453e39, 0xbbaa83, 0x343842][j % 6],
          pants: 0x373744,
          skin: [0xbb795b, 0xdca98d, 0x92562f, 0xeac29d][j % 4],
          hair: [0x241c1b, 0x473325, 0x271f20, 0x91643b][j % 4],
        },
        x,
        0,
        z,
        yaw,
        0,
        true,
      )
    }
    staff.finish(true, { keepBounds: subset })
  }
}
