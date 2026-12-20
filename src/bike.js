import * as T from 'three'
import { recoverReach, sweptCamera } from './lens'
import { driverZ } from './cartStops'
import { receiveCabShadow, riderShadowLayer } from './bikeShadow'
import { axle, supportedHeight, tyreRadius as radius } from './motion'
const { PI, cos, sin, hypot } = Math
const tire = 0x212533,
  chrome = 0xc4ccd2,
  orange = 0xf86a1d,
  fur = 0x98512e,
  paw = 0x4d281b

// Solve the two equal-length leg links in the bike's yz plane.
// The forward solution keeps the knee ahead of the seat through a full turn.
export function knee(hip, foot) {
  const y = foot[1] - hip[1],
    z = foot[2] - hip[2],
    d = hypot(y, z)
  const k =
    Math.sqrt(Math.max(0, 0.452 ** 2 - (d * d) / 4)) / Math.max(0.001, d)
  return [hip[0], hip[1] + y * 0.5 - z * k, hip[2] + z * 0.5 + y * k]
}

// The supporting paw travels backward by exactly the distance covered by
// the body. Roll off the toes, then bring the raised paw back in an arc.
function strideFoot(phase, length, run) {
  const d = (phase - Math.round(phase)) * length
  const half = .4 - .074 * run
  const away = Math.abs(d) - half
  if (away <= 0) return [d, 0]
  const arc = length / 2 - half
  const roll = .06 + .08 * run
  const reach = away < roll
    ? half + away * (1 - .5 * away / roll)
    : (half + roll / 2) * cos((away - roll) / (arc - roll) * PI / 2)
  const t = away / arc * PI / 2
  const lift = sin(t) * (.14 + run * (.22 + .09 * Math.sign(d) * cos(t)))
  return [Math.sign(d) * reach, lift]
}
// Ease along the shortest arc after a manual look, even after several spins.
export function followOrbit(angle, dt) {
  const next = Math.atan2(sin(angle), cos(angle)) * Math.exp(-6 * dt)
  return Math.abs(next) < 0.0005 ? 0 : next
}

