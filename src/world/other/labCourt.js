import { wilsonGateBarrier, wilsonPavilions, courtWall } from '../wilson/wilsonGate'
import { kerckhoffRecess, kerckhoffHead } from '../kerckhoff/kerckhoffPlan'
import { hedge, vines } from '../grounds/walkDetails'
import { lindeCourt } from '../linde/lindeCourt'
import { lindeFittings } from '../linde/lindeFittings'
import { lindeLeaves } from '../linde/lindeLeaves'
import { armsPortal } from '../arms/armsPortal'
import { armsLanding } from '../arms/armsSteps'
import { southDeck } from '../arms/armsCrown'
// The July 2026 campus map places 27 opposite 25 and 23. Endpoints follow
// campus.json. Bay counts, reveals and dome profile are photographic estimates.
// https://www.gps.caltech.edu/about/visit (North Mudd)
const fronts = {
  '027': [-212.15, 77.856, -104, 77.72, 27],
  '025': [-104.55, 110.26, -142.32, 110.31, 9],
  '023': [-162.05, 110.33, -212.04, 110.4, 12],
}
const depth = 3.55, spring = 2.35, ceiling = 4.22
const stucco = '#f2e3ca', cream = '#fff2da', sandstone = '#d3b995'
const merkinBay = fronts['027'][4] - 7

// Estimated curb sizes, staggered seat walls and Wilson gate from both directions.
// The large tree sits in a raised square with a coping at Y1.44.
// The second trunk is across the walk, in the low border of the grove.
// At the broad beds the surveyed surface already includes the raised soil.
// The fourth value fixes the cap in world coordinates instead of stacking
// a second rise on top. The north bed leaves room for the gallery bench.
const merkinWell = [-152.35,81.4,2.7,1.44]
export const northWell = [-124,83.45,2.58,1.39]
export const bracedWell = [-110.515,99.55,2.69,1.435]
export const treeWells = [
  [-210,86,1],[-208,96,1],[-198,86,1],[-198,96,1],[-184,84,3],[-184,97,1],
  [-170,97,2.8],[-178.52,97.57,.91],[-154,97,1],merkinWell,[-137,97,2.7],
  northWell,bracedWell,
]
export function courtPlanting(x, z) {
  return x > -213 && x < -104 && z > 78 && z < 106
}
export function wellBarrier(x, z, height, pad, bottom, top) {
  if (wilsonGateBarrier(x,z,height,pad,bottom,top)) return true
  return courtPlanting(x, z) && height < 6 && treeWells.some(well => {
    const [a,c,r,cap] = well
    const wide = cap !== undefined
    const low = wide && bottom !== undefined ? bottom < cap : height < (r>1?.48:.12)
    // Above these rims the leaning trunks, brace and lights carry their own contacts.
    if (!low && bottom !== undefined && (well === bracedWell || well === northWell)) return false
    const radius = low ? r + (wide ? .155 : 0) : .17
    return Math.max(Math.abs(x - a), Math.abs(z - c)) < radius + pad
  })
}

// Carve the gallery out of the surveyed footprint, including the corner
// pavilion. Both Mudd and Arms return into the covered crosswalk. Leave
// the piers solid, with a continuous aisle behind their plinths.
export function galleryOpen(o, x, z, y) {
  const f = fronts[o.code]
  if (!f) return false
  const h = y - o.base
  if (o.code === '027' && h<kerckhoffHead && kerckhoffRecess(x,z)) return true
  const corner = recess[o.code]
  if (corner && h < 4.2 && x > corner.west && (z-corner.back)*corner.side > 0) return true
  if (o.code === '025' && (x > -105.5 || x < -141.2) && z > 111.15 && z < 113.65 && h < ceiling) return true
  if (o.code === '023' && (x < -211 || x > -163.2) && z > 111.29 && z < 113.75 && h < ceiling) return true
  if (o.code === '027' && x > -105 && z > 74.35 && z < 76.9 && h < ceiling) return true
  // Through the pavilion's east arch into the rear of the gallery.
  if (o.code === '027' && h < ceiling && x > -216.65 && x < -211.5 &&
      z > 74.32 && z < 77.12) return true
  if (o.code === '027' && x < -212.15) {
    if(x > -215.39) return h<4.12
    const u = Math.abs(x + 218.3), v = Math.abs(z - 75.32)
    if (h >= 4.69) return false
    if (Math.max(u,v)<1.66) return true
    return Math.min(u, v) ** 2 + Math.max(0, h - 2.75) ** 2 < 1.66 ** 2
  }
  const [a, b, end, last, n] = f
  const t = (x - a) / (end - a), d = (b + (last - b) * t - z) * Math.sign(end - a)
  if (t <= 0 || t >= 1 || d > depth || h >= ceiling) return false
  const pitch = Math.abs(end - a) / n
  const offset = Math.abs((t * n % 1) - 0.5) * pitch
  return (d > 0.68 && Math.min(t, 1 - t) * n * pitch > 0.32) ||
    offset ** 2 + Math.max(0, h - spring) ** 2 < (pitch / 2 - 0.41) ** 2
}

