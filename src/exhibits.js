import * as T from 'three'
const orange = 0xf96c22,
  ink = 0x192b3f
function piece(g, geo, c, x, y, z) {
  const o = new T.Mesh(geo, new T.MeshLambertMaterial({ color: c }))
  o.position.set(x, y, z)
  g.add(o)
  return o
}
function box(g, c, x, y, z, w, h, d) {
  return piece(g, new T.BoxGeometry(w, h, d), c, x, y, z)
}
function sign(g, text, w, h, x, y, z) {
  let a = document.createElement('canvas')
  a.width = 1024
  a.height = 180
  let c = a.getContext('2d')
  c.fillStyle = '#172a40'
  c.fillRect(0, 0, 1024, 180)
  c.fillStyle = '#ff7429'
  c.fillRect(0, 168, 1024, 12)
  c.fillStyle = 'white'
  c.font = '800 88px sans-serif'
  c.textAlign = 'center'
  c.fillText(text, 512, 119, 960)
  let t = new T.CanvasTexture(a)
  t.colorSpace = T.SRGBColorSpace
  let m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: t }),
  )
  m.position.set(x, y, z)
  g.add(m)
  return m
}
export function gym() {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(59, 1, 0.04, 80)
  scene.add(new T.HemisphereLight(0xfff8ea, 0xc2cfea, 2.35))
  let light = new T.DirectionalLight(0xfff1d9, 1.4)
  light.position.set(-5, 10, 4)
  scene.add(light)
  cam.position.set(0, 1.75, 6.52)
  cam.lookAt(0, 2.75, 0)
  box(scene, 0xe1b77f, 0, -0.1, 6, 22, 0.2, 35)
  for (let i = -50; i <= 50; i++)
    box(scene, 0xdaab72, i * 0.21, 0, 6, 0.012, 0.005, 35)
  box(scene, ink, 0, 0.01, 1, 4.9, 0.01, 5.8)
  for (let r of [1.78, 6.3])
    piece(
      scene,
      new T.RingGeometry(r, r + 0.06, 96),
      0xffffff,
      0,
      0.025,
      r < 2 ? 3.9 : 0,
    ).rotation.x = -Math.PI / 2
  for (let i of [-1, 1]) {
    box(scene, 0xffffff, i * 2.45, 0.025, 1, 0.07, 0.015, 5.9)
    box(scene, 0xe9dcca, i * 10, 5, 6, 0.25, 12, 35)
    for (let j = 0; j < 6; j++)
      box(
        scene,
        j % 2 ? ink : orange,
        i * (7 + j * 0.48),
        j * 0.39,
        6,
        1,
        0.46,
        20,
      )
    for (let j = 0; j < 4; j++)
      box(scene, 0xf6eee3, i * 3, 9, -2 + j * 4, 4, 0.2, 0.55)
  }
  box(scene, 0xfcdfac, 0, 5, -4, 22, 12, 0.2)
  box(scene, ink, 0, 1, -3.8, 21, 2, 0.3)
  for (let i = -3; i <= 3; i++)
    box(scene, 0x864939, i * 3, 5, -3.72, 0.14, 11, 0.23)
  sign(scene, 'QUANTUM  HOOPS', 7, 1.23, 0, 6.2, -3.5)
  sign(scene, 'BRAUN GYM', 3, 0.56, -4, 3, -3.4)
  sign(scene, 'CALTECH', 3, 0.56, 4, 3, -3.4)
  box(scene, ink, 0, 3.7, -2.5, 0.22, 0.22, 2.8)
  box(scene, ink, 0, 3.7, -0.83, 0.16, 0.16, 1.2)
  box(scene, ink, 0, 3.56, -0.38, 1.98, 1.29, 0.1)
  box(scene, 0xfff6ea, 0, 3.56, -0.31, 1.87, 1.18, 0.08)
  box(scene, orange, 0, 3.29, -0.26, 0.69, 0.54, 0.02)
  box(scene, 0xffffff, 0, 3.29, -0.24, 0.6, 0.47, 0.02)
  piece(
    scene,
    new T.TorusGeometry(0.26, 0.029, 8, 32),
    orange,
    0,
    3.05,
    0,
  ).rotation.x = Math.PI / 2
  for (let i = 0; i < 15; i++) {
    let t = (i * 2 * Math.PI) / 15
    piece(
      scene,
      new T.CylinderGeometry(0.008, 0.009, 0.39, 5),
      0xffffff,
      0.21 * Math.sin(t),
      2.84,
      0.21 * Math.cos(t),
    )
  }
  const ball = new T.Group()
  scene.add(ball)
  piece(ball, new T.SphereGeometry(0.143, 24, 20), orange, 0, 0, 0)
  for (let i = 0; i < 3; i++) {
    let o = piece(ball, new T.TorusGeometry(0.142, 0.004, 5, 36), ink, 0, 0, 0)
    o.rotation.set(i === 1 ? 1.57 : 0, i === 2 ? 1.57 : 0, 0)
  }
  ball.rotation.y = 0.58
  return { scene, cam, ball }
}
export function cart(scene) {
  let g = new T.Group()
  scene.add(g)
  box(g, 0xc33322, 0, 0.8, 0, 1.4, 1, 2.1)
  for (let i of [-1, 1]) {
    box(g, 0xffac51, 0, 1.33, i * 0.62, 1.45, 0.09, 0.11)
    for (let j of [-1, 1])
      piece(
        g,
        new T.CylinderGeometry(0.32, 0.32, 0.16, 16),
        ink,
        j * 0.73,
        0.34,
        i * 0.63,
      ).rotation.z = 1.57
  }
  let m = sign(g, 'FLEMING', 2.5, 0.52, -0.8, 1.9, 0)
  m.rotation.y = -Math.PI / 2
  return g
}
export function patrol(scene) {
  let g = new T.Group()
  scene.add(g)
  box(g, ink, 0, 0.88, 0, 0.63, 1.7, 0.58)
  piece(g, new T.SphereGeometry(0.36, 10, 10), 0xffbc86, 0, 1.94, 0)
  box(g, 0xd6353f, 0, 2.24, 0, 0.82, 0.2, 0.81)
  let ring = piece(g, new T.RingGeometry(2.25, 2.45, 32), 0xff3535, 0, 0.18, 0)
  ring.material = new T.MeshBasicMaterial({
    color: 0xff4545,
    side: T.DoubleSide,
  })
  ring.rotation.x = -Math.PI / 2
  return g
}
export function craft(scene) {
  let g = new T.Group()
  scene.add(g)
  piece(g, new T.CylinderGeometry(0.45, 0.45, 2.7, 20), 0xfff3d6, 0, 1.55, 0)
  piece(g, new T.ConeGeometry(0.46, 1.24, 20), orange, 0, 3.52, 0)
  box(g, orange, 0, 0.52, 0, 1.9, 0.66, 0.12)
  const fire = piece(g, new T.ConeGeometry(0.36, 2, 12), 0xffbb38, 0, -0.8, 0)
  fire.rotation.x = Math.PI
  return { g, fire }
}
