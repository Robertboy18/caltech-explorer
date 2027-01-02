// The welcome banner on the third-base backstop, from the September 2024 walk
// (EKd2U2vM5dw) at 2949-2955 s: crimson with white lettering and a beaver mark
// at each end. Its right part is in direct sun there and washes out to white,
// as the screen below it does. Sizes are estimates, fitted to that view so the
// two surveyed cypresses stand clear of the ends.
import { engrave } from '../broad/broadLettering'
import { athleticMark } from './athleticMark'

export const banner = { left: 2.5, right: 7.6, bottom: 2.35, top: 3.8 }

const crimson = '#b02a3e',
  white = '#fff5df',
  navy = '#232338',
  rim = '#626564'
const lettering = 0.151
const markWidth = 0.86,
  markInset = 0.58,
  markHeight = 3.07,
  segments = 12

// athleticMark draws discs and two teeth on a canvas. Keep them as shapes.
function markShapes() {
  const shapes = []
  let disc
  athleticMark({
    fillStyle: '',
    beginPath() {},
    arc(x, y, r) {
      disc = [x, y, r]
    },
    fill() {
      shapes.push({ disc, color: this.fillStyle })
    },
    fillRect(x, y, w, h) {
      shapes.push({ rect: [x, y, w, h], color: this.fillStyle })
    },
  })
  return shapes
}
const mark = markShapes()

// The same flat beaver as on the gym pads, in thin layers on the banner.
function beaver(b, at, u, y) {
  // The canvas mark is 296 wide about (256, 192), with y running down.
  const scale = markWidth / 296
  mark.forEach(({ disc, rect, color }, layer) => {
    const point = (px, py) =>
      at(u + (px - 256) * scale, y - (py - 192) * scale, 0.133 + layer * 0.0012)
    if (rect) {
      const [x, top, w, h] = rect
      b.quad(
        point(x, top + h),
        point(x + w, top + h),
        point(x + w, top),
        point(x, top),
        color,
      )
      return
    }
    const [x, py, r] = disc
    const turn = (k) => {
      const a = (k * 2 * Math.PI) / segments
      return point(x + r * Math.cos(a), py + r * Math.sin(a))
    }
    for (let k = 0; k < segments; k++)
      for (const p of [point(x, py), turn(k), turn(k + 1)]) b.vertex(...p, color)
  })
}

// `at` maps a distance along the backstop, a height and an offset from it.
export function welcomeBanner(b, at, yaw) {
  const { left, right, bottom, top } = banner
  const middle = (left + right) / 2,
    width = right - left
  b.box(...at(middle, (bottom + top) / 2, 0.097), width, top - bottom, 0.065, crimson, yaw)
  for (const y of [bottom, top])
    b.box(...at(middle, y + (y === top ? 0.019 : -0.019), 0.099), width + 0.05, 0.038, 0.08, rim, yaw)
  b.fine(() => {
    const write = (words, centre, span, y, cap, color) =>
      engrave(
        (path) => b.quad(...path.map(([u, v]) => at(u, v, lettering)), color),
        words,
        centre - span / 2,
        span,
        y,
        cap,
        false,
        0.8,
      )
    write('WELCOME TO', middle, 2, 3.36, 0.23, white)
    write('CALTECH ATHLETICS', middle, 2.9, 2.93, 0.25, white)
    write('HOME OF THE BEAVERS', middle, 2.9, 2.55, 0.19, navy)
    for (const u of [left + markInset, right - markInset]) {
      write('CALTECH', u, 0.84, 3.49, 0.15, white)
      beaver(b, at, u, markHeight)
      write('BEAVERS', u, 0.84, 2.5, 0.14, white)
    }
  })
}
