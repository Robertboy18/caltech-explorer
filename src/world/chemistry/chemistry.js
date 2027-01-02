import { crownHoods, noyesNorth, openingHead } from './noyesNorth'
import { archSpring } from './noyesLevels'
import { schlingerEntry, bridgeHeight } from './schlingerEntry'
// Edge numbers follow the Facilities footprints. Bay spacing, reveals and
// stair heights are visual estimates from the supplied street-level views.
const frame='#333738', silver='#b1b6b4', glass='#243440'

function doors(box,u,v,width){
  box(u,v+1.18,width,2.36,.1,.13,'#16212a')
  for(const j of [-1,0,1]) box(u+j*width/2,v+1.18,.055,2.36,.18,.07,frame)
  box(u,v+2.34,width,.06,.18,.08,frame)
  for(const j of [-1,1]) box(u+j*.1,v+1.02,.035,.54,.23,.06,silver)
}

function noyesEntry(b,o,ground,len,box){
  const x=-147.39, y=ground(x,-40.4), top=y+.68, concrete='#c6bcae'
  doors(box,len/2,top-o.base,2.06)
  for(let i=0;i<4;i++){
    const h=(i+1)*.17
    b.tread(x,y+h/2-.06,-40.6-i*.4,4.2,h+.12,.4,concrete)
  }
  b.tread(x,top-.45,-43.73,4.2,.9,3.46,concrete)
  b.tread(x,top-.45,-46.35,2.4,.9,1.8,concrete)
  for(const dx of [-2,0,2]){
    for(const j of [0,1])
      b.box(x+dx,y+.5+j*.68,-40.4-j*1.6,.043,1,.043,silver)
    b.box(x+dx,y+1.34,-41.2,.046,.046,1.74,silver,0,0,Math.atan(.68/1.6))
    b.box(x+dx,top+1,-42.36,.046,.046,.72,silver)
  }
  for(const dx of [-3.4,3.4]){
    const foot=ground(x+dx,-42.9)
    b.box(x+dx,foot+1.8,-42.9,.075,3.6,.075,frame)
    b.box(x+dx,foot+3.52,-42.9,.32,.16,.32,'#ede6c9')
    b.box(x+dx,foot+3.65,-42.9,.6,.1,.6,frame)
  }
  for(const dx of [-1,1]) b.steps.flight(x+dx,-40.4,0,-1,1.6,2.13,true)
}

export function noyes(b,o,i,len,plane,box,pos,ground){
  if(noyesNorth(b,o,i,len,plane,box,pos,ground))return
  const h=o.h
  if(i===9){
    // The east court arches reach up into the flared crown.
    const w=len/13, r=w*.36, spring=archSpring, stone='#eeeae2'
    plane(0,-4,len,h+4,0,stone)
    for(let j=0;j<13;j++){
      const u=w*(j+.5)
      plane(u-r,-1,2*r,spring+1,.03,'#182c50')
      const arc=t=>pos(u-r*Math.cos(t),spring+r*Math.sin(t),.03)
      for(let k=0;k<16;k++){
        const a=k*Math.PI/16, c=(k+1)*Math.PI/16
        b.quad(pos(u-r*Math.cos(a),spring,.03),pos(u-r*Math.cos(c),spring,.03),arc(c),arc(a),'#182c50',.83)
      }
      for(const s of [-1,1])box(u+s*r/3,spring/2,.046,spring,.07,.08,frame)
      for(let k=1;k<=8;k++)box(u,k*spring/8,r*2,.046,.07,.08,frame)
      box(j*w,spring/2,w-2*r,spring,.22,.45,stone)
    }
    crownHoods(b,len,w,r,o.base,pos)
    return
  }
  const head=Math.min(h,openingHead)
  if(i===2){
    plane(0,-4,len,head+4,0,glass)
    if(h>head) plane(0,head,len,h-head,0,'#ceba94')
    for(let k=1;k<9;k++)box(len/2,head*k/9,len,.07,.04,.1,frame)
    noyesEntry(b,o,ground,len,box)
    return
  }
  plane(0,-4,len,h+4,0,'#ceba94')
  const start=i===45?43:0
  for(let u=start+.08;u<len;u+=.155)
    plane(u,-1,.03,h+1,.009,'#968365')
  for(const v of [.32,.61,.91])plane(start,head*v,len-start,.04,.016,'#87745e')
  if(i===45)for(let u=start+2;u<len;u+=8){
    plane(u,0,.35,h,.02,'#242523')
    for(let v=.1;v<h;v+=.135)plane(u,v,.35,.035,.03,'#655b51')
  }
}

