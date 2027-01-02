import { ConeGeometry } from 'three'
import { table, umbrellaOrange } from '../grounds/commons'
import { hedge } from '../grounds/walkDetails'

// Bay sizes, stone profiles and stair rise estimated from the courtyard views.
// Use the mapped wall runs and keep the San Pasqual bridge and east portal.
const plaster='#f2e9d9', stone='#d2bfa1', iron='#292527', wood='#663929'
const sides=[-1,1], center=-76.47, front=40.74
export function chemistryFace(b,o,i,L,plane,box,pos,ground){
  const gates=o.code==='026',crellin=o.code==='030',parsons=o.code==='031'
  if(!gates&&!crellin&&!parsons)return false
  if(parsons&&i>=10&&i<=14)return false
  if(crellin&&i===17)return false
  const m=L/2,h=o.h
  plane(0,-4,L,h+4,0,plaster)
  box(m,h-.11,L+.04,.24,.14,.37,plaster)
  box(m,h-.38,L,.12,.12,.31,stone)
  function grille(u,v,w,H,n,k,color,glass){
    box(u,v,w+.1,H+.1,.047,.11,color)
    plane(u-w/2,v-H/2,w,H,.11,glass)
    for(let j=1;j<n;j++)box(u+w*(j/n-.5),v,j*2===n?.073:.032,H,.14,.046,color)
    for(let j=1;j<k;j++)box(u,v+H*(j/k-.5),w,.032,.14,.048,color)
  }
  if(gates){
    if(i>=9&&i<=15){
      box(m,h/2,L+.03,h,.09,.2,'#e7d4b9')
      if(i===12)portal(b,o,box,m,ground)
    }else if(L>4){
      const count=Math.max(1,Math.floor(L/4))
      for(let j=0;j<count;j++){
        const u=L*(j+.5)/count
        grille(u,2.64,2.45,2.87,6,5,wood,'#333842')
        for(const v of [1.09,4.17])box(u,v,2.86,.14,.21,.39,wood)
        for(let k=-3;k<=3;k++)box(u+k*.39,2.63,.076,3,.23,.12,wood)
      }
    }
    return true
  }
  // Both side wings have blank corner piers. Stop at the annex walls.
  const end=crellin&&i===5?11.4:0
  const span=L-end-(parsons&&i===2?8.25:0)
  const n=Math.round(span/3.35)
  const [x,y,z]=pos(m,0,.4)
  const grade=ground(x,z)-y
  const course=grade+1.28
  box(m,course,L,.18,.12,.29,stone)
  box(m,h-.69,L+.08,.15,.13,.41,stone)
  if(span<4)return true
  const frame=crellin?iron:'#e2dcd0'
  for(let j=0;j<n;j++){
    const u=end+span*(j+.5)/n
    grille(u,grade+.47,1.37,.73,4,2,frame,'#333842')
    for(const upper of [false,true]){
      const H=upper?2.29:2.84,w=1.66
      const v=upper?h-(crellin?3.51:2.41):course+2.18
      grille(u,v,w,H,4,5,frame,(upper||j%3)?'#333842':'#494b4e')
      for(const s of sides){
        box(u+s*.94,v,.14,H+.23,.13,.29,stone)
        box(u+s*1.01,v,.05,H+.28,.21,.21,'#e5d7bf')
        for(let k=0;k<3;k++)box(u+s*.94,v-H/2-.22-k*.09,.17-k*.033,.1,.17,.31-k*.065,stone)
      }
      box(u,v-H/2-.09,2.23,.15,.19,.48,stone)
      if(crellin||upper)box(u,v+H/2+.1,2.13,.15,.14,.32,stone)
      else{
        const edge=(k,d)=>pos(u+k,v+H/2+.28*(1-k*k)+d,.23)
        for(let k=-8;k<8;k++)b.quad(edge(k/8,0),edge((k+1)/8,0),edge((k+1)/8,.15),edge(k/8,.15),stone)
      }
      if(parsons&&upper&&j%2===0){
        const bottom=v-H/2
        box(u,bottom-.08,2.35,.16,.39,.78,stone)
        box(u,bottom+.84,2.32,.05,.77,.05,iron)
        for(let k=-6;k<=6;k++)box(u+k*.19,bottom+.42,.03,.84,.77,.03,iron)
        for(const s of sides)box(u+s*1.14,bottom+.84,.05,.05,.48,.59,iron)
      }
    }
  }
  return true
}

