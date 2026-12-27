import { gate, gateWalls, gateLamps, gateBeds, hallRoof, pavilion, pavilionTables, chairAt, wings, bikeHoops, beams, sideDoors, sidePosts, westPosts, gardenFurniture,
  northLink, eastLink, streetWalls, streetParts, eastNotch, westRecess, louvres, hiddenBay, westStair, courtPlanters, courtLamps } from './pavilionPlan'
import { courtGallery } from './courtGallery'
import { westPlan } from './northLevels'
import { courtLighting } from './northCourt'
import { northFront, northWindows, stairDoors } from './northFacade'
import { northStair } from './northResidence'
import { facade } from './campus'
import { courtBays, mooreBays } from './mooreBays'
import { neutralWash } from './lighting'
import { pane, grasses, graphite, oak } from './commons'
import { bechtelRoof } from './bechtelRoof'
const { PI } = Math
const standingSeam = '#353538'
const concrete = '#b8b1a5',
  wood = '#ab683c',
  cap = '#dedbd0',
  steel = '#343537'

// The screened bay beside Moore Walk. Both the walking tour and WSP's
// dusk view show six lights, with louvres packed tighter near the head.
// Suggest the lit return and soffit in the same glass batch at night.
function studyScreen(b, { box, pt }, mid, v) {
  box(mid, v + 1.77, .041, 5.42, 3.4, .158, graphite)
  const corner = (i, h) => pt(mid + i * 5.24 / 6, v + h, .159)
  const band = (l, r, bottom, top, tint, glow) =>
    b.quad(corner(l, bottom), corner(r, bottom), corner(r, top), corner(l, top),
      tint, .72, glow, false)
  const split = v ? 1 : 0
  band(-3, split, .18, 2.36, '#627b70', .092)
  band(split, 3, .18, 2.36, '#91a493', .474)
  band(-3, 3, 2.36, 3.3, '#91a493', .619)
  for (let i = -2; i <= 2; i++)
    box(mid + i * 5.24 / 6, v + 1.76, .195, .054, 3.35, .096, steel)
  for (let i = 0; i < 21; i++) {
    const rise = i < 14 ? i * .18 : 2.52 + (i - 14) * .095
    box(mid, v + .174 + rise, .262, 5.38, .032, .125, '#574e46')
  }
  box(mid, v + 3.34, .196, 5.39, .121, .21, '#514638')
}

// Split a wing's plan into three blocks around the west service recess.
// The inset keeps the roof cap back from the recess walls as well.
function aroundRecess(x, z, w, d, inset = 0) {
  const left = x - w / 2, right = x + w / 2
  const back = westRecess.x + inset
  const north = westRecess.north - inset, south = westRecess.south + inset
  return [
    [left, z - d / 2, north],
    [back, north, south],
    [left, south, z + d / 2],
  ].map(([l, t, e]) => [(l + right) / 2, (t + e) / 2, right - l, e - t])
}

