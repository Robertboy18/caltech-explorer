import { arch } from './labCourt'

// Olive Walk. The setbacks and court edges follow campus.json. Column spacing,
// vaults and portal mouldings are estimated from the supplied street views and
// https://filming.caltech.edu/photos/outdoor-spaces-at-caltech/breezeways-and-walkways
const west = 203.53, east = 230.83, front = 104.96, back = 111.18
const pitch = (east - west) / 8
const plaster = '#f6eedb', limestone = '#dac9ac', shade = '#ae987c'
const iron = '#292825', tile = '#9e5031', wood = '#553525'
export const houses = {
  '057': { name: 'FLEMING', center: 199.14, face: 104.06, side: -1 },
  '059': { name: 'RICKETTS', center: 235.1, face: 104.25, side: 1 },
}
// Side openings connect the two vestibules to the passage under the vaults.
// These estimated limits also keep the rear of each house closed.
const opening = [105.65, 108.35]
const rows = [front + .6, back - .6]

export function southLawn(x, z) {
  return (x > 178 && x < 256 && z > 97 && z < 109) ||
    (x > 203.4 && x < 231 && z >= 109 && z < 133.3)
}

export function southPassage(o, x, z, y) {
  const house = houses[o.code]
  if (!house || z > 111.25) return false
  const height = y - o.base
  if (o.code === '059' && x > west && x < east) {
    if (height >= 4.8) return false
    const offset = Math.abs(x - west - pitch * Math.round((x - west) / pitch))
    const atRow = rows.some(row => Math.abs(z - row) < .59)
    return !atRow || (offset > .25 &&
      (pitch / 2 - offset) ** 2 + Math.max(0, height - 2.95) ** 2 < (pitch / 2 - .21) ** 2)
  }
  if (o.code === '057' && x < 178.14) {
    return height < 3.98 && z < 108.25 &&
      (z > 105.61 || Math.abs(x-173.3) < 1.34)
  }
  const left = house.side < 0 ? 178.13 : 239.37
  const right = house.side < 0 ? 194.75 : 256.18
  if (x >= left && x <= right) return z < 108.25 && height < 3.3
  const u = (x - house.center) * house.side
  const d = z - house.face
  if (u < -3.9)
    return z > opening[0] && z < opening[1] && height < 3.25
  return height < 3.98 && d < 4.6 &&
    (Math.abs(u) < 1.34 || (u > -3.9 && u < 4.5 && d > .65))
}

// The two column lines project beyond the mapped upper-storey footprint.
const porticoDepth = 3.17
export function porticoPost(x,z,pad) {
  if (z < 104 || z > 106.5 || x < 177 || x > 257) return false
  const fleming = x < 216
  const left = fleming ? 178.13 : 239.37
  const pitch = ((fleming ? 194.75 : 256.18) - left)/5
  const i = Math.round((x-left)/pitch)
  return i >= (fleming ? 1 : 0) && i <= 5 &&
    Math.abs(z - ((fleming ? 108.32 : 108.33)-porticoDepth)) < pad+.24 &&
    Math.abs(x-left-i*pitch) < pad+.24
}

function column(b, x, y, z, h, ornate) {
  b.box(x, y - .24, z, .54, .72, .54, limestone)
  b.cyl(x, y + .17, z, .24, .14, shade)
  b.cyl(x, y + h / 2, z, .17, h - .37, limestone)
  b.cyl(x, y + h - .32, z, .2, .09, shade)
  b.cyl(x, y + h - .19, z, .24, .22, limestone)
  if (ornate)
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4
      b.box(x + .23 * Math.sin(a), y + h - .19, z + .23 * Math.cos(a),
        .09, .22, .09, plaster, a, 0, .4)
    }
  b.box(x, y + h - .045, z, .6, .11, .6, limestone)
}

function windowBay(b, x, y, z, direction = -1, h = 1.64) {
  southWindow((u,v,w,H,d,D,color)=>b.box(u,v,z+direction*d,w,H,D,color),x,y,h)
}

