import * as T from 'three'
export function avatars(cam) {
  const beaver = new T.Group(),
    bike = new T.Group()
  cam.add(beaver, bike)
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
  blob(0xff570e, 0, 0.12, -0.15, 0.481, 0.128, 0.523)
  part(
    beaver,
    box,
    0xff5710,
    -0.39,
    0.08,
    0.56,
    0.205,
    0.052,
    0.73,
    -0.12,
    0.1,
  ).rotation.y = -0.51
  part(
    beaver,
    box,
    0xffecce,
    -0.513,
    0.056,
    0.78,
    0.211,
    0.056,
    0.075,
    -0.12,
    0.1,
  ).rotation.y = -0.51
  for (let i of [-1, 1]) {
    part(bike, stick, 0x343643, i * 0.49, 0, 0, 0.047, 0.44, 0.047, Math.PI / 2)
    part(
      bike,
      stick,
      0xe57830,
      i * 0.29,
      -0.05,
      0,
      0.039,
      0.21,
      0.039,
      -i * 1.07,
    )
    part(
      bike,
      stick,
      0x444448,
      i * 0.41,
      -0.071,
      -0.11,
      0.017,
      0.34,
      0.017,
      i * 1.2,
    )
  }
  part(bike, stick, 0x252629, 0, -0.1, 0, 0.041, 0.63, 0.041, Math.PI / 2)
  part(bike, stick, 0xfb6a20, 0, -0.3, 0, 0.066, 0.42, 0.066)
  part(bike, stick, 0x242932, 0, -0.09, 0, 0.09, 0.081, 0.09)
  part(bike, stick, 0xe7edf0, -0.23, 0.035, 0, 0.063, 0.069, 0.063)
  return (mode, time, bank, aspect) => {
    beaver.visible = mode === 1
    bike.visible = mode === 2
    beaver.position.set(0, -1.15 + Math.sin(time * 0.003) * 0.024, -5)
    beaver.scale.setScalar(Math.min(0.65, aspect * 0.56))
    beaver.rotation.set(0.16, 0, bank)
    tail.scale.y = 0.09
    bike.position.set(0, -0.49, -1.34)
    bike.rotation.z = bank
  }
}
