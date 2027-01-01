import {engineeringPlan} from '../../gameplay/northLevels'
import {centerDeck} from '../engineering/engineeringPlan'
import {cahillBase} from '../cahill/cahillPlan'

// Approximate ground-floor setbacks beneath mapped roof outlines. The
// pedestrian lines and aerials locate the walks, not individual pillars.
// Coordinates are [west,north,east,south]. Rendering and collisions share them.
const plans = new Map([
  ['-356.23,351.84',[
    [-356.1,235.7,-345,325.1],[-356,329.1,-345,351.6],
    [-318.8,235.6,-308.1,346.4],[-340.8,256.4,-323.4,270.4],
  ]],
  ['-270.84,296.55',[
    [-282.3,296.9,-271,341.4],[-303.8,301,-286.2,320.2],
    [-294,320.2,-286.2,322.4],
  ]],
  ['-270.93,284.05',[
    [-282.4,235.6,-271.2,283.9],[-306.3,265.9,-286.1,283.1],
  ]],
  ['-363.4,-409.16',[
    [-363,-409,-351.2,-377.9],[-345.6,-409,-333.3,-378],
  ]],
])
const columns=[]
for(let x=446;x<564;x+=10)
  for(let z=-574;z<-483;z+=18)
    columns.push([x-.37,z-.37,x+.37,z+.37])

export {cahillEntry, cahillBase, cahillBarrier} from '../cahill/cahillPlan'
export function groundPlan(o) {
  if(o.code==='017')return cahillBase
  if(o.name==='Staff Parking Lot No.4'){
    o.h=16.4
    return {blocks:columns,clearance:5.5,garage:true}
  }
  const blocks=plans.get(o.p[0].join(','))
  if(blocks) return {blocks,clearance:3.85}
}

export function floorSolid(o,x,z,y){
  // The GIS roof over the CES switchback includes empty space below it.
  if(o.code==='085' && x>engineeringPlan.wall && z>engineeringPlan.end &&
     z<engineeringPlan.link && y<centerDeck-engineeringPlan.soffit)return false
  const plan=o.groundPlan
  return !plan || y>=o.base+plan.clearance || plan.contains?.(x,z) ||
    plan.blocks.some(([a,b,c,d])=>x>=a&&x<=c&&z>=b&&z<=d)
}

export function groundLevel(b,o){
  const {blocks,clearance,garage}=o.groundPlan
  const top=o.base+clearance,base=o.base-4
  for(const [a,t,c,d] of blocks){
    const x=(a+c)/2,z=(t+d)/2
    b.box(x,(top+base)/2,z,c-a,top-base,d-t,garage?'#bbb9ae':'#e4d6bf')
    if(garage){
      b.box(x,top-.26,z,1.46,.52,1.46,'#b3b3aa')
      continue
    }
    for(const side of [-1,1]){
      for(let v=t+1.7;v<d-1;v+=3.5){
        const u=side>0?c:a
        b.box(u,o.base+1.85,v,.16,1.79,1.75,'#726653')
        b.box(u+side*.08,o.base+1.85,v,.05,1.57,1.53,'#425a62')
        b.box(u+side*.11,o.base+1.85,v,.07,1.58,.06,'#dfd4be')
      }
    }
  }
  if(!garage)return
  // Four slabs over the open ground storey. Keep the mapped aisles
  // between columns and leave the Hill Avenue side open.
  for(let i=0;i<4;i++){
    const y=top+.19+i*3.56
    b.box(504,y,-529,119.6,.38,92.3,'#b6b5ab')
    for(const side of [-1,1]){
      b.box(504,y+.58,-529+side*46,119.6,.88,.23,'#dcd8c9')
      b.box(504+side*59.65,y+.58,-529,.23,.88,92,'#dcd8c9')
    }
    if(i<3)for(const [x,z] of blocks)
      b.box(x+.37,y+1.78,z+.37,.65,3.56,.65,'#b9b7ac')
  }
  for(let i=0;i<6;i++)
    for(let j=0;j<4;j++)
      b.box(450+8*i,top-.07,-566+18*j,2.2,.13,.21,'#fff4d5')
}
