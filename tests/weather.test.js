import { test, expect } from 'vitest'
import { Scene, PerspectiveCamera } from 'three'
import { airflow, presets, selectWeather, weatherKind, visibilityInterval } from '../src/engine/conditions'
import { canopyField, weatherSystem, air } from '../src/engine/weather'
import { placement } from '../src/audio/soundscape'
import { buildingIndex } from '../src/gameplay/geo'
import { placeBuilding } from '../src/world/kit/foundations'
import { grid } from './terrainFixture'
import campus from '../public/data/campus.json'

test('selecting the clear stargazing sky always stops rain, resuming clouds leaves rain off', () => {
  const options = { wind: 2.5 }
  expect(weatherKind(options)).toBe('fair')
  selectWeather(options, 'rain')
  expect(options.clear).toBe(false)
  expect(presets[weatherKind(options)].rain).toBe(1)
  selectWeather(options, 'clear')
  expect(options.clear).toBe(true)
  expect(weatherKind(options)).toBe('clear')
  options.clear = false
  expect(weatherKind(options)).toBe('fair')
  selectWeather(options, 'constructor')
  expect(weatherKind(options)).toBe('fair')
  expect(options.wind).toBe(2.5)
  expect(airflow(200, 0).strength).toBe(0)
  expect(airflow(200, 8).x).toBeGreaterThan(0)
  expect(visibilityInterval(presets.rain, 3, true)).toBeGreaterThan(
    visibilityInterval(presets.rain, 3, false),
  )
  expect(visibilityInterval(presets.after, 0, false)).toBe(Infinity)
  expect(visibilityInterval(presets.rain, 2, true, true)).toBeLessThan(200)
  expect(visibilityInterval(presets.fair, 2, false, true)).toBe(Infinity)
})

test('strip updates match fresh height fields in all directions and across fast jumps', () => {
  let probes = 0
  const ground = (x, z) => {
    probes++
    return x * 83 + z
  }
  const index = { shelter: (x, z, y) => y + ((x + z) % 5 === 0 ? 9 : 0) }
  const field = canopyField(ground, index)
  for (const [x, z] of [
    [0, 0],
    [1, 1],
    [4, 0],
    [4, -4],
    [8, 12],
    [-7, -11],
    [20, 1],
    [-28, 2],
    [30, 50],
    [23, 71],
    [540, 195],
  ]) {
    probes = 0
    field.update({ x, z })
    if (x === 1) expect(probes).toBe(0)
    if (x === 4) expect(probes).toBe(48 * 4)
    const fresh = canopyField(ground, index)
    fresh.update({ x, z })
    expect(field.texture.image.data).toEqual(fresh.texture.image.data)
  }
})

test.each([
  ['051', 138, 57],
  ['019', -174, -92],
])('rain stops over the outdoor passage under %s', (code, x, z) => {
  const building = structuredClone(campus.buildings.find((b) => b.code === code))
  placeBuilding(building, grid.elevation)
  const at = buildingIndex([building])
  expect(at(x, z)).toBeUndefined()
  expect(at.shelter(x, z, building.base)).toBeGreaterThan(building.base + 5)
  expect(at.shelter(x + 120, z, building.base)).toBe(building.base)
})

test('the low Noyes entrance canopy also shelters the walk outside the tower footprint', () => {
  const b = structuredClone(campus.buildings.find((b) => b.code === '072'))
  placeBuilding(b, grid.elevation)
  const at = buildingIndex([b])
  expect(at(-121.5, -84.5)).toBeUndefined()
  expect(at.shelter(-121.5, -84.5, b.base)).toBeCloseTo(b.base + 4.65)
})

test('one rain field follows the actual window camera and wind edits do not warp time', () => {
  const scene = new Scene()
  const options = { climate: 'rain', wind: 3 }
  const weather = weatherSystem(scene, () => 0, buildingIndex([]), options)
  weather.step(580000, false)
  const rain = scene.getObjectByName('Passing rain')
  expect(rain.geometry.drawRange.count).toBe(5700)
  const clouds = air.cloudShift.value.clone(),
    drops = air.rainShift.value.clone()
  options.wind = 8
  weather.step(580000, true)
  expect(air.cloudShift.value).toEqual(clouds)
  expect(air.rainShift.value).toEqual(drops)
  expect(rain.geometry.drawRange.count).toBe(2700)
  const eye = new PerspectiveCamera()
  eye.position.set(155, 3, -132)
  scene.onBeforeRender(null, scene, eye)
  expect(air.tile.value.x).toBe(130)
  expect(air.tile.value.y).toBe(-154)
  for (let i = 0; i < 5; i++) {
    selectWeather(options, 'rain')
    weather.step(581000 + i * 50, false)
    expect(rain.visible).toBe(true)
    selectWeather(options, 'after')
    weather.step(581020 + i * 50, false)
    expect(rain.visible).toBe(false)
    expect(air.damp.value).toBeGreaterThan(0)
  }
  expect(scene.children.length).toBe(1)
})

test('clouds and rain hold their place when a visitor leaves a shared room', () => {
  const options = { climate: 'rain', wind: 3 }
  const weather = weatherSystem(new Scene(), () => 0, buildingIndex([]), options)
  weather.step(4000, false)
  // The room counts from when it opened, not from when this tab did.
  weather.step(900000, false, false, { travel: 2000, at: 899000, wind: 3 })
  const clouds = air.cloudShift.value.clone(),
    drops = air.rainShift.value.clone()
  weather.step(5000, false)
  expect(air.cloudShift.value.distanceTo(clouds)).toBeLessThan(0.001)
  expect(air.rainShift.value.distanceTo(drops)).toBeLessThan(0.1)
  // The breeze then carries them on from there.
  weather.step(6000, false)
  expect(air.cloudShift.value.x).toBeCloseTo(clouds.x - 0.00094 * 3)
})

test('audio panning follows the listener and fades with flight altitude', () => {
  const ear = { x: 0, y: 0, z: 0, yaw: 0 }
  const source = { x: 5, y: 0, z: 0 }
  expect(placement(ear, source, 10)).toEqual({ pan: 1, gain: 0.5 })
  ear.yaw = Math.PI
  expect(placement(ear, source, 10).pan).toBe(-1)
  ear.y = 25
  expect(placement(ear, source, 10).gain).toBe(0)
  expect(placement(ear, ear, 10)).toEqual({ pan: 0, gain: 1 })
})
