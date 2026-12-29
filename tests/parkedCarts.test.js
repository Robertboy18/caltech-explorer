import { expect, test } from 'vitest'
import { parkedMarkers } from '../src/ui/parkedCarts'
import { hoopsReserved } from '../src/gameplay/activities/race'

test('the map groups nearby parked carts and omits occupied, active and distant carts', () => {
  const cart = (x, z, occupied = false) => ({ position: { x, z }, occupied })
  const models = [cart(1, 1), cart(2, 1), cart(30, 1, true), cart(10, 30), cart(60, 80), cart(-30, 1)]
  const fleet = { models, active: models[3] }
  expect(parkedMarkers(fleet, 0, 0, 50, 200)).toEqual([[1, 1], [-30, 1]])
  expect(parkedMarkers(fleet, 60, 80, 10, 200)).toEqual([[60, 80]])
  fleet.active = null
  expect(parkedMarkers(fleet, 10, 30, 10, 200)).toEqual([[10, 30]])
})

test('a live shoot-out reserves the station until it is your turn', () => {
  const v = { mode: 'hoops', phase: 'running', in: true }
  expect(hoopsReserved(null)).toBe(false)
  expect(hoopsReserved(v)).toBe(false)
  for (const extra of [{in:false}, {time:0}, {out:'left'}, {phase:'countdown'}])
    expect(hoopsReserved({...v, ...extra})).toBe(true)
  for (const extra of [{phase:'done'}, {phase:'open'}, {mode:'cart'}])
    expect(hoopsReserved({...v, in:false, ...extra})).toBe(false)
})
