// Facilities path 1202 includes both grass verges. The diagonal cuts and the
// narrow brick spine are estimates from the two directions of the walk.
// Keep Orange Walk, the west passage and the Page turn clear.
export function oliveLawns(c) {
  c.fillStyle = '#83a755'
  for (const ring of [
    [[148.41, 85.47], [175.52, 85.66], [175.52, 88.9], [173.24, 91.13],
      [151.7, 91.13], [148.41, 89.04]],
    [[157.83, 95.75], [159.63, 93.95], [175.5, 93.95], [175.5, 99.19],
      [178.51, 99.19], [178.51, 103.82], [157.83, 103.82]],
    [[178.5, 93.95], [194.62, 93.95], [194.62, 98.1], [178.5, 98.1]],
  ]) {
    c.beginPath()
    for (const [x, z] of ring) c.lineTo(x, z)
    c.closePath()
    c.fill()
  }
  c.fillStyle = '#76513d'
  c.fillRect(168.42,103.82,27.9,.96)
}

// The low plaster walls turn back along the fork between beds 82 and 83.
// Estimate a common top from the path. The ground falls away to the west.
export function terraceWalls(b, ground) {
  const top = ground(176.7, 85.65) + .44
  function wall(left, right, north, south) {
    const x = (left + right) / 2, z = (north + south) / 2
    const w = right - left, d = south - north
    b.box(x, top - .49, z, w, .98, d, '#e9decb')
    b.contacts.box(x, z, w, d, 0, top - .98, top)
  }
  wall(148.41, 175.52, 85.25, 85.55)
  wall(175.22, 175.52, 84.03, 85.25)
  wall(177.99, 185.42, 85.34, 85.64)
  wall(177.99, 178.29, 82.43, 85.34)
}
