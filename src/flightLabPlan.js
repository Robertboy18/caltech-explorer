import { inside } from './polygons'

// Match widths to the GIS jambs. The registered LA-B23 returns and 2024
// NAIP put the screen 3.9 m south of the north walls. Heights are campus
// elevations, independent of the sloping drive.
export const flightBridge = {
  left:101.46, right:112.45, front:113.15, back:121.12,
  bottom:2.4, deck:11.22, top:12.02, cap:.18,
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
  let fields, plant
  if (code==='045') {
    // The south wing steps down twice. Its short west spur is a single
    // storey, about nine metres below the north block.
    const a=[81.31,127.25], b=[81.31,124.48], c=[83.9,124.48]
    fields=[
      field([...p.slice(0,6),a,b,c,...p.slice(14)],11.2,12.2),
      field([...p.slice(5,12),c,b,a],.98,1.67),
      field([p[11],p[12],p[13],p[14],c],6.1,6.48),
    ]
    plant=[
      housing(39.7,111.49,77.48,120.25,14.72),
      housing(77.48,114.83,97.2,120.25,14.69),
      housing(59.41,120.25,84.41,124.22,14.72),
      housing(84.41,120.25,97.2,123.87,13.82),
      housing(85.81,124.74,91.64,127.57,10.06),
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
    let [a,b]=ring.at(-1)
    for (const [c,d] of ring) {
      const dx=c-a, dz=d-b
      const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
      if ((a+t*dx-x)**2+(b+t*dz-z)**2<=.15**2) h=Math.max(h,rim)
      a=c
      b=d
    }
  }
  return h
}