// Keep the wheels in their own coordinate frames so the spokes rotate together.
export function batchParts(parent, moving) {
  const groups = new Map()
  for (const part of parent.children) {
    if (!part.isMesh || moving.has(part)) continue
    if (!groups.has(part.geometry)) groups.set(part.geometry, [])
    groups.get(part.geometry).push(part)
  }
  for (const [geometry, parts] of groups) {
    if (parts.length < 2) continue
    const mesh = new T.InstancedMesh(geometry, new T.MeshLambertMaterial(), parts.length)
    parts.forEach((part, i) => {
      part.updateMatrix()
      mesh.setMatrixAt(i, part.matrix)
      mesh.setColorAt(i, part.material.color)
      parent.remove(part)
    })
    parent.add(mesh)
  }
}
export function bicycle(bike, part, ball, box, stick) {
  const wheels = [],
    legs = []
  const dot = (color, x, y, z, w, h, d) =>
    part(bike, ball, color, x, y, z, w, h, d)
  const cube = (color, x, y, z, w, h, d) =>
    part(bike, box, color, x, y, z, w, h, d)
  const vector = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  function between(obj, [x, y, z], [u, v, w], thickness) {
    vector.set(u - x, v - y, w - z)
    obj.position.set((u + x) * 0.5, (v + y) * 0.5, (w + z) * 0.5)
    obj.scale.set(thickness, vector.length(), thickness)
    obj.quaternion.setFromUnitVectors(up, vector.normalize())
  }
  function rod(c, r, a, b, g = bike) {
    const obj = part(g, stick, c, 0, 0, 0, 1, 1, 1)
    between(obj, a, b, r)
    return obj
  }
  function hoop(g, c, r, t, x = 0, y = 0, z = 0) {
    const ring = part(g, new T.TorusGeometry(r, t, 8, 40), c, x, y, z, 1, 1, 1)
    ring.rotation.y = PI / 2
    return ring
  }
  for (const s of [-1, 1]) {
    const wheel = new T.Group()
    wheel.position.set(0, radius, s * axle)
    wheels.push(wheel)
    bike.add(wheel)
    hoop(wheel, tire, 0.328, 0.037)
    hoop(wheel, chrome, 0.298, 0.012)
    hoop(wheel, 0xf1a85a, 0.307, 0.005)
    for (let j = 0; j < 16; j++) {
      const t = (j * PI) / 8
      rod(
        0xafb2ae,
        0.0035,
        [0.03 * (j % 2 ? 1 : -1), 0, 0],
        [0, 0.295 * cos(t), 0.295 * sin(t)],
        wheel,
      )
    }
    rod(chrome, 0.046, [-0.088, 0, 0], [0.088, 0, 0], wheel)
    part(wheel, box, 0xffae32, 0, 0.217, 0, 0.022, 0.04, 0.111)
    rod(orange, 0.024, [0.065 * s, radius, axle], [0.065 * s, 0.36, 0.02])
    rod(orange, 0.022, [0.065 * s, radius, axle], [0.048 * s, 0.854, 0.177])
    rod(orange, 0.026, [0.065 * s, radius, -axle], [0.052 * s, 0.823, -0.439])
    rod(chrome, 0.007, [s * 0.07, 0.366, 0.6], [s * 0.075, 0.78, 0.65])
  }
  for (const [a, b] of [
    [
      [0, 0.36, 0.02],
      [0, 0.844, 0.17],
    ],
    [
      [0, 0.36, 0.02],
      [0, 0.806, -0.451],
    ],
    [
      [0, 0.814, 0.164],
      [0, 0.89, -0.415],
    ],
    [
      [0, 0.77, -0.464],
      [0, 1.04, -0.363],
    ],
  ])
    rod(orange, 0.043, a, b)
  rod(chrome, 0.029, [0, 0.83, 0.17], [0, 0.99, 0.219])
  dot(tire, 0, 0.976, 0.198, 0.151, 0.055, 0.199)
  rod(tire, 0.026, [0, 1.013, -0.366], [0, 1.138, -0.443])
  // Stem clamp, cable housings and a brass thumb bell. These use the
  // frame's existing three geometry batches at any viewing distance.
  const graphite = 0x303139
  rod(0x989fa8, .016, [-.42, 1.14, -.44], [.42, 1.14, -.44])
  rod(graphite, .024, [-.05, 1.14, -.44], [.05, 1.14, -.44])
  cube(graphite, 0, 1.139, -.428, .065, .039, .08)
  cube(orange, 0, 1.159, -.418, .033, .002, .009)
  rod(tire, .022, [-.153, 1.14, -.44], [-.129, 1.14, -.44])
  rod(graphite, .011, [-.141, 1.14, -.44], [-.141, 1.177, -.44])
  dot(tire, -.141, 1.166, -.44, .046, .009, .046)
  dot(0xd5983e, -.141, 1.175, -.44, .044, .029, .044)
  dot(0x6a4630, -.141, 1.202, -.44, .007, .006, .007)
  cube(graphite, -.174, 1.158, -.414, .064, .011, .012).rotation.y = .62
  cube(tire, -.2, 1.16, -.396, .023, .013, .024)
  for (const s of [-1, 1]) {
    for (const x of [.028, .044]) {
      rod(chrome, .0035, [s*x, 1.155, -.44], [s*x, 1.166, -.44])
    }
    rod(graphite, .024, [s*.212, 1.14, -.44], [s*.243, 1.14, -.44])
    rod(orange, .032, [s*.244, 1.14, -.44], [s*.253, 1.14, -.44])
    rod(tire, 0.036, [s * 0.25, 1.14, -0.44], [s * 0.43, 1.14, -0.44])
    rod(graphite, .018, [s*.226, 1.14, -.44], [s*.216, 1.121, -.503])
    rod(graphite, .009, [s*.216, 1.121, -.503], [s*.269, 1.106, -.545])
    rod(graphite, .008, [s*.269, 1.106, -.545], [s*.368, 1.101, -.536])
    dot(graphite, s*.368, 1.101, -.536, .012, .012, .012)
    const cable = new T.CubicBezierCurve3(
      new T.Vector3(s*.217, 1.121, -.499),
      new T.Vector3(s*.088, 1.11, -.628),
      new T.Vector3(-s*.046, .99, -.549),
      new T.Vector3(-s*.046, .843, -.433),
    ).getPoints(8)
    for (let i=1; i<cable.length; i++) rod(tire, .004, cable[i-1], cable[i])
    rod(
      tire,
      0.006,
      [0.148, 0.36 + s * 0.109, 0.02],
      [0.148, 0.365 + s * 0.05, 0.598],
    )
  }
  dot(0xf7edce, 0, 1, -0.46, 0.07, 0.065, 0.072)
  hoop(bike, tire, 0.106, 0.017, 0.144, 0.36, 0.02)
  cube(0xd1271f, 0, 0.797, 0.654, 0.115, 0.052, 0.042)
  cube(tire, 0, 0.76, 0.582, 0.18, 0.032, 0.464)

  // Keep the frame and wheels separate so the same rider can dismount.
  batchParts(bike, new Set())
  const frame = new T.Group()
  frame.add(...bike.children)
  bike.add(frame)
  const arms = []

  // Upright version of the flying beaver, with scarf, goggles and paddle tail.
  dot(fur, 0, 1.256, 0.117, 0.283, 0.37, 0.29).rotation.x = -0.29
  dot(0xedb06a, 0, 1.242, -0.049, 0.231, 0.265, 0.152)
  dot(0xb66435, 0, 1.669, -0.043, 0.355, 0.317, 0.315)
  dot(0x603721, 0, 1.712, -0.04, 0.366, 0.069, 0.316)
  cube(0xf6ad3a, 0, 1.72, 0.274, 0.114, 0.074, 0.023)
  cube(paw, 0, 1.72, 0.288, 0.078, 0.039, 0.01)
  const paddle = new T.Group(), drivingArms = new T.Group()
  bike.add(paddle, drivingArms)
  const tail = part(paddle, ball, 0x573127, 0, 1.035, 0.619, 0.171, 0.066, 0.398)
  tail.rotation.x = 0.26
  for (const s of [-1, 1]) {
    dot(fur, s * 0.276, 1.898, -0.048, 0.106, 0.122, 0.089)
    dot(paw, s * 0.277, 1.907, 0.008, 0.069, 0.081, 0.05)
    dot(0xf7b144, s * 0.201, 1.72, -0.278, 0.155, 0.136, 0.092)
    dot(0x243445, s * 0.201, 1.726, -0.303, 0.134, 0.113, 0.092)
    dot(0xe2a16a, s * 0.084, 1.586, -0.326, 0.111, 0.084, 0.072)
    cube(0xfff4dd, s * 0.038, 1.526, -0.361, 0.069, 0.094, 0.046)
    const shoulder = [s * 0.195, 1.382, 0.035],
      elbow = [s * 0.33, 1.204, -0.153],
      hand = [s * 0.339, 1.16, -0.43]
    const arm = new T.Group()
    arm.position.set(...shoulder)
    bike.add(arm)
    arms.push({ arm, s })
    const local = point => point.map((v,i) => v - shoulder[i])
    rod(fur, 0.094, [0,0,0], local(elbow), arm)
    part(arm, ball, fur, 0, 0, 0, .099, .099, .099)
    part(arm, ball, fur, ...local(elbow), .099, .099, .099)
    rod(fur, 0.077, local(elbow), local(hand), arm)
    part(arm, ball, paw, ...local(hand), 0.086, 0.088, 0.097)
    batchParts(arm, new Set())
    // The cart's wheel is narrower and farther forward than the handlebars.
    const bend = [s * .32, 1.15, -.285], grip = [s * .21, 1.146, -.692]
    rod(fur, .094, shoulder, bend, drivingArms)
    part(drivingArms, ball, fur, ...shoulder, .099, .099, .099)
    part(drivingArms, ball, fur, ...bend, .099, .099, .099)
    rod(fur, .078, bend, grip, drivingArms)
    part(drivingArms, ball, paw, ...grip, .09, .09, .105)
    for (let i = -1; i <= 1; i++) {
      const stripe = part(paddle, box,
        0x341e19,
        0,
        1.094 - i * 0.032,
        0.628 + i * 0.12,
        0.011,
        0.011,
        0.318,
      )
      stripe.rotation.set(0.26, 0.88 * s, 0)
    }
    const hip = [0.19 * s, 1.049, 0.18]
    legs.push({
      s,
      hip,
      thigh: rod(fur, 0.084, hip, elbow),
      shin: rod(fur, 0.068, hip, elbow),
      joint: dot(fur, 0, 0, 0, 0.085, 0.085, 0.085),
      foot: dot(paw, 0, 0, 0, 0.081, 0.055, 0.119),
      crank: rod(chrome, 0.017, hip, elbow),
      pedal: cube(tire, 0, 0, 0, 0.148, 0.036, 0.074),
    })
  }
  dot(paw, 0, 1.621, -0.397, 0.064, 0.046, 0.04)
  dot(0xff5409, 0, 1.464, 0.05, 0.305, 0.094, 0.253)
  const scarf = cube(0xff5709, -0.251, 1.412, 0.451, 0.144, 0.039, 0.523)
  const stripe = cube(0xfff1d6, -0.315, 1.39, 0.629, 0.146, 0.042, 0.049)
  scarf.rotation.set(0.13, -0.34, 0)
  stripe.rotation.copy(scarf.rotation)
  const moving = new Set([scarf, stripe, ...legs.flatMap(Object.values)])
  // Keep references to the animated feet in local space for the ground shader.
  bike.userData.feet = legs.map(l => l.foot.position)
  batchParts(paddle, moving)
  batchParts(drivingArms, moving)
  for (const wheel of wheels) batchParts(wheel, moving)
  batchParts(bike, moving)
  // The static head and torso are batched on the root. Keep the real
  // handlebar, steering paws and pedals in view, even when looking down.
  const upper = bike.children.filter(o => o.isMesh && !moving.has(o))
  upper.push(scarf, stripe, paddle)
  let masked = false
  function maskRider(inside) {
    if (inside === masked) return
    masked = inside
    const layer = inside ? riderShadowLayer : 0
    for (const part of upper) part.traverse(o => o.layers.set(layer))
  }
  bike.traverse((o) => {
    if (!o.isMesh) return
    o.receiveShadow = true
    if (o.material.isMeshLambertMaterial) o.material.onBeforeCompile = receiveCabShadow
  })
  // Fold the whole paddle across the bench. Its tip clears the arms of
  // the narrow cloister bench and the scarf hangs in front of the slats.
  const scarfStart = scarf.position.clone(), stripeStart = stripe.position.clone()
  let folded = false
  function benchPose(sitting) {
    if (folded === sitting) return
    folded = sitting
    if (sitting) {
      paddle.rotation.set(-tail.rotation.x, PI / 2, 0, 'YXZ')
      paddle.scale.z = .78
      vector.copy(tail.position).multiply(paddle.scale).applyQuaternion(paddle.quaternion)
      paddle.position.set(.407, .968, .205).sub(vector)
      scarf.rotation.set(1.13, -1.16, 0, 'YXZ')
      stripe.rotation.copy(scarf.rotation)
      vector.set(0, 0, 1).applyQuaternion(scarf.quaternion)
      scarf.position.set(-.174, 1.46, .21).addScaledVector(vector, .26)
      stripe.position.copy(scarf.position).addScaledVector(vector, .19)
    } else {
      paddle.position.set(0, 0, 0)
      paddle.rotation.set(0, 0, 0)
      paddle.scale.z = 1
      scarf.position.copy(scarfStart)
      stripe.position.copy(stripeStart)
      scarf.rotation.set(.13, -.34, 0, 'XYZ')
      stripe.rotation.copy(scarf.rotation)
    }
  }
  let distance = 0, phase = 0, stride = 0
  return (mode, p, ground, travel, lean, cam, obstacle, floor, heading, cart) => {
    const walking = mode === 0
    bike.visible = walking || mode === 2
    if (!bike.visible) return
    const cycling = !walking && !cart
    if (!cycling || !p.firstPerson) p.saddleGrade = undefined
    maskRider(!!obstacle && !!p.firstPerson && !walking)
    bike.scale.setScalar(cart ? .86 : 1)
    frame.visible = cycling
    const passenger = cart?.seatX > 0
    drivingArms.visible = !!cart && !passenger
    benchPose(walking && !!p.seat && !cart)
    paddle.visible = scarf.visible = stripe.visible = !cart
    for (const {arm} of arms) {
      arm.visible = !cart || passenger
      if (passenger) arm.rotation.x = -.55
    }
    for (const l of legs) {
      l.crank.visible = l.pedal.visible = cycling
      l.joint.scale.setScalar(cycling ? .085 : .116)
      l.foot.scale.set(cycling ? .081 : .11, .055, cycling ? .119 : .14)
    }
    if (cart || (walking && p.seat)) {
      for (const l of legs) {
        const x = cart ? l.s * .24 : l.hip[0]
        const joint = cart ? [x, .98, -.34] : [x, .99, -.32]
        const foot = cart ? [x, .49, -.59] : [x, .52, -.41]
        between(l.thigh, l.hip, joint, .115)
        between(l.shin, joint, foot, .098)
        l.joint.position.set(...joint)
        l.foot.position.set(...foot)
      }
      if (cart) {
        // Anchor the hips to the .88 m cushion. The cart faces local -Z,
        // and the soles rest on the .49 m deck even when the chassis pitches.
        bike.position.set(cart.seatX ?? 0, .88 - .89 * bike.scale.y, driverZ)
          .applyQuaternion(cart.quaternion).add(cart.position)
        bike.quaternion.copy(cart.quaternion)
        bike.visible = !obstacle || chaseCamera(p, cam, ground, obstacle, cart.position.y + .19, cart)
      } else {
        // Leave the player's standing position reserved while the avatar sits.
        const {x,y,z,yaw} = p.seat
        bike.position.set(x + .241 * sin(yaw), y - .89, z + .241 * cos(yaw))
        bike.rotation.set(0, yaw + PI, 0)
        for (const {arm} of arms) arm.rotation.x = -.52
        bike.visible = !obstacle || seatedCamera(p, cam, ground, obstacle)
      }
      return
    }
    if (walking) {
      // Lengthen a running stride with speed. A fixed walking stride
      // used to produce over six full gait cycles a second on Shift.
      const speed = p.frameTime > 0 ? Math.abs(travel) / p.frameTime : 0
      const run = T.MathUtils.smoothstep(speed, 2, 7)
      const length = Math.max(1.6, .43 * speed + .44 * run)
      stride = (stride + Math.abs(travel) / length) % 1
      // A lift holds the beaver still. It squats over planted feet and
      // swings both arms from the shoulder to a palm height above the ground.
      const pose = p.lift
      const swing = travel && !pose ? -sin(2 * PI * stride) : 0
      const drop = T.MathUtils.lerp(.11 + .095 * swing ** 2, .201 - .052 * swing ** 2, run)
      const sink = pose ? .46 * pose.crouch : 0
      bike.position.set(p.x, floor - drop - sink, p.z)
      bike.rotation.set(0, -heading, 0, 'YXZ')
      const raised = pose ? Math.asin(T.MathUtils.clamp(
        (pose.hands + drop + sink - 1.382) / .515, -1, 1)) + .445 : 0
      for (const {arm,s} of arms) arm.rotation.x = pose
        ? T.MathUtils.lerp(-1.04, raised + (pose.brush ? s * .1 : 0), pose.hold)
        : -1.04 - s * swing * (.48 + .23 * run)
      for (const l of legs) {
        const [offset, lift] = travel && !pose
          ? strideFoot(stride + (l.s < 0 ? .5 : 0), length, run)
          : [-.04, 0]
        const foot = [l.hip[0], drop + sink + .055 + lift, l.hip[2] + offset]
        const joint = knee(l.hip, foot)
        between(l.thigh, l.hip, joint, .115)
        between(l.shin, joint, foot, .098)
        l.joint.position.set(...joint)
        l.foot.position.set(...foot)
      }
      scarf.rotation.x = stripe.rotation.x = .42 - .26 * run + .09 * swing
      stripe.position.y = scarf.position.y - .19 * sin(scarf.rotation.x)
      bike.visible = !obstacle || chaseCamera(p, cam, ground, obstacle, floor)
      return
    }
    for (const {arm} of arms) arm.rotation.x = 0
    distance += travel
    const a = sin(p.yaw),
      b = cos(p.yaw)
    let y1 = ground(p.x + a * axle, p.z - b * axle),
      y2 = ground(p.x - a * axle, p.z + b * axle)
    if (p.wheels) {
      y1 = supportedHeight(p.wheels.front, y1, p.frameTime)
      y2 = supportedHeight(p.wheels.rear, y2, p.frameTime)
      if (!p.wheels.front.fall && !p.wheels.rear.fall) p.wheels = undefined
    }
    const y = (y1 + y2) * .5
    bike.position.set(p.x, y + 0.016, p.z)
    let grade = Math.atan2(y1 - y2, axle * 2)
    if (obstacle && p.firstPerson) {
      // Keep each individual tread from kicking the grips back and forth.
      // The wheel contacts for movement and drops remain independent.
      if (p.saddleGrade !== undefined && Math.abs(grade - p.saddleGrade) > .0005)
        grade = T.MathUtils.damp(p.saddleGrade, grade, 16, p.frameTime)
      p.saddleGrade = grade
    }
    bike.rotation.set(grade, -p.yaw, lean, 'YXZ')
    // Spin about the local axle after turning the front wheel into a bend.
    wheels[0].rotation.set(-distance / radius, Math.sign(travel) * lean * .82, 0, 'YXZ')
    wheels[1].rotation.x = -distance / radius
    // The freewheel lets the tyres continue turning under resting feet.
    if (p.pedalling !== false) phase += travel * 0.91
    scarf.rotation.x = stripe.rotation.x = 0.125 + 0.056 * sin(phase * 4)
    stripe.position.y = scarf.position.y - 0.19 * sin(scarf.rotation.x)
    for (const l of legs) {
      const x = l.hip[0],
        v = 0.36 + l.s * 0.155 * cos(phase),
        z = 0.02 - l.s * 0.155 * sin(phase)
      const foot = [x, v + 0.073, z],
        joint = knee(l.hip, foot)
      between(l.thigh, l.hip, joint, 0.084)
      between(l.shin, joint, foot, 0.064)
      l.joint.position.set(...joint)
      l.foot.position.set(...foot)
      l.pedal.position.set(x, v, z)
      between(l.crank, [x * 0.66, 0.36, 0.02], [x * 0.66, v, z], 0.019)
    }

    if (obstacle && p.firstPerson) {
      saddleView(p, cam, ground, obstacle, y, bike.rotation.x)
    } else bike.visible = !obstacle || chaseCamera(p,cam,ground,obstacle,y,false,true)
  }
}
function cameraReach(origin, y, angle, slope, limit, ground, obstacle) {
  const dx = -sin(angle), dz = cos(angle)
  for (let i = .24; i <= limit + .18; i += .18) {
    const d = Math.min(i, limit), x = origin.x + dx * d, z = origin.z + dz * d
    const h = y + slope * d
    if (ground(x, z) + .16 > h || obstacle(x, z, h)) return Math.max(.15, d - .3)
  }
  return limit
}

