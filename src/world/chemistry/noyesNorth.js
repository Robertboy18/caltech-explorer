// Keep the tall west stair tower. The lower laboratory and entrance canopy
// heights are estimated from the doors in the service-drive views. The tall
// deck, rims and crown follow the survey levels in noyesLevels.js.
import { hedge } from '../grounds/walkDetails'
import {
  west, east, lowLevel as height, canopyHeight, columns, posts, archSpring, flare, flareTop,
} from './noyesLevels'
export { canopyHeight }
const stone='#efece2', metal='#342d2a', pane='#333842'
// The glazed slots and wall courses keep their heights under the raised deck.
export const openingHead=11.55
export function noyesRoof(p){
  return [...p.slice(0,11),[west,p[10][1]],...p.slice(36)]
}
export function aboveNoyesWing(o,x,z,y){
  return x>(z<o.p[10][1]?west:o.p[10][0]) && z< -77.35 && y>o.base+height+.15
}
export function canopyBarrier(x,z,h,pad){
  if(!canopyHeight(x,z,pad))return false
  if(h>=4 && h<4.95)return true
  if(h>=4.5)return false
  return (Math.abs(z+112.47)<.16+pad && columns.some(a=>Math.abs(x-a)<.16+pad)) ||
    posts.some(([a,c])=>Math.abs(x-a)<.19+pad && Math.abs(z-c)<.19+pad)
}

function approach(b,x,z,w,run,n,foot,top,ramp=false){
  const color='#c9c3b7',rise=top-foot
  for(let j=1;j<=n;j++){
    const h=rise*j/n
    b.tread(x,foot+h/2-.16,z-run*(j-.5)/n,w,h+.32,run/n,color)
  }
  for(const dx of (ramp?[-.77,.77]:[-3.25,-1.08,1.08,3.25])){
    for(let j=0;j<=4;j++)
      b.box(x+dx,foot+.44+rise*j/4,z-run*j/4,.043,.98,.043,metal)
    b.box(x+dx,foot+.92+rise/2,z-run/2,.05,.05,Math.hypot(run,rise),metal,0,0,Math.atan(rise/run))
  }
  if(ramp)b.steps.flight(x,z,0,-1,run,w,true)
  else for(const d of [-2.17,2.17])b.steps.flight(x+d,z,0,-1,run,2.3,true)
}

function pavilion(b,base,h,ground){
  // Close the step in the upper roof along the original arched hall.
  const mid=base+(height+h)/2
  b.box(west-.07,mid,-98.655,.14,h-height,18.63,'#ceba94')
  b.box(-138.685,mid,-89.4,1.37,h-height,.12,stone)
  b.box((west+east)/2,base+height-.22,-95.3,east-west,.44,35.9,stone)
  b.box(-138.685,base+height-.22,-83.345,1.37,.44,11.99,stone)
  for(const [x,z] of posts)b.box(x,base+2.16,z,.38,4.16,.38,stone)
  for(let j=0;j<=5;j++){
    const z=-77.55-j*2.42
    b.box(-121.68,base+4.1,z,6.78,.25,.22,stone)
    if(j<5)for(const x of [-124,-121.68,-119.36])
      b.box(x,base+4.15,z-1.21,1.19,.14,1.2,'#fff6da')
  }
  for(const x of [-123,-120.36])b.box(x,base+4.11,-83.54,.26,.27,12.22,stone)
  const top=base+.32
  approach(b,-121.68,-75,6.72,3.4,6,ground(-121.68,-75),top)
  b.tread(-121.68,top-.4,-84.06,6.73,.8,11.32,'#c9c3b7')
  approach(b,-114.68,-78,1.67,10.5,48,ground(-114.68,-78),top,true)
  b.tread(-115.1,top-.4,-91.8,2.5,.8,6.6,'#c9c3b7')
  for(let j=0;j<13;j++){
    const z=-78.5-j*2.51
    b.box(-115.15,base+4.11,z,2.3,.26,.18,stone)
    b.box(-114.88,base+4.15,z-1.24,.91,.14,1.12,'#fff6da')
  }
  hedge(b,ground,-130,-77.3,4,0,.9)
  hedge(b,ground,-117.53,-77.3,1.7,0,.82)
  hedge(b,ground,-113.1,-104,0,14,.85)
}

// The white wall leans out over the east court in a scallop above each arch.
export function crownHoods(b,len,w,radius,base,pos){
  const lip=flare.lip-base, top=flare.top-base, face=.45, white='#eeeae2'
  const rise=du=>archSpring+Math.sqrt(Math.max(0,radius*radius-du*du))
  // Depth of the lip from the wall, which is slightly skew to the grid.
  const reach=u=>flare.east-pos(u,0,0)[0]
  // Each niche is hollowed back from the pier faces over its window.
  const hollow=du=>face-.4*Math.sqrt(Math.max(0,1-(du/radius)**2))
  const point=(u,from,t,back=face)=>
    pos(u,from+(lip-from)*Math.sin(t),back+(reach(u)-back)*(1-Math.cos(t)))
  const steps=6, angle=n=>n*Math.PI/2/steps
  for(let j=0;j<13;j++){
    const c=w*(j+.5)
    const across=[c-w/2,...Array.from({length:17},(_,k)=>c-radius*Math.cos(k*Math.PI/16)),c+w/2]
    for(let k=1;k<across.length;k++){
      const u=across[k-1], U=across[k], v=rise(u-c), V=rise(U-c)
      const s=hollow(u-c), S=hollow(U-c)
      // Reveal of the arched head, from the glass into its niche.
      if(v>archSpring || V>archSpring)
        b.quad(pos(u,v,.03),pos(U,V,.03),pos(U,V,S),pos(u,v,s),white,.86)
      for(let n=0;n<steps;n++)
        b.quad(point(u,v,angle(n),s),point(U,V,angle(n),S),point(U,V,angle(n+1),S),
          point(u,v,angle(n+1),s),white,.9)
    }
  }
  // Close the south end, then the north, each facing away from the crown.
  for(const [u,south] of [[0,true],[13*w,false]]){
    const run=reach(u), back=flareTop(pos(u,0,0)[0])-base
    const cover=s=>back+(top-back)*s/run
    // The scallop at the pier, as depth from the wall and height above base.
    const arc=Array.from({length:steps+1},(_,n)=>
      [face+(run-face)*(1-Math.cos(angle(n))), archSpring+(lip-archSpring)*Math.sin(angle(n))])
    // Strips from the scallop up to the sloping top cannot fold over it.
    const strips=[
      [[0,archSpring],[face,archSpring],[face,cover(face)],[0,back]],
      ...arc.slice(1).map((p,n)=>[arc[n],p,[p[0],cover(p[0])],[arc[n][0],cover(arc[n][0])]]),
    ]
    for(const strip of strips){
      const corners=strip.map(([s,v])=>pos(u,v,s))
      b.quad(...(south?corners:corners.reverse()),white,.85)
    }
  }
}

