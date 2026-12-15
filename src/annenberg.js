// Surveyed ends of the two facades. Flight lengths, landings and projections
// are estimated from the side and landing photographs.
const wall = 156.53, east = 160.04, divider = (wall + east) / 2
const nose = -241.43
const sides = [
  { face:wall, start:nose, dir:1, width:2.5, end:-216.85 },
  { face:108.7, start:-219.57, dir:-1, width:2.24, end:-244.74 },
]
const run=9.25, landing=2, pitch=run+landing, steps=25
const steel='#283237', beam='#596165', wood='#a06c44'
const center = s => s.face + s.dir*s.width/2

export function stairBay(x,z) {
  return sides.some(s => Math.abs(x-center(s))<=s.width/2 &&
    (z-s.start)*s.dir>=0 && (z-s.start)*s.dir<=2*pitch)
}

export function stairBarrier(x,z) {
  if(x<105 || x>161 || z< -246 || z> -216) return false
  return sides.some(s=>{
    const along=(z-s.start)*s.dir, across=Math.abs(x-center(s))
    return along>=-.1 && along<=2*pitch+.3 && across<s.width/2+.25 &&
      (across>s.width/2-.29 || along>2*pitch-.25)
  })
}

function flights(s,ground) {
  const x=center(s), base=ground(133,-217)
  return [0,1].map(i=>{
    const z=s.start+s.dir*i*pitch
    return {x,z,y:i ? base+3.85 : ground(x,z), Y:base+(i+1)*3.85,
      mid:z+s.dir*run/2, door:z+s.dir*(run+landing/2)}
  })
}

export function stairTreads(b,ground) {
  for(const s of sides) for(const {x,z,y,Y,door} of flights(s,ground)){
    for(let i=0;i<steps;i++)
      b.tread(x,y+(Y-y)*(i+1)/steps-.055,z+s.dir*run*(i+.5)/steps,
        s.width,.11,run/steps+.002,'#b5a797')
    b.tread(x,Y-.1,door,s.width,.2,landing+.002,'#c3b6a5')
  }
}

// Each elevation uses the same tinted glass, steel grid and louver panels.
// Coordinates are local to the facade, with positive depth facing outdoors.
function curtain(b,glass,base,x,z,dx,dz,levels=3,open=false,doors=[]) {
  const length=Math.hypot(dx,dz), n=Math.round(length/1.29), w=length/n
  const angle=Math.atan2(-dz,dx), bottom=base+(3-levels)*3.85
  function panel(batch,u,v,s,width,height,depth,color){
    batch.box(x+(dx*u-dz*s)/length,v,z+(dz*u+dx*s)/length,width,height,depth,color,angle)
  }
  if(!open) panel(b,length/2,bottom+levels*1.925-.65,-.15,length,levels*3.85+1.3,.16,'#344d60')
  for(let i=0;i<=n;i++){
    panel(b,i*w,bottom+levels*1.925,0,.064,levels*3.85,.12,steel)
    if(i===n) break
    const u=(i+.5)*w
    panel(glass,u,bottom+levels*1.925,0,w-.05,levels*3.85,.027,'#658ca5')
    for(let j=0;j<levels;j++){
      const y=bottom+(j+1)*3.85
      if((i+j*3)%8===3) panel(b,u,y-1.92,.02,w-.07,3.78,.04,'#829f95')
      if((i+2*j)%4===0)
        for(let k=0;k<7;k++) panel(b,u,y-.18-k*.13,.046,w-.08,.055,.06,beam)
    }
  }
  for(let j=0;j<=levels;j++){
    const y=bottom+j*3.85
    panel(b,length/2,y,0,length,.075,.13,steel)
    if(j) panel(b,length/2,y-1.1,0,length,.054,.09,steel)
  }
  for(const u of doors){
    panel(b,u,base+1.4,.11,2.6,2.8,.14,steel)
    for(const s of [-1,1]){
      panel(b,u+s*.62,base+1.35,.21,1.15,2.57,.07,'#527483')
      panel(b,u+s*.14,base+1.15,.29,.05,.62,.08,'#cbc5ba')
    }
    panel(b,u,base+2.98,.78,3.4,.16,1.68,beam)
  }
}

