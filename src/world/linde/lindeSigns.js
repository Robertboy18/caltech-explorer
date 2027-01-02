import { jitter } from '../grounds/bedPieces'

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

// One continuous mat of star jasmine from the walk to the grey foot, white
// with flowers at 785-798 s. Pads are [x, y, z, radius, height, turn].
export function lindeMat(ground) {
  const pads = []
  for (let i=0;i<29;i++) for(let j=0;j<9;j++) {
    const radius=.33+.04*jitter(i+j,3)
    // Stagger alternate rows so no furrows run through the mat.
    const u=Math.min(-145.27-radius,Math.max(-156.6+radius,
      -156.4+.39*i+.19*(j%2)+.16*(jitter(i,j)-.5)))
    let v=Math.min(186.36-radius,183.08+.37*j+.14*(jitter(j,i)-.5))
    // Draw the edge of the mat up to the foot without running into it.
    if (Math.abs(u-x) < foot/2+radius && Math.abs(v-z) < .18+radius)
      v=z+(v<z ? -1 : 1)*(.18+radius)
    v=Math.min(186.36-radius,v)
    pads.push([u,ground(u,v),v,radius,.21+.14*jitter(i,j+7),6.28*jitter(j,i+5)])
  }
  return pads
}