export function noyesNorth(b,o,i,len,plane,box,pos,ground){
  const {base,h}=o
  if(i>=10&&i<=27){
    plane(0,-4,len,height+3.6,0,'#392d28')
    const m=len/2
    if(i===20||i===25||i===16){
      plane(0,.24,len,3.97,.025,'#243139')
      for(let j=0;j<=6;j++)box(j*len/6,2.25,.09,4,.08,.13,metal)
      box(m,2.86,len,.19,.09,.16,metal)
      if(i!==16){
        for(const d of [-1,1]){
          box(m+d*.12,1.5,.046,.57,.21,.1,'#d1c6ac')
          box(m+d*2.16,2.13,.33,4.21,.18,.36,stone)
        }
        box(m,.59,2.15,.44,.07,.1,'#603c2b')
      }
    }else{
      plane(0,-1,len,3.91,.025,'#ceba94')
      for(let u=.06;u<len;u+=.13)plane(u,-1,.024,3.91,.04,'#968365')
      for(let u=.18;u<len;u+=4.6)box(u,3.56,.29,1.3,.06,.17,stone)
    }
    if(i!==27)return true
    pavilion(b,base,h,ground)
    const mid=(west+east)/2,width=east-west
    b.box(mid,base+height-.025,-113.23,width+.12,.12,.2,'#fffcf4')
    for(const x of columns)b.box(x,base+1.94,-112.47,.32,4.58,.32,stone)
    for(let j=1;j<columns.length;j++){
      const x=columns[j]-1.515
      b.box(x,base+4.18,-111.44,.91,.08,.71,'#89867a')
      b.box(x,base+4.12,-111.44,.75,.06,.58,'#fff3cf')
    }
    return true
  }
  if(i>=28 && i<=34){
    plane(0,-4,len,height+3.6,0,'#453731')
    if(i===30||i===34){
      const count=i===34?3:2
      for(let j=0;j<count;j++){
        const w=len/count,u=w*(j+.5)
        box(u,2,w-.14,4,.04,.1,'#415c6b')
        box(u,2.78,w,.21,.14,.17,metal)
        box(u-w/2,2,.14,4.4,.11,.2,metal)
        if(i===34&&j===1){
          for(const side of [-1,1])box(u+side*1.09,1.31,.09,2.69,.15,.15,metal)
          box(u,1.31,.078,2.69,.15,.15,metal)
          for(const s of [-1,1])box(u+s*.13,1.15,.05,.55,.24,.09,'#dacda8')
        }
      }
    }
    return true
  }
  if(i===38){
    plane(0,-4,len,openingHead+4,0,'#1e2428')
    plane(0,openingHead,len,h-openingHead,0,stone)
    for(let k=1;k<9;k++)box(len/2,openingHead*k/9,len,.055,.055,.11,metal)
    box(len/2,openingHead/2,.064,openingHead,.06,.12,metal)
    return true
  }
  if(i===42||i===44){
    const [x,y,z]=pos(1,0,.4),floor=ground(x,z)-y-.04
    if(i===44){
      box(1.25,floor+1.15,1.22,2.3,.09,.19,stone)
      box(1.7,floor+1,.09,.11,.22,.12,metal)
      return false
    }
    plane(0,-4,len,h+4,0,stone)
    box(len/2,3.05,len,.027,.04,.06,'#beb6a5')
    for(const u of [1.23,4.14,7.05]){
      for(const v of [1.96,6.07]){
        if(u===1.23&&v<3)continue
        box(u,v,1,1.47,.05,.12,metal)
        plane(u-.43,v-.65,.86,1.3,.12,pane)
        box(u,v-.29,.93,.052,.15,.07,metal)
      }
    }
    box(1.23,floor+1.48,2.22,2.96,.06,.14,metal)
    for(const s of [-1,1]){
      plane(1.23+s*.49-.45,floor+.18,.9,2.52,.14,pane)
      box(1.23+s*.49,floor+1.44,.041,2.54,.16,.06,metal)
      box(1.23+s*.11,floor+1.19,.045,.54,.23,.07,'#bfaa78')
    }
    box(1.23,floor+2.29,2,.065,.16,.08,metal)
    for(const u of [.17,2.29])box(u,floor+1.49,.17,3,.31,.65,stone)
    box(1.23,floor+2.91,2.29,.19,.34,.68,stone)
    return true
  }
  return false
}
