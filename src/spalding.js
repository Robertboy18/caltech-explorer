import { roomObjects } from './roomObjects'
import { hedge, vines } from './walkDetails'
import * as T from 'three'

import { facade } from './campus'
import { neutralWash } from './lighting'
import { spaldingRoof } from './spaldingRoof'
import { bayEnd, baySide, sillLevel, projections, spaldingRim, spaldingEntry as entry, eave } from './spaldingPlan'

// Ground storey ends from the mapped outline: back, face, north and south.
// The walls run back to the core, and the two ends are not mirror images.
const endWalls=[
  [-162,-160.37,222.63,228.15],
  [-162,-160.2,237.38,245.46],
  [-210.8,-212.69,222.7,230.73],
  [-210.8,-210.87,237.45,239.03], // back of the Facilities recess
  [-210.8,-212.48,239.03,245.39],
]

function groundEnds(b,y,{stone,trim,metal}){
  const block=(x,X,z,Z,lo,hi,c)=>
    b.box((x+X)/2,y+(lo+hi)/2,(z+Z)/2,Math.abs(X-x),hi-lo,Z-z,c)
  for(const [back,face,z,Z] of endWalls)block(back,face,z,Z,-1.6,3.8,stone)
  for(const [back,face,z,Z] of projections){
    const out=Math.sign(face-back)
    block(back,face,z,Z,-1.6,4.06,stone)
    // The narrow cap tucks into the upper wall.
    block(face-out*1.6,face+out*.05,z-.05,Z+.05,4.02,4.18,trim)
  }
  // Jambs, head and threshold of the 2.53 m opening around the sliding pair.
  const {box}=facade(b,-160,y,entry.z,Math.PI/2)
  for(const s of [-1,1]){
    box(s*1.1625,1.29,-1.37,.205,2.6,.09,'#333842')
    box(s*1.0975,1.29,-1.33,.075,2.6,.14,metal)
  }
  box(0,3.2,-1.6,2.53,1.2,.8,stone)
  box(0,2.61,-1.31,2.53,.095,.2,metal)
  box(0,2.54,-1.19,.31,.094,.11,'#161718')
  box(0,.012,-1.155,2.53,.055,1.69,'#b8ac98')
  // Fixed Facilities leaf. It runs below the east datum to meet the west grade.
  const z=238.24
  block(-210.85,-210.93,z-.53,z+.53,-1.6,2.5,'#344454')
  for(const s of [-1,1])block(-210.85,-210.97,z+s*.57-.04,z+s*.57+.04,-1.6,2.5,metal)
  block(-210.85,-210.97,z-.61,z+.61,2.5,2.6,metal)
}

// White compartments and a blue return visible in the pickup sequence.
// This is a glimpse through the inner pane, not a navigable room.
function mailLobby(b,glass,y,metal) {
  const z=entry.z
  const {box}=facade(b,-162,y,z,Math.PI/2)
  glass.box(-162.017,y+1.305,z,.034,2.61,2.524,'#597380')
  box(0,.127,-.059,2.517,.175,.108,metal)
  box(0,1.29,-.057,.07,2.58,.106,metal)
  for(const sign of [-1,1]){
    box(sign*.583,1.016,-.034,1.022,.055,.063,'#8b8272')
    box(sign*1.204,1.245,-.063,.1,2.57,.088,metal)
  }
  b.box(-163.585,y+3.192,z,3.19,1.216,2.53,'#d3c8b5')
  b.box(-163.59,y-.061,z,3.19,.22,2.53,'#c7bcaa')
  const lights=b.count
  for(const x of [-162.51,-163.56,-164.61])
    b.box(x,y+2.572,z,.437,.029,.412,'#fff6de')
  box(-1.193,1.302,-1.59,.147,2.57,3.16,'#295589')
  box(1.192,1.302,-1.59,.147,2.57,3.16,'#ede1c7')
  box(0,1.292,-3.11,2.48,2.57,.15,'#c3bdb1')
  for(let i=-2;i<=2;i++)for(let j=0;j<4;j++){
    box(i*.393,.575+j*.431,-3.031,.382,.418,.051,'#e2dbcb')
    box(i*.393+.1,.676+j*.431,-2.998,.112,.023,.024,metal)
  }
  b.uplight?.(lights,(_,h)=>neutralWash(.09+.115*Math.max(0,h-y)))
}

