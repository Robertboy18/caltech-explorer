// Open timber gate between the Athenaeum courts and San Pasqual. The leaf
// pattern follows C34 at 702.835s. Positions from B23 and all sizes are
// estimates, set clear of mapped path 386.
const stucco = '#e9dec8',
  capstone = '#f3ecdd'
const timber = '#38241a',
  planks = ['#4b3022', '#523626'],
  iron = '#191817'

const pierZ = 0.46,
  pierWidth = 0.54,
  pierHeight = 2.75
const hingeZ = 0.68,
  freeZ = 2.45,
  leafHeight = 2.5,
  thickness = 0.1
const stile = 0.11,
  mullion = 0.08,
  rail = 0.13
const length = freeZ - hingeZ,
  middle = (hingeZ + freeZ) / 2
const inner = length - 2 * stile
const plankWidth = (inner - 2 * mullion) / 3
const plankHeight = (leafHeight - 4 * rail) / 3
const column = plankWidth + mullion,
  row = plankHeight + rail

function pier(b, ground, x) {
  const y = ground(x, pierZ),
    footing = 0.4,
    top = pierHeight + 0.11
  b.box(
    x,
    y + (pierHeight - footing) / 2,
    pierZ,
    pierWidth,
    pierHeight + footing,
    pierWidth,
    stucco,
  )
  // Lap the cap over the pier so their horizontal faces never coincide.
  b.box(x, y + top - 0.06, pierZ, 0.66, 0.12, 0.66, capstone)
  b.contacts?.box?.(x, pierZ, pierWidth, pierWidth, 0, y - footing, y + top)
}

// side points from the leaf toward the path, where the studs show.
function leaf(b, ground, x, side) {
  // A level leaf clears the highest ground along its open position.
  const y = 0.055 + Math.max(...[0, 0.25, 0.5, 0.75, 1].map((t) => ground(x, hingeZ + t * length)))
  const part = (v, z, width, height, depth, color, offset = 0) =>
    b.box(x + offset, y + v, z, width, height, depth, color)

  for (const z of [hingeZ + stile / 2, freeZ - stile / 2])
    part(leafHeight / 2, z, thickness, leafHeight, stile, timber)
  // Step each layer back slightly to keep crossing faces apart.
  for (let i = 0; i < 4; i++)
    part(rail / 2 + i * row, middle, thickness - 0.006, rail, inner, timber)
  for (const s of [-1, 1])
    part(
      leafHeight / 2,
      middle + (s * column) / 2,
      thickness - 0.016,
      leafHeight - rail,
      mullion,
      timber,
    )
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      part(
        rail + plankHeight / 2 + j * row,
        middle + (i - 1) * column,
        0.05,
        plankHeight + 0.02,
        plankWidth + 0.02,
        planks[(i + j) % 2],
      )
  // The pier covers part of the hinge stile, so leave that one plain.
  for (const z of [middle - column / 2, middle + column / 2, freeZ - stile / 2])
    for (let i = 0; i < 4; i++)
      part(rail / 2 + i * row, z, 0.036, 0.05, 0.05, iron, (side * thickness) / 2)

  b.contacts?.box?.(x, middle, thickness, length, 0, y, y + leafHeight)
}

export function athenaeumGate(b, ground) {
  for (const x of [285.11, 289.31]) pier(b, ground, x)
  leaf(b, ground, 285.32, 1)
  leaf(b, ground, 289.08, -1)
}
