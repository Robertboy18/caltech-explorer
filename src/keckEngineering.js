import { hedge, lamp } from './walkDetails'

// Photo estimates in metres. Use the same clipped corners for feet and wheels.
export const terraceTrees = [[65.7,-117.3,4,14],[64.6,-115.9,4,12]]
const tiers = Array.from({length:4},(_,i)=>({
  a:4.7-.58*i,d:4.4-.5*i,k:1.55-.17*i,y:.76+.155*i
}))
export function terraceHeight(x,z){
  const X=Math.abs(x-65.85), Z=Math.abs(z+116.6)
  if(X>4.7||Z>4.4)return
  for(let i=tiers.length-1;i>=0;i--){
    const {a,d,k,y}=tiers[i]
    if(X<=a&&Z<=d&&X+Z<=a+d-k)return y
  }
}

export function engineeringBarrier(x,z,height,pad){
  if(z < -123 || z > -64 || x < 31 || x > 73)return false
  if(z < -110)return height<4 && terraceTrees.some(([u,v])=>Math.hypot(x-u,z-v)<.4+pad)
  return (height<1.55 && Math.abs(x-33.43)<.78+pad && Math.abs(z+68.5)<1.4+pad) ||
    (height<1.25 && Math.abs(x-37.5)<.5+pad && Math.abs(z+71.7)<1.22+pad)
}

export function engineeringCourt(b,g){
  for(const {a,d,k,y} of tiers){
    const ring=[[a,-d+k],[a,d-k],[a-k,d],[-a+k,d],[-a,d-k],[-a,-d+k],[-a+k,-d],[a-k,-d]]
      .map(([x,z])=>[65.85+x,y,z-116.6])
    for(let j=1;j<=5;j+=2)b.quad(ring[0],ring[j+2],ring[j+1],ring[j],'#555453')
    for(const [i,p] of ring.entries()){
      const q=ring[(i+1)%8]
      b.quad(p,q,[q[0],y-.23,q[2]],[p[0],y-.23,p[2]],'#302f30')
    }
  }
  for(const [x,z] of terraceTrees)b.cyl(x,1.225,z,.55,.035,'#2d2927')
  for(const s of [-1,1]){
    hedge(b,g,70.55,-116.6+s*1.92,0,s*2.4,.79)
    hedge(b,g,70.55,-116.6+s*4.32,-6.9,0,.73)
  }
  lamp(b,g,71.3,-121.4)
  hedge(b,g,41.9,-109.23,7.4,0,.74)
  hedge(b,g,53,-109.23,4,0,.74)
  hedge(b,g,40.05,-107,0,7.4,.85)
  hedge(b,g,40.05,-96.6,0,14,.85)

  // Loading platform on the west wall, with stairs at the south end.
  const top=.62, stone='#d3c7b5'
  b.tread(36.6,top-.64,-71.7,3.4,1.28,10.1,stone)
  b.box(34.86,top-.17,-71.7,.16,.25,10.1,'#292827')
  for(let i=0;i<4;i++){
    const z=-66.46+i*.38
    b.tread(36.6,top-.69-i*.09,z,1.9,1.02-i*.18,.38,stone)
  }
  for(const x of [35.68,37.52]){
    for(const [z,y] of [[-68,.62],[-66.65,.62],[-65.13,-.1]])b.box(x,y+.42,z,.055,.91,.055,stone)
    b.box(x,1.46,-67.325,.06,.06,1.4,stone)
    b.box(x,1.1,-65.89,.06,.06,1.71,stone,0,0,.442)
  }
  b.box(37.5,1.2,-71.7,.92,1.16,2.37,'#b98250')
  for(const h of [.73,1.68])b.box(37,h,-71.7,.1,.18,2.43,'#865432')
  const y=g(33.43,-68.5)
  b.box(33.43,y+.71,-68.5,1.48,1.44,2.72,'#363d40')
  b.box(33.43,y+1.45,-68.5,1.56,.1,2.8,'#222629')
  for(let i=-4;i<=4;i++)b.box(32.67,y+.71,-68.5+i*.29,.078,1.38,.07,'#242a2e')
}

export function engineeringEnd(b,o,i){
  const ivory='#eee9df', trim='#373944', panel='#d9cfc0'
  // Both short ends have a recessed doorway in the imported footprint.
  if(i===21||i===3){
    const dir=i===21?-1:1, face=i===21?-108.49:-34.11, x=i===21?51.195:51.285
    const part=(u,v,w,h,s,d,c)=>b.box(x-u*dir,o.base+v,face+s*dir,w,h,d,c)
    part(-1.8,7.72,5.92,9.55,-.59,1.23,panel)
    for(const u of [-3.28,-1.8,-.32])part(u,7.72,.135,9.5,.07,.13,trim)
    for(const v of [5.33,7.72,10.11])part(-1.8,v,5.92,.019,.034,.02,'#a99e8e')
    part(-1.8,2.97,6.07,.17,-.35,1.67,ivory)
    part(-2.96,1.4,3.61,3.04,.045,.14,'#593b31')
    part(0,1.37,2.3,3.14,-1.1,.22,'#52392f')
    for(const s of [-1,1]){
      part(s*.49,1.21,.98,2.46,-.93,.14,ivory)
      part(s*.49,1.28,.79,2.09,-.84,.055,'#273233')
      part(s*.49,1.13,.84,.055,-.79,.055,ivory)
      part(s*.13,1.13,.065,.35,-.74,.09,'#bb9763')
    }
  }
  if(i===24||i===0){
    const z=i===24?-93:-59
    b.box(40.94,o.base+6,z,1.12,14.2,2.76,ivory)
    for(let j=0;j<5;j++)b.box(40.35,o.base+1.5+j*.08,z,.07,.04,.53,trim)
    if(i===24)b.box(41.2,o.base+1.07,-98.12,.16,2.34,1.25,'#d5c9b7')
  }
  if(i!==28)return
  const z=-71.7
  b.box(38.15,o.base+7.7,z,.24,9.36,10.14,panel)
  for(let j=-2.5;j<=2.5;j++)b.box(37.98,o.base+7.7,z+j*1.44,.13,9.36,.093,trim)
  for(let j=1;j<=3;j++)b.box(38.01,o.base+3+j*2.34,z,.06,.022,10.14,'#b4a999')
  b.box(36.55,3.67,z,3.55,.19,10.4,ivory)
  for(const side of [-1,1])for(const s of [-1,1]){
    const u=z+side*3.71+s*.48
    b.box(38.1,1.87,u,.31,2.51,.94,'#baa687')
    b.box(37.91,2.45,u,.08,.59,.63,'#343537')
    b.box(37.85,1.74,u-s*.34,.08,.29,.045,trim)
  }
}
