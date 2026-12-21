import * as T from 'three'
import { junctions } from './surfacePixels'
export { junctions, crossingPaint, hollistonPaint, isStreet, refineCurbs, edgeDistances } from './surfacePixels'
const pi = Math.PI
// Caltech's July 2026 campus map provides the street axes. The direction
// each bracket extends from its post and the panel sizes are estimates.
const stops = [
  [-258.4, -11.45, -pi / 2, 'San Pasqual St', 'Wilson Ave', 1, -1],
  [220.25, -26.4, pi, 'San Pasqual St', 'Holliston Ave', 1, 1],
  [240.5, -20.25, pi / 2, 'San Pasqual St', 'Holliston Ave', -1, 1],
  [66.8, -379.4, pi, 'Del Mar Blvd', 'Chester Ave', 1, 1],
  [-235, 243.6, pi / 2],
  [-125.5, 210, 0],
]
export const blades = stops.flatMap(([x, z, , east, north, dx, dz]) =>
  east ? [east, north].map((name, i) => {
    const width = 0.23 + 0.102 * name.length
    const a = i ? -dz * pi / 2 : dx > 0 ? 0 : pi
    return { x, z, a, name, width, height: 3.02 + i * 0.24 }
  }) : [],
)
export function phase(seconds, axis) {
  const t = (seconds + axis * 24) % 48
  return t < 19 ? 2 : t < 22 ? 1 : 0
}
export function streetObjects(b, ground) {
  const iron = '#374044',
    pole = '#828984'
  const post = (x, z, h, signal = true) => {
    const y = ground(x, z)
    b.cyl(x, y + h / 2 - 0.12, z, signal ? 0.085 : 0.038, h + 0.24, pole)
    b.contacts?.circle(x, z, 0.085, y - 0.1, y + h)
  }
  for (const [x, z, , , tee] of junctions) {
    for (let i = 0; i < 4; i++) {
      if (tee && i === 2) continue
      const a = (i * pi) / 2,
        u = Math.sin(a),
        v = Math.cos(a)
      const X = x - 10 * u + 9 * v,
        Z = z - 10 * v - 9 * u,
        y = ground(X, Z)
      post(X, Z, 6.25)
      b.cyl(X, y + 0.32, Z, 0.18, 0.69, iron)
      b.box(X - 3.5 * v, y + 6.12, Z + 3.5 * u, 7.14, 0.136, 0.136, pole, a)
      const hx = X - 6.45 * v,
        hz = Z + 6.45 * u
      b.box(hx, y + 5.44, hz, 0.59, 1.52, 0.29, '#1b2326', a)
      for (let j = 0; j < 3; j++)
        b.box(
          hx + 0.22 * u,
          y + 6.05 - j * 0.435,
          hz + 0.22 * v,
          0.44,
          0.045,
          0.32,
          iron,
          a,
        )
    }
  }
  for (const [x, z, , name] of stops) {
    post(x, z, name ? 2.91 : 2.77, false)
    // City of Pasadena plan S-718. 57 mm square extension, 610 mm long
    // with 150 mm overlap. The paired blades sit on separate strap brackets.
    if (name) b.box(x, ground(x, z) + 3.065, z, .057, .61, .057, '#a7afaf')
  }
  for (const { x, z, a, height, width } of blades) {
    const y = ground(x, z) + height
    for (const side of [-1, 1]) {
      b.box(x, y + side * .076, z, .082, .015, .082, iron)
      b.box(x + .14 * Math.cos(a), y + side * .102, z - .14 * Math.sin(a),
        .21, .012, .036, pole, a)
    }
    const offset = .057 + width / 2
    b.box(x + offset * Math.cos(a), y, z - offset * Math.sin(a), width, .2, .018, '#13523d', a)
  }
}
// One shared sheet for the roadside lettering, one draw for all lenses.
export function streetLights(scene, ground) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d'),
    rows = new Map(),
    points = [],
    uv = [],
    lights = []
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  function label(x, y, z, a, text, w, h, kind = 'street', offset = .11) {
    const stop = kind === 'stop' || kind === 'back'
    let row = rows.get(text)
    if (row === undefined) {
      row = rows.size
      rows.set(text, row)
      c.save()
      c.translate(256, 32 + 64 * row)
      c.fillStyle = kind === 'back' ? '#a4acad' : stop ? '#bf211d' : '#116047'
      c.strokeStyle = kind === 'back' ? '#858c8e' : '#fff'
      c.lineWidth = 2
      if (stop) {
        c.beginPath()
        for (let i = 0; i < 8; i++)
          c.lineTo(
            32 * Math.cos(pi / 8 + (i * pi) / 4),
            32 * Math.sin(pi / 8 + (i * pi) / 4),
          )
        c.closePath()
        c.fill()
        c.stroke()
      } else if (kind !== "station") {
        c.fillRect(-256, -32, 512, 64)
        c.strokeRect(-253, -30, 506, 60)
      }
      c.fillStyle = kind === 'station' ? '#4c4a47' : 'white'
      c.font = stop ? 'bold 17px sans-serif' : 'bold 45px sans-serif'
      c.fillText(text, 0, 1, stop ? 51 : 490)
      c.restore()
    }
    for (const s of kind !== 'street' ? [1] : [1, -1]) {
      const u = Math.cos(a) * s,
        v = Math.sin(a) * s
      for (const [i, j] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1],
      ]) {
        points.push(
          x + u * (i - 0.5) * w + offset * v,
          y + (j - 0.5) * h,
          z - v * (i - 0.5) * w + offset * u,
        )
        uv.push(
          (256 + (i - 0.5) * (stop ? 64 : 510)) / 1024,
          1 - (row * 64 + 1 + (1 - j) * 62) / 1024,
        )
      }
    }
  }
  for (const [x, z, street, cross, tee] of junctions) {
    for (let i = 0; i < 4; i++) {
      if (tee && i === 2) continue
      const a = (i * pi) / 2,
        u = Math.sin(a),
        v = Math.cos(a)
      const X = x - 10 * u + 9 * v,
        Z = z - 10 * v - 9 * u,
        y = ground(X, Z)
      label(
        X - 3 * v,
        y + 5.68,
        Z + 3 * u,
        a,
        i % 2 ? street : cross,
        3.7,
        0.57,
      )
      for (let j = 0; j < 3; j++)
        lights.push([
          X - 6.45 * v + 0.16 * u,
          y + 5.86 - j * 0.435,
          Z + 6.45 * u + 0.16 * v,
          a,
          i % 2,
          j,
        ])
    }
  }
  for (const [x, z, a] of stops) {
    const y = ground(x, z) + 2.47
    label(x, y, z, a, 'STOP', .9, .9, 'stop', .054)
    label(x, y, z, a + pi, '', .9, .9, 'back', -.044)
  }
  for (const { x, z, a, name, width, height } of blades) {
    const offset = .057 + width / 2
    label(x + offset * Math.cos(a), ground(x, z) + height, z - offset * Math.sin(a),
      a, name, width, .2, 'street', .014)
  }
  label(278.83, ground(279,-408)+4.89, -408.06, pi, 'FIRE STATION NO. 34', 11.4, .89, 'station')
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  scene.add(
    new T.Mesh(
      g,
      new T.MeshBasicMaterial({ map, alphaTest: 0.45 }),
    ),
  )
  const bulbs = new T.InstancedMesh(
    new T.CircleGeometry(0.164, 16),
    new T.MeshBasicMaterial({ toneMapped: false }),
    lights.length,
  )
  const m = new T.Matrix4(),
    color = new T.Color()
  lights.forEach(([x, y, z, a], k) =>
    bulbs.setMatrixAt(k, m.makeRotationY(a).setPosition(x, y, z)),
  )
  scene.add(bulbs)
  let last = -1
  return (now) => {
    const t = Math.floor(now / 1000) % 48
    if (t === last) return
    last = t
    lights.forEach(([, , , , axis, j], k) =>
      bulbs.setColorAt(
        k,
        color.set(
          phase(t, axis) === j
            ? ['#ff3021', '#ffbd00', '#12ff83'][j]
            : '#242829',
        ),
      ),
    )
    bulbs.instanceColor.needsUpdate = true
  }
}