function arch(b, pos, u, y, radius, top, thickness, trim = true) {
  // A returned plaster lip and shaded intrados read from inside the walk,
  // too. Keep the inner radius identical to the collision profile.
  const segments=24
  const point = (j, r, d) =>
    pos(u + r * Math.cos(j * Math.PI / segments), y + r * Math.sin(j * Math.PI / segments), d)
  for (let j = 0; j < segments; j++) {
    const a = point(j, radius, 0), c = point(j + 1, radius, 0)
    const A = point(j, radius, -thickness), C = point(j + 1, radius, -thickness)
    b.quad(A, C, c, a, '#d8c3a6',.67)
    for (const [l, r] of [[a,c],[A,C]])
      b.quad(l, r, [r[0], top, r[2]], [l[0], top, l[2]], stucco)
    if (!trim) continue
    const p=point(j,radius,.046),q=point(j+1,radius,.046)
    const r=point(j,radius+.105,.046),s=point(j+1,radius+.105,.046)
    b.quad(a,c,q,p,sandstone)
    b.quad(p,q,s,r,cream)
    b.quad(r,s,point(j+1,radius+.105,0),point(j,radius+.105,0),sandstone)
    // A second, recessed bead at the garden side. Return the intrados
    // moulding on the passage side as well, without narrowing the arch.
    if(radius>1){
      const ring=(k,w,d)=>point(k,radius+w,d)
      b.quad(ring(j,.105,.021),ring(j+1,.105,.021),ring(j+1,.146,.021),ring(j,.146,.021),sandstone)
      b.quad(A,C,ring(j+1,.074,-thickness-.018),ring(j,.074,-thickness-.018),cream)
    }
  }
}

function courtSash(plane,box) {
  return function sash(u,y,w,h,d=0,columns=4){
    const steel='#412e29'
    plane(u-w/2,y,w,h,d+.02,'#262120')
    plane(u-w/2+.07,y+.07,w-.14,h-.14,d+.04,'#526070')
    for(let i=1;i<columns;i++){
      const bar=i*2===columns?.055:.022
      plane(u+w*(i/columns-.5)-bar/2,y,bar,h,d+.055,steel)
    }
    for(let i=1;i<6;i++)plane(u-w/2,y+h*i/6,w,i===4?.055:.024,d+.06,steel)
    box(u,y+h+.01,w+.03,.065,d+.05,.11,'#766459')
  }
}

