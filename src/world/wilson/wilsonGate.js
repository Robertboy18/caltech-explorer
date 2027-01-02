import { hedge } from '../grounds/walkDetails'

// Wilson at the two ends of the historic gallery. Center lines follow
// Kerckhoff and path 83. Fit the caps, wall and landings to LA-B23.
// The three openings and red steps are visible at bfudwF9ideA 1:18–1:20.
// Arch spacing and step widths are estimates.
const gateX=-218.3, gateRadius=1.66, spring=2.75
const north=75.32, south=107.73
const galleryX=-216.12, pitch=4.72, bay=113.16
export const muddDoor=bay+pitch
const wallX=gateX+2.28, center=91.1
const bollards=[-2.1,-.7,.7,2.1]
const walls=[[north+2.9,center-3.46],[south-2.9,center+3.46]]
const plaster='#f2e3ca', cap='#fff2da', iron='#473931', brick='#924938'
const sides=[-1,1]
const deck=.97, galleryDeck=.99

export function domeTop(x,z) {
  const d=(x*x+z*z)/(2.58*2.58)
  return Math.max(5.56,5.17+2.4*Math.sqrt(Math.max(0,1-d)))
}

export function westGateRoof(o,x,z) {
  return o.base+(x>gateX+2.91?4.54:domeTop(x-gateX,z-north))
}

export function wilsonContact(x,z,height,pad,bottom,top) {
  if (x< -222.2 || x> -212 || z<71.2 || z>128) return
  const wall=wilsonWallHeight(x,z,pad)
  if (wall!==undefined && height<wall) return bottom===undefined?wall:bottom-height+wall
  const u=Math.abs(x-gateX)
  const axis=z<center?north:south, v=Math.abs(z-axis)
  // At an opening the ray may touch the arch above the eye, even
  // when the point at its lower end is completely clear.
  if(Math.max(u,v)<2.9+pad) {
    const y=axis===north?1.04:deck
    const low=bottom===undefined?height:bottom-y
    const high=top===undefined?height:top-y
    const roof=domeTop(Math.max(0,u-pad),Math.max(0,v-pad))
    if(low<roof &&
      (high>=4.69 || (Math.max(u,v)>gateRadius-pad &&
       (Math.min(u,v)+pad)**2+Math.max(0,high-spring)**2>=gateRadius**2)))return y+roof
  }
  if (Math.abs(x-galleryX)<.38+pad && z>110.63-pad && z<126.94+pad) {
    const y=top===undefined?height:top-galleryDeck
    if ((bottom===undefined?height:bottom-galleryDeck)<4.66) {
      const n=Math.max(0,Math.min(2,Math.round((z-bay)/pitch)))
      if ((Math.abs(z-bay-pitch*n)+pad)**2+Math.max(0,y-2.44)**2>=1.49**2)return galleryDeck+4.66
    }
  }
}

// Height above ground of the court wall, post or bollard within pad of a
// point, or undefined where there is none. The tallest one wins.
export function wilsonWallHeight(x,z,pad) {
  const u=Math.abs(x-wallX)
  if (u>=.55+pad) return
  if (walls.some(([,post])=>Math.abs(z-post)<.55+pad)) return 1.86
  if (u<.24+pad && walls.some(([end,post])=>z>Math.min(end,post)-pad && z<Math.max(end,post)+pad)) return 1.35
  if (u<.068+pad && bollards.some(k=>Math.abs(z-center-k)<.068+pad)) return .87
}

export function wilsonGateBarrier(x,z,height,pad,bottom,top) {
  return wilsonContact(x,z,height,pad,bottom,top)!==undefined
}

export function courtWall(b,ground){
  for (const k of bollards) {
    const z=center+k,y=ground(wallX,z)
    b.cyl(wallX,y+.41,z,.065,.87,iron)
    b.cyl(wallX,y+.78,z,.068,.09,'#ffe0a4')
  }
  for (const [end,post] of walls) {
    const y=ground(wallX,post),length=Math.abs(post-end),z=(end+post)/2
    b.box(wallX,y+.78,post,1,2,1,plaster)
    b.box(wallX,y+1.81,post,1.1,.1,1.1,'#87796a')
    b.box(wallX-.52,y+1.24,post,.06,.26,.62,'#624a38')
    b.box(wallX,y+.5,z,.39,1.59,length,plaster)
    b.box(wallX,y+1.34,z,.48,.09,length,'#a89985')
    const side=Math.sign(end-post)
    hedge(b,ground,wallX+.56,post+side,0,side*(length-1),.98)
    hedge(b,ground,wallX-.85,post+side*.47,0,side*(length-1.26),1.23)
  }
}

// Three red steps set *inside* each arch. Continue the same surface under
// the crossing so there is no drop at the edge of the top tread.
function approach(b,x,z,y,dx,dz,outer,inner,width,rise,handrails,count=3){
  const w=Math.abs(dx),d=Math.abs(dz),run=(outer-inner)/count
  for(let j=0;j<count;j++){
    const offset=outer-(j+.5)*run
    b.tread(x+dx*offset,y-.32-(count-1-j)*rise,z+dz*offset,
      w*run+d*width,.64,d*run+w*width,brick)
  }
  if (!handrails) return
  for(const sign of sides){
    const off=sign*(width/2-.077),a=x+dz*off,c=z-dx*off
    const yaw=Math.atan2(-dz,dx)
    const tilt=-Math.atan(rise/run),span=(outer-inner)*.89
    for(const t of [.19,.81]){
      const offset=inner+(outer-inner)*t
      b.box(a+dx*offset,y+.794-count*rise*t,c+dz*offset,.058,.058,.19,iron,yaw)
    }
    const mid=(outer+inner)/2
    b.box(a+dx*mid,y+.826-count*rise/2,c+dz*mid,span/Math.cos(tilt),.052,.052,iron,yaw,tilt)
    b.steps.solids.box(a+dx*mid,c+dz*mid,span,.076,yaw,y+.67-count*rise,y+.87)
  }
}

