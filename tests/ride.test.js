import { test, expect } from 'vitest'
import * as T from 'three'
import { avatars } from '../src/gameplay/avatar'
import { beaverLeg } from '../src/gameplay/beaverLeg'
import { followOrbit, knee, seatYaw } from '../src/gameplay/bike'
import { gardenScreen } from '../src/world/grounds/gardenWalls'
import { receiveBikeShadow, renderBikeShadow } from '../src/engine/bikeShadow'
import { heartCourt, courtPost } from '../src/world/grounds/heartCourt'

test('the bike casts along the sun direction and leaves no shadow after dismounting', () => {
  const bike = new T.Scene(), sun = new T.DirectionalLight()
  bike.position.set(-32.5, 1.6, 98)
  bike.rotation.set(.18, .45, -.15)
  sun.target.position.set(-22, 0, 90)
  sun.position.set(-122, 100, 290)
  const shader = { uniforms: {}, fragmentShader: '#include <lights_fragment_end>' }
  receiveBikeShadow(shader, 'terrainPoint')
  const u = shader.uniforms
  const previous = new T.WebGLRenderTarget(4, 4)
  let current = previous, renders = 0
  const renderer = {
    shadowMap: { enabled: true },
    getRenderTarget: () => current,
    setRenderTarget: target => { current = target },
    render(scene) {
      expect(scene).toBe(bike)
      expect(bike.visible).toBe(true)
      expect(current.depthTexture.isDepthTexture).toBe(true)
      renders++
    },
  }
  // A retracted camera hides the rider only from the player's lens.
  bike.visible = false
  renderBikeShadow(renderer, sun, bike)
  expect(bike.visible).toBe(false)
  expect(current).toBe(previous)
  expect(bike.overrideMaterial).toBeNull()
  expect(u.bikeSun.value).toBe(true)
  const rider = new T.Vector3(0, 1, 0).applyMatrix4(bike.matrixWorld)
  const ground = rider.clone().addScaledVector(sun.target.position.clone().sub(sun.position), .01)
  rider.applyMatrix4(u.bikeProjection.value)
  ground.applyMatrix4(u.bikeProjection.value)
  expect(ground.x).toBeCloseTo(rider.x)
  expect(ground.y).toBeCloseTo(rider.y)
  expect(ground.z).toBeGreaterThan(rider.z)
  renderer.shadowMap.enabled = false
  renderBikeShadow(renderer, sun, bike)
  expect(u.bikeSun.value).toBe(false)
  expect(u.bikePresent.value).toBe(true)
  renderer.shadowMap.enabled = true
  sun.intensity = 0
  renderBikeShadow(renderer, sun, bike)
  expect(u.bikeSun.value).toBe(false)
  renderBikeShadow(renderer, sun, null)
  expect(u.bikePresent.value).toBe(false)
  expect(renders).toBe(1)
})

test('manual orbit returns behind the bike at the same rate across frame rates', () => {
  for (const fps of [15, 30, 60, 120]) {
    let a = 2 * Math.PI - 0.8
    for (let i = 0; i < fps; i++) a = followOrbit(a, 1 / fps)
    expect(a).toBeCloseTo(-0.8 * Math.exp(-6), 6)
  }
})
test('rider follows heading and clears a wall without snapping back', () => {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera()
  const rider = new T.Scene()
  const draw = avatars(cam, scene, rider)
  const p = { x: 0, z: 0, yaw: 0, orbit: 0, pitch: 0, frameTime: 1 / 60 }
  const render = (blocked) => draw(2, 0, 0, 1, p, () => 0, 0.2, blocked, false)
  const old = globalThis.innerHeight
  try {
    globalThis.innerHeight = 720
    render(() => false)
    expect(cam.position.z).toBeCloseTo(4.38)
    p.yaw = Math.PI / 2
    render((x) => x < -2)
    expect(cam.position.z).toBeCloseTo(0)
    const r = p.arm
    expect(r).toBeLessThan(2)
    render(() => false)
    expect(p.arm).toBeGreaterThan(r)
    expect(p.arm).toBeLessThan(2.5)
    expect(rider.visible).toBe(false)
    for (let i = 0; i < 30; i++) render(() => false)
    expect(rider.visible).toBe(true)
    expect(cam.position.x).toBeCloseTo(-4.38, 1)
    let calls = 0,
      parts = 0
    scene.traverseVisible((o) => {
      if (o.isMesh) {
        calls++
        parts += o.isInstancedMesh ? o.count : 1
      }
    })
    expect(calls).toBeLessThan(40)
    expect(parts).toBeGreaterThan(90)
  } finally {
    globalThis.innerHeight = old
  }
})
test('the shaded court keeps the middle open and its edging rideable', () => {
  const treads = []
  heartCourt(
    {
      cyl() {},
      box() {},
      quad() {},
      tread(...args) {
        treads.push(args)
      },
    },
    () => 0,
  )
  expect(treads).toHaveLength(48)
  expect(courtPost(-161.8,-19.15,0,.22)).toBe(true)
  expect(courtPost(-159, -17, 0, 0.52)).toBe(false)
  expect(courtPost(-150.1, -20.9, 0, 0.52)).toBe(true)
})

