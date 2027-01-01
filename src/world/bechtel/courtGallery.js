import { courtDoors } from './courtDoors'
import { overhead, westPlan } from '../../gameplay/northLevels'

const concrete = '#b8b1a5', frame = '#292a2d'

// Two narrow doors above each other in the 2019 courtyard photograph.
// The May 2017 plan and WSP's stair view show the access gallery behind
// the stair screen. Its depth, the opening and panel divisions are estimates.
export function courtGallery(draw, contact, screen, compact = false) {
  const { left, right, front, back, top, opening, jamb, landing, north, south, east } = westPlan
  const upper = []
  function plate(l, r, a, b, h) {
    const x = (l+r)/2, z = (a+b)/2
    upper.push({ x, z, w: (r-l)/2, d: (b-a)/2, y: top, tier: 1 })
    if (!h) return // already drawn with the stair
    draw(x, top-h/2, z, r-l, h, b-a, '#545050')
    contact?.(x, z, r-l, b-a, top-h, top, overhead)
  }
  plate(landing, east, north, south)
  plate(opening, jamb, south, front, .187)
  plate(left, right, front, back, .38)
  // Continuous opaque kick plate, dark perforated screens and a flush rail.
  function rail(l, r) {
    const n = Math.ceil((r-l)/1.35)
    const z = front+.025
    draw((l+r)/2, top-.074, z, r-l, .462, .081, frame)
    draw((l+r)/2, top+1.095, z, r-l, .047, .056, frame)
    if (screen) screen(l, r, z, top+.15, top+1.09)
    else draw((l+r)/2, top+.57, z, r-l, .031, .026, frame)
    for (let i=0; i<=n; i++)
      draw(l+.024+(r-l-.048)*i/n, top+.61, z, .044, .97, .044, frame)
    contact?.((l+r)/2, z, r-l, .081, top-.31, top+1.12)
  }
  rail(left, opening)
  rail(jamb, right)
  for (const [x,w] of [[left+.04, .08], [right-.04, .08]]) {
    const z = (front+back)/2
    if (x>left+1) {
      draw(x, top+.56, z, w, 1.12, .062, frame)
      for (const h of [.17, .56, 1.095]) draw(x, top+h, z, w, .046, back-front, frame)
      draw(x, top+.56, back-.03, w, 1.12, .058, frame)
    }
    contact?.(x, z, w, back-front, top-.32, top+1.12)
  }
  // Tall dark return at the corner of the two concrete wings. Stop short
  // of the first regular court bay. The upper frames meet the soffit.
  const corner = back-.08, span = corner+289.08
  for (const [foot,head] of [[0,top-.38],[top,westPlan.soffit]]) {
    const y=(head+foot)/2
    draw(35.62,y,corner-span/2,.039,head-foot,span,'#26343a')
    for (const u of [0,.5,1])
      draw(35.668,y,corner-.03-u*(span-.06),.074,head-foot,.06,frame)
    for (const v of [foot+.04,foot+2.385,head-.04])
      draw(35.664,v,corner-span/2,.051,.08,span,frame)
  }
  draw(35.637,top-.19,corner-span/2,.073,.38,span,frame)
  contact?.(35.65,corner-span/2,.11,span,-.05,westPlan.soffit)
  // Return against the existing switchback. Leave the lower passage
  // open behind the channels and the stair's concrete retaining wall.
  const west = 45.92
  draw((west+right)/2, 1.73, (south+front)/2, right-west, 4.04, front-south, concrete)
  contact?.((west+right)/2, (south+front)/2, right-west, front-south, -.29, 3.75)
  contact?.((left+right)/2, back+.005, right-left, .01, -1, westPlan.soffit)
  courtDoors((x,y,z,w,h,d,tint) => {
    draw(x,y,z,w,h,d,tint)
    if (d>.06 || z<back-.08) contact?.(x,z,w,d,y-h/2,y+h/2)
  },compact)
  return upper
}