// Use the Bechtel Mall bays on the other Arms and Linde Laboratory walls.
// Bay spacing outside the gallery is estimated from its nine arches.
function mallBays(len, plane, box, lab, gallery=false) {
  for (const [y, h, d, color] of [
    [4.32,.12,.12,sandstone], [4.43,.11,.17,cream],
    [8.5,.19,.22,sandstone], [8.65,.13,.28,cream],
    [11.86,.14,.16,sandstone], [12,.12,.21,cream], [13,.18,.14,cream],
  ]) {
    // The upper courses stop at the west stair. Leave the plaster over
    // the Merkin arch and the two adjacent bays free for the lettering.
    // They also stop at the narrow surround and crown over its west pier.
    if(gallery && lab==='027'){
      const count=fronts[lab][4], pitch=len/count
      const half=y>12.5?.5:.7/pitch
      const gaps=y>8?[[7,y<9?12:8],[merkinBay-half,merkinBay+half]]:[[merkinBay-1,merkinBay+2]]
      let left=0
      for(const [first,last] of [...gaps,[count,count]]){
        const right=first*pitch
        box((left+right)/2,y,right-left,h,0,d*2,color)
        left=last*pitch
      }
    }else box(len/2, y, len, h, 0, d*2, color)
  }
  function window(u, y, w, h, s) {
    plane(u-w/2, y, w, h, s+.038, '#302f2d')
    plane(u-w/2+.07, y+.07, w-.14, h-.14, s+.05, '#40505a')
    box(u,y+h/2,.04,h,s+.067,.04,'#282725')
    for (let j=1;j<5;j++)
      plane(u-w/2, y+h*j/5, w, .04, s+.08, '#292827')
    box(u,y-.06,w+.31,.12,s+.08,.24,sandstone)
    box(u,y+h+.08,w+.29,.16,s+.07,.22,cream)
  }
  const sash = courtSash(plane,box)
  function upper(u, paired) {
    if(lab!=='024'){
      sash(u,5.02,1.43,2.37)
      sash(u,8.73,1.43,2.13)
      return
    }
    window(u,5.27,1.18,2.15,0)
    box(u,7.72,.32,.38,.11,.16,cream)
    if (paired) {
      for (const side of [-1,1]) {
        window(u+side*.69,9.08,.68,2.39,0)
        box(u+side*1.19,10.3,.18,2.81,.09,.25,cream)
      }
    } else window(u,9.1,1.02,2.12,0)
  }
  return { window, upper, sash }
}

function entrance(o,u,pos,ground,box,plane){
  const [x,,z]=pos(u,0,.44)
  const y=ground(x,z)-o.base
  box(u,y+1.43,2.1,3.03,.09,.24,sandstone)
  box(u,y+1.35,1.84,2.8,.23,.12,'#503527')
  for(const side of [-1,1]){
    plane(u+side*.44-.36,y+.38,.72,2.18,.31,'#36464c')
    box(u+side*.12,y+1.34,.04,.49,.36,.05,'#b99456')
  }
  box(u,y+3,2.52,.15,.51,1.19,cream)
}

// Small pale lobes and a boss on a shadowed square, drawn with wall boxes
// so faces without the batch can use them too. Relief depth is estimated.
export function carvedMotif(box,u,y,r=.27){
  box(u,y,2*r,2*r,.05,.1,'#918370')
  for(const dx of [-1,0,1])for(const dy of [-1,0,1]){
    const size=r*(dx&&dy?.32:dx||dy?.5:.46)
    box(u+dx*r*.62,y+dy*r*.62,size,size,dx||dy?.11:.13,.08,cream)
  }
}

// Kerckhoff's exposed north return, from the Alles corner to Wilson.
// Window centers are campus x, read from bfudwF9ideA at 70.85 seconds.
const northReturn={
  corner:-183.13, end:-212.18,
  broad:[-185.1,-189.9,-194.6,-199.2],
  groups:[-203.9,-208.2], // The second group is estimated.
  spacing:1.2, spacer:-206.05,
}
// The exposed part ends at the Alles corner, partway along a single
// 70 m GIS edge. Preserve the bays east of it and the full-wall ground floor.
function northStart(o,len,pos){
  if (o.code!=='027') return Infinity
  const [x,,z]=pos(0,0,0), [end,,Z]=pos(len,0,0)
  if (Math.abs(end-northReturn.end)>.1 || Math.abs(Z-56.31)>.1 ||
      Math.abs(z-Z)>.15 || x<northReturn.corner-.01) return Infinity
  return (x-northReturn.corner)*len/(x-end)
}
function returnBays(box,pos,upper,sash){
  const {broad,groups,spacing,spacer}=northReturn
  const along=x=>pos(0,0,0)[0]-x
  for(const x of broad)upper(along(x))
  for(const x of groups){
    sash(along(x),5.03,1.48,2.1)
    for(const j of [-1,0,1])sash(along(x)+j*spacing,8.76,.68,2.61)
  }
  for(const y of [9.23,10.06,10.89])carvedMotif(box,along(spacer),y,.31)
}