test('flight turns the beaver in place and swings the camera around it', () => {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera()
  const draw = avatars(cam, scene)
  const p = { x: 12, z: 8, yaw: 0, pitch: 0 }
  const pivot = new T.Vector3(p.x, 20, p.z)
  function fly(blocked = () => false, photo = false) {
    cam.position.copy(pivot)
    cam.rotation.set(p.pitch, -p.yaw, 0, 'YXZ')
    draw(1, 0, 0, 1.5, p, () => 0, 0, blocked, photo)
  }
  fly()
  const beaver = scene.children.find(o => o.visible)
  expect(cam.position.z).toBeCloseTo(13)
  p.yaw = Math.PI / 2
  fly()
  expect(cam.position.x).toBeCloseTo(7)
  expect(cam.position.z).toBeCloseTo(8)
  expect(beaver.rotation.y).toBeCloseTo(-Math.PI / 2)
  p.pitch = -.65
  fly()
  expect(beaver.position.equals(pivot)).toBe(true)
  expect(cam.position.y).toBeGreaterThan(22)
  expect(cam.position.distanceTo(pivot)).toBeCloseTo(Math.hypot(5, 1.15))
  fly(x => x < 10)
  expect(cam.position.x).toBeGreaterThan(10)
  fly(undefined, true)
  expect(cam.position.equals(pivot)).toBe(true)
  expect(beaver.visible).toBe(false)
})

test('seated views clear a wall without lifting the camera over the bench', () => {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(), rider = new T.Scene()
  const draw = avatars(cam, scene, rider)
  const seat = { x: 0, y: .56, z: 0, yaw: 0 }
  const floor = () => 0
  const wall = (x, z) => z < -1
  expect(seatYaw(seat, floor, () => false)).toBe(Math.PI)
  const p = { seat, x: 0, z: 1, pitch: 0, yaw: seatYaw(seat, floor, wall), frameTime: 1/60 }
  const render = () => draw(0, 0, 0, 1, p, floor, 0, wall, false, null, { floor: 0, heading: p.yaw })
  const old = globalThis.innerHeight
  try {
    globalThis.innerHeight = 720
    render()
    expect(Math.abs(cam.position.x)).toBeGreaterThan(3)
    expect(cam.position.z).toBeGreaterThan(-1)
    expect(cam.position.y).toBeLessThan(3)
    expect(rider.visible).toBe(true)
    p.pitch = 0.95
    render()
    expect(cam.getWorldDirection(new T.Vector3()).y).toBeGreaterThan(0.58)
    expect(cam.position.z).toBeGreaterThan(-1)
    p.pitch = 0
    // Rotate manually until the wall is directly behind the seat.
    p.yaw = Math.PI
    render()
    expect(cam.position.y).toBeCloseTo(1.35)
    expect(cam.position.z).toBeGreaterThan(0)
    expect(rider.visible).toBe(false)
    p.seat = null
    render()
    expect(rider.visible).toBe(true)
  } finally {
    globalThis.innerHeight = old
  }
})

test.each([
  ['west wall trim', 1.16, 29.93, 1, x=>x< -3.26, -2.93],
  ['east hedge', 21.73, 30.09, -1, (x,z,y)=>gardenScreen(x,z,y,()=>0), 24.53],
  ['sidewalk bench on a reverse orbit', 25.82, 32, -1, (x,z,y)=>gardenScreen(x,z,y,()=>0), 26.4, true],
])('the seated lens clears the %s even just past full extension',(_,x,z,side,obstacle,edge,reverse=false)=>{
  const cam=new T.PerspectiveCamera(), rider=new T.Scene()
  const draw=avatars(cam,new T.Scene(),rider)
  const seat={x,z,y:reverse ? .524 : .456,yaw:(reverse ? -side : side)*Math.PI/2}
  const old=globalThis.innerHeight
  try {
    globalThis.innerHeight=730
    for (const aspect of [1.63,.67]) {
      cam.aspect=aspect
      const p={seat,x,z,pitch:0,yaw:Math.PI-side*Math.PI/2,frameTime:1/60}
      draw(0,0,0,aspect,p,()=>0,0,obstacle,false,null,{floor:0,heading:p.yaw})
      if (side===1 || reverse) expect(cam.position.x).toBeGreaterThan(edge)
      else expect(cam.position.x).toBeLessThan(edge)
      expect(Math.abs(cam.position.x-x)).toBeGreaterThan(2)
      expect(rider.visible).toBe(true)
    }
  } finally {
    globalThis.innerHeight=old
  }
})

