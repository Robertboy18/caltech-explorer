import { IcosahedronGeometry } from 'three'
const leaf=new IcosahedronGeometry(1,0)
const iron='#332f2c'
export function hedge(b,g,x,z,dx,dz,h=1,flowers=false){
  const n=Math.ceil(Math.hypot(dx,dz)*2.4)
  for(let i=0;i<=n;i++){
    const u=x+dx*i/n,v=z+dz*i/n,y=g(u,v),a=i*13.7+x
    for(let j=0;j<4;j++){
      const t=a+j*1.57,H=h*(.86+.17*Math.sin(t*3))
      const X=u+.24*Math.cos(t),Z=v+.24*Math.sin(t)
      b.shape(leaf,X,y+H*.47,Z,.38,H*.61,.38,['#425b31','#506d39','#657c42','#395530'][j],t,.15)
      if(flowers)b.shape(leaf,X,y+H*1.06,Z,.086,.09,.09,typeof flowers==='string'?flowers:j%2?'#b31841':'#ed4267',a)
    }
  }
}
export function vines(b,x,y,z,w,h){
  for(let i=0;i<w*4;i++){
    const drop=h*(.65+.21*Math.sin(i*.37)+.15*Math.cos(i*2.4))
    for(let j=0;j<3;j++)
      b.shape(leaf,x+i*.25,y+.14-drop*j*.34,z,.38,.25+drop*.22,.32,
        ['#617737','#475d2b','#344e2c'][j],i,.16*Math.sin(i))
  }
}
export function rack(b,g,x,z){
  const y=g(x,z)
  for(const s of [-1,1])b.cyl(x,y+.35,z+s*.57,.031,.89,iron)
  for(const h of [.36,.79])b.box(x,y+h,z,.061,.061,1.17,iron)
}
export function lamp(b,g,x,z){
  const y=g(x,z)
  b.contacts?.circle(x,z,.055,y-.1,y+3.75)
  b.cyl(x,y+1.85,z,.054,3.7,iron)
  b.cyl(x,y+3.72,z,.21,.14,'#fff3d4')
  b.cyl(x,y+3.9,z,.34,.26,iron)
}
