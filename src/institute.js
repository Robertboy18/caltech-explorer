import { jets } from './flow'
import * as T from 'three'
import { arch } from './labCourt'

// Set the north beds and their shared paving edges back from the double doors.
export function instituteBeds(data){
  for(const [, ...rings] of data.surfaces)for(const ring of rings)for(const p of ring){
    const [x,z]=p
    if((x===-147.65&&z===-201.14)||(x===-147.71&&z===-203.7))p[0]=-149.8
    if((x===-114.62&&z===-201.18)||(x===-114.67&&z===-207.97))p[0]=-112.55
  }
}

export function fountain(scene,b){
 const x=-80.45,y=3.95,z=-166.3
 const water=jets(scene,x,y,z)
 const canvas=document.createElement('canvas')
 canvas.width=2048;canvas.height=128
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#292925';ctx.font='90px Georgia';ctx.textAlign='center'
 ctx.fillText('B E C K M A N',490,98)
 ctx.fillText('I N S T I T U T E',1550,98)
 const letters=new T.Mesh(new T.PlaneGeometry(23,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true}))
 letters.rotation.y=Math.PI/2
 letters.position.set(-104.63,18.66,-166.14)
 scene.add(letters)
 const westLetters=letters.clone()
 westLetters.rotation.y=-Math.PI/2
 westLetters.position.set(-157.36,18.66,-166.08)
 scene.add(westLetters)
 for(const s of [-1,1]){
   b.box(x,y-.48,z+s*3.82,40.2,1.22,.42,'#ede3ce')
   b.box(x+s*19.92,y-.48,z,.42,1.22,7.3,'#ede3ce')
   for(let i=0;i<6;i++){
     const a=x-16+i*6.4,c=z+s*6.8
     // Keep the back edge continuous, recess the front around lights and seats.
     const trim=(l,r,inset)=>{
       const depth=1.48-inset
       b.box(a+(l+r)/2,y-.27,c+s*(1.48-depth/2),r-l,1.75,depth,'#365328')
     }
     trim(-2.95,-.26,.015)
     trim(-.26,.26,.31)
     if(i%2===0){
       trim(.26,.92,.015)
       trim(.92,2.95,.52)
     }else trim(.26,2.95,.015)
     b.cyl(a,y+.22,c,.12,1.55,'#b6a485')
     b.cyl(a,y+1.04,c,.16,.22,'#fff6c7')
     if(i%2===0){
       b.box(a+2,y+.26,c,1.85,.14,.54,'#95603e')
       b.bench?.(a+2,c,y+.33,1.85,.54,s>0?Math.PI:0)
       b.box(a+2,y+.57,c+s*.26,1.85,.56,.1,'#95603e')
       for(const d of [-.72,.72])b.box(a+2+d,y-.19,c,.09,.85,.42,'#353536')
     }
   }
   for(let i=0;i<16;i++){
     const a=x-17.25+i*2.3
     water.stream(a-x,.025,s*3.15,0,0,-s*3.15,.825,118)
   }
 }
 water.build(21)
}

