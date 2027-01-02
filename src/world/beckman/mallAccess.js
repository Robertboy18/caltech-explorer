import * as T from 'three'

// East approach to Behavioral Biology. Three risers in the supplied
// walk (bfudwF9ideA 264.53 s). LA-B23 places the change from 2.0 to
// 2.4 m between x=-39.4 and -40.7. Widths and trim are estimates.
export function biologyApproach(b) {
  const z=-94.525, foot=-39.4, run=.37, width=5.28
  const landing=2.47, top=foot-3*run, end=-46.33
  b.steps.flight(foot,z,-1,0,5.65,width,false)
  for(let i=0;i<3;i++){
    const x=foot-i*run, y=landing-.15*(2-i)
    b.tread(x-run/2,y-.31,z,run,.62,width,'#cbbfac')
    b.box(x+.004,y-.061,z,.01,.033,width,'#958e82')
    b.box(x+.009,y-.012,z,.021,.024,width,'#e1d8c8')
  }
  b.tread((top+end)/2,landing-.311,z,top-end,.622,width,'#d3c6b1')
  for(let x=top;x>end;x-=1.47)
    b.box(x,landing+.002,z,.014,.004,width,'#9f9689')
  for(const side of [-1,1]){
    const v=z+side*(width/2+.224),x=foot-.92
    // Short solid cheeks with pale overhanging caps and a recessed joint.
    b.box(x,2.05,v,1.86,.77,.43,'#c9bca9',0,-.126)
    b.box(x,2.436,v,1.92,.048,.45,'#776c5d',0,-.126)
    b.box(x,2.521,v,2.054,.128,.526,'#e4dbcc',0,-.126)
    b.steps.solids.box(x,v,2.07,.526,0,1.7,2.72)
  }
}

// In the same walk, the two freestanding name slabs face each other
// across the Mall. The three lines on the west slab resolve at 263.3s.
const names=[
  [-6.196,-89.23,-1,['DONALD E BAXTER M D','HALL OF THE HUMANITIES','AND SOCIAL SCIENCES']],
  [-38.68,-89.12,1,['THE MABEL AND ARNOLD BECKMAN','LABORATORIES','OF BEHAVIORAL BIOLOGY']],
]
export function mallSigns(scene,b,ground){
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=280*names.length
  const c=canvas.getContext('2d')
  c.textAlign='center'
  c.font='bold 59px Arial'
  c.letterSpacing='6px'
  c.fillStyle='#38332e'
  const points=[],uv=[]
  for (const [i,[x,z,dir,lines]] of names.entries()) {
    const y=ground(x,z), start=b.count
    b.box(x,y+.242,z,.181,.614,1.754,'#bcae99')
    b.box(x+dir*.094,y+.277,z,.044,.495,1.687,'#e6d9c3')
    for (const s of [-1,1]){
      b.box(x+dir*.102,y+.262,z+s*.864,.098,.583,.049,'#f1e1c7')
      b.box(x+dir*.102,y+.277+s*.268,z,.098,.053,1.686,'#eedfc5')
    }
    b.uplight?.(start,()=>.073)
    b.contacts.box(x,z,.31,1.78,0,y-.085,y+.56)
    for (const [j,text] of lines.entries()) c.fillText(text,512,i*280+91+73*j,922)
    for (const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
      points.push(x+dir*.121,y+.264+(v-.5)*.454,z-dir*(u-.5)*1.656)
      uv.push(u,1-(i+1-v)/names.length)
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=4
  map.colorSpace=T.SRGBColorSpace
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.computeVertexNormals()
  const label=new T.Mesh(geo,new T.MeshLambertMaterial({map,transparent:true,depthWrite:false}))
  label.receiveShadow=true
  scene.add(label)
}
