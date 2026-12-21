import { bicycle } from './bike'
import { recoverReach, sweptCamera } from './lens'
import * as T from 'three'
import { scarfTail } from './scarf'
export function avatars(cam, scene, bike = new T.Scene()) {
  const beaver = new T.Group()
  scene.add(beaver)
  const arm = new T.Vector3()
  const reach = Math.hypot(5, 1.15)
  const soft = new T.SphereGeometry(1, 18, 12),
    box = new T.BoxGeometry(),
    stick = new T.CylinderGeometry(1, 1, 1, 10)
  function part(parent, g, c, x, y, z, w, h, d, rz = 0, rx = 0) {
    let o = new T.Mesh(g, new T.MeshLambertMaterial({ color: c }))
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(rx, 0, rz)
    parent.add(o)
    return o
  }
  const fur = 0x99512c,
    paw = 0x49281d,
    leather = 0x552e20
  const blob = (...args) => part(beaver, soft, ...args)
  blob(fur, 0, 0, 0, 0.42, 0.37, 0.61)
  blob(0xb56434, 0, 0.35, -0.31, 0.5, 0.45, 0.411)
  for (let s of [-1, 1]) {
    blob(fur, 0.39 * s, 0.65, -0.31, 0.137, 0.155, 0.097)
    blob(paw, 0.393 * s, 0.66, -0.247, 0.084, 0.09, 0.037)
    blob(fur, 0.51 * s, 0.06, 0, 0.42, 0.142, 0.16, s * 0.2)
    blob(paw, 0.87 * s, 0.13, 0, 0.157, 0.123, 0.144, s * 0.2)
    blob(paw, 0.29 * s, -0.17, 0.4, 0.119, 0.12, 0.21)
    blob(0x362526, 0.473 * s, 0.43, -0.393, 0.08, 0.14, 0.15)
    blob(0xf7b045, 0.49 * s, 0.43, -0.4, 0.075, 0.115, 0.132)
  }
  blob(leather, 0, 0.46, -0.318, 0.518, 0.091, 0.419)
  part(beaver, box, 0xffbc52, 0, 0.462, 0.104, 0.175, 0.105, 0.03)
  part(beaver, box, leather, 0, 0.462, 0.125, 0.113, 0.061, 0.013)
  const tail = blob(0x503026, 0, -0.12, 0.82, 0.245, 0.088, 0.511, 0, 0.21)
  for (let i = -1; i <= 1; i++)
    for (let s of [-1, 1]) {
      const stripe = part(
        beaver,
        box,
        0x341e19,
        0,
        -0.032 - i * 0.035,
        0.83 + i * 0.155,
        0.016,
        0.016,
        0.48,
        0,
        0.21,
      )
      stripe.rotation.y = s * 0.88
    }
  blob(0xff570e, 0, 0.12, -0.15, 0.495, 0.139, 0.548)
  blob(0xffedcb, 0, 0.137, -0.15, 0.498, 0.025, 0.551)
  blob(0xff570e, -0.21, 0.13, 0.3, 0.134, 0.095, 0.12)
  const scarf = scarfTail(beaver, 0.78, 0.226, 0xff570e)
  scarf.position.set(-0.21, 0.13, 0.3)
  scarf.rotation.set(0.075, -0.48, -0.13, 'YXZ')
  scene.add(bike)
  const pedal = bicycle(bike, part, soft, box, stick)
  const update = (mode, time, bank, aspect, p, ground, travel, blocked, photo, cart, walk) => {
    const riderMode = mode === 0 && !walk ? -1 : mode
    pedal(riderMode, p, ground, travel, bank, cam, blocked, walk?.floor, walk?.heading, cart)
    if (riderMode === 0 && p.knockdown && !p.seat && !cart) {
      // Pivot from the feet about the impact heading. Keep the underside
      // of the torso above the floor even at maximum pitch.
      const t = p.knockdown.tilt
      bike.rotation.set(-1.47*t, -p.knockdown.yaw, 0, 'YXZ')
      bike.position.y += t*.61
    }
    beaver.visible = mode === 1 && !photo
    if (!beaver.visible) {
      p.flightArm = undefined
      return
    }

    // The frame starts at the player's world position. Swing the camera
    // behind that pivot, keeping the beaver low in the frame.
    scarf.rotation.x = 0.04 + Math.sin(time * 0.004) * 0.048
    scarf.rotation.z = -0.13 + bank * 0.55
    beaver.position.copy(cam.position)
    beaver.rotation.set(p.pitch + 0.16, -p.yaw, bank, 'YXZ')
    if (!blocked) {
      // A distant player needs the same pose, without a second camera sweep.
      beaver.scale.setScalar(.65)
      return
    }
    arm.set(0, 1.15, 5).applyQuaternion(cam.quaternion).normalize()
    let distance = reach
    const clear = sweptCamera(blocked,p.yaw,aspect)
    for (let d = 0.25; d < reach + 0.25; d += 0.25) {
      const r = Math.min(d, reach)
      const x = p.x + arm.x * r, z = p.z + arm.z * r
      const y = beaver.position.y + arm.y * r
      if (y < ground(x, z) + 0.35 || clear(x, z, y)) {
        distance = Math.max(0, r - 0.35)
        break
      }
    }
    distance = p.flightArm = recoverReach(p.flightArm,distance,p.frameTime)
    cam.position.addScaledVector(arm, distance)
    beaver.visible = distance > 0.65
    beaver.scale.setScalar(Math.min(0.65, aspect * 0.56) * distance / reach)
    beaver.position.y += Math.sin(time * 0.003) * 0.024
    tail.scale.y = 0.09
  }
  update.models = [beaver, bike]
  return update
}
