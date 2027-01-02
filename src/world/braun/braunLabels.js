import * as T from 'three'
import { clipped } from '../../engine/distance'
import { northDoor, northPitch } from './braunPlan'
import { principles } from '../athletics/athleticsWalk'
import { athleticMark } from '../athletics/athleticMark'

// Wilson at the northwest corner of the gym. The west face has the
// bus arrow. B23 returns support the corner, dimensions are estimates.
const x=-233.38, z=395.59, width=1.27, height=1.115
const brown='#49282b', charcoal='#211f23', light='#fff8f2'

function lettering(g){
  g.fillStyle=brown
  g.fillRect(0,0,212,187)
  g.fillStyle=charcoal
  g.fillRect(0,188,212,68)
  g.strokeStyle=light
  g.lineWidth=2
  g.strokeRect(7,7,197,173)
  g.strokeRect(7,195,197,54)
  g.textBaseline='middle'
  g.textAlign='center'
  g.fillStyle=light
  function word(t,u,v,h,w=185) {
    g.font='bold '+h+'px Arial, sans-serif'
    g.fillText(t,u,v,w)
  }
  word('Caltech',106,34,22)
  word('Braun',106,78,23)
  word('Athletic Center',106,105,19)
  word('660 S. Wilson Ave.',68,160,11,111)
  word('Bldg',181,145,10)
  word('3',181,162,16)
  word('Bus Parking',68,221,17)
  g.fillRect(138,219,34,6)
  g.beginPath()
  g.moveTo(168,212)
  g.lineTo(188,222)
  g.lineTo(168,232)
  g.fill()
}

// Faces are wound towards the reader, including the reverse of each
// banner. Keep all three panels and ten cloth faces in one small draw.
export function braunLabels(scene,b,ground,gym) {
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=256
  const g=canvas.getContext('2d')
  lettering(g)
  const p=[],uv=[],indices=[]
  function face(pt,u,v,w,h) {
    const start=p.length/3
    for(const j of [-1,1])for(const i of [-1,1]){
      p.push(...pt(i/2,j/2))
      uv.push((u+(i<0?0:w))/512,1-(v+(j<0?h:0))/256)
    }
    indices.push(start,start+1,start+3,start,start+3,start+2)
  }
  const y=ground(x,z)
  for(const [X,Z] of [[x,z],[x+width,z],[x,z+width]]){
    const foot=ground(X,Z)-.071
    b.beam(X,(foot+y+1.925)/2,Z,.042,y+1.925-foot,.042,charcoal)
  }
  for (const west of [true,false]){
    const X=west?x:x+width/2, Z=west?z+width/2:z
    const w=west?.053:width,d=west?width:.053
    b.contacts.box(X,Z,w,d,0,y-.15,y+1.931)
    b.box(X,y+1.368,Z,w,height,d,brown)
    face((u,v)=>[west?x-.033:X-width*u,y+1.368+height*v,west?Z+width*u:z-.033],
      3,3,205,181)
  }
  b.box(x,y+.594,z+width/2,.053,.346,width,charcoal)
  face((u,v)=>[x-.033,y+.594+.346*v,z+width*(u+.5)],3,191,205,62)

  // The two western flags read Excel and Transform in the 2024 walk.
  // Order at the east end is inferred from the matching athletic walk.
  const [a,r]=gym.p[24], [A,R]=gym.p[25]
  const len=Math.hypot(A-a,R-r), c=(A-a)/len, s=(R-r)/len
  for(let i=0;i<5;i++){
    const x0=216+98*(i%3), y0=128*Math.floor(i/3)
    g.fillStyle='#ad422b'
    g.fillRect(x0,y0,98,128)
    g.save()
    g.translate(x0+49,y0+46)
    g.scale(.188,.178)
    g.translate(-256,-187)
    athleticMark(g)
    g.restore()
    g.font='bold 16px Arial, sans-serif'
    g.fillStyle=light
    g.fillText(principles[4-i]+'.',x0+49,y0+96,88)
    for(const side of [1,-1])face((u,v)=>{
      const along=northDoor-northPitch*i+side*.027
      const out=.471-u*side*.665
      return [a+along*c-s*out,gym.base+3.642+v*.772,r+along*s+c*out]
    },x0+3,y0+3,92,122)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const labels=new T.Mesh(geo,new T.MeshLambertMaterial({map}))
  labels.receiveShadow=true
  scene.add(clipped(labels,72,43))
}
