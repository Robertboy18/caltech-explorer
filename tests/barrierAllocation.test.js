import { expect, test } from 'vitest'
import { hallBarrier } from '../src/world/hall/hallArcades'
import { parkingBarrier, parks } from '../src/world/grounds/parking'
import { streetBarrier } from '../src/world/wilson/wilsonLabs'
import { frontageBarrier } from '../src/world/grounds/roadFronts'

// These run several times a frame, from movement and the chase camera. Count
// the array iterators that loops and destructuring would leave to collect.
function iterators(run) {
  const native = Array.prototype[Symbol.iterator]
  let count = 0
  Array.prototype[Symbol.iterator] = function () {
    count++
    return native.call(this)
  }
  try {
    run()
  } finally {
    Array.prototype[Symbol.iterator] = native
  }
  return count
}

function sweep(barrier, [left, right], [north, south], heights = [0, 1, 1.9, 3]) {
  let blocked = 0
  const made = iterators(() => {
    for (let x = left; x <= right; x += 0.93)
      for (let z = north; z <= south; z += 0.93)
        for (let k = 0; k < heights.length; k++)
          if (barrier(x, z, heights[k], 0.27)) blocked++
  })
  return { made, blocked }
}

const [lot] = parks.filter((p) => p.cars.length)

test.each([
  ['hall arcades', hallBarrier, [-110, -40], [50, 70]],
  ['parked cars', parkingBarrier, [lot.rect[0], lot.rect[2]], [lot.rect[1], lot.rect[3]]],
  ['street walls', streetBarrier, [-225, -185], [20, 60]],
  ['frontage walls', frontageBarrier, [-240, -30], [-310, -290]],
])('checking %s allocates no iterators', (name, barrier, x, z) => {
  const { made, blocked } = sweep(barrier, x, z)
  expect(blocked).toBeGreaterThan(0)
  expect(made).toBe(0)
})
