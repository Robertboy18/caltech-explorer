// The survey shows two level tables of ground on either side of a shallow
// northbound ramp. The west flight dies into the rising walk and the east
// flight emerges from it. B23 ground samples constrain the grade and deck
// levels. The apron edges, riser spacing and tile joints are estimates.
const low = 3.62, high = 4.15, rise = (high - low) / 4
const west = [153.84,154.24,154.64,155.04]
const east = [156.7,157.1,157.5,157.9]
const gallery = [-292.72,-293.12,-293.52,-293.92]
// Library deck. B23 puts the survey line at x=169 midway up the stair.
// Two risers on each side leave the original courtyard and its tile
// boundary intact. The south return is an estimated grade to Moore Walk.
const library = [168.24,168.61,169.18,169.56]
const rampDown = z => Math.min(1,Math.max(0,(-z-279)/3))

export function averyGrade(x,z) {
  if(z<=-294) return high
  const terrace = low+rise*library.filter(u=>x>=u).length
  return z<-291 ? terrace+(high-terrace)*(-z-291)/3 : low+(terrace-low)*rampDown(z)
}

// A 12 mm bevel gives each riser a distinct face. Extra coplanar strips
// on either side multiply across the entire terrace, including flat paving.
function edges(lines) {
  return lines.flatMap(v => [-.006,.006].map(d => v+d))
}

export const averyCourt = {
  name: 'Avery south court',
  left: 145, right: 169, north: -297, south: -276,
  xs: [146.3,...edges(west),...edges(east),...edges(library.slice(0,2))],
  zs: [-296.31,...edges(gallery),-292.35,-282,-278.5,-277.65],
  height(x,z) {
    const ramp = Math.min(high, Math.max(low,3.633 + .03735 * (-z - 278.5)))
    const upper = high - rise * west.filter(u => x >= u).length
    const lower = high - rise * east.filter(u => x >= u).length
    const landing = low + rise * gallery.filter(v => z < v).length
    const portico = low + rise * library.filter(u=>x>=u).length * rampDown(z)
    return Math.max(upper, landing, portico, Math.min(ramp, lower))
  },
}

export const averyLanding = {
  name: 'Avery library gallery', left:169, right:175, north:-297, south:-276,
  xs: edges(library.slice(2)), zs: [-296.31], height:averyGrade,
}