// Keith Spalding. The shaded entrance retains the automatic doors and
// inner vestibule. Frame depths and roof projection estimated from street views.
export function eastFront(b,o,glass=b) {
  const y=o.base, stone='#f3ecdf', trim='#eee1cc', metal='#312d2c'
  const mass=(x,h,z,w,H,d,c)=>b.box(x,y+h,z,w,H,d,c)
  // Keep a shallow view through the sliding pair. The return glazing
  // coincides with the backstop. The modeled depth is an estimate.
  mass(-187.99,1,234.04,45.62,5.6,22.68,'#333842')
  for (const [n,s] of [[222.7,228.15],[230.68,245.38]])
    mass(-163.59,1,(n+s)/2,3.18,5.6,s-n,'#333842')
  mailLobby(b,glass,y,metal)
  const band=9.72, soffit=eave-y, ribbon=soffit-band
  mass(-186.4,(band+3.8)/2,234.04,52.8,band-3.8,22.84,stone)
  mass(-186.4,band+ribbon/2,234.04,52.48,ribbon,22.52,'#333842')
  spaldingRoof(b)
  for(let i=0;i<4;i++){
    const end=i%2, len=end?22.84:52.8, r=end?26.4:11.42
    const a=i*Math.PI/2
    const {box}=facade(b,-186.4+r*Math.sin(a),y,234.04+r*Math.cos(a),a)
    const n=end?3:8
    for(let k=0;k<n;k++){
      const u=(k-(n-1)/2)*(end?bayEnd:baySide)
      const sill=sillLevel-y
      const mid=sill+1.04
      box(u,mid,.04,2.63,2.01,.1,metal)
      box(u,mid,.106,2.51,1.89,.05,'#182c50')
      box(u,mid,.15,.054,1.93,.066,metal)
      for(const s of [-1,1])box(u+s*1.339,mid,.236,.075,2.02,.52,trim)
      box(u,sill+2.08,.235,2.76,.067,.52,trim)
      box(u,sill,.28,2.82,.084,.61,trim)
    }
    const panes=end?18:42
    for(let j=0;j<=panes;j++){
      const u=(len-.32)*(j/panes-.5)
      box(u,band+ribbon/2,-.14,.047,ribbon,.085,metal)
      if(j%2===0){
        box(u,soffit-.089,.62,.13,.18,1.6,trim)
        box(u,spaldingRim.deck-y+.32,1.4,.045,.65,.045,metal)
      }
    }
    box(0,spaldingRim.deck-y+.65,1.4,len+2.8,.05,.055,metal)
    if(!end) {
      for(let j=-15;j<=15;j++)box(j*1.59,1.38,0,.065,4.82,.11,metal)
      for(let j=-4;j<=4;j++)box(j*6.1,1.38,.06,.43,4.82,.38,'#beb7aa')
    }
  }
  groundEnds(b,y,{stone,trim,metal})
}

export function slidingDoors(scene,ground,extra=[]){
  const entrances=[entry,...extra]
  const leaves=[]
  const geometry=new T.BoxGeometry()
  const metal=new T.MeshStandardMaterial({color:'#47453f'})
  const clear=new T.MeshStandardMaterial({color:'#58808a',transparent:true,opacity:.67})
  const shaded=extra.some(door=>door.tinted)
    ? new T.MeshStandardMaterial({color:'#242e33',transparent:true,opacity:.78,roughness:.32}) : clear
  // Arched pull: ends meet the glass and local -x bows out of the south face.
  const pullCurve=new T.QuadraticBezierCurve3(
    new T.Vector3(-.015,.854,0),new T.Vector3(-.235,1.044,0),new T.Vector3(-.015,1.234,0))
  const pullGeometry=new T.TubeGeometry(pullCurve,12,.016,6)
  const steel=new T.MeshStandardMaterial({color:'#b8bcbd',metalness:.7,roughness:.35})
  for(const {x,z,dx,dz,half,height,tinted,pulls} of entrances){
    const glass=tinted?shaded:clear
    // Open leaves slide behind the fixed glazing. Allow for the full bow
    // of the pulls as well as half the thickness of the fixed panels.
    const setback = pulls ? .198 : .14
    const X=x+dz*setback,Z=z-dx*setback
    for(const side of [-1,1]){
      const leaf=new T.Group()
      function pane(z,y,w,h,material){
        const part=new T.Mesh(geometry,material)
        part.scale.set(material===glass?.03:.075,h,w)
        part.position.set(0,y,z)
        leaf.add(part)
      }
      pane(0,1.32,1.03,2.52,glass)
      for(const s of [-1,1])pane(s*.51,1.32,.055,2.56,metal)
      for(const y of [.1,1.07,2.56])pane(0,y,1.06,.085,metal)
      if(pulls){
        const pull=new T.Mesh(pullGeometry,steel)
        pull.position.z=-side*.44 // just inside the central stile
        leaf.add(pull)
      }
      leaf.scale.set(1,height/2.6,half/1.06)
      leaf.rotation.y=Math.atan2(dx,dz)
      leaf.position.set(X+side*half*dx/2,ground(x,z),Z+side*half*dz/2)
      scene.add(leaf)
      leaves.push({leaf,side,x,z,X,Z,dx,dz,half,open:0})
    }
  }
  return (p,dt)=>{
    let changed=false
    for(const door of leaves){
      const {leaf,side,x,z,X,Z,dx,dz,half,open}=door
      const distance=roomObjects ? roomObjects.doorDistance(x,z) : Math.hypot(p.x-x,p.z-z)
      const next=distance<1.65?1:T.MathUtils.clamp(open+(distance<3.8?1:-1)*dt*1.65,0,1)
      if(open===next)continue
      door.open=next
      changed=true
      const offset=side*(half/2+next*(half-.02))
      leaf.position.x=X+dx*offset
      leaf.position.z=Z+dz*offset
    }
    return changed
  }
}

