import { galleryAt, galleryClear, sideGallery } from './houseGalleries'
import { rickettsOpen, rickettsGallery } from './ricketts'
import { houses, portal, portalOpen } from './housePortals'
import { cloister, cloisterBack, underVault } from './cloister'
import { courtStairs, courtStairWall } from './courtStairs'
import { engrave } from '../broad/broadLettering'

// Olive Walk. The setbacks and court edges follow campus.json. Column spacing,
// vaults and portal mouldings are estimated from the supplied street views and
// https://filming.caltech.edu/photos/outdoor-spaces-at-caltech/breezeways-and-walkways
const west = 203.53, east = 230.83
const plaster = '#f6eedb', limestone = '#dac9ac', shade = '#ae987c'
const iron = '#292825', tile = '#9e5031', wood = '#553525'
export function southLawn(x, z) {
  return (x > 178 && x < 256 && z > 97 && z < 109) ||
    (x > 203.4 && x < 231 && z >= 109 && z < 133.3)
}

export const flemingPassage = { east:178.14, north:105.61, south:108.25, soffit:3.98 }

export function southPassage(o, x, z, y) {
  const house = houses[o.code]
  if (!house) return false
  const height = y - o.base
  if(o.code==='059' && x>256.18) return rickettsOpen(x,z,height)
  if (z > 111.25) return false
  if (o.code === '059' && x > west && x < east) return underVault(x, z, height)
  if (o.code === '057' && x < flemingPassage.east) {
    // The two apertures above the hedge have stone sills. The lane
    // continues west behind them, with no northbound exit.
    return height < flemingPassage.soffit && z > flemingPassage.north && z < flemingPassage.south
  }
  const gallery=galleryAt(o.code,x)
  if(gallery)return galleryClear(gallery,z,y)
  return portalOpen(house,x,z,height)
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
  box(u,v-h/2-.1,1.25,.107,.142,.312,'#d0bfa6')
  box(u,v+h/2+.112,1.19,.087,.093,.214,'#f4e8d1')
}

function surround(box, s) {
    for (let j = 0; j < 3; j++) {
      const r = 1.38 + j * .15
      box(s * r, 1.78, -.1, .14, 4.55 + .28 * j, .24 + .08 * j, j === 1 ? shade : limestone)
      if (s===1) box(0, 4 + j * .14, -.1, 2 * r, .14, .24 + .08 * j, j === 1 ? shade : limestone)
    }
    box(s * 1.58, .18, -.14, .54, .7, .43, limestone)
    box(s * 1.52, 4.55, -.16, .73, .16, .48, limestone)
    // Keep the existing pediment on the west opening.
    for (let i = -4; i < 10; i++) {
      const a = .29 + i * .064
      box(s * 2.23 * Math.sin(a), 3.02 + 2.43 * Math.cos(a), -.18,
        .18, .26, .42, limestone, -s * a)
      box(s * 2.23 * Math.sin(a), 3.19 + 2.43 * Math.cos(a), -.21,
        .18, .08, .51, plaster, -s * a)
    }
}

// Return the colonnade through the northwest corner to Orange Walk.
// Eastbound and westbound views agree on two high sills facing Olive
// Walk. Both see through into the gallery. Heights and trim are estimated.
function corner(b, y) {
  const box = (u,v,d,w,h,t,c,a=0) => b.box(173.3+u,y+v,104.92+d,w,h,t,c,0,a)
  const side = (u,v,d,w,h,t,c,a=0) => b.box(168.42+d,y+v,106.67-u,w,h,t,c,Math.PI/2,a)
  box(0,5.95,.31,9.76,3.94,.62,plaster)
  box(0,4.06,1.66,9.76,.16,3.46,limestone)
  const back=b.count
  box(0,1.6,3.47,9.76,5.1,.26,plaster)
  b.shade?.(back,(_,height)=>height>y+2 ? .102 : .309)
  box(0,5.19,-.06,9.76,.1,.17,limestone)
  for(const x of [170.36,173.3,176.24]) windowBay(b,x,y+6.35,104.92)
  // Build actual reveals so daylight and the view through each opening
  // match from either side. Leave the middle panel uninterrupted.
  const sill=1.13, head=3.04
  box(0,(sill-1)/2,.31,9.76,sill+1,.62,plaster)
  box(0,(3.98+head)/2,.31,9.76,3.98-head,.62,plaster)
  box(0,(sill+head)/2,.31,3.83,head-sill,.62,plaster)
  side(0,5.95,.28,3.55,3.94,.56,plaster)
  for(const sign of [-1,1]){
    const x=sign*2.525
    box(sign*4.0075,(sill+head)/2,.31,1.745,head-sill,.62,plaster)
    box(x,sill-.04,.16,2.13,.107,1.02,limestone)
    box(x,sill-.12,.16,1.93,.074,.936,shade)
    box(x,head+.18,-.068,1.83,.37,.177,limestone)
    box(x,head+.356,-.136,2.08,.094,.342,limestone)
    box(x,head+.418,-.146,2.16,.04,.375,plaster)
    for (const s of [-1,1]) {
      box(x+s*.753,(head+sill)/2,-.048,.285,head-sill,.133,limestone)
      for(let i=0;i<3;i++)
        box(x+s*.814,sill-.21-i*.084,-.105+i*.019,.385-i*.037,.084,.443-i*.061,
          i===1?shade:limestone)
    }
    side(sign*1.55,1.49,.28,.42,4.98,.56,plaster)
    surround(side,sign)
  }
  for(let i=0;i<8;i++) box(-4.2+i*1.2,3.84,1.94,.17,.22,2.92,wood)
}

