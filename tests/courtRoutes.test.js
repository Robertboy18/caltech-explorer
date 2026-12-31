import { expect, test } from 'vitest'
import { arrivalBlock, routes } from '../rooms/playfield'

// Route order is part of the room protocol. Dropping either straight
// walk shifts every following student on clients using the old map.
test.each([[69,-34.77,371.26],[70,-34.65,275.77]])('student %i still walks the tennis lane', (id,x,z) => {
  for (const path of routes[id].paths) expect(path).toMatchObject({x,z})
  const path = routes[id].paths[0]
  for (let t=0;t<=path.length;t+=.0625) {
    for (const offset of [-.22,0,.45]) {
      const a = x + t*path.dx + offset, b = z + t*path.dz
      if (arrivalBlock(a,b)) throw new Error(`Blocked tennis walk at ${a},${b}`)
    }
  }
})

test('the student beyond the courts keeps the same noon meeting point', () => {
  expect(routes[73].paths[1]).toMatchObject({x:-257.2,z:188.36})
})
