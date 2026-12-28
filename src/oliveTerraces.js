// Facilities path 1202 includes both grass verges. The diagonal cuts and the
// narrow brick spine are estimates from the two directions of the walk.
// Keep Orange Walk, the west passage and the Page turn clear.
export function oliveLawns(c, atlas) {
  // Bed 85 crosses the centre of the diagonal in the facilities drawing.
  // Clear its northwest edge first, then restore the two lawns on 444.
  c.fillStyle = atlas ? '#fff9e9' : '#e1d1bb'
  c.fillRect(116.61,74.24,11.93,10.04)
  c.fillStyle = '#83a755'
  for (const ring of [
    // Estimate the store-side turf from the 2024 aerial and the walk
    // from the south. Keep the narrow strip along the display paved.
    [[111.91,67.2],[115.72,68.42],[123.35,68.42],[124.08,68.9],
      [125.22,71.19],[125.28,71.88],[124.9,72.53],[116.2,80.24],
      [115.1,80.57],[114.31,80.48],[113.85,80.02],[113.32,78.36],
      [112.84,73.72],[112.03,69.53]],
    [[117,85.3],[117.17,84.3],[117.6,83.16],[118.12,82.44],
      [126.12,75.36],[127.06,74.8],[128.22,74.53],[134.43,74.54],
      [137,75.59],[139.17,77.54],[140.04,78.8],[141.12,81.78],
      [141.44,85.49]],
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
