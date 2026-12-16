import { SphereGeometry } from 'three'
import { hedge, lamp, rack } from './walkDetails'

const cream='#efddbd', stone='#c3af95', iron='#302f30', white='#f7edda'
// Estimated wall lines from the street views. Gates fold in along the paths.
// [x,z, endX,endZ, type] in campus metres.
const storage=[
  [-108.8,-2.7,-101,-2.7],[-101,-2.7,-94,-2.7,'iron'],[-94,-2.7,-87.4,-2.7,'iron'],
  [-108.8,-2.7,-108.8,7.25],[-108.8,7.25,-87.4,7.25,'iron'],
  [-87.4,-2.7,-87.4,.5,'iron'],[-87.4,.5,-87.4,3,'gate'],[-87.4,3,-87.4,7.25],
]
const garden=[
  [-3.27,.3,25.3,.3],
  [-3.27,.3,-3.27,2.1],[-3.27,4.85,-3.27,17.1],
  [25.3,.3,25.3,2.1],[25.3,4.85,25.3,37.1],[25.3,39.8,25.3,46.6],
  [24,2.1,25.3,2.1,'gate'],[24,4.85,25.3,4.85,'gate'],
  [24,37.1,25.3,37.1,'gate'],[24,39.8,25.3,39.8,'gate'],
]
const gateAngle=z=>z<3 || z===37.1 ? .38 : -.38
export function gardenBarrier(x,z,h,pad){
  if(z< -4 || z>58 || x< -110 || x>29)return false
  if(x>25.2-pad && x<27.1+pad && z>46.5-pad && z<56.57+pad && h<4.7)return true
  if(h>2.14)return false
  return (x< -80?storage:garden).some(([a,b,c,d,type])=>{
    if(x<=a-.18-pad || x>=c+.18+pad)return false
    if(type==='gate' && a!==c){
      const offset=Math.max(0,Math.min(c-a,c-x))*Math.tan(gateAngle(b))
      return Math.abs(z-b-offset)<pad+.06
    }
    return z>b-.18-pad && z<d+.18+pad
  })
}

function enclosure(b,g,lines){
  const posts=new Map()
  for(const [x,z,X,Z,type] of lines){
    const length=X-x+Z-z, vertical=x===X
    // Leave the iron leaves partly swung into the garden, clear of the walk.
    const swing=type==='gate' && !vertical ? gateAngle(z) : 0
    const at=(t,h,w,H,d,color)=>{
      const u=vertical?x:x+t,v=vertical?z+t:z+(length-t)*Math.tan(swing)
      b.box(u,g(u,v)+h,v,vertical?d:w,H,vertical?w:d,color,swing)
    }
    if(type!=='gate'){
      posts.set([x,z].join(),[x,z])
      posts.set([X,Z].join(),[X,Z])
    }
    const n=Math.ceil(length/2.5),w=length/n
    for(let i=0;i<n;i++){
      const t=(i+.5)*w
      if(!type){
        at(t,.78,w+.01,2.12,.25,cream)
        at(t,1.88,w+.025,.08,.33,stone)
      }else{
        if(type==='iron')at(t,.025,w+.01,.38,.24,cream)
        for(const y of [.31,1.69])at(t,y,w+.01,.045,.055,iron)
      }
    }
    if(type){
      const bars=Math.ceil(length/.18)
      for(let i=0;i<=bars;i++)at(i*length/bars,1,.026,1.72,.03,iron)
    }
  }
  for(const [x,z] of posts.values()){
    const y=g(x,z)
    b.box(x,y+.85,z,.44,2.28,.44,cream)
    b.box(x,y+2.03,z,.51,.08,.51,stone)
  }
}

