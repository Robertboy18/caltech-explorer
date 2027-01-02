import { gatesWest } from '../gates/gatesStairs'
export { gatesWest }
import { flightBridge as bridge, gatesApproach, labProjections } from './flightLabPlan'
import { hedge } from '../grounds/walkDetails'
import { karmanEntry, karmanUpper } from './karman'
import { spaldingWest, spaldingWestFace } from '../spalding/spaldingDoors'

const cream='#ede5da', trim='#d6c9b7', steel='#29272a', silver='#cbcaca'
const sides=[-1,1]

// Main Guggenheim door, after the Caltech Student Tour at 0:44. All sizes are estimates.
const bronze='#3a3028', rail='#4b3e31', recess='#2a231e', hollow='#11100f'
function bronzeLeaf(c,plane,box){
  for(const s of sides)box(c+s*.4425,1.32,.07,2.6,.248,.034,rail)
  for(const [v,H] of [[.12,.22],[1.66,.11],[2.52,.16]])box(c,v,.825,H,.246,.034,rail)
  // Three broad relief panels, stacked, with a rail between each.
  for(const v of [.645,1.125])plane(c-.38,v,.76,.05,.26,rail)
  for(const v of [.23,.71,1.19])plane(c-.38,v,.76,.4,.237,recess)
  box(c,.92,.035,.09,.251,.03,'#8d7950')
  // Small square pierced grille.
  plane(c-.2,1.92,.4,.4,.237,hollow)
  for(const s of [-1,0,1]){
    plane(c+s*.1-.011,1.92,.022,.4,.248,rail)
    plane(c-.2,2.109+s*.1,.4,.022,.25,rail)
  }
  for(const x of [c-.24,c+.2])plane(x,1.88,.04,.48,.258,rail)
  for(const v of [1.88,2.32])plane(c-.2,v,.4,.04,.258,rail)
}

// Nose-on biplane in shallow relief on a stone shoulder.
function biplane(x,plane,box){
  box(x,2.12,.42,.34,.1,.2,trim)
  plane(x-.18,2.165,.36,.032,.204,cream)
  plane(x-.15,2.055,.3,.028,.204,cream)
  for(const s of sides)plane(x+s*.1-.008,2.083,.016,.082,.203,cream)
  box(x,2.12,.085,.09,.213,.03,cream)
  plane(x-.007,2.025,.014,.19,.232,'#a99c8a')
}

function cageLantern(x,plane,box){
  plane(x-.045,2.51,.09,.19,.012,steel)
  box(x,2.62,.035,.035,.1,.22,steel)
  plane(x-.015,2.455,.03,.165,.212,steel)
  box(x,2.42,.27,.07,.2,.22,steel)
  box(x,2.22,.13,.3,.2,.12,'#d9ad60')
  box(x,2.22,.17,.26,.2,.08,'#c99a4e')
  box(x,2.02,.23,.06,.2,.2,steel)
  for(const s of sides)plane(x+s*.095-.01,2.045,.02,.345,.29,steel)
  plane(x-.085,2.21,.17,.018,.291,steel)
  plane(x-.025,1.91,.05,.085,.24,steel)
}

function guggenheimDoor(u,plane,box){
  box(u,1.32,1.95,2.64,.2,.07,bronze)
  plane(u-.006,0,.012,2.64,.237,hollow)
  for(const s of sides){
    bronzeLeaf(u+s*.4875,plane,box)
    box(u+s*1.08,1.34,.22,2.68,.09,.21,trim)
    plane(u+s*1.02-.012,0,.024,2.63,.198,'#b9ab98')
    biplane(u+s*1.19,plane,box)
    cageLantern(u+s*1.645,plane,box)
  }
  // Angular fluted lintel under a plain cap.
  box(u,2.72,2.45,.18,.09,.22,trim)
  for(let k=0;k<13;k++)plane(u-1.19+k*.195,k%2?2.65:2.68,.04,.11,.202,'#a99c8a')
  box(u,2.855,2.73,.11,.17,.36,cream)
  box(u,3.31,2.47,.81,.102,.207,trim)
  box(u,3.742,2.63,.084,.148,.282,cream)
}