function gate(b,arch,y,z){
  const x=gateX
  b.tread(x,y-.325,z,3.32,.65,3.32,brick)
  b.steps.flight(x-2.92,z,1,0,5.84,3.32,false,{pave:false})
  b.steps.flight(x,z-2.92,0,1,5.84,3.32,false,{pave:false})
  for(const s of sides) {
    approach(b,x,z,y,s,0,2.92,1.66,3.32,s<0?(z===south?.153:.126):z===south?.137:.06,s<0)
    approach(b,x,z,y,0,s,2.92,1.66,3.32,z===south?.155:.088,true)
    for(const t of sides){
      const a=x+s*2.28,c=z+t*2.28
      b.box(a,y+2.02,c,1.24,5.4,1.24,plaster)
      b.box(a,y+spring-.071,c,1.334,.142,1.334,cap)
      b.steps.solids.wall(a,c,1.24,1.24,0,y-.68,y+4.72)
    }
    arch(b,(u,v,d)=>[x+u,y+v,z+s*(2.9+d)],0,spring,gateRadius,y+4.73,1.24,false)
    arch(b,(u,v,d)=>[x+s*(2.9+d),y+v,z+u],0,spring,gateRadius,y+4.73,1.24,false)
    // Stepped shoulders. Keep the curve of the green cap visible from the street.
    for(const [w,h,t] of [[5.81,4.98,.51],[4.77,5.32,.17],[3.79,5.48,.15]]) {
      b.box(x+s*2.695,y+h,z,.432,t,w,plaster)
      b.box(x,y+h,z+s*2.695,w-.023,t,.423,plaster)
    }
  }
  b.box(x,y+4.89,z,5.73,.38,5.73,plaster)
  b.steps.solids.wall(x,z,5.8,5.8,0,y+4.69,y+5.24)
  b.box(-213.77,y+4.33,z,3.3,.42,5,plaster)
  b.steps.solids.wall(-213.77,z,3.3,5,0,y+4.12,y+4.54)
  b.cyl(x,y+5.112,z,2.65,.136,cap)
  const point=(i,j,offset=0)=>{
    const phi=i*Math.PI/36,theta=j*Math.PI/24,r=(2.58+offset)*Math.cos(phi)
    return [x+r*Math.cos(theta),y+5.17+(2.4+offset)*Math.sin(phi),z+r*Math.sin(theta)]
  }
  const tiles=['#52998e','#70b0a2','#7fb4a3','#74a99f','#67a89b']
  for(let i=0;i<18;i++)for(let j=0;j<48;j++){
    b.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),tiles[(i*17+j*3+i*j)%tiles.length])
  }
}

export function wilsonPavilions(b,arch,kerckhoffBase) {
  if (kerckhoffBase!==undefined) return gate(b,arch,kerckhoffBase,north)
  gate(b,arch,deck,south)
  gallery(b,arch)
}

function gallery(b,arch) {
  const x=galleryX,y=galleryDeck,a=110.63,d=126.94
  const back=-212.65,front=x+.57,mid=(a+d)/2
  b.tread((front+back)/2,y-.33,mid,back-front,.66,d-a,brick)
  b.box((x-.38+back)/2,y+4.37,mid,back-x+.38,.56,d-a,plaster)
  b.steps.solids.wall((x-.38+back)/2,mid,back-x+.38,d-a,0,y+4.09,y+4.65)
  const r=1.49
  function pier(t,end){
    const v=(t+end)/2
    b.box(x,y+1.75,v,.76,4.86,end-t,plaster)
    b.steps.solids.wall(x,v,.76,end-t,0,y-.68,y+4.16)
    if(t>a){
      b.box(x-.445,y+2.52,v,.18,.62,.24,iron)
      for(const s of sides)b.box(x-.532,y+2.52+s*.133,v,.07,.218,.207,'#f6ebcd')
    }
  }
  for (let j=0;j<3;j++){
    const z=bay+j*pitch
    pier(j===0?a:z-pitch+r,z-r)
    arch(b,(u,v,w)=>[x-.38-w,v,z+u],0,y+2.44,r,y+4.11,.76,false)
    approach(b,front,z,y,-1,0,1.19,0,r*2,.15,j===1)
    b.steps.flight(front-1.19,z,1,0,1.19,r*2,false,{pave:false})
  }
  pier(bay+2*pitch+r,d)
  // Returns at the open ends and at the passage to the main walk.
  for(const s of sides){
    approach(b,-214.1,s<0?a:d,y,0,s,1.05,0,2.9,s<0?.11:.175,false,s<0?3:4)
  }
  approach(b,back,112.49,y,1,0,.76,0,2.5,.115,false)
}