export function labSides(o,i,len,plane,box,pos,ground){
  if(o.code==='037')return lindeHall(o,i,len,plane,box,pos,ground)
  const arms=o.code==='025'
  if(arms && i>=3 && i<=5){
    // Low two-storey wing. The east side repeats the filmed west sash.
    const crown=southDeck-o.base
    plane(0,-4,len,crown+4,0,stucco)
    const trim=(u,w)=>{
      box(u,crown-.23,w,.066,.04,.16,'#a59886')
      box(u,crown-.15,w,.11,.061,.2,cream)
    }
    if(i===4){
      armsPortal(box,len/2,armsLanding-o.base)
      // Keep the projecting cornice clear of the door's raised crown.
      const end=len/2-1.34
      trim(end/2,end)
      trim(len-end/2,end)
    }else{
      trim(len/2,len)
      const sash=courtSash(plane,box)
      for(const j of [.5,1.5,2.5]){
        const u=j*len/3
        sash(u,2.5-o.base,1.43,2.27)
        sash(u,5.92-o.base,1.43,2.37)
      }
    }
    return true
  }
  const kerckhoff=o.code==='027'
  if(!arms && !kerckhoff && o.code!=='024')return false
  // Keep the eastern exit of the Arms gallery open.
  const end=arms && i===11 ? len-depth : len
  plane(0,ceiling,len,o.h-ceiling,0,stucco)
  const start=(kerckhoff&&i===2)||(arms&&i===1) ? depth : 0
  plane(start,-4,end-start,ceiling+4,0,stucco)
  const {window,upper,sash}=mallBays(len,plane,box,o.code)
  if(len<2.6)return true
  const n=Math.round(len/4.2), pitch=len/n
  // Keep doors aligned with their existing stair landings.
  const oldCount=Math.round(len/(arms?4.4:4))
  const door=oldCount>=4 ? (Math.floor(oldCount/2)+.5)*len/oldCount : -10
  if(door>0)entrance(o,door,pos,ground,box,plane)
  // The north return has its own upper bays above the regular ground floor.
  const cutoff=northStart(o,len,pos)
  for(let j=0;j<n;j++){
    const u=(j+.5)*pitch
    if(u<cutoff)upper(u,pitch>3 && (j<3 || j>=n-3))
    if(u>start+.83 && u<end-.83 && Math.abs(u-door)>1.85)window(u,.81,1.25,1.93,0)
  }
  if(cutoff<len)returnBays(box,pos,upper,sash)
  return true
}

// Linde Hall of Mathematics and Physics, distinct from the domed laboratory.
// The high transom, recessed field and corner trim follow the north photograph.
function lindeHall(o,i,len,plane,box,pos,ground){
  const h=o.h, plaster='#eee4d7', trim='#d5c5b1'
  plane(0,-4,len,h+4,0,plaster)
  for(const [y,H,d,c] of [[h-.08,.16,.18,trim],[h-1.08,.14,.25,'#786f65'],
    [h-1.22,.12,.19,trim],[h-1.98,.08,.08,trim]]){
    box(len/2,y,len,H,0,d*2,c)
  }
  if(len<2.35){
    // Only the short recessed face on the north side has the glazed doors.
    if(i===5){
      const [x,,z]=pos(len/2,0,.44)
      const east=Math.sign(pos(len,0,0)[0]-pos(0,0,0)[0])
      lindeLeaves(box,len,ground(x,z)-o.base,east)
    }
    return true
  }
  const fitted = (i===3 || i===7) && lindeFittings(i,len,box,ground(-2.705,127.01)-o.base)
  if(len>5){
    for(const u of [.66,len-.66]){
      // Leave the two lamp returns flush up to the gallery ceiling.
      const low=fitted && (i===3 ? u>len-1 : u<1) ? 5.12-o.base : -2
      box(u,(h+low)/2,1.32,h-low,.06,.18,plaster)
      box(u,h-1.08,1.47,.22,.17,.37,trim)
      for(const side of [-1,1])
        for(const y of [h-1.9,h-2.88])
          box(u+side*.26,y,.29,.11,.17,.07,trim)
    }
  }
  const north=i>=3 && i<=7
  const n=Math.max(1,Math.round((len-1.4)/3.72))
  const oldCount=Math.round(len/3.7)
  const door=oldCount>=4 ? (Math.floor(oldCount/2)+.5)*len/oldCount : -10
  if(door>0)entrance(o,door,pos,ground,box,plane)
  for(let j=0;j<n;j++){
    const u=(j+.5)*len/n
    for(const v of [2,7.43]){
      if(v===2 && (north || Math.abs(u-door)<1.94))continue
      box(u,v,1.36,2.14,.035,.08,'#302e2e')
      box(u,v,1.23,2.01,.082,.03,'#384a53')
      box(u,v,.051,2.04,.11,.04,'#302e2e')
      box(u,v+.62,1.29,.068,.11,.04,'#302e2e')
      box(u,v-1.09,1.48,.1,.08,.26,trim)
    }
  }
  return true
}

