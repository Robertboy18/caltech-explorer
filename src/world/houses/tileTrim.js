// Ridge caps and eave boards shared by the tiled house roofs.
const cap = '#bd7566',
  edge = '#8d4933',
  under = '#674335'

// A half-round run of cap tile between two points on a roof.
export function roll(b, [x, y, z], [X, Y, Z], size) {
  const w = Math.hypot(X - x, Z - z)
  if (w < 0.02) return
  b.box(
    (x + X) / 2,
    (y + Y) / 2 + 0.015,
    (z + Z) / 2,
    Math.hypot(w, Y - y),
    size,
    size * 1.32,
    cap,
    Math.atan2(z - Z, X - x),
    Math.atan2(Y - y, w),
  )
}

// The two boards under a level eave.
export function eaveBoards(b, [x, y, z], [X, , Z]) {
  const angle = Math.atan2(z - Z, X - x),
    length = Math.hypot(x - X, z - Z)
  b.box((x + X) / 2, y - 0.088, (z + Z) / 2, length + 0.035, 0.18, 0.1, edge, angle)
  b.box((x + X) / 2, y - 0.188, (z + Z) / 2, length, 0.072, 0.085, under, angle)
}
