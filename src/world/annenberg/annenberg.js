import { grasses } from '../grounds/commons'
// Surveyed ends of the two facades. Flight lengths, landings and projections
// are estimated from the side and landing photographs.
const wall = 156.53, east = 160.04, divider = (wall + east) / 2
const nose = -241.43
const sides = [
  { face:wall, start:nose, dir:1, width:2.5, end:-216.85 },
  { face:108.7, start:-219.57, dir:-1, width:2.24, end:-244.74 },
]
const run=9.25, landing=2, pitch=run+landing, steps=25
const steel='#283237', beam='#596165', wood='#a06c44', cheek='#34363b'
const center = s => s.face + s.dir*s.width/2

// The north fascia's lettering, with y above ground(133,-217). The sign helper
// adds .081 m, which leaves the wordmark 3 cm in front of the fascia.
export const northSign={x:146.9,y:3.85,z:-243.97,width:18.6,height:.5}
// Estimated bays, on the curtain mullions and clear of both double doors.
const northBays=[138.5,141.09,146.26,148.85,151.44], postLine=-243.85

export function stairBay(x,z) {
  return sides.some(s => Math.abs(x-center(s))<=s.width/2 &&
    (z-s.start)*s.dir>=0 && (z-s.start)*s.dir<=2*pitch)
}