// Check the sides of the view too. A single ray can graze a column and
// leave the near plane inside its projecting trim.
function seatReach(seat, angle, slope, limit, ground, obstacle) {
  const dx = .4 * cos(angle), dz = .4 * sin(angle)
  return cameraReach(seat, seat.y + .79, angle, slope, limit, ground, (x,z,h) =>
    obstacle(x,z,h) || obstacle(x+dx,z+dz,h) || obstacle(x-dx,z-dz,h))
}

// Choose an opening once, on sitting down. After that the player controls
// the angle, even when looking back toward the obstacle.
export function seatYaw(seat, ground, obstacle) {
  const facing = PI - seat.yaw
  const reach = angle => seatReach(seat, angle, Math.tan(.315), 3.7, ground, obstacle)
  let best = facing, score = reach(facing)
  if (score >= 3.1) return facing
  for (let i = 1; i <= 6; i++) {
    for (const sign of [-1, 1]) {
      const angle = facing + sign * i * PI / 12
      const value = reach(angle) - i * .21
      if (value > score) {
        best = angle
        score = value
      }
    }
  }
  return best
}

// Stop lowering the arm when it is nearly level, but keep rotating the
// lens. A walker or a seated visitor can still look up at a tall building.
function framingTilt(p) {
  const lift = .012 + .1 * T.MathUtils.smoothstep(innerHeight, 320, 580)
  return lift + Math.max(0, p.pitch - .3)
}