const tables=[center-5.25,center+5.25]
export function chemistryObstacle(x,z,height,pad){
  if(z<30||z>41||Math.abs(x-center)>8)return false
  return (height<1.04&&Math.abs(z-38.55)<pad+.05&&Math.abs(x-center)>1.18-pad&&Math.abs(x-center)<6.65+pad)||
    (height<2.85&&tables.some(a=>Math.hypot(x-a,z-33.5)<pad+(height<.96?1.21:.055)))
}

function portal(b,o,box,m,ground){
  const low=ground(center,36.39),top=low+1.12,v=top-o.base
  const clay='#ac6146',trim='#cba784'
  box(m,o.h+.41,13.51,.84,-.93,1.64,plaster)
  box(m,o.h+.91,13.72,.18,-.93,1.84,stone)
  box(m,v+2.16,5.49,4.32,.26,.2,'#241d20')
  for(let j=-1;j<=1;j++){
    const u=m+j*1.75
    for(let k=-3;k<=3;k++){
      box(u+k*.205,v+2.16,.065,4.32,.42,.11,wood)
      for(const t of [.43,2.36,2.96,4.01])box(u+k*.205,v+t,.13,.16,.45,.14,wood)
    }
    for(const t of [.17,2.66,4.29])box(u,v+t,1.61,.16,.44,.15,wood)
  }
  for(let j=0;j<4;j++){
    const u=m+(j-1.5)*1.75
    box(u,v+2.38,.39,4.82,.44,.42,trim)
    for(const t of [.28,2.68,3.85,4.51])box(u,v+t,.49,.17,.53,.41,stone)
    for(let k=0;k<3;k++)box(u,v+4.68+k*.1,.46-k*.1,.12,.53,.42,trim)
    for(let k=0;k<8;k++)box(u,v+.55+k*.52,.17,.25,.67,.09,'#ad8767')
  }
  box(m,v+4.44,5.78,.27,.51,.35,stone)
  for(let j=-14;j<=14;j++)box(m+j*.19,v+4.46,.13,.13,.71,.09,wood)
  const slab=(z,w,d,y)=>b.tread(center,y-.91,z,w,1.82,d,stone)
  slab(front-1,13.35,2.4,top)
  b.box(center,top-.11,38.53,13.36,.2,.1,clay)
  for(let j=0;j<7;j++)slab(36.39+(j+.5)*.307,2.52,.307,low+(j+1)*.16)
  b.steps.flight(center,36.39,0,1,2.15,2.49,true)
  const canopy=new ConeGeometry(1.82,.57,8)
  for(const s of sides){
    const x=center+s*1.18
    b.box(x,low+1.56,37.465,.054,.057,2.43,iron,0,0,-Math.atan2(1.12,2.15))
    for(let j=0;j<=7;j++)b.box(x,low+.55+j*.16,36.39+j*.307,.04,.93,.04,iron)
    for(const t of [.13,1])b.box(center+s*3.93,top+t,38.55,5.5,.049,.055,iron)
    for(let j=0;j<=32;j++)b.box(x+s*j*.17,top+.51,38.55,.029,1,.03,iron)
    hedge(b,ground,center+s*1.97,37.97,s*4.17,0,.7)
    const a=center+s*5.25,y=ground(a,33.5)
    table(b,a,y,33.5,4,false,true)
    b.cyl(a,y+1.43,33.5,.035,2.86,wood)
    b.shape(canopy,a,y+2.56,33.5,1,1,1,umbrellaOrange)
    b.cyl(a,top+.32,39.31,.36,.63,clay)
    hedge(b,()=>top+.58,a,39.31,.1,0,.64)
  }
}
