import { table } from './commons'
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
  const glass=new T.MeshStandardMaterial({color:'#58808a',transparent:true,opacity:.67})
  for(const {x,z,dx,dz,half,height} of entrances){
    const X=x+dz*.14,Z=z-dx*.14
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
      const distance=Math.hypot(p.x-x,p.z-z)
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

// Five pale umbrellas on the paved east terrace, clear of the sliding doors.
const terrace = [[-156,234.7],[-153.1,235.8],[-150.25,237.4],[-155.4,238.65],[-152.55,239.65]]
export function terraceSeat(x,z,h,pad) {
  return x > -159 && x < -148 && z > 232 && z < 242 && h < 2.8 &&
    terrace.some(([u,v]) => (x-u)**2+(z-v)**2 < (1.17+pad)**2)
}
export function spaldingTerrace(b,ground) {
  const fabric = new T.ConeGeometry(1.39,.4,10)
  for (const [x,z] of terrace) {
    const y=ground(x,z)
    table(b,x,y,z)
    b.cyl(x,y+1.34,z,.037,2.68,'#44423d')
    b.shape(fabric,x,y+2.45,z,1,1,1,'#fff6df')
  }
}
