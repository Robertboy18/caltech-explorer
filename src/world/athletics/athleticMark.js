// Common canvas drawing for the small beaver on the gym pads and gate.
// The exterior needs only these paths. Keep the court and room kit lazy.
const black = '#09090e', chalk = '#f8ecdc'

export function disc(c, x, y, r, fill) {
  c.beginPath()
  c.arc(x, y, r, 0, 2 * Math.PI)
  c.fillStyle = fill
  c.fill()
}

export function athleticMark(c) {
  for (const s of [-1, 1]) {
    disc(c, 256 + 93 * s, 132, 55, black)
    disc(c, 256 + 93 * s, 132, 41, '#914228')
  }
  disc(c, 256, 192, 141, black)
  disc(c, 256, 192, 130, '#b64d26')
  for (const s of [-1, 1]) {
    disc(c, 256 + 43 * s, 177, 21, chalk)
    disc(c, 256 + 43 * s, 178, 14, black)
    disc(c, 256 + 37 * s, 238, 43, chalk)
  }
  disc(c, 256, 213, 24, black)
  c.fillStyle = chalk
  c.fillRect(229, 268, 24, 39)
  c.fillRect(259, 268, 24, 39)
}