// The angled southern footprint is a single dining pavilion. Keep the Moore Walk
// doors closed. The terrace has its own tour view.
export function bechtel(b, glass, o, ground) {
  const y = o.base
  function wing(x, z, w, d, levels, faces) {
    const h = levels * 3.67
    const recessed = x === 27.03
    const gallery = x === 45.8
    const street = streetWalls[x]
    const streetBoxes = (trim=0) => streetParts(x,trim).map(([l,r,t,b]) =>
      [(l+r)/2,(t+b)/2,r-l,b-t])
    const recess = gallery ? westPlan.back - (z - d / 2) : 0
    const reveal = b.count
    if (gallery) {
      const lintel = h-westPlan.soffit
      b.box(x, y+h-lintel/2, westPlan.back-recess/2, w, lintel, recess, concrete)
      b.box(x, y+h, z-d/2, w, .16, .26, '#66625b')
    }
    for (const [X, Z, W, D] of street ? streetBoxes() : recessed ? aroundRecess(x, z, w, d) : [[x, z+recess/2, w, d-recess]])
      b.box(X, y + h / 2 - 1.02, Z, W, h + 2.04, D, concrete)
    if (gallery) {
      // Recessed cans over both walks. WSP's dusk view shows the glow
      // on the soffit. Reuse the masonry light mask at the recessed wall.
      b.uplight?.(reveal, (u,h,v)=>v<=westPlan.back+.01
        ? neutralWash(.21 + .185*Math.max(0,h-y)/westPlan.soffit) : 0)
      for (const ceiling of [westPlan.soffit,westPlan.top-.38]) for (let i=0; i<6; i++) {
        const at = x+(i-2.5)*3.15
        b.cyl(at,y+ceiling-.006,-286.78,.109,.017,graphite)
        b.cyl(at,y+ceiling-.018,-286.78,.078,.013,'#fff3d4')
      }
    }
    const lid = [x, z, w - 0.21, d - 0.21]
    for (const [X, Z, W, D] of street ? streetBoxes(.105) : recessed ? aroundRecess(...lid, .105) : [lid])
      b.box(X, y + h + 0.06, Z, W, 0.14, D, cap)
    // Preserve the original roof above the inset and shorten the side bands.
    z += recess/2
    d -= recess
    for (const i of faces) {
      if (gallery && i === 2) continue
      const len = i % 2 ? d : w,
        a = (i * PI) / 2
      const f = facade(
          b,
          x + (Math.sin(a) * w) / 2,
          y,
          z + (Math.cos(a) * d) / 2,
          a,
        ),
        box = f.box
      // Centre, width and setback of each straight run along this face.
      const front = street && i === 2
      const east = x === 95.15 && i === 3
      const notch = (recessed || east) && i === 3
      const cut = east ? eastNotch : westRecess
      const north = cut.north - z, south = cut.south - z
      const setback = x - w / 2 - (east ? eastNotch.wall : westRecess.x)
      const end = front || !street ? 0 : street.at(-1)[2] - street[0][2]
      const runs = front ? street.map(([l,r,t])=>[x-(l+r)/2,r-l,z-d/2-t]) :
        end && i===1 ? [[-end/2,len-end,0]] : notch ? [
        [(north - len / 2) / 2, north + len / 2, 0],
        [(north + south) / 2, south - north, setback],
        [(south + len / 2) / 2, len / 2 - south, 0],
      ] : [[0, len, 0]]
      const band = (v, out, H, D, tint) => {
        for (const [u, W, set] of runs) box(u, v, set + out, W, H, D, tint)
        // Extend the return just past the outer face so the two bands
        // meet around the corner, including the narrow pour joints.
        const lip = out + D/2
        if (front) for (let j=1;j<street.length;j++) {
          const [l,,next]=street[j], prior=street[j-1][2]
          box(x-l+Math.sign(prior-next)*out,v,z-d/2-(next+prior-lip)/2,D,H,Math.abs(next-prior)+lip,tint)
        }
        if (notch) for (const [u, side] of [[north, 1], [south, -1]])
          box(u + side * out, v, (setback + lip) / 2, D, H, -setback + lip, tint)
      }
      // Centres follow the three breaks in the mapped planting strips.
      const entries = i===3 && x===27.03 ? [-316.2-z,-287.48-z]
        : i===2 && x===44.78 ? [x-23.2] : []
      for(const u of entries){
        const set = notch && u > north && u < south ? setback : 0
        // Close the service door against the inside of the south return.
        const reveal = set ? 2.095 : 2.19, lintel = set ? 2.11 : 2.48
        const door=(u,v,out,...rest)=>box(u,v,set+out,...rest)
        const guard=(v,offset,width,height,depth)=>{
          const [x,h,z] = f.pt(u,v,set+offset)
          b.contacts?.box(x,z,width,depth,a,h-height/2,h+height/2)
        }
        const [X,,Z]=f.pt(u,0,set+.22)
        const foot=ground(X,Z)-y
        door(u,(foot+3.21)/2,.07,reveal,3.21-foot,.18,graphite)
        guard((foot+3.21)/2,.111,reveal,3.21-foot,.223)
        door(u,2.88,.18,2.03,.48,.06,'#415c6b')
        for(const s of [-1,1]){
          door(u+s*.51,(foot+2.53)/2,.18,.95,2.53-foot,.08,'#315565')
          door(u+s*.51,foot+.14,.24,.97,.22,.06,steel)
          door(u+s*.115,foot+1.12,.285,.044,.63,.09,'#d0c5ae')
          for (const dv of [-.243,.243])
            door(u+s*.115,foot+1.12+dv,.23,.032,.032,.053,steel)
        }
        door(u,3.26,.25,lintel,.12,.67,concrete)
        guard(3.26,.25,lintel,.12,.67)
      }
      const bays = Math.round(len / 3.69)
      const columns = northFront(x, i)
      if (columns) {
        box(0, h-.09, .137, len, .383, .491, cap)
        northWindows(box, x, columns)
      } else band(h, 0, .16, .26, '#66625b')
      for (let j = 0; j < levels; j++) {
        const v = j * 3.67
        band(v + 0.1, 0.012, 0.026, 0.045, '#736d5e')
        for (let k = 0; k < bays; k++) {
          let u = ((k + 0.5 - bays * 0.5) * len) / bays
          // The broad study would straddle the shaft. Use one casement
          // in the full-height wall beside it and leave the reveal bare.
          const besideShaft = front && x===44.78 && k===Math.floor(bays/2)
          if (besideShaft) u = x-45.36
          if (front && !street.some(([l,r,t])=>t===street[0][2] &&
              x-u-1.08>=l && x-u+1.08<=r)) continue
          if (hiddenBay(x, z, i, j, u)) continue
          if(!j && entries.some(v=>Math.abs(u-v)<2.1)) continue
          if (x === 45.8 && i === 0 && k >= bays - 2) {
            if (k === bays - 1) studyScreen(b, f, len / 2 - 3.24, v)
            continue
          }
          const study =
            !besideShaft && x !== 45.8 && k === Math.floor(bays / 2) && len > 20 && (i === 0 || i === 2)
          if (!study && !besideShaft && bays > 7 && k % 7 === 0) continue
          const W = study ? len / bays : 1.78,
            H = study ? 3.52 : 2.36,
            base = v + (study ? 0.11 : 0.81)
          box(u, base + H / 2, 0.048, W, H, 0.13, graphite)
          box(
            u,
            base + H / 2,
            0.131,
            W - 0.16,
            H - 0.15,
            0.041,
            ['#517383', '#315565', '#415c6b', '#374449'][(k + j) % 4],
          )
          box(u, base + H / 2, 0.175, 0.056, H, 0.085, steel)
          box(u, base + H * 0.75, 0.166, W, 0.055, 0.11, steel)
          box(u, base, 0.201, W + 0.09, 0.077, 0.46, steel)
          for (let s of [-1, 1])
            box(
              u + s * (W / 2 + 0.07),
              base + H / 2,
              0.136,
              0.11,
              H + 0.04,
              0.32,
              concrete,
            )
          for (let l = 0; l < (study ? 10 : 3); l++)
            box(
              u,
              base + H - 0.09 - l * 0.146,
              0.25,
              W,
              0.039,
              0.29,
              study ? wood : graphite,
            )
        }
      }
    }
  }
  for (const row of wings) wing(...row)
  // Join the wings at their actual corners, including the staggered north faces.
  function screen(x,z,X,Z,levels,draw = louvres){
    const { box } = facade(b, (x + X) / 2, y, (z + Z) / 2, Math.atan2(z - Z, X - x))
    draw(box, Math.hypot(X - x, Z - z), levels)
  }
  function link(x,z,X,Z,A,B,C,D,levels,front){
    const h=levels*3.67
    screen(x,z,X,Z,levels,front)
    if (front) {
      // The landing has a square return toward the street, with plain
      // walls on either side. The three doors face the courtyard.
      b.box((A+C)/2,y+h/2-.99,(z+B)/2,C-A,h+2,z-B,concrete)
      b.box((A+C)/2,y+h+.06,(z+B)/2,C-A,.12,z-B,cap)
      b.box((A+C)/2,y+h,B,C-A,.16,.26,'#66625b')
      for(let j=0;j<levels;j++)
        b.box((A+C)/2,y+j*3.67+.1,B-.012,C-A,.026,.045,'#736d5e')
      return
    }
    screen(C,D,A,B,levels)
    const lid=v=>[[x,y+v,z],[X,y+v,Z],[C,y+v,D],[A,y+v,B]]
    const top=lid(h+.12),base=lid(h-.05)
    b.quad(...top,cap)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      b.quad(base[i],base[j],top[j],top[i],steel)
    }
  }
  link(...northLink, stairDoors)
  link(...eastLink)
  function wingBays(draw,x,z,angle) {
    const f = facade(b,x,y,z,angle)
    draw((u,v,out,w,h,d,tint)=>{
      f.box(u,v,out,w,h,d,tint)
      if (out+d/2 <= .12) return
      const [X,Y,Z] = f.pt(u,v,out)
      b.contacts?.box(X,Z,w,d,angle,Y-h/2,Y+h/2)
    })
  }
  // The second wing stops 10 mm short of the first one. Set the common
  // backing flush with it, including the four lights across their joint.
  wingBays(mooreBays,0,-278.125,0)
  wingBays(courtBays,35.6,0,PI/2)
  const westGuards = []
  const westContact = (x, z, w, d, bottom, top, meta) => {
    b.contacts?.box(x, z, w, d, 0, y + bottom, y + top, meta)
    // Retain the slab contacts too. The room uses this same survey for flight.
    westGuards.push([x,z,w/2,d/2,bottom,top])
  }
  westContact(45.8, (westPlan.back-287.535)/2, 20.36, westPlan.back+287.535, westPlan.soffit, 7.47)
  const westDraw = (x, v, z, w, h, d, tint, slope = 0) => b.box(x, y + v, z, w, h, d, tint, 0, slope)
  westStair(westDraw,
    (x, v, z, w, h, d, tint) => b.steps?.add(x, y + v, z, w, h, d, tint),
    westContact,
  )
  const galleryWalk = courtGallery(westDraw,westContact,(l,r,z,bottom,top) =>
    glass.quad([l,y+bottom,z],[l,y+top,z],[r,y+top,z],[r,y+bottom,z],'#242325'))
  if (b.steps) b.steps.westDeck = { base: y, upper: galleryWalk, guards: westGuards, contact: 4.12 }
  const guards = []
  const upper = northStair(
    (x, v, z, w, h, d, tint, pitch = 0) => b.box(x, y + v, z, w, h, d, tint, 0, 0, pitch),
    (x, v, z, w, h, d, tint) => b.steps?.add(x, y + v, z, w, h, d, tint),
    (x, z, w, d, bottom, top, meta) => {
      b.contacts?.box(x, z, w, d, 0, y + bottom, y + top, meta)
      // Only the rails extend above the landing. The plates themselves
      // are overhead obstacles for the approach below, never on top.
      if (!meta && top > 4.14) guards.push([x, z, w / 2, d / 2, bottom, top])
    },
  )
  if (b.steps) b.steps.northDeck = { base: y, upper, guards }
  mooreEntrance(b, y, ground)
  // Glazed dining hall, deep black standing-seam fascia and timber soffit.
  const turn = pavilion.angle,
    f = facade(b, pavilion.x, y, pavilion.z, turn),
    { box, pt } = f
  box(0, -0.29, 0, 36.75, 0.68, 18.27, '#c5bcb0')
  // The north edge follows the glass. The south edge runs parallel
  // to Moore Walk, shading the full depth of the entrance and patio.
  const roof = h => hallRoof.map(([x,z]) => [x, y + h, z])
  const top = roof(5.52), underside = roof(3.87)
  b.quad(...top.slice(0,4), cap)
  b.quad(top[0],top[3],top[4],top[4],cap)
  b.quad(...underside.slice(0,4).reverse(), wood)
  b.quad(underside[0],underside[4],underside[3],underside[3],wood)
  for (let i=0; i<hallRoof.length; i++) {
    const j=(i+1)%hallRoof.length
    b.quad(underside[i],underside[j],top[j],top[i],standingSeam)
    const [x,z]=hallRoof[i], [X,Z]=hallRoof[j]
    const width=Math.hypot(X-x,Z-z)
    const edge=facade(b,(x+X)/2,y,(z+Z)/2,Math.atan2(z-Z,X-x))
    const n=Math.ceil(width/(i === 0 ? .36 : .82))
    for(let k=0;k<n;k++)
      edge.box(((k+.5)/n-.5)*width,4.68,.016,.027,1.6,.045,'#222329')
    edge.box(0,5.49,.01,width,.08,.065,'#24292f')
  }
  bechtelRoof(b, y)
  b.fine(() => diningWindows(b, f))
  const yaw = PI / 2 + turn
  const [gx, , gz] = pt(pavilion.west, 0, 0)
  const garden = facade(b, gx, y, gz, yaw)
  gardenFurniture(garden.box, (x, z, w, d, top) => {
    const [X, , Z] = garden.pt(x, 0, z)
    b.contacts?.box(X, Z, w, d, yaw, y - .11, y + top)
  })
  // Return walls frame the west doors. Keep the estimated serving wall
  // solid at all viewing distances, even after the furniture fades.
  const reveal = b.count
  for (const s of [-1, 1]) box(-16.04, 1.956, s * 5.68, .25, 3.82, 3.04, oak)
  box(-16.04, 3.41, 0, .25, .92, 8.32, oak)
  b.uplight?.(reveal, (x, h) => neutralWash(.4 + .46 * (h - y)))
  function doorPair(face, u, z, out) {
    face.box(u, 1.50, z, .089, 2.90, .12, graphite)
    b.fine(() => {
      for (const s of [-1,1]) {
        const x = u + s * .13
        face.box(x, 1.17, z + out * .135, .032, .455, .037, '#aba6a0')
        for (const y of [.96, 1.38])
          face.box(x, y, z + out * .075, .032, .032, .15, '#aba6a0')
      }
    })
  }
  box(3.938, 1.956, 0, .2, 3.82, 14.24, wood)
  box(3.812, 1.73, 0, .082, 3.35, 7.1, '#282524')
  for (let s of [-1, 1]) {
    const z = s * pavilion.halfWidth
    pane(glass, f, -16.15, z, 32.35, 3.86, .05)
    for (const u of sidePosts) box(pavilion.west+u, 1.98, z, .063, 3.86, .134, graphite)
    for (const u of beams) box(pavilion.west+u, 1.98, z-s*.094, .184, 3.86, .178, graphite)
    for (const u of sideDoors) doorPair(f, pavilion.west+u, z, s)
    // The service wing east of the dining room has no public door here.
    for (let j=1; j<=7; j++) box(3.85+j*1.76, 1.98, z, .064, 3.86, .13, graphite)
    box(0, 2.942, z, 32.5, .068, .11, graphite)
    box(0, 3.75, s * 7.6, 32.46, 0.37, 0.46, oak)
    box(0, 3.84, s * 8.39, 28, 0.067, 0.093, '#ffe8ac')
    for (let u of [-17, 17]) {
      box(u, 1.94, s * 8.12, 2.94, 4, 1.95, wood)
      box(u, 1.94, s * 9.11, 2.94, 4, 0.095, steel)
    }
    // The west end faces the outdoor study terrace.
    let [X, , Z] = pt(s * 16.15, 0, 0)
    const side = facade(b, X, y, Z, turn + (s * PI) / 2)
    if (s < 0) {
      pane(glass, side, -4.16, 0, 8.32, 2.90, .05)
      for (const u of westPosts) side.box(u, 1.5, 0, .063, 2.9, .134, graphite)
      side.box(0, 2.918, 0, 8.32, .068, .114, graphite)
      doorPair(side, 0, 0, 1)
    } else {
      pane(glass, side, -7.2, 0, 14.4, 3.86, .05)
      for (let i = -4; i <= 4; i++)
        side.box(i * 1.8, 1.98, 0, .067, 3.86, .15, graphite)
      side.box(0, 2.942, 0, 14.4, .085, .15, graphite)
    }
  }
  // Continue the pavilion to the east wing on Moore Walk. The last bay
  // overlaps the residence to close the angled joint.
  box(22,4.68,0,7.1,1.48,17.8,steel)
  box(22,5.44,0,7.1,.16,17.72,cap)
  box(22,3.89,0,7.1,.15,17.8,wood)
  box(22,-.36,0,7.1,.8,17.8,concrete)
  for(const side of [-1,1]){
    box(22,1.93,side*8.16,7.1,3.86,.14,'#456473')
    box(22,3,side*8.26,7.1,.085,.12,graphite)
    for(let i=0;i<=7;i++){
      box(18.5+i,4.7,side*8.93,.055,1.45,.09,graphite)
      box(18.5+i,1.94,side*8.26,.075,3.88,.13,graphite)
    }
    for(const u of [18.62,24.73]) box(u,1.94,side*8.38,.34,3.88,.51,wood)
  }
  for (const u of [...beams.map(z => z + pavilion.west), 9.25, 14.65]) {
    box(u, 3.65, 0, 0.275, 0.52, 14.4, oak)
    box(u + 0.18, 3.48, 0, 0.041, 0.065, 13.95, '#fff4cc')
  }
  // Deep reveal around the west doors, standing seams and recessed light.
  const [wx,,wz] = pt(-18.46, 0, 0)
  const west = facade(b, wx, y, wz, turn - PI / 2)
  west.box(-7.06, 2.7, 0, 4.07, 5.4, .16, steel)
  for (let i = 0; i < 7; i++) west.box(-8.87 + i * .601, 2.7, .097, .031, 5.4, .064, graphite)
  // Use the fixture palette so the long luminaire and the two
  // smaller returns light the timber and draw the threshold at dusk.
  west.box(0, 3.716, -1.23, 8.2, .093, .36, '#fff1c8')
  west.box(0, 3.801, -1.23, 8.26, .077, .54, graphite)
  for (const side of [-1, 1]) {
    west.box(side * 4.76, 3.83, -1.21, .13, .058, .13, '#ffe8ac')
    west.box(side * 5.86, 3.83, -1.21, .13, .058, .13, '#ffe8ac')
  }
  for (const [x,z] of courtPlanters) {
    b.contacts?.box(x, z, 2.3, 1.67, 0, y - .12, y + .51)
    b.box(x, y + 0.235, z, 2.3, 0.48, 1.67, '#a99e89')
    b.box(x, y + 0.484, z, 2.17, 0.04, 1.5, '#766146')
    grasses(b, () => y + 0.49, x, z, 2, 1.28, 42)
  }
  // Bike racks occupy the apron north of the stair, leaving space to turn.
  for (const [x,z] of bikeHoops) {
    for (let s of [-1, 1])
      b.box(x, y + .344, z + s * .586, .045, .68, .045, steel)
    b.box(x, y + .7, z, .047, .049, 1.22, steel)
    b.contacts?.box(x, z, .065, 1.22, 0, y - .11, y + .73)
  }
  courtLighting(b, ground)
  for (const [x,z] of courtLamps) {
    b.contacts?.box(x, z, .18, .18, 0, y - .12, y + .79)
    b.cyl(x, y + .36, z, .09, .72, graphite)
    b.cyl(x, y + .716, z, .091, .138, '#ffe0a4')
  }
}

