import { eventView } from '../map/routes'

// Each destination is an outdoor place to look from. A building entrance
// can be on the opposite side. Angles follow the same convention as the
// first-person camera and the map's arrival arrow.
export const hunts = [
  {
    name: 'Shapes of science',
    note: 'From the auditorium lawn to the astronomers’ windows',
    clues: [
      {
        name: 'Beckman Auditorium',
        slug: 'beckman',
        walk: [-22, -110],
        face: 0,
        zones: [
          [-22, -119, 19],
          [-22, -146, 13],
        ],
        clue: 'At the north end of the Mall, find the white auditorium. Follow the columns with your eyes.',
        question: 'What shape do the columns trace?',
        options: ['A square', 'A circle', 'Two parallel rows'],
        right: 1,
        fact: 'Thirty-two tapered columns wrap around the auditorium. Inside, the hanging lights were designed to look like atoms.',
        page: 3,
      },
      {
        name: 'Resnick Sustainability Center',
        slug: 'resnick',
        walk: [-173, -137],
        face: -2.38,
        zones: [
          [-173, -137, 17],
          [-183, -118, 16],
        ],
        clue: 'Head west to the glass front of the building where researchers study sustainability. Stand back on the lawn.',
        question: 'Which pattern crosses the glass?',
        options: ['A row of arches', 'Round openings', 'Diagonal stripes'],
        right: 2,
        fact: 'Behind that glass, a timber frame links the floors. The center opened in 2024.',
        page: 4,
      },
      {
        name: 'Throop Memorial Garden',
        slug: 'turtle-pond',
        walk: [7.7, 103.85],
        face: 0.06,
        zones: [[9, 98, 12]],
        clue: 'Cross to the garden just east of the reflecting pool. Look down at the little pools where turtles bask.',
        question: 'What lines the edge of the water?',
        options: ['Boulders', 'Blue tiles', 'A steel railing'],
        right: 0,
        fact: 'The garden occupies the site of Throop Hall. A 1971 earthquake cracked the façade of the old building.',
        page: 9,
      },
      {
        name: 'Cahill Center',
        slug: 'cahill',
        walk: [-120, 202],
        face: 2.39,
        zones: [
          [-120, 202, 19],
          [-91, 216, 22],
          [-72, 226, 13],
        ],
        clue: 'Cross California Boulevard toward the astronomy building. Look above the glass lobby at the long face toward campus.',
        question: 'How do the windows cut through the terra-cotta?',
        options: ['Tall narrow slits', 'Horizontal bands', 'Circular portholes'],
        right: 1,
        fact: 'The architects used terra-cotta panels on this 2009 building to echo the colors of old campus.',
        page: 8,
      },
    ],
  },
  {
    name: 'Life on Olive Walk',
    note: 'Coffee, a traveling cannon and two House traditions',
    clues: [
      {
        name: 'Red Door Marketplace',
        slug: 'red-door',
        walk: [145, 13],
        face: -2.43,
        zones: [
          [142, 20, 16],
          [137, 43, 15],
        ],
        clue: 'Find the outdoor tables at the campus café named for a color. Look at what shades the tables closest to the doors.',
        question: 'What stands over the tables?',
        options: ['Canvas sails', 'A tiled arcade', 'Patio umbrellas'],
        right: 2,
        fact: 'Red Door moved into Hameetman Center in 2019. Inside the simulation, the pastry case marks the ordering line.',
        page: 6,
      },
      {
        name: 'Fleming cannon',
        slug: 'fleming-cannon',
        walk: [192.73, 94.04],
        face: 2.116,
        zones: [[196, 97, 9]],
        clue: 'On the south side of Olive Walk, look for a traveler that made it all the way to MIT in 2006. Check its wheels.',
        question: 'What do you see between each hub and rim?',
        options: ['Spokes', 'Solid wood', 'A mesh screen'],
        right: 0,
        fact: 'MIT students moved the cannon to Cambridge in 2006. Students from Caltech went east to bring it home.',
        url: 'https://www.caltech.edu/about/news/caltechs-cannon-headed-back-pasadena-mit-1128',
      },
      {
        name: 'North Houses porch',
        slug: 'porch-clock',
        walk: [210.123, 90.656],
        face: -0.32,
        zones: [[209, 90, 8]],
        clue: 'Cross Olive Walk and head a little east. Look up at the edge of the long porch between Page and Lloyd.',
        question: 'What hangs above the covered walk?',
        options: ['A bronze bell', 'A round clock', 'A weather vane'],
        right: 1,
        fact: 'The porch clock in the simulation keeps Pasadena time. These North Houses came decades after the residences across Olive Walk.',
        page: 10,
      },
      {
        name: 'Lloyd Light Tree',
        slug: 'light-tree',
        walk: eventView,
        face: -1.386,
        zones: [[-10, 103, 10]],
        clue: 'Head west to the reflecting pool. Stand on the east bank and look across to the tallest building. Use the night view to see Lloyd’s winter display.',
        question: 'What tops the tree in the night view?',
        options: ['A star', 'A crescent', 'A beaver'],
        right: 0,
        fact: 'Lloyd students hang lights down nine stories of Caltech Hall. Try the second display to see the House name in gold.',
        url: 'https://lloyd.caltech.edu/lloyd/index',
        night: true,
      },
    ],
  },
]

export function goalFor(c) {
  const [x, z] = c.walk
  return { name: c.name, x, z, walk: c.walk, pointLabel: 'Clue viewpoint', face: c.face }
}

export function nearby(c, p) {
  return c.zones.some(([x, z, r]) => (p.x - x) ** 2 + (p.z - z) ** 2 <= r * r)
}

// Only the active chapter and solved counts persist. Invalid cookies
// cannot inject content, reveal answers or invent completed chapters.
export function decode(value) {
  const empty = { active: -1, counts: hunts.map(() => 0) }
  if (!value || !/^(-1|0|1)\.[0-4]\.[0-4]$/.test(value)) return empty
  const [active, ...counts] = value.split('.').map(Number)
  if (active !== -1 && !hunts[active].clues[counts[active]]) return empty
  return { active, counts }
}
export function encode({ active, counts }) {
  return [active, ...counts].join('.')
}
export function begin(book, i) {
  const counts = [...book.counts]
  if (counts[i] === hunts[i].clues.length) counts[i] = 0
  return { active: i, counts }
}
export function currentClue({ active, counts }) {
  return hunts[active]?.clues[counts[active]]
}
export function answer(book, clue, choice, present) {
  if (!present || !clue || clue !== currentClue(book) || clue.right !== choice) return book
  const i = book.active,
    counts = [...book.counts]
  counts[i]++
  return { active: counts[i] === hunts[i].clues.length ? -1 : i, counts }
}
