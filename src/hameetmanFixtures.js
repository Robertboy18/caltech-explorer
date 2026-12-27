import { painted } from './roomKit'

// The gallery shows three different ceilings. Exposed services in the
// student rooms are black with suspended linear fixtures, not a drop grid.
const graphite = '#2b292e'
const nickel = '#b0b2af'
const white = '#fff8eb'

export function services(k, lecture = false) {
  const { box, drum, w, d, h } = k
  box(0, h - .03, 0, w * 2, .06, d * 2, '#26262a')
  for (let z = 1.5 - d; z < d; z += 2.6) {
    box(0, h - .17, z, w * 2, .25, .11, graphite)
    box(0, h - .29, z, w * 2, .038, .22, graphite)
    for (const s of [-1,1]) {
      const x = s * w * .58
      box(x, h - .43, z, 2.3, .09, .12, nickel, 'metal')
      box(x, h - .48, z, 2.26, .014, .109, white, 'light')
      for (const end of [-1,1]) box(x + end * .91, h - .34, z, .007, .16, .007, nickel)
    }
  }
  if (lecture) {
    // The multipurpose room has a broad dark plenum, suspended centre
    // lights and a rectangular row of grilles above the projection wall.
    box(0, h - .2, 0, 2.56, .36, d * 2, '#242329')
    for (const z of [0, 5]) {
      box(0, h - .675, z, 1.83, .11, .127, '#f5f5f3', 'light')
      for (const s of [-1, 1]) box(s * .785, h - .51, z, .009, .29, .009, nickel)
    }
    box(0, h - .472, -d + .54, w * 2, .31, .46, graphite)
    for (const x of [-4, -1.35, 1.35, 4]) {
      box(x, h - .48, -d + .79, .57, .292, .08, '#929498')
      for (let i = -2; i <= 2; i++) box(x, h - .48 + .049 * i, -d + .832, .509, .025, .017, '#414143')
    }
    return
  }
  for (const x of [-w * .28, w * .34]) {
    drum(x, h - .23, 0, .28, 2 * d, .28, '#343438', 'matte', 0, Math.PI / 2)
    box(x + .31, h - .21, 0, .032, .032, 2 * d, '#7d3834')
    for (let z = 2 - d; z < d; z += 3.6) {
      for (let i = 0; i < 4; i++) {
        const radius = .54 - i * .112
        drum(x, h - .39 - i * .014, z, radius, .019, radius, i % 2 ? '#78797b' : '#d0d0ca')
      }
    }
  }
}

