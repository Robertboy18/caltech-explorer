import {
  loungeWest as west, loungeEast as east, loungeHeight, crestZ,
  hallDeck, hallRim, hallPeak, hallRing, inset, insetTile, plant,
} from './dabneyPlan'
import { eaveBoards } from '../houses/tileTrim'

const tile = '#af6549', coping = '#dfd2b9'

// The raised parapet, the tiled inset and the plant on the upper hall.
function upperHall(b, ring, wall) {
  let [x, z] = ring.at(-1)
  for (const [X, Z] of ring) {
    const w = Math.hypot(X - x, Z - z)
    // Rings run with the hall on this side. Keep the outer face on the wall.
    const u = (x + X) / 2 + (Z - z) / w * .12, v = (z + Z) / 2 - (X - x) / w * .12,
      angle = Math.atan2(z - Z, X - x)
    b.box(u, (hallDeck + hallRim - .07) / 2, v, w, hallRim - hallDeck - .07, .24, wall, angle)
    b.box(u, hallRim - .035, v, w + .06, .07, .3, coping, angle)
    x = X
    z = Z
  }
  const { west: back, north, south } = inset
  const high = insetTile(back), low = insetTile(west)
  b.quad([back, high, north], [back, high, south], [west, low, south], [west, low, north], tile, 1)
  eaveBoards(b, [west, low, north], [west, low, south])
  // The deck's wall behind the tile and the closed ends of the slope.
  b.quad([back, high, north], [back, high, south], [back, hallDeck, south], [back, hallDeck, north], wall, .8)
  for (const end of [north, south])
    b.quad([back, high, end], [west, low, end], [west, hallDeck, end], [back, hallDeck, end], wall, .8)
}

function rooftopPlant(b) {
  for (const [l, t, r, d] of plant) {
    const x = (l + r) / 2, z = (t + d) / 2, w = r - l, depth = d - t, lid = hallPeak - .12
    b.box(x, (hallDeck + lid) / 2, z, w - .08, lid - hallDeck, depth - .08, '#c5c2b9')
    b.box(x, hallPeak - .06, z, w, .12, depth, '#e4e2dc')
    // Panel joints and louvres are estimates and disappear at range.
    b.fine?.(() => {
      const n = Math.ceil(depth / 2.5)
      for (const s of [-1, 1]) {
        const side = x + s * (w / 2 - .035)
        for (let i = 1; i < n; i++)
          b.box(side, (hallDeck + lid) / 2, t + depth * i / n, .03, lid - hallDeck, .035, '#a5a297')
        for (let i = 0; i < n; i += 2) for (let j = 0; j < 5; j++)
          b.box(side, hallDeck + .34 + j * .14, t + depth * (i + .5) / n, .05, .06, depth / n - .5, '#8d8e87')
      }
    })
  }
}

// Two casements on the hall's east face, above the lounge roof, in the top
// tier of the courtyard beside it.
function eastSashes(b, wall) {
  for (const z of [49.4, 54]) {
    const pane = (y, dz, w, h, d, c) => b.box(west + d, y, z + dz, .04, h, w, c)
    pane(11, 0, 1.09, 1.62, .03, '#423f35')
    pane(11, 0, .94, 1.48, .07, '#315565')
    for (const s of [-1, 0, 1]) pane(11, s * .313, .031, 1.48, .11, '#295858')
    for (const s of [-1, 0, 1]) pane(11 + s * .37, 0, .94, .03, .11, '#295858')
    pane(10.19, 0, 1.21, .11, .13, '#c2b49c')
    pane(11.82, 0, 1.15, .1, .09, wall)
  }
}

// Split the flat west block exactly on the two slightly oblique eaves.
// The roof shader adds the barrel courses without high-frequency geometry.
export function dabneyRoof(b, p, top, wall) {
  const edge = (a, end) => {
    const [x,z]=a, [X,Z]=end
    return [west,z+(Z-z)*(west-x)/(X-x)]
  }
  const north=edge(p[0],p[1]), south=edge(p[5],p[4])
  const deck=hallRing(p)
  const point=([x,z])=>[x,loungeHeight(z),z]
  const nw=point(north),ne=point(p[0]),sw=point(south),se=point(p[5])
  const rw=point([west,crestZ]),re=point([east,crestZ])
  b.quad(nw,rw,re,ne,tile,.83)
  b.quad(se,re,rw,sw,tile,.83)
  // The tall hall wall backs onto the two slopes. The paired
  // triangular ends on the east sit above the lower service wing.
  const up=([x,,z])=>[x,top,z], low=([x,,z])=>[x,-4,z]
  for(const [a,c] of [[sw,rw],[rw,nw]]) b.quad(a,c,up(c),up(a),wall,.7)
  for(const [a,c] of [[se,re],[re,ne]]) b.quad(low(a),low(c),c,a,wall,.56)
  upperHall(b, deck, wall)
  rooftopPlant(b)
  eastSashes(b, wall)
  const cx=(east+west)/2
  // A short roll cap with a shaded shoulder along the ridge.
  const cap='#be7556'
  const arc = (x,i) => {
    const a=i*Math.PI/4, z=crestZ+Math.sin(a)*.115
    const y=Math.abs(i)===2 ? loungeHeight(z) : rw[1]+Math.cos(a)*.12-.044
    return [x,y,z]
  }
  for (let j=-2;j<2;j++) {
    const a=arc(east,j), c=arc(east,j+1)
    b.quad(arc(west,j),arc(west,j+1),c,a,cap,.94)
    for (const v of [re,a,c]) b.vertex(...v,cap,.68)
  }
  for(const [a,c] of [[nw,ne],[se,sw]]) {
    const yaw=Math.atan((a[2]-c[2])/(c[0]-a[0]))
    b.box(cx,(a[1]+c[1])/2-.103,(a[2]+c[2])/2,east-west,.18,.24,'#70432e',yaw)
    b.box(cx,(a[1]+c[1])/2-.027,(a[2]+c[2])/2,east-west,.06,.29,tile,yaw)
  }
  return deck
}
