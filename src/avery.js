import { garage, drivewayBarrier } from './averyDrive'

// Facilities traces the roofs. The southern arcade and the low cross-court
// connector are open underneath. Join the two courts at the covered fence.
export function openAvery(o) {
  if(o.holes.length!==2) return
  const [north,south]=o.holes
  // End the narrow north return at the wall instead of projecting past it.
  o.p=[[164,-342.18],...o.p.slice(1,10),[132.04,-277.6],...south.slice(4),
    [148.71,-300.05],...north.slice(24),...north.slice(0,24),
    [168.51,-300.07],...south.slice(0,4),[200.68,-277.64],...o.p.slice(20,-2)]
  o.holes=[]
}

// North courtyard opening, between the two inside corners in openAvery.
const fence = { left:159.38, right:168.51, z:-300.05 }
const start=141.8, bays=13, pitch=55.6/bays, radius=pitch/2-.46
// The courtyard ends at x=171.86 on the Facilities trace. East of there
// the glazed wall itself backs the walk, with no second arcade over it.
const street={z:-273.52,bays}, court={z:-277.28,bays:7}
const arcadeRows=[street,court]
const ends=[138.9,200.3]
const towerPeak=10.97
const iron='#292627', plaster='#f4ede0'
export function averyBarrier(x,z,h,pad){
  if(drivewayBarrier(x,z,h,pad))return true
  if(x<135||x>204||z<-301||z>-271) return false
  if(z<-294){
    if(x<146||x>169) return false
    if(h>=3.3) return false // the sloped soffit has its own overhead contacts
    return Math.abs(z-fence.z)<.05+pad && x>=fence.left-pad && x<=fence.right+pad
  }
  if(z<-278-pad || z>-272+pad) return false
  for(const a of ends) if(Math.abs(x-a)<2.95+pad){
    if(h>=3.25) return h<(a===ends[1]?towerPeak:6.25)
    if(Math.abs(x-a)>1.62-pad && Math.abs(z+275)>1.72-pad) return true
  }
  if(x<start||x>197.4) return false
  if(h>=4.4) return h<4.93
  const offset=(x-start)%pitch-pitch/2
  return arcadeRows.some(row=>Math.abs(z-row.z)<.37+pad && x<=start+row.bays*pitch+.46+pad) &&
    (Math.abs(offset)+pad)**2+Math.max(0,h-2.25)**2>=radius**2
}

// Caltech Filming's April 2025 Avery arcade photo shows a flush plaster
// face. Use the collision radius for both edges of the shaded underside.
function plainArch(b,x,y,z){
  const top=([u,,v])=>[u,y+4.4,v]
  let front,back
  for(let i=0;i<=24;i++){
    const angle=Math.PI*i/24
    const u=x-radius*Math.cos(angle), h=y+2.25+radius*Math.sin(angle)
    const a=[u,h,z+.37], c=[u,h,z-.37]
    if(i){
      b.quad(front,a,top(a),top(front),plaster)
      b.quad(c,back,top(back),top(c),plaster)
      b.quad(front,back,c,a,'#ddcbb2')
    }
    front=a
    back=c
  }
}

// Lantern and channel dimensions are estimates. The glass and grille sit
// within the post, away from the walking and riding clearance envelope.
function pier(box,x,z,lit){
  box(x,-.11,z,.92,1.1,.74)
  box(x,3.335,z,.92,2.13,.74)
  // A single back behind the recesses keeps the pier closed when the
  // distant mesh drops the sides of thin horizontal strips.
  box(x,1.355,z,.88,1.85,.59,'#e6d9c4')
  if(!lit){
    box(x,1.355,z,.92,1.75,.74)
    return
  }
  for(const s of [-1,1]) box(x+s*.28,1.355,z,.36,1.75,.74)
  const inward=Math.sign(-275.4-z)
  box(x,1.97,z+inward*.314,.182,.454,.046,iron)
  box(x,1.97,z+inward*.344,.137,.402,.014,'#f7efd9')
  for(const h of [1.85,2.09]) box(x,h,z+inward*.357,.146,.017,.012,iron)
  box(x,1.97,z+inward*.356,.012,.407,.01,iron)
}

