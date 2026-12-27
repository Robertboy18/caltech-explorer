import { SphereGeometry } from 'three'
import { centerDeck, eastDeck, southDeck, seam, returnSeam } from './engineeringPlan'
import { arch } from './east'
import { windowGlow } from './lighting'
import { hedge, lamp, rack } from './walkDetails'

const plaster='#f3ede0', steel='#464446', glass='#27343b', ivory='#faf8f0', sand='#dcc3a1'
const ball=new SphereGeometry(1,28,16)
const sides=[-1,1]

// Wall runs follow the mapped footprints. Heights and bay widths estimated
// from the November 2026 street views and June 2022 service court views.
export function northHolliston(b,o,i,L,plane,box,pos,g){
  const {code,h,base}=o, m=L/2
  function light(u,v,w,H,n=2,rows=3,frame=steel){
    box(u,v,w,H,.05,.12,frame)
    box(u,v,w-.09,H-.1,.13,.053,glass)
    for(let j=1;j<n;j++)box(u+w*(j/n-.5),v,.04,H,.18,.05,frame)
    for(let j=1;j<rows;j++)box(u,v+H*(j/rows-.5),w,.044,.18,.05,frame)
  }
  if(code==='085' && i>=5 && i<17){
    const z0=pos(0,0,0)[2]
    function wall(start,length,top){
      const H=top-base
      plane(start,-4,length,H+4,0,plaster)
      for(let u=4.7;u<length;u+=4.7)
        box(start+u,H/2,length*.001,H,.01,.036,'#cfc7b6')
    }
    if(i===12){
      wall(0,z0-seam,eastDeck)
      wall(z0-seam,L-z0+seam,centerDeck)
    }else if(i===8){
      wall(0,z0-returnSeam,southDeck)
      wall(z0-returnSeam,L-z0+returnSeam,centerDeck)
    }else wall(0,L,i<7?base+h:i===7?southDeck:i<=11?eastDeck:centerDeck)
    if(i===5){
      // Roll-up loading bay and side entrance.
      light(6.1,1.47,2.4,3.1,2,1,sand)
      box(13.87,2.98,6.46,6.4,.06,.12,'#262429')
      for(let j=0;j<32;j++)box(13.87,6.17-j*.093,6.37,.088,.16,.1,'#a49c91')
      b.cyl(154.48,base+7.21,-149,.21,5.69,'#bababe')
      b.box(153.45,base+4.39,-149,2.42,.42,.42,'#bababe')
      b.box(152.98,base+4.45,-146,.48,11.2,6.8,plaster)
    }
    if(i===7 || i===9){
      for(let j=0;j<3;j++)light((j+.5)*L/3,2.8,4.2,1.05,3,1)
      const v=(i===7?southDeck:eastDeck)-base-.11
      box(m,v,L,.21,1.12,2.38,steel)
      const [x,y,z]=pos(m,v,1.12),[X,,Z]=pos(L,v,1.12)
      b.contacts?.box(x,z,L,2.38,Math.atan2(z-Z,X-x),y-.105,y+.105)
    }
    if(i===12){
      const u=z0+183.25, v=7.25-base
      light(u,v,5.08,2.84,1,1,'#969590')
      for(let j=-2;j<=2;j++)box(u+j*1.25,v,.071,3.31,.227,.211,'#b4b6b5')
    }
    if(i===16){
      const u=pos(0,0,0)[2]+194
      box(u+.65,4.1,7.46,8.4,.06,.14,'#ad8e6a')
      for(const v of [.6,4.6])light(u,v+1.45,1.86,2.9,2,1,'#aba99d')
      box(u+.55,8.96,8.16,1.88,1.53,3.15,plaster)
      for(const s of sides)box(u+.55+s*3.87,4,.46,8.2,1.52,3.14,plaster)
    }
    return true
  }
  if(code==='084' && (i===6||i===7) || code==='082'){
    const yard=code==='084', west=yard&&i===7
    plane(0,-4,L,h+4+(yard?.14:0),0,yard?sand:plaster)
    if(!yard)box(m,h-.11,L+.25,.23,.55,1.22,steel)
    if(L<3)return true
    const n=Math.max(1,Math.round(L/6))
    for(let j=0;j<n;j++){
      const u=L*(j+.5)/n
      if(!yard && L>12){
        const clearance=h-.36
        box(u,clearance/2-.04,4.15,clearance+.08,.06,.12,'#baae9c')
        for(let k=0;k<12;k++)box(u,(k+.5)*clearance/12,4.12,.021,.14,.03,steel)
      }else if(west && j%3===1){
        const [x,,z]=pos(u,0,0)
        light(u,g(x,z)-base+1.34,1.91,2.72,2,1)
      }else light(u,h-2.14,2.38,1.77)
      if(west){
        const [x,,z]=pos(u-2.3,0,2.34),top=5.18
        const bottom=g(x,z)-.29
        box(u-2.3,(top+bottom)/2-base,.14,top-bottom,2.34,.14,steel)
        b.contacts?.box(x,z,.14,.14,0,bottom,top)
      }
      if(yard && !west && j%2===0)box(u+1.94,(h-1)/2,.09,h+1,.12,.11,steel)
    }
    return true
  }
  if(code==='094'){
    const main=i<=2||i===13
    // Film bfudwF9ideA at 316.70 s shows four bays on the east front, with
    // the door in the third from the south.
    const n=i===13?4:Math.round(L/3.2)
    if(i===13){
      const entry=pos(2.5*L/n,0,0)[2]
      for(const s of sides){
        b.box(188.4+s*3.44,base+h+1.12,-223.2,7.44,.22,16.5,'#888681',0,-s*.33)
        b.box(192.3,base+4.25,-210.6+s*2.4,6.87,.19,5.21,'#888681',0,0,s*.31)
        b.box(196.6,base+3.89,-212.83+s*1.07,2.89,.16,2.39,'#888681',0,0,s*.31)
      }
      for(let j=0;j<23;j++){
        b.box(188.4,base+h+j*.1,-223.2,13.4-j*.58,.11,15.78,ivory)
        if(j<15)b.box(192.3,base+3.54+j*.1,-210.6,6.23,.11,9.42-j*.62,ivory)
        if(j<7)b.box(196.6,base+3.54+j*.1,-212.83,2.36,.11,4.08-j*.62,ivory)
      }
      for(let j=0;j<3;j++)b.tread(197.145+j*.37,base-.34-j*.16,entry,.37,.68,3.4,'#a65d45')
      b.tread(196.01,base-.34,entry,1.9,.68,3.4,'#a65d45')
    }
    const H=main?h:3.54
    plane(0,-4,L,H+4,0,ivory)
    box(m,H,L+.34,.16,.1,.52,ivory)
    for(let v=.15;v<H;v+=.24)plane(0,v,L,.014,.013,'#d1ccc0')
    if(i===9){
      roundSash(b,m,light,box,pos)
      return true
    }
    if(L<3)return true
    for(let j=0;j<n;j++){
      const u=(j+.5)*L/n
      for(let k=0;k<(main?2:1);k++){
        if(i===13 && j===2 && !k){
          box(u,1.37,2.58,2.85,.036,.071,'#d2c6ac')
          box(u,1.3,1.17,2.66,.112,.11,'#293b35')
          box(u+.43,1.14,.065,.14,.19,.07,'#b89961')
          for(const s of sides){
            light(u+s*.94,1.48,.47,2.2,1,5,ivory)
            latticePier(b,u+s*1.36,pos)
            // Recessed panels and the two pale notices on the dark leaf.
            for(const [v,height] of [[.53,.77],[1.78,1.28]])
              box(u+s*.256,v,.395,height,.17,.026,'#1b2b29')
            box(u+s*.24,1.44,.163,.207,.194,.014,s>0?'#e3dcc8':'#bfbcae')
            b.box(...pos(u+s*.79,3.39,.95),1.82,.18,2.26,ivory,Math.PI/2,-s*.42)
          }
          box(u,3.04,3.36,.21,.96,2.16,ivory)
          // Keep an open passage below the boxed soffit. Approximate the
          // pitched roof in three strips, lower at the eaves than the ridge.
          for(const s of [-1,0,1]){
            const [x,y,z]=pos(u+s*1.12,0,.96)
            b.contacts?.box(x,z,2.16,1.12,0,y+2.935,y+(s?3.59:3.85))
          }
          // Solid front and rear triangles between the two rake boards.
          for(const r of [.035,1.985]){
            const peak=pos(u,3.775,r)
            b.quad(pos(u-1.52,3.12,r),pos(u+1.52,3.12,r),peak,peak,ivory)
          }
          box(u,3.13,3.49,.076,2.041,.13,ivory)
          continue
        }
        light(u,1.66+k*3.08,1.14,1.65,3,5,ivory)
        for(const s of sides)box(u+s*.86,1.66+k*3.08,.52,1.69,.08,.13,'#304639')
      }
    }
    return true
  }
  if(!o.shop?.cap)return false
  plane(0,-4,L,h+4,0,'#e6d1ac')
  {
    const center=i===3
    if(!center && i!==1 && i!==5)return true
    // The projecting arcade faces west. Keep the old two bays at each
    // side, and match their cornices to the surveyed rear roof and dome.
    const cap=o.shop.cap
    if(center)b.shape(ball,cap.x,cap.y,cap.z,cap.r,cap.h,cap.r,'#478d98')
    const limit= (center?7.71:i===1?7.47:7.46)-base
    const n=center?1:2, projection=center?.21:3.26, depth=center?.21:1.075
    const radius=L/n/2-.34, spring=center?1.66:1.87, rise=center?2.8:1.96
    const pt=(u,v,d)=>pos(u,v,d+projection)
    const trim=(a,v,d,w,H,D,c)=>box(a,v,w,H,d+projection,D,c)
    if(center)plane(0,h,L,limit-h,0,'#dfcdb3')
    for(let j=0;j<=n;j++){
      const edge=j===0||j===n
      const u=j*L/n+(j===0?.17:j===n?-.17:0),w=edge?.34:.68
      box(u,limit/2-.66,w,limit+1.32,projection-depth/2,depth+.014,sand)
      const [x,,z]=pos(u,0,projection-depth/2)
      b.contacts?.wall(x,z,depth,w,0,base-1.32,base+limit)
    }
    for(let j=0;j<n;j++){
      const u=(j+.5)*L/n
      arch(b,{pt,box:trim,back:!center},u,spring,rise,radius,limit,depth,sand,sand)
      if(center)continue
      // Approximate the arch intrados with short strips for the eye probe.
      for(let k=0;k<16;k++){
        const a=(k+.5)/8-1, w=radius/8
        const [x,,z]=pos(u+radius*a,0,projection-depth/2)
        const y=base+spring+rise*Math.sqrt(1-a*a)
        b.contacts?.box(x,z,depth,w,0,y,base+limit)
      }
    }
  }
  return true
}

