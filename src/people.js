import * as T from 'three'

// Two shared batches for the entire crowd. Local +Z is the direction of travel.
export function figures(scene, capacity) {
  const material = new T.MeshStandardMaterial({ roughness: 0.86 })
  function batch(geometry, parts) {
    const mesh = new T.InstancedMesh(geometry, material, capacity * parts)
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }
  const round = batch(new T.SphereGeometry(1, 12, 9), 56)
  const profile = [
    [0.001, -1],
    [0.78, -1],
    [0.86, -0.84],
    [1, 0.52],
    [0.94, 0.8],
    [0.67, 0.96],
    [0.001, 1],
  ]
  const cloth = batch(
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      12,
    ),
    14,
  )
  const root = new T.Object3D(),
    part = new T.Object3D(),
    color = new T.Color()
  function add(mesh, x, y, z, w, h, d, c, rx = 0, rz = 0) {
    part.position.set(x, y, z)
    part.scale.set(w, h, d)
    part.rotation.set(rx, 0, rz)
    part.updateMatrix()
    mesh.setMatrixAt(mesh.count, part.matrix.premultiply(root.matrix))
    mesh.setColorAt(mesh.count++, color.set(c))
  }
  const oval = add.bind(null, round),
    taper = add.bind(null, cloth)
  function limb(x, y, z, Y, Z, r, c) {
    taper(
      x,
      (y + Y) / 2,
      (z + Z) / 2,
      r,
      Math.hypot(y - Y, z - Z) / 2 + 0.019,
      r * 1.08,
      c,
      Math.atan2(z - Z, y - Y),
    )
  }
  function draw(p, x, y, z, yaw, phase, close, fall = 0) {
    const { hair, shirt, skin, pants, id } = p
    const seated = p.seatHeight > 0
    const swing = seated || p.stationary ? 0 : Math.sin(phase) * (1 - fall),
      hip = seated ? p.seatHeight / p.size + .111 : 0.93 - 0.041 * swing * swing
    const head = hip + 0.674,
      width = 0.183 + 0.012 * (id % 4)
    const ink = 0x241e22,
      cream = 0xf4eee3,
      jacket = id % 3 === 1
    // Rotate around the hips, then settle face up with the back at grade.
    const pitch = (-Math.PI / 2) * fall * fall * (3 - 2 * fall)
    const offset = -hip * p.size * Math.sin(pitch)
    const height =
      hip * (1 - Math.cos(pitch)) +
      2.26 * fall * (1 - fall) -
      (hip - (p.pack ? 0.23 : 0.14)) * fall * fall
    root.position.set(
      x + offset * Math.sin(yaw),
      y + height * p.size,
      z + offset * Math.cos(yaw),
    )
    root.rotation.set(pitch, yaw, 0, 'YXZ')
    root.scale.setScalar(p.size)
    root.updateMatrix()
    oval(0, hip, 0, width * 0.87, 0.115, 0.121, pants)
    taper(0, hip + 0.229, 0, width, 0.293, 0.13, shirt)
    oval(0, hip + 0.405, 0, width + 0.054, 0.092, 0.115, shirt)
    oval(0, hip + 0.52, 0, 0.068, 0.105, 0.068, skin)
    oval(0, hip + 0.49, 0, 0.105, 0.038, 0.096, jacket ? cream : shirt)
    if (jacket) taper(0, hip + 0.24, 0.119, 0.051, 0.24, 0.014, cream)
    if (p.pack) {
      taper(0, hip + 0.203, -0.174, 0.181, 0.239, 0.101, 0x32354a)
      oval(0, hip + 0.114, -0.255, 0.122, 0.093, 0.032, pants)
    }
    oval(0, head, 0.018, 0.123, 0.158, 0.127, skin)
    oval(0, head + 0.084, -0.001, 0.133, 0.097, 0.144, hair)
    oval(0, head + 0.022, -0.062, 0.127, 0.129, 0.085, hair)
    if (p.long) oval(0, head - 0.06, -0.107, 0.14, 0.214, 0.072, hair)
    if (id % 4 === 1) oval(0, head + 0.152, -0.092, 0.095, 0.09, 0.092, hair)
    if (close) {
      oval(-0.043, head + 0.092, 0.107, 0.094, 0.044, 0.035, hair, 0, 0.28)
      if (id % 4 === 2)
        for (let j = -3; j <= 3; j++)
          oval(
            0.034 * j,
            head + 0.141 - 0.006 * j * j,
            0.07,
            0.048,
            0.051,
            0.062,
            hair,
          )
      oval(0, head - 0.031, 0.141, 0.015, 0.022, 0.016, skin)
      oval(0, head - 0.076, 0.132, 0.029, 0.005, 0.005, 0x783f36)
    }
    for (const s of [-1, 1]) {
      if (close) {
        oval(0.12 * s, head - 0.019, 0, 0.019, 0.032, 0.021, skin)
        oval(0.046 * s, head + 0.003, 0.136, 0.013, 0.017, 0.008, ink)
        oval(0.043 * s, head + 0.009, 0.143, 0.004, 0.004, 0.002, cream)
        oval(
          0.047 * s,
          head + 0.036,
          0.131,
          0.027,
          0.006,
          0.006,
          hair,
          0,
          -s * 0.12,
        )
        oval(
          0.029 * s,
          head - 0.072,
          0.128,
          0.01,
          0.004,
          0.005,
          0x783f36,
          0,
          s * 0.49,
        )
        if (p.pack)
          oval(
            0.125 * s,
            hip + 0.314,
            0.082,
            0.022,
            0.191,
            0.027,
            0x32354a,
            0,
            s * -0.13,
          )
      }
      // Bend the recovering knee while the supporting shoe stays planted.
      const f = s * swing,
        lift = seated || p.stationary ? 0 : Math.max(0, s * Math.cos(phase)) * (1 - fall)
      const ankle = seated ? Math.max(.082,hip-.49) : 0.082 + 0.117 * lift,
        foot = seated ? .291 + s * .043 : 0.258 * f
      const knee = seated ? hip-.045 : (hip + ankle) / 2,
        reach = seated ? .395 : foot / 2 + 0.18 * lift + 0.033
      const leg = s * 0.087,
        arm = s * (width + 0.012 + 0.035 * fall)
      limb(leg, hip, 0, knee, reach, 0.092, pants)
      limb(leg, knee, reach, ankle, foot, 0.073, pants)
      oval(leg, knee, reach, 0.073, 0.078, 0.078, pants)
      oval(
        leg,
        ankle,
        foot + 0.052,
        0.075,
        0.071,
        0.143,
        id % 2 ? shirt : cream,
      )
      oval(leg, ankle - 0.047, foot + 0.052, 0.079, 0.031, 0.147, cream)
      if(seated || p.serving){
        const elbow=hip+.217, hand=hip+(p.serving?.261:.287)
        limb(arm,hip+.435,0,elbow,.132,.073,shirt)
        limb(arm,elbow,.132,hand,.389,.052,jacket?shirt:skin)
        oval(arm,elbow,.132,.055,.055,.056,jacket?shirt:skin)
        oval(arm,hand,.427,.046,.036,.072,skin)
        continue
      }
      const elbow = hip + 0.166 + 0.034 * f * f,
        hand = elbow - 0.257 + 0.036 * f * f
      limb(arm, hip + 0.435, 0, elbow, -0.108 * f, 0.073, shirt)
      limb(
        arm,
        elbow,
        -0.108 * f,
        hand,
        0.065 - 0.196 * f,
        0.052,
        jacket ? shirt : skin,
      )
      oval(arm, elbow, -0.108 * f, 0.055, 0.055, 0.056, jacket ? shirt : skin)
      oval(
        arm,
        hand - 0.036,
        0.079 - 0.196 * f,
        0.043,
        0.076,
        0.048,
        skin,
        -0.25 + 0.32 * f,
      )
    }
  }
  return {
    draw,
    begin() {
      round.count = cloth.count = 0
    },
    finish(stationary = false) {
      for (const mesh of [round, cloth]) {
        mesh.frustumCulled = stationary
        if(stationary)mesh.computeBoundingSphere()
        mesh.instanceMatrix.needsUpdate = true
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      }
    },
  }
}
