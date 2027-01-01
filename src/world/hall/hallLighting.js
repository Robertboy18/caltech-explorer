import { arcadePosts, endBand, hall, screenDepth } from './hallPlan'

// Ceiling of the two side arcades. The south walk (21:04 and 21:12) shows a
// seam along the ceiling, panels across it and one small pale rectangular
// fixture per bay. Sizes and offsets are estimates, +/- 0.4 m for the row of
// fixtures. The north side is not confirmed and mirrors the south.
const middle = [-77.5, 92]
const fixture = { r: 8.8, width: 0.3, depth: 0.22, height: 0.08, inset: 0.01 }
// The seam position is a guess that clears the fixtures over their whole
// range. Panels 3.6 m wide leave each fixture near the centre of its panel.
const joint = { r: 9.6, width: 0.02, drop: 0.008 }
const panelJoints = [-9, -5.4, -1.8, 1.8, 5.4, 9]
// Joints start just inside the ground-floor wall, which faces r = 6.755,
// and stop at the arched wall and the end bands.
const inner = 6.7,
  outer = screenDepth,
  end = endBand.r - endBand.depth / 2
// Neither swatch is a bulb, so the fixtures add no light at night.
const pale = '#efeee8',
  grey = '#9b9791'

export function hallLighting(b, y) {
  const [x, z] = middle,
    ceiling = y + hall.soffit,
    half = joint.width / 2
  for (const s of [-1, 1]) {
    // A strip facing down, from u to U along the face and r to R out from it.
    const strip = (u, U, r, R) => {
      const [near, far] = s > 0 ? [z + r, z + R] : [z - R, z - r],
        h = ceiling - joint.drop
      b.quad([x + u, h, near], [x + U, h, near], [x + U, h, far], [x + u, h, far], grey)
    }
    strip(-end, end, joint.r - half, joint.r + half)
    // Each cross joint is split at the seam, so no two strips overlap.
    for (const u of panelJoints) {
      strip(u - half, u + half, inner, joint.r - half)
      strip(u - half, u + half, joint.r + half, outer)
    }
    // The top of each fixture sits inside the slab, clear of its underside.
    for (let i = 1; i < arcadePosts.length; i++)
      b.box(
        x + (arcadePosts[i - 1] + arcadePosts[i]) / 2,
        ceiling + fixture.inset - fixture.height / 2,
        z + s * fixture.r,
        fixture.width,
        fixture.height,
        fixture.depth,
        pale,
      )
  }
}
