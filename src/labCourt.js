import { hedge, vines } from './walkDetails'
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

// Estimated curb sizes, staggered seat walls and Wilson gate from both directions.
export const treeWells = [
  [-210,86,1],[-208,96,1],[-198,86,1],[-198,96,1],[-184,84,3],[-184,97,1],
  [-170,97,2.8],[-161,84,2.7],[-154,97,1],[-141,84,2.6],[-137,97,2.7],
  [-124,84,2.6],[-118,97,2.7],[-110,84,1],
]
const bollards=[-2.1,-.7,.7,2.1]
export function courtPlanting(x, z) {
  return x > -213 && x < -104 && z > 78 && z < 106
}
export function wellBarrier(x, z, height, pad) {
  const u=Math.abs(x+218.3), v=Math.abs(z-113)
  if(Math.max(u,v)<2.9+pad)
    return height<7.72 && (height>=5.4 || (Math.max(u,v)>1.66-pad &&
      (Math.min(u,v)+pad)**2+Math.max(0,height-3.04)**2>=1.66**2))
  if(Math.abs(x+218)<.52+pad){
    const d=Math.abs(z-91.1)
    if(d>2.96-pad && d<(z<91.1?11.12:18.86)+pad && height<(d<4+pad?1.86:1.08))return true
    if(height<.86 && Math.abs(x+218)<.068+pad && bollards.some(k=>Math.abs(z-91.1-k)<.068+pad))return true
  }
  return courtPlanting(x, z) && treeWells.some(([a, c,r]) =>
    Math.max(Math.abs(x - a), Math.abs(z - c)) < (height < (r>1?.48:.12) ? r : height < 6 ? 0.17 : 0) + pad && height < 6)
}

// Carve the gallery out of the surveyed footprint, including the corner
// pavilion. Keep solid piers at the spring lines and closed end walls.
export function galleryOpen(o, x, z, y) {
  const f = fronts[o.code]
  if (!f) return false
  const h = y - o.base
  const corner = recess[o.code]
  if (corner && h < 4.2 && x > corner.west && (z-corner.back)*corner.side > 0) return true
  if (o.code === '025' && x > -105.5 && z > 111.08 && z < 113.65 && h < ceiling) return true
  if (o.code === '027' && x > -105 && z > 74.35 && z < 76.9 && h < ceiling) return true
  // Through the pavilion's east arch into the rear of the gallery.
  if (o.code === '027' && h < ceiling && x > -216.65 && x < -211.5 &&
      z > 74.32 && z < 77.12) return true
  if (o.code === '027' && x < -212.15) {
    const u = Math.abs(x + 218.3), v = Math.abs(z - 75.32)
    if (h >= 5.4) return false
    if (u < 2.25 && v < 2.25) return true
    return Math.min(u, v) ** 2 + Math.max(0, h - 3.04) ** 2 < 1.66 ** 2
  }
  const [a, b, end, last, n] = f
  const t = (x - a) / (end - a), d = (b + (last - b) * t - z) * Math.sign(end - a)
  if (t <= 0 || t >= 1 || d > depth || h >= ceiling) return false
  const pitch = Math.abs(end - a) / n
  const offset = Math.abs((t * n % 1) - 0.5) * pitch
  return (d > 0.68 && Math.min(t, 1 - t) * n * pitch > 0.32) ||
    offset ** 2 + Math.max(0, h - spring) ** 2 < (pitch / 2 - 0.41) ** 2
}

function arch(b, pos, u, y, radius, top, thickness) {
  const point = (j, r, d) =>
    pos(u + r * Math.cos(j * Math.PI / 18), y + r * Math.sin(j * Math.PI / 18), d)
  for (let j = 0; j < 18; j++) {
    const a = point(j, radius, 0), c = point(j + 1, radius, 0)
    const A = point(j, radius, -thickness), C = point(j + 1, radius, -thickness)
    b.quad(a, c, C, A, sandstone)
    for (const [l, r] of [[a,c],[A,C]])
      b.quad(l, r, [r[0], top, r[2]], [l[0], top, l[2]], stucco)
    b.quad(point(j, radius, .025), point(j+1, radius, .025),
      point(j+1, radius+.12, .025), point(j, radius+.12, .025), cream)
  }
}

