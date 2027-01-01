// Caltech Facilities, February 2024 Exterior Signage, pp. 6–8. These
// are cap heights and gaps, in inches. Approximate widths from page 8.
// Both portals use the same physical type in the merged wall batch.
export const lindeInscription = [
  ['RONALD AND MAXINE', 14, 5, 1.87],
  ['LINDE LABORATORY', 6, 5, 1.72],
  ['FOR GLOBAL ENVIRONMENTAL SCIENCE', 0, 3, 2.1],
]

function raised(ctx, width, height, text, bottom, cap, span, weight) {
  ctx.textBaseline = 'alphabetic'
  const family = ' "Helvetica Neue", Arial, sans-serif'
  ctx.font = weight + ' 100px' + family
  const metric = ctx.measureText('H').actualBoundingBoxAscent || 72
  ctx.font = weight + ' ' + Math.round(cap * height * 100 / metric) + 'px' + family
  ctx.shadowColor = '#49382766'
  ctx.shadowOffsetY = 1
  ctx.fillText(text, width / 2, (1 - bottom) * height, width * span)
}

// California Boulevard, Kryy4JoY2iQ 785–798 s. The low cover goes right up
// to the grey foot. Canopy obscures the marker in B23. Location, proportions
// and planting are estimates within Facilities bed 555.
const x = -153, z = 185.39, foot = 2.61, width = 2.38, top = 1.42

function center(ctx, w, h) {
  raised(ctx,w,h,'THE RONALD AND MAXINE LINDE',.54,.31,.962,700)
  raised(ctx,w,h,'CENTER FOR GLOBAL ENVIRONMENTAL SCIENCE',.21,.225,.95,600)
}

// Send the same two extents to the street, solo physics and room survey.
export function lindePanels(ground, box) {
  const y = ground(x,z)
  box(x,z,foot,.35,0,y-.18,y+.43,'#616877')
  box(x,z,width,.146,0,y+.43,y+top,'#df9e64')
}

export function lindeMarker(b, ground, sign) {
  lindePanels(ground,(u,v,w,d,yaw,lo,hi,color)=>{
    b.box(u,(lo+hi)/2,v,w,hi-lo,d,color)
    b.steps.solids.box(u,v,w,d,yaw,lo,hi)
  })
  const y=ground(x,z)+.939
  sign(x,z+.01,y-ground(x,z+.01),2.348,center,0,null,'#43464c',.335,true)
}

export function lindeBed(u,v) {
  return u > -157 && u < -145 && v > 182.85 && v < 186.7
}

export function lindeCover(tiles,ground,gardenTile) {
  for (let i=0;i<30;i++) for(let j=0;j<10;j++) {
    const u=-156.44+.371*i+.064*Math.sin(i+8*j)
    const v=183+.334*j+.048*Math.cos(j+5*i)
    // Bed sprigs have a 1.71 maximum spread times a rotated corner
    // radius of hypot(.79,.23). Fit even the widest tips in the gap.
    const edge=Math.max(Math.abs(u-x)-foot/2, Math.abs(v-z)-.175)
    const clearance=Math.min(edge,186.36-v,u+156.67,-145.27-u)
    const h=Math.min(.272+.052*Math.sin(i*31+j*13), clearance/1.42)
    if (h<.128) continue
    // Fixed rotations and shades leave the rest of the campus seed intact.
    tiles[gardenTile(u,v)]?.push([u,ground(u,v),v,h,{
      turn:2.34*i+1.45*j, rise:.92,
      tint:(i+j)%3 ? [1.36,1.53,2.11] : [1.62,1.67,2.5],
    }])
  }
}