function seatedCamera(p, cam, ground, obstacle) {
  const seat = p.seat, y = seat.y + .79
  const slope = Math.tan(T.MathUtils.clamp(.315 - p.pitch, .015, 1.04))
  const limit = cam.aspect < .85 ? 4.9 : 4.38
  let r = p.firstPerson ? 0 : seatReach(seat, p.yaw, slope, limit, ground, obstacle)
  if (p.seatArm < r) r -= (r - p.seatArm) * Math.exp(-8 * p.frameTime)
  p.seatArm = p.firstPerson ? undefined : r
  // With no room for the avatar, look out from the seated eye position.
  // Lifting a shortened camera arm here would point straight at the bench.
  if (r < 1.35) {
    cam.position.set(seat.x + .2 * sin(seat.yaw), y, seat.z + .2 * cos(seat.yaw))
    cam.rotation.set(p.pitch, -p.yaw, 0, 'YXZ')
    return false
  }
  cam.position.set(seat.x - r * sin(p.yaw), y + r * slope, seat.z + r * cos(p.yaw))
  cam.lookAt(seat.x, y, seat.z)
  cam.rotateX(framingTilt(p))
  return true
}

function cabView(cart, cam, pitch, angle) {
  cam.position.set(cart.seatX ?? 0, 1.61, driverZ + .115)
    .applyQuaternion(cart.quaternion).add(cart.position)
  cam.rotation.set(pitch, -angle, 0, 'YXZ')
}

