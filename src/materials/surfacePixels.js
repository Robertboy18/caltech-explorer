// Pure rasterization shared by the worker and its synchronous fallback.
import { fillLots } from '../world/grounds/parking'
import { hillPaint } from '../world/grounds/hillCrossing'
// Simulator coordinates from the road network. Mast offsets and the
// alternating phases are illustrative, independent of actual signal timing.
export const junctions = [
  [-246, 197.7, 'Wilson Ave', 'California Blvd'],
  [370.9, 199.8, 'Hill Ave', 'California Blvd'],
  [-250.7, -360.3, 'Wilson Ave', 'Del Mar Blvd'],
  [367.4, -458.8, 'Hill Ave', 'Del Mar Blvd'],
  [-60.2, -362, 'Michigan Ave', 'Del Mar Blvd'],
  [82.6, 199.4, 'Arden Rd', 'California Blvd', true],
  // The two surveyed intersections at Hill and Cahill are drawn separately.
]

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
  hillPaint(c)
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
export function roadCoverage({ paths, surfaces }, canvas) {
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
  return ctx.getImageData(0,0,w,h).data
}

export function roadPixels(mask, surfaces) {
  const w = 3000, h = 3400
  const distances = edgeDistances(mask,w)
  refineCurbs(distances,w,surfaces)
  const pixels = new Uint8Array(2*w*h)
  for (let i=0;i<distances.length;i++) {
    pixels[2*i] = distances[i]
    // Keep asphalt between lot and paint values for seamless interpolation.
    pixels[2*i+1] = mask[4*i+2] > mask[4*i] ? 0 : 128+(mask[4*i]>>1)
  }
  return pixels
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
export function edgeDistances(mask,w, narrow = false, stride = 4) {
  const pixels = new Uint8Array(mask.length/stride).fill(255)
  const row = stride*w
  for (let i=2*row+3*stride-1; i<mask.length-2*row-2*stride; i+=stride) {
    const dx = 2*(mask[i+stride]-mask[i-stride])+mask[i+2*stride]-mask[i-2*stride]
    const dz = 2*(mask[i+row]-mask[i-row])+mask[i+2*row]-mask[i-2*row]
    const k = stride === 1 ? i : i>>2
    if (!dx && !dz) {
      pixels[k] = mask[i]>127 ? 1 : 255
      continue
    }
    const step = Math.abs(dx)>Math.abs(dz) ? stride : row
    // A narrow planting strip can have another boundary within a metre.
    // Use a shorter stencil and interpolate coverage at its tip.
    if (narrow) {
      const side = step === row ? stride : row
      const sum = j => mask[j-step]+mask[j]+mask[j+step]
      const a = sum(i-side), b = sum(i+side)
      const local = (a+2*sum(i)+b)/4
      const d = (1.5-local/255)*.5/Math.hypot(1,(b-a)/510)
      pixels[k] = Math.round(128+127*d)
      continue
    }
    // A single pixel difference saturates on diagonals. Integrate three
    // parallel scan lines to get the slope independently of pixel phase.
    const along = step === row ? stride : row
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
export function plantingCoverage(ctx) {
  const w = ctx.canvas.width
  const mask = ctx.getImageData(0,0,w,w).data
  const coverage = new Uint8Array(w*w)
  for (let i=0; i<mask.length; i+=4) {
    coverage[i>>2] = Math.round(255*Math.max(0, Math.min(1,(mask[i+1]-mask[i]+16)/40)))
  }
  return coverage
}