// Two staggered rows in the Facilities aerial. The pale discs and low
// saddle seats on a black frame are visible in the package pickup film.
const terrace = [[-154.8,235.74],[-151.44,236.59],[-148.19,236.65],
  [-155.22,239.92],[-152.49,239.95],[-148.32,239.98]]
export function terraceSeat(x,z,h,pad) {
  return x > -158 && x < -145 && z > 232 && z < 243 && h < 2.45 &&
    terrace.some(([u,v]) => (x-u)**2+(z-v)**2 < (1.17+pad)**2)
}
export function spaldingTerrace(b,ground) {
  corner(b,ground)
  const fabric = new T.CylinderGeometry(.112,1.092,.205,16)
  const steel='#36312e', top='#b8b4a5'
  for (const [x,z] of terrace) {
    const y=ground(x,z)
    b.shape(fabric,x,y+2.297,z,1,1,1,'#f0e7d8')
    b.cyl(x,y+1.203,z,.029,2.455,steel)
    b.cyl(x,y+.737,z,.618,.048,top)
    b.cyl(x,y+.377,z,.073,.806,steel)
    b.contacts?.circle(x,z,.62,y-.1,y+.77)
    for(let k=0;k<4;k++) {
      const a=k*Math.PI/2+.19, u=Math.sin(a), v=Math.cos(a)
      const X=x+.902*u,Z=z+.902*v
      b.box(x+.565*u,y+2.183,z+.565*v,.019,.022,.979,'#776d5e',a)
      b.box(X,y+.444,Z,.632,.053,.376,top,a)
      b.contacts?.box(X,Z,.63,.38,a,y-.04,y+.475)
      for(const s of [-1,1]){
        const dx=s*.205*v,dz=-s*.205*u
        b.box(X+dx,y+.222,Z+dz,.037,.43,.04,steel,a)
        b.box(x+.463*u+dx,y+.029,z+.463*v+dz,.039,.039,.917,steel,a)
        b.box(x+.026*u+dx,y+.369,z+.026*v+dz,.037,.719,.04,steel,a)
      }
    }
  }
}

// Wilson and California. Follow the mapped shrub border and leave a clear
// approach between its clipped hedge and the west-facing campus inscription.
const runs = [
  [-232.55,220.92,-223.55,220.92],
  [-232.55,220.92,-232.55,241.55],
  [-232.55,241.55,-217.9,241.55],
]
// The sidewalk runs from (-219.58,216) to (-134.75,216.18).
// Offset the centreline by half the panel thickness into the bed.
const slope = .18 / 84.83
const edge = x => 216 + (x+219.58)*slope + .145
const bays = [-211,-202,-193,-184,-175,-166]
export const spaldingTrees = [
  [-136.61,227.61,3,6.5,0,0,'olive',.78],
  [-217,219,4,15],[-215.4,220,4,13],
  ...bays.map((x,i)=>[x,edge(x)+1,3,5.3+i%3*.46]),
]
export function spaldingBarrier(x,z,h,pad){
  if(h>1.32 || x< -235 || x> -159 || z<215 || z>243)return false
  return runs.some(([a,b,c,d])=>x>a-.63-pad && x<c+.63+pad && z>b-.63-pad && z<d+.63+pad) ||
    (Math.abs(x+219.55)<.16+pad && z>=216-pad && z<=222.6+pad) ||
    (x>=-219.55-pad && x<=-160.6+pad && Math.abs(z-edge(x))<.15+pad) ||
    spaldingTrees.some(([u,v])=>Math.hypot(x-u,z-v)<.32+pad)
}

function corner(b,g){
  const stone='#bcb4a3'
  for(const [x,z,X,Z] of runs){
    const n=Math.ceil(Math.hypot(X-x,Z-z))
    for(let i=0;i<n;i++){
      const u=x+(X-x)*(i+.5)/n,v=z+(Z-z)*(i+.5)/n,y=g(u,v)
      b.box(u,y-.04,v,1.38,.46,1.38,stone)
      b.box(u,y+.74,v,.91,1.02,.91,'#415829')
    }
    for(const s of [-.16,.16])hedge(b,(u,v)=>g(u,v)+.2,x+(Z===z?0:s),z+(X===x?0:s),X-x,Z-z,1.14)
  }
  const top=g(-219.55,219)+1.39
  b.box(-219.55,top-1.25,219.3,.32,2.5,6.6,stone)
  const angle=-Math.atan(slope)
  // Low curb across each tree well, with taller retaining panels between.
  function panel(a,c,height){
    const x=(a+c)/2,z=edge(x),y=g(x,z)
    const {box}=facade(b,x,y,z,angle)
    box(0,height-.95,0,(c-a)/Math.cos(angle),1.9,.29,stone)
    if(height>1 && (a< -215 || a===-200.8 || a===-182.8))
      for(let u=a+.25;u<c-.1;u+=.53)vines(b,u,y+height-.09,edge(u)-.08,.35,.73)
  }
  let left=-219.55
  for(const x of bays){
    panel(left,x-1.2,1.06)
    panel(x-1.2,x+1.2,.19)
    left=x+1.2
  }
  panel(left,-160.6,1.06)
}