// Shallow carved rosettes. Alternating radii form eight lobes around a boss.
function rosette(b,pos,u,y,r,d){
  const point=(i,scale,z)=>pos(u+Math.cos(i*Math.PI/16)*r*scale,y+Math.sin(i*Math.PI/16)*r*scale,z)
  const rim=i=>i%4===0?.78:1
  for(let i=0;i<32;i++){
    b.quad(point(i,.5,d+.04),point(i,rim(i),d),point(i+1,rim(i+1),d),point(i+1,.5,d+.04),
      i%4<2?'#bca58c':'#e0cbb2')
    b.quad(point(i,0,d+.08),point(i,.5,d+.04),point(i+1,.5,d+.04),point(i+1,0,d+.08),cream)
  }
}

// The two ends facing Wilson mirror each other across the mall.
function triplet(b,pos,u,box,sash,ornate){
  sash(u,5.03,1.48,2.1)
  for(const dx of [-1,0,1])sash(u+dx,8.76,.68,2.61)
  if(!ornate)return
  for(const dx of [-1.5,-.5,.5,1.5]){
    box(u+dx,10.06,.25,2.72,.06,.14,sandstone)
    for(let j=0;j<6;j++)box(u+dx,9+j*.42,.15,.17,.15,.08,cream)
  }
  box(u,11.51,3.98,.2,.09,.28,cream)
  box(u,8.19,3.98,.42,.05,.14,'#b8a28c')
  for(let j=-4;j<=4;j++)box(u+j*.43,8.19,.31,.29,.14,.1,sandstone)
  for(const side of [-1,1]){
    box(u+side*1.02,6.94,.14,.82,.09,.18,sandstone)
    for(let i=0;i<5;i++)box(u+side*(.98-i*.16),7.35+i*.12,.21,.18,.12,.22,sandstone)
  }
  rosette(b,pos,u,7.67,.42,.22)
}

// Projecting stair bays seen from Bechtel Mall. Depth, stepped stonework
// and the relief pattern are estimates from the three courtyard photos.
function stairBay(b,pos,u,box,sash){
  const foot=4.4
  box(u,(14.64+foot)/2,4.12,14.64-foot,-.25,1.9,stucco)
  box(u,14.65,4.23,.14,-.25,2.02,cream)
  box(u,13.52,4.24,.14,.7,.23,sandstone)
  for(const sign of [-1,1]){
    box(u+sign*.79,9.28,.16,8.44,.76,.17,cream)
    const low=4.485
    box(u+sign*1.75,(13.555+low)/2,.29,13.555-low,.73,.12,stucco)
  }
  for(const y of [6.4,10.08]){
    sash(u,y,.94,2.37,.7)
    box(u,y-.06,1.45,.12,.8,.32,sandstone)
  }
  for(const y of [5.62,9.37,12.93]){
    box(u,y,1.36,1.04,.73,.08,'#b3997f')
    for(let i=-2;i<=2;i++)
      for(let j=-1;j<=1;j++){
        const size=(i+j)%2?.12:.21
        box(u+i*.25,y+j*.3,size,size,.8,.095,sandstone)
      }
    box(u,y-.54,1.53,.1,.79,.25,cream)
  }
  for(const x of [-1.39,0,1.39])rosette(b,pos,u+x,13.52,x===0?.62:.42,.94)
}

