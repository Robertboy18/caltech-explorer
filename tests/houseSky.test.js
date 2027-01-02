import { expect, test, vi } from 'vitest'
import stars from '../public/data/stars.json'
import { PerspectiveCamera, Vector3, Raycaster } from 'three'
import { housePlan } from '../src/world/baxter/ramoHouse'
import { screenView, eveningSky, southernChart } from '../src/world/baxter/houseSky'
import { ramoRoom } from '../src/world/baxter/ramoRoom'
import { localDateTime, pasadenaTime } from '../src/engine/astro'

test('the Ramo screen faces the southern half of the sky, east at left', () => {
  expect(southernChart([0, 0, 1])).toEqual([0.5, 0])
  expect(southernChart([1, 0, 0])).toEqual([0, 0])
  expect(southernChart([-1, 0, 0])).toEqual([1, 0])
  expect(southernChart([0, Math.SQRT1_2, Math.SQRT1_2])[1]).toBeCloseTo(0.5)
  expect(southernChart([0, 0.6, -0.8])).toBeUndefined()
  expect(southernChart([0, -0.6, 0.8])).toBeUndefined()
})
test('the winter sky features Orion and summer features Scorpius at 9 PM Pacific', () => {
  const winter = eveningSky(stars, '2026-12-18'),
    summer = eveningSky(stars, '2026-07-01')
  expect(localDateTime(winter.time)).toBe('2026-12-18T21:00')
  expect(localDateTime(summer.time)).toBe('2026-07-01T21:00')
  expect(winter.points.has(2061)).toBe(true)
  expect(winter.points.has(6134)).toBe(false)
  expect(summer.points.has(2061)).toBe(false)
  expect(summer.points.has(6134)).toBe(true)
  expect(summer.points.has(424)).toBe(false)
  for (const date of ['2026-11-01', '2026-03-08']) {
    const t = eveningSky(stars, date).time
    expect(localDateTime(t)).toBe(date + 'T21:00')
  }
})

test('projection is opt-in, respects the simulated date and releases its texture', () => {
  const grad = () => ({ addColorStop() {} })
  const ctx = new Proxy(
    {
      createLinearGradient: grad,
      createRadialGradient: grad,
      measureText: (s) => ({ width: 15 * s.length }),
    },
    { get: (t, k) => t[k] || (() => {}) },
  )
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  const room = ramoRoom(stars)
  try {
    const projection = room.projection
    const minute = pasadenaTime('2026-12-18T19:12') / 60000
    expect(projection.update(minute)).toBeUndefined()
    expect(projection.action({ x: 0, z: 3 })).toBeUndefined()
    const show = projection.action({ x: 4.05, z: -3.04 })
    expect(show[0]).toContain('sky')
    show[1]()
    const entrance = { x: 4.05, y: 1.66, z: -3.04 }
    const wide = room.cam.fov
    expect(projection.update(minute, undefined, 0.47, entrance)).toBe('2026-12-18')
    expect(room.cam.fov).toBeCloseTo(screenView(entrance, 0.47).fov)
    projection.update(minute, undefined, 0.47, { ...entrance, z: -2.95 })
    expect(room.cam.fov).toBe(wide)
    const screen = room.scene.getObjectByName('Southern sky')
    const tex = screen.material.map,
      version = tex.version
    expect(screen.visible).toBe(true)
    expect(projection.update(minute + 2)).toBe('2026-12-18')
    expect(tex.version).toBe(version)
    expect(projection.update(minute + 1440)).toBe('2026-12-19')
    expect(tex.version).toBeGreaterThan(version)
    expect(screen.material.map).toBe(tex)
    room.scene.updateMatrixWorld()
    const visible = []
    room.scene.traverseVisible((obj) => {
      if (obj.isMesh) visible.push(obj)
    })
    for (const id of ['D5', 'D6', 'J13', 'P16', 'U108']) {
      const c = room.chairs.find((c) => c.id === id)
      const eye = new Vector3(c.x, c.y + 1.18, c.z)
      for (const x of [-3.789, 3.789])
        for (const y of [0.68, 4]) {
          const target = new Vector3(x, y, -9.168)
          const ray = new Raycaster(eye, target.sub(eye).normalize())
          const hit = ray.intersectObjects(visible, false)[0]
          if (hit?.object !== screen)
            throw Error(id + ' blocked by ' + hit?.object.name + ' at ' + hit?.point.toArray())
        }
    }
    const hide = projection.action({ x: -4.05, z: -3.04 })
    hide[1]()
    expect(projection.update(minute)).toBeUndefined()
    expect(screen.visible).toBe(false)
    const dispose = vi.fn()
    tex.addEventListener('dispose', dispose)
    room.dispose()
    expect(dispose).toHaveBeenCalledOnce()
  } finally {
    vi.unstubAllGlobals()
  }
})

test('seated eyes keep the full screen in view including the outside wings', () => {
  const cam = new PerspectiveCamera()
  const corners = [-3.81, 3.81].flatMap((x) => [0.664, 4.016].map((y) => new Vector3(x, y, -9.168)))
  for (const c of housePlan().chairs)
    for (const aspect of [1.62, 0.47, 2.35]) {
      const seat = { x: c.x, y: c.y + 1.18, z: c.z }
      const { yaw, pitch, fov } = screenView(seat, aspect)
      cam.position.set(seat.x, seat.y, seat.z)
      cam.rotation.set(pitch, -yaw, 0, 'YXZ')
      cam.aspect = aspect
      cam.fov = fov
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
      for (const point of corners) {
        const v = point.clone().project(cam)
        if (Math.abs(v.x) > 0.934 || Math.abs(v.y) > 0.739 || v.z >= 1)
          throw Error('Screen cropped at ' + c.id + ' ' + aspect + ' ' + v.toArray())
      }
    }
})
