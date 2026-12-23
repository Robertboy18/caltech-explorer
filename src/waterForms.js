import { jets as basin } from './flow'
import * as T from 'three'

// Water Forms 1991, east basin. Long thin blades of blue-grey metal spread
// from dark rounded bases just above the water, as in the 2011, 2013 and
// walking-tour photos. The two groups sit either side of the jet. Their
// positions and blade sizes are estimates from a camera fit of the 2013 view.
// y is the water surface. Each blade is [tip x, height, z, widest].
const groups = [
  { x: -20.1, z: 92.9, blades: [
    [-20.7, 1.25, 96.9, 0.54], [-17.4, 0.24, 89.9, 0.26], [-18.8, 0.62, 95.8, 0.24],
    [-22.1, 0.34, 90.2, 0.32],
  ] },
  { x: -24.6, z: 91.2, blades: [
    [-23.6, 1.36, 88.5, 0.42], [-22.3, 0.5, 94.3, 0.22], [-29.7, 0.92, 89.3, 0.46],
    [-26, 0.62, 94.6, 0.26],
  ] },
]

export function sculpture(b, y) {
  for (const { x, z, blades } of groups) {
    b.cyl(x, y - 0.06, z, 0.46, 0.34, '#2b3135')
    b.cyl(x, y + 0.26, z, 0.74, 0.32, '#3b4348')
    b.cyl(x, y + 0.46, z, 0.52, 0.1, '#4d565d')
    for (const blade of blades) wing(b, [x, y + 0.6, z], y, blade)
  }
}

// A shallow arc from the base, narrow at the root and pointed at the tip.
function wing(b, root, y, [x, h, z, widest]) {
  const dx = x - root[0],
    dz = z - root[2],
    length = Math.hypot(dx, dz)
  const at = (t, side, drop = 0) => {
    const w = widest * Math.max(0.03, Math.sin(Math.PI * (0.16 + 0.84 * t)))
    return [
      root[0] + dx * t - (side * w * dz) / length / 2,
      root[1] + (y + h - root[1]) * t + 0.14 * Math.sin(Math.PI * t) + side * w * 0.14 - drop,
      root[2] + dz * t + (side * w * dx) / length / 2,
    ]
  }
  for (let i = 0; i < 6; i++) {
    const t = i / 6,
      u = (i + 1) / 6
    b.quad(at(t, -1), at(t, 1), at(u, 1), at(u, -1), '#6b7d8c')
    b.quad(at(t, 1), at(t, 1, 0.07), at(u, 1, 0.07), at(u, 1), '#35404a')
  }
}

export function spray(scene, y, x = -22, z = 92, scale = 1, jets = false) {
  const water=basin(scene,x,y,z)
  for(let i=0;i<920;i++){
    const a=i*4.7431, r=(i*.324718)%1, plume=r<.64
    const radius=scale*(plume ? .04+.73*r : 1.2+r*1.72)
    const rise=scale*(plume ? 2.3+.94*Math.sin(r*38) : .46)
    water.stream(0,.53*scale,0,Math.cos(a)*radius,-.53*scale,Math.sin(a)*radius,rise)
  }
  if(jets)for(let j=0;j<5;j++){
    const angle=j*Math.PI*.4, u=Math.cos(angle)*scale, v=Math.sin(angle)*scale
    for(let k=0;k<5;k++){
      const reach=.86+.04*k
      water.stream(.29*u,0,.29*v,reach*u,0,reach*v,scale*(2.85+.54*Math.sin(j*4)+k*.016),40)
    }
  }
  water.build(4*scale)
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
  mesh.userData.prepareShader = true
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
