import {libraryOrigin, lowerWindows} from './fairchildPlan'

// East terrace and sunken lawn. The lawn floor follows the one metre survey,
// about 2.4 m below the terrace and 1.5 m below the east walk. The survey
// interpolates across the terrace, so extend its x=66 section to the wall.
// Fence bay spacing and the lower glazing are photographic estimates.
// The two bank returns retain their higher brick base. The east doorway
// footage shows an open rail on a low curb across the landing itself.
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
// Estimated slopes fitted to the shoulders of the paved loop. Stay out of
// the sunken lawn, and leave the separate landing and its slab recess intact.
export function libraryPaths(x,z,h) {
  function fit(edge, level) {
    if (edge>0) h += (level-h)*step(edge,0,1)
  }
  fit(Math.min((x-79)/5,(100-x)/4,(z-25)/3,(33-z)/3),-1.47-.004*(x-85)+.024*(z-29))
  // The walk bends toward the lawn at its south end. Follow the bend
  // so the bank retains its full run alongside the deepest point.
  const shoulder = 74 - step(z,38,43)
  const east = -1.34+.032*Math.min(14,Math.max(0,z-39))
  const bank = Math.max(h, east-.39*(shoulder-x))
  fit(Math.min((82-x)/3,(z-32)/5,(55-z)/4), x>=shoulder ? east : bank)
  fit(Math.min((x-50)/5,(73-x)/5,(z-17)/3,(25-z)/3),-.81-.036*Math.min(10,Math.max(0,x-57.9))+.045*(z-21))
  return h
}
export function libraryRail(x,z,h,pad){
  if(x<56 || x>70 || z<27 || z>52 || h>5.65) return false
  return rails.some(([a,c,u,v])=>x>a-.23-pad && x<u+.23+pad && z>c-.23-pad && z<v+.23+pad)
}
function landing(b){
  // Four bays of red tile are an estimate. Replace that portion of the
  // slab so the walk still has just one top surface, even at low detail.
  const range=5.625, walk=13.9-range
  b.tread(55.52,level-.16,center,5.04,.32,2*range,'#ad5e42')
  for(const s of [-1,1])
    b.tread(55.52,level-.16,center+s*(range+walk/2),5.04,.32,walk,'#d7ccba')
  // Keep the rubber mat between the piers, just beyond the metal threshold.
  b.box(54.15,level+.005,center,1.4,.014,2.53,'#393639')
  b.fine?.(()=>{
    const seam=(x,z,w,d,y)=>{
      b.quad([x,y,z],[x,y,z+d],[x+w,y,z+d],[x+w,y,z],'#8e503a')
    }
    for(let i=1;i<14;i++) seam(53+i*.36,center-range,.014,2*range,level+.004)
    for(let i=1;i<31;i++) seam(53,center-range+2*range*i/31,5.04,.014,level+.005)
  })
}

// The louvres face the library. A single lamp per pier uses the same
// emissive swatch as the lanterns flanking the east doors.
function terracePier(b,x,z){
  b.box(x,level+.718,z,.4,1.476,.4,'#d3bfa4')
  for(const y of [.078,.883]) b.box(x,level+y,z,.441,.114,.441,cap)
  b.box(x,level+1.49,z,.51,.07,.51,'#e2d2b8')
  b.box(x-.211,level+1.194,z,.026,.505,.315,'#aed3ce')
  b.fine?.(()=>{
    for(let i=-2;i<=2;i++){
      const y=level+1.178+i*.085, X=x-.229
      b.quad([X,y,z-.17],[X,y,z+.17],[X,y+.032,z+.17],[X,y+.032,z-.17],iron)
    }
  })
}

export function libraryWalk(b,ground,shell=b){
  landing(b)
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
      const curb=k ? .59 : .12, top=k ? 1.41 : 1.06
      if(k){
        box(mid,y-.01,length/n,1.2,.36,brick)
        for(let j=1;j<=5;j++) box(mid,y+j*.1,length/n,.012,.37,'#c49075')
      }else box(mid,y+.04,length/n,.16,.36,brick)
      box(mid,y+curb,length/n,.05,.41,cap)
      const bottom=curb+.11
      for(const v of [bottom,top]) box(mid,y+v,length/n,.05,.055,iron)
      for(let j=1;j<18;j++) box((i+j/18)/n,y+(bottom+top)/2,.034,top-bottom,.034,iron)
    }
    for(let i=0;i<=n;i++){
      if(!k){
        // Both corner posts are already built by the returns.
        if(i>0 && i<n) terracePier(b,x,z+i*length/n)
        continue
      }
      const low=Math.min(grade(i-1),grade(i)),high=Math.max(grade(i-1),grade(i))
      box(i/n,(low+high+.895)/2,.43,high-low+2.095,.43,brick)
      box(i/n,high+1.49,.51,.07,.51,cap)
    }
  }
}
