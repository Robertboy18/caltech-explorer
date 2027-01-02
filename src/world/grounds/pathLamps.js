// Estimated positions just inside mapped paving. Leave crossings open and
// stagger posts on parallel paths so adjacent pools of light stay distinct.
const row = (z, xs) => xs.map(x => [x, z])
// Short pedestrian lamps beside the reflecting pool, film h0VQHSMOjwg 1216.415s.
export const poolLamps = [[-61,82.1], [-36,82.1], [-61.25,102.94], [-36,101.1]]
// Shielded posts on the planted edge of Moore Walk by the Bechtel steps.
export const studyPosts = [[110.58,-266.48],[98.41,-266.5]]
export const pathLamps = [
  // Moore Walk, westbound to Chen
  ...row(-263.5, [201, 175, 148]),
  ...studyPosts, ...row(-265.7, [72, 36]),
  ...row(-266.1, [8, -20, -48, -81, -111]),
  ...row(-265.5, [-139, -171, -210]),

  // Beckman Auditorium approaches and parking lot walk
  [-93,-205.6], [-66,-212], [-35,-211.8], [-25.7,-195],
  [-59,-188], [-57,-150], [5,-207], [24.8,-181], [24.8,-152], [5,-141],

  // Church and Braun courtyard
  [-180,3.9], [-153,-3.3], [-127,-13.75], [-171.7,-26],
  [-151,-36], [-125.4,-32],

  // South end of Beckman Mall and walks to Parsons-Gates
  // Stay outside the two bends south of Schlinger and the turn to Crellin.
  [-107.65,-9.95], [-78.62,-10.56], [-49,-6], [-17,-3], [10,-10.7],
  [-69.9,8], [-65.4,36],
  [-40,12], [-39.2,39], [-23.6,29],
  // Lawn edge of the open walk south of the arcades. Leave the crossing
  // to the reflecting pool clear. The eastern stair is beyond the roof.
  ...row(63.35, [-83,-52.9,-24.2]), [10.15,59.73],

  // Reflecting pool and east of Turtle Pond
  [-89,80], [-91,102.4], ...poolLamps,
  [-11.3,112], [-12,73], ...row(77.8,[42,66,94]),
  ...row(105.6,[42,66,94]),

  // West and north approaches to Braun, and the lily ponds
  [-208,4.1], [-215,-17], [-169,-55], [-176,-77],
  [37,-21.3],

  // Engineering walk past Keck and Powell-Booth to Jorgensen
  [67.3,-55], [71,-80], [71,-101], [82,-26.5],
  [110,-27.2], [137,-18.5], [170,-18.3], [193,-17.6],

  // Holliston sidewalks and the walk east toward the tennis courts
  [218.4,-30], [235.7,-26], [260,-21.9], [286,-21.7], [312,-21.6],
]
