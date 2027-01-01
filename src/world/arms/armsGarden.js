import { hedge } from '../grounds/walkDetails'

// The clipped bed between the walkway and the south screen in the
// Facilities photograph. Use bed 672 for the extent. Growth is estimated.
export function armsGarden(b, ground) {
  for (const [z, h] of [
    [143.03, 1.33],
    [143.91, 0.81],
  ]) {
    hedge(b, ground, -129.38, z, 3.87, 0, h)
    const y = ground(-127.45, z)
    b.contacts?.box(-127.45, z, 4.68, 0.92, 0, y - 0.28, y + h)
  }
}
