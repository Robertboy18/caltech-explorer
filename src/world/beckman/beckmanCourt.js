import { coveredPatios, guard } from './coveredPatios'
import { arch } from '../other/labCourt'
export { snubCube, courtFountain } from './glanville'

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
      guard(b,u,v,dx,dz,length,low,high,{ bottom: start-.45, cap: '#984b39' })
      // The painted handrail sits above a low plaster edge on each side.
      b.box(u+dx*length/2,(low+high)/2+.071,v+dz*length/2,
        Math.hypot(length,high-low),.269,.132,plaster,angle,Math.atan2(high-low,length))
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
    const dir=i===0?-1:1
    courtSteps(b,o.base,ground,x,z,dir)
    coveredPatios(b,o.base,ground,dir)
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
