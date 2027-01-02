import { officeDoor, officeSteps } from '../shops/shopDoors'
import { hedge, rack, lamp } from '../grounds/walkDetails'

// Facilities footprint edges, with heights, room spacing and setbacks
// estimated from the October 2026 San Pasqual and Holliston panoramas.
const white='#f7f5ef', metal='#cccac0', dark='#353738', sand='#ddc5a4'
const glass='#344454'

// Local coordinates run along the wall and out toward the street.
export function approach(b,g,x,z,east,width,count){
  if(east)return officeSteps(b,x,z,true)
  const run=count*.38, depth=2.1
  const y=g(x,z+depth+run), top=y+.16*count
  function slab(d,D,h){
    b.tread(x,h-.59,z+d,width,1.18,D,'#cfc7b9')
  }
  slab(depth/2,depth,top)
  for(let k=0;k<count;k++)slab(depth+.38*(k+.5),.381,top-.16*k)
  b.steps.flight(x,z+depth+run,0,-1,run,width,true)
  for(const s of [-1,1]){
    const X=x+s*(width-.13)*.5
    for(const d of [depth,depth+run])
      b.box(X,(d===depth?top:y)+.47,z+d,.045,.94,.045,dark)
    b.box(X,(top+y)/2+.94,z+depth+run/2,Math.hypot(run,top-y),.05,.05,dark,
      -Math.PI/2,-Math.atan2(top-y,run))
  }
  return top
}

function entry(box,u,v,w,trim){
  box(u,v+1.25,w,2.5,.06,.12,trim)
  for(const s of [-1,1]){
    box(u+s*w/4,v+1.24,w/2-.1,2.28,.14,.055,'#233139')
    box(u+s*w/4,v+1.03,w/2,.055,.19,.05,trim)
    box(u+s*.11,v+1.08,.036,.4,.23,.06,metal)
  }
}

function residence(b,o,i,len,plane,box,pos,g){
  const braun=o.code==='088', h=o.h
  plane(0,-4,len,h+4,0,white)
  box(len/2,h-.09,len+.04,.18,.08,.27,white)
  // Blank end wall by the elevated walk, and narrow stairwell glazing.
  if(braun && (i===1||i===3))return
  if(braun && i===7){
    plane(1.2,0,1.15,h-.2,.035,glass)
    for(let j=1;j<6;j++)box(1.77,j*h/6,1.2,.05,.06,.06,metal)
    return
  }
  if(len<5)return
  const entrance=braun && i===6?268:!braun && i===2?298.8:null
  const start=pos(0,0,0)[0]
  if(entrance){
    const u=entrance-start, [x,,z]=pos(u,0,0)
    const v=(braun?approach(b,g,x,z,false,3.55,4):g(x,z+.2))-o.base
    entry(box,u,v,braun?1.38:2.2,white)
    box(u,v+2.67,3.65,.15,.89,1.83,white)
    if(braun)box(u-1.96,h/2,1.83,h+.25,.14,.29,white)
    else box(u,v+2.94,8.9,.6,.93,1.95,white)
  }
  const n=Math.max(1,Math.round(len/3.55))
  box(len/2,h-.26,len,.14,.31,.71,white)
  for(let k=0;k<n;k++){
    const u=(k+.5)*len/n
    if(braun && i===6 && u>len-3)continue
    for(let j=0;j<2;j++){
      if(entrance && Math.abs(start+u-entrance)<(j?1.12:1.95))continue
      const v=(j+1)*h/2-1.13
      box(u,v,1.39,1.65,.025,.06,metal)
      for(const s of [-1,1])box(u+s*.337,v,.62,1.54,.067,.036,s<0?'#827e70':'#415c6b')
      box(u,v+.86,1.53,.1,.1,.23,white)
      box(u-.42,v-.66,.72,.39,.32,.59,white)
      box(u-.42,v-.66,.61,.29,.625,.03,'#605f57')
      for(let l=-1;l<=1;l++)box(u-.42,v-.66+l*.071,.61,.018,.65,.018,metal)
    }
  }
}

