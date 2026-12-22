import { libraryWalk } from './libraryWalk'
import { arch } from './east'
import { garageFront } from './p3'
import { mallArcade } from './mall'
import { hallSteps } from './hallSteps'
import { facade } from './campus'
import { kelloggFace } from './throopClock'
const stone = '#cfbb9c',
  edge = '#deccb1',
  ink = '#3a3936'
const { PI } = Math

// East-facing library facade. Arched openings are recessed behind stone
// pilasters. The east lawn slopes toward the lower doors.
export function fairchild(b, o, ground) {
  const y = o.base,
    h = 14.9
  b.box(45.48, y + 6.54, 39.27, 15.3, h + 1.82, 42.72, stone)
  b.box(45.48, y + h, 39.27, 15.9, 0.39, 43.13, edge)
  b.box(45.48, y + h + 0.46, 39.27, 13.63, 0.47, 41.6, '#99866c')
  for (let s of [-1, 1]) {
    const f = facade(b, s > 0 ? 53.19 : 37.78, y, 39.27, (s * PI) / 2)
    for (let j = 0; j < 4; j++) {
      const v = j * 3.63
      for (let i = -6; i <= 6; i++) {
        if(i===0 && (j===0 || (s<0 && j===1))) continue
        const u = i * 3.08
        const inner = Math.abs(i) <= 1
        // The east transom starts above the door header. A full-height
        // second-floor window would run its sill through the entrance.
        const transom = s > 0 && i === 0 && j === 1
        const mid = v + (transom ? .3 : 0)
        const w = inner ? 2.54 : 1.68,
          H = j === 0 ? 3.45 : transom ? 1.6 : 2.2
        const r = inner ? 0.051 : 0.18
        f.box(u, mid + 1.98, r, w, H, 0.14, ink)
        for (let k = -1; k <= 1; k++)
          f.box(
            u + (k * (w - 0.08)) / 3,
            mid + 1.98,
            r + 0.085,
            w / 3 - 0.082,
            H - 0.16,
            0.037,
            ['#374449', '#415c6b', '#517383'][(i + 6 + j) % 3],
          )
        for (let k of [0.59, 1.21, 1.81, 2.41, 3.02])
          if (j === 0 || k > (transom ? 1.3 : 0.6))
            f.box(u, v + k, r + 0.13, w, 0.058, 0.075, ink)
        f.box(u, mid + 1.94 - H * 0.5, r + 0.19, w + 0.23, 0.16, 0.33, '#b09977')
        if (inner && j === 2) {
          f.box(u, 8.06, 0.99, 2.66, 1.2, 0.09, ink)
          for (let k = -6; k <= 6; k++)
            f.box(u + k * 0.2, 8.06, 1.05, 0.036, 1.2, 0.043, '#806844')
        }
      }
    }
    for (let u of [-4.86, 4.86, -1.52, 1.52]) {
      b.contacts?.box(s > 0 ? 53.73 : 37.24, 39.27 - s * u,
        1.04, Math.abs(u) > 4 ? .74 : .42, 0, y - .04, y + 11.56)
      f.box(u, 5.76, 0.54, Math.abs(u) > 4 ? 0.74 : 0.42, 11.6, 1.04, edge)
      f.box(u, 11.62, 0.52, 0.92, 0.4, 1.33, stone)
    }
    for (let v of [3.77, 11.49, 14.51])
      if(v===3.77){
        for(const side of [-1,1]) f.box(side*11.58,v,.53,19.31,.23,1.28,edge)
      } else f.box(0, v, 0.53, 42.47, 0.23, 1.28, edge)
    const threshold=s<0?1.6:1.28
    const entry=facade(b,s<0?37.78:53.19,y+threshold,39.27,s*PI/2)
    entry.box(0,1.8,.08,2.64,3.62,.16,ink)
    for(const side of [-1,1]){
      entry.box(side*.64,1.77,.18,1.17,3.32,.06,'#32474b')
      entry.box(side*.13,1.15,.3,.05,.42,.09,'#c79e62')
      entry.box(side*.98,1.8,.24,.055,3.48,.05,ink)
    }
    for(const v of [.3,1.55,2.45]) entry.box(0,v,.24,2.57,.075,.06,ink)
    if(s>0){
      libraryWalk(b,ground)
      continue
    }
    arch(b,facade(b,36.67,y+threshold,39.27,-PI/2),0,2.37,1.2,1.3,4.9,.95,stone,edge)
    for(const side of [-1,1]){
      entry.box(side*1.56,2.44,.78,.51,4.92,.75,stone)
      entry.box(side*2, .73,2.89,.62,1.46,.64,stone)
      entry.box(side*2,1.49,2.89,.74,.09,.76,edge)
      entry.box(side*2,1.07,3.23,.31,.59,.055,ink)
      entry.box(side*10,.04,1,11,.76,1.47,'#465c31')
    }
  }
  // Four shallow risers meet a terracotta landing on the west.
  const top=y+1.6
  b.tread(35.8,top-.5,39.27,4,1,8.4,'#ad6347')
  for(let i=0;i<4;i++)
    b.tread(32.05+i*.5,top-.45-(3-i)*.15,39.27,.502,.9,8.4,edge)
  for(let i=-8;i<=8;i++)
    b.box(35.8,top+.003,39.27+i*.48,4,.01,.019,'#d5b79e')
  for(let i=0;i<8;i++)
    b.box(33.8+i*.5,top+.004,39.27,.019,.01,8.4,'#d5b79e')
  for(const dz of [-4,-1.28,1.28,4]){
    const z=39.27+dz
    // Seat posts inside the first tread and landing, flush with the rail.
    for (const [x,base] of [[31.95,top-.45],[33.95,top]])
      b.cyl(x,base+.46,z,.037,1.04,'#191919')
    b.box(32.95,top+.755,z,Math.hypot(2,.45),.067,.067,'#191919',0,Math.atan2(.45,2))
    b.box(34.135,top+.98,z,.37,.067,.067,'#191919')
  }
}
export function kellogg(b, o) {
  const {base:y,h}=o, white='#eee4d7', trim='#d5c5b1', bronze='#334949'
  b.box(14.74,y+h/2-1.6,135.48,22.42,h+3.2,15.54,white)
  for(const [v,w,H,c] of [[h-.46,.48,.19,'#b9b3a7'],[h-.28,.65,.18,trim],[h-.08,.26,.16,white]])
    b.box(14.74,y+v,135.48,22.42+w,H,15.54+w,c)
  // Solid walls above the brick walk and on the rear elevation.
  for(const d of [-1,1]){
    const face=facade(b,14.74,y,135.48+d*7.77,d>0?0:PI)
    const columns = d < 0 ? [-10.31,-5.15,0,5.15,10.31] : [-10.31,-3,3,10.31]
    for(const u of columns){
      face.box(u,h/2-.7,.12,1.1,h+1.4,.27,white)
      if(d<0) {
        face.box(u,h-.28,.2,1.25,.71,.34,white)
        face.box(u,h-.67,.22,1.19,.16,.39,trim)
        for(let j=0;j<3;j++)
          face.box(u,h-.9-j*.167,.28,.76-j*.2,.17,.16,trim)
      }
    }
    if(d<0) {
      for(const u of [-9.49,-5.97])face.box(u,9.37,.032,.075,6.04,.079,trim)
      for(const v of [6.35,12.39])face.box(-7.73,v,.038,3.61,.066,.079,trim)
      face.box(-7.73,5.1,.07,.64,.13,.15,trim)
      kelloggFace(b)
    }
    for(const v of [4.12,h-.65])face.box(0,v,.14,22.6,.1,.36,trim)
  }
  const {box,pt}=facade(b,25.95,y,135.48,PI/2)
  for(const d of [-1,1]){
    box(d*6.46,h/2-.5,.16,2.47,h+1.12,.36,white)
    box(d*6.46,h-.47,.31,2.64,.25,.46,trim)
    box(d*4.89,9.52,.04,.072,5.36,.1,trim)
  }
  for(const v of [4.12,6.82,12.21])box(0,v,.06,10.53,.097,.14,trim)
  for(const u of [-3,0,3]){
    box(u,5.86,.054,.24,.76,.12,'#998c78')
    box(u,6.15,.12,.23,.09,.08,'#655847')
  }
  // The east path ends left of the bronze tablet.
  const u=-3.12
  box(u,1.32,.17,2.24,3.25,.36,trim)
  box(u,1.23,.35,1.91,3.01,.12,white)
  for(const d of [-1,1]){
    const c=u+d*.41
    box(c,1.41,.43,.71,2.09,.07,'#242d32')
    box(c,1.41,.48,.037,2.1,.05,trim)
    for(const v of [.91,1.41,1.91])box(c,v,.48,.72,.037,.05,trim)
    box(u+d*.09,1,.53,.04,.34,.07,'#96754a')
    box(u+d*1.45,2.48,.25,.17,.47,.28,ink)
    box(u+d*1.45,2.51,.4,.112,.3,.04,'#ffedc7')
    box(d*1.1,4.12,.18,.37,.95,.36,trim)
    box(d*1.1,4.64,.24,.59,.13,.5,white)
  }
  box(0,3.71,.21,1.03,1.37,.23,bronze)
  box(0,3.71,.33,.89,1.23,.06,'#46635e')
  for(let j=0;j<24;j++){
    const arc=(k,r,v,a)=>pt(r*Math.cos(k*PI/24),v+a*Math.sin(k*PI/24),.34)
    for(const [r,v,a,t,c] of [[.48,4.39,.44,.44,bronze],[1.44,4.67,.58,.14,trim],[1.49,4.84,.54,.06,white]])
      b.quad(arc(j+1,r-t,v,a-t),arc(j,r-t,v,a-t),arc(j,r,v,a),arc(j+1,r,v,a),c,.83)
  }
}

