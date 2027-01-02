import { test, expect } from 'vitest'
import { Frustum, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { skyline } from '../src/world/city/skyline'
import terrain from '../public/data/terrain.json'

test('distant roof clipping follows each lens and restores the same range without index writes', () => {
  const mesh = skyline(terrain.near,() => 13,{ value:0 })
  const g = mesh.geometry, index = g.index, p = g.attributes.position
  const version = index.version
  const room = new PerspectiveCamera(62,1.7,.15,28000)
  const other = new PerspectiveCamera(57,.53,.14,9000)
  const m = new Matrix4(), view = new Frustum(), v = new Vector3()
  let drawn = 0, samples = 0
  const count = index.count
  const check = (cam,x,y,z,theta) => {
    cam.position.set(x,y,z)
    cam.lookAt(x+600*Math.cos(theta),y-50,z+600*Math.sin(theta))
    cam.updateMatrixWorld()
    mesh.onBeforeRender(null,null,cam,g,mesh.material)
    const { start, count:n } = g.drawRange
    expect(start%3).toBe(0)
    expect(n%3).toBe(0)
    expect(start+n).toBeLessThanOrEqual(count)
    view.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    for(let i=0;i<index.count;i++) {
      if (i>=start && i<start+n) continue
      v.fromBufferAttribute(p,index.getX(i))
      if(view.containsPoint(v)) throw Error('Dropped visible vertex at index '+i)
    }
    drawn+=n
    samples++
    return [start,n]
  }
  for(let i=0;i<12;i++) {
    const angle=i*Math.PI/6
    for(const [x,y,z] of [[0,120,0],[-476,98,-510],[403,15,463]]) {
      const a = check(room,x,y,z,angle)
      check(other,x,-y,z,angle+Math.PI)
      expect(check(room,x,y,z,angle)).toEqual(a)
    }
  }
  expect(index.version).toBe(version)
  expect(drawn/samples).toBeLessThan(count*.68)
  const before = check(room,0,85,0,-2.6)
  const short = new PerspectiveCamera(64,1,.2,184)
  expect(check(short,0,1.7,0,.1)).toEqual([0,0])
  // Reflector replaces the third row with the oblique clip plane.
  // Put that plane two metres above a virtual eye, in camera space.
  const proj = other.projectionMatrix.elements
  const scale = 2/(1/proj[5] - 2/other.far)
  proj[6] = scale
  proj[10] = 1
  proj[14] = -2*scale
  const [,mirrored] = check(other,0,-2,0,.8)
  expect(mirrored).toBeGreaterThan(0)
  expect(mirrored).toBeLessThan(count)
  expect(check(room,0,85,0,-2.6)).toEqual(before)
  expect(index.version).toBe(version)
  expect(g.groups).toHaveLength(0)
  g.dispose()
  mesh.material.dispose()
})