// A frosted depth cue behind the frame. Use geometry for the actual glazing,
// mullions and sill. Don't ship a photograph or a second exterior scene.
export function glazing(k, x, z, yaw, width, sill, top, divisions, view = 'garden') {
  const exterior = view !== 'hall' && view !== 'lobby'
  const f = k.fixture(x, z, yaw)
  const height = top - sill
  const span = Math.max(96, Math.min(700, Math.round(248 * width / height)))
  const tex = painted(span, 248, (c, w, h) => {
    const gradient = c.createLinearGradient(0, 0, 0, h)
    gradient.addColorStop(0, exterior ? '#a5d4f3' : '#d5d0c6')
    gradient.addColorStop(.68, exterior ? '#edf1ee' : '#d6d6ce')
    gradient.addColorStop(.7, exterior ? '#eff1ea' : '#b2afa8')
    gradient.addColorStop(1, exterior ? '#dbd7c8' : '#817e76')
    c.fillStyle = gradient
    c.fillRect(0, 0, w, h)
    if (!exterior) {
      // The passage behind the club and meeting rooms stays lit at night.
      c.fillStyle = '#e4e1d9'
      c.fillRect(0, 0, w, 41)
      c.fillStyle = '#b4b2ab'
      c.fillRect(0, 40, w, 3)
      c.fillStyle = '#4b4745'
      c.fillRect(0, 166, w, 6)
      c.fillRect(w * .17, 54, 51, 118)
      c.fillStyle = '#696660'
      c.fillRect(w * .17 + 3, 57, 45, 111)
      c.fillStyle = '#e7e5e1'
      c.fillRect(w * .17 + 34, 112, 13, 3)
      for (let u = 33; u < w; u += 114) {
        c.fillStyle = '#fdfdf7'
        c.fillRect(u, 22, 36, 8)
        c.fillStyle = '#fbfbf627'
        c.fillRect(u - 16, 41, 68, 125)
      }
      if (view === 'lobby') {
        // Suggest the blue low sofas in the adjacent lobby, without
        // loading another furnished room just to see it through the doors.
        for (const u of [w * .35, w * .75]) {
          c.fillStyle = '#596c82'
          c.fillRect(u, 138, 92, 44)
          c.fillStyle = '#91aaba'
          c.fillRect(u + 2, 142, 88, 16)
          c.fillStyle = '#464448'
          c.fillRect(u, 182, 92, 4)
        }
      }
      return
    }
    if (view === 'courtyard') {
      // The conference window faces a pale return of the building.
      c.fillStyle = '#cfdfed'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#acc2d5'
      for (const y of [44, 102, 160, 218]) c.fillRect(0, y, w, 1)
      c.fillRect(w * .32, 0, 1, h)
      c.fillStyle = '#586e7e'
      c.fillRect(w * .75, 0, w * .25, h)
      c.fillStyle = '#86a2b5'
      c.fillRect(w * .77, 0, w * .14, 184)
      return
    }
    c.fillStyle = '#a0b287'
    c.fillRect(0, 183, w, 31)
    const pitch = view === 'landing' ? 32 : 42
    for (let i = -18; i < w; i += pitch) {
      c.fillStyle = '#e9ddc5'
      c.fillRect(i, 63, pitch, 122)
      c.fillStyle = '#c5bcae'
      c.fillRect(i, 63, pitch, 4)
      for (const y of [77, 136]) {
        c.fillStyle = '#668292'
        c.fillRect(i, y, 27, 42)
        c.fillStyle = '#92aab0'
        c.fillRect(i + 2, y + 4, 25, 38)
        c.fillStyle = '#d0c6b6'
        c.fillRect(i + 13, y, 2, 42)
        c.fillRect(i - 2, y + 42, 31, 4)
      }
    }
    // Keep five canvas fills per cluster regardless of the number of
    // leaves. Move to each ellipse's start to avoid joining adjacent leaves.
    const greens = ['#47633996','#41604087','#82a358c3','#bdc64e88','#a9c65e8b']
    function canopy(x, y, radius, count) {
      for (let i = 0; i < greens.length; i++) {
        c.fillStyle = greens[i]
        c.beginPath()
        for (let j = i; j < count; j += greens.length) {
          const a = j * 2.4, r = radius * Math.sqrt(k.random())
          const u = x + Math.cos(a) * r, v = y + Math.sin(a) * r
          const rx = 1 + k.random() * 7, ry = 1 + k.random() * 5
          c.moveTo(u + Math.cos(a) * rx, v + Math.sin(a) * rx)
          c.ellipse(u, v, rx, ry, a, 0, 2 * Math.PI)
        }
        c.fill()
      }
    }
    for (let x = 0; x < w + 24; x += 32) canopy(x, 178, 17, 56)
    // The landing looks down over a sunlit façade framed by foliage.
    const trees = []
    if (view === 'landing') trees.push(w + 32)
    else for (let x = 20 + k.random() * 72; x < w + 52; x += 134 + 86 * k.random()) trees.push(x)
    for (const x of trees) {
      c.fillStyle = '#71624c'
      c.fillRect(x - 4, 40, 8, 158)
      for (const s of [-1,1]) {
        c.save()
        c.translate(x, 124)
        c.rotate(s * .504)
        c.fillRect(-2, -94, 4, 94)
        c.restore()
      }
      for (let i = 0; i < 10; i++) canopy(x + 61 * Math.sin(i * 2.4), 23 + k.random() * 85, 37, 94)
    }
    c.fillStyle = '#c7e1ee46'
    c.fillRect(0, 0, w, h)
  })
  const pane = f.panel(0, sill + height / 2, .049, width, height, tex)
  if (exterior) k.dayPanes.push(pane)
  f.box(0, sill + height / 2, .058, width, height, .009, '#a5cadb', 'glass')
  for (let i = 0; i <= divisions; i++) {
    const fraction = view === 'courtyard' && i === 1 ? .688 : i / divisions
    f.box(width * (fraction - .5), sill + height / 2, .095, .054, height, .103, '#31393e', 'metal')
  }
  for (const y of [sill, top]) f.box(0, y, .09, width + .06, .065, .14, '#3c4246', 'metal')
}

// The club room chairs are teal. The same perforated moulded shell is
// orange in the multipurpose room. Keep the opening low on the backrest.
export function shellChair(k, x, z, yaw, color) {
  const f = k.fixture(x, z, yaw)
  f.solid(0, 0, .455, .474)
  f.rounded(0, .46, 0, .45, .041, .45, color)
  f.rounded(0, .724, -.254, .446, .29, .048, color, 'matte', 0, -.105)
  for (const side of [-1,1]) {
    f.box(.19 * side, .53, -.224, .071, .165, .045, color, 'matte', 0, -.11)
    for (const s of [-1,1]) {
      f.box(.196 * side, .235, .205 * s, .024, .454, .024, nickel, 'metal', 0, .16 * -s)
      f.box(.196 * side, .018, .24 * s, .031, .036, .033, graphite)
    }
  }
  k.seats.push({ x, z, yaw: Math.PI - yaw, y: 1.19 })
}

export function rollingTable(k, x, z, width, timber) {
  const { box, solid } = k
  solid(x, z, width, .61)
  box(x, .739, z, width, .047, .61, timber ? '#e3b47c' : '#f5f4e9', timber ? 'wood' : 'matte')
  for (const side of [-1,1]) {
    const u = x + side * (width / 2 - .143)
    box(u, .45, z, .052, .56, .081, graphite, 'metal')
    for (const s of [-1,1]) {
      box(u, .14, z + s * .13, .048, .046, .36, graphite, 'metal', 0, s * .465)
      box(u, .038, z + s * .275, .051, .076, .075, graphite)
    }
  }
}

export function carpet(k) {
  return { paint(c) {
    for (let z = -k.d; z < k.d; z += .052) {
      c.fillStyle = ['#ffffff11', '#100f0e14', '#53504b18', '#00000005'][Math.floor(k.random() * 4)]
      c.fillRect(-k.w, z, k.w * 2, .052)
    }
  } }
}
