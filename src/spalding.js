import { roomObjects } from './roomObjects'
import { hedge, vines } from './walkDetails'
import { table, umbrellaOrange } from './commons'
import * as T from 'three'

import { facade } from './campus'

// Keith Spalding. The shaded entrance retains the automatic doors and
// inner vestibule. Frame depths and roof projection estimated from street views.
export function eastFront(b,o) {
  const y=o.base, stone='#f3ecdf', trim='#eee1cc', metal='#312d2c'
  const mass=(x,h,z,w,H,d,c)=>b.box(x,y+h,z,w,H,d,c)
  mass(-186.4,1,234.04,48.8,5.6,22.68,'#333842')
  mass(-186.4,6.09,234.04,52.8,4.58,22.84,stone)
  mass(-186.4,9.23,234.04,52.48,1.7,22.52,'#333842')
  mass(-186.4,10.815,234.04,55.7,1.47,25.75,'#ded6c7')
  for(let i=0;i<4;i++){
    const end=i%2, len=end?22.84:52.8, r=end?26.4:11.42
    const a=i*Math.PI/2
    const {box}=facade(b,-186.4+r*Math.sin(a),y,234.04+r*Math.cos(a),a)
    const n=end?3:8
    for(let k=0;k<n;k++){
      const u=(k-(n-1)/2)*(end?5.82:6.29)
      box(u,5.96,.04,2.59,1.83,.1,metal)
      box(u,5.96,.108,2.48,1.71,.05,'#182c50')
      box(u,5.96,.15,.061,1.74,.06,metal)
      for(const s of [-1,1]){
        box(u+s*1.37,5.96,.21,.2,2.18,.48,trim)
        box(u,5.96+s*.99,.21,2.75,.2,.48,trim)
      }
    }
    const panes=end?18:42
    for(let j=0;j<=panes;j++){
      const u=(len-.32)*(j/panes-.5)
      box(u,9.23,-.14,.045,1.7,.085,metal)
      if(j%2===0){
        box(u,9.99,.62,.13,.18,1.6,trim)
        box(u,11.67,1.4,.045,.24,.045,metal)
      }
    }
    box(0,11.8,1.4,len+2.8,.05,.055,metal)
    if(!end) {
      for(let j=-15;j<=15;j++)box(j*1.59,1.38,0,.065,4.82,.11,metal)
      for(let j=-4;j<=4;j++)box(j*6.1,1.38,.06,.43,4.82,.38,'#beb7aa')
      continue
    }
    // Solid end walls flank the recessed, off-centre door.
    const u=i===1?6.74:-6.74
    for(const s of [-1,1]){
      const edge=u+s*1.33
      const w=len/2-s*edge
      box(edge+s*w/2,1.1,-.97,w,5.4,1.94,stone)
      box(u+s*1.19,1.29,-1.37,.27,2.6,.09,'#333842')
      box(u+s*1.06,1.29,-1.33,.075,2.6,.14,metal)
    }
    box(u,3.2,-1.57,2.66,1.2,.74,stone)
    box(u,2.61,-1.31,2.66,.095,.2,metal)
    box(u,2.54,-1.19,.31,.094,.11,'#161718')
    box(u,.012,-.94,4.24,.055,2,'#b8ac98')
    if(i===3){
      box(u,1.29,-1.37,2.12,2.58,.09,'#344454')
      box(u,1.29,-1.31,.075,2.58,.09,metal)
    }
  }
}

export function slidingDoors(scene,ground,extra=[]){
  const entrances=[{x:-161.42,z:227.3,dx:0,dz:1,half:1.06,height:2.6},...extra]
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

// Five orange umbrellas on the paved east terrace, clear of the sliding doors.
const terrace = [[-156,234.7],[-153.1,235.8],[-150.25,237.4],[-155.4,238.65],[-152.55,239.65]]
export function terraceSeat(x,z,h,pad) {
  return x > -159 && x < -148 && z > 232 && z < 242 && h < 2.8 &&
    terrace.some(([u,v]) => (x-u)**2+(z-v)**2 < (1.17+pad)**2)
}
export function spaldingTerrace(b,ground) {
  corner(b,ground)
  const fabric = new T.ConeGeometry(1.39,.4,10)
  for (const [x,z] of terrace) {
    const y=ground(x,z)
    table(b,x,y,z)
    b.cyl(x,y+1.34,z,.037,2.68,'#44423d')
    b.shape(fabric,x,y+2.45,z,1,1,1,umbrellaOrange)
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
