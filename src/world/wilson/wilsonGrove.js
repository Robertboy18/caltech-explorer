// The arborist's inventory for Resnick identifies California sycamore 1567
// on the Wilson island (40.7 in DBH). LA B23 upper returns, relative to
// local grade, put the crown near 25 m. Trunk centres and spread are fits
// within the Facilities beds, not survey marks. Keep the service cut open.
const sycamore = [-227.9, -104.92, 3, 23.6, .024, -.013, false, .954]
const grove = [
  sycamore,
  [-241.34, -138.15, 0, 8.65, 0, 0, false, .97],
  [-241.07, -103.74, 0, 5.85, 0, 0, false, .96],
  [-240.94, -86.26, 0, 18.7, .067, -.009, false, .87],
  // Opposite the entry, the canopies overlap in front of the garage.
  [-256.93, -136.3, 3, 9.5, .012, 0, false, 1.14],
  [-256.78, -105.72, 3, 12.3, -.022, -.034, false, 1.06],
  [-256.62, -96.93, 0, 10.35, .017, -.035, false, 1.2],
  [-256.58, -87.42, 0, 7.8, 0, -.019, false, 1.23],
  // The new, much smaller trees south of the sign are visible in 2024.
  [-234.28, -93.54, 0, 4.05, 0, 0, false, .72],
  [-231.37, -88.93, 4, 4.54, 0, 0, false, .65],
]

// Reuse the mature broadleaf batch, with separate bark and leaf tints.
export function wilsonCanopy(x, z) {
  if (x !== sycamore[0] || z !== sycamore[1]) return
  return {
    width: .91,
    height: 1.21,
    offset: -.21,
    bark: [4.52, 5.27, 6.23],
    leaf: [2.04, 1.74, 1.12],
  }
}

export function wilsonTrees(trees, shade) {
  for (const tree of grove) {
    const [x, z, , h, , , , spread] = tree
    trees.push(tree)
    shade(x, z, h * spread * .39, '#32271582', '#29281734')
  }
}