export function hollistonFace(b,o,i,len,plane,box,pos,g){
  if(o.code==='088'||o.code==='089'){
    residence(b,o,i,len,plane,box,pos,g)
    return true
  }
  const hr=o.code==='084'
  if(!hr && o.code!=='083')return false
  const south=!hr && i===3
  const h=hr?5.16-o.base:([5,6,7,8].includes(i)?3.67:3.82)-o.base
  plane(0,-4,len,h+4,0,sand)
  if(len<6)return true
  if(hr && i===5){
    const u=pos(0,0,0)[2]+117.44
    officeDoor(b,o,box,pos,u,true)
    // North trim falls between the address and the office name.
    for(const offset of [-6.14,5.45])box(u+offset,(h-1)/2,.089,h+1,.106,.098,'#947b5e')
    return true
  }
  if(south){
    const u=167.79-pos(0,0,0)[0]
    officeDoor(b,o,box,pos,u,false)
    // Leave the stucco shoulders intact either side of the recessed door.
    for(const [a,A] of [[.59,9.57],[20.63,31.58],[33.11,len-.77]]){
      const n=Math.round((A-a)/1.43), w=(A-a)/n
      for(let j=0;j<n;j++){
        const x=a+w*j
        plane(x,h-1.62,w,1.385,.04,glass)
        box(x,h-.93,.059,1.42,.097,.104,'#594733')
        if(j===n-1)box(A,h-.93,.058,1.42,.097,.104,'#594733')
        if(j%3===1)plane(x,h-.89,w,.664,.052,'#a49b86')
      }
      for(const v of [-1.62,-.89,-.235])box((a+A)*.5,h+v,A-a+.048,.059,.086,.078,'#604732')
    }
    return true
  }
  const door=(!hr && i===4)||(hr && i===0)
  const u=door?len*.46:0
  if(door){
    const [x,,z]=pos(u,0,.3)
    entry(box,u,g(x,z)-o.base,1.35,dark)
  }
  const n=Math.max(1,Math.round(len/13))
  for(let k=0;k<n;k++){
    const mid=len*(k+.5)/n,w=len/n*.76
    const H=hr && i===3?1.07:Math.min(1.75,h-1.22)
    const bottom=h-.65-H
    const panes=Math.ceil(w/1.26)
    for(let j=0;j<panes;j++){
      const a=mid-w/2+w*j/panes
      if(door && a<u+.72 && a+w/panes>u-.72)continue
      plane(a,bottom,w/panes,H,.04,glass)
      for(const s of [0,1])box(a+s*w/panes,bottom+H/2,.064,H,.09,.11,'#815d40')
      for(let l=0;l<=3;l++)box(a+.5*w/panes,bottom+l*H/3,w/panes,.046,.08,.07,'#695340')
    }
  }
  return true
}

