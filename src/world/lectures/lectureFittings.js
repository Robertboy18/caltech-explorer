// Reference set in docs/interior-references.md. The stepped floors and
// movement envelopes stay fixed. All joinery dimensions are estimates.
import { painted } from '../../interiors/roomKit'
import { lectureHeight } from './lectureTiers'

const metal = '#928d84'
const black = '#22242b'
const cream = '#eadac1'
const sides = [-1, 1]

// Noyes has three tall, separately tracked board banks. The black reveal
// continues above the pelmet, between the stepped timber returns.
export function noyesFront({ box, panel, d, w }) {
  const z = -d
  const exit = painted(128, 48, c => {
    c.fillStyle = '#13583f'
    c.fillRect(0, 0, 128, 48)
    c.font = 'bold 42px sans-serif'
    c.fillStyle = '#bcffcf'
    c.textAlign = 'center'
    c.fillText('EXIT', 64, 39)
  })
  box(0, 3.32, z + .097, 9.11, 6.64, .198, '#2f2c2e')
  box(0, 5.94, z + .344, 12.05, .54, .416, '#e39c60', 'wood')
  for (const i of [-1.5, -.5, .5, 1.5])
    box(i * 2.77, 3.495, z + .245, .054, 6.31, .113, '#e7ac6f', 'wood')
  for (const side of sides) {
    const x = side * 5.32
    box(x, 1.23, z + .195, 1.456, 2.46, .13, '#484444')
    box(x, 1.19, z + .264, 1.319, 2.38, .084, black)
    box(x, .985, z + .341, 1.229, .075, .09, metal, 'metal')
    box(x + side * .37, 2.278, z + .343, .379, .074, .089, metal, 'metal')
    box(x, 4.09, z + .323, .182, 3.21, .401, '#4b3325')
    box(x, 2.631, z + .79, .491, .208, .256, '#514841')
    panel(x, 2.631, z + .922, .45, .172, exit)
    // The panels turn back towards the doors. Use the same rotation
    // around their centre so the recesses stay visible from the aisle.
    for (let j = 0; j < 4; j++)
      box(x, 2.884 + .796 * j, z + .6, 2.12, .766, .23, '#d7854e', 'wood', -.23 * side)
    box(side * (w - .078), 2.17, 0, .154, .16, d * 2, '#a1603d', 'wood', 0, -.204)
    box(side * 1.805, .5, z + 2.09, .028, .817, .03, '#5c3326', 'wood')
    box(side * 1.02, .5, z + 2.09, .028, .817, .03, '#5c3326', 'wood')
  }
  // The lectern top is 1.06 m above the demonstration floor.
  box(0, .14, z + 2.091, 4.17, .078, .029, '#633324', 'wood')
  box(0, .906, z + 2.091, 4.17, .063, .031, '#883d1e', 'wood')
  box(-1.23, 1.093, z + 1.63, .63, .069, .39, black)
  box(-1.23, 1.304, z + 1.809, .627, .361, .035, '#41434a', 'metal', 0, .18)
  box(.69, 1.063, z + 1.72, .33, .008, .27, '#e0dfd7', 'matte', -.12)
  box(1.58, 1.132, z + 1.61, .39, .146, .311, '#b6b3a8', 'metal')
  for (let i = 0; i < 3; i++)
    box(1.47 + i * .108, 1.157, z + 1.773, .067, .042, .017, black)
}

// Von Kármán's front wall has a pair of doors on the left and a light
// divider between two dark panels. The public classroom photo shows
// exposed plaster left of the boards and a podium in front of the right one.
export const karmanDivider = .616

export function karmanFront({ box, h, d, w }) {
  for (const s of sides) {
    box(s * (w - .1), 1.42, .11, .03, 2.84, d * 2 - .22, '#d4bca7')
    box(karmanDivider + s * 3.414, 3.841, -d + .172, .31, .421, .351, '#44434a')
    box(karmanDivider + s * 3.414, 3.841, -d + .354, .254, .352, .027, black)
    for (let j = -2; j <= 2; j++)
      box(s * (2.128 + j * .91), h - .01, -2.12, .319, .036, .181, '#f7f6f2', 'light')
  }
  box(karmanDivider, 2.017, -d + .178, .344, 4.036, .361, '#e7dbd3')
  box(-4.53, 2.435, -d + .078, .374, .14, .162, '#ffbda2', 'light')
}

// In the BBE photograph a dark blue exit is framed between two windows,
// with a lit marker above the cross rail. It is part of the side wall,
// separate from the working simulator exit at the rear.
export function broadDoor({ box, w }) {
  const z = 1.247, span = 1.121
  const high = lectureHeight('096', -w, z + span / 2)
  const low = lectureHeight('096', -w, z - span / 2)
  const head = 3.193
  box(-w + .143, (high + head) / 2, z, .085, head - high, span, '#223347')
  // The threshold is proud of the higher tread to avoid coplanar faces.
  box(-w + .153, (high + low) / 2, z, .109, high - low + .024, span, '#343538', 'metal')
  for (const side of sides)
    box(-w + .194, (high + head) / 2, z + side * .52, .065, head - high, .061, '#354658')
  box(-w + .199, 2.7, z, .049, .066, .998, '#354658')
  box(-w + .201, high + .98, z, .06, .062, .998, '#827e77', 'metal')
  box(-w + .212, 2.98, z, .059, .197, .401, '#293b39')
  box(-w + .25, 2.98, z, .016, .151, .352, '#93e8b8', 'light')
}
