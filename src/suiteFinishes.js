// ZGF's two suite views show the same gray striated carpet, white
// bulkhead and exposed concrete beside the window. Room assignments,
// widths, fixture count and the depth of the ceiling step are inferred.
export function suiteCarpet(c, k) {
  const {w, d, random} = k
  // Lay staggered strips into the existing floor canvas once. Use world
  // units so the weave has the same weight across all four room sizes.
  c.fillStyle = '#88888c'
  c.fillRect(-w, -d, 2*w, 2*d)
  for (let z=-d; z<d; z+=.233) {
    for (let x=-w-random(); x<w; x+=1.06) {
      c.fillStyle = random() < .5 ? '#2834471e' : '#eff0fd20'
      c.fillRect(x,z,1.06,.233)
      for (let i=0; i<9; ++i) {
        c.fillStyle = ['#31354954', '#ebe7df48', '#49516146'][i%3]
        c.fillRect(x+random()*.21,z+random()*.194,.412+random()*.43,.016+random()*.016)
      }
    }
  }
}

function downlight(k,x,ceiling,z) {
  k.drum(x,ceiling-.005,z,.144,.018,.144,'#c4c2b9')
  k.drum(x,ceiling-.009,z,.106,.024,.106,'#fff7e6','light')
}

export function suiteCeiling(k, left, right, front, back, bay, span) {
  const depth=front+k.d, h=k.h-.02
  // Concrete reveal in front of the ceiling step, with faint form joints.
  k.box(bay,h+.015,front-depth/2,span,.03,depth,'#d5dae0')
  for (const side of [-1,1]) {
    k.box(bay+side*span/6,h,front-depth/2,.019,.006,depth,'#c0c5ca')
    downlight(k,bay+side*span*.261,h,front-depth*.485)
  }
  k.box(bay,h,front-depth*.6,span,.01,.021,'#c0c5ca')
  const width=right-left, center=(left+right)/2, low=k.h-.226
  k.box(center, k.h-.112, (front+back)/2, width, .228, back-front, '#f0f8ff')
  for (const s of [-1,1]) {
    const u=center+s*width*.258
    k.box(u,low-.004,front+.261,1.16,.014,.257,'#d0ccc2')
    for(let n=-2; n<=2; n++)
      k.box(u,low-.012,front+.261+n*.041,1.082,.006,.033,'#626568')
    for (const z of [front+.753,back-.614]) downlight(k,u,low,z)
  }
  // Narrow paired return grilles on the vertical face.
  for (const side of [-1,1])
    k.box(center+.285*side,low+.111,front-.005,.548,.073,.017,'#565960')
}

// A representative room has no fixed campus orientation. Suggest the
// courtyard planting with different crops of the same canopy.
export function canopy(c,w,h,random) {
  const sky=c.createLinearGradient(0,0,0,h)
  sky.addColorStop(0,'#a3cbec')
  sky.addColorStop(.59,'#f4edda')
  sky.addColorStop(1,'#8e9974')
  c.fillStyle=sky
  c.fillRect(0,0,w,h)
  function leaves(x,y,rx,ry,r,n,tones) {
    for(const tone of tones){
      c.beginPath()
      for(let i=0;i<n;i++){
        const a=random()*2*Math.PI, d=Math.sqrt(random())
        const u=x+d*rx*Math.cos(a), v=y+d*ry*Math.sin(a)
        c.moveTo(u,v)
        c.ellipse(u,v,r*(.55+random()),r*(.26+.71*random()),random()*Math.PI,0,Math.PI*2)
      }
      c.fillStyle=tone
      c.fill()
      y-=ry*.12
    }
  }
  for (let j=0; j<15; j++)
    leaves(j*56,244+random()*31,56,37+random()*19,10,24,['#829281a4','#b6bd9bbb','#e8d6959e'])
  for(const [x,y,dir] of [[-9,142,1],[296,224,-1],[547,161,1],[805,236,-1]]){
    const u=x+dir*19
    c.lineWidth=5
    c.strokeStyle='#6a655caa'
    c.beginPath()
    c.moveTo(x,h)
    c.lineTo(u,y+38)
    c.lineTo(x+dir*53,y)
    c.stroke()
    for(const s of [-1,1]){
      const tx=u+s*64, ty=y-19-random()*58
      c.lineWidth=1.65
      c.beginPath()
      c.moveTo(u,y+39)
      c.lineTo(u+s*13,y+8)
      c.lineTo(tx,ty)
      c.stroke()
      leaves(tx,ty,91,49,7,81,['#5878649a','#8d9e56a3','#cfcf838f'])
      leaves(tx+s*42,ty+27,87,54,4,89,['#536f478c','#bec77699'])
    }
  }
  c.fillStyle='#fff4da19'
  c.fillRect(0,0,w,h)
}

export function canopyCrop(pane,index,width,height) {
  const {width:w,height:h}=pane.material.map.image
  const a=(width*h)/(height*w)
  const dx = Math.min(1,a), dy = Math.min(1,1/a)
  const start=(1-dx)*((.618034*index+.19)%1)
  const uv=pane.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)
    uv.setXY(i,start+dx*uv.getX(i),(1-dy)*.5+dy*uv.getY(i))
}
