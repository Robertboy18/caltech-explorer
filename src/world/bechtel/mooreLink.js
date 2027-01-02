import { facade } from '../kit/campus'
import {
  eastBorders,
  eastRim,
  serviceCorners,
  serviceDeck,
  serviceLip,
  lipWidth,
  westJoint,
} from './mooreLinkPlan'

// Moore Walk edges of the east residence. B23 upper returns on three sides
// run near 16.36 m. The width of the concrete curb is estimated.
export function studyRim(b, y) {
  b.box(107.89, y + 4.016, -276.682, 14.86, 0.188, 0.134, '#959188')
  for (const [l, r, t, d] of eastBorders) {
    b.box(
      (l + r) / 2,
      y + (eastRim + 11.01) / 2,
      (t + d) / 2,
      r - l,
      eastRim - 11.01,
      d - t,
      '#a6a39b',
    )
    b.box(
      (l + r) / 2,
      y + eastRim - 0.046,
      (t + d) / 2,
      r - l + 0.018,
      0.092,
      d - t + 0.018,
      '#c9c3b6',
    )
  }
}

const wall = '#999387',
  lip = '#c2bbaf',
  joint = '#938a7d'

// In the March 2024 walkthrough the dining pavilion ends in a timber
// reveal and charcoal standing seams. The low service link behind it is
// solid concrete, set back by nearly two metres from the dark frontage.
export function mooreLink(b, y) {
  const [left, right, back, corner] = serviceCorners
  const pt = ([x, z], h) => [x, y + h, z]
  const face = (a, c, lo, hi, tint) => b.quad(pt(a, lo), pt(c, lo), pt(c, hi), pt(a, hi), tint)
  const top = (a, c, d, e, h, tint) => b.quad(pt(a, h), pt(c, h), pt(d, h), pt(e, h), tint)
  top(left, right, back, corner, serviceDeck, '#dbd7cf')
  for (const [l, r, sign] of [
    [left, right, -1],
    [back, corner, 1],
  ]) {
    const inset = ([x, z]) => [x > 100 ? x : westJoint(z + sign * lipWidth), z + sign * lipWidth]
    const A = inset(l),
      B = inset(r)
    const setback = sign < 0 ? 0.042 : 0.071
    const front = ([x, z]) => [x > 100 ? x : westJoint(z + sign * setback), z + sign * setback]
    face(front(l), front(r), -0.82, serviceLip, sign < 0 ? wall : '#405960')
    face(B, A, serviceDeck, serviceLip, lip)
    top(l, r, B, A, serviceLip, lip)
    const width = Math.hypot(r[0] - l[0], r[1] - l[1])
    const edge = facade(
      b,
      (l[0] + r[0]) / 2,
      y,
      (l[1] + r[1]) / 2 + sign * setback,
      Math.atan2(l[1] - r[1], r[0] - l[0]),
    )
    face(l, r, serviceLip - 0.14, serviceLip, lip)
    top(front(l), front(r), r, l, serviceLip - 0.14, lip)
    if (sign < 0) {
      for (const u of [-1, 1]) edge.box((u * width) / 6, 1.76, 0.002, 0.018, 4.26, 0.019, joint)
      edge.box(0, 3.72, 0.002, width, 0.021, 0.016, joint)
    } else {
      // Retain the north glazing inside the mapped return.
      for (let i = 0; i <= 3; i++)
        edge.box(width * (i / 3 - 0.5), 1.97, 0, 0.075, 3.94, 0.12, '#343537')
      edge.box(0, 3.01, 0, width, 0.085, 0.11, '#343537')
      edge.box(0, 4.08, 0, width, 0.4, 0.13, wall)
    }
  }
  // Close the acute ends where the tilted glass run meets the outer skin.
  const graphite = '#353538'
  for (const [a, c] of [
    [
      [89.55, -278.03],
      [89.55, -277.59],
    ],
    [
      [89.55, -277.59],
      [94.62, -277.59],
    ],
    [[94.62, -277.59], left],
  ])
    face(a, c, -0.68, 3.88, graphite)
  b.box(92.085, y - 0.26, -278.51, 5.07, 1.17, 1.8, '#393738')
  for (let k = 0; k < 14; k++) {
    const x = 89.55 + ((k + 0.5) * 5.07) / 14
    b.box(x, y + 1.76, -277.574, 0.025, 4.23, 0.039, '#222329')
  }
  face([86.98, -280.01], [89.55, -278.03], -0.47, 3.87, '#ab683c')
  b.box(89.41, y + 1.76, -278.018, 0.27, 4.24, 0.19, '#98592f')
}