// Porch lattice seen in the front and oblique views. Keep the perimeter
// and its single contact volume per pier even when the thin strips fade.
function latticePier(b,u,pos){
  const [x,y,z]=pos(u,0,1.73)
  b.contacts?.box(x,z,.38,.42,0,y,y+2.96)
  // Draw just the exposed faces. The generic box simplifier would
  // remove both front outlines and leave the porch floating at distance.
  for(const s of sides){
    for(const du of [s*.148,s*.21]){
      const pt=(v,r)=>pos(u+du,v,r)
      b.quad(pt(.15,1.54),pt(.15,1.92),pt(2.81,1.92),pt(2.81,1.54),ivory)
    }
    for(const r of [1.54,1.92]){
      const pt=(a,h)=>pos(u+a,h,r)
      b.quad(pt(s*.148,.15),pt(s*.21,.15),pt(s*.21,2.81),pt(s*.148,2.81),ivory)
    }
    const v=1.48+s*1.405
    for(const t of sides){
      const face=(a,h)=>pos(u+a,v+h,1.73+t*.2025)
      const end=(r,h)=>pos(u+t*.22,v+h,1.73+r)
      b.quad(face(-.22,-.075),face(.22,-.075),face(.22,.075),face(-.22,.075),ivory)
      b.quad(end(-.2025,-.075),end(.2025,-.075),end(.2025,.075),end(-.2025,.075),ivory)
    }
    const cap=(a,r)=>pos(u+a,v-s*.075,1.73+r)
    b.quad(cap(-.22,-.2025),cap(.22,-.2025),cap(.22,.2025),cap(-.22,.2025),ivory)
  }
  b.fine(()=>{
    for(const back of [false,true])for(const sign of sides)
      for(let j=-1;j<=13;j++){
        const start=.15+j*.22
        const pt=(a,v)=>pos(u+sign*(a-.15+v),start+a,back?1.54:1.92)
        const a=Math.max(0,.15-start),end=Math.min(.3,2.81-start)
        if(end>a)b.quad(pt(a,-.018),pt(a,.018),pt(end,.018),pt(end,-.018),ivory)
      }
  })
}