// Matching east and west elevations. The footprint fixes the span and passage axis.
// Bay sizes, recessed gallery depth and decorative proportions are estimates.
export function lawnFront(b,o,len,plane,box,pos){
  const mid=len/2, plaster='#eee8db', trim='#d3c9b8', dark='#373738'
  const slab=(u,y,w,h,d,t,c)=>box(mid+u,y,w,h,d,t,c)
  const pane=(u,y,w,h,d=.1)=>{
    slab(u,y,w,h,d,.1,dark)
    slab(u,y,w-.12,h-.12,d+.06,.045,'#415c6b')
    slab(u,y,.06,h,d+.1,.06,dark)
    for(const s of [-1,1]) slab(u,y+s*h/6,w,.055,d+.1,.06,dark)
  }
  function arc(u,y,r,depth,width,color,start=0,end=Math.PI){
    const point=(a,R)=>pos(mid+u+R*Math.cos(a),y+R*Math.sin(a),depth)
    for(let i=0;i<24;i++){
      const a=start+(end-start)*i/24,c=start+(end-start)*(i+1)/24
      b.quad(point(a,r),point(c,r),point(c,r+width),point(a,r+width),color)
    }
  }
  // Five bays share a gallery with open access to the inner court.
  plane(mid-13.5,5.65,27,9.75,0,plaster)
  slab(0,5.64,27.1,.22,-6.17,12.34,'#d7bc97')
  for(const s of [-1,1]){
    plane(s<0?0:mid+13.5,-4,mid-13.5,19.4,0,plaster)
    slab(s*13.54,1.9,.3,8,-8.85,17.7,plaster)
    for(const u of [5.4,10.8]){
      slab(s*u,3.1,.36,.63,-3.4,.36,'#ffd698')
      slab(s*u,4.45,.055,2.2,-3.4,.055,dark)
    }
  }
  for(let i=-2;i<=2;i++){
    const u=i*5.4
    arch(b,pos,mid+u,3.04,2.25,o.base+5.67,.94)
    slab(u,5.39,.28,.4,-6.5,11.1,'#76553b')
  }
  for(let i=0;i<=5;i++){
    const u=(i-2.5)*5.4
    slab(u,2.3,.91,6.74,-.47,.94,plaster)
    slab(u,3.02,1.05,.18,-.47,1.06,trim)
    for(let j=0;j<36;j++){
      const t=Math.sin(i*76+j*5.78), v=j/36
      const x=u+.16*t+(v>.76?(j%2?1:-1)*(v-.76)*9:0)
      b.box(...pos(mid+x,-.4+v*6.25,.14),.42+.18*v,.46,.33,
        t>.35?'#53733e':t<-.4?'#264c2a':'#395c32',t,t,t*.4)
    }
  }
  // Recessed top windows, pilasters, name band and radiating shell.
  slab(0,16.64,29,2.56,-2.2,4.5,plaster)
  for(const y of [5.93,13.26,14.94,17.94])
    slab(0,y,29.65,.22,.29,.83,trim)
  slab(0,18.13,30,.16,.13,1.43,'#704b36')
  slab(0,14.12,29,1.44,.34,.58,plaster)
  for(let i=-5;i<=5;i++){
    const u=i*2.6
    pane(u,16.45,2.43,2.41,.16)
    slab(u+1.3,16.46,.31,2.85,.4,.66,plaster)
  }
  for(const u of [-13,-10,-7,-4,-1.45,0,1.45,4,7,10,13]){
    for(const y of [7.61,11.54]) pane(u,y,1.04,2.43)
    if(Math.abs(u)<2) continue
    const p=u-Math.sign(u)*1.5
    slab(p,9.68,.8,7.1,.17,.36,plaster)
    for(let i=-2;i<=2;i++) slab(p+i*.18,13,.095,.52,.46,.41,trim)
  }
  arc(0,12.61,.62,.71,1.65,'#796f65')
  arc(0,12.61,.57,.74,.2,trim)
  arc(0,12.61,2.2,.74,.2,plaster)
  for(let i=0;i<13;i++){
    const a=i*Math.PI/12
    b.box(...pos(mid+1.47*Math.cos(a),12.61+1.47*Math.sin(a),.78),
      1.55,.105,.14,trim,-Math.PI/2,a)
  }
  for(const s of [-1,1]){
    const u=s*17.2
    slab(s*24.8,14.48,20.6,.36,.2,.74,trim)
    slab(s*24.8,14.86,20.6,.14,.34,.93,plaster)
    for(const j of [21,24,27,30,33]){
      for(const y of [2.51,8.44]) pane(s*j,y,1.54,2.97)
      slab(s*j,13.4,.46,.53,.12,.28,trim)
    }
    slab(u,3.64,3.6,8.4,.13,.33,trim)
    pane(u,5.52,2.12,3.3,.35)
    pane(u,1.04,1.94,3.08,.35)
    pane(u,9.83,1.18,2.26)
    arc(u,1.9,.99,.56,.22,plaster)
    slab(u,7.6,3.96,.25,.38,.55,plaster)
    arc(u,7.55,1.91,.48,.21,trim,-.2,Math.PI+.2)
    for(const k of [-1,1]) arc(u+k*.68,9.03,.58,.58,.19,plaster,Math.PI,2*Math.PI)
    slab(s*27,.08,15.4,1.57,1.38,2.68,plaster)
    for(let j=0;j<30;j++) slab(s*(19.9+j*.49),.98,.64,.88+.19*Math.sin(j),1.35,2.37,'#3e6034')
    // Leave both pool walks clear on the east facade.
    const poolSide = pos(mid,0,5.4)[0] > pos(mid,0,0)[0]
    for(const j of (poolSide ? [12,18] : [5,12,18])) b.cyl(...pos(mid+s*j,.08,5.4),.14,1.14,'#958775')
  }
}

