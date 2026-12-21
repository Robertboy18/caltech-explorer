import {libraryOrigin, lowerWindows} from './fairchildPlan'

// East terrace and sunken lawn. The lawn floor follows the one metre survey,
// about 2.4 m below the terrace and 1.5 m below the east walk. The survey
// interpolates across the terrace, so extend its x=66 section to the wall.
// Fence bay spacing and the lower glazing are photographic estimates.
// The brick base and exposed pillars are about two and three feet respectively.
const level=-.65, center=39.27, brick='#984f37', cap='#d3b59a', iron='#202327'
const rails=[[57.5,28,57.5,50.5],[57.5,50.5,68.5,50.5],[57.5,28,68.5,28]]
const step=(x,a,b)=>{
  const t=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
export function libraryGrade(x,z,h,lidar){
  const d=Math.abs(z-center)
  if(x<48 || x>66 || d>21) return h
  const blend=Math.min(1,(x-48)/4,(21-d)/5)
  // The wall line sits just inside the basement face, on its own mesh row.
  if(x<=57.9) return h+blend*(level-h)
  const lawn=h+(Math.min(h,lidar(66,z))-h)*(1-step(x,64,66))
  // Beyond the two fence returns the walks ease down from the terrace.
  const walk=level+(lawn-level)*step(x,58,64)
  return h+blend*(walk+(lawn-walk)*(1-step(d,9.25,11.25))-h)
}
export function libraryRail(x,z,h,pad){
  if(x<56 || x>70 || z<27 || z>52 || h>5.65) return false
  return rails.some(([a,c,u,v])=>x>a-.23-pad && x<u+.23+pad && z>c-.23-pad && z<v+.23+pad)
}
export function libraryWalk(b,ground,shell=b){
  // The first-floor walk sits on the projecting basement roof.
  b.tread(55.52,level-.16,center,5.04,.32,27.8,'#d7ccba')
  // Hide the facing and dark dummy panes with the building shell. The
  // paving and rail remain visible from the floors above and below.
  shell.box(55.5,level-2.28,center,5,4.5,27,'#cbb598')
  // Three lower bays face the lawn in Caltech's east elevation photograph.
  shell.box(58.06,level-1.3,center,.14,1.72,9.5,iron)
  const {centers,wall,width,sill,top} = lowerWindows
  for(const dz of centers) shell.box(libraryOrigin.x+wall+.05,level-1.3,center+dz,.06,top-sill,width,'#416475')
  shell.box(58.21,level-.95,center,.08,.065,9.3,iron)
  for(const [k,[x,z,X,Z]] of rails.entries()){
    const length=Math.hypot(X-x,Z-z),n=Math.round(length/2.8)
    const angle=x===X?-Math.PI/2:0
    const box=(t,y,w,h,d,color)=>b.box(x+t*(X-x),y,z+t*(Z-z),w,h,d,color,angle)
    // The terrace rail is level. Both returns step down the bank by bay.
    const grade=i=>{
      if(!k || i<0 || i>=n) return k ? grade(Math.min(n-1,Math.max(0,i))) : level
      let y=level
      for(const t of [0,.5,1]) for(const side of [-.3,0,.3])
        y=Math.min(y,ground(x+(i+t)/n*(X-x),z+side))
      return y
    }
    for(let i=0;i<n;i++){
      const y=grade(i),mid=(i+.5)/n
      box(mid,y-.01,length/n,1.2,.36,brick)
      for(let j=1;j<=5;j++) box(mid,y+j*.1,length/n,.012,.37,'#c49075')
      box(mid,y+.59,length/n,.05,.41,cap)
      for(const v of [.7,1.41]) box(mid,y+v,length/n,.05,.055,iron)
      for(let j=1;j<18;j++) box((i+j/18)/n,y+1.05,.034,.72,.034,iron)
    }
    for(let i=0;i<=n;i++){
      if(i===n && x===X) continue
      const low=Math.min(grade(i-1),grade(i)),high=Math.max(grade(i-1),grade(i))
      box(i/n,(low+high+.895)/2,.43,high-low+2.095,.43,brick)
      box(i/n,high+1.49,.51,.07,.51,cap)
    }
  }
}