export function avery(b,ground,sign){
  garage(b)
  const y=ground(159,-274)
  const box=(x,v,z,w,h,d,c=plaster)=>b.box(x,y+v,z,w,h,d,c)
  box(169.6,4.65,-275.4,55.6,.5,4.8)
  box(169.6,4.93,-275.4,55.7,.075,4.88,'#695446')
  for(const row of arcadeRows) for(let i=0;i<=row.bays;i++){
    const x=start+i*pitch
    pier(box,x,row.z,i>0 && i<bays)
    if(i<row.bays) plainArch(b,x+pitch/2,y,row.z)
  }
  // The transverse beams meet the courtyard piers or continue to the wall.
  for(let i=1;i<bays;i++){
    const x=start+i*pitch
    const from=street.z-.37, to=i<=court.bays?court.z+.37:-277.64
    const z=(from+to)/2, depth=from-to
    box(x,4.315,z,.23,.17,depth,'#e9dcc7')
    b.steps?.solids?.box(x,z,.23,depth,0,y+4.23,y+4.4)
  }
  // Three open faces at each end, with recessed lettering over the walk.
  for(const x of ends){
    for(const s of [-1,1]) for(const t of [-1,1])
      box(x+s*2.26,1.4,-275+t*2.3,1.28,3.8,1.16)
    box(x,4.43,-275,5.8,2.26,5.76)
    box(x,3.59,-272.1,3.26,.52,.09,'#c9b9a1')
    for(const v of [3.29,3.9]) box(x,v,-272.04,3.42,.095,.22)
    sign(x,-272.035,y-ground(x,-272.035)+3.59,3.11,'AVERY HOUSE',0,'#c9b9a1','#786552',.47)
    if(x===ends[1]){
      cornerTower(b,x,y)
      continue
    }
    for(const s of [-1,1])
      b.box(x+s*1.45,y+5.9,-275,3.13,.14,6.02,'#805140',0,-s*.26)
    for(const z of [-272.12,-277.88]){
      const a=[x-2.9,y+5.55,z], c=[x+2.9,y+5.55,z], peak=[x,y+6.28,z]
      b.quad(a,c,peak,peak,plaster)
    }
    for(let i=0;i<24;i++){
      b.box(x,y+5,-272.08,.93,.068,.11,'#d2c5b0',0,i*Math.PI/24)
      b.box(x,y+5,-272,.68,.05,.08,'#38434c',0,i*Math.PI/24)
    }
  }
  courtCovers(b,ground)
  const {left,right,z}=fence
  const mid=(left+right)/2, width=right-left
  const floor=ground(mid,z)-y
  for(const v of [.2,2.65,3.06]) box(mid,floor+v,z,width,.075,.09,iron)
  const bars=Math.ceil(width/.15)
  for(let i=0;i<=bars;i++) box(left+i*width/bars,floor+1.41,z,.04,3.4,.04,iron)
}

// LA B23 samples fall from 7.65 to 7.2 m along the west gallery, and
// from 8.25 to 7.2 m over the north one. Keep the posts under the tiles.
function courtCovers(b,ground) {
  const clay = '#974d39', lip = '#723c31'
  const solids = b.steps?.solids
  function pier(x,z,head) {
    const foot = ground(x,z)-.24
    b.box(x,(foot+head)/2,z,.32,head-foot,.34,plaster)
    b.box(x,head-.11,z,.436,.184,.44,'#e9d8bf')
    solids?.box(x,z,.32,.34,0,foot,head)
  }
  for (const west of [false,true]) {
    const x = west ? 147.09 : 158.65
    const z = west ? -285.83 : -297.85
    const span = west ? 16.36 : 19.91
    const depth = west ? 1.82 : 4.54
    const tilt = west ? .47 : 1.08
    const yaw = west ? Math.PI/2 : 0
    const pitch = Math.atan2(tilt,depth)
    const start = 7.18
    const center = start + tilt/2
    const along = Math.hypot(tilt,depth)
    b.box(x,center,z,span,.12,along,clay,yaw,0,pitch)
    b.box(x,center-.124,z,span,.158,along-.05,plaster,yaw,0,pitch)
    const out = depth/2
    b.box(x+(west?out:0),start-.02,z+(west?0:out),span+.033,.115,.103,lip,yaw)
    b.box(x+(west?out-.24:0),start-.216,z+(west?0:out-.24),span,.185,.273,plaster,yaw)
    // Subdivide the overhead contact only in the direction of the fall.
    const slices = west ? 5 : 11
    for (let i=0; i<slices; i++) {
      const f = (i+.5)/slices, v = (.5-f)*depth
      const h = start + f*tilt
      solids?.box(x+(west?v:0),z+(west?0:v),span,depth/slices,yaw,
        h-(i ? .27 : .37),h+.125)
    }
  }
  for (const z of [-278.06,-281.58,-285.87,-289.95,-293.6]) pier(147.62,z,6.925)
  for (const x of [148.98,151.7,157.2,162.8,168.3]) pier(x,-295.91,6.925)
}

// The southeast corner overlooks Moore Walk. The west end has the lower
// gable and round vent. LA B23 puts the east cap near 247 m absolute.
function cornerTower(b,x,y){
  const eave=10.16, trim='#d6c6ad', sash='#384a43'
  b.box(x,y+(eave+5.54)/2,-275,5.8,eave-5.54,5.76,plaster)
  b.box(x,y+4.43,-275,5.94,.14,5.94,trim)
  for(let i=0;i<4;i++){
    const angle=i*Math.PI/2, c=Math.cos(angle),s=Math.sin(angle)
    function panel(u,h,w,H,d,color){
      const r=2.905+d
      b.box(x+u*c+r*s,y+h,-275+r*c-u*s,w,H,.08,color,angle)
    }
    for(const u of [-2.04,0,2.04]){
      const h=u===0?3.97:1.16, bottom=9.84-h
      panel(u,bottom+h/2,1.37,h,.052,sash)
      for(const side of [-1,1]){
        panel(u+side*.31,bottom+h/2,.558,h-.12,.102,'#405253')
        panel(u+side*.698,bottom+h/2,.093,h+.18,.145,trim)
      }
      panel(u,bottom-.066,1.62,.137,.17,trim)
      if(!u)panel(u,8.62,1.33,.088,.154,sash)
    }
    const corner=t=>[x+t*c+3.25*s,y+eave,-275+3.25*c-t*s]
    const peak=[x,y+towerPeak,-275]
    b.quad(corner(-3.25),corner(3.25),peak,peak,'#a35838',.81)
  }
  b.box(x,y+eave-.086,-275,6.51,.178,6.51,'#533c30')
  b.box(x,y+eave-.236,-275,6.15,.129,6.15,trim)
}