// The tour shows a pair of doors with sidelights at the back of the
// recess. Sizes of the leaves, pulls and notices are estimates.
function mooreEntrance(b, y, ground) {
  const dark = '#24292f', timber = '#995735', white = '#e1dfd4'
  const { box, pt } = facade(b, gate.x, y, gate.z, 0)
  // The concrete wing stops short of this pier. Daylight shows above
  // the lower connection rather than a full second storey.
  box(-3.74, 1.82, -.15, 1.2, 4.1, 5.22, standingSeam)
  for (let u=-4.25; u< -3.11; u+=.36) box(u,1.93,2.47,.027,3.89,.044,graphite)
  box(.01, 3.84, 1.16, 6.27, .082, 2.53, timber)
  for (let i = 0; i < 11; i++)
    box(0, 3.785, .07 + i * .224, 6.24, .038, .03, dark)
  // One downlight per leaf, recessed between two of the dark members.
  for (const u of [-1.69, -.56, .56, 1.69]) {
    box(u, 3.79, 1.302, .12, .024, .16, graphite)
    box(u, 3.786, 1.302, .066, .031, .109, '#ffe8ac')
  }
  for (const side of [-1, 1])
    box(side * 2.726, 1.89, -1.41, .82, 4.04, 3.11, timber)
  box(0, 3.25, -.055, 4.74, 1.19, .27, timber)
  // Thin south faces take the wash, so the court side stays unlit.
  const wash = b.count
  for (const side of [-1, 1]) box(side * 2.726, 1.89, .152, .82, 4.04, .014, timber)
  box(0, 3.25, .087, 4.74, 1.19, .014, timber)
  b.uplight?.(wash, (x, h) => neutralWash(.3 + .2 * (h - y)))
  box(0, 1.326, -.07, 4.74, 2.69, .15, graphite)
  box(0, 2.42, .035, 4.73, .424, .045, '#333c3d')
  // Let the dark panes catch a little bounced light under the soffit.
  // One dim light behind the entire entrance. Individual residential
  // window masks would make adjacent door leaves light up separately.
  for (const u of [-1.69,-.56,.56,1.69]) {
    const pane = (side, v) => pt(u + side * .5475, v, .059)
    b.quad(pane(-1,.035),pane(1,.035),pane(1,2.205),pane(-1,2.205),'#262727',1,.19)
    // Muted edges of the framing beyond, clear of the notices and pulls.
    // The leaves are opaque, so this only suggests the view to the court.
    box(u, 1.97, .062, 1.02, .022, .012, '#4d4640')
    box(u + Math.sign(u) * .3, 1.18, .062, .028, 1.56, .012, '#4d4640')
  }
  for (const u of [-2.36, -2.25, -1.125, 0, 1.125, 2.25, 2.36])
    box(u, 1.32, .08, .047, 2.64, .074, dark)
  for (const v of [.063, .362, 2.18, 2.611]) box(0, v, .075, 4.73, .047, .077, dark)
  const hardware = b.count
  for (const side of [-1, 1]) {
    box(side * .153, .984, .133, .044, .329, .054, '#959b95')
    for (const v of [.841, 1.127]) box(side * .153, v, .085, .044, .044, .067, '#757c78')
    box(side * 1.69, .176, .075, 1.06, .27, .045, dark)
  }
  // Two sheets pinned to one leaf. Their contents are not legible.
  box(-.367, 1.59, .068, .417, .176, .021, white)
  box(-.264, 1.37, .068, .211, .211, .021, white)
  for (const u of [-.552, -.183])
    box(u, 1.655, .081, .017, .018, .008, '#9c9684')
  b.uplight?.(hardware, (x,h) => neutralWash(.015 + .125 * Math.max(0,h-y)))
  // Low concrete planter returns step back near the doors.
  for (const [x,z,w,d] of gateWalls) {
    const top = ground(x,z) + .46
    b.box(x,top-.52,z,w,1.04,d,white)
    b.contacts?.box(x,z,w,d,0,top-1.04,top)
  }
  for (const [x,z,w,d] of gateBeds) {
    const top=ground(x,z)+.23
    b.box(x,top-.19,z,w,.38,d,'#96704d')
    b.contacts?.box(x,z,w,d,0,top-.42,top)
  }
  for (const [x,z] of gateLamps) {
    const h = ground(x,z)
    b.cyl(x,h+.36,z,.094,.74,graphite)
    b.cyl(x,h+.72,z,.096,.08,'#ffedc3')
    b.contacts?.box(x,z,.19,.19,0,h-.1,h+.77)
  }
}