export function stairBarrier(x,z) {
  if (Math.abs(x-135.46)<.32 && Math.abs(z+217)<.32) return true
  if (Math.abs(x-108.86)<.32 && Math.abs(z+217)<.32) return true
  if (Math.abs(z-postLine)<.32 && northBays.some(u=>Math.abs(x-u)<.32)) return true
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
// A clear curtain keeps its ground floor free of the wide opaque panels.
function curtain(b,glass,base,x,z,dx,dz,levels=3,open=false,doors=[],clear=false) {
  const length=Math.hypot(dx,dz), n=Math.round(length/1.29), w=length/n
  const angle=Math.atan2(-dz,dx), bottom=base+(3-levels)*3.85
  function panel(batch,u,v,s,width,height,depth,color){
    batch.box(x+(dx*u-dz*s)/length,v,z+(dz*u+dx*s)/length,width,height,depth,color,angle)
  }
  // Only ground-floor panels need a skirt below the surveyed grade.
  const skirt = levels === 3 ? 1.3 : 0
  if(!open) panel(b,length/2,bottom+levels*1.925-skirt/2,-.15,length,levels*3.85+skirt,.16,'#344d60')
  for(let i=0;i<=n;i++){
    panel(b,i*w,bottom+levels*1.925,0,.064,levels*3.85,.12,steel)
    if(i===n) break
    const u=(i+.5)*w
    for(let j=0;j<levels;j++){
      const y=bottom+(j+1)*3.85
      if((i+j*3)%8===3 && (j || !clear)) panel(b,u,y-1.92,.02,w-.07,3.78,.04,'#829f95')
      else panel(glass,u,y-1.925,0,w-.05,3.85,.027,'#68899c')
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
        // The west stair has a dark outer cheek, 35 mm clear of the treads
        // and below the grasp rail. The lighter beam still faces the steps.
        if(dir<0){
          const X=face-width-.035, head=z-run, far=head-landing
          b.quad([X,y+1.065,z],[X,Y+1.065,head],[X,Y-.52,head],[X,y-.52,z],cheek)
          b.quad([X,Y+1.065,head],[X,Y+1.065,far],[X,Y-.52,far],[X,Y-.52,head],cheek)
        }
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
  // Only the east stair has a projecting bay above its first treads.
  if (dir < 0) return
  const depth=4.4
  box(outer/2,base+3.72,start+depth/2,outer,.26,depth,beam)
  box(outer/2,roof-.15,start+depth/2,outer,.1,depth,steel)
  for(const dz of [0,depth])
    box(outer-.08,base+5.52,start+dz,.16,11.86,.16,steel)
}

export function stairTower(b,glass,ground) {
  const middle=ground(133,-217)+3.85, top=middle+3.85, roof=top+3.85
  const box=(...args)=>b.box(...args)
  for(const s of sides) stairSide(b,glass,s,ground)
  box(divider,roof-.15,-242.24,3.51,.1,1.62,steel)
  box(158.29,middle-.19,-242.24,3.55,.22,1.68,beam)
  for(let i=0;i<18;i++) box(156.65+i*.19,middle-.33,-242.24,.13,.08,1.68,wood)
  const base=middle-3.85
  curtain(b,glass,base,152.73,-243.05,-15.52,0,3,false,[],true)
  northFront(b,glass,base,ground)
  curtain(b,glass,base,137.21,-243.05,0,-1.69)
  curtain(b,glass,base,137.21,-244.74,-31.35,0,3,false,[20.6])
  // The upper storeys span the southwest porch. Enter on its north wall.
  curtain(b,glass,base,113.9,-216.82,18.6,0)
  curtain(b,glass,base,132.5,-216.82,3.6,0,2)
  curtain(b,glass,base,136.1,-216.82,23.97,0)
  southEntry(b,glass,base,ground)
  curtain(b,glass,base,108.7,-216.82,5.2,0,2)
  curtain(b,glass,base,108.7,-219.57,0,2.75,2)
  southwestPorch(b,glass,base,ground)
  curtain(b,glass,base,east,-243.05,152.73-east,0,2,true)
  curtain(b,glass,base,east,nose+4.4,0,-243.05-nose-4.4,2,true)
  // Glazed bays over the ground-floor double doors.
  box(154.63,middle-2.15,-242.95,3.8,4.3,.15,steel)
  box(154.63,(middle+roof)/2,-242.68,3.8,roof-middle,.12,'#415c6b')
  box(154.63,roof-.14,-242.24,3.8,.08,1.62,steel)
  box(154.63,middle-.15,-242.95,3.8,.3,1.12,beam)
  box(156.46,middle-2.14,-243.04,.18,4.1,.18,'#c1bdb0')
}

// One fascia joins the two north entrances, as in the walkthrough videos.
// Its depth, height and the column and panel sizes are estimated.
// Heights run from low to high, and s is the distance outside the glass.
function northFront(b,glass,base,ground) {
  const wallZ=-243.05, soffit=base+3.47, top=base+4.23
  const box=(x,low,high,s,w,d,color,batch=b)=>
    batch.box(x,(low+high)/2,wallZ-s,w,high-low,d,color)
  box(northSign.x,soffit,top,.5,19.2,.94,'#b1aea1')
  b.contacts?.box(northSign.x,wallZ-.5,19.24,.96,0,soffit,top+.025)
  box(northSign.x,top-.025,top+.025,.51,19.24,.96,beam)
  for(const x of northBays){
    box(x,ground(x,wallZ-.2)-.2,soffit+.05,.11,.5,.05,'#526f56')
    const bottom=ground(x,postLine)-.1
    box(x,bottom,soffit+.05,wallZ-postLine,.13,.13,'#d9d6cb')
    b.contacts?.box(x,postLine,.13,.13,0,bottom,soffit+.05)
  }
  for (const [x,z] of [[139.91,-254.22],[147.66,-254.91],[151.17,-247.72]])
    grasses(b,ground,x,z,1.39,1.06,6)
  for(const [x,width,leaf] of [[143.33,2.6,1.15],[154.53,3.53,1.31]]){
    const foot=ground(x,wallZ-.5)
    box(x,foot-.3,soffit+.05,.11,width,.14,steel)
    b.contacts?.box(x,wallZ-.128,width,.256,0,foot-.3,soffit)
    for(const side of [-1,1]){
      const u=x+side*(leaf/2+.05)
      box(u,foot+.04,foot+2.59,.21,leaf,.07,'#1c272c')
      const pane=(side,h)=>[u+side*(leaf/2-.072),foot+h,wallZ-.254]
      b.quad(pane(1,.24),pane(-1,.24),pane(-1,2.51),pane(1,2.51),'#415c6b',1,.14)
      box(x+side*.12,foot+.84,foot+1.46,.275,.035,.07,'#cfd3d2')
      box(u,foot+2.68,soffit-.06,.215,leaf,.027,'#68899c',glass)
    }
  }
}

// Estimate the exposed steel sections from the southwest stair photograph.
// One H column carries the two perimeter beams at the open corner.
function southwestPorch(b,glass,base,ground) {
  const bronze='#382f2d'
  const box=(x,h,z,...args)=>b.box(x,base+h,z,...args)
  box(111.3,3.78,-218.2,5.2,.14,2.75,bronze)
  steelFrame(box,108.86,ground(108.86,-217)-base-.1,111.3,5.2)
  for(const h of [3.32,3.69]) box(108.86,h,-218.37,.32,.035,2.43,enamel)
  box(108.86,3.505,-218.37,.045,.34,2.43,web)
  // Dark panel return and full-height glazing with a transom over the doors.
  box(113.93,1.65,-218.2,.16,4.1,2.8,bronze)
  box(111.3,1.65,-219.67,5.2,4.1,.16,bronze)
  for(const h of [.93,1.89,2.85]) {
    box(113.84,h,-218.2,.025,.025,2.74,frame)
    box(113.08,h,-219.58,1.56,.025,.025,frame)
  }
  glazedDoors(b,glass,base,110.51,-219.46)
}

const enamel='#e0e0d6', web='#bcbeb7', frame='#212427'
function steelFrame(box,x,foot,mid,width) {
  const height=3.29-foot
  box(x,foot+height/2,-217,.036,height,.29,web)
  for(const z of [-217.15,-216.85])
    box(x,foot+height/2,z,.30,height,.035,enamel)
  box(x,3.29,-217,.36,.04,.36,enamel)
  for(const h of [3.32,3.69]) box(mid,h,-217,width,.035,.32,enamel)
  box(mid,3.505,-217,width,.34,.045,web)
}

function glazedDoors(b,glass,base,center,z) {
  const box=(x,h,d,...args)=>b.box(x,base+h,z+d,...args)
  box(center,1.78,-.1,3.62,3.85,.09,frame)
  for(const side of [-1,1]){
    for(const [offset,width] of [[.49,.92],[1.37,.74]]){
      const x=center+side*offset
      for(const [h,H] of [[1.19,2.31],[3.03,1.24]]){
        box(x,h,-.04,width,H,.04,'#294246')
        glass.box(x,base+h,z,width,H,.025,'#315565')
      }
    }
    const x=center+side*.13
    box(x,1.13,.12,.033,.56,.04,'#98998e')
    for(const h of [.86,1.4]) box(x,h,.07,.033,.032,.12,steel)
  }
  box(center-.54,1.56,.035,.18,.23,.01,'#e4e3dd')
}

// South entrance facing the service court. The door is inset behind the
// steel header, with the column offset to the right of the approach.
function southEntry(b,glass,base,ground) {
  const box=(x,h,z,...args)=>b.box(x,base+h,z,...args)
  steelFrame(box,135.46,ground(135.46,-217)-base-.1,134.3,3.6)
  glazedDoors(b,glass,base,134.3,-217.96)
  box(134.3,3.78,-217.42,3.6,.14,1.2,frame)
  for(const side of [-1,1]){
    box(134.3+side*1.8,1.63,-217.42,.09,4.14,1.2,frame)
    const x=134.3+side*3.68
    box(134.3+side*2.09,1.88,-216.74,.54,3.78,.08,'#526f56')
    for(let i=0;i<14;i++)
      box(x,2.02+i*.128,-216.72,2.54,.032,.074,'#83948c')
    grasses(b,ground,x,-215.86,3.6,1.26,58)
  }
}