// Replace only the Olive Walk elevations. Retain the surveyed side walls,
// courtyard wings and upper roof polygons.
export function southFront(b, o, x, z, X, Z, ground) {
  // Dabney's outline repeats the court's closing wall just behind Fleming's.
  // Its sashes would show through the front wall.
  if (o.code === '058' && Math.abs(z - 133.4) < .1 && Math.abs(Z - 133.4) < .1) return true
  const house = houses[o.code]
  if (!house) return false
  if (o.code==='059' && x>256.1 && X>256.1 && Math.min(z,Z)<135.18) {
    if(Math.abs(x-265.63)<.04 && X<257)rickettsGallery(b,o,ground,windowBay,southWindow)
    return true
  }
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
    const garden = along && o.code === '059' && Math.abs(x - east) < .1
    const face = (U,V,w,H,d,D,color) =>
      b.box(x+U*Math.cos(a)+d*Math.sin(a), o.base+V,
        z-U*Math.sin(a)+d*Math.cos(a), w, H, D, color, a)
    if (cut) {
      // This wall runs north, ending at the Fleming side of the arcade.
      const solid = z - cloisterBack
      panel(solid / 2, 3, 0, solid, 10, plaster)
      panel((solid + length) / 2, 6.6, 0, length - solid, 2.8, plaster)
    } else if (across) {
      // Reach past the surveyed end to close the corner with the east wall.
      panel((length - .22) / 2, 3, 0, length + .22, 10, plaster)
    } else panel(length / 2, 3, 0, length, 10, plaster)
    panel(length / 2, 7.88, .15, length, .24, tile)
    // The court's closing wall carries the twin stairs in place of casements.
    if (across) {
      courtStairWall(b, ground(courtStairs.center, courtStairs.face), engrave)
      return true
    }
    for (let i = 0; i < n; i++) {
      const u = (i + .5) * length / n
      for (const v of [1.95, 5.89]) {
        // The western stair fills the ground floor of the corner bay.
        if ((cut && z - u < 111.88) || (v < 2 && (garden || z - u > 131))) continue
        if (v < 2 && i === Math.floor(n / 2)) {
          panel(u, 1.38, .15, 2.05, 3.6, limestone)
          panel(u, 1.35, .24, 1.7, 3.2, '#79392c')
          panel(u, 1.35, .32, .06, 3.2, wood)
        } else {
          southWindow((U,V,w,H,d,D,color)=>face(U,V,w,H,d+.07,D,color),u,v)
        }
      }
    }
    if (garden) {
      const place = (center, draw) => {
        const t = (center - z) / (Z - z)
        draw(face, t * length, ground(x + (X - x) * t - .4, center) - o.base)
      }
      for (const [i, center] of gardenBays.entries()) {
        place(center, gardenBay)
        if (i % 3 !== 2) place((center + gardenBays[i+1])/2, gardenLantern)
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
  if (len > 25) { cloister(b, o, ground, windowBay); return true }
  else if (Math.abs(mid - house.center) < 1) portal(b, o, house, windowBay)
  else if(len>12) {
    sideGallery(b,o,galleryAt(o.code,mid),windowBay)
    return true
  }
  else {
    b.box(mid, y + 3, z + .13, len, 10, .26, plaster)
    const n = Math.round(len / 3.4)
    for (let j = 0; j < n; j++) {
      const u = X + (j + .5) * len / n
      windowBay(b, u, y + 6.36, z)
      windowBay(b, u, y + 1.94, z)
    }
  }
  b.box(mid, y + 7.86, z - .22, len + .22, .22, 1.18, limestone)
  b.box(mid, y + 8.04, z + 1.37, len + .36, .16, 4.6, tile, 0, 0, -.18)
  return true
}

// Tall paired lights on the Ricketts east garden wall. Heights and pier
// widths are estimates from the eastbound walk under the arcade.
const gardenBays = [113.35, 116.4, 119.45, 125.35, 128.4, 130.9]
function gardenBay(box, u, floor) {
  const panel = (du, v, w, h, d, color) => box(u+du, floor+v, w, h, d, .07, color)
  panel(0, 1.68, 1.91, 3.32, .11, limestone)
  panel(0, 1.665, 1.75, 3.17, .155, iron)
  for (const s of [-1, 1]) panel(s * .42, 1.665, .79, 3.05, .2, '#374955')
  panel(0, 1.665, .145, 3.17, .26, limestone)
  panel(0, 2.48, 1.75, .07, .24, iron)
  panel(0, 2.48, 1.78, .092, .267, limestone)
  panel(0, .203, 1.76, .129, .241, iron)
  box(u, floor+3.368, 2.04, .095, .18, .31, shade)
}

function gardenLantern(box, u, floor) {
  box(u, floor+2.49, .08, .4, .15, .17, iron)
  box(u, floor+2.495, .132, .207, .25, .144, '#ffedc7')
  for (const s of [-1, 1]) {
    box(u, floor+2.495+s*.127, .204, .052, .235, .213, iron)
    box(u+s*.074, floor+2.495, .019, .22, .254, .147, iron)
  }
}
