import { inside } from '../../engine/polygons'

// Match widths to the GIS jambs. The registered LA-B23 returns and 2024
// NAIP put the screen 3.9 m south of the north walls. Heights are campus
// elevations, independent of the sloping drive.
export const flightBridge = {
  left:101.46, right:112.45, front:113.15, back:121.12,
  bottom:2.4, deck:11.22, top:12.02, cap:.18, lowerLip:.025, upperLip:.045,
}

export const gatesApproach = [57.11,75.85]
export function labProjections({ wall, box, circle }, ground) {
  const { left,right,front,back,bottom,top,deck,cap,lowerLip,upperLip } = flightBridge
  const x=(left+right)/2,z=(front+back)/2,w=right-left,d=back-front
  wall(x,z,w,d,0,bottom+cap,deck)
  wall(x,z,w,d+2*lowerLip,0,bottom,bottom+cap)
  for(const s of [-1,1]){
    wall(x,z+s*(d/2-.1275),w,.255,0,deck,top-cap)
    wall(x,z+s*(d/2-.1),w,.2+2*upperLip,0,top-cap,top)
  }
  // The Gates–Thomas light and chain stand forward of the door reveal.
  const [u,v] = gatesApproach, y=ground(u,v)
  box(u,v+.315,.341,.32,0,y+4.394,y+5.694)
  circle(u,v+.315,.016,y+5.694,y+7.532)
  // Kármán's west jambs end at the lintel. The upper wall spans
  // the 56 cm setback up to the 11.2 m deck.
  wall(37.87,141.265,.56,2.21,0,1.25,11.2)
}

// The narrow strip of exposed roof between the coping and south equipment
// housing also needs a sample in the metre-scale room survey.
export const copingReach = .15
export const guggenheimRear = {
  joint:124.48, deck:6.1, main:11.2, rim:12.2, unit:[85.81,124.74,91.64,127.57,10.06],
}

// Roof fields are B23 medians. Fit the steps to breakpoints in the
// outlines. Small plant clusters are simplified to envelopes.
export const firestoneBanks = [[132.54,110.09,147.14,113.92],[133.2,114.22,140.21,115.52]]

function field(ring, deck, rim) {
  return {ring,deck,rim}
}
function housing(l,t,r,d,top) {
  return {l,t,r,d,top,ring:[[l,t],[l,d],[r,d],[r,t]]}
}

export function flightLabPlan({code,p}) {
  if (code==='029') return churchRoofs(p)
  let fields, plant
  if (code==='045') {
    // The south wing steps down twice. Its short west spur is a single
    // storey, about nine metres below the north block.
    const { joint, deck, main, rim, unit } = guggenheimRear
    const a=[81.31,127.25], b=[81.31,joint], c=[83.9,joint]
    fields=[
      field([...p.slice(0,6),a,b,c,...p.slice(14)],main,rim),
      field([...p.slice(5,12),c,b,a],.98,1.67),
      field([p[11],p[12],p[13],p[14],c],deck,6.48),
    ]
    plant=[
      housing(39.7,111.49,77.48,120.25,14.72),
      housing(77.48,114.83,97.2,120.25,14.69),
      housing(59.41,120.25,84.41,124.22,14.72),
      housing(84.41,120.25,97.2,123.87,13.82),
      housing(...unit),
      housing(59.92,114.91,61.15,116.01,15.71),
      housing(80.92,121.92,82.22,123.11,15.71),
    ]
  } else if (code==='046') {
    fields=[field(p,11.2,12.2)]
    plant=[
      housing(41.62,125.64,47.24,137.87,14.89),
      housing(47.24,127.76,62.75,138.13,12.53),
      housing(49.28,138.13,59.26,140.5,15.32),
      housing(41.22,142.67,47.94,145.82,16.36),
      housing(52,142.67,57.24,145.13,13.65),
      housing(53.54,135.17,55.12,137.5,15.55),
    ]
  } else if (code==='050') {
    fields=[field(p,11.23,13)]
    plant=[
      housing(113.62,113.56,122.18,120.74,16.97),
      housing(114.12,116.06,120.88,119.2,18.97),
      housing(122.18,113.56,131.25,120.74,14.93),
      housing(141.89,117.93,143.85,119.54,12.76),
    ]
  } else return
  const peak=Math.max(...plant.map(o=>o.top)), low=Math.min(...fields.map(o=>o.deck))
  return {fields,plant,peak,low,panels:code==='050'?firestoneBanks:[]}
}

// The vertical joint on the north side continues through the building to
// the south frontage. Use the same split for the walls and the flyable roof.
function churchRoofs(p) {
  const start = p[2], [x,z] = p[8], [u,v] = p[9]
  const cut = (start[0]-x)/(u-x), end = [start[0],z+(v-z)*cut]
  const low = 10.42, high = 14.72
  const main = field([p[0],p[1],start,end,...p.slice(9)],high,15.6)
  const west = field([...p.slice(2,9),end],low,11.32)
  // LA-B23 world levels at the broad casings. The vents and duct paths
  // are represented by their envelopes, including the low western run.
  const plant = [
    housing(-199.1,24.65,-194.6,25.93,11.58),
    housing(-189.72,20.38,-185.59,22.94,12.29),
    housing(-179.05,19.93,-167.64,27.11,18.32),
    housing(-167.25,13.67,-149.8,14.99,17.15),
    housing(-165.13,17.18,-161.58,18.73,17.27),
    housing(-159.1,19.81,-156.92,24.8,17.38),
    housing(-147.16,20.8,-141.78,24.32,16.89),
    housing(-126.5,25.32,-120.15,27.41,17.61),
  ]
  return {fields:[main,west],plant,panels:[],peak:18.32,low,
    joint:cut*Math.hypot(u-x,v-z), returns:[[start,end,high,low]]}
}

// The .30 m coping spans both sides of the wall. Include its projecting
// half for in-flight clearance while leaving the walkway underneath open.
function atRim(ring,x,z) {
  let [a,b]=ring.at(-1)
  for (const [c,d] of ring) {
    const dx=c-a, dz=d-b
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
    if ((a+t*dx-x)**2+(b+t*dz-z)**2<=copingReach**2) return true
    a=c
    b=d
  }
  return false
}

export function labCoping(plan,x,z,bottom,top) {
  if (top<plan.low-.08 || bottom>plan.peak+.45) return
  for(const {ring,deck,rim} of plan.fields)
    if (top>deck-.08 && bottom<rim+.45 && atRim(ring,x,z)) return rim
}

// The rim is narrow. Keep it distinct from the lower deck so a high
// camera can skim over the middle of a field.
export function flightLabHeight(lab,x,z) {
  let h=-Infinity
  for (const {l,t,r,d,top} of lab.plant) {
    if (x>=l && x<=r && z>=t && z<=d) h=Math.max(h,top)
  }
  if (h>-Infinity) return h
  const base=lab.fields[0].deck
  for (const [l,t,r,d] of lab.panels) if (x>=l && x<=r && z>=t && z<=d) return base+.39
  for (const {ring,deck,rim} of lab.fields) {
    if (inside(ring,x,z)) h=Math.max(h,deck)
    if(atRim(ring,x,z)) h=Math.max(h,rim)
  }
  return h
}
