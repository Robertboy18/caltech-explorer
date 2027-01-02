import { maxFlightTurns } from './protocol'

// Squared distance from the middle sample to the chord. All three
// coordinates are in world metres and already packed to centimetres.
function miss(a, b, c) {
  const x=c.x-a.x, y=c.y-a.y, z=c.z-a.z
  const u=b.x-a.x, v=b.y-a.y, w=b.z-a.z
  const d=x*x+y*y+z*z
  const t=d ? Math.max(0,Math.min(1,(u*x+v*y+w*z)/d)) : 0
  return (u-t*x)**2 + (v-t*y)**2 + (w-t*z)**2
}

// Retain sharp turns between network samples. A correction or a new
// departure replaces the origin object and invalidates the entire trace.
export function flightTrace() {
  let origin
  const points=[]
  function simplify(end, required) {
    let least=Infinity, index
    for (let i=0;i<points.length;i++) {
      const d=miss(points[i-1] ?? origin,points[i],points[i+1] ?? end)
      if (d<least) { least=d; index=i }
    }
    if (index===undefined || (!required && least>.016**2)) return false
    points.splice(index,1)
    return true
  }
  return {
    record(from, at) {
      if (from!==origin || at?.mode!==1) points.length=0
      origin=from
      if (from?.mode!==1 || at?.mode!==1) return
      const last=points.at(-1) ?? from
      if (at.x===last.x && at.z===last.z && at.y===last.y) return
      // Keep one extra local point until the next sample distinguishes
      // an actual corner from the approach to a straight stretch.
      if (points.length>maxFlightTurns) simplify(at,true)
      points.push(at)
    },
    turns(from, end) {
      if (from!==origin || end.mode!==1) return
      while (simplify(end,points.length>maxFlightTurns)) { /* Pack to the wire limit. */ }
      if (points.length)
        return points.map(p=>[p.x,p.y,p.z].map(v=>Math.round(v*100)))
    },
  }
}
