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
