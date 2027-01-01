// Offline only. Copy contacts from the actual outdoor scene instead of
// reconstructing the furniture again in the Worker. A room stores only
// the same six-number panels already used for low flights over campus.
import { diamondRails } from '../src/world/athletics/fields.js'
import { bounds, inside } from '../src/engine/polygons.js'

export function fieldPanels(shapes,ground) {
  const panels=[]
  function add(x,z,w,d,lo,hi){
    if(![x,z,w,d,lo,hi].every(Number.isFinite)||w<=0||d<=0||lo>=hi)
      throw Error('Invalid North Field volume')
    panels.push([x-w,x+w,z-d,z+d,lo,hi].map(n=>Math.round(1000*n)/1000))
  }

  // A single AABB of the diagonal would close the garden. Split until
  // the transverse overhang of each rectangle is <=.13 m. Including
  // the two 2 cm margins it fits inside the 22 cm flight radius.
  function slices(x,z,w,d,c,s,levels,step=Infinity){
    const turn=Math.abs(c*s)
    const n=Math.max(1,Math.ceil(w*turn/.13),Math.ceil(w/step))
    const m=Math.max(1,Math.ceil(d*turn/.13))
    const a=w/(2*n),b=d/(2*m)
    const dx=Math.abs(c)*a+Math.abs(s)*b+.02
    const dz=Math.abs(s)*a+Math.abs(c)*b+.02
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const u=(2*i+1-n)*a,v=(2*j+1-m)*b
      const X=x+u*c+v*s,Z=z-u*s+v*c
      add(X,Z,dx,dz,...levels(X,Z,a))
    }
  }

  for(const [x,z,X,Z,h] of diamondRails){
    const len=Math.hypot(X-x,Z-z), c=(X-x)/len,s=(z-Z)/len
    slices((x+X)/2,(z+Z)/2,len,.09,c,s,(u,v,r)=>{
      const y=Math.min(ground(u,v),ground(u-r*c,v+r*s),ground(u+r*c,v-r*s))
      return [y-.4,y+h-.072]
    },1.24)
  }
  // A shared contact occurs in every 8 m bin its footprint intersects.
  for(const shape of new Set(shapes)){
    const {x,z,w,d,c,s,bottom,top,radius,ring}=shape
    if(!((x>=-210&&x<=-182&&z>=371&&z<390)||
         (x>=-214&&x<=-183&&z>=389&&z<399.5)||
         (x>=-234&&x<=-231.4&&z>=395&&z<397.4)))continue
    if(radius!==undefined){
      const r=radius*Math.SQRT1_2
      add(x,z,r,r,bottom,top)
    }else if(ring){
      // The planter has separate contacts along its lip. Fill the core.
      const [left,north,right,south]=bounds(ring)
      for(let u=left;u<right;u+=.209)for(let v=north;v<south;v+=.209)
        if(inside(ring,u,v))add(u,v,.111,.111,bottom,top)
    }else if(!shape.touches){
      slices(x,z,2*w,2*d,c,s,()=>[bottom,top])
    }
  }
  return panels
}
