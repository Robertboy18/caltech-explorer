import * as T from 'three'

// Water Forms 1991, east basin. The folded outlines and spray heights
// are approximations from the pool photograph, in campus metres.
function sculpture(b, y) {
  const pt = (u, v, h) => [-22 + u, y + h, 92 + v]
  for (const side of [-1, 1]) {
    const root = pt(0, 0, .3)
    const tip = pt(side * 3.05, side * .44, 1.14)
    const fold = pt(side * 1.45, -side * .36, .49)
    const wing = pt(side * 1.95, -side * 1.32, .84)
    const keel = pt(side * 1.61, side * .55, .19)
    b.quad(root, fold, tip, keel, '#8a99a5')
    b.quad(root, wing, tip, fold, '#d8dfe0')
    b.quad(keel, tip, pt(side * 2.17, side * .53, .42), root, '#465461')
    b.cyl(-22 + side * 1.39, y + .13, 92, .16, .43, '#41484e')
    // Rolled inner sheets curl around the centre jet.
    const curl = (i, t) => {
      const a = i * Math.PI / 13
      return pt(side * (.63 + .81 * t + .56 * Math.cos(a)),
        side * (.71 - t * 1.29), .54 + .29 * Math.sin(a) + .12 * t)
    }
    for (let i = 0; i < 21; i++)
      b.quad(curl(i, 0), curl(i + 1, 0), curl(i + 1, 1), curl(i, 1), '#aab8c4')
  }
}

export function spray(scene, y, x = -22, z = 92, scale = 1, jets = false) {
  // Bake a single spray pose. No particle clock or per-frame uploads.
  const drops = []
  for (let i = 0; i < 920; i++) {
    const t = (i * .618034) % 1, a = i * 4.7431, r = (i * .324718) % 1
    const plume = r < .64
    const radius = (plume ? .04 + .73*r : 1.2 + r*1.72) * t
    const rise = plume ? 2.3 + .94*Math.sin(r*38) : .46
    drops.push(Math.cos(a)*radius, (.53 + 4*rise*t)*(1-t), Math.sin(a)*radius)
  }
  if (jets) {
    // Tight ascending streams break into separate drops near their peaks.
    for (let j = 0; j < 5; j++) {
      const angle = j * Math.PI * .4
      for (let k = 0; k < 200; k++) {
        const t = k / 200
        const radius = .29 + .86*t + t*t*.19*Math.sin(73*k)
        const rise = 4*(2.85 + .54*Math.sin(j*4))*t*(1-t)
        drops.push(Math.cos(angle)*radius, rise, Math.sin(angle)*radius)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(drops, 3))
  const points = new T.Points(geo, new T.PointsMaterial({
    color: '#d9f1ff', size: .047, transparent: true, opacity: .62, depthWrite: false,
  }))
  points.position.set(x, y, z)
  points.scale.setScalar(scale)
  scene.add(points)
}

function flag(scene, b, y) {
  // Semicircular apron traced in the Facilities water polygon.
  b.cyl(-11.52, y + .02, 91.74, 2.01, .23, '#dfd3bc')
  b.cyl(-12, y + 6.84, 91.74, .097, 13.65, '#d7dbd9')
  b.cyl(-12, y + .28, 91.74, .24, .32, '#aaa79d')
  b.cyl(-12, y + 13.73, 91.74, .14, .15, '#cba35a')
  const canvas = document.createElement('canvas')
  canvas.width = 988
  canvas.height = 520
  const c = canvas.getContext('2d')
  for (let i = 0; i < 13; i++) {
    c.fillStyle = i % 2 ? '#fffaf0' : '#ba1837'
    c.fillRect(0, i * 40, 988, 40)
  }
  c.fillStyle = '#283767'
  c.fillRect(0, 0, 395, 280)
  c.fillStyle = '#ffffff'
  for (let row = 0; row < 9; row++)
    for (let col = 0; col < 6 - row % 2; col++) {
      c.beginPath()
      for (let k = 0; k < 10; k++) {
        const a = k * Math.PI / 5, r = k % 2 ? 4.6 : 11
        c.lineTo((1 + row % 2 + 2 * col) * 33 + r * Math.sin(a),
          (row + 1) * 28 - r * Math.cos(a))
      }
      c.fill()
    }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const cloth = new T.PlaneGeometry(4.18, 2.2, 36, 10)
  cloth.translate(2.09, -1.1, 0)
  const mesh = new T.Mesh(cloth, new T.MeshLambertMaterial({ map, side: T.DoubleSide }))
  mesh.position.set(-12, y + 13.5, 91.74)
  mesh.rotation.y = -2.38
  mesh.castShadow = true
  const p = cloth.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = cloth.attributes.uv.getY(i)
    p.setY(i, 2.2 * (v - 1) - .095 * u + .026 * u * Math.sin(3 * u))
    p.setZ(i, .094 * u * Math.sin(3.6 * u + v))
  }
  cloth.computeVertexNormals()
  scene.add(mesh)
}

export function waterForms(scene, b, level) {
  sculpture(b, level)
  spray(scene, level)
  flag(scene, b, level)
}
