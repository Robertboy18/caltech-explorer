import * as T from 'three'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'

// Caltech Magazine's Fountain of Knowledge identifies a granite snub cube.
// Coordinates are the 24 rotations of one vertex, scaled to the photo.
export function snubCube() {
  const t = 1.839286755214161,
    vertices = []
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      for (const c of [-1, 1]) {
        const v = a * b * c > 0 ? [a, b / t, c * t] : [a / t, b, c * t]
        for (let i = 0; i < 3; i++) {
          vertices.push(new T.Vector3(...v).normalize())
          v.push(v.shift())
        }
      }
  return new ConvexGeometry(vertices)
}

export function courtFountain(scene, b, ground) {
  const x = -130.65,
    z = -166.4,
    y = ground(x, z)
  const stone = snubCube()
  stone.rotateZ(0.26)
  const colors = []
  for (let i = 0; i < stone.attributes.normal.count; i++) {
    const v = stone.attributes.normal.getY(i)
    colors.push(
      ...new T.Color('#394a4f')
        .lerp(new T.Color('#23c7dc'), Math.max(0, v))
        .toArray(),
    )
  }
  stone.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const cube = new T.Mesh(
    stone,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.19,
      metalness: 0.1,
    }),
  )
  cube.position.set(x, y + 1.68, z)
  cube.castShadow = cube.receiveShadow = true
  scene.add(cube)
  b.cyl(x, y + 0.49, z, 0.36, 1.02, '#19363c')
  // Four lobes, turquoise tile courses, pale coping and a recessed pool.
  const point = (a, h, inset = 0) => {
    const r = 2.38 + 0.23 * Math.cos(4 * a) - inset
    return [x + r * Math.cos(a), y + h, z + r * Math.sin(a)]
  }
  const tiles = ['#197b88', '#53bcc1', '#358c94', '#439aa3', '#357282']
  for (let i = 0; i < 96; i++) {
    const a = (i * Math.PI) / 48,
      d = ((i + 1) * Math.PI) / 48
    function strip(h, H, r, R, color) {
      b.quad(
        point(a, h, r),
        point(a, H, R),
        point(d, H, R),
        point(d, h, r),
        color,
      )
    }
    strip(-0.55, 0.27, 0.04, 0.04, tiles[(i * 7) % 5])
    strip(0.27, 0.34, -0.025, -0.025, '#c4b69f')
    strip(0.34, 0.34, -0.025, 0.28, '#e1d6be')
    strip(0.34, 0.22, 0.28, 0.28, '#4e7373')
    const center = [x, y + 0.23, z]
    b.quad(
      point(a, 0.23, 0.28),
      center,
      center,
      point(d, 0.23, 0.28),
      '#477d83',
    )
    if (i % 8 === 0) {
      const p = (r, h) =>
        new T.Vector3(x + r * Math.cos(a), y + h, z + r * Math.sin(a))
      const jet = new T.QuadraticBezierCurve3(
        p(0.55, 0.96),
        p(0.94, 0.91),
        p(1.12, 0.23),
      )
      b.shape(
        new T.TubeGeometry(jet, 10, 0.014, 4),
        0,
        0,
        0,
        1,
        1,
        1,
        '#a1cdd0',
      )
    }
  }
}
