// Estimated from the two arcade approaches. X decreases uphill.
// Shared limits keep the grade, brick treads and rails on the same run.
export const hallSteps = [
  { z:125.76, foot:20, head:16, low:-.62, high:1.16, width:3.3 },
  { sourceZ:59.21, z:57.95, foot:10, head:6, low:-.83, high:1.12, width:2.7 },
]
export function hallGrade(x,z,h) {
  if (x < -7 || x > 26) return h
  for (const s of hallSteps) {
    const weight = Math.min(1,(x+7)/6,(s.foot+6-x)/4,(6-Math.abs(z-s.z))/3.9)
    if (weight<=0) continue
    const t = Math.max(0,Math.min(1,(s.foot-x)/(s.foot-s.head)))
    return h + weight*(s.low+(s.high-s.low)*t-h)
  }
  return h
}