// End elevations from the north and south service drives. The footprint
// fixes the corners. Bay widths, pier relief and landing heights are estimates.
export function instituteEnd(b,o,north,len,plane,box,pos,ground){
  const stone='#eee8db', trim='#d3c9b8', iron='#303033', concrete='#bcb8af'
  const m=len/2,h=o.h,pitch=3.72
  const grade=u=>{
    const [x,y,z]=pos(u,0,.5)
    return ground(x,z)-y
  }
  const sill=north?1.84:1.53
  plane(0,-4,len,h+4,0,stone)
  box(m,sill/2-2,len,sill+4,.035,.09,trim)
  box(m,sill-.14,len,.22,.12,.29,stone)
  for(const [v,H,D] of [[h-.93,.16,.39],[h-.55,.6,.66],[h-.29,.07,.83],[h-.09,.18,.98]])
    box(m,v,len+D,H,D/2,D,v===h-.29?'#a89e8d':trim)
  for(const s of [-1,1]){
    for(const a of [16.7,23.7]){
      const u=m+s*a
      box(u,h/2,3.75,h,.1,.23,stone)
      box(u,h-.57,3.91,.74,.49,.69,trim)
      box(u,h-.09,4.11,.25,.54,1.03,stone)
      for(const [v,w,H] of [[12.7,1.77,3.45],[10.69,1.49,.58],[10.1,1.13,.6],[9.55,.81,.5],[9.16,.43,.28]])
        box(u,v,w,H,.28,.16,stone)
    }
  }
  for(let j=0;j<8;j++){
    const u=m+(j-3.5)*pitch
    box(u,h-1.32,.66,.52,.035,.08,'#a39786')
    plane(u-.29,h-1.55,.58,.34,.08,'#c9d7dc')
    for(const upper of [false,true]){
      if(!upper && !north && j<2)continue
      const v=upper?7.44:sill+.18,H=upper?2.46:2.76,w=1.72
      box(u,v+H/2,w+.14,H+.14,.052,.12,iron)
      plane(u-w/2,v,w,H,.12,upper?'#333842':'#626565')
      for(const s of [-1,1]){
        box(u+s*w/6,v+H/2,.056,H,.146,.048,iron)
        box(u,v+H/2+s*H/6,w,.053,.15,.05,iron)
        box(u+s*(w/2+.11),v+H/2,.105,H+.29,.125,.26,stone)
        box(u,v+H/2+s*(H/2+.1),w+.19,.095,.125,.26,stone)
      }
    }
  }
  function door(u,width,level,double=false){
    const H=width>3?3.48:2.35
    box(u,level+H/2,width+.21,H+.17,.32,.19,'#796e60')
    const n=double?2:1
    for(let j=0;j<n;j++){
      box(u+width*((j+.5)/n-.5),level+H/2,width/n-.035,H,.43,.09,'#ded8c9')
      box(u+(double?(j-.5)*.22:.36),level+1.05,.045,.27,.51,.08,iron)
    }
    box(u,level+H+.35,.4,.19,.44,.39,iron)
    box(u,level+H+.24,.33,.05,.5,.24,'#fff6de')
  }
  if(north){
    for(const [u,w] of [[m-16.7,2],[m+17,2.05]])door(u,w,grade(u)-.05,true)
    return
  }
  const top=5.53
  for(const s of [-1,1]){
    const u=m+s*16.7
    const [x,,z]=pos(u,0,0)
    door(u,1.12,top-o.base)
    const slab=(a,c,w,d,y)=>b.tread(a,y-1,c,w,2,d,concrete)
    slab(x,z+1.05,2.3,2.1,top)
    if(s<0){
      door(m-11.16,4.25,top-o.base,true)
      slab(x+4.7,z+1.05,7.1,2.1,top)
      // The dock's exposed face starts beside the stair and wraps its
      // east end. Riders can still approach from the west ramp.
      b.steps.solids?.box(x+4.7,z+2.05,7.1,.1,0,top-2,top)
      b.steps.solids?.box(x+8.2,z+1.05,.1,2.1,0,top-2,top)
      // A flush run of shallow treads follows the sloping ramp surface.
      const start=x-1.15,run=7.6,low=ground(start-run,z+1.05)
      for(let k=0;k<64;k++)slab(start-run*(k+.5)/64,z+1.05,run/64,2.1,top-(top-low)*k/64)
      for(const side of [-1,1]){
        const c=z+1.05+side*.98
        b.box(start-run/2,(low+top)/2+.94,c,Math.hypot(run,top-low),.06,.06,iron,0,Math.atan2(top-low,run))
        for(let k=0;k<=32;k++)b.box(start-run*k/32,top+.46-(top-low)*k/32,c,.035,.94,.035,iron)
      }
      b.steps.flight(start-run,z+1.05,1,0,run,2.1,true)
    }
    const run=2.94,foot=z+2.1+run,low=ground(x,foot)
    for(let k=0;k<9;k++)slab(x,foot-(k+.5)*run/9,2.3,run/9,low+(top-low)*(k+1)/9)
    for(const side of [-1,1]){
      const a=x+side*1.08
      b.box(a,(low+top)/2+1,foot-run/2,.06,.06,Math.hypot(run,top-low),iron,0,0,Math.atan2(top-low,run))
      for(let k=0;k<=18;k++)b.box(a,low+.51+(top-low)*k/18,foot-run*k/18,.038,1,.038,iron)
      if(s>0){
        b.steps.solids?.box(a,z+1.05,.06,2.1,0,top-2,top+1.03)
        b.box(a,top+1,z+1.05,.06,.06,2.1,iron)
        for(let k=1;k<=9;k++)b.box(a,top+.5,z+2.1-k*.2,.038,1,.038,iron)
      }
    }
    b.steps.flight(x,foot,0,-1,run,2.3,true)
  }
}