// The south walk at 22:26–22:30 looks through the outer arcade to a
// second, plain arch. The tiled steps and closed doors are entirely behind
// the gallery boundary. Rise and run are estimates. The floor here is
// about 9 cm below the building datum in the terrain mesh.
function merkinStair(b, o, u, len, plane, box, pos) {
  const radius = 1.27, width = 2 * radius, spring = 2.42
  const count = 7, rise = 0.157, run = 0.29, floor = -0.09
  const toe = depth + 0.01, end = toe + count * run, back = end + 0.62
  const landing = floor + count * rise
  const wood = '#493129', tile = '#88564a', iron = '#38302e'
  plane(0, -2, u - radius, ceiling + 2, -depth, '#b69b79')
  plane(u + radius, -2, len - u - radius, ceiling + 2, -depth, '#b69b79')
  arch(b, (x, y, r) => pos(x, y, r - depth), u, spring, radius, o.base + ceiling, back - depth, false)
  plane(u - radius, -2, width, ceiling + 2, -back + 0.015, '#bb9f82')
  for (let i = 0; i < count; i++) {
    const y = floor + i * rise, front = -toe - i * run
    box(u, y + rise / 2, width, rise, front - run / 2, run, tile)
    plane(u - radius, y + rise - 0.015, width, 0.015, front + 0.007, '#ac8170')
    for (let j = -3; j <= 3; j++)
      plane(u + j * width / 8, y, 0.012, rise - 0.015, front + 0.007, '#c6a696')
  }
  box(u, landing - 0.14, width, 0.28, -back + 0.31, 0.62, tile)
  box(u, landing + 1.09, 1.95, 2.18, -back + 0.025, 0.15, wood)
  for (const s of [-1, 1]) {
    const x = u + s * radius
    const at = (y, r, inset = 0) => pos(x - s * inset, y, -r)
    b.quad(at(-2, depth), at(-2, back), at(spring, back), at(spring, depth), '#c7ae8e')
    const low = floor + 1, high = landing + 0.87
    const rail = (y, r) => [at(y, r, 0.07), at(y, r, 0.11),
      at(y + 0.05, r, 0.11), at(y + 0.05, r, 0.07)]
    const foot = rail(low, depth + 0.1), head = rail(high, end)
    for (let j = 0; j < 4; j++) {
      const next = (j + 1) % 4
      b.quad(foot[j], foot[next], head[next], head[j], iron)
    }
    for (const [r, y] of [[depth + 0.1, low], [end, high]])
      box(x - s * 0.05, y + 0.025, 0.12, 0.05, -r, 0.048, iron)
    const leaf = u + s * 0.45
    box(leaf, landing + 0.47, 0.76, 0.69, -back + 0.109, 0.04, '#37241f')
    box(leaf, landing + 1.5, 0.74, 1.1, -back + 0.109, 0.04, '#263c41')
    box(leaf, landing + 1.5, 0.04, 1.1, -back + 0.14, 0.04, wood)
    for (const y of [1.32, 1.68])
      box(leaf, landing + y, 0.74, 0.035, -back + 0.146, 0.04, wood)
  }
}

function flushBay(b,pos,u,box,sash){
  box(u,13.82,4.05,1.75,-.92,1.88,stucco)
  box(u,13.53,4.22,.17,.07,.24,sandstone)
  for(const dx of [-1.45,0,1.45])rosette(b,pos,u+dx,dx?13.53:13.98,dx?.47:.68,.21)
  for(const y of [5.78,10.08])sash(u,y,.92,2.36)
  for(const side of [-1,1])box(u+side*.63,9.22,.14,8.18,.072,.16,sandstone)
  for(const y of [8.53,9.03,9.53,12.88])rosette(b,pos,u,y,.28,.12)
}