export function campusEntrances(b, ground, sign) {
  for(const [j,text] of ['KELLOGG','RADIATION','LABORATORY'].entries())
    sign(26.26,135.48,3.44-j*.17-ground(26.26,135.48),.84,text,PI/2,null,'#c2b48e',.16)
  mallArcade(b)
  sign(
    54.48,
    39.27,
    3.41-ground(54.48,39.27),
    9.76,
    'SHERMAN FAIRCHILD LIBRARY',
    PI / 2,
    '#a29172',
    '#2d251f',
    0.73,
  )
  for(const [v,w,text] of [[4.73,2.52,'SHERMAN FAIRCHILD'],[4.39,1.38,'LIBRARY']])
    sign(36.64,39.27,v,w,text,-PI/2,stone,'#614d35',.31)
  // California Avenue garage is below North Field. Only its headwall,
  // mouth and descending retaining walls stand above the turf.
  garageFront(b, ground)
  const garage = facade(b, -64, ground(-64, 402), 402, PI / 2)
  b.box(-64,-5.4,404.775,.88,3.15,6.45,"#a1907a")
  b.box(-64,-5.4,396.5,.88,3.15,1,"#a1907a")
  garage.box(0, 2.64, 0.62, 11.98, 0.24, 1.36, stone)
  for (let s of [-1, 1]) {
    garage.box(s * 5.74, 1.13, 4.1, 0.47, 3.3, 8.7, '#a89b88')
    garage.box(s * 5.74, 2.77, 4.1, 0.56, 0.16, 8.7, edge)
    garage.box(s * 4.47, 0.78, 0.62, 0.13, 2.87, 0.14, '#f3b23b')
  }
  sign(
    -63.15,
    402,
    2.87,
    10.32,
    'P3   CALIFORNIA PARKING STRUCTURE',
    PI / 2,
    '#776857',
    '#f3efe5',
    0.74,
  )
}
