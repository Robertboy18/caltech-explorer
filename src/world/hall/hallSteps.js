import { gallery } from '../bridge/bridgePlan'
export { gallery }

// Mirror the second bay in from either end of the nine-bay south gallery.
const pitch = (gallery.right-gallery.left)/gallery.bays
export const courtStairs = [
  { x:gallery.left+1.5*pitch, source:-43.72, start:125.36, end:-43.97 },
  { x:gallery.right-1.5*pitch, source:-19.78, start:125.56, end:-19.73 },
]
export const courtHead=127.7, courtFoot=130.55, courtWidth=2.5

// Estimated from the two arcade approaches. X decreases uphill.
// Shared limits keep the grade, brick treads and rails on the same run.
export const hallSteps = [
  // Kellogg. The first tread is just past the door on the upper landing.
  { z:125.76, foot:13, head:7, low:-.62, high:1.16, width:3.3 },
  { sourceZ:59.21, z:57.95, foot:10, head:6, low:-.83, high:1.12, width:2.7 },
]
export function hallGrade(x,z,h) {
  if (x>gallery.left && x<gallery.right && z>123 && z<134) {
    const weight=Math.min(1,(x-gallery.left)/3,(gallery.right-x)/3,(z-123)/2,(134-z)/2)
    const t=Math.max(0,Math.min(1,(courtFoot-z)/(courtFoot-courtHead)))
    return h+weight*(.24+.9*t-h)
  }
  if (x < -7 || x > 26) return h
  for (const s of hallSteps) {
    const weight = Math.min(1,(x+7)/6,(s.foot+6-x)/4,(6-Math.abs(z-s.z))/3.9)
    if (weight<=0) continue
    const t = Math.max(0,Math.min(1,(s.foot-x)/(s.foot-s.head)))
    return h + weight*(s.low+(s.high-s.low)*t-h)
  }
  return h
}
