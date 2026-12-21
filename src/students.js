import { friendActions, friendship } from './friends'
import { research } from './research'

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
export const studentCount = subjects.length * research.Physics.length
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
export function greeting(id, visit, weather) {
  if (weather === 'rain' && (id + visit) % 3 === 0)
    return 'I thought I could beat the rain. I’m taking the arcade back.'
  if (weather === 'after' && (id + visit) % 5 === 0)
    return 'Have you seen the mountains since the rain stopped?'
  const topic = id % subjects.length
  const turn = (Math.floor(id / subjects.length) + visit) % 6
  if (turn === 0) return subjects[topic][1]
  return breaks[(id + turn) % breaks.length]
}
// A friend picks up where their subject's first story left off.
const catchUps = [
  'I found the pendulum problem set. It was in my bag the whole time.',
  'The turtles were out again this morning. I waved for both of us.',
  'Two of the three proofs survived. I’m calling that a win.',
  'It finally compiled. I took a second lap to celebrate.',
  'Lab ran short today, so I owe you a coffee at Red Door.',
  'I’m hoping for clear skies tonight. I’ll save you a turn at the eyepiece.',
  'I worked out where one of the spare bolts goes. The other one is yours.',
  'I named one of the pond rocks after you. It’s the sturdy one.',
]
const hellos = [
  'There you are! I hoped we’d cross paths.',
  'Good timing. I needed a break.',
  'Hey, friend. How’s the exploring going?',
  'You again! This is turning into the best part of my day.',
]
export function friendLines(id, visit, walking) {
  return {
    welcome: walking ? 'Lead the way. I’m right behind you.' : hellos[(id + visit) % hellos.length],
    line: visit % 2 ? undefined : catchUps[id % subjects.length],
  }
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
    project: research[subject][Math.floor(i / subjects.length)],
    line: greeting(i, 0),
    visits: 0,
    id: i,
  }
}
export function schedule(hour) {
  return hour < 6 || hour >= 20 ? 3 : hour < 12 ? 0 : hour < 16 ? 1 : 2
}
export function chat(student, modal, weather, buddies) {
  const { id, name, subject, project } = student
  const title = name
  if (student.fall) {
    modal(title, "<p>Ow, why'd you do that!</p>", 'chat')
    return
  }
  const [professor, description, profile] = project
  const visit = student.visits++,
    variant = (id + visit) % 3,
    key = 'caltech-friend-' + id
  let last
  try {
    last = localStorage.getItem(key)
  } catch {}
  // Count conversations as friends on their own, so the first one after
  // making friends opens with the friend's own line.
  const pal =
    friendship(id).friend &&
    friendLines(id, (student.reunions = (student.reunions ?? -1) + 1), buddies?.current() === id)
  const line =
    (student.hour >= 20 || student.hour < 6) && !visit && subject === 'Astronomy'
      ? 'I’m checking what’s up tonight. Try the telescope in the clock menu.'
      : pal?.line || greeting(id, visit, weather)
  const memory = pal
    ? pal.welcome
    : last === 'coffee'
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
    ['What are you working on?', 'project', description],
    [
      'Coffee break',
      'coffee',
      [
        student.hour < 10 ? 'Morning coffee at Red Door? I’m in.' : 'Red Door? I’ll grab us a table outside.',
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
    title,
    `<p class="subject">${subject}</p><p class="welcome">${memory}</p><p>${line}</p>
    <div class="topics" role="group" aria-label="Conversation topics">
      ${choices
        .map(
          ([label, k]) =>
            `<button data-topic="${k}" aria-pressed="false">${label}</button>`,
        )
        .join('')}
    </div><div id="reply" aria-live="polite"></div>`,
    'chat',
  )
  const reply = document.querySelector('#reply')
  const discuss = buddies && friendActions(id, last, buddies)
  const buttons = document.querySelectorAll('.topics button')
  for (const [, k, text] of choices)
    document.querySelector('[data-topic="' + k + '"]').onclick = (event) => {
      try {
        localStorage.setItem(key, k)
      } catch {}
      for (const button of buttons)
        button.setAttribute(
          'aria-pressed',
          String(button === event.currentTarget),
        )
      reply.textContent = text
      if (k === 'project') {
        const credit = document.createElement('strong')
        const link = document.createElement('a')
        link.href = profile
        link.target = '_blank'
        link.rel = 'noopener noreferrer'
        link.textContent = 'Professor ' + professor + ' ↗'
        credit.append('Inspired by the work of ', link)
        reply.append(credit)
      }
      reply.scrollIntoView({ block: 'nearest' })
      discuss?.(k)
    }
}
