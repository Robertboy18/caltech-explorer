const names =
  'Maya Jin Leo Noor Riley Alex Ana Sam Imani Kai Dev Mei Zoe Luca Asha Finn Emi Iris Alexi Ash Nina Theo Sol Ada Ravi Cam Elle Ben Eva Ali Ren Kit'.split(
    ' ',
  )
const subjects = [
  [
    'Physics',
    'I left my problem set at Bridge. If you see a page covered in tiny pendulums, that’s mine.',
  ],
  [
    'Biology',
    'The turtles have claimed the best sunny spot on campus. Go look by the rocks at Throop.',
  ],
  [
    'Math',
    'We tried proving the same lemma three ways. Want to guess how many worked?',
  ],
  [
    'Computer science',
    'I had a fifteen minute compile, so I took a lap around the mall. Still compiling.',
  ],
  [
    'Chemistry',
    'The lab’s done for today. I can finally get something at Red Door.',
  ],
  [
    'Astronomy',
    'I’ve got a shift tonight. Set the clock to Night and look up.',
  ],
  [
    'Mechanical engineering',
    'I fixed my bike and now I have two spare bolts. That’s normal, right?',
  ],
  [
    'Geology',
    'I keep getting distracted by the rocks at Turtle Pond. Some are older than complex life.',
  ],
]
const projects = [
  'We’re timing a pendulum with a phone camera. My lab partner is in charge of keeping the cat away.',
  'I’m learning to tell cells apart by their outlines. It feels like birdwatching through a microscope.',
  'I’m drawing a map you can color with just three pencils. Want to try the last region?',
  'I taught a robot to follow a line. It found a crack in the floor and left the room.',
  'I grew a blue crystal overnight. The photo is going straight on the fridge.',
  'I’ve been lining up images of the same sky to spot anything that moves.',
  'We’re building a tiny bridge out of pasta. Last year the glue weighed more than the noodles.',
  'I brought back a bag of sand from a field trip. Under the scope it looks like stained glass.',
]
const breaks = [
  'I’m saving that shady table for a friend. You can take the other chair.',
  'Hear the fountain? That’s how I know when to turn without looking up from my book.',
  'Someone left a chess puzzle on the board. I’ve walked past it three times today.',
  'Our drummer has an exam, so tonight’s rehearsal is just two basses and a flute.',
  'I’m hunting for a quiet place to call my grandma. She wants a tour of the orange trees.',
  'Do you know a shortcut to the library? I’ve been following someone who just turned around.',
  'My roommate baked enough bread for the whole hall. I’m on delivery duty.',
  'A squirrel just buried half a burrito. I think it saw me watching.',
  'I’m sketching the arches before the shadows move. Ten minutes, tops.',
  'We swapped playlists in lab. Apparently I’ve been missing out on Brazilian jazz.',
  'I got up early to run a lap and ended up photographing hummingbirds instead.',
  'I’m taking the long way back. The jacarandas are worth the detour.',
]
export function greeting(id, visit) {
  const topic = id % subjects.length
  const turn = (Math.floor(id / subjects.length) + visit) % 6
  if (turn === 0) return subjects[topic][1]
  if (turn === 3) return projects[topic]
  return breaks[(id + turn) % breaks.length]
}
export function student(i) {
  const [subject] = subjects[i % subjects.length]
  return {
    name:
      names[i % names.length] +
      ' ' +
      String.fromCharCode(65 + Math.floor(i / names.length)) +
      '.',
    subject,
    line: greeting(i, 0),
    visits: 0,
    id: i,
  }
}
export function schedule(hour) {
  return hour < 6 || hour >= 20 ? 3 : hour < 12 ? 0 : hour < 16 ? 1 : 2
}
export function chat(student, modal) {
  const { id, name, subject } = student,
    visit = student.visits++,
    line = greeting(id, visit),
    variant = (id + visit) % 3,
    key = 'caltech-friend-' + id
  let last
  try {
    last = localStorage.getItem(key)
  } catch {}
  const memory =
    last === 'coffee'
      ? 'Ready for another break?'
      : last === 'project'
        ? 'Back for a lab update?'
        : last === 'pond'
          ? 'Did you find the turtles?'
          : last === 'field'
            ? 'How was the game at North Field?'
            : last === 'ghost'
              ? 'You heard it too, right?'
              : 'Hey, I’m ' + name
  const choices = [
    [
      'What are you working on?',
      'project',
      line === projects[id % projects.length]
        ? subjects[id % subjects.length][1]
        : projects[id % projects.length],
    ],
    [
      'Coffee break',
      'coffee',
      [
        'Red Door? I’ll grab us a table outside.',
        'I’d love to. Give me five minutes to return this book.',
        'Tea for me. My hands are still shaking from the last espresso.',
      ][variant],
    ],
    [
      'Turtle Pond',
      'pond',
      [
        'Try the south bank. Look for little heads poking out between the rocks.',
        'Stand still on the bridge for a bit. The ripples usually give the turtles away.',
        'I counted seven on a log once. Then the log moved. Eight.',
      ][variant],
    ],
    [
      'Pickup soccer',
      'field',
      [
        'Meet at North Field. Come in through the gap in the fence by the tennis courts.',
        'We need a keeper. If you can catch a ball and yell “mine,” you’re hired.',
        'Bring a light shirt and a dark one. We pick teams at the field.',
      ][variant],
    ],
    [
      'Ghost stories',
      'ghost',
      id % 2
        ? 'The story goes that Feynman’s ghost starts a bongo solo every time a first-year drops a minus sign. Listen after dark.'
        : 'Someone swears Einstein’s ghost moved every deadline forward by a minute. Apparently relativity only works against undergrads.',
    ],
  ]
  modal(
    name + ' · ' + subject,
    '<p>' +
      memory +
      '</p><p>' +
      line +
      '</p><div class="row">' +
      choices
        .map(
          ([label, k]) =>
            '<button data-topic="' + k + '">' + label + '</button>',
        )
        .join('') +
      '</div><p id="reply" aria-live="polite"></p>',
  )
  for (const [, k, text] of choices)
    document.querySelector('[data-topic="' + k + '"]').onclick = () => {
      try {
        localStorage.setItem(key, k)
      } catch {}
      document.querySelector('#reply').textContent = text
    }
}
