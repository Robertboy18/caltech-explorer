import { roomGlow } from '../../engine/lighting'

// The return between Avery's west wing and north gallery has an eight-sided
// lantern. LA B23 puts the peak at about 16.2 m and the eave at 15 m.
// Fit its lower face to the existing chamfer so the court stays walkable.
const angle = Math.atan2(2.43,2.42)
const half = Math.hypot(2.43,2.42)/2
const slope = Math.tan(Math.PI/8)
const radius = half/slope, apron = radius + .175
const cx = 147.5 - radius*Math.sin(angle), cz = -295.145 - radius*Math.cos(angle)
const eave = 14.99, peak = 16.18
const c = Math.cos(angle), s = Math.sin(angle)

export function averyCap(x,z) {
  const dx = x-cx, dz = z-cz
  if (Math.abs(dx)>4.5 || Math.abs(dz)>4.5) return
  const a = Math.abs(dx*c - dz*s), b = Math.abs(dx*s + dz*c)
  const r = Math.max(a,b,(a+b)*Math.SQRT1_2)
  if (r <= apron) return peak - r/apron * (peak-eave)
}

// Clip a sign ray against the eight walls and eight sloping planes of
// the raised cap. A long ray's midpoint can lie far beyond this small roof.
const faces = Array.from({length:8},(_,i) => angle+i*Math.PI/4)
  .flatMap(a => {
    const u = Math.sin(a), v = Math.cos(a), pitch = (peak-eave)/apron
    return [[u,0,v,apron],[u*pitch,1,v*pitch,peak+.45]]
  })
// Include the underside and a small margin where the bounding height
// of the lower wing ends. Otherwise a horizontal ray can miss both.
export const apronBase = eave - .26
faces.push([0,-1,0,-apronBase])
export function crossesAvery(eye,dx,dy,dz,near,far) {
  for (const [u,h,v,bound] of faces) {
    const gap = bound - (eye.x-cx)*u - eye.y*h - (eye.z-cz)*v
    const rate = dx*u + dy*h + dz*v
    if (rate > 0) far = Math.min(far,gap/rate)
    else if (rate < 0) near = Math.max(near,gap/rate)
    else if (gap < 0) return false
    if (near >= far) return false
  }
  return true
}

const sash = '#392f2c', metal = '#665a4c', clay = '#914c39'
const plaster = '#ebe4d6'

export function averyTower(b,o) {
  const bottom = o.base + o.h
  const tip = [cx,peak,cz]
  for (let i=0; i<8; i++) {
    const yaw = angle + i*Math.PI/4, c = Math.cos(yaw), s = Math.sin(yaw)
    const pt = (u,y,r=radius) => [cx+c*u+s*r,y,cz-s*u+c*r]
    const strip = (w,low,h,r,color) => b.quad(pt(-w/2,low,r),pt(w/2,low,r),
      pt(w/2,low+h,r),pt(-w/2,low+h,r),color)
    strip(2*half,bottom,eave-bottom,radius,plaster)
    strip(.48,13.61,.77,radius+.012,'#817468')
    strip(.40,13.64,.71,radius+.023,'#354452')
    b.box(...pt(0,14.86,radius+.042),2*half+.074,.105,.11,'#ccbaa0',yaw)
    const w = apron*slope
    const left = pt(-w,eave,apron), right = pt(w,eave,apron)
    strip(2*w,eave-.108,.108,apron,sash)
    b.quad(pt(-w,eave-.108,apron),pt(-half,eave-.108),
      pt(half,eave-.108),pt(w,eave-.108),metal)
    for (const p of [left,right,tip]) b.vertex(...p,clay)
    const d = Math.hypot(cx-left[0],cz-left[2])
    b.box((cx+left[0])/2,(peak+eave)/2+.02,(cz+left[2])/2,
      Math.hypot(d,peak-eave)+.1,.094,.13,'#803f2f',
      Math.atan2(left[2]-cz,cx-left[0]),Math.atan2(peak-eave,d))
  }
}

