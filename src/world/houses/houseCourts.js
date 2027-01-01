import { table } from '../grounds/commons'
import { hedge } from '../grounds/walkDetails'
import { pageCenter, pageAwning, awningContact } from '../page/pageAwning'
import { walkLights, pageLights } from '../hameetman/diningStair'
import { pageUnits, pageWall, lloydShelter, lloydFence, grilleHeight, gateTop, wallTop } from './northShelters'
import { halfCourt } from './halfCourt'
// Mapped North House wall ends. Rises, gate heights and canopy depth are
// estimated from the annotated views. North is decreasing z.
const stone='#d9cbb7', iron='#202123'
const rails=[
  [235,49,-.36,235,47,.24],[239,49,-.36,239,47,.24],
  [239,47,.24,246,47,-.36],[239,45.4,.24,248,45.4,-.36],
  [246,47,-.36,246,49,-.36],[248,45.4,-.36,248,49,-.36],
  ...[-1.31,1.31].flatMap(offset => {
    const x = pageCenter + offset
    return [[x,59,-.45,x,60.5,-.45],[x,60.5,-.45,x,61.94,-1.1]]
  }),
]
const patio = [[174,29],[178,29],[175,35],[178,40]]
export function courtObstruction(x,z,height,pad,bottom,checkGrille=true){
  if(height<1.2 && x>147.2 && x<150.7 && (Math.abs(z-153.86)<1.1+pad || Math.abs(z-163.86)<1.1+pad))return true
  if(x<159||x>261||z<24||z>72) return false
  if(height<1 && patio.some(([u,v])=>(x-u)**2+(z-v)**2<(1.19+pad)**2))return true
  if(height<4.1 && Math.abs(x-194.25)<.12+pad && Math.abs(z-39.05)<.12+pad)return true
  if(Math.abs(x-160.73)<=pad && z>=25.06-pad && z<=38.66+pad &&
     bottom<(z<=36.3+pad ? wallTop : gateTop))return true
  // Ground motion keeps the padded corner. In the air the measured bars
  // already have rounded contact ends and an absolute height for restore.
  if(checkGrille && height<grilleHeight && lloydFence.some(([a,c,u,v])=>
    x>=Math.min(a,u)-pad && x<=Math.max(a,u)+pad &&
    z>=Math.min(c,v)-pad && z<=Math.max(c,v)+pad)) return true
  return height<1.07 && rails.some(([a,c,,u,v])=>
    x>=a-pad && x<=u+pad && z>=Math.min(c,v)-pad && z<=Math.max(c,v)+pad)
}
export function houseGrade(x,z,h){
  if(x<231||x>251||z<39||z>54) return h
  const weight=Math.min(1,(x-231)/4,(251-x)/3,(z-39)/5,(54-z)/4)
  const grade=.24-.6*Math.max(0,Math.min(1,Math.max((x-239)/7,(z-47)/2)))
  return h+(grade-h)*weight
}
export function houseSteps(b) {
  // Page courtyard (not the six-riser porch). Keep the landing clear of both rails.
  b.tread(pageCenter,-.95,59.68,2.82,1,1.64,stone)
  for(let i=0;i<4;i++)
    b.tread(pageCenter,-.45-.65*i/4-.5,60.68+i*.36,2.82,1,.362,stone)
  // Low post west of the bottom step. The path and both rails stay clear.
  const west = pageCenter - 2.02, postZ=61.86
  b.cyl(west,-.72,postZ,.105,1.14,iron)
  b.cyl(west,-.16,postZ,.112,.05,'#594b40')
  if (b.steps?.solids) {
    awningContact(b.steps.solids)
    b.steps.solids.circle(west,postZ,.112,-1.29,-.135)
  }
  for(let i=0;i<4;i++)
    b.tread(237,.24-.15*i-.16,47.25+i*.5,4,.32,.502,stone)
  // The continuous sloping walk is part of the terrain.
  for(const [x,z,h,X,Z,H] of rails){
    const d=Math.hypot(X-x,Z-z), n=Math.ceil(d/1.25)
    for(let i=0;i<=n;i++)
      b.cyl(x+(X-x)*i/n,h+(H-h)*i/n+.46,z+(Z-z)*i/n,.036,1.02,iron)
    for(const r of [.48,.98])
      b.box((x+X)/2,(h+H)/2+r,(z+Z)/2,Math.hypot(d,H-h)+.06,.056,.065,
        iron,Math.atan2(z-Z,X-x),Math.atan2(H-h,d))
  }
}
export function houseCourts(b,ground){
  for(const [x,z] of patio) table(b,x,ground(x,z),z,4,false,true)
  halfCourt(b,ground)
  pageWall(b)
  walkLights(b,ground,pageLights)
  pageUnits(b,ground)
  hedge(b,ground,157.57,39.24,0,7.19,1.68)
  hedge(b,ground,157.57,54.39,0,1.14,1.51)
  hedge(b,()=>.16,159.75,30.12,0,4.96,.66)
  function grille(x,z,X,Z,base,H,gate){
    const len=Math.hypot(X-x,Z-z), n=Math.ceil(len/.14)
    const angle=Math.atan2(z-Z,X-x)
    for(let i=0;i<=n;i++){
      const w=i===0||i===n?.11:.039
      b.box(x+(X-x)*i/n,base+H/2,z+(Z-z)*i/n,w,H,w,iron)
    }
    for(const h of [.15,H-.38,H-.1])
      b.box((x+X)/2,base+h,(z+Z)/2,len,.073,.075,iron,angle)
    if(gate) b.box(x+(X-x)*.87,base+1.1,z+(Z-z)*.87,.16,.38,.16,iron)
  }
  const sill=ground(160.73,37)-.12
  grille(160.73,36.3,160.73,38.66,sill,gateTop-sill,true)
  const base=lloydShelter(b,ground)
  b.box(260.27,base+.34,65.57,.36,1.56,10,stone)

  for(const [x,z] of [[251.36,70.72],[253.76,70.72],[260.29,70.72],[260.29,68.2],[260.29,63.1],[260.29,65.6],[260.29,60.6]])
    b.cyl(x,base+1.33,z,.155,3.48,stone)
  grille(251.36,70.72,253.76,70.72,base,grilleHeight,true)
  grille(253.76,70.72,260.29,70.72,base,grilleHeight)
  grille(260.29,70.72,260.29,60.58,base,grilleHeight)
  pageAwning(b,pageCenter)
  // Two shrubs flank the Page flight in the eastbound olive walk film.
  hedge(b,ground,167.9,61.43,4.6,-.04,1.02)
  hedge(b,ground,179.99,61.58,0,2.66,.84)
  hedge(b,ground,178.13,75.44,1.53,4.93,.65,'#aba4db')
}

// Canopies from the 2026 aerial layer and B23 returns. Trunk positions
// are fitted to the forks seen from the bend in the tour, QTBy8gjLvgM 1233–40 s.
export function pagePlanting(trees, shade) {
  for (const [x,z,h,width] of [
    [165.7,64.16,21.83,.72],
    [165.29,75.34,17.85,.79],
    [178.31,75.53,10.12,.85],
  ]) {
    trees.push([x,z,0,h,0,0,true,width])
    shade(x,z,h*width*.41,'#3429138b','#31261a45')
    shade(x,z,h*width*.121,'#30210d97','#6a453137')
  }
}
