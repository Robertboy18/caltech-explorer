import { expect, test } from 'vitest'
import { alignPaths } from '../src/world/grounds/alignPaths'
import data from '../public/data/campus.json'
import { grid } from './terrainFixture'

const paths = alignPaths(data.paths)
const height = grid.elevation
// A rider and either wheel track. Measure in both axes so a flat center
// cannot mask a deep hollow at the edge of a path.
function profile(id) {
  const [line] = paths[id]
  let step = 0, tilt = 0, peak
  for (let i=1; i<line.length; i++) {
    const [x,z] = line[i-1], dx = line[i][0]-x, dz = line[i][1]-z
    const d = Math.hypot(dx,dz), n = Math.ceil(d*4)
    let last
    for (let j=0; j<=n; j++) {
      const a = x+j*dx/n, b = z+j*dz/n
      const row = [-.5,0,.5].map(s => height(a+s*dz/d,b-s*dx/d))
      tilt = Math.max(tilt,Math.abs(row[0]-row[2]))
      if (last) for (let k=0; k<3; k++) {
        const delta = Math.abs(row[k]-last[k])
        if (delta > step) { step = delta; peak = [a,b,k] }
      }
      last = row
    }
  }
  return { step, tilt, peak }
}
test.each([415,38,414,445,747,748])('paving %i has no 2 cm step in a quarter metre', id => {
  const info = profile(id)
  if (process.env.PATH_PROFILE) console.log(id, JSON.stringify(info))
  expect(info.step,JSON.stringify(info.peak)).toBeLessThan(.02)
  expect(info.tilt).toBeLessThan(.085)
})
test.each([[-110,192,0,4],[-141,192,0,4],[-254,-180,4,0],[-230,91,4,0]])(
  'paving near (%i,%i) stays close to its eight-metre grade', (x,z,dx,dz) => {
    const residual = (height(x-dx,z-dz)+height(x+dx,z+dz))/2-height(x,z)
    if (process.env.PATH_PROFILE) console.log(x,z,residual)
    expect(Math.abs(residual)).toBeLessThan(.09)
  })