// On a flight of steps the bars tilt back as the front wheel climbs.
// Let the rider shift with the grade without rolling the horizon in turns.
function saddleView(p, cam, ground, obstacle, y, grade) {
  const tilt = T.MathUtils.clamp(.8 * grade, -.5, .5)
  const portrait = T.MathUtils.smoothstep(1 - cam.aspect, 0, .55)
  const offset = .155 + .16 * portrait
  const eye = y + 1.61 * cos(tilt) - offset * sin(tilt)
  let back = offset * cos(tilt) + 1.61 * sin(tilt)
  const angle = p.yaw + p.orbit
  if (Math.abs(back) > .32) {
    const reach = cameraReach(p, eye, back < 0 ? p.yaw + PI : p.yaw, 0,
      Math.abs(back), ground, sweptCamera(obstacle, angle, cam.aspect))
    back = Math.sign(back) * reach
  }
  cam.position.set(p.x - sin(p.yaw) * back, eye, p.z + cos(p.yaw) * back)
  const pitch = p.pitch - .21 + .09 * portrait + (grade < 0 ? .72 : .5) * grade * cos(p.orbit)
  cam.rotation.set(pitch, -angle, 0, 'YXZ')
  p.arm = undefined
  p.closeView = false
}

export function chaseCamera(p, cam, ground, obstacle, y, cart = false, cycling = false) {
  const angle = p.yaw + p.orbit
  if (p.firstPerson) {
    p.arm = undefined
    p.closeView = false
    if (cart) {
      cabView(cart, cam, p.pitch - .15, angle)
      return !(cart.seatX > 0)
    }
    cam.position.set(p.x, y + 1.69, p.z)
    cam.rotation.set(Math.max(-1.52, p.pitch - .14), -angle, 0, 'YXZ')
    return false
  }
  const dx = -sin(angle),
    dz = cos(angle)
  const narrow = T.MathUtils.smoothstep(1 - cam.aspect, 0, .55)
  const limit = cart ? 6 + narrow * 1.21 : cam.aspect < 0.85 ? 4.9 : 4.38
  const pitch = T.MathUtils.clamp((cycling ? .263 : .315) - p.pitch, 0.015, 1.04)
  const slope = Math.tan(pitch)
  // Use the same ray for the clearance test, retraction and recovery. At
  // full reach its far end is exactly the original chase camera position.
  const eye = y + (cart ? 1.11 : 1.69)
  const rise = cart ? slope : slope - 0.58 / limit
  const clear = sweptCamera(obstacle, angle, cam.aspect)
  const targetReach = cameraReach(p, eye, angle, rise, limit, ground, clear)
  const r = recoverReach(p.arm, targetReach, p.frameTime)
  p.arm = r
  const framing = framingTilt(p)
  // At a doorway or a retaining wall, travel back from the eye along the
  // available arm. Lifting the camera above a short arm shows only the floor.
  // Keep the cart's chase view outside the canopy.
  if (!cart) {
    const blend = T.MathUtils.smoothstep(r, 1.5, 3.6)
    const reach = r * blend
    cam.position.set(p.x + dx * reach, eye + rise * reach, p.z + dz * reach)
    cam.rotation.set(T.MathUtils.lerp(p.pitch, framing - pitch, blend), -angle, 0, 'YXZ')
    const show = reach > (p.closeView ? 2.61 : 2.27)
    p.closeView = !show
    return show
  }
  // A short arm looks directly into the cargo bed or the canopy. Sit in
  // the cab until there is clear space for the chase camera again.
  if (r < (p.closeView ? 3.24 : 2.48)) {
    p.closeView = true
    cabView(cart, cam, p.pitch, angle)
    return false
  }
  p.closeView = false
  const X = p.x + dx * r,
    Z = p.z + dz * r
  // The extra lift for a retracted arm must also respect ceilings.
  let h = y + 1.11 + r * slope
  const target = Math.max(ground(X, Z) + 0.62, h + Math.max(0, 3.6 - r) * 0.83)
  while (h < target) {
    const next = Math.min(target, h + 0.18)
    if (clear(X, Z, next)) break
    h = next
  }
  cam.position.set(X, h, Z)
  cam.lookAt(p.x, y + 1.11, p.z)
  // Allow room for the mode bar on short landscape screens.
  cam.rotateX(framing)
  return true
}
