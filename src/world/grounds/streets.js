import * as T from 'three'
import { dimAtNight } from '../../engine/lighting'
import { crossingPosts, crossingLights } from './crossingSignals'
import { tennisStop, stopSolids } from '../athletics/tennisVerge'
import { junctions } from '../../materials/surfacePixels'
export { junctions, crossingPaint, hollistonPaint, isStreet, refineCurbs, edgeDistances } from '../../materials/surfacePixels'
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
// A second, low blade on the northwest mast at Wilson and California, above
// the pedestrian signal. It runs north from the pole. Size and height are
// estimated from the photo at 9.6s; the panel is 3.59 times as wide as tall.
export const wilsonBlade = {
  x: junctions[0][0] - 10, z: junctions[0][1] - 9, a: pi / 2,
  width: 1.041, tall: .29, height: 3, edge: .085,
}
// A lamp farther off than this is about a pixel across. Estimated.
const lampSight = 200
export function phase(seconds, axis) {
  const t = (seconds + axis * 24) % 48
  return t < 19 ? 2 : t < 22 ? 1 : 0
}
// Wilson median. At bfudwF9ideA 78.5s the cycling sign is just
// beyond the dark standard. LA-B23 puts a lamp over the traffic lane
// at ~9.5 m. Post positions and arm profile are estimated.
const cyclePost = [-239.36, 87.49]
function medianPosts(b, ground, post) {
  const x=-242.61, z=86.01, y=ground(x,z), iron='#433936'
  b.contacts?.circle(x,z,.108,y-.1,y+9.32)
  b.cyl(x,y+4.51,z,.096,9.35,iron)
  b.cyl(x,y+.17,z,.142,.44,iron)
  b.box(x+2.39,y+9.06,z,4.94,.108,.113,iron,0,.062)
  b.box(x+4.64,y+9.14,z,1.02,.18,.45,iron)
  b.box(x+4.68,y+9.035,z,.81,.038,.376,'#e8dfc6')
  b.contacts?.box?.(x+2.39,z,4.94,.113,0,y+8.85,y+9.27)
  b.contacts?.box?.(x+4.64,z,1.02,.45,0,y+9.01,y+9.24)
  const [a,c]=cyclePost, h=ground(a,c)
  post(a,c,3.02,false)
  b.box(a,h+2.67,c+.048,.733,.733,.021,'#7d807b',0,pi/4)
  b.box(a,h+1.98,c+.048,.55,.254,.021,'#e5b420')
  // The center band is wider than the tips of the diamond.
  b.contacts?.box?.(a,c+.05,1.037,.026,0,h+2.41,h+2.93)
  b.contacts?.box?.(a,c+.05,.55,.026,0,h+1.85,h+3.19)
}
export function streetObjects(b, ground) {
  const iron = '#374044',
    pole = '#828984'
  const post = (x, z, h, signal = true) => {
    const y = ground(x, z)
    b.cyl(x, y + h / 2 - 0.12, z, signal ? 0.085 : 0.038, h + 0.24, pole)
    b.contacts?.circle(x, z, 0.085, y - 0.1, y + h)
  }
  medianPosts(b, ground, post)
  crossingPosts(b,ground)
  {
    const {x,z,top} = tennisStop
    b.cyl(x,ground(x,z)+(top-.1)/2,z,.037,top+.1,pole)
    if(b.contacts) stopSolids(ground,b.contacts.box,b.contacts.circle)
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
  const { x, z, a, width, tall, height, edge } = wilsonBlade
  const y = ground(x, z) + height
  b.box(x, y, z - edge - width / 2, width, tall, .018, '#13523d', a)
  b.contacts?.box?.(x, z - edge - width / 2, width, .018, a, y - tall / 2, y + tall / 2)
  // The square pedestrian head is dark in the west approach footage.
  // The mounting bars share the same clamp as the blade.
  // Keep the bracket tight to the sign. The bike approach rises by
  // eleven centimetres to the north over the width of the housing.
  const center = z - .715, lens = y - .471
  b.box(x, lens, center, .64, .535, .205, iron, a)
  b.box(x - .11, lens, center, .552, .461, .026, '#222426', a)
  const visor = '#394143'
  for (const side of [-1,1])
    b.box(x - .144, lens, center + side * .294, .038, .50, .092, visor, a)
  b.box(x - .153, lens + .24, center, .59, .022, .112, visor, a)
  b.box(x - .13, lens - .24, center, .59, .018, .059, '#6c655c', a)
  b.box(x, y - .177, z - .406, .735, .047, .056, pole, a)
  b.box(x, y - .764, z - .406, .735, .054, .063, iron, a)
  b.box(x, lens, center, .055, .544, .056, iron, a)
  b.contacts?.box?.(x - .052, center, .64, .314, a, lens - .268, lens + .268)
  b.contacts?.box?.(x, z - .406, .735, .063, a, y - .791, y - .737)
  // Straps above and below the lettering.
  for (const side of [-1, 1])
    b.box(x, y + side * .12, z - edge - .015, .11, .03, .036, pole, a)
}
function cycleWarning(c) {
  c.save()
  // Give the diamond tips a gutter within this 64-pixel row.
  c.scale(.84,.84)
  c.rotate(pi/4)
  c.fillStyle='#ffca20'
  c.fillRect(-24,-24,48,48)
  c.strokeStyle='#242122'
  c.lineWidth=1.16
  c.strokeRect(-22.5,-22.5,45,45)
  c.rotate(-pi/4)
  c.lineWidth=1.94
  for(const x of [-12,12]) {
    c.beginPath()
    c.arc(x,6,6.45,0,pi*2)
    c.stroke()
  }
  c.lineJoin='round'
  c.stroke(new Path2D('M-12 6 L-5 -4 L8 -4 L-1 6 Z M-6 -8 L-1 6 M-10 -8 H-3 M12 6 L6 -10 H12 V-8'))
  c.restore()
}
function blockLettering(c) {
  // Work in a 222.6 by 62 pixel panel, then widen it to the 510 pixels
  // sampled from the row so the letters keep their shape on the blade.
  c.scale(510 / 222.6, 1)
  c.textBaseline = 'alphabetic'
  c.font = 'bold 48px sans-serif'
  c.fillText('Wilson', -24.5, 17, 160)
  // Two short lines share the capital height of the name.
  c.font = 'bold 21px sans-serif'
  c.fillText('AVE', 86.8, -2, 40)
  c.fillText('500S', 86.8, 17, 40)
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
    const stop = kind === 'stop' || kind === 'back', cycle = kind === 'cycle'
    let row = rows.get(text)
    if (row === undefined) {
      row = rows.size
      rows.set(text, row)
      c.save()
      c.translate(256, 32 + 64 * row)
      c.fillStyle = kind === 'back' ? '#a4acad' : stop ? '#bf211d' : '#116047'
      c.strokeStyle = kind === 'back' ? '#858c8e' : '#fff'
      c.lineWidth = 2
      if (cycle) cycleWarning(c)
      else if (stop) {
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
        if (kind !== 'block') c.strokeRect(-253, -30, 506, 60)
      }
      c.fillStyle = kind === 'station' ? '#4c4a47' : 'white'
      c.font = stop ? 'bold 17px sans-serif' : 'bold 45px sans-serif'
      if (kind === 'hill') {
        c.scale(2.62,1)
        c.font='bold 41px sans-serif'
        c.fillText('HILL', -27, 1, 108)
        c.font='bold 23px sans-serif'
        c.fillText('AVE', 60, -3, 50)
      }
      else if (kind === 'block') blockLettering(c)
      else if (!cycle) c.fillText(text, 0, 1, stop ? 51 : 490)
      c.restore()
    }
    for (const s of kind === 'street' || kind === 'block' || kind === 'hill' ? [1, -1] : [1]) {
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
          (256 + (i - 0.5) * (stop || cycle ? 64 : 510)) / 1024,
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
  crossingLights(lights,ground,label)
  function stopSign(x,z,a,h=2.47,size=.9) {
    const y=ground(x,z)+h
    label(x, y, z, a, 'STOP', size, size, 'stop', .054)
    label(x, y, z, a + pi, '', size, size, 'back', -.044)
  }
  for (const [x,z,a] of stops) stopSign(x,z,a)
  stopSign(tennisStop.x,tennisStop.z,pi/2,tennisStop.y,tennisStop.size)
  for (const { x, z, a, name, width, height } of blades) {
    const offset = .057 + width / 2
    label(x + offset * Math.cos(a), ground(x, z) + height, z - offset * Math.sin(a),
      a, name, width, .2, 'street', .014)
  }
  const [sx,sz] = cyclePost
  label(sx,ground(sx,sz)+2.67,sz,0,'Wilson cycle crossing',1.14,1.105,'cycle',.064)
  label(278.83, ground(279,-408)+4.89, -408.06, pi, 'FIRE STATION NO. 34', 11.4, .89, 'station')
  const { x, z, a, width, tall, height, edge } = wilsonBlade
  label(x, ground(x, z) + height, z - edge - width / 2, a, 'Wilson 500S', width, tall, 'block', .014)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  scene.add(
    new T.Mesh(
      g,
      dimAtNight(
        new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 1 / 255, depthWrite: false }),
      ),
    ),
  )
  const bulbs = new T.InstancedMesh(
    new T.CircleGeometry(0.164, 16),
    new T.MeshBasicMaterial({ toneMapped: false }),
    lights.length,
  )
  const m = new T.Matrix4(),
    color = new T.Color()
  const size = new T.Vector3()
  lights.forEach(([x, y, z, a, , , radius=.164], k) => {
    size.setScalar(radius/.164)
    bulbs.setMatrixAt(k, m.makeRotationY(a).scale(size).setPosition(x, y, z))
  })
  scene.add(bulbs)
  const lamps = lights.map(([x, y, z, , , , radius = .164]) =>
    new T.Sphere(new T.Vector3(x, y, z), radius))
  const frustum = new T.Frustum(), projection = new T.Matrix4()
  function inView(view) {
    view.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      projection.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse))
    return lamps.some((lamp) =>
      lamp.center.distanceTo(view.position) < lampSight && frustum.intersectsSphere(lamp))
  }
  let last = -1
  // Returns true when lamps in `view` change, so that a still view is
  // repainted. Leave it out to hear of every change.
  return (now, view) => {
    const t = Math.floor(now / 1000) % 48
    const state = phase(t, 0) * 3 + phase(t, 1)
    if (state === last) return false
    last = state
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
    return !view || inView(view)
  }
}