// The same two-by-four casement on the portals, courtyard returns and wings.
export function southWindow(box, u, v, h = 1.64) {
  const panel = (dx, dy, w, height, d, color) =>
    box(u+dx, v+dy, w, height, d, .07, color)
  panel(0, 0, 1.08, h + .22, .04, limestone)
  panel(0, 0, .83, h, .085, iron)
  panel(0, 0, .71, h - .12, .13, '#374955')
  panel(0, 0, .04, h, .17, iron)
  for (let i = -1; i <= 1; i++) panel(0, i * h / 4, .78, .04, .17, iron)
}

function lantern(b, x, y, z) {
  b.cyl(x, y, z, .116, .42, '#ffedc3')
  for (const s of [-1, 1]) {
    b.cyl(x, y + s * .225, z, .16, .053, iron)
    b.box(x + s * .115, y, z, .026, .43, .055, iron)
  }
  b.cyl(x, y + .3, z, .079, .11, iron)
  b.cyl(x, y + .4, z, .02, .16, iron)
}

function surround(box, s, signed = false) {
    for (let j = 0; j < 3; j++) {
      const r = 1.38 + j * .15
      box(s * r, 1.78, -.1, .14, 4.55 + .28 * j, .24 + .08 * j, j === 1 ? shade : limestone)
      box(0, 4 + j * .14, -.1, 2 * r, .14, .24 + .08 * j, j === 1 ? shade : limestone)
    }
    box(s * 1.58, .18, -.14, .54, .7, .43, limestone)
    box(s * 1.52, 4.55, -.16, .73, .16, .48, limestone)
    // Continue the pediment over the unmarked exits.
    for (let i = signed ? 0 : -4; i < 10; i++) {
      const a = .29 + i * .064
      box(s * 2.23 * Math.sin(a), 3.02 + 2.43 * Math.cos(a), -.18,
        .18, .26, .42, limestone, -s * a)
      box(s * 2.23 * Math.sin(a), 3.19 + 2.43 * Math.cos(a), -.21,
        .18, .08, .51, plaster, -s * a)
    }
}

// Return the colonnade through the northwest corner to Orange Walk.
// Only the two street faces have mouldings. There is no door or nameplate.
function corner(b, y) {
  const box = (u,v,d,w,h,t,c,a=0) => b.box(173.3+u,y+v,104.92+d,w,h,t,c,0,a)
  const side = (u,v,d,w,h,t,c,a=0) => b.box(168.42+d,y+v,106.67-u,w,h,t,c,Math.PI/2,a)
  box(0,5.95,.31,9.76,3.94,.62,plaster)
  box(0,4.06,1.66,9.76,.16,3.46,limestone)
  box(0,1.6,3.47,9.76,5.1,.26,plaster)
  box(0,6.39,-.06,9.76,.1,.17,limestone)
  side(0,5.95,.28,3.55,3.94,.56,plaster)
  for(const sign of [-1,1]){
    box(sign*3.11,1.49,.31,3.54,4.98,.62,plaster)
    side(sign*1.55,1.49,.28,.42,4.98,.56,plaster)
    surround(box,sign)
    surround(side,sign)
    lantern(b,173.3+sign*2.6,y+2.65,104.56)
    windowBay(b,173.3+sign*3.35,y+6.35,104.92)
  }
  for(let i=0;i<8;i++) box(-4.2+i*1.2,3.84,1.94,.17,.22,2.92,wood)
}

