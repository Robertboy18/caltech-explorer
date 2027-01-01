import { hedge, lamp } from '../grounds/walkDetails'
import { IcosahedronGeometry } from 'three'

// 1170 E Del Mar. Wing extents rounded from the campus footprint. The
// carport depth and bridge levels are estimates from the street photographs.
const white='#f6f4ec', trim='#595852', aggregate='#b5aa97'
const columns=[-106.5,-100,-94,-88,-82,-76.3]
export function carportOpen(x,z,h){
  return x> -106.76 && x< -76.46 && z> -324.94 && h<2.94 && !columns.some(a=>Math.abs(x-a)<.2 && z> -318.05)
}
export function delMarBarrier(x,z,h,pad){
  return h<1.65 && ((Math.abs(x+111.36)<pad+.11 && z> -342-pad && z< -314+pad) ||
    (Math.abs(z+314)<pad+.11 && x> -111.36-pad && x< -79+pad))
}

export function delMar(b,y,g){
  function block(l,t,r,d,low,high,c=white){
    b.box((l+r)/2,y+(low+high)/2,(t+d)/2,r-l,high-low,d-t,c)
  }
  function window(x,z,w,v,H,side=0){
    const bar=(u,t,W,h,d,c)=>b.box(x+(side?side*d:u),y+t,z+(side?u:d),side?.064:W,h,side?W:.064,c)
    bar(0,v,w,H,.026,trim)
    bar(0,v,w-.09,H-.1,.069,'#415c6b')
    bar(0,v,.044,H,.11,'#d2cec2')
  }

  // Glazed north entrance and enclosed link between the two wings.
  block(-106.36,-343.36,-95.15,-337.74,-3,7.7)
  block(-86.06,-346,-76.53,-336.03,-3,7.7)
  block(-87.66,-343.38,-86.06,-339.52,3.65,7.7)
  block(-95.15,-344.03,-86.06,-339.52,-3,3.65)
  block(-95.15,-344.32,-86.06,-343.98,2.48,3.74)
  block(-95.15,-344.37,-86.06,-343.97,2.98,3.03,trim)
  block(-95.15,-344.03,-87.66,-343.38,3.65,7.7)
  block(-95.15,-343.38,-87.66,-339.52,6.81,7.7)
  block(-95.15,-344.5,-86.06,-339.52,6.65,6.81,trim)
  for(const x of [-94.92,-86.32])b.box(x,y+5.2,-344,.13,3,.13,white)
  for(const x of [-93.55,-91.05,-88.66])window(x,-344.03,x===-88.66?1.96:2.42,1.07,2.61)
  for(const [x,z] of [[-101,-343.36],[-81.45,-346]]){
    b.box(x,y+3.36,z-.06,3.74,8.66,.15,aggregate)
    for(const s of [-1,1]){
      for(const u of [.67,1.87])b.box(x+s*u,y+3.5,z-.2,.092,8.55,.36,trim)
      for(const v of [1.42,5.32])window(x+s*1.26,z-.16,1.09,v,2.64)
    }
  }

  block(-108.96,-337.88,-96.4,-324.94,-3,7.7)
  block(-86.48,-336.03,-76.06,-324.94,-3,7.7)
  block(-76.53,-338.15,-73.9,-325.27,-3,7.7)
  block(-96.4,-326.56,-86.48,-324.94,-3,7.7)
  block(-96.41,-339.53,-95.14,-337.72,-3,7.7)
  block(-87.66,-339.53,-86.04,-336,-3,7.7)
  for(const [x,z,s] of [[-73.9,-331.72,1],[-108.96,-331.41,-1]]){
    b.box(x+s*.26,y+7.54,z,.74,.16,13.03,trim)
    for(const a of [-5.9,5.9])b.box(x+s*.09,y+3.41,z+a,.17,8.61,.13,trim)
    for(const a of [-3.8,3.8]){
      b.box(x+s*.04,y+3.4,z+a,.11,2.28,2.18,aggregate)
      for(const v of [1.5,5.55])window(x,z+a,2.18,v,1.89,s)
    }
  }
  // Recessed parking level under the southern wing.
  block(-106.76,-324.95,-76.06,-317.47,2.94,7.7)
  block(-108.58,-325.24,-106.75,-318.04,-3,7.7)
  block(-106.76,-324.97,-76.06,-317.12,7.46,7.61,trim)
  block(-106.76,-324.97,-76.06,-317.47,2.94,3.07,aggregate)
  block(-76.46,-325.28,-76.06,-317.47,-3,3)
  for(const x of columns)b.box(x,y+.94,-317.77,.4,4.04,.56,white)
  for(const x of [-103,-97,-91,-85,-79]){
    window(x,-317.47,1.86,5.51,1.36)
    b.box(x,y+1.06,-324.9,5.84,.24,.2,aggregate)
  }
  for(const v of [1.55,5.46])window(-108.58,-321.7,1.54,v,1.69,-1)
  b.box(-108.98,y+2.87,-331.4,1.73,.14,3.46,'#79563f')
  for(const [x,z,dx,dz] of [[-111.36,-342,0,28],[-111.36,-314,32.36,0]]){
    const n=Math.ceil((dx+dz)/2)
    for(let j=0;j<n;j++){
      const X=x+dx*(j+.5)/n,Z=z+dz*(j+.5)/n
      b.box(X,g(X,Z)+.44,Z,dx/n||.22,2.12,dz/n||.22,'#cfc4af')
    }
  }
  hedge(b,g,-109,-313.31,27,0,.89)
  for(const x of [-106,-94,-80])lamp(b,g,x,-312.67)
  const leaf=new IcosahedronGeometry(1,1)
  for(const [x,z] of [[-104,-345],[-97,-345],[-85,-347],[-78,-347],[-72.4,-337],[-72.4,-330],[-72.4,-327]]){
    const h=g(x,z)
    b.cyl(x,h+1.4,z,.14,3,trim)
    for(let j=0;j<4;j++)b.shape(leaf,x+.43*Math.cos(j*3),h+1.88+j*.92,z+.3*Math.sin(j*2),1,1.47,.94,j%2?'#526735':'#42572c',j)
  }
}