// The diagonal bay is visible looking northwest from the foot of the
// ramp. The doors, transoms and railing are estimated in that view.
// Their destination is unknown, so this doesn't add an entrance.
export function averyDoors(len,base,plane,box) {
  const center = len/2
  const panel = (u,v,w,h,s,color,room) => plane(center+u-w/2,base+v,w,h,s,color,undefined,room)
  const bar = (u,v,w,h,d,thick,color=sash) => box(center+u,base+v,w,h,d,thick,color)
  for (const y of [0,3.6]) {
    panel(0,y,1.89,2.79,.033,sash)
    const room = roomGlow(len, base+y)
    for (const side of [-1,1]) {
      panel(.45*side,y+.15,.824,2.31,.055,'#415c6b',room)
      for (const h of [.9,1.74]) bar(.45*side,y+h,.84,.036,.083,.04)
      if (!y) {
        bar(.45*side,.114,.854,.17,.071,.052,metal)
        bar(.105*side,1.06,.054,.415,.139,.106,'#a39175')
      }
    }
    bar(0,y+1.257,.076,2.51,.084,.04)
    // A blue ceramic head above each pair. The upper band is lighter.
    panel(0,y+2.54,1.85,.213,.063,y ? '#8aaead' : '#836e75')
    for (let i=-3; i<=3; i++)
      panel(.258*i,y+2.57,.162,.152,.08,y ? '#3d6570' : '#413555')
    bar(0,y+3.11,1.96,.054,.046,.074,'#c7b8a6')
  }
  bar(0,3.56,2.01,.117,.112,.24,'#a4927a')
  for (let i=-6; i<=6; i++) bar(i*.148,4.1,.033,.96,.213,.038,metal)
  for (const h of [3.68,4.46,4.6]) bar(0,h,1.85,.045,.212,.061,metal)
}

// Facilities maps manual doors on three walls of the outline in openAvery:
// the north court, the north-facing recess and the routed east approach.
// Each has its offset along the wall and an estimated number of leaves.
// Move 20 cm along the court wall from the point at 8.29 to leave
// masonry between the estimated frame and its neighboring window.
const mappedDoors = { 20:[8.09,2], 30:[.65,1], 50:[3.18,2] }
const leaf = .76

// Center the door in its window bay if the mapped point is close to it.
export function averyEntry(edge,pitch) {
  if (!mappedDoors[edge]) return
  const [at,leaves] = mappedDoors[edge], bay = (Math.floor(at/pitch)+.5)*pitch
  return { u:Math.abs(bay-at)<.4 ? bay : at, leaves, width:leaves*leaf+.12 }
}

// Estimated glazed leaves in the colors of the Avery sashes. A transom
// fills the opening up to the head of the neighboring windows.
export function averyEntrance({u,leaves,width},grade,head,plane,box) {
  const frame = '#384a43', glass = '#415c6b'
  const height = Math.min(3.1,Math.max(2.3,head-grade))
  const panel = (a,v,w,h,s,color,room) => plane(u+a-w/2,grade+v,w,h,s,color,undefined,room)
  const bar = (a,v,w,h,s,d,color) => box(u+a,grade+v,w,h,s,d,color)
  panel(0,0,width,height,.04,frame)
  const room = roomGlow(u, grade, leaves)
  for (let i=0; i<leaves; i++) {
    const a = (i-(leaves-1)/2)*leaf
    panel(a,.3,.58,1.72,.07,glass,room)
    bar(a+(a>0?-.33:.33),1.06,.04,.42,.09,.11,'#a39175')
  }
  if (leaves===2) panel(0,.02,.018,2.08,.06,sash)
  bar(0,2.13,width,.07,.08,.06,frame)
  if (height>2.55) panel(0,2.2,width-.16,height-2.28,.07,glass,room)
  for (const s of [-1,1]) bar(s*(width/2+.05),height/2,.1,height,.11,.22,'#e6d9bf')
  bar(0,height+.06,width+.2,.12,.11,.25,'#e4d9c2')
  bar(0,-.13,width+.2,.3,.15,.3,'#c8b695')
}
