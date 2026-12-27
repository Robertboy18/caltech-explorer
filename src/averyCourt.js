// The survey shows two level tables of ground on either side of a shallow
// northbound ramp. The west flight dies into the rising walk and the east
// flight emerges from it. B23 ground samples constrain the grade and deck
// levels. The apron edges, riser spacing and tile joints are estimates.
const low = 3.62, high = 4.15, rise = (high - low) / 4
const west = [153.84,154.24,154.64,155.04]
const east = [156.7,157.1,157.5,157.9]
const gallery = [-292.72,-293.12,-293.52,-293.92]

// Short bevels on both sides of each riser give the wall its own normals.
// Keep the horizontal grade break sharper than the wheel contact patches.
function edges(lines) {
  return lines.flatMap(v => [-.035,-.006,.006,.035].map(d => v+d))
}

export const averyCourt = {
  name: 'Avery south court',
  left: 145, right: 169, north: -297, south: -276,
  xs: [146.3,153.3,...edges(west),...edges(east),158.6,168.51],
  zs: [-296.31,-294.45,...edges(gallery),-292.35,-289,-285.5,-282,-278.5,-277.65],
  height(x,z) {
    const ramp = Math.min(high, Math.max(low,3.633 + .03735 * (-z - 278.5)))
    const upper = high - rise * west.filter(u => x >= u).length
    const lower = high - rise * east.filter(u => x >= u).length
    const landing = low + rise * gallery.filter(v => z < v).length
    return Math.max(upper, landing, Math.min(ramp, lower))
  },
}
