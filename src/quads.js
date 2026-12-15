import { libraryWalk } from './libraryWalk'
import { arch } from './east'
import { garageFront } from './p3'
import { mallArcade, northSteps } from './mall'
import * as T from 'three'
import { facade } from './campus'
const stone = '#cfbb9c',
  edge = '#deccb1',
  ink = '#3a3936'
const { PI, sin, cos } = Math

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
        const w = inner ? 2.54 : 1.68,
          H = j === 0 ? 3.45 : 2.2
        const r = inner ? 0.051 : 0.18
        f.box(u, v + 1.98, r, w, H, 0.14, ink)
        for (let k = -1; k <= 1; k++)
          f.box(
            u + (k * (w - 0.08)) / 3,
            v + 1.98,
            r + 0.085,
            w / 3 - 0.082,
            H - 0.16,
            0.037,
            ['#374449', '#415c6b', '#517383'][(i + 6 + j) % 3],
          )
        for (let k of [0.59, 1.21, 1.81, 2.41, 3.02])
          if (j === 0 || k > 0.6)
            f.box(u, v + k, r + 0.13, w, 0.058, 0.075, ink)
        f.box(u, v + 1.94 - H * 0.5, r + 0.19, w + 0.23, 0.16, 0.33, '#b09977')
        if (inner && j === 2) {
          f.box(u, 8.06, 0.99, 2.66, 1.2, 0.09, ink)
          for (let k = -6; k <= 6; k++)
            f.box(u + k * 0.2, 8.06, 1.05, 0.036, 1.2, 0.043, '#806844')
        }
      }
    }
    for (let u of [-4.86, 4.86, -1.52, 1.52]) {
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
      libraryWalk(b)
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
    for(const i of [0,1]) b.cyl(31.8+2*i,top+.48+i*.6,z,.037,1,'#191919')
    b.box(32.8,top+.68,z,Math.hypot(2,.6),.067,.067,'#191919',0,Math.atan2(.6,2))
    b.box(34.06,top+.98,z,.52,.067,.067,'#191919')
  }
}
export function kellogg(b, o) {
  const y = o.base
  b.box(14.74, y + 2.62, 135.48, 22.42, 11.68, 15.54, '#cbb597')
  b.box(14.74, y + 8.57, 135.48, 22.9, 0.34, 16.13, edge)
  const f = facade(b, 14.74, y, 127.62, PI)
  for (let u of [-10.87, -3, 2.98, 10.88])
    f.box(u, 4, 0.16, 0.56, 8.92, 0.43, edge)
  for (let u of [-7, 7]) {
    f.box(u, 2.49, 0.28, 2.58, 5.29, 0.31, edge)
    f.box(u, 2.17, 0.46, 2.07, 4.64, 0.19, '#433529')
    for (let k of [-1, 1])
      f.box(u + k * 0.44, 2.21, 0.583, 0.78, 3.93, 0.06, '#374449')
    f.box(u, 4.93, 0.62, 2.89, 0.19, 1.09, stone)
  }
  // Round clock and projecting cap on the north approach.
  const disk = new T.CylinderGeometry(1, 1, 1, 48)
  b.shape(
    disk,
    ...f.pt(0, 5.12, 0.17),
    1.49,
    0.24,
    1.49,
    '#eee9d9',
    0,
    0,
    PI / 2,
  )
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    b.box(
      ...f.pt(1.24 * sin(a), 5.12 + 1.24 * cos(a), 0.303),
      0.086,
      0.22,
      0.065,
      ink,
      PI,
      a,
    )
  }
  for (let a of [-1.1, 2.65])
    b.box(
      ...f.pt(0.47 * sin(a), 5.12 + 0.47 * cos(a), 0.37),
      0.079,
      1.17,
      0.061,
      ink,
      PI,
      -a,
    )
  f.box(0, 8.02, 0.27, 22.87, 0.2, 0.64, edge)
  for (let i of [-1, 1]) {
    const side = facade(b, 14.74 + i * 11.25, y, 135.48, (i * PI) / 2)
    for (let k = -2; k <= 2; k++) {
      side.box(k * 3.12, 5.25, 0.115, 1.24, 2.17, 0.33, edge)
      side.box(k * 3.12, 5.24, 0.297, 1.05, 1.91, 0.112, '#374449')
    }
  }
}

export function campusEntrances(b, ground, sign) {
  mallArcade(b)
  northSteps(b, ground)
  const f = facade(b, 8.5, ground(8.5, -34.67), -34.66, 0)
  f.box(0, 3.49, -0.33, 12.14, 0.29, 1.98, edge)
  f.box(0, 1.49, -0.71, 11.21, 3.64, 0.69, ink)
  for (let i = -3; i <= 3; i++) {
    f.box(i * 1.51, 1.6, -0.31, 1.38, 3.11, 0.17, '#315565')
    f.box(i * 1.51, 1.46, -0.21, 0.046, 2.98, 0.09, edge)
  }
  for (let i of [-1, 1]) f.box(i * 5.7, 1.57, 0.32, 0.41, 3.69, 0.5, edge)
  sign(
    8.5,
    -33.94,
    3.72,
    11.5,
    'BAXTER HALL   ·   RAMO AUDITORIUM',
    0,
    '#404542',
    '#f4e6cb',
    0.746,
  )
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
  garage.box(0, 1.12, 0, 11.88, 3.15, 0.88, '#a1907a')
  garage.box(0, 0.79, 0.456, 9.21, 2.87, 0.135, '#242526')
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