export function schlingerWest(o,i,len,plane,box,pos,ground){
  const h=o.h, white='#e5ded3'
  plane(0,-4,len,h+4,0,white)
  for(let k=1;k<6;k++)plane(0,h*k/6,len,.021,.012,'#ada89f')
  if(i===27 || i===29)return
  if(i===24){
    const [x,y,z]=pos(len/2,0,.25), sill=ground(x,z)-y
    for(let j=0;j<3;j++){
      const w=len/3, u=w*(j+.5)
      plane(u,-1,.023,h+1,.015,'#bcb7ae')
      for(const [v,H] of [[sill-.15,3.7],[sill+5.44,1.24],[sill+9.53,1.24]]){
        box(u,v+H/2,w-.16,H,.04,.09,frame)
        plane(u-w/2+.13,v+.07,w-.26,H-.14,.1,'#517383')
        box(u-.54,v+H/2,.06,H,.14,.08,silver)
        if(v<sill)for(const offset of [.82,1.74,2.66])box(u,sill+offset,w-.21,.085,.14,.08,silver)
        box(u,v+H,w,.09,.16,.37,white)
        box(u,v,w,.08,.15,.34,silver)
      }
    }
  }else if(i===28){
    plane(0,-1,len,h+1,.03,'#964d37')
    for(let k=1;k<10;k++)plane(0,k*h/10,len,.035,.04,silver)
  }else{
    const bays=i===30?[[0,2.45],[len-2.18,2.18]]:[[0,len]]
    for(const [u,w] of bays){
      plane(u,-1,w,h+1,.04,glass)
      for(let k=0;k<=3;k++)box(u+k*w/3,h/2,.05,h,.1,.13,silver)
      for(let k=0;k<14;k++)box(u+w/2,h-k*1.04,w,.083,.19,.4,'#636564')
    }
    if(i===26){
      const [x,y,z]=pos(len/2,0,.24), v=ground(x,z)-y
      doors(box,len/2,v,2.18)
      for(const s of [-1,1])box(len/2+s*1.16,v+1.25,.12,2.5,.52,1.05,'#24435b')
      box(len/2,v+2.52,2.44,.09,.52,1.05,frame)
    }
  }
}

const churchRacks = [3.25, 4.61, 5.97]
const rackDepth = 1.8, rackLength = 1.65, rackWidth = .055

const churchStone = '#aaa79e'

function churchLattice(b,plane,pos,x,y,w,h,cols,rows,span=1){
  plane(x-w/2,y,w,h,.04,glass)
  const a=w/cols,c=h/rows
  // Run the long strips continuously above each pair of doors, clipping
  // their ends to the top and bottom of the screen. The side grids are
  // short individual crosses. The glazing hides the back of each strip.
  const r=.014/Math.hypot(a,c)
  for(let j=0;j<cols;j+=span)for(let k=1-span;k<rows;k++)
    for(const s of [-1,1]){
      const left=x-w/2+j*a, start=y+(s>0?k:rows-k)*c
      const from=Math.max(0,-k), to=Math.min(span,rows-k)
      const point=(t,offset)=>pos(left+t*a-offset*s*c*r,start+t*s*c+offset*a*r,.12)
      b.quad(point(from,-1),point(to,-1),point(to,1),point(from,1),churchStone)
    }
}