// Steele's east wing sash, 1.27 by 2.60 m above a .42 m sill. All three are
// estimates from the film. Each open shutter is half of the arch, so its
// curve rises away from the window.
function roundSash(b,u,light,box,pos){
  const r=.635, sill=.42, spring=sill+2.6-r, H=spring-sill, mid=sill+H/2
  const step=Math.PI/8, pane=r-.045, green='#304639'
  const at=(x,R,k,s)=>pos(x+R*Math.cos(k*step),spring+R*Math.sin(k*step),s)
  // Cover two facets with each quad, counterclockwise from facet k.
  function head(x,R,k,end,s,color,room){
    for(let j=k;j<end;j+=2)
      b.quad(pos(x,spring,s),at(x,R,j,s),at(x,R,j+1,s),at(x,R,j+2,s),color,1,room)
  }
  function rim(x,R,k,end,s,color){
    for(let j=k;j<end;j++)b.quad(at(x,R,j,s),at(x,R,j,0),at(x,R,j+1,0),at(x,R,j+1,s),color)
  }
  light(u,mid,2*r,H,3,5,ivory)
  head(u,r,0,8,.11,ivory)
  rim(u,r,0,8,.11,ivory)
  // Match the lower panes, so the whole window is lit or dark at night.
  const glow=windowGlow(...pos(u,mid,.13),2*r-.09,H-.1) || 0
  head(u,pane,0,8,.1565,glass,glow)
  const [x,,z]=pos(0,0,0), [X,,Z]=pos(1,0,0), yaw=Math.atan2(z-Z,X-x)
  for(let k=2;k<8;k+=2)
    b.box(...at(u,pane/2,k,.18),pane,.04,.05,ivory,yaw,k*step)
  for(const s of sides){
    const edge=u+s*(2*r+.02), k=s>0?4:0
    box(edge-s*r/2,mid,r,H,.08,.13,green)
    head(edge,r,k,k+4,.145,green)
    rim(edge,r,k,k+4,.145,green)
  }
}

