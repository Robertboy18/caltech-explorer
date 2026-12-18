import { jets } from './flow'
import { arch } from './labCourt'
import * as T from 'three'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'

// Caltech Magazine's Fountain of Knowledge identifies a granite snub cube.
// Coordinates are the 24 rotations of one vertex, scaled to the photo.
export function snubCube() {
  const t = 1.839286755214161,
    vertices = []
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      for (const c of [-1, 1]) {
        const v = a * b * c > 0 ? [a, b / t, c * t] : [a / t, b, c * t]
        for (let i = 0; i < 3; i++) {
          vertices.push(new T.Vector3(...v).normalize())
          v.push(v.shift())
        }
      }
  return new ConvexGeometry(vertices)
}

export function courtFountain(scene, b, ground) {
  const x = -130.65,
    z = -166.4,
    y = ground(x, z)
  const water=jets(scene,x,y,z)
  const stone = snubCube()
  stone.rotateZ(0.26)
  const colors = []
  for (let i = 0; i < stone.attributes.normal.count; i++) {
    const v = stone.attributes.normal.getY(i)
    colors.push(
      ...new T.Color('#394a4f')
        .lerp(new T.Color('#23c7dc'), Math.max(0, v))
        .toArray(),
    )
  }
  stone.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const cube = new T.Mesh(
    stone,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.19,
      metalness: 0.1,
    }),
  )
  cube.position.set(x, y + 1.68, z)
  cube.castShadow = cube.receiveShadow = true
  scene.add(cube)
  b.cyl(x, y + 0.49, z, 0.36, 1.02, '#19363c')
  // Four lobes, turquoise tile courses, pale coping and a recessed pool.
  const radius = a => 2.38 + 0.23 * Math.cos(4 * a)
  const point = (a, h, inset = 0) => {
    const r = radius(a) - inset
    return [x + r * Math.cos(a), y + h, z + r * Math.sin(a)]
  }
  const tiles = ['#197b88', '#53bcc1', '#358c94', '#439aa3', '#357282']
  for (let i = 0; i < 96; i++) {
    const a = (i * Math.PI) / 48,
      d = ((i + 1) * Math.PI) / 48
    function strip(h, H, r, R, color) {
      b.quad(
        point(a, h, r),
        point(a, H, R),
        point(d, H, R),
        point(d, h, r),
        color,
      )
    }
    strip(-0.55, 0.27, 0.04, 0.04, tiles[(i * 7) % 5])
    strip(0.27, 0.34, -0.025, -0.025, '#c4b69f')
    strip(0.34, 0.34, -0.025, 0.28, '#e1d6be')
    strip(0.34, 0.22, 0.28, 0.28, '#4e7373')
    if (i % 8 === 0) {
      const u=Math.cos(a), v=Math.sin(a)
      water.stream(.55*u,.96,.55*v,.57*u,-.73,.57*v,.16,38)
    }
  }
  water.build(2)
  return { x, y: y + .23, z, radius: a => radius(a) - .28, segments: 96 }
}

const plaster='#eee8db', stone='#d6cbbb', iron='#353434'

// Estimated from the courtyard photos. The first run meets a common
// landing, then two narrower runs climb along the wall to the doors.
export function courtSteps(b,base,ground,x,z,dir){
  const landing=z-dir*1.25, foot=landing-dir*5.35
  const start=ground(x,foot), end=base+5.53, half=(start+end)/2
  function block(X,Z,w,d,top){
    const h=top-start+.45
    b.tread(X,top-h/2,Z,w,h,d,plaster)
    b.box(X,top-.045,Z,w+.016,.092,d+.016,'#a7634c')
  }
  function run(X,Z,dx,dz,width,low,high){
    const length=4.25, n=Math.ceil((high-low)/.17)
    const angle=Math.atan2(-dz,dx)
    b.steps.flight(X,Z,dx,dz,length,width,true)
    for(let k=1;k<=n;k++){
      const t=(k-.5)*length/n
      block(X+dx*t,Z+dz*t,dx?length/n:width,dz?length/n:width,low+(high-low)*k/n)
    }
    for(const s of [-1,1]){
      const u=X+dz*s*(width/2-.065), v=Z-dx*s*(width/2-.065)
      // A rail sits on a solid flight. From below, its supporting wall
      // extends down to the courtyard, not just one metre below the rail.
      b.steps.solids?.box(u+dx*length/2,v+dz*length/2,length,.13,angle,start-.45,high+.02)
      for(let k=0;k<=4;k++)
        b.box(u+dx*k*length/4,low+.51+(high-low)*k/4,v+dz*k*length/4,.045,1.03,.045,iron)
      b.box(u+dx*length/2,(low+high)/2+1,v+dz*length/2,
        Math.hypot(length,high-low),.055,.055,iron,angle,Math.atan2(high-low,length))
    }
  }
  run(x,foot,0,dir,3.4,start,half)
  block(x,landing,3.4,2.2,half)
  for(const s of [-1,1]){
    run(x+s*1.7,landing,s,0,2.2,half,end)
    block(x+s*6.95,landing,2,2.5,end)
    b.steps.solids?.box(x+s*6.95,landing-dir*1.21,2,.23,0,start-.45,end+1.01)
    b.steps.solids?.box(x+s*7.87,landing+dir*.05,.23,2.32,0,start-.45,end+1.01)
    b.box(x+s*6.95,end+.46,landing-dir*1.21,2,.92,.16,plaster)
    b.box(x+s*6.95,end+.96,landing-dir*1.21,2,.1,.23,stone)
    b.box(x+s*7.87,end+.46,landing+dir*.05,.16,.92,2.32,plaster)
    b.box(x+s*7.87,end+.96,landing+dir*.05,.23,.1,2.32,stone)
  }
}

