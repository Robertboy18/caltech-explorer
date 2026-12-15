import { arch } from './labCourt'

// Runs terminate at the mapped corners of Crellin, Parsons-Gates, Dabney,
// Bridge and Linde. Depth and beam spacing are estimated from the photos.
// [west, east, outer face, direction toward lawn, bays, floor datum]
// The last run turns down North Mudd's east elevation, swapping x and z.
const runs = [
  [-103.55, -46.65, 59.25, 1, 14, 1.25],
  // East return from the north walk to the long gallery facing the lawn.
  [59.25, 77.72, -100.4, 1, 5, 1.25, true],
  [-18.35, 5.8, 60.05, 1, 6, 1.12],
  [-104.53, -47.8, 123.8, -1, 14, 1.16],
  [-47.8, -17.1, 123.8, -1, 9, 1.16],
  [-17.1, 3.25, 123.8, -1, 5, 1.16],
  [-162.05, -142.32, 110.32, -1, 5, .86],
  [110.66, 127.4, -157.764, 1, 4, .86, true],
]
const depth = 3.8, spring = 2.47, ceiling = 4.55
const wall = '#efe1c9', trim = '#d2bb99', wood = '#50311f'

export function hallBarrier(X, Z, h, pad) {
  if (X < -164 || X > 27 || Z < 54 || Z > 129) return false
  if ((X + 12) ** 2 + (Z - 91.75) ** 2 < (pad + .13) ** 2) return h < 13.7
  if (h > 5.7 || (Z > 79 && Z < 109)) return false
  for (const [left, right, face, sign, n, , turn] of runs) {
    const x = turn ? Z : X, z = turn ? X : Z
    const d = (face - z) * sign
    if (x < left - pad || x > right + pad || d < -pad || d > depth + pad) continue
    if (h >= ceiling) return true
    if (d > .68 + pad) continue
    const pitch = (right - left) / n
    const u = Math.abs((x - left) % pitch - pitch / 2)
    if ((u + pad) ** 2 + Math.max(0, h - spring) ** 2 >= (pitch / 2 - .38) ** 2)
      return true
  }
  return false
}

export function hallArcades(b) {
  for (const [left, right, face, sign, n, y, turn] of runs) {
    const pos = (x, v, d) => turn ? [face + sign * d, y + v, x] : [x, y + v, face + sign * d]
    const box = (x, v, d, w, h, t, color) =>
      b.box(...pos(x, v, d), turn ? t : w, h, turn ? w : t, color)
    const length = right - left, mid = (left + right) / 2, pitch = length / n
    box(mid, ceiling + .13, -depth / 2, length, .26, depth, '#dfc399')
    box(mid, 4.94, -depth / 2, length, .32, depth, wall)
    box(mid, 5.14, -depth / 2, length + .08, .11, depth + .2, trim)
    if (face === 110.32) {
      // Ivy trails dip over the piers, leaving the arches open.
      for(let j=0;j<90;j++){
        const t=j/90, drop=.65+.54*Math.cos(t*n*2*Math.PI)
        for(let k=0;k<3+drop*4;k++){
          const r=Math.sin(j*45+k*13)
          b.box(...pos(left+t*length+.07*r,5.12-k*.19+.075*r,.12+.05*r),.33,.31,.24,
            r>.45?'#57713c':r<-.4?'#294830':'#406033',r,.6*r,.2)
        }
      }
    }
    for (let i = 0; i <= n; i++) {
      const x = left + i * pitch
      box(x, 1.48, -.34, .76, 6.14, .68, wall)
      box(x, spring - .06, -.34, .88, .14, .81, trim)
      if (i === n) break
      arch(b, pos, x + pitch / 2, spring, pitch / 2 - .38, y + ceiling, .68)
      for (let j = 0; j < 4; j++)
        box(x + (j + .5) * pitch / 4, ceiling - .13, -2.21, .18, .3, 3.18, wood)
    }
  }
}