// Four doors and the screened transom, 4m wide and centred on u. Shared by
// Church's north and west entrances; callers add their own surrounds.
export function churchEntry(b,u,plane,box,pos,{leaf=2.38,rise=5.1,jamb=.071}={}){
  // Part 1 of the walk at 15:31–15:37 shows six crosses across four
  // panes. The pale second band and aluminum frame sit behind the screen.
  const sill=leaf, step=rise/5
  churchLattice(b,plane,pos,u,sill,4,rise,6,5,3)
  plane(u-2,sill+step,4,step,.065,'#93a7ac')
  for(let i=1;i<5;i++) plane(u-2,sill+i*step-.025,4,.05,.086,silver)
  for(const x of [u-1,u,u+1]) plane(x-.027,sill,.054,rise,.104,silver)
  for(const offset of [-2,-1,0,1,2]) box(u+offset,leaf/2,jamb,leaf,.145,.095,silver)
  for(const s of [-1,1]){
    // Four glazed leaves in a continuous aluminum frame with push bars.
    const pair=u+s
    plane(pair-1,0,2,leaf,.065,glass)
    for(const offset of [-.5,.5]){
      plane(pair+offset-.464,0,.928,.26,.165,silver)
      box(pair+offset,1,.92,.062,.207,.067,silver)
      for(const end of [-.39,.39])box(pair+offset+end,1,.038,.042,.122,.12,silver)
    }
    box(pair,leaf-.035,2,.07,.145,.095,silver)
  }
}

// Church's projecting north entrance is centred on the path.
export function churchFront(b,o,i,len,plane,box,pos){
  const stone=churchStone, wall='#e5dbca', u=len/2
  const west=o.lab && (i===2||i===8) ? (i===2?len:o.lab.joint) : 0
  const high=o.lab?o.lab.fields[0].deck-o.base:o.h
  if(west)plane(0,-4,west,o.lab.low-o.base+4,0,wall)
  if(west<len)plane(west,-4,len-west,high+4,0,wall)
  if(i!==0){
    if(len<5)return
    const n=Math.round(len/3.4)
    for(let j=0;j<n;j++)for(let k=0;k<3;k++){
      const x=(j+.5)*len/n,y=1.16+k*3.96
      if(x<west && k===2)continue
      // Omit bays concealed by the attached Alles wing.
      if(i===8 && x>28 && x<45)continue
      plane(x-.6,y,1.2,2.14,.04,glass)
      box(x,y+1.07,.055,2.14,.08,.1,frame)
      box(x,y+1.91,1.2,.37,.085,.1,frame)
      box(x,y+2.17,1.36,.08,.11,.22,wall)
    }
    if(west<len)box((len+west)/2,8.99,len-west,.1,.07,.14,stone)
    return
  }
  for(const y of [7.93,9.22])box(u,y,len,.12,.1,.23,stone)
  for(let j=-3;j<=3;j++){
    const x=u+j*1.22
    box(x,10.37,.17,2.28,.09,.24,stone)
    if(j===3)break
    plane(x,9.26,1.22,2.19,.04,glass)
    box(x+.61,10.37,.047,2.2,.08,.06,frame)
    for(let k=1;k<4;k++)box(x+.61,9.26+k*.55,1.22,.05,.08,.06,frame)
  }
  box(u,11.54,7.82,.18,.15,.32,stone)
  churchEntry(b,u,plane,box,pos)
  box(u,7.7,4.8,.38,.12,.32,stone)
  for(const s of [-1,1]){
    box(u+s*2.2,3.75,.39,7.5,.12,.32,stone)
    churchLattice(b,plane,pos,u+s*5,1,.82,2.6,3,6)
    box(u+s*3.55,2.32,.24,.7,.11,.2,frame)
    box(u+s*3.55,2.32,.16,.56,.22,.06,'#f2deb0')
    box(u+s*4.93,.24,5.26,1.47,3.51,.24,wall)
    box(u+s*7.44,.24,.24,1.47,1.7,3.4,wall)
    // The three rack loops just clear the low wall in both oblique views.
    for (const offset of churchRacks) {
      const x = u + s * offset
      box(x, 1.14, rackWidth, rackWidth, rackDepth, rackLength, frame)
      for (const z of [rackDepth - .8, rackDepth + .8]) box(x, .52, rackWidth, 1.24, z, rackWidth, frame)
    }
  }
}

export function churchBarrier(x,z,pad){
  const dx=Math.abs(x+175.58)
  if (dx <= 2.3-pad || dx >= 7.56+pad || z <= 4.43-pad || z >= 8.08) return false
  if (z < 4.68+pad || dx > 7.32-pad) return true
  // A rack sits on either side of the path, measured from the middle of
  // the north face. Keep a gap between each pair of individual hoops.
  if (Math.abs(z - (8.07-rackDepth)) < rackLength/2 + pad)
    for (const offset of churchRacks) if (Math.abs(dx-offset) < rackWidth/2 + pad) return true
  return false
}

