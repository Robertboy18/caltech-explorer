// North Field, along third base. LA B23 resolves a rise from about
// .42 to 1.64 m and side rails near z=371.6 and 379.4. The aisle,
// bracing and row pitch are fits to the September 2024 walk.
import { tube } from './tennisCrossing'

const front=-204.85, pitch=.61, rise=.204, rows=7
const north=371.62, south=379.44, middle=(north+south)/2
const back=front-(rows-1)*pitch-.21
const aisle=376.07
const zinc='#bbc4c9', rail='#949fa4', plank='#d8dee1'
const sections=[[north+.061,aisle-.461],[aisle+.461,south-.061]]
// tube() bends a pipe in a z-y plane at one x. Swap x and z to run it
// from the front of the bank to the back.
const frontToBack=b=>({
  quad(...corners){
    const color=corners.pop()
    b.quad(...corners.map(([z,y,x])=>[x,y,z]),color)
  },
})

// The surveyed apron drops about 9 cm along the front. Level the
// aluminium frame between the two sitting positions, then fit its legs.
function datum(ground) {
  return sections.reduce((n,[l,r])=>n+ground(front,(l+r)/2),0)/sections.length
}

function frame(ground, edge) {
  const base=datum(ground)
  const deck=base+1.26
  const top=base+2.72
  edge(back,north,back,south,deck,top)
  for (const z of [north,south]) {
    const step=front-2.35*pitch
    edge(back,z,step,z,base+.08,top)
    edge(step,z,front+.16,z,base+.08,base+1.257)
  }
}

// All three sides of the chain link use the same draw as the ball stop.
export function diamondScreens(ground,panel) {
  frame(ground,(x,z,X,Z,lo,top)=>{
    // End panels are low near the front row. Leave the approach open.
    const a=ground(x,z), c=ground(X,Z)
    panel(x,z,X,Z,lo-a,top-a,top-c,12,lo-c)
  })
}

function guards(b,ground) {
  frame(ground,(x,z,X,Z,lo,top)=>{
    const len=Math.hypot(X-x,Z-z)
    const end=x!==X
    const u=(x+X)/2,v=(z+Z)/2
    const w=end ? len : .05, d=end ? .05 : len
    b.contacts.box(u,v,w,d,0,ground(u,v)-.19,top)
    // A pipe top rail over the posts.
    if(end) tube(frontToBack(b),z,[[x,top],[X,top]],rail)
    else tube(b,x,[[z,top],[Z,top]],rail)
    b.box(u,lo,v,w,.054,d,rail)
    const spans=Math.ceil(len/1.63)
    for(let i=end?1:0;i<=spans;i++){
      const a=x+(X-x)*i/spans, c=z+(Z-z)*i/spans
      const low=ground(a,c)-.03
      b.beam(a,(low+top)/2,c,.055,top-low,.055,rail)
    }
  })
}

function centreRail(b,base,i,k) {
  const from=front-(i+.17)*pitch, to=front-(k+.17)*pitch
  const run=from-to, lift=rise*(k-i), start=base+1.11+rise*i
  b.contacts.box((from+to)/2,aisle,run+.044,.044,0,base-.13,start+lift+.023)
  // One pipe bent down to both steps, with a straight rail under it.
  const height=x=>start+lift*(from-x)/run, bend=.11
  const corner=(x,side)=>[x+side*bend*.29,height(x+side*bend*.29)-bend*.29]
  b.fine(()=>{
    const pipe=frontToBack(b)
    tube(pipe,aisle,[
      [from,start-.99],[from,start-bend],corner(from,-1),[from-bend,height(from-bend)],
      [to+bend,height(to+bend)],corner(to,1),[to,start+lift-bend],[to,start+lift-.99],
    ],rail)
    tube(pipe,aisle,[[from,start-.367],[to,start+lift-.367]],rail)
  })
}

export function diamondSeats(b,ground) {
  const base=datum(ground)
  for(let i=0;i<rows;i++) {
    const x=front-i*pitch
    const y=base+.42+rise*i
    // The front row owns its seat contacts. Do not enclose it in
    // the riser volume or standing up will trap the player.
    if(i) b.contacts.box(x,middle,pitch,south-north,0,base-.18,y)
    for (const [z0,z1] of sections) {
      const z=(z0+z1)/2
      if(!i) b.bench(x,z,y,z1-z0,.315,Math.PI/2)
      b.box(x,y-.032,z,.276,.064,z1-z0,plank)
      for(const u of [z0+.21,z-.05,z1-.21]){
        const foot=i ? y-.429 : ground(x,u)-.056, top=y-.054
        // Angle stock has two flanges. Keep both in the simplified
        // batch so the long planks still have supports from the field.
        const l=x-.056, r=x+.056, v=u+.029
        b.quad([l,foot,u],[l,top,u],[r,top,u],[r,foot,u],rail)
        b.quad([r,foot,v],[r,top,v],[r,top,u-.029],[r,foot,u-.029],rail,.86)
      }
    }
    const top=base+.012+i*rise
    if(i){
      // A separate foot plank ahead of each seat. No riser closes the bank.
      b.box(x+.22,top-.025,middle,.26,.05,south-north,zinc)
      b.fine(()=>{
        for(const [z0,z1] of sections)
          for(const u of [z0+.21,(z0+z1)/2-.05,z1-.21])
            b.box(x+.12,top-.066,u+.0145,.3,.032,.05,rail)
      })
    }
  }
  // Taper the supports to follow the bleachers, leaving the slatted
  // sightlines between seats visible from underneath and from behind.
  for (const z of [north+.08,aisle-.57,aisle+.57,south-.08]){
    for(const i of [2,4,6]){
      const x=front-pitch*i, bottom=ground(x,z)-.12
      const y=base+rise*i-.056
      b.beam(x,(y+bottom)/2,z,.068,y-bottom,.068,rail)
    }
    b.box(front-2.23,base+.573,z,3.25,.069,.083,zinc,0,-Math.atan2(rise,pitch))
  }
  guards(b,ground)
  centreRail(b,base,.35,2.34)
  centreRail(b,base,3.35,5.47)
}
