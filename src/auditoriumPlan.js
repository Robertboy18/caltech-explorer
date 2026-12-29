// The Facilities drum is registered to the existing Mall axis. Elevations
// are relative to the stone apron. B23 gives a slope near 0.330 and two
// distinct rings above the shaft heads. The rim profiles are estimates.
export const drum = {
  x: -22, z: -165.6, deck: 3.63, radius: 18, shafts: 32, ring: 21.55,
  width: .235, shoulder: 7.93, soffit: 9.67, rim: 9.96, edge: 25.2,
  inside: 23.13, cone: 23.30, peak: 17.85, fall: .33,
  window: 24.94, across: 1.085, depth: 1.43,
}
const { x,z,deck,radius,shafts,ring,width,shoulder,soffit,rim,edge,cone,peak,fall }=drum
const angle = Math.PI / shafts
export const drumLimits = [x-edge,z-edge,x+edge,z+edge]

function top(r) {
  if (r<.08) return peak+3.353
  if (r<.44) return peak+2.60
  return r<=cone ? peak-r*fall : rim
}

export const auditoriumTop = (u,v) => deck + top(Math.hypot(u-x,v-z))

// Open half-ellipses at 5.625° intervals. Keep only the ivory web solid.
function aperture(a,b,pad) {
  const t=Math.atan2(a,b)
  const half=t-angle*Math.round(t/angle)
  const r=Math.hypot(a,b), v=drum.window-r*Math.cos(half)
  return v>pad && (r*Math.sin(half)/(drum.across-pad))**2 + (v/(drum.depth-pad))**2 < 1
}

export function auditoriumSolid(u,v,y,rounding=0) {
  const a=u-x, b=v-z, r=Math.hypot(a,b)
  // For a packed pose use the lowest roof touching its rounding cell,
  // especially at the two near-vertical steps below the brass mast.
  if (r+rounding>edge || y>=deck+top(r+rounding)+.45) return false
  if (r+rounding<=radius) return true
  return y>=deck+soffit && (r<=cone || !aperture(a,b,0))
}

// A rounded link can put the eye just above the roof and the lower probe
// just below it. Test the interval, including the edges of the openings.
export function eaveClearance(u,v,eye) {
  const h=eye-deck, low=soffit-.37
  if (h<low || h>peak-radius*fall+1.45 ||
      Math.abs(u-x)>edge+.22 || Math.abs(v-z)>edge+.22) return
  const r=Math.hypot(u-x,v-z)
  if (r<=radius || r>edge+.22 || h>=top(r)+1.45) return
  if (!auditoriumSolid(u,v,eye-1) && !colonnade(u,v,h-1,h+.37,.22)) return
  if (h<soffit && !colonnade(u,v,low-1.01,soffit-.01,.22)) return deck+low-.01
  return deck+top(r)+2
}

// Compute just the closest bay, including the small taper at the head.
// Flats follow the two local plan axes of each pier.
export function colonnade(u,v,bottom,ceiling,pad) {
  const a=u-x, b=v-z
  if (Math.abs(a)>edge+pad || Math.abs(b)>edge+pad) return false
  const r=Math.hypot(a,b)
  if (r>edge+pad || r<radius-pad) return false
  // Projecting pulls, glass and the transom backing at the Mall doors.
  if (bottom<soffit && ceiling>0 && Math.abs(a)<1.77+pad &&
      b>17.85-pad && b<(bottom<1.46 ? 18.266 : 18.23)+pad) return true
  if (bottom<2.23 && ceiling>0 && Math.abs(b)<1.4+pad && a< -radius && a> -18.47-pad)
    return true
  if (bottom<top(r) && ceiling>soffit && (r<=cone || !aperture(a,b,Math.min(pad,.9))))
    return true
  if (bottom>=soffit) return false
  if (Math.abs(r-ring)<.39+pad || (ceiling>shoulder && Math.abs(r-ring)<1.4+pad)) {
    const t=Math.atan2(a,b)
    const theta=angle*(2*Math.floor(t/(2*angle))+1)
    const across=Math.abs(a*Math.cos(theta)-b*Math.sin(theta))
    const out=Math.abs(a*Math.sin(theta)+b*Math.cos(theta)-ring)
    const w=width-.03*Math.min(1, Math.max(0,bottom/shoulder))
    if (Math.max(0,across-w)**2+Math.max(0,out-w)**2<=pad*pad) return true
    // The flares between columns widen toward the ceiling.
    if (ceiling>shoulder) {
      const h=Math.min(1,(ceiling-shoulder)/(soffit-shoulder))
      const flare=1-Math.sqrt(1-h*h)
      if ((across/(.205+1.88*flare+pad))**2+(out/(.205+1.11*flare+pad))**2<1) return true
    }
  }
  if (ceiling>3.53 && Math.abs(r-19.72)<.49+pad) {
    const t=Math.atan2(a,b)
    const theta=2*angle*(2*Math.round((t-2*angle)/(4*angle))+1)
    const bulb=bottom<4.55 ? .49 : .024
    if ((a-19.72*Math.sin(theta))**2 + (b-19.72*Math.cos(theta))**2 <= (bulb+pad)**2) return true
  }
  return false
}