// Braun, looking north from the south walk, west from Noyes and east
// from Wilson. Group widths and overhang estimated from the three views.
export function braun(o,i,len,plane,box,pos,ground){
  const h=o.h, cream='#e3d6b7', joint='#b0a287'
  plane(0,-4,len,h+4,0,cream)
  for(let j=1;j<=6;j++)plane(0,j*(h-.96)/6,len,.025,.012,joint)
  for(let j=3.1;j<len;j+=3.1)plane(j,-1,.024,h,.012,joint)
  plane(0,h-.96,len,.96,.02,'#514139')
  box(len/2,h-.08,len+4.7,.2,1.06,2.74,'#cfb798')
  box(len/2,h+.08,len+4.7,.14,1.09,2.73,'#994932')
  for(let u=.1;u<len;u+=3.2)box(u,h-.19,.052,.05,1.18,2.42,cream)

  // Flat strips over one dark panel. The cream fins hide the joins between
  // modules, so the horizontal strips can run the full width.
  function lattice(start,n,w,v,H){
    // Upper glazing sits behind the screen on Wilson. Use one pane per
    // recess so the twelve modules need not all light up together.
    const rows=12, cols=3, t=.07, brown='#5a3a2c'
    plane(start,v,n*w,H,.035,'#241a17')
    for(let j=0;j<n;j++) {
      plane(start+j*w,v+H*2/3,w,H/3,.055,'#794837')
      for(let k=1;k<cols;k++)
        plane(start+(j+k/cols)*w-t/2,v,t,H,.075,brown)
    }
    for(let k=1;k<rows;k++)plane(start,v+k*H/rows-t/2,n*w,t,.095,brown)
  }

  // lowerFrom skips that many modules of the ground-floor windows.
  function group(center,n,{entry=false,latticed=false,lowerFrom=0}={}){
    const w=2.04, width=n*w, start=center-width/2
    const screen = h*.59
    if(latticed)lattice(start,n,w,screen,h-.96-screen)
    else for(let j=0;j<n;j++)plane(start+j*w,screen,w,h-.96-screen,.035,'#794837')
    box(center,screen,width,.28,.38,.82,cream)
    for(let j=0;j<=n;j++)box(start+j*w,(h-.96+screen)/2,.36,h-.96-screen,.27,.57,cream)
    for(const [v,H,from] of [[1.56,2.39,lowerFrom],[screen-2.19,2.06,0]]){
      const span=width-from*w, middle=center+from*w/2
      plane(start+from*w,v,span,H,.045,'#243440')
      for(let j=2*from;j<=2*n;j++){
        const pier=j%4===0 || j===2*from
        box(start+j*w/2,v+H/2,pier?.37:.078,H,pier?.23:.11,pier?.5:.13,pier?cream:frame)
      }
      box(middle,v,span,.09,.2,.41,frame)
      box(middle,v+H,span,.11,.28,.6,cream)
    }
    if(entry){
      const u=start+w, [x,y,z]=pos(u,0,.3)
      doors(box,u,ground(x,z)-y,2.26)
    }
  }

  // West door, centred on the path. The pilasters stand proud of a dark
  // opening so the leaves read as recessed without cutting the wall.
  function westDoor(u){
    const [x,y,z]=pos(u,0,.3), grade=ground(x,z)-y
    plane(u-1.2,grade-.2,2.4,2.85,.03,'#14161a')
    for(const s of [-1,1]){
      box(u+s*1.475,grade+1.225,.55,2.85,.11,.22,'#efe6d2')
      box(u+s*.56,grade+1.15,1.06,2.3,.05,.04,'#20282e')
      box(u+s*.11,grade+1.05,.035,.5,.09,.04,silver)
    }
    // Cover the wall joints to leave a flat ground for the inscription.
    plane(u-2.6,grade+3.1,5.2,.8,.03,cream)
  }

  if(i===6 || i===0)group(len*.43,6)
  if(i===7){
    group(13,4,{entry:true})
    group(32,8)
    group(51,4)
  }
  if(i===3)group(len/2,12,{latticed:true})
  if(i===1)group(len/2,4)
  if(i===5){
    // Only the southernmost lower window clears the door and inscription.
    group(len/2,4,{latticed:true,lowerFrom:3})
    westDoor(7.235)
  }
}