// Firestone's north portal, estimated from the QTBy8gjLvgM view at 13:42.
// A solid lower surround, 1.32 m proud of the wall, stops below the second-floor sills.
function firestonePorch(u,box){
  for(const s of sides)box(u+s*2.38,1.42,1.04,4.04,.64,1.36,cream)
  box(u,3.93,5.8,.98,.64,1.36,cream)
  for(const k of [-1,0,1]){
    box(u+k*1.15,3.43,.2,.03,.76,.2,silver)
    box(u+k*1.15,3.41,.13,.02,.76,.13,'#fff3d4')
  }
}

// Round alarm bell, built from chords because a wall face only draws boxes.
function alarmBell(u,v,box){
  const radius=.13,rows=7,H=2*radius/rows
  for(let j=0;j<rows;j++){
    const rise=(j-(rows-1)/2)*H
    box(u,v+rise,2*Math.sqrt(radius**2-rise**2),H,.04,.1,'#b3262a')
  }
  box(u,v,.06,.06,.1,.03,'#7f1c1f')
}

// Gates–Thomas, south entrance. The olive walk film shows a continuous
// reveal, a glazed pair with side lights, and a banded pendant hanging
// clear of the lettering. Depth, band spacing and proportions are fitted.
function gatesThreshold(u,plane,box,cylinder) {
  // Long jambs under the upper window. Continue the stone into the reveal.
  box(u,3.92,2.2,7.48,-.543,.046,'#c8b89e')
  for(const s of sides) {
    box(u+1.2*s,2.46,.2,4.25,-.239,.55,trim)
    box(u+1.2*s,6,.2,3.3,-.239,.55,trim)
  }
  box(u,7.61,2.21,.159,-.05,.91,'#c8bba7')
  box(u,2.1,2.22,2.64,-.478,.077,'#302322')
  plane(u-1.092,.79,2.184,2.621,-.434,'#332e32')
  // Dark framing surrounds two glazed doors and narrow fixed side lights.
  function glass(center,bottom,width,height,n,m,room) {
    plane(center-width/2,bottom,width,height,-.427,'#333842',.83,room)
    for(let k=1;k<n;k++)
      plane(center-width/2+k*width/n-.012,bottom,.024,height,-.42,steel)
    for(let k=1;k<m;k++)
      plane(center-width/2,bottom+k*height/m-.013,width,.026,-.417,steel)
  }
  // A pair of full mullions continues past the leaf heads. The six
  // central panes are independent of the two fixed lights either side.
  // Treat the whole vestibule as one space after dark.
  const lobby=.146
  glass(u,2.852,1.44,.504,6,2,lobby)
  for(const s of sides){
    const leaf=u+s*.363
    glass(leaf,1.56,.518,1.012,2,4,lobby)
    glass(u+s*.914,1.02,.229,1.76,1,6,lobby)
    glass(u+s*.914,2.852,.229,.504,1,2,lobby)
    box(u+s*.757,2.094,.052,2.61,-.402,.077,steel)
    box(u+s*.555,2.7,.37,.052,-.411,.038,steel)
    // Dark painted rails and sunken panels, with a sliver of light
    // caught on the lower bevel. Keep them behind the pulls.
    box(leaf,1.232,.503,.396,-.42,.031,'#262327')
    for (const e of sides) {
      box(leaf,1.232+e*.205,.535,.022,-.402,.051,e>0?'#211e21':'#4b4341')
      box(leaf+e*.26,1.232,.014,.388,-.407,.042,'#373239')
    }
    box(u+s*.073,1.803,.033,.359,-.369,.063,rail)
  }
  const head=2.816, edge=head-.057/2, toe=.789
  box(u,(toe+edge)/2,.024,edge-toe,-.41,.057,hollow)
  box(u,head,2.17,.057,-.407,.051,steel)
  box(u,3.457,2.178,.047,-.429,.128,'#ac9b84')
  // A small square wall plate, with no invented text.
  box(u-1.51,2.2,.203,.215,.046,.11,bronze)

  plane(u-1.1,4.5,2.2,3,-.512,recess)
  box(u,6,2.04,2.89,-.472,.06,'#a99b87')
  box(u,5.985,2.037,2.01,-.444,.029,steel)
  glass(u,5.045,1.926,1.88,7,6)
  box(u,4.952,2.2,.079,-.42,.183,trim)
  // The inscription and the strip below the sill share one inset panel.
  plane(u-1.02,3.48,2.04,1.443,-.436,'#d7c6ab')

  // Keep a box envelope for planar surveys. In the live batch even the
  // underside of the hanging light is visible from the stair head.
  const turn = cylinder ?? ((u,v,w,h,d,color)=>box(u,v,w,h,d,w,color))
  const y=5.044
  const top=7.532, bottom=y+.6
  turn(u,(top+bottom)/2,.024,top-bottom,.315,bronze)
  turn(u,y,.288,1.211,.315,'#fff3d4')
  for(const s of sides){
    turn(u,y+s*.619,.32,s>0 ? .062 : .056,.315,bronze)
    box(u+s*.148,y,.022,1.205,.315,.037,bronze)
  }
  turn(u,y-.642,.259,.016,.315,'#fff3d4')
  for(let i=-3;i<=3;i++)turn(u,y+i*.148,.32,.022,.315,rail)
}

