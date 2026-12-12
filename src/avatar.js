import * as T from 'three'
export function avatars(cam){
 const beaver=new T.Group(),bike=new T.Group()
 cam.add(beaver,bike)
 const soft=new T.SphereGeometry(1,18,12),box=new T.BoxGeometry(),stick=new T.CylinderGeometry(1,1,1,10)
 function part(parent,g,c,x,y,z,w,h,d,rz=0,rx=0){
 let o=new T.Mesh(g,new T.MeshLambertMaterial({color:c}))
 o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,0,rz);parent.add(o);return o
 }
 const fur=0x99512c,paw=0x49281d,leather=0x552e20
 const blob=(...args)=>part(beaver,soft,...args)
 blob(fur,0,0,0,.42,.37,.61)
 blob(0xb56434,0,.35,-.31,.50,.45,.411)
 for(let s of [-1,1]){
 blob(fur,.39*s,.65,-.31,.137,.155,.097)
 blob(paw,.393*s,.66,-.247,.084,.09,.037)
 blob(fur,.51*s,.06,0,.42,.142,.16,s*.2)
 blob(paw,.87*s,.13,0,.157,.123,.144,s*.2)
 blob(paw,.29*s,-.17,.4,.119,.12,.21)
 blob(0x362526,.473*s,.43,-.393,.08,.14,.15)
 blob(0xf7b045,.49*s,.43,-.4,.075,.115,.132)
 }
 blob(leather,0,.46,-.318,.518,.091,.419)
 part(beaver,box,0xffbc52,0,.462,.104,.175,.105,.03)
 part(beaver,box,leather,0,.462,.125,.113,.061,.013)
 const tail=blob(0x503026,0,-.12,.82,.245,.088,.511,0,.21)
 for(let i=-1;i<=1;i++)for(let s of [-1,1]){
 const stripe=part(beaver,box,0x341e19,0,-.032-i*.035,.83+i*.155,.016,.016,.48,0,.21)
 stripe.rotation.y=s*.88
 }
 blob(0xff570e,0,.12,-.15,.481,.128,.523)
 part(beaver,box,0xff5710,-.39,.08,.56,.205,.052,.73,-.12,.1).rotation.y=-.51
 part(beaver,box,0xffecce,-.513,.056,.78,.211,.056,.075,-.12,.1).rotation.y=-.51
 for(let i of [-1,1]){
 part(bike,stick,0x343643,i*.49,0,0,.047,.44,.047,Math.PI/2)
 part(bike,stick,0xe57830,i*.29,-.05,0,.039,.21,.039,-i*1.07)
 part(bike,stick,0x444448,i*.41,-.071,-.11,.017,.34,.017,i*1.2)
 }
 part(bike,stick,0x252629,0,-.1,0,.041,.63,.041,Math.PI/2)
 part(bike,stick,0xfb6a20,0,-.3,0,.066,.42,.066)
 part(bike,stick,0x242932,0,-.09,0,.09,.081,.09)
 part(bike,stick,0xe7edf0,-.23,.035,0,.063,.069,.063)
 return (mode,time,bank,aspect)=>{
 beaver.visible=mode===1;bike.visible=mode===2
 beaver.position.set(0,-1.15+Math.sin(time*.003)*.024,-5)
 beaver.scale.setScalar(Math.min(.65,aspect*.56))
 beaver.rotation.set(.16,0,bank)
 tail.scale.y=.09
 bike.position.set(0,-.62,-1.28);bike.rotation.z=bank
 }
}
