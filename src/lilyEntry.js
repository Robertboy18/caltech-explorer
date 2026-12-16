// The south face of BBB is at z=-35.99. Stair width, rise and landing
// are estimated within the space between the facade and the pond walk.
const top = 1.12, rise = .18, run = .32, count = 18
const bottom = top - count * rise

export function entryGrade(x,z,h) {
  // Join the pond walk to the head of the basement flight on a level apron.
  const mix = Math.min(1,(x+52)/4,(-33-x)/3,(z+39)/4,(-30-z)/2)
  if (mix > 0) h += mix * (top - h)
  if (x < -58 || x > -48 || z < -35.75 || z > -32.6) return h
  return Math.max(bottom, top + (x+48)*rise/run)
}

export function entryBarrier(x,z,pad) {
  if (x < -59 || x > -47 || z < -37 || z > -31) return false
  return x >= -58-pad && x <= -48+pad && z <= -32.5+pad &&
    (x < -57.85+pad || z > -32.72-pad || (z < -35.6+pad && x > -53.4-pad))
}

export function lilyEntry(b) {
  const stone='#cdbca5', metal='#393d3b'
  for(let i=0;i<count;i++){
    const x=-48-(i+.5)*run, y=top-i*rise
    b.tread(x,y-.12,-34.3,run+.002,.24,3.0,stone)
    b.box(x+.14,y+.003,-34.3,.035,.01,3.23,'#897863')
  }
  b.tread(-55.88,bottom-.11,-34.3,4.24,.22,3.4,stone)
  b.box(-55.88,bottom+1.4,-35.68,3.05,2.86,.16,metal)
  for(const s of [-1,1]){
    b.box(-55.88+s*.7,bottom+1.36,-35.57,1.31,2.62,.08,'#415c6b')
    b.box(-55.88+s*.16,bottom+1.1,-35.48,.05,.51,.07,'#ceac68')
  }
  b.box(-55.88,bottom+2.91,-35.37,3.48,.14,.81,stone)
  for(const [x,z,w,d] of [[-53,-32.6,10,.2],[-58,-34.3,.2,3.6],[-50.7,-35.8,5.4,.22]]){
    b.box(x,top-1.58,z,w,3.82,d,stone)
    b.box(x,top+.36,z,w+.06,.1,d+.06,'#eee4d0')
    b.box(x,top+1,z,w,.065,d,metal)
    const n=Math.ceil(Math.max(w,d)/1.6)
    for(let i=0;i<=n;i++) b.cyl(x+(w>d?w*(i/n-.5):0),top+.69,z+(d>w?d*(i/n-.5):0),.035,.65,metal)
  }
  b.box(-50.88,top-.6,-32.85,Math.hypot(5.76,3.24),.07,.07,metal,0,Math.atan2(3.24,5.76))
}
