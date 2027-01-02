import { CylinderGeometry, TorusGeometry } from 'three'
import { neutralWash } from '../../engine/lighting'
import {
  barnBase, barnPoint, barnLocal, barnYaw, barnWalls, barnSolids, benches, presses,
  flyLeft, flyRight, flyNorth, flySouth, sailHeight, sailSpans,
} from './barnPlan'

const frame = '#763f30', black = '#292932', zinc = '#abaeac', ivory = '#e0d6be'
const plate = new CylinderGeometry(1,1,1,8)
const ring = new TorusGeometry(.112,.016,5,12)

// No separate scene or interior transition. Keep the roof, open doors,
// posts and equipment in the same outdoor bins as the running track.
export function trackBarn(b) {
  barnSolids((x,z,w,d,a,lo,hi,wall) => {
    const add = wall ? b.contacts.wall : b.contacts.box
    add(x,z,w,d,a,lo,hi)
  })
  sailSpans((a,d,e,f) => b.quad(a,d,e,f,'#686d6b'))
  for (const i of [0,1]) for (const j of [0,1]) {
    const h = sailHeight(i,j)
    b.beam(i?flyRight:flyLeft,barnBase+(h-.94)/2,j?flySouth:flyNorth,
      .125,h+1.06,.125,i?'#ce582e':'#7e817d')
  }

  const at = (u,y,v) => {
    const [x,z] = barnPoint(u,v)
    return [x, barnBase+y, z]
  }
  const box = (u,y,v,w,h,d,t,roll=0,pitch=0) =>
    b.box(...at(u,y,v),w,h,d,t,barnYaw,roll,pitch)
  const quad = (p,q,r,s,t) => b.quad(at(...p),at(...q),at(...r),at(...s),t)
  const start = b.count
  for (const [u,v,w,d,lo,hi] of barnWalls) {
    const foot = Math.max(0,lo)
    if (lo<0) box(u,lo/2,v,w,-lo,d,'#a59987')
    box(u,(hi+foot)/2,v,w,hi-foot,d,ivory)
  }
  for (const sign of [-1,1]) {
    // Shallow twin slopes and folded edge flashing.
    box(0,3.773,2.61*sign,18.54,.128,5.233,'#bebbb0',0,sign*.028)
    box(0,3.684,sign*5.19,18.57,.17,.089,'#4e5254')
    box(9.23*sign,3.754,0,.089,.22,10.44,'#555955')
    box(0,.122,4.91*sign,17.9,.19,.035,'#615958')
    for (const u of [-8.83,-3.94,1.46,6.83,8.84]) {
      box(u,1.814,4.84*sign,.154,3.6,.185,frame)
      box(u,3.566,2.44*sign,.151,.19,5.04,frame,0,sign*.028)
    }
    for (const v of [1.7,3.9])
      box(0,3.61-v*.028,sign*v,17.9,.104,.089,frame)
  }
  box(0,3.858,0,18.6,.09,.21,'#87877e')
  box(-9.15,2.953,1.76,.102,.13,4.29,'#7c7d77')
  box(-9.15,2.272,-2.83,.102,.108,1.42,'#7c7d77')
  for (const v of [-3.46,-2.2,-.3,3.82]) {
    const h = v < -1 ? 2.22 : 2.9
    box(-9.105,h/2,v,.18,h,.082,'#666459')
  }
  // Dark interlocking mats across the full pad. Their narrow joints
  // fade with the near detail and never cut the walking mesh.
  box(0,-.017,0,17.95,.094,9.89,'#525153')
  b.fine(()=>{
    for (let i=-5;i<=5;i++) box(i*1.5,.032,0,.013,.003,9.85,'#29292a')
    for (let j=-3;j<=3;j++) box(0,.033,j*1.5,17.86,.002,.013,'#2b2b2d')
    // Use paired lines instead of extruding every thin corrugation.
    for (const [u,v,w,d,lo,h] of barnWalls) for (const side of [-1,1]) {
      const long = w>d, length = Math.max(w,d), count = Math.ceil(length/.277)
      for (let i=0;i<count;i++) {
        const p = length*((i+.5)/count-.5), a = .085*side
        const pt = (e,y) => long ? [u+p+e,y,v+a] : [u+a,y,v+p+e]
        const rib = (l,r,t) => quad(pt(l,Math.max(0,lo)),pt(r,Math.max(0,lo)),pt(r,h),pt(l,h),t)
        rib(-.019,.003,'#978a75')
        rib(.003,.025,'#f2ecd9')
      }
    }
    for (const [u,v,y,w,h,t] of [
      [-9.12,-1.58,1.83,.41,.36,'#a55d37'],[-9.12,-1.01,1.89,.39,.27,'#77a2ad'],
      [-9.12,-1.6,1.23,.6,.67,black],[-9.12,-1,1.42,.41,.41,'#faf4db'],
      [-9.12,4.28,1.48,.25,.46,'#b95034'],
    ]) box(u,y,v,.027,h,w,t)
    for (const y of [1.06,1.23,1.4]) box(-9.14,y,-1.6,.016,.062,.46,'#dfbc44')
  })
  // The shed lights fall on what faces into it, not on the roof or the outer
  // face of a wall. Each vertex takes the side of its whole triangle.
  b.uplight(start,(x,y,z,red,i)=>facesIn(b.p,i-i%3) ? neutralWash(.14) : 0)
  for (const u of [-6.49,-1.24,4.22])
    for (const v of [-2.57,2.57]) for (const du of [-.92,.92])
      box(u+du,3.57,v,.032,.389,.042,zinc)
  const lamps = b.count
  for (const u of [-6.49,-1.24,4.22]) {
    box(u,3.745,0,1.75,.026,1.27,'#eee6cb')
    for (const side of [-1,1]) box(u,3.361,2.57*side,2.38,.068,.209,'#fbf4d8')
  }
  // Keep the strips on in daylight. The common lamp mask adds dusk.
  b.shade(lamps,(_,y)=>y-barnBase>3.6 ? 1.65 : 4.2)
  b.uplight(lamps,()=>neutralWash(.92))
  for (const u of [-5.9,1.2,6.21]) {
    const [x,z] = barnPoint(u,0)
    b.fixtures.push([x,barnBase+3.38,z,4.66,.47])
  }
  // Drop the small discs with their stands beyond the near range.
  b.fine(()=>equipment(b,at,box))
}