function portal(b, o, house) {
  const { center: x, face: z, side } = house
  const y = o.base
  const box = (u, v, d, w, h, t, color, angle = 0) =>
    b.box(x + u, y + v, z + d, w, h, t, color, 0, angle)
  box(0, 5.95, .32, 8.8, 3.94, .64, plaster)
  box(0, 4.08, 2.56, 8.8, .2, 4.2, limestone)
  box(0, 1.6, 4.75, 8.8, 5.2, .3, '#78604b')
  const jamb = (start, end, bottom, top) =>
    box(-side * 4.16, (bottom + top) / 2, (start + end) / 2 - z,
      .45, top - bottom, end - start, plaster)
  jamb(z, opening[0], -1, 4.2)
  jamb(opening[1], back + .06, -1, 4.2)
  jamb(opening[0], opening[1], 3.25, 4.2)
  box(0, -.035, .05, 2.91, .16, .81, limestone)
  box(0, 1.27, 4.55, 2.24, 3.16, .15, iron)
  for (const s of [-1, 1]) {
    box(s * 2.87, 1.48, .32, 3.06, 5, .64, plaster)
    box(s * .53, 1.29, 4.42, 1.02, 3.04, .14, wood)
    for (const v of [.64, 2]) box(s * .53, v, 4.33, .79, 1.02, .08, '#412719')
    box(s * .12, 1.1, 4.25, .04, .39, .08, '#ceac68')
    surround(box, s, true)
    box(s * 2.61, 2.42, -.21, .06, .6, .07, iron)
    box(s * 2.61, 2.21, -.22, .07, .07, .44, iron)
    lantern(b, x + s * 2.61, y + 2.68, z - .41)
  }
  box(0, 4.99, -.26, 1.13, 1.14, .39, limestone)
  box(0, 6.39, -.06, 8.85, .1, .17, limestone)
  windowBay(b, x, y + 6.95, z, -1, .78)
}

function breezeway(b, o) {
  const y = o.base
  for (const s of [-1, 1]) {
    const z = s < 0 ? front : back
    const pos = (x, h, d) => [x, y + h, z + s * d]
    b.box((west + east) / 2, y + 6.4, z - s * .29, east - west, 3.2, .58, plaster)
    b.box((west + east) / 2, y + 5.67, z, east - west, .12, .21, limestone)
    for (let i = 0; i <= 8; i++) {
      const x = west + i * pitch
      if (i && i < 8)
        for (const d of [.29, .92]) column(b, x, y, z - s * d, 2.95, true)
      b.box(x, y + 3.875, z - s * .56, .43, 1.85, 1.12, plaster)
      if (i === 8) continue
      arch(b, pos, x + pitch / 2, 2.95, pitch / 2 - .21, y + 4.8, 1.12)
      if (i % 2 === 0) windowBay(b, x + pitch / 2, y + 6.6, z, s)
    }
  }
  // A single ridge covers both faces of the Student Activities Center arcade.
  // The wall caps reach 8 m, above the footprint deck at the eaves.
  const ridge=(front+back)/2
  for(const edge of [front-.52,back+.52]){
    const run=Math.abs(ridge-edge)
    b.box((west+east)/2,y+8.53,(ridge+edge)/2,east-west+.34,.17,
      Math.hypot(run,.96),tile,0,0,Math.sign(edge-ridge)*Math.atan2(.96,run))
  }
  b.box((west+east)/2,y+9.08,ridge,east-west+.42,.17,.31,tile)
  for(const x of [west,east]){
    const point=(z,h)=>[x,y+h,z]
    b.quad(point(front,7.8),point(back,7.8),point(ridge,9),point(ridge,9),tile)
  }
  // Barrel vaults run from the front arches through to the garden.
  for (let i = 0; i < 8; i++) {
    const x = west + (i + .5) * pitch
    const point = (j, z) => [x + pitch / 2 * Math.cos(j * Math.PI / 16),
      y + 2.95 + 1.64 * Math.sin(j * Math.PI / 16), z]
    for (let j = 0; j < 16; j++)
      b.quad(point(j, front + 1.11), point(j + 1, front + 1.11),
        point(j + 1, back - 1.11), point(j, back - 1.11), '#e3d4bb')
    if (i % 2) {
      b.cyl(x, y + 4.28, 108, .022, .71, iron)
      lantern(b, x, y + 3.59, 108)
    }
  }
}

