// Courtyard faces on either side of the Bechtel switchback. The May 2017
// room plans put a wider common bay between two pairs of rooms. Fit the
// openings and grey spandrels to the ZGF courtyard view. Widths, heights
// and the exact shade positions are estimates.
const west = [47.36, 52.5, 58.34, 64.08, 69.29]
const east = [77.03, 82.18, 87.61, 93.02, 98.21]
const frame = '#343537'
const sections = [0, 1, 2]

export function northFront(x, face) {
  if (face !== 0) return
  if (x === 44.78) return west
  if (x === 95.15) return east
}

// The 2017 common rooms extend to the return of the western wing. A
// glazed, shaded two-storey opening is visible at that end of ZGF's view.
// The panel count, blade spacing and narrower clerestory are estimates.
function commonFront(box, origin, wall, interior) {
  const mid = 40.1 - origin
  const width = 8.12
  box(mid, 3.72, wall+.063, width, 7.28, .15, '#423b33')
  for (const y of [2.01, 5.6]) {
    for (let i = -2; i <= 2; i++)
      box(mid + i*1.595, y, wall+.147, 1.51, 3.32, .061, '#294053')
    box(mid, y+1.672, wall+.234, width, .17, .23, frame)
    if (interior) box(mid, y+1.04, wall+.267, width, .87, .122, '#75563f')
    else for (let j = 0; j < 6; j++)
      box(mid, y+1.49-j*.181, wall+.306, width, .055, .231, '#905f40')
  }
  for (const u of [-3.94, -2.43, 2.43, 3.94])
    box(mid + u, 3.68, wall+.355, .103, 7.24, .153, '#6a4935')
  box(mid, 8.93, wall+.07, 4.26, .87, .16, frame)
  for (const u of [-1.39, 0, 1.39]) box(mid+u, 8.93, wall+.165, 1.32, .735, .056, '#415c6b')
}

// The pavilion sees the very same window groups from behind its glass.
// Its distant backdrop has no need for the narrowest frame details.
export function northWindows(box, origin, columns, interior = false) {
  const wall = interior ? .6 : 0
  if (columns === west) commonFront(box, origin, wall, interior)
  for (const [index, centre] of columns.entries()) {
    const u = centre - origin, lounge = index === 2
    const width = lounge ? 4.18 : 2.32
    box(u, 5.47, wall+.039, width, 10.78, .123, '#545358')
    for (const j of sections) {
      const bottom = .77 + j * 3.67, y = bottom + 1.26
      const lit = interior && (index + j * 3) % 7 === 1
      const glass = j === 0 ? '#333842' : '#243046'
      box(u, y, wall+.116, width-.11, 2.48, .055, lit ? '#ffce94' : glass, lit ? 'light' : 'matte')
      const panes = lounge ? 3 : 2
      for (let p = 1; p < panes; p++)
        box(u + width*(p/panes-.5), y, wall+.174, .104, 2.54, .09, frame)
      box(u, bottom+1.26, wall+.166, width, .048, .066, frame)
      box(u, bottom, wall+.166, width, .069, .173, frame)
      if (!interior) {
        // Recessed dark jambs at each side, clear of the projecting blades.
        for (const s of [-1,1])
          box(u+s*(width/2-.032), y, wall+.137, .064, 2.48, .178, frame)
      }
      if (interior)
        box(u, bottom+2.28, wall+.193, width, .482, .134, frame)
      else
        for (let row = 0; row < 4; row++)
          box(u, bottom+2.54-row*.149, wall+.256, width, .035, .254, frame)
    }
  }
}

// The landing meets a dark glazed return. The public views don't establish
// circulation inside this link, so all three leaves are closed scenery.
export function stairDoors(box, width) {
  box(0, 5.45, .067, width, 11.08, .274, '#2f3032')
  const levels = [.1, 4.15, 7.65, 10.94]
  for (const j of sections) {
    const floor = levels[j], height = levels[j+1]-floor
    const leaf = .275
    box(0, floor+height/2, .24, width-.15, height-.18, .102, '#242625')
    box(leaf, floor+1.15, .31, 1.18, 2.3, .078, frame)
    box(leaf, floor+1.25, .364, 1.02, 1.94, .045, '#29262a')
    box(leaf-.411, floor+1.092, .39, .034, .533, .056, '#b1b6b4')
    box(0, floor-.078, .302, width, .155, .225, frame)
  }
}
