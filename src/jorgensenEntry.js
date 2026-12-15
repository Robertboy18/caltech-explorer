// The mapped spur fixes the stair axis. Estimate one storey below the walk.
const top = -.32, rise = .18, run = .32, count = 18
const bottom = top - count * rise, toe = 150 - count * run
const walls = [[145.6,-37.2,8.8,.2],[141.2,-40.8,.2,7.2],
  [142.72,-44.4,3.04,.2],[144.24,-42.95,.2,2.9],[147.12,-41.5,5.76,.2]]
const sides = [149.94,152.14]

export function labGrade(x,z,h) {
  if (x<141.2 || x>150 || z< -44.4 || z> -37.2 || (x>toe && z< -41.5)) return h
  return Math.max(bottom,top+(x-150)*rise/run)
}

export function labBarrier(x,z,pad) {
  if(x<140 || x>153 || z< -76 || z> -36) return false
  return (z>=-74.29-pad && z<=-41.5+pad && sides.some(u=>Math.abs(x-u)<.12+pad)) ||
    walls.some(([u,v,w,d])=>Math.abs(x-u)<w/2+pad && Math.abs(z-v)<d/2+pad)
}

export function labEntry(b,ground) {
  const white='#f4f2eb', steel='#393d40', stone='#d6cbbb'
  for(let i=0;i<count;i++){
    const x=150-(i+.5)*run, y=top-i*rise
    b.tread(x,y-.12,-39.35,run+.002,.24,4.2,stone)
    b.box(x+.14,y+.003,-39.35,.035,.01,4.1,'#91867a')
  }
  b.tread(142.72,bottom-.095,-40.8,3.04,.22,7.2,stone)
  for (const [x,z,w,d] of walls){
    b.box(x,top-1.43,z,w,3.95,d,white)
    b.box(x,top+.55,z,w+.04,.08,d+.04,stone)
    b.box(x,top+1,z,w,.06,d,steel)
    const n=Math.ceil(Math.max(w,d)/1.5)
    for(let i=0;i<=n;i++) b.cyl(x+(w>d?w*(i/n-.5):0),top+.77,z+(d>w?d*(i/n-.5):0),.03,.46,steel)
  }
  b.box(142.72,bottom+1.35,-44.2,2.6,2.7,.18,steel)
  for(const s of [-1,1]){
    b.box(142.72+s*.6,bottom+1.3,-44.08,1.14,2.48,.08,'#44616a')
    b.box(142.72+s*.13,bottom+1.15,-44,.05,.54,.08,'#d3b586')
    b.box(147.12,top-.64,-39.35+s*1.93,Math.hypot(count*run,count*rise),.07,.07,steel,0,Math.atan2(rise,run))
  }
  // Match the changing grade up to the north face of the lab.
  for(const x of sides){
    const d=(74.29-41.5)/33
    for(let i=0;i<33;i++){
      const z=-41.5-(i+.5)*d, a=ground(x,z-d/2), c=ground(x,z+d/2)
      const pitch=Math.atan2(a-c,d), length=Math.hypot(d,a-c)
      b.box(x,(a+c)/2+.39,z,.22,1.06,length+.01,white,0,0,pitch)
      b.box(x,(a+c)/2+.94,z,.27,.07,length+.01,'#fffef7',0,0,pitch)
    }
  }
}
