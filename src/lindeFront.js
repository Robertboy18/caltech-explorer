import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three'

// Estimated from the south plaza photo, anchored to the mapped front corners.
const center=-155.735, front=166.765, inset=3.5, half=4.1
const ivory='#f2e3ca', stone='#cfb899', light='#ffefd5', iron='#313638'
export function lindeRoof(p){
  return [p[0],[center-half,front],[center-half,front-inset],
    [center+half,front-inset],[center+half,front],...p.slice(1)]
}

export function lindeFront(b,o){
  const box=(x,y,z,w,h,d,c,a=0)=>b.box(center+x,o.base+y,front+z,w,h,d,c,0,a)
  // The small rosette bosses are 13–24 cm wide. Keep the larger terminals
  // at a distance and let the stone surround carry the smaller flowers.
  const round=new SphereGeometry(1,10,6)
  function jewel(x,y,z,r,c){
    const draw=()=>b.shape(round,center+x,o.base+y,front+z,r,r,r*.55,c)
    if(r<.1)b.fine(draw)
    else draw()
  }
  function window(x,y,w,h,rows,cols){
    box(x,y,.02,w,h,.09,iron)
    box(x,y,.073,w-.12,h-.12,.04,'#415c6b')
    for(let i=1;i<rows;i++)box(x,y-h/2+i*h/rows,.11,w,.034,.04,iron)
    for(let i=1;i<cols;i++)box(x-w/2+i*w/cols,y,.11,.036,h,.04,iron)
    box(x,y-h/2,.09,w+.1,.07,.21,stone)
  }
  function crest(x,y,r){
    for(let i=0;i<14;i++){
      const a=Math.PI*(i+.5)/14
      box(x+r*Math.cos(a),y+r*Math.sin(a),.26,r*.25,.092,.32,light,a+Math.PI/2)
    }
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4
      jewel(x+.1*Math.cos(a),y+.1*Math.sin(a),.37,.065,stone)
    }
    jewel(x,y,.41,.081,light)
  }
  // Three solid bays leave an open terrace above the central lights.
  box(0,2.25,-.15,17.27,12.5,.3,ivory)
  // Stop the solid bays just below the continuous roof mesh.
  const height=o.h-8.5-.04
  box(0,8.5+height/2,-inset-.1,half*2,height,.2,ivory)
  box(0,8.41,-inset/2,half*2,.18,inset,ivory)
  for(const s of [-1,1]){
    const x=s*6.3675
    box(x,8.5+height/2,-inset/2,4.535,height,inset,ivory)
    for(const [y,h,d] of [[8.55,.11,.18],[11.85,.12,.15],[12.41,.22,.3],[12.56,.09,.41]])
      box(x,y,.02,4.58,h,d*2, y===12.41?stone:light)
    window(x,1.01,.94,1.56,4,3)
    window(x,10.76,.97,1.58,4,3)
    box(x,11.89,.12,1.53,.55,.24,stone)
    crest(x,12.15,.46)
    for(const t of [-1,1]){
      box(x+t*.7,11.75,.22,.2,1,.23,light)
      jewel(x+t*.7,11.26,.24,.12,stone)
    }
    box(x,4.91,.04,.99,2.16,.12,'#343535')
    for(let j=0;j<=7;j++){
      box(x,3.86+j*.3,.14,1,.04,.09,light)
      if(j<7)for(let k=-1;k<=1;k++)for(const t of [-1,1])
        box(x+k*.32,4.01+j*.3,.15,.44,.04,.065,light,t*.753)
    }
  }
  box(0,2.8,.03,17.3,.11,.2,stone)
  for(const y of [7.05,7.7,8.45])box(0,y,.05,8.2,.12,.22,stone)
  for(let i=-40;i<=40;i++)box(i*.1,8.69,-.07,.014,.38,.014,iron)
  box(0,8.89,-.07,8.2,.035,.035,iron)
  for(let i=-1;i<=1;i++){
    window(i*1.11,1,.46,1.54,4,2)
    window(i*1.11,4.98,.91,3.12,7,2)
    crest(i*1.11,6.95,.42)
  }
  for(let i=-1.5;i<=1.5;i++){
    const x=i*1.11
    b.cyl(center+x,o.base+4.99,front+.21,.15,3.4,light)
    for(const y of [2.57,3.11,3.75,4.98,6.48,7.12,7.68]){
      box(x,y,.24,.37,.18,.38,stone)
      box(x,y+.12,.24,.42,.064,.4,light)
      jewel(x,y,.43,.089,light)
    }
    box(x,2.89,.24,.29,.7,.32,light)
    box(x,7.13,.21,.25,1,.26,ivory)
    crest(x,7.8,.22)
  }
  // Faceted rays converge on a raised solar disc.
  const z=-inset+.18
  box(0,10.27,z,2.27,2.65,.36,stone)
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16, dx=Math.cos(a), dy=Math.sin(a)
    const r=Math.min(1.1/Math.abs(dx),1.28/Math.abs(dy))
    const point=(u,v,d)=>[center+u*dx-v*dy,o.base+10.27+u*dy+v*dx,front+z+d]
    for(const side of [-1,1])
      b.quad(point(.36,0,.31),point(r,0,.197),point(.36,.046*side,.18),point(.36,0,.31),side===1?light:'#af9476')
  }
  b.shape(new SphereGeometry(1,16,10),center,o.base+10.27,front+z+.29,.41,.41,.41*.55,ivory)
  observatory(b,o.base+o.h)
}

function observatory(b,y){
  const white='#f4f7ff', rib='#c6d0de', yaw=-.66
  b.cyl(center,y+.49,159,3.04,1,white)
  b.cyl(center,y+.94,159,3.12,.14,rib)
  b.shape(new SphereGeometry(1,48,20,0,Math.PI*2,0,Math.PI/2),center,y+1,159,3,3,3,white)
  const arc=new TorusGeometry(1,.009,5,32,Math.PI)
  for(let i=0;i<10;i++)b.shape(arc,center,y+1,159,3,3,3,rib,yaw+i*Math.PI/10)
  const shutter=new CylinderGeometry(1,1,1,40,1,true,0,Math.PI)
  function vault(offset,r,w,c){
    b.shape(shutter,center+offset*Math.cos(yaw),y+1,159-offset*Math.sin(yaw),r,w,r,c,yaw,Math.PI/2)
  }
  vault(0,3.06,1.06,'#394150')
  for(const s of [-1,1]){
    vault(s*.92,3.21,.86,white)
    for(const u of [.49,1.35])
      b.shape(arc,center+s*u*Math.cos(yaw),y+1,159-s*u*Math.sin(yaw),3.21,3.21,3.21,rib,yaw+Math.PI/2)
  }
}
