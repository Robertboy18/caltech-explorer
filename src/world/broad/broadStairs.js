import { landingPanes } from './broadLanding'
import { balconyPanes } from './broadCenter'

// Surveyed east link footprint. The floor spacing and tread count are estimates.
// Each pair of flights returns to the north landing, level with the bridge.
const west=-156.25, east=-153.1, middle=(west+east)/2
const north=-223.2, start=-219.6, end=-213.9, south=-211.55
const wall=-166.82, count=16, run=(end-start)/count
const lane=(east-west)/2, center=(north+start)/2
const stone='#e3e1d9', steel='#56616a'

// Resolve overlapping floors from the walker's previous elevation. A walker
// below the bridges stays on the path and can enter at the north landing.
export function broadWalk(x,z,previous,base,rise) {
  if(previous===undefined){
    if(x<west || z>start) return undefined
    previous=base
  }
  if(x<wall || x>east || z<north || z>south) return undefined
  const level=Math.round((previous-base)/rise)
  if(z<=start){
    if(level===0 && x<west) return undefined
    if(level>0 && (z<north+.23 || z>start-.23 && x<west || x<wall+.24)) return null
    if(level===2 && x<middle && z>start-.23) return null
    if(x>east-.23) return null
    return base+level*rise
  }
  if(x<west) return undefined
  if(x<west+.22 || x>east-.22 || z>south-.22) return null
  const floor=Math.floor((previous-base+(x>middle && z<end ? -.001 : .001))/rise)
  if(floor<0 || floor>=2) return null
  if(z>=end) return base+(floor+.5)*rise
  if(Math.abs(x-middle)<.19) return null
  const step=Math.floor((z-start)/run)
  const n=x<middle ? step+1 : count*2-step
  return base+(floor+n/(2*count))*rise
}

export function broadStairs(b,glass,base,rise) {
  // The entrance balcony's glass. It needs the glass batch that arrives here.
  for(const pane of balconyPanes(b)) glass.box(...pane)
  for(const pane of landingPanes) glass.box(...pane)
  const span=west-wall
  // Glazed pairs set against the closed east wall, including the ground entrance.
  for(let i=0;i<=2;i++){
    const y=base+i*rise
    b.box(wall+.08,y+1.49,center,.2,3.05,2.93,'#343e46')
    for(const side of [-1,1]){
      b.box(wall+.2,y+1.45,center+side*.68,.07,2.76,1.29,'#315565')
      b.box(wall+.28,y+1.28,center+side*.14,.09,.74,.055,'#dfd8c8')
    }
    b.box(wall+.28,y+3.07,center,.66,.12,3.12,steel)
    if(i===0) continue
    b.box((wall+east)/2,y-.15,center,east-wall,.3,start-north,stone)
    for(const z of [north+.06,start-.06]){
      for(let j=0;j<=8;j++){
        const x=wall+j*span/8
        b.box(x,y+.56,z,.055,1.12,.055,steel)
        if(j<8) glass.box(x+span/16,y+.51,z,span/8-.055,.97,.032,'#86b8c8')
      }
      b.box(wall+span/2,y+1.11,z,span,.065,.085,steel)
    }
    b.box(middle,y+.53,north+.08,east-west,1.06,.16,stone)
  }
  b.box(west+lane/2,base+2*rise+.53,start-.08,lane,1.06,.16,stone)
  // Concrete enclosing walls, with an open west edge at each crossing.
  const height=2*rise+1.06
  b.box(east-.08,base+height/2-.2,(south+north)/2,.16,height+.4,south-north,stone)
  // Stepped parapets expose the flights from the café side.
  b.box(west+.08,base+height/2-.2,(end+south)/2,.16,height+.4,south-end,stone)
  b.box(middle,base+height/2-.2,south-.08,2*lane,height+.4,.16,stone)
  b.box(middle,base+rise,(start+end)/2,.13,2*rise,end-start,stone)
  for(let i=0;i<2;i++){
    const y=base+i*rise
    b.box(middle,y+rise/2-.13,(end+south)/2,2*lane,.26,south-end,stone)
    for(let j=0;j<count;j++){
      const z=start+(j+.5)*run
      for(const side of [-1,1]){
        const n=side<0 ? j+1 : 2*count-j
        const x=middle+side*lane/2, top=y+rise*n/(2*count)
        if(side<0){
          // Close the lower flight to grade while leaving the upper flight open below.
          const bottom=i===0 ? base-1.2 : top-.32
          b.box(west+.08,(top+1.08+bottom)/2,z,.16,top+1.08-bottom,run+.001,stone)
        }
        b.box(x,top-.165,z,lane,.33,run+.002,stone)
        b.box(x,top+.002,z+side*.15,lane,.008,.034,'#918e87')
      }
    }
  }
}
