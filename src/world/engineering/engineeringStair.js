import { overhead, engineeringPlan } from '../../gameplay/northLevels'
import { engineeringDoors } from './engineeringDoor'
import { centerDeck } from './engineeringPlan'

const steel='#393837', paving='#beb9ad', tread='#aba497'
const {wall,mid,width,foot,turn,end,link,run,lowerCount,soffit}=engineeringPlan
const left=mid-width, right=mid+width

// At 321.5 s in the Holliston film the path leads beneath a return
// flight. The B23 landings are near 3.95 and 5.84 m. Twelve equal rises
// per run, section sizes and the thickness of the steelwork are estimates.
// Align the turn and the beginning of the passage to 1/8 m survey cells.
export function engineeringStair(b,g){
  const base=g(200,-190), upper=[], lower=[], guards=[]
  const box=(x,v,z,w,h,d,t=steel,pitch=0)=>b.box(x,base+v,z,w,h,d,t,0,0,pitch)
  function guard(x,z,w,d,bottom,top){
    b.contacts?.box(x,z,w,d,0,base+bottom,base+top)
    if(top>2.66)guards.push([x,z,w/2,d/2,bottom,top])
  }
  function plate(x,y,z,w,d,h,upperLevel,tint){
    const rect={x,z,y,w:w/2,d:d/2}
    if(upperLevel){
      upper.push({...rect,tier:1})
      box(x,y-h/2,z,w,h,d,tint)
      b.contacts?.box(x,z,w,d,0,base+y-h,base+y,overhead)
    }else{
      lower.push(rect)
      b.tread(x,base+y-h/2,z,w,h,d,tint)
    }
  }
  function fence(x,y,z,w,d,n,bottom=y-.16){
    for(const v of [.23,1.04])box(x,y+v,z,w||.049,.05,d||.049)
    for(let i=0;i<=n;i++)
      box(x+w*(i/n-.5),y+.51,z+d*(i/n-.5),.034,1.066,.034)
    guard(x,z,w||.065,d||.065,bottom,y+1.071)
  }
  for(const side of [-1,1]){
    const x=mid+side*width/2, start=side<0?foot:turn, bottom=side<0?0:2
    for(let i=0;i<12;i++){
      const z=start+side*(i+.5)*run, y=bottom+(i+1)/6
      // Keep four low treads in the surface below the high return. Only
      // the remaining steps are high enough for a visitor to pass under.
      plate(x,y,z,width,run,.098,side>0&&i>=lowerCount,tread)
      for(const edge of [-1,1]){
        const u=x+edge*(width/2-.049)
        box(u,y+.444,z,.035,1.04,.035)
        guard(u,z,.075,run,side<0?-.04:y-.27,y+1.06)
      }
    }
    for(const edge of [-1,1]){
      const u=x+edge*(width/2-.049)
      const z=(foot+turn)/2, angle=-side*Math.atan2(2,3)
      // Span the full tread ends and meet the horizontal rail at the turn.
      const edgeX=x+edge*(width/2-.013)
      box(edgeX,bottom+1.032,z,.101,.249,Math.sqrt(13),steel,angle)
      box(u,bottom+2.04,z,.054,.059,Math.sqrt(13)+.032,steel,angle)
      box(u,2.52,turn,.054,1.078,.054)
    }
  }
  const back=(end+turn)/2, front=(link+foot)/2
  plate(mid,2,back,2*width,turn-end,.19,false,paving)
  // Carry the two slab ends into the recessed wall.
  box(199.739,1.905,back,.272,.19,turn-end,paving)
  box(203.60,1.855,back,.079,.295,turn-end,steel)
  box(203.60,3.879,front,.079,.287,link-foot,steel)
  fence(mid,2,end+.04,2*width-.09,0,18,0)
  for(const x of [left+.045,right-.045])
    fence(x,2,back,0,turn-end-.04,10,0)
  plate((wall+right)/2,4,front,right-wall,link-foot,.17,true,paving)
  fence(right-.043,4,front,0,link-foot-.06,11)
  fence(mid-width/2,4,foot+.04,width-.08,0,9)
  // A horizontal underside projects across the notch in the GIS outline.
  const depth=link-end, cap=centerDeck-base
  box(201.73,cap-soffit/2,(link+end)/2,4.26,soffit,depth,'#e4cfad')
  box(203.89,cap-.24,(link+end)/2,.079,.48,depth,'#f3ede0')
  b.contacts?.box(201.73,(link+end)/2,4.26,depth,0,centerDeck-soffit,centerDeck)
  b.contacts?.box(203.89,(link+end)/2,.079,depth,0,centerDeck-.48,centerDeck)
  // The arrival mask covers the ground. Upper bicycles check wheel
  // clearance against these two reveals independently of the pavement.
  guards.push([199.56,(link+end)/2,.05,depth/2,0,cap],
    [201.73,link+.05,2.13,.05,0,cap])
  engineeringDoors(b,base)
  if(b.steps)b.steps.engineeringDeck={base,upper,lower,guards,minimum:2.75}
}

// Follow the mapped 2 m path and the measured grade. A sloping curb
// follows each side, leaving both the sidewalk and the turn clear.
export function engineeringWalk(b,g){
  const l=206.7, r=215.33, n=5
  for(const side of [-1,1]){
    const z=-189.34+side*.932
    for(let i=0;i<=n;i++){
      const x=l+(r-l)*i/n, y=g(x,z)
      b.cyl(x,y+.48,z,.026,.98,steel)
      if(i===n)break
      const next=l+(r-l)*(i+1)/n, h=g(next,z)
      const slope=Math.atan2(h-y,next-x), length=Math.hypot(h-y,next-x)
      for(const [v,H,d,c] of [[-.028,.266,.127,paving],[.435,.035,.035,steel],[.955,.052,.052,steel]])
        b.box((x+next)/2,(y+h)/2+v,z,length+.013,H,d,c,0,slope)
      b.contacts?.box((x+next)/2,z,next-x,.118,0,Math.min(y,h)-.13,Math.max(y,h)+.98)
    }
  }

  // Short east-facing slat bench, south of the rail.
  const x=209.01, z=-186.035, y=g(x,z)
  for(const s of [-1,1]){
    b.box(x,y+.19,z+s*.66,.39,.47,.085,steel)
    b.box(x-.217,y+.54,z+s*.66,.046,.72,.061,steel)
  }
  for(let j=0;j<5;j++)b.box(x-.174+j*.087,y+.428,z,.079,.054,1.71,'#896749')
  for(let j=0;j<3;j++)b.box(x-.185,y+.622+j*.106,z,.042,.09,1.71,'#896749')
  b.bench?.(x,z,y+.455,1.71,.435,Math.PI/2)
  const u=210.5,v=-183.92,foot=g(u,v)
  for(const s of [-1,1])b.box(u,foot+.432,v+s*.862,.086,1.11,.087,'#3b2a23')
  b.box(u,foot+.702,v,.124,.589,1.83,'#51382f')
  b.box(u+.07,foot+.724,v,.022,.016,1.71,'#bba99a')
  b.contacts?.box(u,v,.152,1.83,0,foot-.12,foot+1)
}