function stairSide(b,glass,s,ground) {
  const base=ground(133,-217), roof=base+11.55
  const {face,start,dir,width,end}=s
  const box=(u,v,z,w,h,d,c,a=0)=>b.box(face+dir*u,v,z,w,h,d,c,0,0,a)
  // Recess the curtain wall behind the open stairs.
  const span=Math.abs(end-start)
  curtain(b,glass,base,face,end,0,start-end)
  const outer=dir>0?3.51:2.82
  const tail=start+dir*2*pitch
  // The continuous roof polygon covers both stair ends. Recess the solid
  // infill and soffits below it so their top faces never share its depth.
  box(outer/2,base+4.75,(tail+end)/2,outer,13.4,span-2*pitch,steel)
  curtain(b,glass,base,face+dir*outer,end,0,tail-end)
  curtain(b,glass,base,face+dir*outer,tail,-dir*outer,0)
  for(const {z,y,Y,mid,door} of flights(s,ground)){
    const angle=-dir*Math.atan2(Y-y,run), length=Math.hypot(run,Y-y)
    for(const u of [.09,width-.09]){
      box(u,(y+Y)/2-.16,mid,.14,.28,length,steel,angle)
      box(u,(y+Y)/2+1.12,mid,.08,.07,length,steel,angle)
      if(u>1){
        box(u,(y+Y)/2+.43,mid,.09,1.21,length,beam,angle)
        box(u,Y+.39,door,.12,1.35,landing,beam)
        box(u,Y+1.1,door,.08,.07,landing,steel)
      }
      for(let i=0;i<=steps;i++)
        box(u,y+(Y-y)*i/steps+.52,z+dir*i*run/steps,.04,1.19,.04,steel)
    }
    box(width/2,Y-.27,door,width,.24,landing,steel)
    box(.07,Y+1.29,door,.09,2.58,1.32,steel)
    box(.13,Y+1.3,door,.04,2.4,1.15,'#648695')
    box(.18,Y+1.08,door+.43,.06,.68,.045,'#d1bf92')
    box(width/2,Y+2.89,door,width,.2,landing,beam)
    box(width/2,Y+2.77,door,.45,.035,.84,'#ffebc0')
    for(const dz of [-.94,.94])
      box(width-.08,Y/2+base/2,door+dz,.15,Y-base+.55,.15,steel)
  }
  // Cantilever above the foot of each run, shallower on the west.
  const depth=dir>0?4.4:2.3
  box(outer/2,base+3.72,start+dir*depth/2,outer,.26,depth,beam)
  box(outer/2,roof-.15,start+dir*depth/2,outer,.1,depth,steel)
  for(const dz of [0,depth])
    box(outer-.08,base+5.52,start+dir*dz,.16,11.86,.16,steel)
  if(dir<0){
    curtain(b,glass,base,face-outer,start,outer,0,2,true)
    curtain(b,glass,base,face-outer,start-depth,0,depth,2,true)
  }
}

export function stairTower(b,glass,ground) {
  const middle=ground(133,-217)+3.85, top=middle+3.85, roof=top+3.85
  const box=(...args)=>b.box(...args)
  for(const s of sides) stairSide(b,glass,s,ground)
  box(divider,roof-.15,-242.24,3.51,.1,1.62,steel)
  box(158.29,middle-.19,-242.24,3.55,.22,1.68,beam)
  for(let i=0;i<18;i++) box(156.65+i*.19,middle-.33,-242.24,.13,.08,1.68,wood)
  const base=middle-3.85
  curtain(b,glass,base,152.73,-243.05,-15.52,0,3,false,[9.4])
  curtain(b,glass,base,137.21,-243.05,0,-1.69)
  curtain(b,glass,base,137.21,-244.74,-31.35,0,3,false,[20.6])
  // The upper storeys span the southwest porch. Enter on its north wall.
  curtain(b,glass,base,113.9,-216.82,46.17,0,3,false,[20.4])
  curtain(b,glass,base,108.7,-216.82,5.2,0,2)
  curtain(b,glass,base,108.7,-219.57,0,2.75,2)
  box(111.3,middle-.12,-218.2,5.2,.24,2.78,beam)
  for(let i=0;i<25;i++) box(108.8+i*.208,middle-.27,-218.2,.16,.08,2.74,wood)
  box(113.94,base+1.7,-218.2,.16,4,2.8,steel)
  box(111.3,base+1.7,-219.65,5.2,4,.16,steel)
  for(const s of [-1,1]){
    box(111.3+s*.68,base+1.37,-219.5,1.28,2.72,.08,'#527483')
    box(111.3+s*.14,base+1.17,-219.42,.05,.64,.08,'#cbc5ba')
    box(111.3+s*1.98,base+1.36,-219.5,1.08,2.72,.08,'#415c6b')
    box(111.3+s*2.46,base+1.72,-216.95,.14,3.68,.14,steel)
  }
  box(111.3,base+3.14,-219.5,4.96,.66,.08,'#648695')
  curtain(b,glass,base,east,-243.05,152.73-east,0,2,true)
  curtain(b,glass,base,east,nose+4.4,0,-243.05-nose-4.4,2,true)
  // Glazed bays over the ground-floor double doors.
  box(154.63,middle-2.15,-242.95,3.8,4.3,.15,steel)
  box(154.63,(middle+roof)/2,-242.68,3.8,roof-middle,.12,'#415c6b')
  box(154.63,roof-.14,-242.24,3.8,.08,1.62,steel)
  box(154.63,middle-.15,-242.95,3.8,.3,1.12,beam)
  box(156.46,middle-2.14,-243.04,.18,4.1,.18,'#c1bdb0')
  box(154.53,middle-2.04,-243.08,3.53,3.78,.18,steel)
  for(const s of [-1,1]){
    box(154.53+s*.71,middle-2.48,-243.19,1.31,2.61,.07,'#527483')
    box(154.53+s*.12,middle-2.66,-243.26,.05,.65,.06,'#cbc5ba')
    box(154.53+s*.83,middle-.74,-243.19,1.58,.72,.07,'#ab936a')
  }
}
