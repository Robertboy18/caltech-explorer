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