// Secondary south door, centred on its stair instead of the window bay above.
const gatesSecondary={bay:14,u:54.935,floor:.11,width:1.64}

function gatesWestWall(L,h,floor,plane){
  const {u,mouth,height}=gatesWest,left=u-mouth/2,right=u+mouth/2
  plane(0,-4,left,h+4,0,cream)
  plane(right,-4,L-right,h+4,0,cream)
  plane(left,floor+height,mouth,h-floor-height,0,cream)
  plane(left,-4,mouth,floor+4,0,cream)
}

// Frosted cylinder in a black cage, with a short rod above and below.
function bandedSconce(x,v,box){
  box(x,v,.07,.3,.02,.04,steel)
  box(x,v,.03,.03,.06,.1,steel)
  for(const [w,d] of [[.17,.07],[.13,.13],[.07,.17]])box(x,v,w,.42,.16,d,'#fff3d4')
  for(const t of [-.21,-.07,.07,.21])box(x,v+t,.2,.022,.16,.2,steel)
  for(const s of sides){
    box(x+s*.06,v,.014,.42,.255,.014,steel)
    box(x,v+s*.3,.035,.17,.16,.035,steel)
  }
}

// Silver glazed door for the pond side. Members abut without crossing.
// w and H are the leaf opening. The frame adds 10 cm at each jamb and the head.
function pondDoor(u,sill,w,H,leaves,plane,box){
  const leaf=w/leaves,v=sill+H/2
  plane(u-w/2,sill,w,H,.05,'#333842')
  for(const s of sides)box(u+s*(w/2+.05),v,.1,H,.06,.12,silver)
  box(u,sill+H+.05,w+.2,.1,.06,.12,silver)
  for(let k=0;k<leaves;k++){
    const c=u+(k-(leaves-1)/2)*leaf,latch=k?-1:1
    for(const s of sides)box(c+s*(leaf/2-.04),v,.07,H,.07,.06,silver)
    box(c,sill+.11,leaf-.15,.22,.07,.06,silver)
    box(c,sill+H-.05,leaf-.15,.1,.07,.06,silver)
    box(c+latch*(leaf/2-.04),sill+1.05,.035,.36,.12,.04,steel)
  }
}

