const red = '#bc4938',
  white = '#f8f6ed',
  glass = '#466875',
  iron = '#4d5658',
  silver = '#b4b9bb',
  pale = '#e2e5e3'

// GIS edges 8-10, west to east. The red wall stands forward of the glazing.
const west = [-110.71, -219.89],
  corner = [-107.04, -220.59],
  inner = [-106.74, -221.75],
  east = [-102.43, -221.75]

// The core stops here, behind the glass. Heights are relative to the mapped
// base, about .6 m below the pavement, so every face continues below grade.
const back = -222.05
const foot = -0.8,
  sill = -0.3,
  head = 3.17,
  soffit = 3.31,
  roof = 3.4

function face(b, y, [x, z], [X, Z]) {
  const length = Math.hypot(X - x, Z - z),
    a = (X - x) / length,
    c = (Z - z) / length
  const pos = (u, v, s) => [x + u * a - c * s, y + v, z + u * c + a * s]
  return {
    length,
    plane: (u, v, w, h, s, color) =>
      b.quad(pos(u, v, s), pos(u + w, v, s), pos(u + w, v + h, s), pos(u, v + h, s), color),
    box: (u, v, w, h, s, d, color) => b.box(...pos(u, v, s), w, h, d, color, Math.atan2(-c, a)),
  }
}

function redWall(b, y) {
  const front = face(b, y, west, corner),
    side = face(b, y, corner, inner),
    end = face(b, y, [west[0], back], west)
  for (const [wall, color] of [
    [front, red],
    [side, red],
    [end, white],
  ])
    wall.plane(0, foot, wall.length, roof - foot, 0, color)
  const top = ([x, z]) => [x, y + roof, z]
  const start = top([west[0], back]),
    finish = top([inner[0], back])
  b.quad(start, top(west), top(corner), top(inner), white)
  b.quad(start, top(inner), finish, finish, white)

  // Portrait inset and hooded sconce, with sizes estimated from the photos.
  front.box(2.76, 2.14, 0.62, 1.3, 0.02, 0.08, iron)
  front.plane(2.51, 1.55, 0.5, 1.18, 0.08, glass)
  front.box(0.72, 2.5, 0.11, 0.24, 0.05, 0.1, iron)
  front.box(0.72, 2.64, 0.27, 0.07, 0.16, 0.32, iron)
}

function roundPost(b, x, y, z, radius, sides = 10) {
  const at = (j, v) => [
    x + radius * Math.cos((-j * 2 * Math.PI) / sides),
    y + v,
    z + radius * Math.sin((-j * 2 * Math.PI) / sides),
  ]
  for (let j = 0; j < sides; j++)
    b.quad(at(j, sill), at(j + 1, sill), at(j + 1, soffit), at(j, soffit), silver)
}

function glazedOpening(b, y) {
  const front = face(b, y, inner, east),
    L = front.length
  const middle = (sill + soffit) / 2,
    tall = soffit - sill
  // The dark backing shows as a narrow edge around the door and both panes.
  front.plane(0, foot, L, soffit - foot, 0, iron)
  front.box(0.1, middle, 0.2, tall, 0.06, 0.12, silver)
  front.plane(0.26, sill, 0.98, 2.86 - sill, 0.05, pale)
  front.plane(1.3, sill, 1.46, head - sill, 0.05, glass)
  front.plane(2.82, sill, 1.42, head - sill, 0.05, glass)
  for (const u of [1.27, 2.79]) front.box(u, middle, 0.06, tall, 0.06, 0.1, iron)
  front.box((L + 0.2) / 2, (head + soffit) / 2, L - 0.2, soffit - head, 0.06, 0.1, iron)
  front.box((L + 1.24) / 2, 0.7, L - 1.24, 0.16, 0.06, 0.1, iron)
  // Close the joint with the east glazing.
  front.box(L + 0.13, middle, 0.3, tall, 0.03, 0.16, iron)
  const postX = inner[0] + 0.12,
    postZ = inner[1] + 0.28
  roundPost(b, postX, y, postZ, 0.06)
  b.contacts?.circle(postX, postZ, 0.06, y + sill, y + soffit)
}

// Southeast corner of the lower Keck wing, from the south approach photos.
// Both cantilevers project past the mapped walls. Their overhead contacts
// leave the pavement open and catch low flights along both edges.
export function keckCanopy(b, y, x, z, w, d) {
  b.box(x, y + 3.42, z, w, 0.22, d, white)
  b.contacts?.box(x, z, w, d, 0, y + soffit, y + 3.53)
}

export function keckReturn(b, y) {
  redWall(b, y)
  glazedOpening(b, y)
  // Flush with the red corner and the outer edge of the east canopy.
  keckCanopy(b, y, -103.78, -221.36, 6.52, 1.48)
}
