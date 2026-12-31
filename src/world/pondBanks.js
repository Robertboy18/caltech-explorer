import { IcosahedronGeometry } from 'three'
import { pondDeck } from '../pondBridges.js'

// The garden edge is mostly exposed aggregate, with intermittent granite,
// not a continuous boulder wall. The west spill and both landings are open.
function shore(ring) {
  const normals = ring.map(([x,z],i)=>{
    const [u,v] = ring[(i+1)%ring.length], length = Math.hypot(u-x,v-z)
    return [(z-v)/length,(u-x)/length,length]
  })
  const rim = []
  for (const [i,[x,z]] of ring.entries()) {
    const [nx,nz,len] = normals[i], [px,pz] = normals.at(i-1)
    const stops = Math.ceil(len/.49)
    for (let j=0;j<stops;j++) {
      const s = len*j/stops
      const m = j ? 1 : Math.max(.72,1+nx*px+nz*pz)
      const dx = j ? nx : (nx+px)/m, dz = j ? nz : (nz+pz)/m
      rim.push([x+nz*s,z-nx*s,dx,dz])
    }
  }
  return rim
}

function edging(b, rim, level, ground) {
  const course = rim.map(([x,z,nx,nz],i)=>{
    const rise = .123+.018*Math.sin(i*.74)+.006*Math.cos(i*2.8)
    function section(d) {
      const u=x+d*nx, v=z+d*nz, y=level(u)
      return [[u,y+rise,v],[u,Math.min(ground(u,v)-.046,y-.09),v]]
    }
    const [inner, toe] = section(-.089)
    const [outer, heel] = section(.236+.043*Math.cos(i))
    return { inner, toe, outer, heel, gap:pondDeck(inner[0],inner[2],.47)!=null }
  })
  for (const [i,a] of course.entries()) {
    const c=course[(i+1)%course.length]
    if (a.gap) continue
    const grey='#c4b8a9'
    b.quad(a.inner,a.outer,c.outer,c.inner,grey,.968)
    b.quad(a.toe,a.inner,c.inner,c.toe,'#948675',.57)
    b.quad(a.outer,a.heel,c.heel,c.outer,'#978771',.79)
    if (course.at(i-1).gap) b.quad(a.inner,a.toe,a.heel,a.outer,'#948675')
    if (c.gap) b.quad(c.inner,c.outer,c.heel,c.toe,'#948675')
  }
  return course
}

// Sample the very same two triangles as the cap. A pebble positioned
// from the water level alone would hang above the steeper bends.
function pointOnTop(a,b,t,w) {
  return a.inner.map((v,i)=>v + Math.min(t,w)*(b.outer[i]-v) +
    (w>t ? (w-t)*(a.outer[i]-v) : (t-w)*(b.inner[i]-v)))
}

function granite(j,detail) {
  const g = new IcosahedronGeometry(1,detail), p=g.attributes.position
  for (let i=0;i<p.count;i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i)
    const r=1+.134*Math.sin(x*17+z*31+y*14+j*12.2)
    p.setXYZ(i, x*r,Math.min(.77+x*.21,y*r),z*r)
  }
  return g
}

// These clumps follow the footbridge and the two banks facing the arches.
// The reed lengths are estimates from the height of the nearby lamps.
const reeds = [
  [.34,83.19,1.49], [1.04,83.16,1.71], [1.61,83.71,1.43],
  [2.19,83.84,1.23], [3.36,84.49,1.18], [4.61,86.04,1.21],
  [.33,86.53,1.07],[1.07,86.76,1.35],[1.29,87.37,1.22],[1.18,87.94,.99],
  [1.25,89.46,.98],[1.16,90.12,.85],[1.81,91.37,.71],
  [16.87,87.64,1.2],[16.29,88.02,1.01],[17.81,84.91,.86],
  [19.61,78.96,.84],[20.28,79.55,.99],[20.28,80.44,.86],
  [25.45,81.67,1.14],[25.67,82.33,.92],[26.54,86.83,.91],
]

function leaves(b,ground,rand){
  for (const [x,z,h] of reeds) {
    const y=ground(x,z)
    const shades=['#4f632d','#788338','#465933','#354b1f','#738746','#5e7037']
    for (let i=0;i<38;i++) {
      const a=2.4*i+x, dx=Math.sin(a), dz=Math.cos(a)
      const spread=.12+.51*rand(), height=h*(1.1-.64*spread)*(.74+.39*rand())
      const point=(radius,rise,w)=>[x+radius*dx+dz*w,y+rise,z+radius*dz-dx*w]
      const radius=spread*.41, w=.018+.028*rand(), shade=shades[i%6]
      const left=point(spread*.64,height*.67,-w*.68)
      const right=point(spread*.64,height*.67,w*.68)
      b.quad(point(radius,-.11,-w),point(radius,-.11,w),right,left,shade,.66)
      b.quad(left,right,point(spread,height,.003),point(spread,height,-.003),shade,.86)
    }
  }
}

export function shoreRocks(b, ring, ground, level, basking) {
  let seed = 10025
  const rand = () => (seed = (seed*16807)%2147483647)/2147483647
  const colors=['#8b877b','#b4ad9b','#807f7a','#978e84','#aca399','#b6b3a6','#615e55']
  const rocks=colors.map((_,j)=>granite(j,1)), pebble=granite(2,0)
  const rim=shore(ring)
  const course=edging(b,rim,level,ground)
  b.fine(()=>leaves(b,ground,rand))
  for (let i=0; i<rim.length; i+=1+Math.floor(rand()*2)) {
    const [x,z]=rim[i]
    const channel=x<4.21 || x>12.65&&x<18.5
    const path=x>21 && x<27.5 && (z<78 || z>81.5)
    if (course[i].gap || pondDeck(x,z,.82)!=null || x<-.22 ||
        basking.some(([u,v])=>Math.hypot(u-x,v-z)<.64)) continue
    const r=channel ? .16+.17*rand():path ? .115+.146*rand():.16+.54*rand()**2
    const h = r*(.33+.22*rand())
    const a=course[i], c=course[(i+1)%course.length]
    const [u,y,v] = pointOnTop(a,c,.32,channel ? .79 : .36)
    const kind=Math.floor(rand()*colors.length)
    if (rand()<(path ? .37:.75)) {
      b.shape(rocks[kind],u,y-.026,v,r,h,r*.91,colors[kind],rand()*6)
    }
    b.fine(()=>{
      const count=rand()<.51 ? 1 : 3
      for (let j=0;j<count;j++) {
        const [x,y,z]=pointOnTop(a,c,.06+rand()*.88,.19+rand()*.63)
        const w=.064+rand()*.112
        b.shape(pebble,x,y,z,w,w*.59,w*.78,colors[j],rand()*6)
      }
    })
  }
  for(const [x,z] of basking)
    b.shape(rocks[2],x,level(x)+.002,z,.51,.267,.41,'#69635b')
}
