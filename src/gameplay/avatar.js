import { chaseLength as reach } from '../engine/crownView'
import { beaverParts, fur, paw } from './beaver'
import { bicycle } from './bike'
import { recoverReach, sweptCamera } from '../engine/lens'
import * as T from 'three'
import { scarfTail } from './scarf'
import { tumble } from './tumble'
export function avatars(cam, scene, bike = new T.Scene()) {
  const beaver = new T.Group()
  scene.add(beaver)
  const arm = new T.Vector3()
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
  const model = beaverParts()
  const tail = model.gliding(beaver)
  for (const s of [-1, 1]) {
    part(beaver, soft, fur, 0.506*s, 0.026, 0, 0.348, 0.128, 0.159, s*0.144)
    part(beaver, soft, paw, 0.807*s, 0.074, 0, 0.128, 0.096, 0.131, s*0.144)
    part(beaver, soft, paw, 0.275*s, -0.219, 0.357, 0.117, 0.114, 0.213)
  }
  // The band round the shoulders is shaped to the gliding coat, so it lies
  // over the back. The coat is tipped 1.14 radians and scaled 1.41 times,
  // and at this height it measures 0.275 across by 0.251 deep.
  const band = (radius, tube) =>
    new T.TorusGeometry(radius, tube, 10, 48)
      .scale(1, (radius - 0.024) / radius, 1)
      .rotateX(Math.PI / 2)
  for (const [geometry, color] of [
    [band(0.29, 0.045), 0xff570e],
    [band(0.329, 0.012), 0xffedcb],
  ])
    part(beaver, geometry, color, 0, 0.035, -0.077, 1.41, 1.41, 1.41, 0, -1.14)
  part(beaver, soft, 0xff570e, -0.23, 0.31, 0.05, 0.134, 0.095, 0.12)
  const scarf = scarfTail(beaver, 0.78, 0.226, 0xff570e)
  scarf.position.set(-0.23, 0.31, 0.05)
  scarf.rotation.set(0.075, -0.48, -0.13, 'YXZ')
  scene.add(bike)
  const pedal = bicycle(bike, part, soft, box, stick, model)
  const update = (mode, time, bank, aspect, p, ground, travel, blocked, photo, cart, walk) => {
    const riderMode = mode === 0 && !walk ? -1 : mode
    const down = riderMode === 0 && p.knockdown && !p.seat && !cart && tumble(p.knockdown)
    // Borrow the crouch for this frame only. Movement never sees it.
    const lifting = p.lift
    if (down) p.lift = down.lift
    pedal(riderMode, p, ground, travel, bank, cam, blocked, walk?.floor, walk?.heading, cart)
    if (down) {
      p.lift = lifting
      // Pivot from the feet about the impact heading.
      bike.rotation.set(-down.pitch, -p.knockdown.yaw + down.shake, 0, 'YXZ')
      bike.position.y += down.raise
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
    for (let d = 0.25; d < reach + 0.25; d += 0.25) {
      const r = Math.min(d, reach)
      const x = p.x + arm.x * r, z = p.z + arm.z * r
      const y = beaver.position.y + arm.y * r
      if (y < ground(x, z) + 0.35 || blocked(x, z, y)) {
        distance = Math.max(0, r - 0.35)
        break
      }
    }
    if (ground.crownReach) distance = ground.crownReach(beaver.position,arm,distance)
    // Only the line to the pilot cuts the arm short. A roof corner beside it
    // matters where the camera rests, so the near plane has room there.
    const clear = sweptCamera(blocked,p.yaw,aspect)
    while (distance > 0 && clear(p.x + arm.x * distance, p.z + arm.z * distance,
      beaver.position.y + arm.y * distance)) distance = Math.max(0, distance - 0.25)
    distance = p.flightArm = recoverReach(p.flightArm,distance,p.frameTime)
    cam.position.addScaledVector(arm, distance)
    beaver.visible = distance > 0.65
    beaver.scale.setScalar(Math.min(0.65, aspect * 0.56) * distance / reach)
    beaver.position.y += Math.sin(time * 0.003) * 0.024
    tail.rotation.x = 0.168 + 0.045 * Math.sin(time * 0.003 - 0.53)
  }
  update.models = [beaver, bike]
  return update
}
