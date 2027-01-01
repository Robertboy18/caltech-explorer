// Freestanding furled terrace umbrella, after C31 frames 626-628.
// Visual only: the caller adds contact.

const DARK = '#34312f'
const BLUSH = '#b59a93'
const TAUPE = '#9d8981'

const FOLDS = 14 // seven pleats, alternating ridge and valley
const HEM = [1.56, 1.65, 1.59, 1.68, 1.57, 1.64, 1.61, 1.67, 1.58, 1.66, 1.6, 1.69, 1.57, 1.63]

// Points around the pole; odd points take the valley radius.
function ring(x, z, y, turn, sides, ridge, valley, height) {
  return Array.from({ length: sides }, (_, i) => {
    const angle = turn + (i * Math.PI * 2) / sides
    const r = i % 2 ? valley : ridge
    const h = Array.isArray(height) ? height[i] : height
    return [x + Math.cos(angle) * r, y + h, z + Math.sin(angle) * r]
  })
}

function band(b, low, high, color, alternate = color) {
  for (let i = 0; i < low.length; i++) {
    const j = (i + 1) % low.length
    const odd = i % 2
    b.quad(low[i], low[j], high[j], high[i], odd ? alternate : color, odd ? 0.9 : 1)
  }
}

/**
 * @param {{ quad: Function }} b double-sided quad builder
 * @param {number} x
 * @param {number} z
 * @param {number} y terrace level
 * @param {number} turn radians about the pole, from +x toward +z
 */
export function furled(b, x, z, y, turn) {
  const round = (sides, ridge, valley, height) => ring(x, z, y, turn, sides, ridge, valley, height)

  band(b, round(8, 0.23, 0.23, 0), round(8, 0.034, 0.034, 0.06), DARK)
  band(b, round(4, 0.034, 0.034, 0.06), round(4, 0.034, 0.034, 2.74), DARK)

  const belly = round(FOLDS, 0.3, 0.18, 2.08)
  band(b, round(FOLDS, 0.255, 0.15, HEM), belly, BLUSH, TAUPE)
  band(b, belly, round(FOLDS, 0.058, 0.04, 2.74), BLUSH, TAUPE)

  // Pleated cap over the gathered neck.
  band(b, round(FOLDS, 0.11, 0.072, 2.72), round(FOLDS, 0.012, 0.012, 2.825), BLUSH, TAUPE)

  // Octahedral tuft.
  const bottom = [x, y + 2.81, z]
  const top = [x, y + 2.88, z]
  const waist = round(4, 0.028, 0.028, 2.845)
  for (let i = 0; i < 4; i++) {
    b.quad(waist[i], bottom, waist[(i + 1) % 4], top, TAUPE, 1)
  }
}
