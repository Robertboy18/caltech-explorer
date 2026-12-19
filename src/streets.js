import * as T from 'three'
import { fillLots } from './parking'
const pi = Math.PI
// Simulator coordinates from the road network. Mast offsets and the
// alternating phases are illustrative, independent of actual signal timing.
export const junctions = [
  [-246, 197.7, 'Wilson Ave', 'California Blvd'],
  [370.9, 199.8, 'Hill Ave', 'California Blvd'],
  [-250.7, -360.3, 'Wilson Ave', 'Del Mar Blvd'],
  [367.4, -458.8, 'Hill Ave', 'Del Mar Blvd'],
  [-60.2, -362, 'Michigan Ave', 'Del Mar Blvd'],
  [82.6, 199.4, 'Arden Rd', 'California Blvd', true],
  [-44.5, 199, 'Athletics', 'California Blvd', true],
]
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

// Wilson at California already has surveyed road edges in the Wilson layer.
export function crossingPaint(c, includeHolliston = true) {
  c.save()
  c.fillStyle = '#fcf7e6'
  for (const [x, z, , , tee] of junctions.slice(1)) {
    c.save()
    c.translate(x, z)
    if (z < -420) c.rotate(-0.31)
    for (let i = 0; i < 4; i++) {
      if (!tee || i !== 2) {
        const width = i % 2 ? 6 : tee ? 4 : 5.5
        for (let a = 0.4; a < width; a += 1.48) {
          c.fillRect(a, 9.1, 0.68, 3.15)
          c.fillRect(-a - 0.68, 9.1, 0.68, 3.15)
        }
        c.fillRect(0.22, 13.3, width - 0.2, 0.42)
      }
      c.rotate(Math.PI / 2)
    }
    c.restore()
  }
  if (includeHolliston) hollistonPaint(c)
  c.restore()
}
export function hollistonPaint(c){
  c.save()
  c.fillStyle='#fcf7e6'
  for(let i=0;i<7;i++){
    c.fillRect(223.05+i*1.26,-25.8,.62,2.95)
    c.fillRect(236.65,-18.57+i*1.26,2.95,.62)
  }
  c.fillRect(223,-27.25,4.1,.42)
  c.fillRect(240.6,-18.65,.42,4.1)
  c.restore()
}

const streetKinds = new Set(['residential','service','tertiary','secondary','unclassified'])
export const isStreet = kind => streetKinds.has(kind)

