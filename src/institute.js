import * as T from 'three'
import { arch } from './labCourt'

export function fountain(scene,b){
 const x=-80.45,y=3.95,z=-166.3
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
       b.box(a+2,y+.57,c+s*.26,1.85,.56,.1,'#95603e')
       for(const d of [-.72,.72])b.box(a+2+d,y-.19,c,.09,.85,.42,'#353536')
     }
   }
   for(let i=0;i<16;i++){
     const a=x-17.25+i*2.3
     const p=t=>new T.Vector3(a,y+.025+3.3*t*(1-t),z+s*3.15*(1-t))
     const curve=new T.QuadraticBezierCurve3(p(0),new T.Vector3(a,y+1.675,z+s*1.575),p(1))
     const tube=new T.TubeGeometry(curve,18,.019,5,false)
     const jet=new T.Mesh(tube,new T.MeshBasicMaterial({color:0xd9f7ff,transparent:true,opacity:.74}))
     scene.add(jet)
   }
 }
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
    for(const j of [5,12,18]) b.cyl(...pos(mid+s*j,.08,5.4),.14,1.14,'#958775')
  }
}