function cesStairs(b,y){
  for(const s of sides){
    const x=205.53+s*.73,low=y+1.6+s
    for(let j=0;j<12;j++){
      const z=-196.27+s*(j-5.5)*.22, top=low+(j+1)/6
      b.tread(x,top-.09,z,1.46,.18,.225,'#baa993')
      for(const t of sides)b.box(x+t*.69,top+.46,z,.035,.97,.035,steel)
    }
    b.steps.flight(x,-196.27-s*1.32,0,s,2.64,1.46,false)
    for(const t of sides)for(const v of [.87,2])
      b.box(x+t*.69,low+v,-196.27,.074,v<1?.2:.07,3.32,steel,0,0,-s*.648)
  }
  b.tread(205.53,y+2.49,-198.23,2.92,.22,1.29,plaster)
  b.box(205.53,y+4.49,-194,3.28,.22,1.91,plaster)
  for(let j=0;j<17;j++)b.box(207.01,y+5.1,-194.87+j*.11,.04,1,.04,steel)
  b.box(207.01,y+5.61,-194,.065,.071,1.88,steel)
}

function nitrogenTank(b,y){
  const x=178.2,z=-147
  b.cyl(x,y+5.87,z,1.9,10.52,ivory)
  for(const v of [.63,11.12])b.shape(ball,x,y+v,z,1.9,.56,1.9,ivory)
  b.cyl(x,y+.36,z,1.64,.72,steel)
  const silver='#a6afb4'
  for(const X of [174.1,175.66]){
    for(const s of sides){
      b.box(X+s*.55,y+3.61,z,.1,7.22,.12,silver)
      b.box(X,y+3.61,z+.09,.08,7.24,.08,silver,0,s*.153)
    }
    for(const v of [.12,7.18])b.box(X,y+v,z,1.32,.14,1.46,silver)
  }
  for(let j=0;j<10;j++)b.cyl(181+j*.55,y+1.25,-146,.2,2.5,silver)
  enclosure(b,y,tankYard)
  for(let j=0;j<=6;j++)b.cyl(173+j*2.4,y+.58,-143.65,.105,1.16,steel)
  b.box(183.6,y+3.18,-146,6.21,.16,3.74,ivory)
  for(const s of sides)for(const t of sides)b.box(183.6+s*3,y+1.59,-146+t*1.66,.13,3.2,.13,steel)
}

// Estimated from the service court views. Both yards have four closed runs.
const tankYard=[172.95,-148.95,187.4,-144], rackYard=[202.4,-156.96,206.6,-147.6]
// Run from the CES corner to the east planting strip, then south.
const screenWalls=[[206.6,-169.25,210.15,-169.01],[209.91,-169.01,210.15,-146.18]]
export function yardBarrier(x,z,h,r){
  if(x<172||x>211||z< -173||z> -143)return false
  const inside=([l,t,a,d])=>x>=l-r&&x<=a+r&&z>=t-r&&z<=d+r
  return (h<2&&screenWalls.some(inside)) || (h<3.3&&inside(tankYard)) || (h<3.6&&inside(rackYard)) ||
    (h<11.8&&Math.hypot(x-178.2,z+147)<1.9+r) ||
    (h<7.3&&x>173.4-r&&x<176.32+r&&Math.abs(z+147)<.73+r)
}

