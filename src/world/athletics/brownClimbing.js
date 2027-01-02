import {
  BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshLambertMaterial, Raycaster, Vector3,
} from 'three'
import { painted } from '../../interiors/roomKit'
import { circle } from '../../interiors/roomDetails'

// The orange face rises in front of the gray wall. Use the real break in
// profile. The bolt grid, individual routes and mat folds are illustrative.
const width=3.04, height=6.5
const gray=.391, gold=.543, returnU=.887
const pins=['#285597','#d8a72c','#a93628','#5d7840','#333334','#978a76']

function paint(k) {
  return painted(404,736,(c,W,H)=>{
    const w=W*returnU
    c.fillStyle='#a35035'
    c.fillRect(0,0,W,H)
    c.fillStyle='#bf5936'
    c.fillRect(0,0,w,H)
    c.fillStyle='#56555a'
    c.fillRect(0,0,w*gray,H)
    c.fillStyle='#b78850'
    c.fillRect(w*gray,0,w*(gold-gray),H)
    c.fillStyle='#552a1973'
    for (let i=1;i<7;i++) c.fillRect(0,H*i/7,W,1.3)
    for(const u of [gray,gold,.854]) c.fillRect(u*w,0,1.3,H)
    for(let i=0;i<18;i++) for(let j=0;j<40;j++)
      circle(c,9+i*19+(j%2)*6,j*18,1.12,'#231916aa')
    for(let i=0;i<1600;i++) {
      c.fillStyle=i%2?'#fff6e711':'#32161613'
      c.fillRect(k.random()*W,k.random()*H,2+11*k.random(),.86)
    }
    // Shaded grips and route tape are part of the surface at every scale.
    for(let j=0;j<22;j++) for(let i=0;i<9;i++) {
      if(k.random()<.18) continue
      const x=(.18+i+k.random()*.63)*w/9,y=8+(j+k.random()*.74)*H/24
      const r=2.7+k.random()*6.5
      const color=pins[(j*5+i*17+Math.floor(3*k.random()))%pins.length]
      c.save()
      c.translate(x,y)
      c.rotate(k.random()*2-1)
      c.scale(1,.54+k.random()*.4)
      if((j+i)%4===0) {
        c.fillStyle=j%3?'#bcd28d':'#dd7da8'
        c.fillRect(0,0,3.7,r*2)
      }
      circle(c,1.6,2.9,r*1.09,'#2a18139d')
      circle(c,0,0,r,color)
      circle(c,-r*.47,-r*.31,r*.68,color)
      circle(c,-r*.47,-r*.31,r*.59,'#ffead940')
      circle(c,r*.23,0,1.43,'#281f25')
      c.restore()
    }
    for(const rope of [.309,.766]) {
      c.fillStyle='#3f1c1e8a'
      c.fillRect(w*rope,0,4.3,H)
      c.fillStyle=rope<gray?'#bf4235':'#423c2b'
      c.fillRect(w*rope-1,0,2.7,H)
    }
  })
}

// Four strips share one atlas. The bottom sits behind the folded mats.
// The upper boundary follows the underside of the vault at each crease.
function wallProfile(mesh, center, top) {
  const positions=[],uv=[],index=[]
  for(const [column,[u,v,depth]] of [
    [0,0,0], [gray,gray,0], [gold,gold,1], [1,1,1], [1,1/returnU,0],
  ].entries()) {
    // Overlap the short orange return by half a millimetre. Otherwise
    // the float32 edge can leave a slit precisely along the jamb.
    const local=(u-.5)*width-(column===0?.0005:0)
    for(const [row,[y,overhang]] of [
      [0,0],[1.52,.018],[2.94,.316],[top(center+local)-.25,.546],
    ].entries()) {
      positions.push(local,y-height/2,column===4?-.055:depth*overhang)
      uv.push(v*returnU,y/height)
      const i=4*column+row
      if(row&&column) index.push(i-5,i-1,i,i-5,i,i-4)
    }
  }
  mesh.geometry.setIndex(index)
  mesh.geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  mesh.geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
  mesh.geometry.deleteAttribute('normal')
  mesh.geometry.computeVertexNormals()
}

// Only the large projecting holds need geometry. Sample the sloping
// backing once while making the room, then share one flat-shaded draw.
function volumes(k, wall) {
  wall.updateWorldMatrix(true,false)
  const probe=new Raycaster(new Vector3(),new Vector3(1,0,0))
  function onPanel(z,y,h) {
    probe.ray.origin.set(k.w-1,y,z)
    const p=probe.intersectObject(wall)[0].point
    return [p.x-h,y,z]
  }
  const positions=[],colors=[]
  for(const [u,y,r,m,tone] of [
    [.19,2.06,.13,.08,0],[.32,2.63,.075,.09,2],[.463,3.63,.20,.142,4],
    [.65,3.437,.31,.169,4],[.68,2.252,.228,.138,0],[.81,3.94,.199,.152,3],
    [.922,2.92,.177,.115,5],[.784,1.946,.14,.108,1],[.71,4.79,.133,.08,0],
  ]) {
    const z=wall.position.z+(u-.5)*width, tint=new Color(pins[tone])
    const corners=[onPanel(z-r,y-r*.64,-.008),onPanel(z+r,y-r*.32,-.008),
      onPanel(z+.29*r,y+r,-.008)]
    const tip=onPanel(z,y,m)
    for(let i=0;i<3;i++) {
      positions.push(...corners[i],...corners[(i+1)%3],...tip)
      for(let j=0;j<3;j++) colors.push(tint.r,tint.g,tint.b)
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setAttribute('color',new Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  const caps=new Mesh(g,new MeshLambertMaterial({vertexColors:true}))
  caps.name='Brown climbing volumes'
  k.assembly.add(caps)
}

export function climbingWall(k,top) {
  const {w,d,panel,box}=k, z=-d+2.58
  const wall=panel(w-.055,height/2,z,width,height,paint(k),-Math.PI/2)
  wall.name='Brown climbing wall'
  wallProfile(wall,z,top)
  volumes(k,wall)
  box(w-.05,1.54,-d+.53,.094,3.08,1.06,'#ce4d20')
  for(let j=0;j<4;j++) {
    const v=-d+.52+1.025*j
    box(w-.49,.746,v,.223,1.5,1.014,j%2?'#635f5d':'#716d6a','matte',0,0,-.29)
    box(w-.471,1.206,v,.019,.046,1.016,'#494344','matte',0,0,-.29)
  }
  k.solid(w-.42,-d+2.05,.84,4.1)
}
