import { expect, test } from 'vitest'
import { Box3, PerspectiveCamera, Vector3 } from 'three'
import { courtyardView } from '../src/interiors/cafeView'
import { cullCourtyard } from '../src/engine/distance'
import { windowClip } from '../src/engine/windowClip'

const pane = new Box3(new Vector3(0.75, 0.4, -5.2), new Vector3(1.75, 1.2, -5))
const lens = () => new PerspectiveCamera(68, 16 / 9, 0.035, 34000)
const visible = (cam, x, y, z) => {
  const point = new Vector3(x, y, z).project(cam)
  return Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1 && Math.abs(point.z) <= 1
}

test('window visibility uses the correct side of an off-axis pane, with the full projection for drawing', () => {
  const cam = lens(),
    clip = windowClip([pane])
  const original = cam.projectionMatrix.clone()
  expect(clip.measure(cam)).toBe(true)
  expect(visible(cam, -2, -1, -10)).toBe(true)
  expect(
    clip.restrict(cam, () => {
      expect(visible(cam, 1.5, 0.8, -10)).toBe(true)
      expect(visible(cam, 3.5, 2.4, -10)).toBe(true)
      expect(visible(cam, 2, -1, -10)).toBe(false)
      expect(visible(cam, -2, 1, -10)).toBe(false)
      return 'done'
    }),
  ).toBe('done')
  expect(cam.projectionMatrix).toEqual(original)
  expect(cam.aspect).toBe(16 / 9)
  cam.rotation.y = Math.PI
  expect(clip.measure(cam)).toBe(false)
  clip.restrict(cam, () => expect(cam.projectionMatrix).toEqual(original))
})

test('a portrait lens keeps both banks of glazing and limits the view above them', () => {
  const cam = lens()
  cam.aspect = 0.52
  cam.updateProjectionMatrix()
  const clip = windowClip([pane, pane.clone().translate(new Vector3(-2.5, 0, 0))])
  expect(clip.measure(cam)).toBe(true)
  clip.restrict(cam, () => {
    expect(visible(cam, -2, 2, -10)).toBe(true)
    expect(visible(cam, 2, 2, -10)).toBe(true)
    expect(visible(cam, 0, 5, -10)).toBe(false)
  })
  expect(cam.aspect).toBe(0.52)
})

test('a failed nested courtyard search restores far distance, projection and its inverse', () => {
  const cam = lens(),
    clip = windowClip([pane])
  const original = cam.projectionMatrix.clone(),
    inverse = cam.projectionMatrixInverse.clone()
  clip.measure(cam)
  expect(() =>
    clip.restrict(cam, () =>
      cullCourtyard(
        cam,
        (eye, low, view, shadow, max, sky) => {
          expect(view.far).toBe(184)
          expect(view.view.enabled).toBe(true)
          expect(sky).not.toEqual(original)
          throw Error('stop')
        },
        true,
        false,
      ),
    ),
  ).toThrow('stop')
  expect(cam.far).toBe(34000)
  expect(cam.projectionMatrix).toEqual(original)
  expect(cam.projectionMatrixInverse).toEqual(inverse)
})

test('pre-existing offsets and panes straddling the near plane stay conservative', () => {
  const cam = lens(),
    clip = windowClip([pane])
  clip.measure(cam)
  cam.setViewOffset(1600, 900, 42, 40, 800, 450)
  const original = cam.projectionMatrix.clone()
  clip.restrict(cam, () => expect(cam.projectionMatrix).toEqual(original))
  expect(cam.view.enabled).toBe(true)
  expect(cam.projectionMatrix).toEqual(original)
  cam.clearViewOffset()
  cam.position.set(0.75, 0.4, -5.05)
  expect(clip.measure(cam)).toBe(true)
  clip.restrict(cam, () => expect(cam.view.enabled).toBe(false))
})

test('grazing the end of the Red Door store wall preserves the existing full backdrop', () => {
  const cam = new PerspectiveCamera(68, 640 / 390, 0.035, 55)
  cam.position.set(-1.12, 1.66, -3.46)
  cam.rotation.set(-0.21, -(Math.PI / 3 + 0.08), 0, 'YXZ')
  let full
  const through = courtyardView({ userData: {} }, 2, (_position, _low, eye) => {
    full = !eye.view?.enabled
  })
  const background = through(cam, true)
  expect(background).toBeTypeOf('function')
  background({ shadowMap: { needsUpdate: false }, render() {} })
  expect(full).toBe(true)
})

test('a full height shelf hides the campus only while it covers the entire pane', () => {
  const cam = lens()
  const shelf = new Box3(new Vector3(0.2, -0.1, -2.6), new Vector3(1.15, 1.48, -2.47))
  const clip = windowClip([pane], [shelf])
  expect(clip.measure(cam)).toBe(false)
  cam.position.x = -1
  expect(clip.measure(cam)).toBe(true)
  cam.position.x = 0
  expect(clip.measure(cam)).toBe(false)
  // Reset near-plane clearance even without changing the eye.
  cam.near = 2.4
  cam.updateProjectionMatrix()
  expect(clip.measure(cam)).toBe(true)
})

test('see a sliver at either depth of a west window, including across the aisle', () => {
  const cam = lens()
  cam.rotation.y = Math.PI / 2
  const west = new Box3(new Vector3(-6, 0.8, -1), new Vector3(-5, 2.4, 1))
  cam.position.y = 1.3
  const screen = (w, h) => new Box3(new Vector3(-3.1, -1, -w), new Vector3(-3, h, w))
  const seen = (w, h) => windowClip([west], [screen(w, h)]).measure(cam)
  expect(seen(0.61, 2)).toBe(false)
  // The near jamb spans ±.6 at the blocker, the far jamb only ±.5.
  expect(seen(0.55, 2)).toBe(true)
  expect(seen(0.61, 1.95)).toBe(true)
  cam.position.x = -3.2
  expect(seen(1.6, 2.9)).toBe(true)
})

test('a partition behind the window never rejects a pane at any rotation', () => {
  const wall = new Box3(new Vector3(-12, -1, 6), new Vector3(12, 7, 6.22))
  const cam = lens()
  const clip = windowClip([pane.clone().translate(new Vector3(-1.25, 0, 10))], [wall])
  cam.rotation.y = Math.PI
  expect(clip.measure(cam)).toBe(true)
  cam.rotation.y = 0
  expect(clip.measure(cam)).toBe(false)
  cam.rotation.y = Math.PI
  expect(clip.measure(cam)).toBe(true)
})