const zinc='#868d90'
function enclosure(b,y,[l,t,r,d]){
  function run(x,z,length,dx,dz){
    const n=Math.ceil(length/2.4)
    for(let i=0;i<=n;i++)b.cyl(x+dx*i*length/n,y+1.14,z+dz*i*length/n,.042,2.3,zinc)
    for(const h of [.04,1.13,2.26])b.box(x+dx*length/2,y+h,z+dz*length/2,length,.052,.052,zinc,-dz*Math.PI/2)
    // Clip both diagonal wire directions at the four frame edges.
    for(const s of sides)for(let u=-2.2;u<length;u+=.16){
      const a=Math.max(0,-u),c=Math.min(2.2,length-u)
      if(c-a<.01)continue
      const pt=(v,w)=>[x+(u+v+w)*dx,y+1.14+s*(v-1.1),z+(u+v+w)*dz]
      b.quad(pt(a,0),pt(a,.014),pt(c,.014),pt(c,0),'#555b60')
    }
  }
  for(const x of [l,r])run(x,t,d-t,0,1)
  for(const z of [t,d])run(l,z,r-l,1,0)
}

function cylinderStore(b,g){
  for(const [l,t,r,d] of screenWalls){
    // Sample the sloping court at metre intervals for a 2 m reveal.
    const alongX=r-l>d-t, n=Math.ceil(Math.max(r-l,d-t))
    function section(i){
      const x=l+(r-l)*i/n,z=t+(d-t)*i/n
      const left=alongX?[x,t]:[l,z],right=alongX?[x,d]:[r,z]
      const top=g(...left)+2
      return [left,right].map(([u,v])=>[u,top,v])
    }
    const foot=([x,y,z])=>[x,y-2.5,z]
    let [a,bay]=section(0)
    b.quad(a,bay,foot(bay),foot(a),plaster)
    for(let i=1;i<=n;i++){
      const [c,e]=section(i)
      b.quad(a,bay,e,c,plaster)
      b.quad(a,c,foot(c),foot(a),plaster)
      b.quad(bay,e,foot(e),foot(bay),plaster)
      a=c
      bay=e
    }
    b.quad(a,bay,foot(bay),foot(a),plaster)
  }
  const [l,t,r,d]=rackYard
  const x=(l+r)/2,z=(t+d)/2,y=g(x,d+1.2)+.65
  b.box(x,y-.72,z,4.34,1.44,9.55,'#b5ac99')
  enclosure(b,y,rackYard)
  b.tread(x+.45,y-.61,d+.64,3.44,1.22,1.16,'#b5ac99')
  for(let i=0;i<3;i++)b.tread(l+.08+i*.3,y-.81+i*.16,d+.64,.303,.66,1.16,'#b5ac99')
  for(const u of [l-.35,x-1.3,x+.4,r]){
    const drop=u<l?.48:0
    b.box(u,y+.44-drop,d+1.19,.047,1.12,.047,zinc)
  }
  for(const v of [.49,.98]){
    b.box(x+.4,y+v,d+1.19,3.45,.054,.054,zinc)
    b.box(l+.23,y+v-.24,d+1.19,1.28,.054,.054,zinc,0,.395)
  }
  for(const u of [l+.2,r-.2])for(const v of [t+.21,d-.22])b.box(u,y+1.22,v,.085,2.44,.085,zinc)
  b.box(x,y+2.46,z,4.35,.12,9.54,'#797978')
  for(const u of [x-1,x+.55,x+1.38])for(let j=0;j<12;j++){
    const v=d-.54-j*.68
    b.cyl(u,y+.79,v,.225,1.58,['#63787c','#477f8d','#9a9996','#45474a'][j%4])
    b.cyl(u,y+1.68,v,.095,.21,zinc)
  }
  for(const u of [l+.18,l+1.44])b.box(u,y+1.15,d+.04,.065,2.3,.06,zinc)
  b.box(l+.85,y+1.52,d+.08,.42,.52,.04,ivory)
}

export function industrialCourt(b,g){
  cesStairs(b,g(204,-194))
  cylinderStore(b,g)
  nitrogenTank(b,g(178,-147))
  lamp(b,g,209,-188)
  hedge(b,g,208,-189,0,12,.75)
  for(const x of [188,194]){
    const y=g(x,-127)
    b.cyl(x,y+1,-127,.031,2.1,steel)
    b.box(x,y+1.84,-127,.34,.51,.04,'#2565ae')
    for(const s of sides)b.box(x+s*1.58,g(x,-131)+.036,-131,.1,.024,5.4,'#4385d5')
  }
  rack(b,g,198,-128)
}