// Whether the triangle from this vertex lies inside the middle of the end
// walls, side walls and roof slabs.
function facesIn(p,i) {
  const mean = (axis) => (p[3*i+axis]+p[3*i+3+axis]+p[3*i+6+axis])/3
  const [u,v] = barnLocal(mean(0),mean(2))
  return Math.abs(u)<9.02 && Math.abs(v)<5.01 && mean(1)-barnBase<3.846-.028*Math.abs(v)
}

// The two L-shaped tiers hold small weights. Compact octagonal plates
// share the existing near-detail pass with overhead straps and buckles.
function equipment(b,at,box) {
  const disk = (u,y,v,r,length,t,across=false) =>
    b.shape(plate,...at(u,y,v),r,length,r,t,barnYaw+(across?Math.PI/2:0),Math.PI/2)
  const start = b.count
  for (const [u,v,w,d] of [[4.62,-4.48,7.88,.72],[8.46,-2.13,.72,4.36]]) {
    const side = d>w, length = Math.max(w,d)
    const p = (i,y) => [u+(side?0:i),y,v+(side?i:0)]
    for (const i of [-.47,0,.47]) box(...p(length*i,.46),.068,.9,.068,zinc)
    for (const y of [.38,.83]) {
      box(u,y,v,w,.084,d,black)
      b.fine(()=>{
        const n = Math.floor(length/.49)
        for (let i=0;i<n;i++) {
          const offset = length*((i+.5)/n-.5)
          const r = (y < .5 ? .122 : .095)-.022*i/n
          box(...p(offset,y+.046+r),side?.37:.037,.037,side?.037:.37,zinc)
          for (const direction of [-1,1]) {
            const a = .15*direction
            const [x,h,z] = p(offset,y+.046+r)
            disk(x+(side?a:0),h,z+(side?0:a),r,.119,'#28292c',!side)
          }
        }
      })
    }
  }
  box(3.75,1.87,-4.89,3.42,1.95,.05,'#92a3a1')
  for (const u of [2.04,3.75,5.46]) box(u,1.87,-4.86,.043,1.99,.04,zinc)
  for (const h of [.901,2.84]) box(3.75,h,-4.86,3.46,.039,.041,zinc)
  box(7.21,1.84,-4.894,1.86,.93,.055,'#bb8658')
  for (let i=0;i<4;i++) box(6.59+i*.4,2-.07*(i%3),-4.853,.29,.4,.021,ivory)
  for (const [u,v] of benches) {
    box(u,.464,v,1.48,.116,.36,black)
    for (const i of [-.55,.55]) {
      box(u+i,.247,v,.081,.426,.092,zinc)
      box(u+i,.069,v,.105,.082,.568,zinc)
    }
  }

  // Red steel cage down the north wall, paired rings hung off the truss.
  const red = '#cb3823'
  for (const v of [-4.69,-2.74]) {
    for (const u of [-6.29,-4.31,-2.33,-.39]) {
      box(u,1.425,v,.089,2.85,.089,red)
      if (v< -4) box(u,2.72,-3.72,.08,.07,1.95,black)
    }
    box(-3.34,2.78,v,5.96,.067,.067,black)
  }
  for (const u of [-5.29,-3.22,-1.23]) {
    box(u,.231,-4.27,.84,.39,.84,'#302f33')
    box(u,.46,-4.27,.83,.052,.83,'#49494b')
  }
  b.fine(()=>{
    for (const v of [-1.6,-.87]) {
      box(-3.94,2.862,v,.035,1.332,.047,'#282729')
      box(-3.94,2.55,v,.05,.14,.059,zinc)
      b.shape(ring,...at(-3.94,2.11,v),1,1,1,'#d7aa77',barnYaw+1.39)
    }
  })

  for (const [i,u] of presses.entries()) {
    for (const side of [-1,1]) {
      const x = u+side*.71
      box(x,1.28,4.26,.095,2.5,.092,black)
      box(x,.087,3.7,.135,.122,1.99,black)
      box(x,1.01,3.92,.095,.103,.84,zinc)
      box(x,1.497,4.19,.096,.063,.214,'#797a78')
      box(x,1.536,4.106,.096,.085,.048,black)
      box(x,.54,4.22,.092,.09,.137,black)
      box(x+side*.134,.54,4.18,.284,.048,.048,zinc)
      b.fine(()=>{
        disk(u+side*.9,1.54,4.17,.226,.124,i===1?'#2e8155':'#212126')
        disk(u+side*.9,.54,4.18,.236,.156,i===2?'#2a5370':'#232529')
      })
    }
    box(u,2.47,4.25,1.5,.123,.11,black)
    box(u,1.54,4.17,2.18,.038,.038,zinc)
    box(u,.42,3.14,.425,.139,1.43,black)
    box(u,.24,3.14,.144,.438,1,zinc)
  }
  box(7.89,1.08,3.21,.82,2.1,.74,zinc)
  for (const v of [2.06,3.93]) {
    box(7.64,1.09,v,.12,2.14,.13,ivory)
    box(7.64,.084,v,1.29,.119,.15,ivory)
  }
  box(7.64,2.11,3,.112,.11,2,ivory)
  box(8.23,.842,.58,.71,1.69,.54,black)
  for (const [u,v,width,length] of [[-5.42,.16,.96,.65],[-2,.52,1.46,1.72],[1.36,.23,.34,1.29]]) {
    const height = length>1.5 ? 1.3 : .75
    for (const side of [-1,1]) {
      box(u,.092,v+side*.43*length,width,.134,.102,zinc)
      box(u,height*.5+.08,v+side*.43*length,.08,height,.092,zinc)
      box(u,height*.49,v+side*.343*length,.049,.049,.22*length,zinc)
      disk(u,height*.49,v+side*.31*length,.218,.129,'#2c2e30',true)
      disk(u,height*.49,v+side*(.31*length-.07),.072,.025,'#94989a',true)
      disk(u,height*.49,v+side*(.31*length-.089),.033,.02,black,true)
    }
    box(u,height,v,.083,.1,length,zinc)
  }
  b.uplight(start,()=>neutralWash(.065))
}