export function chemStorage(b,o,g){
  const y=o.base,x=-98.055,z=3.045
  b.box(x,y+1.05,z,18,3.6,5.12,cream)
  b.box(x,y+2.79,z,18.25,.14,5.37,white)
  b.box(x,y+2.86,z,17.9,.08,5,'#988f81')
  for(const s of [-1,1]){
    b.box(x,y+3.14,z+s*2.47,18,.62,.18,cream)
    b.box(x+s*8.91,y+3.14,z,.18,.62,4.94,cream)
    b.box(x+s*8.92,y+3.46,z,.2,.04,5.14,white)
    b.box(x,y+3.46,z+s*2.48,17.65,.04,.19,white)
    b.box(x+s*.55,y+1.04,.43,1.09,2.26,.12,'#766852')
    for(let i=0;i<30;i++)b.box(x+s*.55,y+.04+i*.07,.35,1.01,.053,.071,'#b8a382')
    b.box(-89.01,y+1.03,z+s*.87,.14,2.25,1.26,stone)
    b.box(-88.93,y+1,z+s*.87,.06,2.18,1.14,white)
    b.box(-88.86,y+1,z+s*.87-.41,.1,.08,.16,iron)
    for(let i=0;i<6;i++)b.box(x+s*5,y+2.18+i*.063,5.64,1.24,.05,.08,'#6d655b')
  }
  enclosure(b,g,storage)
}

export function dabneyGarden(b,o,g){
  enclosure(b,g,garden)
  hedge(b,g,-2,-.62,26,0,.76)
  hedge(b,(x,z)=>g(x,z)+1.1,25.47,6,0,30,.88)
  b.box(-1.4,g(-1.4,.3)+1.48,.15,1.1,.39,.09,iron)
  for(const z of [34,42]){
    lamp(b,g,28,z)
    for(let i=0;i<4;i++)rack(b,g,26.1+i*.62,z+1.4)
  }
  for(const z of [32,40.9]){
    const y=g(26,z)
    b.box(25.82,y+.22,z,.72,.46,1.63,cream)
    b.box(25.82,y+.49,z,.8,.09,1.75,stone)
  }
  const eaves=o.base+o.h+.35
  b.box(15,eaves-.2,51.54,7.06,.53,10.06,white)
  for(const z of [46.49,56.59]){
    for(const x of [11.48,18.51]){
      b.vertex(x,eaves,51.54,white)
      b.vertex(x,eaves,z,white)
      b.vertex(x,eaves+2.1,51.54,white)
    }
    b.box(15,eaves+1.05,(z+51.54)/2,7.32,.14,5.65,'#a65942',0,0,Math.sign(z-51.54)*.394)
  }
  b.box(15,eaves+2.12,51.54,7.4,.18,.22,'#bf7051')
  // Low east entrance wing with a glazed door and a narrow steel casement.
  const y=g(28,55.9), rise=.46
  b.box(22.77,y+1.94,51.54,8.66,5.46,10.08,white)
  b.box(22.77,y+4.69,51.54,8.72,.06,10.14,cream)
  for(const [z,w,h,sill] of [[53.7,1.22,2.07,.68],[48.4,1.38,2.48,rise]]){
    b.box(27.14,y+sill+h/2,z,.095,h,w,iron)
    b.box(27.2,y+sill+h/2,z,.04,h-.14,w-.14,sill===rise?'#263d40':'#8097a1')
    for(const s of [-1,1])b.box(27.23,y+sill+h/2,z+s*w/6,.04,h,.028,iron)
    for(let i=1;i<5;i++)b.box(27.23,y+sill+h*i/5,z,.04,.027,w,iron)
  }
  b.box(27.28,y+1.5,47.92,.08,.41,.048,'#c59957')
  b.shape(new SphereGeometry(1,12,8),27.18,y+3.39,55.38,.16,.16,.16,'#ffffea')
  b.tread(28,y+rise-.12,48.25,1.81,.24,3.5,stone)
  const angle=Math.atan(rise/6)
  b.box(28,y+rise/2-.12,53,6.02,.24,1.8,stone,Math.PI/2,angle)
  b.steps.add(28,y+rise/2-.12,53,6,.24,1.8,stone,Math.PI/2,rise/6)
  for(const x of [27.29,28.8]){
    for(let i=0;i<=4;i++)b.cyl(x,y+.45+rise*i/4,56-i*1.5,.028,.96,iron)
    b.box(x,y+.93+rise/2,53,6.04,.05,.05,iron,Math.PI/2,angle)
  }
}