// Building 046 pond front. Axes come from the field notes. Window heights are estimates.
const pondSill=-.93, pondLamp=pondSill+1.95
function pondFront(i,h,light,plane,box){
  // Keep the upper rows, but clear the door head on a lower wall.
  const first=Math.max(i ? 3.89 : 2.9,Math.min(5.9,h-1.9))
  if(i){
    karmanEntry(pondSill,plane,box)
    karmanUpper(h,first,light,box,cream)
    return
  }
  for(const u of [5.05,8.23,11.51,14.51])
    for(let v=first;v<h-1;v+=3.85)light(u,v,1.12,1.91,2,2)
  for(const u of [5.05,8.23,11.51]){
    light(u,.62,1.12,1.3,2,1)
    for(const s of sides)box(u,.62+s*.5,1.12,.03,.15,.03,steel)
    for(let k=0;k<6;k++)plane(u+(k-2.5)*.2-.011,-.03,.022,1.3,.17,steel)
  }
  box(14.57,pondSill+1.319,.754,.419,.034,.066,'#604b38')
  for(let j=0;j<8;j++) plane(14.247,pondSill+1.165+j*.043,.649-j%3*.052,.012,.069,'#a08565')
  bandedSconce(14.24,pondLamp,box)
}

function gatesWestPortal(floor,plane,box){
  const {u,clear,mouth,height,head,cap}=gatesWest,top=floor+height,steps=4
  // Small dark plaque below the north lamp. Its text is unresolved.
  box(u-1.82,floor+1.17,.31,.16,.014,.036,bronze)
  plane(u-1.94,floor+1.18,.24,.024,.035,'#c3b394')
  box(u,floor+height/2,clear+.04,height,-.47,.05,hollow)
  box(u,floor-.03,mouth,.06,-.2275,.445,trim)
  box(u,top+.04,mouth,.08,-.2325,.435,cream)
  // Splay each deep reveal in narrow steps.
  for(const s of sides)for(let k=0;k<steps;k++){
    const w=(k+1)*(mouth-clear)/2/steps
    box(u+s*(mouth-w)/2,floor+height/2,w,height,-.11*(k+.5),.11,cream)
  }
  for(const s of sides){
    const leaf=u+s*.545
    box(leaf,floor+1.105,1.07,2.19,-.42,.05,steel)
    plane(leaf-.41,floor+.3,.82,1.78,-.39,'#333842')
    box(u+s*.09,floor+1.08,.035,.42,-.355,.05,rail)
    plane(u+s*.52-.49,floor+2.28,.98,.4,-.39,'#333842')
    bandedSconce(u+s*1.83,floor+1.95,box)
  }
  box(u,floor+2.48,clear,.54,-.42,.05,steel)
  box(u,top+head/2,2.9,head,.09,.21,cream)
  box(u,top+head+cap/2,3.02,cap,.13,.28,trim)
}

function gatesWestFace(L,floor,light,plane,box){
  const {u,mouth}=gatesWest
  // The lowest sill rests on the belt, so that window sits 11.5 cm higher.
  for(const v of [3.075,6.32,9.72])light(3.45,v,2.35,2.2,6,5,steel,.09)
  for(const v of [6.32,9.72])light(u,v,1.02,2.2,3,5,steel,.09)
  for(const [a,b] of [[0,u-mouth/2],[u+mouth/2,L]])box((a+b)/2,1.9,b-a,.1,.05,.12,cream)
  gatesWestPortal(floor,plane,box)
}