// Replace only the Olive Walk elevations. Retain the surveyed side walls,
// courtyard wings and upper roof polygons.
export function southFront(b, o, x, z, X, Z) {
  const house = houses[o.code]
  if (!house) return false
  if (Math.max(z, Z) > 111.25) {
    // The garden has solid residential wings on its other three sides.
    const across = Math.abs(z - 133.28) < .1 && X < 204 && x > 230
    const along = (Math.abs(x - west) < .2 && Z < 105) ||
      (Math.abs(x - east) < .1 && Z > 137 && z < 112)
    if (!across && !along) return false
    const length = Math.hypot(X - x, Z - z)
    const n = Math.round(length / 3.5)
    const a = Math.atan2(z - Z, X - x)
    const panel = (u, v, d, w, h, color) =>
      b.box(x + u * Math.cos(a) + d * Math.sin(a), o.base + v,
        z - u * Math.sin(a) + d * Math.cos(a), w, h, .14, color, a)
    const cut = along && o.code === '057'
    if (cut) {
      // This wall runs north, ending at the Fleming side of the arcade.
      const solid = z - opening[1]
      panel(solid / 2, 3, 0, solid, 10, plaster)
      panel((solid + length) / 2, 5.625, 0, length - solid, 4.75, plaster)
    } else panel(length / 2, 3, 0, length, 10, plaster)
    panel(length / 2, 7.88, .15, length, .24, tile)
    for (let i = 0; i < n; i++) {
      const u = (i + .5) * length / n
      for (const v of [1.95, 5.89]) {
        if (cut && v < 2 && z - u < opening[1] + .7) continue
        if (v < 2 && i === Math.floor(n / 2)) {
          panel(u, 1.38, .15, 2.05, 3.6, limestone)
          panel(u, 1.35, .24, 1.7, 3.2, '#79392c')
          panel(u, 1.35, .32, .06, 3.2, wood)
        } else {
          southWindow((U,V,w,H,d,D,color)=>
            b.box(x+U*Math.cos(a)+(d+.07)*Math.sin(a),o.base+V,
              z-U*Math.sin(a)+(d+.07)*Math.cos(a),w,H,D,color,a),u,v)
        }
      }
    }
    return true
  }
  const y = o.base
  if (o.code === '057') {
    if (Math.abs(x-178.13)<.02 && X<169) {
      corner(b,y)
      b.box(173.3,y+7.86,104.7,9.9,.22,1.18,limestone)
      b.box(173.3,y+8.04,106.29,10,.16,4.6,tile,0,0,-.18)
      return true
    }
    if (Math.abs(X-x)<1 && x<179) return true
  }
  if (Math.abs(X - x) < 1) {
    if (Math.abs(x - west) < .1) return true
    if (Math.abs(x - house.center) < 5) {
      b.box(x, y + 6, (z + Z) / 2, .15, 4, Math.abs(Z - z), plaster)
      return true
    }
    return false
  }
  const len = Math.abs(X - x), mid = (x + X) / 2
  if (len > 25 && z > 110) return true
  if (len > 25) { breezeway(b, o); return true }
  else if (Math.abs(mid - house.center) < 1) portal(b, o, house)
  else {
    const wall = len > 12 ? z + 2.7 : z
    b.box(mid, y + 3, wall + .13, len, 10, .26, plaster)
    if (len > 12) {
      b.box(mid, y + 5.92, z + .13, len, 4.1, .26, plaster)
      b.box(mid, y + 3.96, z + 1.4, len, .14, 2.8, limestone)
      if (o.code !== '057') b.box(mid + house.side * (len / 2 - .08), y + 1.9, z + 1.33, .16, 5, 2.75, plaster)
    }
    const n = Math.round(len / 3.4)
    for (let j = 0; j < n; j++) {
      const u = X + (j + .5) * len / n
      windowBay(b, u, y + 6.36, z)
      windowBay(b, u, y + 1.94, wall)
    }
    if (len > 12) {
      for (let j = house.side < 0 ? 1 : 0; j <= n; j++) column(b, X + j * len / n, y, wall - porticoDepth, 3.22, false)
      b.box(mid, y + 3.27, wall - porticoDepth, len + .2, .22, .29, wood)
      b.box(mid, y + 3.65, wall - 1.82, len + .3, .15, 4.01, tile, 0, 0, -.17)
      for (let j = 0; j < len; j += .23)
        b.box(X + j, y + 3.73, wall - 1.82, .1, .08, 4.04, '#bb6841', 0, 0, -.17)
    }
  }
  b.box(mid, y + 7.86, z - .22, len + .22, .22, 1.18, limestone)
  b.box(mid, y + 8.04, z + 1.37, len + .36, .16, 4.6, tile, 0, 0, -.18)
  return true
}