export function labFront(b, o, len, plane, box, pos) {
  if (o.code === '024' && lindeCourt(b, o, len, plane, box, pos)) return true
  const f = fronts[o.code]
  if (!f || Math.abs(pos(0,0,0)[0] - f[0]) > .01 || Math.abs(len - Math.abs(f[2]-f[0])) > .01) return false
  const n = f[4], pitch = len / n
  plane(0, ceiling, len, o.h - ceiling, 0, stucco)
  const merkin = o.code === '027'
  if (!merkin) plane(0, -2, len, ceiling+2, -depth, '#b69b79')
  box(len/2, ceiling+.1, len, .2, -depth/2, depth, '#dec6a3')
  const {window,upper,sash}=mallBays(len,plane,box,o.code,true)
  // Mudd has an even number of arches but an odd number of window bays.
  const count=o.code==='023'?13:n
  const stair=merkin?merkinBay:Math.floor(count/2)
  for(let i=0;i<count;i++){
    const center=(i+.5)*len/count
    const west=o.code==='027'?i:count-1-i
    // Film at 1347.1 and 1349.8 seconds: a narrow sash over the west pier,
    // then plain plaster above the sign as far as the next regular sash.
    if(merkin && i===stair)flushBay(b,pos,i*pitch,box,sash)
    else if(i===stair)stairBay(b,pos,center,box,sash)
    else if(o.code!=='025' && west<3){
      triplet(b,pos,center,box,sash,true)
      if(west!==1){
        const divider=center+(west===0?1:-1)*(o.code==='027'?1:-1)*len/count/2
        for(const y of [9.23,10.06,10.89])rosette(b,pos,divider,y,.31,.13)
      }
    }else if(o.code==='027' && i===7)flushBay(b,pos,center,box,sash)
    else if(o.code==='027' && (i===10 || i===11)){
      triplet(b,pos,center,box,sash,false)
      if(i===10)rosette(b,pos,11*pitch,10.58,.52,.14)
    }else if(o.code==='027' && i===n-1){
      // D139 at 1321: the last top light is a pair about a pale pier.
      sash(center,5.02,1.43,2.37)
      for(const side of [-1,1])sash(center+side*.42,8.73,.62,2.13,0,2)
    }else upper(center)
  }
  for (let i=0;i<=n;i++) {
    const x=i*pitch
    box(x,1.56,.82,5.4,-.34,.68,stucco)
    box(x,spring-.042,1.006,.084,-.34,.865,cream)
    box(x,spring-.119,.916,.074,-.34,.79,sandstone)
    box(x,.046,.937,.274,-.34,.791,sandstone)
    box(x,.216,.94,.066,-.34,.795,cream)
    if (i===n) break
    const u=x+pitch/2
    // The vine canopy ends on the west side of the bay before the sign.
    const nearSign = merkin && i >= merkinBay - 2 && i <= merkinBay + 1
    if(nearSign ? i < merkinBay : i%5!==3){
      const [X,Y,Z]=pos(x,4.4,.31)
      const width = merkin && i===merkinBay-1 ? pitch*0.45 : pitch
      vines(b,X-(merkin?0:pitch),Y,Z,width,i%3?1.25:2.4)
    }
    arch(b,pos,u,spring,pitch/2-.41,o.base+ceiling,.68)
    if (merkin && i===merkinBay) merkinStair(b, o, u, len, plane, box, pos)
    else if (merkin && i===n-1) window(u,.87,1.59,1.88,-depth)
    else if (i%6===2) {
      box(u,1.26,1.78,3.12,-depth+.05,.16,'#593528')
      for (const side of [-1,1])
        plane(u+side*.41-.31,1,.62,1.59,-depth+.15,'#263c41')
      box(u,2.92,2.13,.19,-depth+.14,.39,cream)
    } else window(u,.81,1.25,1.93,-depth)
    for (let j = 0; j < 4; j++)
      box(x + (j + .5) * pitch / 4, ceiling - .13, .18, .29, -2.1, 2.93, '#50311f')
  }
  return true
}

export function pavilion(b,y){
  wilsonPavilions(b,arch,y)
}

export function muddGate(b){
  wilsonPavilions(b,arch)
}

function treeBrace(b, x, y, z) {
  // The support rises from the north side to the leaning trunk. Its exact
  // angle and the small vents in the east return are estimates.
  const foot = z - 1.83, dz = 1.42, rise = 2.63
  b.box(x,y+rise/2-.035,foot+dz/2,.093,Math.hypot(dz,rise),.093,'#393933',0,0,Math.atan2(dz,rise))
  for (let i=0;i<10;i++) {
    b.contacts?.box(x,foot+(i+.5)*dz/10,.093,dz/10+.094,0,y-.06+i*rise/10,y+(i+1)*rise/10+.01)
  }
  for (const s of [-1,1]) {
    // The grade rises about 30 cm from one end of the cap to the other.
    const center = y - (s > 0 ? .061 : .147)
    b.box(x+2.809,center,z+s*1.31,.016,.108,.365,'#a39683')
    for (let i=-2;i<=2;i++) b.box(x+2.82,center,z+s*1.31+i*.062,.012,.082,.026,'#786f5e')
  }
}