// Bay dimensions and reveals are visual estimates from the Olive Walk views.
// u increases to the right when looking straight at each wall.
export function oliveLabFace(o,i,L,plane,box,cylinder){
  const {code}=o
  if(!['044','045','050','041','046'].includes(code))return false
  if(code==='041' && (i===0||i===5))return false
  const rear=code==='045'&&i>=5&&i<=13
  const field=o.lab?.fields[rear?(i<=10?1:2):0]
  const h=field?field.deck-o.base:o.h
  const west=code==='044'&&i===gatesWest.edge, westFloor=gatesWest.floorY-o.base
  const spalding=code==='041'&&i===spaldingWest.edge
  if(west)gatesWestWall(L,h,westFloor,plane)
  else if(code==='044' && !i){
    const center=5.5*L/Math.round(L/3.73)
    plane(0,-4,center-1.2,h+4,0,cream)
    // Carry the north wall of the walk up and over both inset pairs.
    const { u, floor, width } = gatesSecondary
    const left=u-width/2, right=u+width/2
    plane(center+1.2,-4,left-center-1.2,h+4,0,cream)
    plane(right,-4,L-right,h+4,0,cream)
    plane(left,floor+2.64,width,h-floor-2.64,0,cream)
    plane(left,-4,width,floor+4,0,cream)
    plane(center-1.2,7.64,2.4,h-7.64,0,cream)
    plane(center-1.2,-4,2.4,4.7,0,cream)
  }else if(!spalding)plane(0,-4,L,h+4,0,cream)
  if(!o.lab)box(L/2,h,L,.13,.015,.16,cream)

  function light(u,v,w,H,n=4,k=5,frame=steel,d=.045){
    // Keep the photographed depth at the front and bed the projecting
    // section into the plaster, including the deeper west window frames.
    const back=west ? .06 : 0
    box(u,v,w+.14,H+.14,d-back/2,.08+back,frame)
    plane(u-w/2,v-H/2,w,H,d+.044,Math.floor(u+v)%3?'#333842':'#494b4e')
    for(let j=1;j<n;j++){
      const a=j*2===n?.056:.025
      plane(u-w/2+j*w/n-a/2,v-H/2,a,H,d+.05,frame)
    }
    for(let j=1;j<k;j++)plane(u-w/2,v-H/2+j*H/k-.018,w,.036,d+.051,frame)
    box(u,v-H/2-.09,w+.23,.09,d+.035-back/2,.18+back,trim)
  }
  function portal(u,floor,w){
    // B95: deep stone returns, dark glazed pair and plaques. Keep the
    // bronze lettering over clear plaster, below the belt course.
    box(u,floor+1.36,w+.65,2.78,-.495,.05,trim)
    box(u-1.56,floor+1.38,.57,.3,.128,.04,'#527168')
    box(u-1.119,floor+1.45,.15,.19,.136,.04,steel)
    for(const s of sides) box(u+s*1.438,.945,1.236,1.73,.037,.092,'#e2d6c6')
    box(u,floor-.05,w,.1,-.23,.48,'#bfb5a8')
    box(u,floor+2.72,w+.78,.16,-.18,.61,cream)
    box(u,floor+1.32,w,2.64,-.435,.07,'#302322')
    for(const s of sides){
      const x=u+s*(w/2+.67)
      box(u+s*.91,floor+1.32,.18,2.64,-.185,.57,cream)
      light(u+s*w/4,floor+1.82,w*.40,1.38,3,3,steel,-.36)
      box(u+s*w/4,floor+.49,w*.39,.78,-.386,.046,'#46312b')
      box(u+s*.09,floor+1.06,.043,.32,-.31,.18,'#c19957')
      box(x,floor+2,.09,.76,.12,.23,steel)
      box(x,floor+2.12,.22,.41,.26,.21,'#bb9455')
      for(const t of sides)box(x,floor+2.12+t*.23,.27,.06,.26,.27,steel)
    }
  }

  if(rear){
    // One and two storeys respectively above the falling rear grade.
    const n=Math.floor(L/3.5)
    for(let j=0;j<n;j++){
      const u=(j+.5)*L/n
      light(u,.53,1.46,1.57)
      if(i>=11)light(u,4.46,1.46,1.57)
    }
  }else if(spalding){
    spaldingWestFace(o,L,h,plane,box)
  }else if(code==='041'){
    // Recessed buff strips in groups, keeping the photographed east and north elevations.
    const groups=Math.round(L/15)
    for(let g=0;g<groups;g++){
      const pitch=(L/groups-2)/6
      for(let j=0;j<6;j++){
        const u=(g+.5)*L/groups+(j-2.5)*pitch
        box(u,5.49,pitch-.38,11,.045,.08,'#c4ac97')
        for(const v of [1.56,5.31,9.06])light(u,v,pitch-.63,1.52,2,1,steel,.1)
        for(const s of sides)box(u+s*(pitch/2-.09),5.5,.18,11,.25,.55,cream)
      }
    }
  }else if(code==='050'&&i===1){
    // The tour shows a plain return with a red bell and an underpass light.
    alarmBell(.24,Math.min(2.96,2.06-o.base),box)
    box(4.69,2.96,.23,.28,.067,.17,steel)
    box(4.69,2.93,.145,.15,.16,.037,'#fff3d4')
  }else if(code==='045'&&i===15){
    // The opposite return is largely hidden by the screen. No projecting bays.
    return true
  }else if(code==='050'){
    const count=Math.round(L/6),pitch=L/Math.max(1,count)
    for(let j=0;j<count;j++){
      const u=pitch*(j+.5),entry=!i&&j===count-1
      for(const s of sides){
        const x=u+s*1.03
        box(x,6.61,1.47,12.76,.05,.08,'#c7bfb6')
        for(const v of [1.95,6.12,10.48]){
          if(entry&&v<2)continue
          light(x,v,1.29,1.89,1,2,silver,.11)
        }
        if(entry)box(u+s*2.38,h/2,1.02,h+.08,.33,.78,cream)
      }
      if(entry){
        box(u,h-.78,3.86,1.56,.19,.45,cream)
        firestonePorch(u,box)
        light(u,2.08,3.57,2.72,4,1,silver,.12)
        box(u,2.89,3.6,.059,.24,.07,silver)
        for(const s of sides)box(u+s*.11,1.78,.04,.47,.27,.08,silver)
      }
    }
  }else if(west){
    gatesWestFace(L,westFloor,light,plane,box)
  }else if(code==='044'){
    const count=Math.round(L/3.73),pitch=L/Math.max(1,count)
    const {bay,u:doorU,floor,width}=gatesSecondary
    for(let j=0;j<count;j++){
      const u=pitch*(j+.5),door=!i&&(j===5||j===bay)
      const primary=door&&j===5
      if(primary)gatesThreshold(u,plane,box,cylinder)
      else if(door)portal(doorU,floor,width)
      else{
        // Keep the plain margin centred on the offset door, clear of its lamps.
        const shift=!i&&Math.abs(j-bay)===1?doorU-pitch*(bay+.5):0
        const run=pitch-(j-bay)*shift
        box(u+shift/2,.92,run,2,.036,.085,'#e2d6c6')
        box(u+shift/2,1.87,run,.12,.11,.25,cream)
        const well = !i && Math.abs(j-5) === 1 ? u + Math.sign(j-5)*.98 : u
        light(well,.67,1.19,.56,6,1,steel,.09)
        if (!i && (Math.abs(j-5) <= 2 || Math.abs(j-bay) === 1)) {
          for(let k=-5;k<=5;k++) plane(well+k*.156-.011,.15,.022,1.01,.246,steel)
          box(well,1.161,1.596,.03,.181,.131,steel)
        }
        light(u,2.96,1.19,1.97,4,5,steel,.09)
      }
      if(!primary)light(u,6.32,1.19,1.86)
      light(u,9.72,1.19,1.86)
    }
  }else if(code==='045'&&i===1){
    // One narrow pond-side door in a mostly plain wall, from the field notes.
    const sill=Number.isFinite(o.base)?-1.435-o.base:.078
    for(const v of [5.61,9.39])light(9.18,v,2.91,1.66,6,4)
    pondDoor(10.42,sill,1.03,2.24,1,plane,box)
    box(8.26,sill+1.5,.3,.3,.02,.04,'#326385')
    for(const u of [5.17,11.97])bandedSconce(u,sill+1.95,box)
  }else if(code==='046'&&(i===0||i===2)){
    pondFront(i,h,light,plane,box)
  }else if(code==='046' && i===4){
    // The photograph looking north shows five axes in each upper row.
    // The lamp and CAST lettering are against a clear south jamb.
    bandedSconce(1.22,pondLamp,box)
  }else if(code==='045' && (i===0||L>12)){
    const count=i?Math.round(L/5.85):11
    for(let j=0;j<count;j++){
      const u=(j+.5)*L/count
      light(u,9.68,1.46,1.69)
      light(u,5.92,2.76,2.45,6,5)
      if(!i&&j===5)guggenheimDoor(u,plane,box)
      else{
        light(u,1.83,2.76,2.29,6,5)
        for(const s of sides){
          box(u+s*.72,3.82,1.43,1.54,.06,.12,'#968e85')
          box(u+s*.72,3.82,1.28,1.38,.13,.06,'#e1ded6')
          box(u+s*.72,3.82,1.13,1.21,.17,.04,'#cccac5')
        }
      }
    }
  }else{
    const count=Math.floor(L/2.95)
    for(let j=0;j<count;j++)
      for(let v=2.05;v<h-1;v+=3.85)light((j+.5)*L/count,v,1.12,1.91)
  }
  return true
}