// The covered passage stays open at grade. Two flights rise toward CSS
// with the return flight tucked behind the street-facing rail.
export function hollistonCourt(b,g){
  const y=g(246,-93), x=250.32, z=-45.78
  const floor=g(x,z)
  b.box(253.1,y+3.49,-49.03,4,.26,6.62,white)
  b.box(251.23,y+4.16,-48.37,.26,1.08,5.35,white)
  b.box(252.28,y+3.5,-45.15,5.55,.24,1.35,white)
  b.box(250.28,y+4.16,-44.59,1.55,1.1,.21,white)
  b.box(251.26,y+8.62,-48.46,3.72,.24,7.65,white)
  b.box(251.26,y+6.06,-44.79,3.54,4.96,.24,white)
  for(let j=0;j<2;j++){
    const low=j?y+3.62:floor, high=y+3.62*(j+1)
    const run=5.18, n=21
    const X=x
    for(let k=0;k<n;k++){
      const args=[X,low+(high-low)*(k+1)/n-.105,z-(k+.5)*run/n,1.62,.21,run/n+.01,'#c5ad8d']
      if(j)b.box(...args)
      else b.tread(...args)
      b.box(X-.78,args[1]+.57,args[2],.043,1.03,.043,white)
    }
    b.box(X-.78,(low+high)/2+1,z-run/2,.062,.065,Math.hypot(run,high-low),white,0,0,Math.atan2(high-low,run))
    const landing=[X+.84,high-.1,z-run-.68,3.3,.2,1.38,white]
    // The height field supports one surface per point. Keep the lower run walkable.
    if(j)b.box(...landing)
    else b.tread(...landing)
    b.box(X,(low+high)/2-.12,z-run/2,1.62,.2,Math.hypot(run,high-low),'#b49e84',0,0,Math.atan2(high-low,run))
  }
  b.steps.flight(x,z,0,-1,5.18,1.62,false)
  // Shade the recessed entry while retaining a clear route through the courtyard.
  const canopy=g(290,-38)+3.23
  b.box(290,canopy,-39,8.6,.32,5,white)
  for(const u of [286.48,293.56]){
    for(const v of [-37,-41])b.box(u,canopy-1.69,v,.24,3.28,.24,white)
    hedge(b,g,u,-35,0,-7,1.23)
  }
  for(let k=0;k<4;k++)rack(b,g,246+k*.9,-47.7)
  for(const [u,v,w,d,h] of [
    [252,-33.6,12.7,0,1.22],[271,-31.35,14,0,.98],[294,-35.4,2,0,1],
    [301,-31.5,18,0,1.15],[320,-35,8,0,.95],[249.7,-44,0,7.5,.95],
    [247.9,-85,0,22,.89],[251,-100,0,-8,.93],[251,-116,0,-14,1],
    [210,-113,0,10,.87],[210,-122,0,-3,.88],
    [158.56,-29.17,7.16,0,1.08],[170.23,-29.24,4.24,0,1.01],
    [245.02,-240.06,0,6.47,.91],[245.68,-230.98,0,6.52,.86],
    [232.67,-129,0,13,.39],[232.67,-108,0,12,.42],[232.67,-89,0,36,.4],[232.67,-43,0,14,.39],
    [221,-126,0,6,.4],[221,-115,0,9,.4],[221,-101,0,37,.42],[221,-46,0,18,.42],
    [242.9,-20,17.1,0,.39],[271,-19.9,21,0,.39],[301,-19.8,28,0,.39]
  ])hedge(b,g,u,v,w,d,h,h<.5)
  for(const [u,v] of [[238,-87],[236,-49],[238,-118],[216,-55],[216,-98]])lamp(b,g,u,v)
  // Service screen with a timber gate between the shop and HR.
  const H=g(204,-53)
  b.box(204,H+1.35,-53.15,.23,3.06,11.52,white)
  for(let k=0;k<16;k++)b.box(204.16,H+1.3,-54.6+k*.2,.12,2.64,.183,'#99564a')
  for(const v of [-55,-51.3]){
    const Y=g(208,v)
    for(let k=-2;k<=2;k++)b.box(208,Y+.78,v+k*.17,2,.08,.16,'#996749')
    for(const s of [-1,1]){
      b.box(208,Y+.45,v+s*.82,2,.08,.32,'#926345')
      for(const t of [-1,1])b.box(208+t*.66,Y+.4,v+s*.41,.105,.99,.12,'#6e4833',0,0,s*.63)
    }
  }
}

export const hollistonTrees=[
  [208,-231,0,14],[205,-214,0,12],[244,-254,3,17],[245,-268,3,19],
  // Two tall crowns north of the entrance and a much smaller tree
  // in the southern bed (LA-B23 heights and the eastward sidewalk).
  [209.02,-193.88,1,21.9],[207.78,-197.75,1,21.3],[211.6,-198.3,1,26],
  [214.09,-182.9,0,4.86,0,0,false,.932],[212.79,-194.59,0,9.63,-.093,0,false,.884],
  [253,-26,0,12],[260,-29,3,9],[275,-27,2,10],[288,-29,3,6.3],[294,-32,2,5.2],
  [303,-27,5,6.6],[310,-20,1,16],[324,-29,0,11],[243,-35,0,10],
  [240,-55,0,12],[244,-72,3,9],[240,-84,0,11],[244,-100,0,10],
  [243,-106,2,7],[245,-120,0,9],[237,-130,0,11],
  [211,-40,0,12],[214,-45,3,9],[212,-62,1,15],[214,-70,0,11],[212,-87,0,10],
  [213,-106,0,11],[213,-125,0,10]
]