// North service court and the more solid east elevation. Keep the two
// mapped setbacks behind one continuous projecting concrete roof.
export function schlingerSides(b,o,i,len,plane,box,pos,ground){
  const [x,y,z]=pos(len/2,0,.35)
  const grade=ground(x,z)-y, sill=grade+.85, top=o.h-.38, story=(top-sill)/3
  const stone='#dfcfb9', joint='#b8aa99'
  plane(0,-4,len,o.h+4,0,stone)
  if(i===17 || i===19){
    if(i===17) b.box(-95.34,y+o.h-.05,-74.27,26.8,.23,7.96,'#cbb79e')
    const w=len/2
    for(let k=0;k<=2;k++){
      box(k*w,(o.h+grade)/2,.21,o.h-grade,.74,1.52,stone)
      box(k*w,grade+1.58,1.28,3.16,.13,.32,stone)
    }
    for(let k=0;k<2;k++){
      const u=(k+.5)*w
      for(let j=0;j<3;j++){
        const v=sill+j*story
        plane(u-w/2+.1,v,w-.2,story,.035,'#517383')
        box(u,v,w-.2,.14,.1,.14,silver)
        for(let l=1;l<5;l++)
          box(u,v+l*story/5,w-1.32,.045,.38,.39,silver)
      }
      for(const t of [-1,0,1])
        box(u+t*(w/2-.69),(sill+top)/2,.055,top-sill,.2,.29,silver)
    }
    if(i===17){
      doors(box,1.5*w,sill,1.95)
      b.tread(x,y+sill-.55,z-.96,len,1.1,2.62,'#bfb8ae')
      for(let j=1;j<=4;j++)
        b.tread(x-2.5,y+sill-.17*j-.48,z-2.09-(j-.5)*.36,2.1,.96,.36,'#bfb8ae')
      for(const [u,width] of [[3.2,6.2],[9.34,1.28]]){
        for(const v of [.34,.66,1])box(u,sill+v,width,.045,2.55,.045,silver)
        for(let k=0;k<=Math.ceil(width/1.6);k++)
          box(u-width/2+k*width/Math.ceil(width/1.6),sill+.5,.05,1,2.55,.05,silver)
      }
    }
    return
  }
  if(i===2){
    schlingerEntry({plane,box,grade,top,height:o.h,threshold:bridgeHeight-o.base})
    return
  }
  if(i===3 || i===4){
    // The two short edges form a single glazed return against the
    // bridge. Use one datum so the transoms meet at the footprint seam.
    const foot=1.35-o.base, w=i===3?.64:.94, u=i===3?len-w:0
    plane(u,foot,w,top-foot,.039,'#384447')
    box(i===3?u:u+w,(top+foot)/2,.066,top-foot,.086,.09,silver)
    for(let v=foot+.34;v<top;v+=1.04)box(u+w/2,v,w,.051,.074,.078,silver)
    return
  }
  for(let j=0;j<6;j++)
    plane(0,sill+j*story/2,len,.022,.012,joint)
  for(let u=3;u<len;u+=3) plane(u,grade,.019,o.h-grade,.015,joint)
  if(![8,14,16].includes(i))return
  for(const u of i===16?[5.6,len-2.25]:[len/2]){
    const balcony=i===16 && u===5.6
    const w=balcony?2.65:1.85
    plane(u-w/2,sill,w,top-sill,.04,'#415c6b')
    for(const side of [-1,1])box(u+side*w/2,(top+sill)/2,.08,top-sill,.09,.12,silver)
    for(let j=0;j<3;j++){
      const v=sill+j*story
      box(u,v,w,.23,.09,.11,silver)
      if(balcony && j){
        doors(box,u,v,1.66)
        box(u,v-.1,3.3,.2,.77,1.54,'#c5bdb0')
        for(const s of [-1,1])box(u+s*1.6,v+.51,.05,1.02,1.49,.05,silver)
        for(let k=1;k<=7;k++){
          box(u,v+k*.145,3.24,.027,1.49,.03,silver)
          for(const s of [-1,1])box(u+s*1.6,v+k*.145,.03,.027,.76,1.46,silver)
        }
      }else for(let k=1;k<=3;k++)box(u,v+k*story/4,w,.05,.12,.07,frame)
    }
  }
}
