import { table } from './commons'
import * as T from 'three'

// The inset is the public vestibule. The inner wall remains solid.
export function eastFront(b,o) {
  const y=o.base
  const box=(z,h,w,H,d,D,color)=>b.box(-160.2+d,y+h,z,D,H,w,color)
  const frame='#423f39', stone='#d3c6b3'
  box(234.045,7.15,22.83,8.8,-.1,.2,stone)
  for(const [z,w] of [[237.43,16.06],[223.91,2.56]])
    box(z,-.6,w,6.72,-.1,.2,stone)
  for(let j=0;j<3;j++){
    const h=j*3.85
    box(234.045,h+3.71,22.83,.27,.06,.32,'#f3e9d6')
    for(let i=0;i<8;i++){
      if(!j && (i===1 || i===2)) continue
      const z=224.06+i*2.85
      box(z,h+2.06,2.8,2.37,.02,.08,frame)
      box(z,h+2.06,2.69,2.25,.069,.03,'#415c6b')
      box(z,h+2.06,.06,2.3,.1,.04,frame)
    }
  }
  box(227.3,1.32,4.4,2.94,-1.83,.12,'#534c43')
  box(227.3,.01,4.4,.08,-.84,2.04,stone)
  box(227.3,2.72,4.6,.23,-.75,2.42,frame)
  box(227.3,2.59,.32,.11,.34,.13,'#161718')
  for(const s of [-1,1]){
    box(227.3+s*2.15,1.34,.12,2.78,-.82,2.14,stone)
    box(227.3+s*1.57,1.32,1.05,2.6,-.06,.06,'#354b52')
    box(227.3+s*1.06,1.32,.08,2.6,0,.12,frame)
  }
}

export function slidingDoors(scene,ground,extra=[]){
  const entrances=[{x:-160.2,z:227.3,dx:0,dz:1,half:1.06,height:2.6},...extra]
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
