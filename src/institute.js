import * as T from 'three'
import { arch } from './labCourt'

// East elevation facing the auditorium. Proportions estimated from IMG_1391.
export function institute(b,o,len,plane,box,pos){
 const mid=len/2, wall='#f6ebda', trim='#ceb998'
 const slab=(u,y,w,h,d,t,c)=>box(mid+u,y,w,h,d,t,c)
 for(const s of [-1,1]){
   plane(s<0?0:mid+11,-4,mid-11,19.4,0,wall)
   slab(s*1.52,1.5,.22,5,-6.2,12.4,trim)
   slab(s*6.35,1.5,9.5,5,-5,.18,'#b88255')
   for(const u of [4.4,8.8]){
     slab(s*u,1.35,2.45,3.5,-4.84,.25,'#493627')
     slab(s*u,1.7,2.1,2.42,-4.68,.1,'#466875')
   }
 }
 plane(mid-11,4.6,22,10.8,0,wall)
 slab(0,3.83,2.95,.28,-6.2,12.4,trim)
 slab(0,4.52,22,.24,-2.35,5,'#d7a977')
 for(let i=-2;i<=2;i++){
   const u=i*4.4
   arch(b,pos,mid+u,2.48,1.77,o.base+4.62,.86)
   slab(u,4.35,.5,.32,-2,.5,'#ffda86')
   for(const s of [-1,1]){
     slab(u+s*2.2,1.65,.87,6,-.43,.86,wall)
     slab(u+s*2.2,2.42,1.02,.2,-.43,1.06,trim)
   }
 }
 for(const y of [5.45,12.45,13.48,15.36])
   slab(0,y,len+.4,.18,.1,.65,trim)
 slab(0,15.51,len+.5,.16,0,1,'#914b30')
 for(let i=-10;i<=10;i++){
   const u=i*3.3
   slab(u,14.4,2.75,1.56,.06,.14,'#415c6b')
   slab(u,14.4,.06,1.56,.15,.08,'#29272a')
   slab(u+1.54,14.42,.42,1.75,.17,.45,wall)
   for(const y of [1.9,6.68,10.85]){
     if(y<3 && Math.abs(i)<=3)continue
     for(const v of i===0?[-1.43,0,1.43]:[u]){
       slab(v,y,1.29,2.22,.05,.12,'#262628')
       for(const s of [-1,1])for(let j=-1;j<=1;j++)
         plane(mid+v+s*.3-.26,y+j*.69-.31,.52,.62,.13,'#415c6b')
     }
   }
   if(Math.abs(i)<=5 && i!==0){
     const v=u-Math.sign(i)*1.05
     slab(v,8.92,.79,6.82,.18,.41,wall)
     slab(v,12.15,1,.34,.27,.53,trim)
   }
 }
 slab(0,12.96,36,1.01,.29,.48,'#ece4d2')
 const point=(a,r,d)=>pos(mid+r*Math.cos(a),11.85+r*Math.sin(a),d)
 for(let i=0;i<12;i++){
   const a=i*Math.PI/12,c=a+Math.PI/12
   b.quad(point(a,.68,.59),point(c,.68,.59),point(c,2.47,.59),point(a,2.47,.59),'#745d47')
   for(const [r,R] of [[.64,.82],[2.25,2.48]])
     b.quad(point(a,r,.61),point(c,r,.61),point(c,R,.61),point(a,R,.61),wall)
   b.quad(point(a,.7,.62),point(a+.067,.7,.62),point(a+.044,2.32,.62),point(a,2.32,.62),wall)
 }
}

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
 letters.position.set(-104.78,17.4,-166.14)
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
     b.box(a,y-.27,c+s*.75,5.9,1.75,1.47,'#365328')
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

// West Lawn elevation. The footprint fixes the span and passage axis.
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
  // Five bays share a gallery with a central corridor to the inner court.
  plane(mid-13.5,5.65,27,9.75,0,plaster)
  slab(0,5.64,27.1,.22,-2.9,5.8,'#d7bc97')
  for(const s of [-1,1]){
    plane(s<0?0:mid+13.5,-4,mid-13.5,19.4,0,plaster)
    slab(s*7.48,1.8,12.1,8,-5.7,.22,'#dbccb6')
    slab(s*13.54,1.9,.3,8,-2.85,5.7,plaster)
    slab(s*1.51,1.15,.2,5.4,-9,6.8,trim)
    for(const u of [5.4,10.8]){
      pane(s*u,1.15,2.32,3.32,-5.53)
      slab(s*u,3.1,.36,.63,-3.4,.36,'#ffd698')
      slab(s*u,4.45,.055,2.2,-3.4,.055,dark)
    }
  }
  slab(0,4.6,3,2.3,-9,6.8,trim)
  for(let i=-2;i<=2;i++){
    const u=i*5.4
    arch(b,pos,mid+u,3.04,2.25,o.base+5.67,.94)
    slab(u,5.39,.28,.4,-3,4.35,'#76553b')
  }
  for(let i=0;i<=5;i++){
    const u=(i-2.5)*5.4
    slab(u,1,.91,4.14,-.47,.94,plaster)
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
