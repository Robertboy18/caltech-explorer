import { engrave } from '../broad/broadLettering'
import { gardenTile } from '../grounds/planting'

// Coordinates on the diagonal backstop. Positive v faces the gym.
// B23 low returns put wood at about .44 m and upright foliage near
// u=1.8 and 8.1. Spacings and colours fit the September 2024 walk.
const yaw=-Math.atan2(7.16,7.14)
const c=Math.cos(yaw), s=Math.sin(yaw)
const site=(u,v)=>[-202.26+u*c+v*s,379.22-u*s+v*c]

export function plantDiamond(trees,shade) {
  for (const [u,v,h] of [[1.81,.9,3.67],[8.12,.79,3.91]]) {
    const [x,z]=site(u,v)
    trees.push([x,z,3,h,0,0,'cypress',1.03])
    shade(x,z,.93,'#28211998','#241b1900')
  }
}

// Facilities beds 707 and 708. The outer corner has a low edging
// with dry planting, a few larger blades and bunched purple flowers.
const corner=[[-203.56,382.45],[-203.52,387.56],[-198.25,387.59]]

function edging(b,ground){
  for(let i=1;i<corner.length;i++){
    const [x,z]=corner[i-1], [X,Z]=corner[i]
    const a=ground(x,z), f=ground(X,Z), w=Math.hypot(X-x,Z-z)
    b.box((x+X)/2,(a+f)/2-.028,(z+Z)/2,w,.188,.132,'#b4a697',
      Math.atan2(z-Z,X-x),Math.atan2(f-a,w))
  }
}

// Append to the existing herb tile with a fixed turn and colour so
// subsequent sites use exactly the rotations they had before.
export function diamondHerbs(tiles,ground){
  for(let i=0;i<4;i++) for(let j=0;j<=i;j++){
    const u=5.04+.422*(2*j-i), v=6.14-.46*i
    const [x,z]=site(u,v)
    const tile=tiles[gardenTile(x,z)]
    const violet=(j+2*i)%3===1
    tile?.push([x,ground(x,z),z,.38+.054*Math.sin(8*j+3*i),{
      turn:2.4*i+5.36*j, rise:1.34, tint:violet?[1.26,.76,2.6]:[1.24,1,.91],
    }])
  }
}

export function diamondAgaves(ground){
  return [[.25,.74],[1.11,.71],[8.94,.56],[4.1,4.03],[5.96,4.06]].map(([u,v])=>{
    const [x,z]=site(u,v)
    return [x,ground(x,z),z,.87,.92]
  })
}

// Keep the low beds on the ends and outer corner. Use the same
// footprint for the close ground texture and the distant atlas.
export function diamondWalk(ctx,atlas) {
  ctx.fillStyle=atlas?'#fff9e9':'#e1d1bb'
  ctx.beginPath()
  ctx.moveTo(...site(2.38,.72))
  for(const p of [[7.44,.72],[7.44,3.7],[2.38,3.7]]) ctx.lineTo(...site(...p))
  ctx.fill()
}

export function diamondSprig(x,z,h) {
  if (x<-206 || x>-194 || z<378 || z>391) return h
  const u=(x+202.26)*c-(z-379.22)*s, v=(x+202.26)*s+(z-379.22)*c
  if (v<.16 || v>4.17 || u<1.12 || u>8.67) return h
  return u>2.04 && u<7.78 ? 0 : Math.min(h,.32)
}

const iron='#434242', seat='#bcaa8d', back='#cdbfa6'
function slatted(b,ground,u,dir){
  const v=2.19-dir*.97, [x,z]=site(u,v)
  const top=ground(x,z)+.45, wide=1.66
  const angle=dir===1?yaw:yaw+Math.PI
  const place=(p,y,q,w,h,d,t,lean=0,stay=false)=>{
    const [X,Z]=site(u+p,v+dir*q)
    if(stay) b.beam(X,top+y,Z,w,h,d,t,angle,0,lean)
    else b.box(X,top+y,Z,w,h,d,t,angle,0,lean)
  }
  for (const p of [-.77,.77]){
    const [a,r]=site(u+p,v)
    const h=top-ground(a,r)
    place(p,-h/2,0,.053,h+.05,.145,iron,0,true)
    place(p,-h+.018,0,.092,.044,.47,iron)
    place(p,.176,-.251,.053,.557,.074,iron,-.17,true)
    place(p,.1,.171,.043,.27,.04,iron)
    place(p,.228,-.03,.065,.046,.482,iron)
  }
  place(0,-.068,0,wide,.066,.376,iron)
  place(0,.061,-.233,wide,.085,.038,iron,-.17)
  place(0,.438,-.3,wide,.078,.046,back,-.17,true)
  // The two outer slats have exposed edges. The middle three sit
  // directly on the black pan and need only upward facing surfaces.
  for(const edge of [-1,1]) place(0,-.018,.182*edge,wide,.036,.084,seat)
  b.fine(()=>{
    const plank=(p,q)=>{
      const [a,r]=site(u+p,v+q)
      return [a,top,r]
    }
    for(const q of [-.091,0,.091]) b.quad(
      plank(-.83,q+.042),plank(.83,q+.042),
      plank(.83,q-.042),plank(-.83,q-.042),seat)
  })
  for(let i=-6;i<=6;i++) place(.121*i,.246,-.27,.1,.34,.045,back,-.17,Math.abs(i)===6)
  b.bench(x,z,top,wide,.49,angle)
  b.contacts.box(...site(u,v-dir*.296),wide,.114,angle,top,top+.48)
}

function welcome(b,ground) {
  const base=ground(...site(5.05,0))
  const panel=(u,v,y,w,h,d,t)=>{
    const [x,z]=site(u,v)
    b.box(x,base+y,z,w,h,d,t,yaw)
  }
  panel(5.05,-.041,1.094,10.06,1.84,.028,'#25312f')
  panel(5.05,.097,2.754,6.46,1.314,.065,'#c65b3c')
  panel(5.05,.099,3.421,6.51,.038,.08,'#626564')
  panel(5.05,.099,2.085,6.51,.038,.08,'#626564')
  b.fine(()=>{
    for(const [words,span,y,h,t] of [
      ['WELCOME TO',2.56,3.012,.225,'#fff5df'],
      ['CALTECH ATHLETICS',4.6,2.617,.274,'#fff5df'],
      ['HOME OF THE BEAVERS',4.04,2.288,.187,'#261f20'],
    ]) {
      engrave(path=>b.quad(...path.map(([p,q])=>{
        const [x,z]=site(p,.151)
        return [x,base+q,z]
      }),t), words,5.05-span/2,span,y,h)
    }
  })
}

export function diamondGarden(b,ground) {
  edging(b,ground)
  welcome(b,ground)
  for(const u of [3.55,6.25]) for(const dir of [1,-1]) slatted(b,ground,u,dir)
}
