import * as T from 'three'
import { afternoon } from '../engine/astro'
import { eastScreen, hall } from '../world/hall/hallPlan'
import { lloydLights, sizeGlow } from './lloyd'

// Two opt-in traditions tied to Caltech Hall. Use the local simulation clock
// for the lighting, and elapsed seconds for the pumpkin's free fall.
export function traditions(scene, ground) {
  const tree = new T.Group(),
    drop = new T.Group()
  scene.add(tree, drop)
  tree.visible = drop.visible = false
  const base = ground(...hall.terrace)
  let letters
  const sphere = new T.SphereGeometry(1, 12, 8)
  const mat = new T.MeshBasicMaterial(),
    obj = new T.Object3D()
  const bulbs = new T.InstancedMesh(sphere, mat, 13 * 38)
  const colors = [0xff9845, 0xb0eeff, 0xff5344, 0xffe786, 0x6de998, 0xf9eeff]
  const nodes = []
  let n = 0
  for (let j = -6; j <= 6; j++) {
    for (let k = 1; k <= 38; k++) {
      const u = k / 38
      obj.position.set(
        eastScreen(4.26) + 0.22 + u * 0.29,
        base + hall.peak - 2.6 - 35.8 * u,
        92 + j * 1.14 * u,
      )
      obj.scale.setScalar(0.127)
      obj.updateMatrix()
      bulbs.setMatrixAt(n, obj.matrix)
      bulbs.setColorAt(n++, new T.Color(colors[(k + Math.abs(j) * 3) % 6]))
      nodes.push(obj.position.clone())
    }
  }
  tree.add(bulbs)
  const halo = new T.Points(
    new T.BufferGeometry().setFromPoints(nodes),
    new T.ShaderMaterial({
      uniforms: { scale: { value: 1 } },
      vertexShader:
        'uniform float scale; void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(scale*projectionMatrix[1][1]/-p.z,2.,48.);gl_Position=projectionMatrix*p;}',
      fragmentShader:
        'void main(){float t=1.-smoothstep(0.,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(1.,.72,.28,.32*t*t);}',
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  sizeGlow(halo, 0.68)
  tree.add(halo)
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.63 : 1.49,
      a = (i * Math.PI) / 5
    if (i) shape.lineTo(r * Math.sin(a), r * Math.cos(a))
    else shape.moveTo(0, r)
  }
  shape.closePath()
  const star = new T.Mesh(
    new T.ShapeGeometry(shape),
    new T.MeshBasicMaterial({ color: 0xffdf61, side: T.DoubleSide }),
  )
  star.position.set(eastScreen(4.26) + 0.22, base + hall.peak - 1.7, 92)
  star.rotation.y = Math.PI / 2
  tree.add(star)
  const fruit = new T.Group()
  const chunks = new T.InstancedMesh(new T.IcosahedronGeometry(1), mat, 48)
  drop.add(fruit, chunks)
  const flash = new T.Mesh(
    sphere,
    new T.MeshBasicMaterial({
      color: 0xffdf89,
      transparent: true,
      depthWrite: false,
    }),
  )
  drop.add(flash)
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5
    const lobe = new T.Mesh(
      sphere,
      new T.MeshLambertMaterial({ color: i % 2 ? 0xff7622 : 0xff9130 }),
    )
    lobe.scale.set(0.29, 0.47, 0.29)
    lobe.position.set(Math.cos(a) * 0.276, 0, Math.sin(a) * 0.276)
    fruit.add(lobe)
  }
  const stem = new T.Mesh(
    new T.CylinderGeometry(0.046, 0.08, 0.21),
    new T.MeshLambertMaterial({ color: 0x616533 }),
  )
  stem.position.y = 0.531
  fruit.add(stem)
  for (let j = 0; j < 48; j++) chunks.setColorAt(j, new T.Color(j % 3 ? 0xfa7022 : 0xffcc65))
  chunks.frustumCulled = false
  const floor = ground(-64.8, 102.1)
  const height = base + hall.parapet - floor
  const impact = Math.sqrt((2 * height) / 9.81)
  let state, start, daytime, room
  const captions = ['Show light tree', 'See Lloyd lettering', 'Turn off lights']
  function share(next) {
    if (!next && !room) return
    const lights = next?.data.lights
    tree.visible = lights === 1
    if (lights === 2 && !letters) {
      letters = lloydLights(base)
      scene.add(letters)
    }
    if (letters) letters.visible = lights === 2
    const epoch = next?.data.drop
    drop.visible = epoch != null
    if (drop.visible && start !== epoch) {
      start = epoch
      flash.visible = chunks.visible = false
      fruit.visible = true
    }
    if (!next) state = undefined
    room = next
  }

  function play() {
    if (room) {
      if (state === 53) room.send('lights')
      if (state === 54) room.send('pumpkin')
      return
    }
    if (state === 53) {
      if (!letters) {
        letters = lloydLights(base)
        scene.add(letters)
      }
      letters.visible = tree.visible
      tree.visible = !letters.visible
      return tree.visible ? 'See Lloyd lettering' : 'See light tree'
    }
    if (!drop.visible) return
    start = performance.now()
    fruit.visible = true
    flash.visible = chunks.visible = false
  }
  function select(index, ms) {
    if (room) {
      // Looking up a place never changes the room clock or triggers a drop.
      state = index
      return ms
    }
    if (state === 53) ms = daytime
    state = index
    if (letters) letters.visible = false
    tree.visible = state === 53
    drop.visible = state === 54
    if (tree.visible) {
      daytime = ms
      return afternoon(ms) + 7 * 3600000
    }
    if (drop.visible) play()
    return ms
  }
  function tick(now) {
    if (room && (state === 53 || state === 54)) {
      const button = document.getElementById(state === 53 ? 'switch-lights' : 'drop-again')
      const caption = state === 53 ? captions[room.data.lights] : 'Drop pumpkin'
      if (button && button.textContent !== caption) button.textContent = caption
    }
    if (!drop.visible) return false
    if (room) now = room.now()
    const t = Math.max(0, (now - start) / 1000),
      dt = t - impact
    if (dt < 0) {
      fruit.position.set(
        -65.3 + (0.5 * t) / impact,
        base + hall.parapet - 4.905 * t * t,
        100 + (2.1 * t) / impact,
      )
      fruit.rotation.set(0.71 * t, 0, 0.41 * t)
      return true
    }
    fruit.visible = false
    flash.visible = dt < 0.18
    flash.position.set(-64.8, floor + 0.17, 102.1)
    flash.scale.set(2, 0.75, 2)
    flash.material.opacity = 0.65 * Math.max(0, 1 - dt / 0.18)
    chunks.visible = true
    for (let i = 0; i < 48; i++) {
      const a = i * 2.394,
        t = Math.min(dt, 1.1),
        r = t * (1.31 + (i % 8) * 0.49)
      obj.position.set(
        -64.8 + r * Math.cos(a),
        floor + 0.084 + Math.max(0, t * (1.32 + (i % 7) * 0.54) - 4.905 * t * t),
        102.1 + r * Math.sin(a),
      )
      obj.rotation.set(t * i, a, t)
      obj.scale.set(0.105, 0.095, 0.18)
      obj.updateMatrix()
      chunks.setMatrixAt(i, obj.matrix)
    }
    chunks.instanceMatrix.needsUpdate = true
    return dt < 1.4
  }
  return {
    share,
    select,
    tick,
    play,
    get active() {
      if (room) return state === 53 || state === 54
      return tree.visible || drop.visible || !!letters?.visible
    },
  }
}
