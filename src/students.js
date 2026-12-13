import * as T from 'three'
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
export function student(i) {
  const [subject, line] = subjects[i % subjects.length]
  return {
    name:
      names[i % names.length] +
      ' ' +
      String.fromCharCode(65 + Math.floor(i / names.length)) +
      '.',
    subject,
    line,
    id: i,
  }
}
export function schedule(hour) {
  return hour < 6 || hour >= 20 ? 3 : hour < 12 ? 0 : hour < 16 ? 1 : 2
}
export function chat(student, modal) {
  const { id, name, line, subject } = student,
    key = 'caltech-friend-' + id
  let last
  try {
    last = localStorage.getItem(key)
  } catch {}
  const memory =
    last === 'pond'
      ? 'Did you find the turtles?'
      : last === 'field'
        ? 'How was the game at North Field?'
        : last === 'ghost'
          ? 'You heard it too, right?'
          : 'Hey, I’m ' + name
  const choices = [
    [
      'Turtle Pond',
      'pond',
      'Try the south bank. Look for little heads poking out between the rocks.',
    ],
    [
      'Pickup soccer',
      'field',
      'Meet at North Field. Come in through the gap in the fence by the tennis courts.',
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

// Two original campus spirits, a lost lab sheet and an overdue assignment.
export function haunt(scene) {
  const spirits = [0x86fff1, 0xe7caff].map((tint) => {
    const g = new T.Group(),
      mat = new T.MeshBasicMaterial({
        color: tint,
        transparent: true,
        opacity: 0.63,
        depthWrite: false,
      })
    const sheet = new T.Mesh(new T.CapsuleGeometry(0.25, 0.28, 5, 12), mat)
    g.add(sheet)
    for (const side of [-1, 1]) {
      const eye = new T.Mesh(
        new T.SphereGeometry(0.045, 8, 6),
        new T.MeshBasicMaterial({ color: 0x192137 }),
      )
      eye.position.set(side * 0.093, 0.11, 0.229)
      eye.scale.y = 1.55
      g.add(eye)
    }
    for (let i = -1; i <= 1; i++) {
      const fold = new T.Mesh(new T.SphereGeometry(0.105, 8, 6), mat)
      fold.position.set(i * 0.16, -0.29, 0)
      fold.scale.y = 1.5
      g.add(fold)
    }
    scene.add(g)
    return g
  })
  return (time, targets, eye) => {
    spirits.forEach((g, i) => {
      const t = targets[i]
      g.visible = !!t
      if (!t) return
      const a = time * 0.0014 + i * 2
      g.position.set(
        t.x + 0.85 * Math.cos(a),
        t.y + 2.17 + 0.22 * Math.sin(2 * a),
        t.z + 0.85 * Math.sin(a),
      )
      g.lookAt(eye.x, g.position.y, eye.z)
    })
  }
}