function screen(b){
  const {left,right,front,back,bottom,top,deck,cap,lowerLip,upperLip}=bridge
  const x=(left+right)/2,z=(front+back)/2,w=right-left,d=back-front
  // A shadow caster with a deep soffit and a lower white roof between the
  // parapets. The patterned faces themselves are a single mipmapped draw.
  b.box(x,(bottom+cap+deck-.11)/2,z,w,deck-bottom-cap-.11,d-.16,'#b5a591')
  b.box(x,bottom+cap/2,z,w,cap,d+2*lowerLip,cream)
  b.box(x,deck-.055,z,w,.11,d-.16,'#e3dfd3')
  for(const s of sides){
    b.box(x,(deck+top-cap)/2,z+s*(d/2-.16),w,top-deck-cap,.19,trim)
    b.box(x,top-cap/2,z+s*(d/2-.1),w,cap,.2+2*upperLip,cream)
  }
}

export function oliveEntries(b,g){
  screen(b)
  labProjections(b.steps.solids,g)
  for(const [x,z,s] of [[...gatesApproach,1],[115.49,109.26,-1]]){
    const y=g(x,z)
    for(let j=0;j<5;j++){
      const depth=2.7-.39*j
      b.tread(x,y-.24+j*.15,z+s*depth/2,s===1?4.6:6.4-j*.44,.81,depth,'#c9c4bc')
    }
    if(s===1){
      b.tread(x,y+.36,z-.277,2.4,.81,.561,'#c9c4bc')
      // Solid returns with a recessed panel under each broad coping.
      for (const side of sides) {
        const u=x+side*3
        b.box(u,y+.34,z+1.35,1.4,1.29,2.7,cream)
        b.box(u,y+1.015,z+1.36,1.44,.076,2.74,trim)
        b.box(u,y+.514,z+2.712,.902,.424,.039,'#ac9d87')
        b.box(u,y+.514,z+2.736,.852,.381,.023,'#d6c8b6')
        b.steps.solids.box(u,z+1.362,1.404,2.73,0,y-.305,y+1.053)
      }
    }
  }
  b.steps.flight(...gatesApproach,0,1,2.7,4.99,true)
  // The north pavement is 9 cm below the door datum. Ease the apron
  // into the first 16.5 cm riser instead of leaving a 25 cm curb.
  const run=1.04,foot=106.56,mid=foot-run/2,thickness=.16
  const start=g(115.49,foot-run)-.015, end=g(115.49,109.26)
  const slope=(end-start)/run, tilt=Math.atan(slope), level=(start+end)/2
  b.steps.add(115.49,level-thickness/2,mid,run,thickness,6.4,trim,-Math.PI/2,slope)
  b.box(115.49,level-thickness/2*Math.cos(tilt),mid+thickness/2*Math.sin(tilt),
    run/Math.cos(tilt),thickness,6.4,'#c7c2b9',-Math.PI/2,tilt)
  b.box(92,g(92,20.22),20.22,17,.78,1.23,cream)
  b.box(100.97,g(101,19),19.43,1.06,.78,2.8,cream)
  hedge(b,g,100.97,18.44,0,1.78,1.44)
  hedge(b,g,84,20.22,16,0,1.44)
}

