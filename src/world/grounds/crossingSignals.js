import { signalMast } from './signalMast'
import { pedestrianHead, trafficHead, trafficBulbs } from './signalHeads'

// Hill at San Pasqual (C36), then California by Cahill (A97 and D39).
// Low returns and lamp tips in LA B23 locate the masts. Heads, blade sizes
// and arm bends are estimates, with small shifts off the mapped walkways.
const S = 0,
  E = Math.PI / 2,
  N = Math.PI,
  W = -E
const posts = [
  { x: 358.11, z: -19.28, face: E, walk: [S], along: E, lamp: 1.08, blade: -1 },
  { x: 361.37, z: -23.12, face: S, walk: [E] },
  { x: 382.05, z: -19.53, face: W, walk: [S] },
  {
    x: 378.39,
    z: -22.98,
    face: S,
    walk: [W],
    along: W,
    lamp: 1.07,
    arm: { reach: 4.54, root: 5.16, tip: 6.56 },
  },
  { x: 358.19, z: -6.77, face: E, walk: [N], blade: 1 },
  {
    x: 361.66,
    z: -2.36,
    face: N,
    walk: [E],
    along: E,
    lamp: 1.07,
    arm: { reach: 4.82, root: 5.16, tip: 6.56 },
  },
  { x: 382.07, z: -7, face: W, walk: [N], along: W, lamp: 1.09, blade: 1 },
  { x: 378.75, z: -2.02, face: N, walk: [W] },

  { x: -40.6, z: 190.05, face: S, walk: [S], paired: true },
  {
    x: -46.12,
    z: 190.12,
    face: E,
    walk: [],
    along: S,
    lamp: 1.08,
    arm: { reach: 4.58, root: 5.35, tip: 6.35 },
  },
  {
    x: -33.4,
    z: 206.67,
    face: W,
    walk: [N, W],
    along: N,
    lamp: 1.05,
    arm: { reach: 3.7, root: 5.25, tip: 6.62 },
  },
  { x: -57.9, z: 207.38, face: E, walk: [E], along: N, lamp: 2.32 },
]
const iron = '#413c39'

function visit(ground, { mast, head, blade }) {
  for (const post of posts) {
    const { x, z, face, along, paired, arm } = post
    const y = ground(x, z)
    mast?.(post, y)
    for (const across of paired ? [-0.27, 0.27] : [0]) {
      head(
        x + 0.24 * Math.sin(face) + across * Math.cos(face),
        y + 3.6,
        z + 0.24 * Math.cos(face) - across * Math.sin(face),
        face,
      )
    }
    if (arm) {
      const u = arm.reach * Math.sin(along),
        v = arm.reach * Math.cos(along)
      head(
        x + u + 0.225 * Math.sin(face),
        y + arm.tip - 0.15,
        z + v + 0.225 * Math.cos(face),
        face,
        true,
      )
    }
    if (post.blade) blade(x, y + 2.84, z + 0.52 * post.blade)
  }
}

export function crossingPosts(b, ground) {
  const contact = (x, y, z, w, h, d, a = 0) =>
    b.contacts?.box?.(x, z, w, d, a, y - h / 2, y + h / 2)
  visit(ground, {
    mast({ x, z, face, along, lamp, arm, paired, walk }, y) {
      signalMast(b, x, y, z, lamp ? 9.3 : 4.23, along, lamp, arm)
      // Clamps hold the signal off the pole. The two south-facing units
      // on the north island sit side by side on one bracket.
      for (const side of [-1, 1])
        b.box(
          x + 0.068 * Math.sin(face),
          y + 3.6 + side * 0.42,
          z + 0.068 * Math.cos(face),
          paired ? 0.68 : 0.12,
          0.068,
          0.16,
          iron,
          face,
        )
      for (const a of walk) {
        const u = Math.sin(a),
          v = Math.cos(a),
          reach = walk.length === 2 ? 0.372 : 0.241
        b.box(x + (u * reach) / 2, y + 2.46, z + (v * reach) / 2, 0.097, 0.074, reach, iron, a)
        pedestrianHead(b, x + u * reach, y + 2.46, z + v * reach, a)
        contact(x + u * reach, y + 2.47, z + v * reach, 0.46, 0.48, 0.23, a)
      }
      if (paired) {
        b.box(x + 0.098, y + 1.19, z, 0.056, 0.37, 0.172, '#211f1c')
        b.box(x + 0.139, y + 1.09, z, 0.032, 0.069, 0.069, '#aea79b')
        contact(x + 0.115, y + 1.19, z, 0.079, 0.37, 0.17)
      }
    },
    head(x, y, z, a, high = false) {
      trafficHead(b, x, y, z, a, high)
      contact(x, y, z, high ? 0.55 : 0.47, high ? 1.36 : 1.2, high ? 0.29 : 0.235, a)
    },
    blade(x, y, z) {
      b.box(x, y, z, 0.9, 0.3, 0.02, '#13523d', E)
      contact(x, y, z, 0.9, 0.3, 0.02, E)
    },
  })
}

// Use exactly the same world space centres for geometry and animated lights.
export function crossingLights(lights, ground, label) {
  visit(ground, {
    head: (...args) => trafficBulbs(lights, ...args),
    blade: (x, y, z) => label(x, y, z, E, 'HILL AVE', 0.88, 0.29, 'hill', 0.014),
  })
}