export function courtFace(b,o,i,len,plane,box,pos,ground){
  const mid=len/2
  const pane=(u,v,w,h,cols=2,d=0)=>{
    box(mid+u,v,w,h,d+.05,.1,iron)
    box(mid+u,v,w-.14,h-.14,d+.115,.04,'#527483')
    for(let k=1;k<cols;k++)box(mid+u-w/2+k*w/cols,v,.06,h,d+.15,.05,iron)
    for(const s of [-1,1])box(mid+u,v+h*s/6,w,.06,d+.15,.05,iron)
  }
  for(const v of [14.84,15.22])box(mid,v,len+.1,.18,.13,.48,stone)
  if(i===0 || i===4){
    plane(0,-4,len,o.h+4,0,plaster)
    const [x,,z]=pos(mid,0,0)
    courtSteps(b,o.base,ground,x,z,i===0?-1:1)
    for(const u of [-6.95,-3.6,0,3.6,6.95]){
      if(Math.abs(u)>6){
        const center=mid+u
        box(center,7.03,1.68,3,.07,.14,iron)
        box(center,8.17,1.51,.54,.15,.04,'#527483')
        for(const side of [-1,1]){
          const leaf=center+side*.39
          box(leaf,6.73,.755,2.27,.16,.07,'#453831')
          box(leaf,6.91,.61,1.69,.21,.04,'#415c6b')
          box(leaf,5.8,.61,.27,.21,.04,'#77553d')
          box(center+side*.105,6.59,.044,.48,.29,.1,'#d2aa66')
        }
      }else pane(u,8.76,1.65,3.35,3)
      pane(u,14.27,.55,.74)
    }
    return
  }
  // Continue the gallery soffit into the four angled corners.
  if(i%2){
    plane(0,11.52,len,o.h-11.52,0,plaster)
    plane(0,5.53,len,5.99,-.49,plaster)
    box(mid,5.99,len,.92,-.19,.6,plaster)
    box(mid,6.49,len,.1,-.19,.69,stone)
    pane(0,8.28,2.05,2.98,3,-.49)
    const a=pos(0,5.53,0), c=pos(len,5.53,0)
    const corner=Math.abs(a[0]+131)>8.2?[a[0],a[1],c[2]]:[c[0],a[1],a[2]]
    b.quad(a,c,corner,corner,'#d7bc97')
    for(const u of [-2.3,0,2.3])pane(u,13.28,1.12,1.98)
    arch(b,pos,mid,7.35,mid-.21,o.base+11.52,.48)
    for(const u of [.11,len-.11])box(u,6.45,.22,1.84,-.24,.48,plaster)
    return
  }
  plane(0,5.53,len,o.h-5.53,0,plaster)
  // Three openings line up with the outer arcade. The central window
  // group repeats the radiating shell on the lawn facade.
  function pier(u, width) {
    const [x,,z]=pos(u,0,-.36)
    b.steps.solids?.box(x,z,.72,width,0,o.base-1.14,o.base+5.54)
    box(u,2.2,width,6.68,-.36,.72,plaster)
  }
  const start=b.count
  for(const u of [-5.4,0,5.4])arch(b,pos,mid+u,3.04,2.25,o.base+5.54,.72)
  for(const u of [-8.1,-2.7,2.7,8.1]){
    pier(mid+u,.9)
    box(mid+u,3,1.04,.15,-.36,.86,stone)
  }
  // Fixtures on the rear piers are visible all the way across the
  // Gene Pool. Keep their bowls and light on the gallery side.
  for (const k of [-1.5,-.5,.5,1.5]) {
    const u=mid+k*5.4
    for(let j=0;j<4;j++)
      box(u,2.608+j*.064,.251+j*.078,.069,-.764-j*.023,.135+j*.065,'#9e7549')
    box(u,2.875,.531,.082,-.817,.349,'#ffedc3')
  }
  const [,floor,center]=pos(mid,0,0)
  b.uplight?.(start, (x,y,z)=>{
    const h=y-floor-2.893
    const u=Math.abs(z-center)
    const r=Math.abs(u-5.4*(Math.floor(u/5.4)+.5))
    const beam=Math.max(0,1-r/(.71+Math.max(0,h)*.83))
    return .213+beam*(h>0?1.044:.56)*Math.exp(-.565*Math.abs(h))
  })
  for(const v of [5.82,12.95,13.22])box(mid,v,len,.17,.18,.58,stone)
  for(const u of [-6,-3.8,-1.47,0,1.47,3.8,6]){
    for(const v of [7.36,11.33])pane(u,v,1.23,2.39)
    if(Math.abs(u)>2)box(mid+u-Math.sign(u)*1.1,9.36,.51,6.85,.16,.36,plaster)
  }
  for(let k=-3;k<=3;k++)box(mid+2.17*k,13.98,1.74,1.12,.015,.05,'#695e51')
  const point=(a,r,d)=>pos(mid+r*Math.cos(a),12.37+r*Math.sin(a),d)
  for(let k=0;k<14;k++){
    const a=k*Math.PI/14,c=(k+1)*Math.PI/14
    for(const [r,R,d,color] of [[.55,2.09,.52,'#a08b74'],[.55,.7,.59,plaster],[2,2.16,.59,plaster]])
      b.quad(point(a,r,d),point(a,R,d),point(c,R,d),point(c,r,d),color)
    b.quad(point(a,.65,.6),point(a,2,.6),point(a+.052,2,.6),point(a+.052,.65,.6),plaster)
  }
}
