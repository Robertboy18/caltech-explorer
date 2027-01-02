// The two soccer pitches: centre x and z, heading, length and width. Shared
// by the turf drawing, the goals and the ball.
// Touchlines in Esri World Imagery put North Field at 115 by 72 yards.
// South Field's fainter lines fit the 100 by 60 m default within a metre.
// The diamond's foul lines cross the north pitch on the multi-use turf.
export const pitches = [
  [-99.4, 333.3, Math.PI / 2, 105.16, 65.84],
  [-114.5, 503.2, -0.008, 100, 60],
]
