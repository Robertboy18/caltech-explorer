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
  // Draw the two keys, arc markings and maple strips at court scale.
  const floor = document.createElement('canvas')
  floor.width = 1536
  floor.height = 2304
  const ctx = floor.getContext('2d')
  ctx.scale(64, 64)
  ctx.translate(12, 5)
  for (let i = 0; i < 150; i++) {
    let z = -5
    for (let j = 0; z < 31; j++) {
      const length = 1.8 + 1.3 * Math.sin(i * 3 + j * 41) ** 2
      ctx.fillStyle = ['#d59e61', '#dca564', '#e8b578', '#e0af77', '#dda468'][
        Math.abs(Math.round(Math.sin(i * 65 + j * 56) * 113)) % 5
      ]
      ctx.fillRect(i * 0.16 - 12, z, 0.163, length + 0.003)
      ctx.strokeStyle = '#a669383b'
      ctx.lineWidth = 0.009
      ctx.strokeRect(i * 0.16 - 12, z, 0.16, length)
      z += length
    }
  }
  ctx.lineWidth = 0.063
  ctx.strokeStyle = '#182f45'
  ctx.strokeRect(-7.62, -1.6, 15.24, 28.6)
  for (const dir of [1, -1]) {
    ctx.save()
    if (dir < 0) {
      ctx.translate(0, 25.4)
      ctx.rotate(Math.PI)
    }
    ctx.fillStyle = '#273c50'
    ctx.fillRect(-2.45, -1.6, 4.9, 5.6)
    ctx.strokeStyle = '#fff4de'
    ctx.strokeRect(-2.45, -1.6, 4.9, 5.6)
    ctx.beginPath()
    ctx.arc(0, 4, 1.82, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = '#1b354b'
    ctx.beginPath()
    ctx.arc(0, 0, 6.75, 0, Math.PI)
    ctx.stroke()
    for (let side of [-1, 1]) ctx.fillRect(side * 6.75, -1.6, 0.07, 1.6)
    ctx.restore()
  }
  ctx.strokeRect(-7.62, -1.6, 15.24, 14.3)
  ctx.beginPath()
  ctx.arc(0, 12.7, 1.85, 0, Math.PI * 2)
  ctx.fillStyle = '#e96c25'
  ctx.fill()
  ctx.stroke()
  for (let x of [-6, -3, 3, 6]) {
    const glint = ctx.createLinearGradient(x - 0.7, 0, x + 0.7, 0)
    glint.addColorStop(0, '#fff0')
    glint.addColorStop(0.5, '#fff6')
    glint.addColorStop(1, '#fff0')
    ctx.fillStyle = glint
    ctx.fillRect(x - 0.7, -4, 1.4, 34)
  }
  const wood = new T.CanvasTexture(floor)
  wood.colorSpace = T.SRGBColorSpace
  wood.anisotropy = 8
  const hardwood = piece(scene, new T.PlaneGeometry(24, 36), 0xffffff, 0, 0, 13)
  hardwood.rotation.x = -Math.PI / 2
  hardwood.material.map = wood
  box(scene, 0xe6e5dc, 0, 10.35, 13, 24, 0.2, 35)
  for (let i of [-1, 1]) {
    box(scene, 0xf4eee3, i * 11.7, 5, 13, 0.22, 11, 35)
    for (let j = 0; j < 7; j++) {
      box(scene, ink, i * (8.6 + j * 0.45), 0.13 + j * 0.38, 13, 0.48, 0.52, 24)
      box(
        scene,
        0xd39563,
        i * (8.6 + j * 0.45),
        0.41 + j * 0.38,
        13,
        0.49,
        0.07,
        24,
      )
    }
    for (let j = 0; j < 10; j++) {
      const z = -2 + j * 3.3
      box(scene, j % 2 ? ink : orange, i * 11.52, 7.07, z, 0.13, 2.65, 1.6)
      for (let n = 0; n < 3; n++)
        box(scene, 0xfff4eb, i * 11.44, 6.12 + n * 0.18, z, 0.05, 0.079, 1.58)
    }
  }
  for (let j = 0; j < 10; j++) {
    let z = -2 + j * 3.3
    box(scene, 0xb9b2a4, 0, 9.96, z, 24, 0.6, 0.17)
    for (let i of [-8, -4, 0, 4, 8]) {
      const lamp = box(scene, 0xffffff, i, 9.49, z, 2.3, 0.19, 0.66)
      lamp.material.emissive.set(0xfff9ee)
    }
  }
  box(scene, 0xf3e7d3, 0, 5, 29.4, 24, 11, 0.25)
  box(scene, ink, 0, 1, 29.22, 24, 2, 0.16)
  for (let i of [-1, 1]) {
    box(scene, 0x677787, i * 0.68, 1.38, 29, 1.32, 2.76, 0.2)
    box(scene, 0x1e3039, i * 0.68, 1.8, 28.85, 0.78, 0.94, 0.1)
    box(scene, 0xfff9eb, i * 0.68, 1.15, 28.76, 1.1, 0.06, 0.1)
  }
  sign(scene, 'EXIT TO CAMPUS', 3.3, 0.62, 0, 3.33, 28.8).rotation.y = Math.PI
  sign(scene, 'BRAUN ATHLETIC CENTER', 9, 1.4, 0, 6, 28.9).rotation.y = Math.PI
  box(scene, 0xf5eadd, 0, 5, -4, 24, 12, 0.2)
  box(scene, ink, 0, 1, -3.8, 24, 2, 0.3)
  for (let i = -3; i <= 3; i++)
    box(scene, 0x864939, i * 3, 5, -3.72, 0.14, 11, 0.23)
  sign(scene, 'QUANTUM  HOOPS', 7, 1.23, 0, 6.2, -3.5)
  sign(scene, 'BRAUN GYM', 3, 0.56, -4, 3, -3.4)
  sign(scene, 'CALTECH', 3, 0.56, 4, 3, -3.4)
  const hoop = new T.Group()
  scene.add(hoop)
  box(hoop, ink, 0, 3.7, -2.5, 0.22, 0.22, 2.8)
  box(hoop, ink, 0, 3.7, -0.83, 0.16, 0.16, 1.2)
  box(hoop, ink, 0, 3.56, -0.38, 1.98, 1.29, 0.1)
  box(hoop, 0xfff6ea, 0, 3.56, -0.31, 1.87, 1.18, 0.08)
  box(hoop, orange, 0, 3.29, -0.26, 0.69, 0.54, 0.02)
  box(hoop, 0xffffff, 0, 3.29, -0.24, 0.6, 0.47, 0.02)
  piece(
    hoop,
    new T.TorusGeometry(0.26, 0.029, 8, 32),
    orange,
    0,
    3.05,
    0,
  ).rotation.x = Math.PI / 2
  for (let i = 0; i < 15; i++) {
    let t = (i * 2 * Math.PI) / 15
    piece(
      hoop,
      new T.CylinderGeometry(0.008, 0.009, 0.39, 5),
      0xffffff,
      0.21 * Math.sin(t),
      2.84,
      0.21 * Math.cos(t),
    )
  }
  const far = hoop.clone()
  far.rotation.y = Math.PI
  far.position.z = 25.4
  scene.add(far)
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