// North return and planted edge in QTBy8gjLvgM 13:40–13:49. Keep
// the five treads open across the center and the bridge passage clear.
export function firestoneFront(b,g,sign){
  const x=115.49,y=g(x,109.26),solids=b.steps.solids
  for(const s of sides)solids.wall(x+s*2.38,108.62,1.04,1.36,0,y-.6,y+3.44)
  solids.box(x,108.62,5.8,1.36,0,y+3.44,y+4.42)
  const dz=y-g(x,107.99)
  for(const [h,w,text] of [[4.08,4.14,'FIRESTONE FLIGHT SCIENCES'],[3.78,2.27,'LABORATORY']]){
    const line=sign(x,107.99,h+dz,w,text,Math.PI,null,'#353438',.32)
    line.material.depthWrite=false
  }
  // Small blue panel at the right jamb, too small to read in the film.
  b.box(113.44,y+2.31,107.918,.25,.265,.04,'#326385')
  b.box(113.44,y+2.31,107.896,.113,.158,.009,'#d1d5dc')

  // Capped west cheek, then the low ventilation grille around the corner.
  for(const [a,z,w,d] of [[112.69,108.68,1.79,2.79],[112.13,115.61,.67,11.07]]){
    b.box(a,y+.175,z,w,1.05,d,trim)
    b.box(a,y+.724,z,w+.046,.091,d+.046,cream)
    solids.box(a,z,w+.046,d+.046,0,y-.35,y+.77)
  }
  for(const z of [110.74,114.94]){
    b.box(111.789,y+.304,z,.038,.47,1.13,steel)
    for(let j=0;j<4;j++)b.box(111.766,y+.126+.115*j,z,.049,.064,1.118,'#b5aa9c')
  }
  // Opposite Guggenheim cheek, estimated from QTBy8gjLvgM at 814.76 s.
  // Its north face frames four louvres over a recessed dark cavity.
  const low=g(102,109.2)
  b.box(102.165,low+.25,110.425,1.43,1.2,2.45,trim)
  b.box(102.165,low-.115,109.165,1.43,.47,.07,trim)
  b.box(102.165,low+.72,109.165,1.43,.26,.07,trim)
  for(const s of sides)b.box(102.165+s*.64,low+.355,109.165,.15,.47,.07,trim)
  b.box(102.165,low+.355,109.195,1.13,.47,.01,steel)
  for(let j=0;j<4;j++)b.box(102.165,low+.18+.115*j,109.155,1.118,.064,.05,'#b5aa9c')
  b.box(102.175,low+.895,110.365,1.45,.09,2.57,cream)
  solids.box(102.175,110.365,1.45,2.57,0,low-.35,low+.94)

  // Four dark posts in the 13:36 view. Spacing is estimated around the
  // mapped three-metre cycle lane. Leave its full width open.
  for(const a of [103.29,105.5,109.45,111.18]){
    const z=113.53,base=g(a,z)
    b.cyl(a,base+.5,z,.096,1.04,steel)
    b.cyl(a,base+.91,z,.101,.06,'#ead9a6')
    b.cyl(a,base+.05,z,.139,.12,steel)
    solids.circle(a,z,.123,base-.02,base+1.02)
  }
  b.box(112.19,y+1.2,109.27,.066,.54,.74,'#352d2d')
  for(const s of sides)b.box(112.18,y+1.11,109.27+s*.32,.044,.86,.046,steel)
  for(let j=0;j<5;j++)b.box(112.154,y+1.08+.064*j,109.27,.016,.018,.57,'#e6ddd5')
  solids.box(112.19,109.27,.085,.74,0,y+.77,y+1.54)

  for(const [a,z,w] of [[119.34,108.19,1.94],[121.98,107.45,3.67],[127.7,107.45,3.47]]){
    const v=g(a,z)
    b.box(a,v+.155,z,w,.64,.76,'#cbbb9f')
    b.box(a,v+.466,z,w+.074,.089,.794,cream)
    solids.box(a,z,w+.074,.8,0,v-.2,v+.51)
    hedge(b,()=>v+.48,a-w/2+.23,z,w-.46,0,.62,'#efe7e6')
  }
}