// From Moore Walk visitors see the west hall through the pavilion glass.
// Keep the same table centres and chairs as inside. Only silhouettes and
// top faces are needed here. They share the ordinary campus batches.
function diningWindows(b, { box, pt }) {
  const { west } = pavilion
  for (const [x, z] of pavilionTables) {
    const u = z + west, r = -x
    box(u, .425, r, .125, .749, .125, '#534e46')
    const edge = a => pt(u + .875 * Math.sin(a), .81, r + .875 * Math.cos(a))
    const center = pt(u, .81, r)
    for (let i = 0; i < 6; i++) {
      const a = i * PI / 3
      b.quad(center, edge(a), edge(a + PI / 6), edge(a + PI / 3), '#dedbd2')
      const [X, Z, yaw] = chairAt(x, z, i)
      const c = Math.cos(yaw), s = Math.sin(yaw)
      const p = (a, h, d) => pt(west + Z + d * c - a * s, h, -X - a * c - d * s)
      b.quad(p(-.229, .5, -.21), p(-.229, .5, .21), p(.229, .5, .21), p(.229, .5, -.21), graphite)
      b.quad(p(-.218, .63, -.21), p(.218, .63, -.21), p(.217, .9, -.24), p(-.217, .9, -.24), graphite)
      for (const side of [-1, 1]) {
        const v = side * .18
        b.quad(p(v, .05, -.2), p(v, .05, -.17), p(v, .675, -.19), p(v, .675, -.22), steel)
        b.quad(p(v, .05, .2), p(v, .05, .17), p(v, .5, .11), p(v, .5, .14), steel)
      }
    }
  }

}
