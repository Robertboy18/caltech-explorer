import { expect, test } from 'vitest'
import { arrivalBlock, flightBlock } from '../rooms/playfield'
import { center, hale, level } from '../src/world/hall/galleryPlan'

// These hold for the room's map both before and after it is baked with the
// iron across the bust's arch.
test.each([false,true])('the room keeps both gallery lanes and the crosswalk clear for bike=%s', bike => {
  for (const x of [center-.92,center+.92]) {
    for (let i=0;i<=48;i++) {
      const z=54.6+i*.05
      expect(arrivalBlock(x,z,bike),[x,z].join(',')).toBe(false)
    }
  }
  for (const x of [center-7.72,center,center+7.72]) {
    // Only the stair bays stay open at the front.
    if (x !== center) expect(arrivalBlock(x,53.98,bike)).toBe(false)
    expect(arrivalBlock(x,57.55,bike)).toBe(false)
  }
  expect(arrivalBlock(hale.x,hale.z,bike)).toBe(true)
  // The east shoulder crosses an 8 m tile edge into x >= -32.
  for (const side of [-1, 1])
    expect(arrivalBlock(hale.x+side*.53,hale.z,bike)).toBe(true)
})

test('a low pilot meets the bronze but can still pass between it and the arcade', () => {
  const eye = level+hale.stone+hale.bronze+1.06
  expect(flightBlock({ x:hale.x,z:hale.z,y:eye })).toBe(false)
  expect(flightBlock({ x:hale.x,z:hale.z,y:3.24 })).toBe(true)
})