test('a seated tail folds across the slats, clears the back and extends again on foot', () => {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(),
    rider = new T.Scene()
  const draw = avatars(cam, scene, rider)
  const floor = () => 0
  const seat = { x: 0, y: 0.495, z: 0, yaw: 0 }
  const p = { seat, x: 0, z: 1, yaw: Math.PI, pitch: 0, orbit: 0, frameTime: 1 / 60 }
  function silhouette() {
    draw(0, 0, 0, 1, p, floor, 0, () => false, false, null, { floor: 0, heading: p.yaw })
    rider.updateMatrixWorld()
    const bounds = new T.Box3(),
      point = new T.Vector3(),
      world = new T.Matrix4()
    rider.traverseVisible((o) => {
      if (!o.isMesh) return
      for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
        if (o.isInstancedMesh) {
          o.getMatrixAt(i, world)
          world.premultiply(o.matrixWorld)
        } else world.copy(o.matrixWorld)
        const vertices = o.geometry.attributes.position
        for (let j = 0; j < vertices.count; j++)
          bounds.expandByPoint(point.fromBufferAttribute(vertices, j).applyMatrix4(world))
      }
    })
    return bounds
  }
  const old = globalThis.innerHeight
  try {
    globalThis.innerHeight = 720
    const sitting = silhouette()
    expect(sitting.min.z).toBeGreaterThan(-0.17)
    expect(sitting.min.x).toBeLessThan(-0.6)
    expect(sitting.min.x).toBeGreaterThan(-0.736)
    p.seat = null
    const standing = silhouette()
    expect(standing.min.x).toBeGreaterThan(-0.5)
    expect(standing.min.z).toBeLessThan(0.1)
  } finally {
    globalThis.innerHeight = old
  }
})

test('walking uses the upright rider without wheels and follows the stair height', () => {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera()
  const draw = avatars(cam, scene)
  const p = { x: 0, z: 0, yaw: 0, orbit: 0, pitch: 0, frameTime: 1 / 60 }
  const old = globalThis.innerHeight
  function render(mode, floor) {
    draw(mode, 0, 0, 1, p, () => 0, .2, () => false, false, null, { floor, heading: 0 })
    const parts = []
    scene.traverseVisible(o => { if (o.isMesh) parts.push(o.geometry.type) })
    return parts
  }
  try {
    globalThis.innerHeight = 720
    const riding = render(2, 0)
    expect(riding).toContain('TorusGeometry')
    const walking = render(0, 0)
    expect(walking).not.toContain('TorusGeometry')
    expect(walking).toContain('SphereGeometry')
    expect(cam.position.z).toBeGreaterThan(3)
    const y = cam.position.y
    render(0, 2)
    expect(cam.position.y).toBeCloseTo(y + 2)
    expect(render(2, 0)).toEqual(riding)
  } finally {
    globalThis.innerHeight = old
  }
})

test('the continuous leg follows a pedal revolution and stays still at rest', () => {
  const hip = [.169, 1.049, .151]
  const { mesh, pose } = beaverLeg(hip)
  const geometry = mesh.geometry
  const { position } = geometry.attributes
  const point = new T.Vector3()
  for (let i = 0; i < 24; i++) {
    const angle = i * Math.PI / 12
    const foot = [hip[0], .433 + .155 * Math.cos(angle), .02 - .155 * Math.sin(angle)]
    const joint = knee(hip, foot)
    pose(joint, foot, .084)
    expect(geometry.attributes.normal.array.every(Number.isFinite)).toBe(true)
    expect(geometry.boundingSphere.containsPoint(point.fromArray(foot))).toBe(true)
    // The rounded end must stay inside the moving paw.
    expect(point.fromBufferAttribute(position, position.count - 1)
      .distanceTo(new T.Vector3(...foot))).toBeLessThan(.055)
    const version = position.version
    pose(joint, foot, .084)
    expect(position.version).toBe(version)
  }
  geometry.dispose()
})