// Build one mask so adjoining road segments never get curbs across junctions.
// The campus plan replaces the less precise street centerlines where available.
export function roadDistance({ paths, surfaces }) {
  const canvas = document.createElement('canvas')
  const w = canvas.width = 3000, h = canvas.height = 3400
  const ctx = canvas.getContext('2d')
  ctx.setTransform(2,0,0,2,1400,1900)
  ctx.lineCap = ctx.lineJoin = 'round'
  for (const [points,width,kind] of paths) {
    if (!isStreet(kind)) continue
    ctx.beginPath()
    for (const [x,z] of points) ctx.lineTo(x,z)
    ctx.lineWidth = width
    ctx.stroke()
  }
  // Keep dashed lines only on streets outside the detailed campus plan.
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  ctx.strokeStyle = '#ffe6aa'
  ctx.lineWidth = .38
  ctx.setLineDash([4,5])
  for (const [points,width,kind] of paths) {
    if (!isStreet(kind) || width < 9) continue
    ctx.beginPath()
    for (const [x,z] of points) ctx.lineTo(x,z)
    ctx.stroke()
  }
  ctx.restore()
  ctx.clearRect(-239,-361,532,552)
  ctx.clearRect(-237,217,250,345)
  for (const road of [false,true]) {
    ctx.globalCompositeOperation = road ? 'source-over' : 'destination-out'
    for (const [kind,...rings] of surfaces) {
      if ((kind==='Road') !== road) continue
      ctx.beginPath()
      for (const ring of rings) {
        ring.forEach(([x,z],i) => i ? ctx.lineTo(x,z) : ctx.moveTo(x,z))
        ctx.closePath()
      }
      ctx.fill('evenodd')
    }
  }
  // Alpha holds road coverage. Red holds only intentional paint.
  // Wilson and Holliston have separate higher-resolution decals.
  ctx.globalCompositeOperation = 'source-atop'
  crossingPaint(ctx, false)
  // Union parking with streets so entrances have no intervening curb.
  // Blue identifies lot asphalt without confusing it with lane markings.
  ctx.globalCompositeOperation = 'destination-over'
  fillLots(ctx, '#0000ff', surfaces)
  const mask = ctx.getImageData(0,0,w,h).data
  const distances = edgeDistances(mask,w)
  refineCurbs(distances,w,surfaces)
  const pixels = new Uint8Array(2*w*h)
  for (let i=0;i<distances.length;i++) {
    pixels[2*i] = distances[i]
    // Keep asphalt between lot and paint values for seamless interpolation.
    pixels[2*i+1] = mask[4*i+2] > mask[4*i] ? 0 : 128+(mask[4*i]>>1)
  }
  const map = new T.DataTexture(pixels,w,h,T.RGFormat)
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// Use the plan's vector edges where they agree with the merged asphalt mask.
// Compositing partially covered pixels otherwise makes long diagonals ripple.
// Road outlines and median holes both have asphalt on the right in plan space.
export function refineCurbs(distances,w,surfaces) {
  for (const [kind,...rings] of surfaces) {
    if (kind !== 'Road') continue
    for (const ring of rings) {
      let [a,b] = ring.at(-1)
      for (const [x,z] of ring) {
        const dx=x-a, dz=z-b, length=Math.hypot(dx,dz)
        if (length) {
          const u=dx/length, v=dz/length
          for (let j=Math.floor(2*Math.min(b,z))-2;j<=2*Math.max(b,z)+2;j++)
            for (let i=Math.floor(2*Math.min(a,x))-2;i<=2*Math.max(a,x)+2;i++) {
              const X=(i+.5)/2-a, Z=(j+.5)/2-b
              const t=X*u+Z*v, d=Z*u-X*v
              if (t<0 || t>length || Math.abs(d)>.9) continue
              const k=(j+1900)*w+i+1400
              const value=128+Math.round(127*d)
              // Skip internal joins, parking entrances and crossing streets.
              if (Math.abs(distances[k]-value)<36) distances[k]=value
            }
        }
        a=x
        b=z
      }
    }
  }
}

// Integrate subpixel coverage across the dominant axis, then project onto
// the edge normal. One metre either side of the edge maps to 128 +/- 127.
export function edgeDistances(mask,w, narrow = false) {
  const pixels = new Uint8Array(mask.length/4).fill(255)
  const row = 4*w
  for (let i=2*row+11; i<mask.length-2*row-8; i+=4) {
    const dx = 2*(mask[i+4]-mask[i-4])+mask[i+8]-mask[i-8]
    const dz = 2*(mask[i+row]-mask[i-row])+mask[i+2*row]-mask[i-2*row]
    const k = i>>2
    if (!dx && !dz) {
      pixels[k] = mask[i]>127 ? 1 : 255
      continue
    }
    const step = Math.abs(dx)>Math.abs(dz) ? 4 : row
    // A narrow planting strip can have another boundary within a metre.
    // Use a shorter stencil and interpolate coverage at its tip.
    if (narrow) {
      const side = step === row ? 4 : row
      const sum = j => mask[j-step]+mask[j]+mask[j+step]
      const a = sum(i-side), b = sum(i+side)
      const local = (a+2*sum(i)+b)/4
      const d = (1.5-local/255)*.5/Math.hypot(1,(b-a)/510)
      pixels[k] = Math.round(128+127*d)
      continue
    }
    // A single pixel difference saturates on diagonals. Integrate three
    // parallel scan lines to get the slope independently of pixel phase.
    const along = step === row ? 4 : row
    const span = j => mask[j-2*step]+mask[j-step]+mask[j]+mask[j+step]+mask[j+2*step]
    const middle = span(i), a = span(i-along), b = span(i+along)
    const slope = (b-a)/510
    const coverage = Math.abs(a+b-2*middle)<120 ? (a+b+2*middle)/4 : middle
    const metres = (2.5-coverage/255)*.5/Math.hypot(1,slope)
    // Near tight bends a five-sample span can cross both edges. Coverage
    // at the center still determines which side of the curb this point is on.
    const distance = Math.round(127*Math.max(-1,Math.min(1,metres)))
    pixels[k] = 128+(mask[i]>127 ? Math.min(distance,-1) : Math.max(distance,1))
  }
  return pixels
}

// Sample planting coverage before the terrain gets grain and tree shadows.
// Paving is warm (G-R around -16), planted areas range from +22 to +42.
export function plantingDistance(ctx) {
  const w = ctx.canvas.width
  const mask = ctx.getImageData(0,0,w,w).data
  for (let i=0; i<mask.length; i+=4) {
    mask[i+3] = Math.round(255*Math.max(0, Math.min(1,(mask[i+1]-mask[i]+16)/40)))
  }
  const map = new T.DataTexture(edgeDistances(mask,w,true),w,w,T.RedFormat)
  map.flipY = true
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