function northTreeLights(b, x, y, z, ground) {
  for (const s of [-1,1]) {
    const a = x + s*1.48, c = z + s*.25
    b.cyl(a,y+.115,c,.033,.25,'#3d413d')
    b.box(a,y+.34,c,.134,.334,.148,'#2d3230',0,s*.29)
    b.box(a-s*.047,y+.503,c,.102,.018,.119,'#a4a596',0,s*.29)
    b.contacts?.circle(a,c,.128,y-.03,y+.536)
  }
  // Aggregate cylinder and metal top. Keep the cycleway clear on the south.
  const u = -120.68, v = 85.67, base = ground(u,v)
  b.cyl(u,base+.383,v,.318,.846,'#9f9a8c')
  b.cyl(u,base+.826,v,.316,.058,'#655248')
  b.cyl(u,base+.871,v,.249,.048,'#796358')
  b.cyl(u,base+.9,v,.142,.015,'#2b2925')
  b.contacts?.circle(u,v,.32,base-.06,base+.91)
}

export function wells(b,ground){
  courtWall(b,ground)
  hedge(b,ground,-166,103,14,0,1.12,true)
  hedge(b,ground,-144,105,9,0,.88)
  // South edge of the lawn and the low return under the Arms arcade.
  hedge(b,ground,-129.1,103.24,21.2,0,.74)
  for (let i=0; i<20; i++) {
    const x = -129.1 + (i+.5)*1.06, y = ground(x,103.24)
    b.contacts?.box(x,103.24,i===0||i===19 ? 1.98 : 1.08,.96,0,y-.2,y+.8)
  }
  for(const well of treeWells){
    const [x,z,r,cap] = well
    const wide = cap !== undefined
    const y = cap ?? (ground(x,z) + (r>1?.48:.12))
    if(well===bracedWell)treeBrace(b,x,y-.08,z)
    if(well===northWell)northTreeLights(b,x,y-.08,z,ground)
    if(wide)b.contacts?.box(x,z,2*r+.31,2*r+.31,0,.72,y)
    b.box(x,y-(wide ? .295 : .29),z,2*r,.43,2*r,'#644935')
    const wall = wide ? .688 : .64
    const center = y - .03 - wall/2
    for(const s of [-1,1]){
      b.box(x,center,z+s*r,2*r,wall,.23,stucco)
      b.box(x+s*r,center,z,.23,wall,2*r,stucco)
      b.box(x,y-.04,z+s*r,2*r+.31,.082,.31,'#998e82')
      b.box(x+s*r,y-.04,z,.31,.082,2*r-.31,'#998e82')
    }
  }
}
export { arch }

// Estimated covered corners where mapped walks cross the roof edge.
const recess = {
  '023': {west:-173,east:-162.18,back:124.3,side:1,depth:3.11,edges:[0,11]},
  '027': {west:-109.48,east:-103.55,back:60.59,side:-1,depth:4.47,edges:[9,10,11,12]},
}
export function cornerFront(b,o,i,len,h,plane,box){
  const r=recess[o.code]
  if(!r?.edges.includes(i)) return false
  const {west,east,back,side,depth,edges}=r
  const width=east-west, x=(east+west)/2, z=back+side*depth/2
  if(i===edges[0]){
    b.box(x,o.base+4.28,z,width,.16,depth,cream)
    b.box(x,o.base+.1,back,width,8.2,.16,stucco)
    b.box(west,o.base+.1,z,.16,8.2,depth,stucco)
    for(let u=west+1.5;u<east-.8;u+=3){
      b.box(u,o.base+2,back+side*.1,1.45,1.9,.08,'#405253')
      b.box(u,o.base+4.17,z,1,.06,.25,'#fff2cd')
    }
  }
  plane(0,4.2,len,h-4.2,0,stucco)
  // The east wall of North Mudd ends at its recessed gallery wall.
  const start=i===0?depth:0, end=i===11?len-width:len-3.1
  if(side===1) plane(start,-4,end-start,8.2,0,stucco)
  const {upper,window}=mallBays(len,plane,box,o.code)
  const n=Math.round(len/4.1)
  for(let j=0;j<n;j++){
    const u=(j+.5)*len/n
    // No lights behind the South Mudd bridge.
    if(o.code==='023' && i===11 && u>1 && u<13.7)continue
    upper(u,len/n>3 && (j<2||j>=n-2))
    if(side===1 && u>=start+.85 && u<=end-.85)window(u,.81,1.25,1.93,0)
  }
  return true
}
