// South stair between Red Door and Browne. The March 2024 walk
// (378–386 s) shows two flights and separate right-hand rails. Fit
// eight equal risers to the surveyed landings. Pitch and rail heights
// are estimated. Noses coincide with the room survey's 125 mm cells.
import { courtGuard } from './courtGuard.js'
const fronts = [149.5, 149.875, 150.25, 151.625, 152, 152.375, 152.75, 153.125, 153.46]
const axis = 21.24,
  foot = -1.39
export const courtLights = [
  [148.47, 23.54],
  [154.45, 22.38],
]
// The same short lights follow the edge of Page in the 2024 film.
export const pageLights = [
  [158.06,37.2],
  [157.36,56.2],
]
// Match the stored axes when selecting the outermost inset rows.
const zLow = Math.fround(19.98),
  zHigh = Math.fround(22.54)

export const courtSupport = {
  left: 148,
  right: 154,
  north: 19,
  south: 23,
  xs: [149.5, 149.875, 150.25, 150.625, 151.625, 153.125, 153.46, 153.54],
  zs: [zLow, zHigh],
  height(x, z, ground) {
    if (z < zLow || z > zHigh) return ground(x, z)
    const ramp = (start, run) => Math.min(1, Math.max(0, (x - start) / run))
    // Recess the ground 25 mm under each back edge. Flatten the soil
    // beneath the landing, then meet the deck beyond the final nose.
    return (
      foot +
      0.145 * ramp(149.5, 0.375) +
      0.34 * ramp(149.875, 0.75) +
      0.68 * ramp(151.625, 1.5) +
      0.17 * ramp(153.125, 0.335) +
      0.025 * ramp(153.46, 0.08)
    )
  },
}

export function diningStair(b, ground) {
  // Run from the exact 20 m survey edge up to the solid wall at
  // 22.48 m. Leaving a slit beside the hedge produced false landings.
  for (let i = 0; i < fronts.length - 1; i++) {
    const x = fronts[i],
      end = fronts[i + 1],
      y = foot + 0.17 * (i + 1)
    b.tread((x + end) / 2, y - 0.15, axis, end - x, 0.3, 2.48, '#b7afa1')
    // Recess on the vertical face. Avoid a second raised lip across
    // the landing that the wheels would pass through.
    b.box(x - 0.002, y - 0.033, axis, 0.006, 0.028, 2.425, '#82796d')
  }
  courtGuard(b)
  walkLights(b,ground,courtLights)
}

export function walkLights(b,ground,locations){
  for (const [x, z] of locations) {
    const y = ground(x, z)
    b.cyl(x, y + 0.349, z, 0.091, 0.748, '#533b33')
    b.cyl(x, y + 0.772, z, 0.069, 0.098, '#fff2ca')
    b.cyl(x, y + 0.853, z, 0.105, 0.064, '#403732')
    b.contacts?.circle(x, z, 0.105, y - 0.05, y + 0.885)
  }
}