// Use the Bechtel Mall bays on the other Arms and Linde Laboratory walls.
// Bay spacing outside the gallery is estimated from its nine arches.
function mallBays(len, plane, box) {
  for (const [y, h, d, color] of [
    [4.32,.12,.12,sandstone], [4.43,.11,.17,cream],
    [8.5,.19,.22,sandstone], [8.65,.13,.28,cream],
    [11.86,.14,.16,sandstone], [12,.12,.21,cream], [13,.18,.14,cream],
  ]) box(len/2, y, len, h, 0, d*2, color)
  function window(u, y, w, h, s) {
    plane(u-w/2, y, w, h, s+.038, '#302f2d')
    plane(u-w/2+.07, y+.07, w-.14, h-.14, s+.05, '#40505a')
    box(u,y+h/2,.04,h,s+.067,.04,'#282725')
    for (let j=1;j<5;j++)
      plane(u-w/2, y+h*j/5, w, .04, s+.08, '#292827')
    box(u,y-.06,w+.31,.12,s+.08,.24,sandstone)
    box(u,y+h+.08,w+.29,.16,s+.07,.22,cream)
  }
  function upper(u, paired) {
    window(u,5.27,1.18,2.15,0)
    box(u,7.72,.32,.38,.11,.16,cream)
    if (paired) {
      for (const side of [-1,1]) {
        window(u+side*.69,9.08,.68,2.39,0)
        box(u+side*1.19,10.3,.18,2.81,.09,.25,cream)
      }
    } else window(u,9.1,1.02,2.12,0)
  }
  return { window, upper }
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

export function labSides(o,i,len,plane,box,pos,ground){
  if(o.code==='037')return lindeHall(o,i,len,plane,box,pos,ground)
  const arms=o.code==='025'
  const kerckhoff=o.code==='027'
  if(!arms && !kerckhoff && o.code!=='024')return false
  // Keep the eastern exit of the Arms gallery open.
  const end=arms && i===11 ? len-depth : len
  plane(0,ceiling,len,o.h-ceiling,0,stucco)
  const start=kerckhoff&&i===2 ? depth : 0
  plane(start,-4,end-start,ceiling+4,0,stucco)
  const {window,upper}=mallBays(len,plane,box)
  if(o.code==='024' && i===0){
    // Preserve the photographed triple lights beneath the observatory.
    const m=len/2
    for(let j=-1;j<=1;j++)window(m+j*1.38,2.9,1.15,4.4,0)
    for(let j=-1.5;j<2;j++)box(m+j*1.38,5.1,.22,5,.21,.41,sandstone)
    box(m,7.65,5,.68,.09,.19,sandstone)
    for(const s of [-1,1])window(m+s*5.73,4,1,2,0)
    for(let j=-2;j<=2;j++)window(m+3*j,.25,.75,1.22,0)
    return true
  }
  if(len<2.6)return true
  const n=Math.round(len/4.2), pitch=len/n
  // Keep doors aligned with their existing stair landings.
  const oldCount=Math.round(len/(arms?4.4:4))
  const door=oldCount>=4 ? (Math.floor(oldCount/2)+.5)*len/oldCount : -10
  if(door>0)entrance(o,door,pos,ground,box,plane)
  for(let j=0;j<n;j++){
    const u=(j+.5)*pitch
    upper(u,pitch>3 && (j<3 || j>=n-3))
    if(u>start+.83 && u<end-.83 && Math.abs(u-door)>1.85)window(u,.81,1.25,1.93,0)
  }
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
  if(len<2.35)return true
  if(len>5){
    for(const u of [.66,len-.66]){
      box(u,h/2-1,1.32,h+2,.06,.18,plaster)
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

export function labFront(b, o, len, plane, box, pos) {
  const f = fronts[o.code]
  if (!f || Math.abs(pos(0,0,0)[0] - f[0]) > .01 || Math.abs(len - Math.abs(f[2]-f[0])) > .01) return false
  const n = f[4], pitch = len / n
  plane(0, ceiling, len, o.h - ceiling, 0, stucco)
  plane(0, -2, len, ceiling+2, -depth, '#b69b79')
  box(len/2, ceiling+.1, len, .2, -depth/2, depth, '#dec6a3')
  for (const end of o.code === '027' ? [] : o.code === '025' ? [len] : [0, len])
    box(end, 1.6, .42, 5.4, -depth/2, depth, stucco)
  const {window,upper}=mallBays(len,plane,box)
  for (let i=0;i<=n;i++) {
    const x=i*pitch
    box(x,1.56,.82,5.4,-.34,.68,stucco)
    box(x,spring-.07,.98,.15,-.34,.85,cream)
    box(x,.14,.95,.45,-.34,.8,sandstone)
    if (i===n) break
    const u=x+pitch/2
    if(i%5!==3){
      const [X,Y,Z]=pos(x,4.4,.31)
      vines(b,X-(o.code==='027'?0:pitch),Y,Z,pitch,i%3?1.25:2.4)
    }
    arch(b,pos,u,spring,pitch/2-.41,o.base+ceiling,.68)
    if (i%6===2) {
      box(u,1.26,1.78,3.12,-depth+.05,.16,'#593528')
      for (const side of [-1,1])
        plane(u+side*.41-.31,1,.62,1.59,-depth+.15,'#263c41')
      box(u,2.92,2.13,.19,-depth+.14,.39,cream)
    } else window(u,.81,1.25,1.93,-depth)
    for (let j = 0; j < 4; j++)
      box(x + (j + .5) * pitch / 4, ceiling - .13, .18, .29, -2.1, 2.93, '#50311f')
    upper(u,i<3 || i>=n-3)
  }
  return true
}

export function pavilion(b,y) {
  gate(b,y,75.32)
}

function gate(b,y,z){
  const x=-218.3
  for(const a of [-1,1]) for(const c of [-1,1])
    b.box(x+a*2.28,y+2.38,z+c*2.28,1.24,6.06,1.24,stucco)
  for(const s of [-1,1]){
    arch(b,(u,v,d)=>[x+u,y+v,z+s*(2.9+d)],0,3.04,1.66,y+5.4,1.24)
    arch(b,(u,v,d)=>[x+s*(2.9+d),y+v,z+u],0,3.04,1.66,y+5.4,1.24)
  }
  b.box(x,y+5.57,z,5.85,.36,5.85,cream)
  b.box(-213.77,y+4.33,z,3.3,.42,5,stucco)
  for(const s of [-1,1]){
    b.box(x+s*2.69,y+5.93,z,.43,.58,5.82,stucco)
    for(let j=-1;j<=1;j++)b.box(x+s*2.69,y+6.26,z+j*1.6,.54,j?.25:.76,1.78,cream)
    b.box(x,y+5.99,z+s*2.68,5.7,.51,.45,stucco)
  }
  b.cyl(x,y+5.85,z,2.7,.32,stucco)
  const point=(i,j)=>[x+2.58*Math.cos(i*.15708)*Math.cos(j*Math.PI/20),y+6+1.72*Math.sin(i*.15708),z+2.58*Math.cos(i*.15708)*Math.sin(j*Math.PI/20)]
  for(let i=0;i<10;i++)for(let j=0;j<40;j++)
    b.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),(i+j)%3?'#48889e':'#649eaa')
}

export function muddGate(b,ground){
  gate(b,ground(-218.3,113),113)
}

export function wells(b,ground){
  for(const k of bollards){
    const z=91.1+k,y=ground(-218,z)
    b.cyl(-218,y+.41,z,.065,.87,'#25212a')
    for(const v of [.75,.81])b.cyl(-218,y+v,z,.067,.023,'#d7d4cd')
  }
  for(const side of [-1,1]){
    const z=91.1+side*3.46,y=ground(-218,z),length=side<0?7.66:15.4
    b.box(-218,y+.78,z,1,2,1,stucco)
    b.box(-218,y+1.81,z,1.1,.1,1.1,'#87796a')
    b.box(-218.52,y+1.24,z,.06,.26,.62,'#62412c')
    b.box(-218,y+.37,z+side*length/2,.39,1.35,length,stucco)
    b.box(-218,y+1.06,z+side*length/2,.48,.08,length,sandstone)
    hedge(b,ground,-217.46,z+side,0,side*(length-1),1.15)
    for(const x of [-219.1,-220])hedge(b,ground,x,z+side*.53,0,side*(length-.94),1.36,true)
  }
  hedge(b,ground,-166,101,14,0,1.12,true)
  hedge(b,ground,-144,105,9,0,.88)
  for(const [x,z,r] of treeWells){
    const y=ground(x,z),h=r>1?.48:.12
    b.box(x,y+h-.29,z,2*r,.43,2*r,'#644935')
    for(const s of [-1,1]){
      b.box(x,y+h-.35,z+s*r,2*r,.64,.23,stucco)
      b.box(x+s*r,y+h-.35,z,.23,.64,2*r,stucco)
      b.box(x,y+h-.04,z+s*r,2*r+.31,.082,.31,'#998e82')
      b.box(x+s*r,y+h-.04,z,.31,.082,2*r-.31,'#998e82')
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
  const start=i===0?depth:0, end=i===11?len-width:len
  if(side===1) plane(start,-4,end-start,8.2,0,stucco)
  const {upper,window}=mallBays(len,plane,box)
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
