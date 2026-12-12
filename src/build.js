import * as T from 'three'
import {bounds,occupied,sample} from './geo'
const tau=Math.PI*2,S=Math.sin,C=Math.cos
let seed=823
function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
const pick=a=>a[Math.floor(rnd()*a.length)]
const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,24),ball=new T.IcosahedronGeometry(1)
const tm=new T.Matrix4(),obj=new T.Object3D(),v=new T.Vector3(),col=new T.Color()
class Batch{
 p=[];c=[]
 vertex(x,y,z,c,m=1){col.set(c);this.p.push(x,y,z);this.c.push(col.r*m,col.g*m,col.b*m)}
 shape(g,x,y,z,w,h,d,c,ry=0,rz=0,rx=0){
 obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz,'YXZ');obj.updateMatrix();tm.copy(obj.matrix)
 const a=g.attributes.position
 for(let i=0;i<(g.index?.count||a.count);i++){
  v.fromBufferAttribute(a,g.index?g.index.getX(i):i).applyMatrix4(tm)
  this.vertex(v.x,v.y,v.z,c)
 }
 }
 box(...a){this.shape(cube,...a)}
 cyl(x,y,z,r,h,c){this.shape(round,x,y,z,r,h,r,c)}
 quad(a,b,c,d,t,m=1){for(const p of [a,b,c,a,c,d])this.vertex(...p,t,p===a||p===b?m:1)}
 mesh(){
 const g=new T.BufferGeometry()
 for(let k of ['p','c'])g.setAttribute(k=='p'?'position':'color',new T.Float32BufferAttribute(this[k],3))
 g.computeVertexNormals();let m=new T.Mesh(g,mat);m.receiveShadow=m.castShadow=true;return m
 }
}
function hall(b,y){
 const x=-77.5,z=92
 b.cyl(-53,y+2.3,z,7.4,5,'#efdaca')
 b.cyl(-53,y+4.9,z,7.8,.4,'#fff4d8')
 b.box(-62,y+2,z,12,4,5,'#b59077')
 b.box(x,y+18,z,21.8,38,21,'#c4a790')
 for(let i=0;i<4;i++){
 const angle=i*tau/4
 function panel(u,Y,w,h,depth,color,t){b.box(x+C(angle)*u+S(angle)*t,y+Y,z+C(angle)*t-S(angle)*u,w,h,depth,color,angle)}
 panel(0,19,21.9,35,1,'#fff0cc',10.75)
 for(let j=0;j<9;j++){
  panel(0,2.5+j*3.86,19.5,2.37,.25,'#354654',11.3)
  panel(0,2.2+j*3.86,19.5,1.5,.28,'#66889a',11.34)
  panel(0,1.2+j*3.86,20,.35,.7,'#ffebce',11.6)
 }
 for(let j=-6;j<=6;j++)panel(j*1.61,19,.43,36,1,'#fff5db',11.67)
 for(let u of [-10.6,10.6])panel(u,18.6,1.65,37.4,1.35,'#ead4b3',11.6)
 }
 b.box(x,y+37,z,24,.85,24,'#ffedcc')
 b.box(x,y+38,z,18,1.3,16,'#beaf9a')
 b.box(x,y+39,z,7,1.6,11,'#fff3d7')
 b.cyl(x,y+42,z,.13,7,'#e1dfda')
}
function beckman(b,y){
 const x=-22.5,z=-165
 b.cyl(x,y,z,25,1,'#d1bbac')
 b.cyl(x,y+6,z,19.6,12,'#884f38')
 b.cyl(x,y+2,z,19.9,4,'#49626a')
 for(let i=0;i<48;i++){
 const t=i*tau/48
 b.box(x+S(t)*21.7,y+6,z+C(t)*21.7,.55,12,2.8,'#fff0d6',t)
 b.box(x+S(t)*21.7,y+11,z+C(t)*21.7,1.9,1.9,3,'#fff5dd',t,Math.PI/4)
 }
 b.cyl(x,y+12,z,23.7,.9,'#fff7e6')
 b.shape(new T.CylinderGeometry(7,23.8,4,48),x,y+14.2,z,1,1,1,'#fff1cc')
 b.cyl(x,y+16.4,z,7,.65,'#fff9eb')
 b.cyl(x,y+16.9,z,5.6,.65,'#bd9471')
}
function structure(b,o,ground){
 const {p,holes,h,name,base:y,bounds:[l,t,r,d]}=o
 if(name==='Caltech Hall'){hall(b,y);return}
 if(name==='Beckman Auditorium'){beckman(b,y);return}
 const core=l>-335&&r<360&&t>-385&&d<510
 const modern=/Resnick|Ginsburg|AWS|Chen |Annenberg|Cahill|Broad |Hameetman|Schlinger|Watson|Bechtel/.test(name)
 const spanish=/House|Athenaeum|Dabney|Arms |Kerckhoff|Spalding|Bridge |Linde Hall|Parsons|Guggenheim|Church|Gates|Crellin|Alles/.test(name)
 const terra=spanish||(!core&&rnd()<.34)
 const wall=modern?'#a4bac1':pick(['#edcba4','#ffdfbc','#f5ddbf','#eee4d0','#ffdaaa','#e8bd91'])
 const roof=terra?pick(['#b55333','#c5623f','#ce6945','#ac492d']):pick(['#d9cabc','#ded5c7','#cfc6b7'])
 const trim=modern?(/Ginsburg|Resnick/.test(name)?'#dc9b57':'#e8e0ce'):'#ffedcf'
 const floors=Math.min(6,Math.max(1,Math.round(h/3.9))),fh=h/floors
 const rings=[p,...holes],points=rings.flat()
 for(let tri of T.ShapeUtils.triangulateShape(...[p,holes].map((s,i)=>i?s.map(v=>v.map(a=>new T.Vector2(...a))):s.map(a=>new T.Vector2(...a))))){
 for(let i of tri){let [x,z]=points[i];b.vertex(x,y+h,z,roof)}
 }
 for(let ring of rings)ring.forEach(([x,z],i)=>{
 const [X,Z]=ring[(i+1)%ring.length],len=Math.hypot(X-x,Z-z)
 if(!len)return
 const a=(X-x)/len,c=(Z-z)/len,ang=Math.atan2(-c,a)
 // Outer rings run clockwise in the projected x,z plane.
 const pos=(u,v,s)=>[x+u*a-c*s,y+v,z+u*c+a*s]
 function plane(u,v,w,H,s,color,m=.83){b.quad(pos(u,v,s),pos(u+w,v,s),pos(u+w,v+H,s),pos(u,v+H,s),color,m)}
 function box(u,v,w,H,s,D,color){b.box(...pos(u,v,s),w,H,D,color,ang)}
 plane(0,-4,len,h+4,0,wall,.52)
 if(len<1.1)return
 if(core)box(len/2,h-.1,len+.14,.42,0,.54,trim)
 if(terra&&len>5){
 b.quad(pos(0,h+.14,.5),pos(len,h+.14,.5),pos(len-2,h+2,-3.6),pos(2,h+2,-3.6),roof,.87)
 b.quad(pos(2,h+2,-3.6),pos(len-2,h+2,-3.6),pos(len-2,h,-6.5),pos(2,h,-6.5),roof)
 for(let end of [0,len]){let u=end?len-2:2;b.quad(pos(end,h,.5),pos(u,h,-6.5),pos(u,h+2,-3.6),pos(end,h,.5),roof)}
 if(core)box(len/2,h, len+.6,.24,.3,.62,'#954527')
 }
 if(len<3)return
 let n=Math.floor(len/(modern?2.65:3.55))||1,w=len/n
 for(let j=0;j<floors;j++){
 let base=j*fh
 if(modern||name==='Baxter Lecture Hall'||name==='Thomas'){
 plane(0,base+.33,len,fh-.79,.05,modern?'#437283':'#455263')
 box(len/2,base+.32,len,.38,.16,.91,trim)
 }
 for(let k=0;k<n;k++){
 const u=w*(k+.5),door=core&&j===0&&k===Math.floor(n/2)&&n>=4
 let W=modern?w-.14:w*.56,H=door?fh*.88:fh*.57,Y=door?.02:base+fh*.21
 plane(u-W/2,Y,W,H,.105,door?'#69422c':pick(['#466875','#4e7783','#415c6b','#527483']),.62)
 if(!core)continue
 plane(u-W/2,Y+H*.76,W,H*.24,.123,'#344754')
 plane(u-.05,Y,.1,H,.145,modern?'#cedfdf':'#bdac93')
 if(spanish&&j===0&&n>2){
 for(let q=0;q<8;q++){
 let a=Math.PI*q/8,A=Math.PI*(q+1)/8
 const arc=(g,r)=>pos(u+C(g)*r,Y+H-.3+S(g)*r,.16)
 b.quad(arc(a,W/2),arc(A,W/2),arc(A,W/2+.22),arc(a,W/2+.22),trim)
 b.quad(arc(a,W/2),arc(A,W/2),pos(u,Y+H-.3,.15),pos(u,Y+H-.3,.15),'#354553')
 }
 }
 if(!modern)box(u,Y,W+.28,.15,.17,.29,trim)
 }
 }
 if(core&&(modern||/Baxter|Thomas|Beckman|Fairchild/.test(name))){
 for(let j=0;j<=n;j++)box(j*w,h/2,.24,h,.31,.66,trim)
 if(/Thomas|Baxter/.test(name))for(let j=0;j<n;j+=2)box(j*w,1.95,.65,4,1.7,.62,trim)
 if(/Thomas|Baxter/.test(name))box(len/2,4,len,.38,1,2.7,trim)
 }
 })
 if(core&&!terra&&r-l>12&&d-t>12){
 for(let i=0;i<4;i++){
 let x=l+4+rnd()*(r-l-8),z=t+4+rnd()*(d-t-8)
 if(occupied([o],x,z)){b.box(x,y+h+.6,z,4,1.3,2.6,'#adac9d');b.box(x,y+h+1.3,z,4.15,.15,2.7,'#f9e6ca')}
 }
 }
}
function landscape(scene,data,ground){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=4096
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.scale(2.048,2.048);ctx.translate(1000,1000)
 ctx.fillStyle='#aec476';ctx.fillRect(-1000,-1000,2000,2000)
 function disk(x,z,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,z,r,0,tau);ctx.fill()}
 function line(p,c,w){ctx.beginPath();p.forEach(([x,z])=>ctx.lineTo(x,z));ctx.strokeStyle=ctx.fillStyle=c;if(w){ctx.lineWidth=w;ctx.stroke()}else ctx.fill()}
 for(let i=0;i<50000;i++)disk(rnd()*1600-800,rnd()*1500-800,rnd()*4,'#507e4220')
 for(let [p,k] of data.areas)line(p,k==='water'?'#42acbf':k==='grass'?'#91bb60':'#929490')
 ctx.lineCap=ctx.lineJoin='round'
 for(let [p,w] of data.paths)line(p,'#c8b598',w+1)
 for(let [p,w,k] of data.paths)line(p,w<4||k==='pedestrian'?'#f6e2c5':'#777e85',w)
 ctx.setLineDash([4,5]);for(let [p,w] of data.paths)if(w>=9)line(p,'#ffe6aa',.38);ctx.setLineDash([])
 for(let i=0;i<4;i++)line([[-41+i*12,-140],[-41+i*12,-28]],'#f8dbb6',3)
 line([[-22,-145],[-22,0]],'#f6e2c5',4)
 line([[-22,-142],[-22,-36]],'#8db653',26)
 for(let z of [80,104])line([[-99,z],[-11,z]],'#f7d8ae',5)
 line([[32,92],[297,94]],'#e3ad7d',5)
 for(let {p} of data.buildings)line(p,'#43392444',3)
 const trees=[]
 function plant(x,z,k,size){trees.push([x,z,k,size]);disk(x,z,size*.39,'#22302120');disk(x,z,size*.25,'#34332827')}
 for(let [x,z,palm] of data.trees)plant(x,z,palm?1:0,7+rnd()*8)
 for(let i=0;i<2350;i++){
 let x=rnd()*1150-540,z=rnd()*1120-620
 if(occupied(data.buildings,x,z)||Math.abs(x+22)<20&&z<0&&z>-195||z>78&&z<105&&x>-100&&x<297||z>345&&x>-164&&x<70)continue
 let color=ctx.getImageData(Math.round(2048+x*2.048),Math.round(2048+z*2.048),1,1).data
 if(color[1]<=color[0]||color[2]>169)continue
 plant(x,z,rnd()<.09?1:rnd()<.078?2:0,4+rnd()*9)
 }
 for(let x=119;x<298;x+=10)for(let z of [87,99])plant(x,z,3,5+rnd()*2)
 for(let z=-130;z<=-28;z+=11)for(let x of [-37,-7])plant(x,z,0,7+rnd()*3)
 for(let x=-96;x<-12;x+=14)for(let z of [76,108])if(x>-66||z===76)plant(x,z,1,13+rnd()*7)
 for(let [x,z] of [[-6,80],[26,96],[18,112],[-48,114],[-90,113],[-112,81],[39,84],[-26,66]])plant(x,z,2,9)
 for(let x=42;x<144;x+=14)for(let z of [83,102])plant(x,z,1,13+rnd()*6)
 for(let x=-103;x<22;x+=7)for(let z of [118,64])plant(x,z,0,4+rnd()*5)
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8
 const g=new T.PlaneGeometry(2000,2000,175,175);g.rotateX(-Math.PI/2)
 const a=g.attributes.position
 for(let i=0;i<a.count;i++)a.setY(i,ground(a.getX(i),a.getZ(i)))
 g.computeVertexNormals()
 const m=new T.Mesh(g,new T.MeshLambertMaterial({map:texture}));m.receiveShadow=true;scene.add(m)
 // One instanced batch per species and district for frustum culling.
 for(let k=0;k<4;k++){
 let b=new Batch()
 if(k===1){
 b.shape(new T.CylinderGeometry(.012,.024,1,7),0,.5,0,1,1,1,'#996b47')
 for(let i=0;i<13;i++){
 let t=i*2.4,r=.18+rnd()*.13,y=1.03+rnd()*.09
 const pt=(u,h,w)=>[S(t)*u+C(t)*w,h,C(t)*u-S(t)*w]
 const green=pick(['#5b922c','#718e29','#447b35','#79a734'])
 for(let j=-1;j<2;j+=2){
 b.quad(pt(0,1,0),pt(.55*r,y,0),pt(.6*r,y-.034,j*.047),pt(0,1,0),green)
 b.quad(pt(.55*r,y,0),pt(r,y-.13,0),pt(r*.82,y-.11,j*.026),pt(.6*r,y-.034,j*.047),green)
 }
 }
 }else{
 b.shape(new T.CylinderGeometry(.019,.044,.65,6),0,.325,0,1,1,1,'#6f513e')
 for(let i=0;i<6;i++){
 let t=i*2.4,u=i===5?0:.19
 const color=pick(k===2?['#a771c2','#ac84df','#cd9ced']:k===3?['#728951','#849958','#94a876']:['#488444','#62932d','#87ad3e','#5e932f','#377545'])
 b.shape(ball,u*S(t),i===5?.84:.58+rnd()*.14,u*C(t),.23,.24,.23,color,t)
 }
 }
 let mesh=b.mesh(),groups={}
 for(let [x,z,type,h] of trees)if(type===k)(groups[Math.floor(x/160)+','+Math.floor(z/160)]??=[]).push([x,z,h])
 for(let list of Object.values(groups)){
 let inst=new T.InstancedMesh(mesh.geometry,mat,list.length)
 list.forEach(([x,z,h],i)=>{obj.position.set(x,ground(x,z)-.12,z);obj.scale.setScalar(h);obj.rotation.set(0,rnd()*tau,0);obj.updateMatrix();inst.setMatrixAt(i,obj.matrix);inst.setColorAt(i,new T.Color().setScalar(.65+rnd()*.55))})
 inst.castShadow=inst.receiveShadow=true;scene.add(inst)
 }
 }
}
export function build(scene,data,terrain){
 const ground=(x,z)=>sample(terrain.near,x,z)-sample(terrain.near,0,0)
 const chunks={}
 for(let o of data.buildings){
 let [l,t,r,d]=o.bounds=bounds(o.p),x=(l+r)/2,z=(t+d)/2
 o.base=ground(x,z);o.top=o.base+(/Beckman Auditorium/.test(o.name)?17:o.name==='Caltech Hall'?40:o.h+2)
 const b=chunks[Math.floor(x/90)+','+Math.floor(z/90)]??=new Batch()
 structure(b,o,ground)
 }
 for(let b of Object.values(chunks))scene.add(b.mesh())
 landscape(scene,data,ground)
 let decor=new Batch()
 for(let x of [-43,-23]){
 for(let i=0;i<95;i++){
 let t=i*2.4,r=1.5*i/95,u=x+r*S(t),v=92+r*C(t)
 decor.shape(ball,u,ground(u,v)+3*(1-r*r/2.25)+.25,v,.1,.25,.1,'#daffff')
 }
 }
 for(let i=0;i<170;i++){
 let x=-45+rnd()*31,z=85+rnd()*13
 decor.box(x,ground(x,z)+.085,z,rnd()*1.7,.025,.12,'#91e4df')
 }
 for(let [p,k,name] of data.areas)if(name==='Turtle Pond'){
 for(let [x,z] of p)decor.shape(ball,x,ground(x,z),z,.46,.24,.37,'#908570')
 }
 for(let x=126;x<290;x+=20){
 for(let z of [89,97]){
 const y=ground(x,z)
 decor.box(x,y+.48,z,2,.16,.6,'#995335')
 for(let i of [-.75,.75])decor.box(x+i,y+.25,z,.12,.5,.5,'#48464a')
 decor.cyl(x+3,y+1.6,z,.07,3.2,'#394447');decor.cyl(x+3,y+3.3,z,.22,.45,'#fff8cf')
 }
 }
 scene.add(decor.mesh())
 return ground
}
export function mountains(scene,{far}){
 const g=new T.PlaneGeometry(60000,60000,300,300);g.rotateX(-Math.PI/2)
 const a=g.attributes.position,cols=[]
 for(let i=0;i<a.count;i++){
 let r=Math.hypot(a.getX(i),a.getZ(i)),h=far.h[i]-233
 a.setY(i,r<1100?-90:h-12)
 col.set('#75948c').lerp(new T.Color('#7283a3'),Math.min(1,Math.max(0,h/1550)))
 cols.push(...col.toArray())
 }
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals()
 scene.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,flatShading:true})))
}
