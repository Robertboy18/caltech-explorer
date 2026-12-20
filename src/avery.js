import { garage, drivewayBarrier } from './averyDrive'
import { arch } from './labCourt'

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
const pitch=55.6/13
// Mirror the Moore Walk arcade about the center of the covered walk.
const arcadeRows=[-273.52,-277.28]
const ends=[138.9,200.3]
const towerPeak=10.97
const iron='#292627', plaster='#f4ede0'
export function averyBarrier(x,z,h,pad){
  if(drivewayBarrier(x,z,h,pad))return true
  if(x<135||x>204||z<-301||z>-271) return false
  if(z<-294){
    if(x<146||x>169) return false
    if(h>=3.3) return h<3.86 && z>=-300.1 && z<=-295.6
    return Math.abs(z-fence.z)<.05+pad && x>=fence.left-pad && x<=fence.right+pad
  }
  if(z<-278-pad || z>-272+pad) return false
  for(const a of ends) if(Math.abs(x-a)<2.95+pad){
    if(h>=3.25) return h<(a===ends[1]?towerPeak:6.25)
    if(Math.abs(x-a)>1.62-pad && Math.abs(z+275)>1.72-pad) return true
  }
  if(x<141.8||x>197.4) return false
  if(h>=4.4) return h<4.93
  const offset=(x-141.8)%pitch-pitch/2
  return arcadeRows.some(row=>Math.abs(z-row)<.37+pad) &&
    (Math.abs(offset)+pad)**2+Math.max(0,h-2.25)**2>=(pitch/2-.46)**2
}

export function avery(b,ground,sign){
  garage(b)
  const y=ground(159,-274)
  const box=(x,v,z,w,h,d,c=plaster)=>b.box(x,y+v,z,w,h,d,c)
  box(169.6,4.65,-275.4,55.6,.5,4.8)
  box(169.6,4.93,-275.4,55.7,.075,4.88,'#695446')
  for(const z of arcadeRows) for(let i=0;i<=13;i++){
    const outward = Math.sign(z+275.4)
    const x=141.8+i*pitch
    box(x,1.87,z,.92,5.06,.74)
    for(const v of [.46,2.25]) box(x,v,z,1,.075,.82,'#cbbda9')
    if(i<13) arch(b,(a,v,d)=>[a,y+v,z+outward*(.37+d)],x+pitch/2,2.25,pitch/2-.46,y+4.4,.74)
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
  const base=ground(157,-296)-y
  box(157.5,base+3.55,-297.85,22,.5,4.5)
  box(157.5,base+3.84,-297.85,22.1,.095,4.58,'#81503b')
  for(const x of [148.8,151.7,157.2,162.8,168.3])
    box(x,base+1.4,-296,.38,3.85,.44)
  const {left,right,z}=fence
  const mid=(left+right)/2, width=right-left
  const floor=ground(mid,z)-y
  for(const v of [.2,2.65,3.06]) box(mid,floor+v,z,width,.075,.09,iron)
  const bars=Math.ceil(width/.15)
  for(let i=0;i<=bars;i++) box(left+i*width/bars,floor+1.41,z,.04,3.4,.04,iron)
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
