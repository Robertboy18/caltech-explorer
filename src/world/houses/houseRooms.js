import { chairRail, flemingDoors } from '../fleming/flemingDoors'
import { courtGlass } from '../../interiors/courtGlass'
import { endWall, flemingDining, flemingLights } from '../fleming/flemingDining'
import { lloydCabinet, lloydLounge } from './lloydCabinet'
import { cueRack, railCorners } from './lloydBilliards'
import { table, chair, foosball, poolTable } from '../../interiors/roomFurniture'
import { painted } from '../../interiors/roomKit'
import { pageLandings } from './northPorch'
import { gardenWindow, sides, bronze, cream, walnut, steel, coffer, circle } from '../../interiors/roomDetails'
const pi = Math.PI

// Lloyd's two small game tables. Positions and sizes are estimates from footage.
function pingPong(k, x, z) {
  const { box } = k
  const metal = '#3b3430', white = '#e8e6dc'
  k.solid(x, z, 1.57, 2.73, true, 0, .93)
  for (const s of sides)
    for (const a of sides) box(x + s * 0.66, 0.3625, z + a * 1.15, 0.06, 0.725, 0.06, metal, 'metal')
  box(x, 0.7, z, 1.43, 0.05, 2.5, metal, 'metal')
  box(x, 0.745, z, 1.57, 0.04, 2.73, '#1f5f9e')
  for (const s of sides) {
    box(x + s * 0.775, 0.7665, z, 0.02, 0.003, 2.73, white)
    box(x, 0.7665, z + s * 1.355, 1.53, 0.003, 0.02, white)
    box(x + s * 0.775, 0.845, z, 0.02, 0.16, 0.025, metal, 'metal')
  }
  box(x, 0.7665, z, 0.008, 0.003, 2.69, white)
  box(x, 0.835, z, 1.53, 0.14, 0.008, '#242a2e')
  box(x, 0.914, z, 1.53, 0.018, 0.012, white)
}

export function lloyd(k) {
  const { box, w, d, h } = k
  pingPong(k, -1.85, 1.87)
  foosball(k, 2.66, -3.79)
  // The double doors share an unbroken view with the transom.
  const terrace = courtGlass('terrace')
  const door=-2.13, face=-d+.073
  gardenWindow(k, door, face, 0, 1.76, 0.06, h-.12, 1, steel, 1, terrace)
  box(door,2.245,face+.077,1.81,.097,.122,steel,'metal')
  box(door,1.121,face+.074,.057,2.204,.118,steel,'metal')
  for(const s of sides) {
    box(door+s*.44,1.014,face+.174,.748,.038,.044,steel,'metal')
    for(const u of [.109,.752])
      box(door+s*u,1.014,face+.079,.033,.034,.169,steel,'metal')
  }
  gardenWindow(k, 2.75, -d + 0.073, 0, 1.85, 0.08, h - 0.12, 2, steel, 1, terrace)
  box(door,h-.195,face+.14,.456,.222,.128,'#334538')
  k.panel(door, h-.195, face+.207, 0.42, 0.18, painted(224, 96, (c, W, H) => {
    c.fillStyle = '#146b3a'
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#d9ffe4'
    c.font = 'bold 64px sans-serif'
    c.textAlign = 'center'
    c.fillText('EXIT', W / 2, 71)
  }))
  for (let j = -32; j <= 32; j++) {
    const x = 0.147 * j
    if (Math.abs(x - 2.75) < 1.06) continue
    if (Math.abs(x-door)<.98) continue
    k.drum(x,h/2,-d+.24,.21,h,.24,j%2?'#404346':'#595c5b')
  }
  // Only the three stretches of floor-length fabric stop the visitor.
  for (const [l, r] of [[-32,-22],[-7,11],[26,32]])
    k.solid(.147 * (l+r) / 2, -d + .24, .147 * (r-l) + .21, .24, false)
  k.solid(-4.58, -5.4 + .147 * 9.5, .2, .147 * 19 + .21, false)
  // The drapes turn the corner behind the piano and stop short of the window.
  for (let j = 0; j < 20; j++)
    k.drum(-4.58, h / 2, -5.4 + 0.147 * j, 0.2, h, 0.21, j % 2 ? '#404346' : '#595c5b')
  cueRack(k)
  for (const s of sides) {
    box(s * 0.83, (h + 2.38) / 2, -2.72, 0.026, h - 2.38, 0.026, bronze)
    for (const z of [-2.81, 0.76, 3.52])
      k.drum(s * 2.43, h - 0.009, z, 0.183, 0.026, 0.183, '#fff9ec', 'light')
  }
  // The white tiered pendant is over the lounge, separate from the
  // stained-glass table light. Spacing and heights are estimates.
  const pendant = k.fixture(0.46, 0.86, 0)
  pendant.drum(0, h - 0.229, 0, 0.211, 0.453, 0.211, '#c6c4b7')
  for (const [drop, diameter] of [[0.025, 0.9], [0.224, 0.768], [0.399, 0.56]])
    pendant.drum(0, h - drop, 0, diameter, 0.052, diameter, '#f1efe4')
  pendant.drum(0, h - 0.475, 0, 0.291, 0.067, 0.291, '#fff9ec', 'light')
  // The Lloyd lamp photo shows a honey-colored piano beside the drapes.
  const piano = k.fixture(-3.01, -4.11, 0.45)
  piano.solid(0, 0, 1.58, 1.84, true, 1.25)
  piano.solid(0,.91,1.366,.254,false,.83)
  // A saved link must not land in the wedge against the curtains.
  k.solid(-3.82, -5, .45, .10, false, 0, 1.25)
  piano.rounded(0, 0.851, 0, 1.58, 0.23, 1.74, '#ad6529', 'wood')
  piano.drum(0.312, 0.844, -0.624, 0.94, 0.22, 0.92, '#ae682b', 'wood')
  piano.box(0, 0.754, 0.91, 1.366, 0.065, 0.254, cream)
  piano.box(0, 1.061, 0.559, 0.68, 0.352, 0.032, '#8b481f', 'wood', 0, -0.24)
  for (let j = 0; j < 52; j++) {
    const u = (j - 25.5) * 0.026
    piano.box(u, 0.788, 0.91, 0.002, 0.006, 0.254, steel)
    if (![1, 4].includes(j % 7)) piano.box(u, 0.811, 0.871, 0.014, 0.036, 0.15, '#1d1916')
  }
  for (const u of [-0.684, 0.684]) piano.box(u, 0.364, 0.756, 0.083, 0.725, 0.084, walnut, 'wood')
  piano.box(0.32, 0.371, -0.644, 0.09, 0.742, 0.09, walnut, 'wood')
  // A narrow bright edge separates the dark cloth and black cabinet.
  poolTable(k, 0, -2.93, '#38343b')
  railCorners(k, -2.93)
  box(0, 2.37, -2.72, 2.32, 0.51, 0.589, '#31271e')
  box(0, 2.096, -2.72, 2.23, 0.05, 0.55, '#fff2b9', 'light')
  k.panel(
    0,
    2.36,
    -2.412,
    2.22,
    0.446,
    painted(768, 156, (c, W, H) => {
      c.fillStyle = '#8d7547'
      c.fillRect(0, 0, W, H)
      for (let i = 0; i < 20; i++)
        for (let j = 0; j < 4; j++) {
          c.fillStyle = (i + j) % 2 ? '#ac965b' : '#cbb578'
          c.fillRect(i * 39, j * 39, 37, 37)
        }
      c.textAlign = 'center'
      c.font = 'bold italic 69px Georgia'
      for (let j = 0; j < 2; j++) {
        c.fillStyle = j ? '#ffcf45' : '#653822'
        c.fillText('Lloyd House', 389 - j * 4, 69 - j * 4)
        c.fillText('Billiards', 389 - j * 4, 142 - j * 4)
      }
      for (const [x, y, n] of [
        [75, 52, 4],
        [41, 106, 8],
        [98, 109, 9],
      ]) {
        circle(c, x, y, 29, n === 4 ? '#9f4131' : '#f69a38')
        circle(c, x, y, 17, '#eed29b')
        c.fillStyle = '#613c2b'
        c.font = 'bold 24px Georgia'
        c.fillText(String(n), x, y + 8)
      }
      for (const [x, y] of [
        [681, 46],
        [649, 102],
        [716, 108],
      ]) {
        c.save()
        c.translate(x, y)
        c.rotate(0.36)
        c.fillStyle = '#b52721'
        c.fillRect(-27, -18, 54, 47)
        c.fillStyle = '#f4dac7'
        c.fillRect(-27, -26, 54, 38)
        circle(c, 0, -7, 9, '#af8389')
        c.restore()
      }
    }),
  )
  // The lounge TV wall on +X, switched off. Sizes are estimates from footage.
  k.solid(w - 0.18, 0, 0.36, 2.1)
  box(w - 0.11, 0.21, 0, 0.22, 0.42, 2.1, '#634528', 'wood')
  box(w - 0.03, 1.55, 0, 0.06, 1.36, 2.3, '#c9a775', 'wood')
  box(w - 0.08, 1.55, 0, 0.04, 0.96, 1.68, '#111214')
  box(w - 0.1, 2.42, 0, 0.2, 0.2, 2.6, '#343437')
  lloydCabinet(k)
  lloydLounge(k)
  // Broken grey bands in the carpet show in both the house photo and
  // the walk-through. Paint them into the existing mat under the shadows.
  function paint(c) {
    c.fillStyle = '#857e7545'
    c.fillRect(-w, -d, 2 * w, 2 * d)
    // Broken runs of pale and dark yarn in the house gallery.
    for(let i=0;i<14;i++) {
      const z=-d+.89*i
      for(let j=0;j<94;j++) {
        c.fillStyle=(i+j)%5 ? '#ece5d027' : '#29282d66'
        c.fillRect(-w+2*w*((j*.618+i*.27)%1),z+.108*Math.sin(j*.43+i),
          .03+((i*.061+j*.066)%1)*.37,.024+(j%8)*.023)
      }
    }
    for (let i = 0; i < 1350; i++) {
      const x = w * (2 * k.random() - 1), z = d * (2 * k.random() - 1)
      c.fillStyle = i % 3 ? '#dbd4c822' : '#24242929'
      c.fillRect(x, z, 0.08 + k.random() * .65, .015 + k.random() * .068)
    }
  }
  return { spawn: { x: -0.89, z: -0.3, yaw: 0.235, pitch: 0.065 }, paint }
}

function hallway(k, dark) {
  const { box, w, d, h } = k
  const panel = painted(640, 768, (c, W, H) => {
    if (dark) {
      c.fillStyle = '#292532'
      c.fillRect(0, 0, W, H)
      for (let j = 0; j < 12; j++)
        for (let i = 0; i < 5; i++) {
          c.fillStyle = (i + j) % 2 ? '#514f58' : '#49454f'
          c.fillRect(133 * i - (j % 2) * 39, j * 66, 130, 63)
        }
      for (let i = 0; i < 18; i++) {
        const x = i * 39,
          y = 655 - k.random() * 342
        for (let j = 0; j < 3; j++) {
          c.fillStyle = ['#244887', '#287cbc', '#78c6e6'][j]
          c.beginPath()
          c.moveTo(x - 47 + j * 16, H)
          c.lineTo(x - 28, 636 + j * 50)
          c.lineTo(x + 24, y + j * 66)
          c.lineTo(x + 19, 616 + j * 56)
          c.lineTo(x + 47 - j * 14, H)
          c.fill()
        }
      }
    } else {
      c.fillStyle = '#ece3c7'
      c.fillRect(0, 0, W, H)
      for (const [x, y, dx, dy] of [
        [14, 14, 612, 740],
        [33, 33, 574, 702],
      ]) {
        c.fillStyle = '#34353a'
        c.fillRect(x, y, dx, dy)
        c.fillStyle = '#efe7cd'
        c.fillRect(x + 5, y + 5, dx - 10, dy - 10)
      }
      c.save()
      c.translate(306, 351)
      c.rotate(-0.74)
      c.textAlign = 'center'
      c.fillStyle = '#bb3825'
      c.font = 'bold 202px sans-serif'
      c.fillText('GO', 0, 56)
      c.restore()
      c.fillStyle = '#b93722'
      c.fillRect(99, 598, 435, 32)
      c.beginPath()
      c.moveTo(55, 614)
      c.lineTo(167, 557)
      c.lineTo(167, 671)
      c.fill()
    }
  })
  box(0, h - 0.04, 0, w * 2, 0.09, d * 2, dark ? '#28252f' : cream)
  for (const s of sides) {
    box(s * (w - 0.061), h / 2, 0, 0.13, h, d * 2, dark ? '#37303a' : '#c2cbb7')
    for (let i = 0; i < 7; i++) {
      const z = -8.62 + 2.845 * i
      const f = k.fixture(s * (w - 0.15), z, (-s * pi) / 2)
      f.box(-0.66, 1.109, 0, 1.106, 2.218, 0.108, dark ? '#995e37' : cream, 'wood')
      f.box(-1.05, 1.016, 0.096, 0.074, 0.128, 0.073, bronze, 'metal')
      if (dark || i % 3 === 0) f.panel(0.716, 1.19, 0.021, 1.32, 2.34, panel)
      else {
        const tint = ['#b72f27', '#ddbe38', '#296363', '#596899'][i % 4]
        f.box(0.69, 1.204, 0.052, 1.27, 2.34, 0.056, cream)
        f.box(0.69, 2.102, 0.095, 1.18, 0.43, 0.05, tint)
        f.drum(0.69, 1.18, 0.102, 0.703, 0.039, 0.703, tint, 'matte', 0, pi / 2)
        f.drum(0.69, 1.18, 0.131, 0.51, 0.039, 0.51, cream, 'matte', 0, pi / 2)
      }
      if (dark) f.box(0, h - 0.125, 0.11, 2.66, 0.039, 0.064, '#ecd4ff', 'light')
    }
  }
  for (let j = -3; j <= 3; j++)
    k.drum(0, h - 0.165, j * 2.78, dark ? 0.16 : 0.69, 0.126, dark ? 0.16 : 0.69, '#fff5e3', 'light')
  gardenWindow(k, 0, -d + 0.05, 0, 2.08, 0.119, 2.36, 3)
  return { spawn: { x: dark ? -0.427 : 0.47, z: 5.65, yaw: dark ? 0.27 : -0.25, pitch: -0.048 } }
}

export const blacker = (k) => hallway(k, true)
export const venerable = (k) => hallway(k, false)

// Page House has no published interior photos, so this hall only gives its two
// real doors somewhere to lead. +z opens on the porch, -z on the courtyard.
export function pageHall(k) {
  const { box, w, d, h } = k
  const paper = '#efe9da', ink = '#2f2b27', blue = '#35557c'
  // The courtyard door mirrors the porch door the room shell draws.
  for (const s of sides) {
    const x = s * 0.58
    box(x, 1.23, -d + 0.06, 1.16, 2.46, 0.14, '#382e26')
    box(x, 1.21, -d + 0.14, 1.065, 2.38, 0.05, '#875b43', 'wood')
    box(x, 1.65, -d + 0.18, 0.77, 1, 0.04, '#27383b')
    box(x, 1, -d + 0.24, 0.93, 0.065, 0.095, '#cec2a8', 'metal')
  }
  const sign = (text) => painted(512, 96, (c, W, H) => {
    c.fillStyle = paper
    c.fillRect(0, 0, W, H)
    c.fillStyle = ink
    c.font = '600 54px Georgia'
    c.textAlign = 'center'
    c.fillText(text, W / 2, 68)
  })
  k.panel(0, h - 0.24, d - 0.17, 1.5, 0.28, sign('PORCH'), pi)
  k.panel(0, h - 0.24, -d + 0.17, 1.5, 0.28, sign('COURTYARD'), 0)
  const doors = [-2.6, 2.3], jamb = 0.56, trim = 0.1
  for (const s of sides) {
    // Return the rail and panelling to the outside of each casing.
    function wall(from, to) {
      const z = (from + to) / 2
      box(s * (w - 0.05), 0.55, z, 0.07, 1.1, to - from, walnut, 'wood')
      box(s * (w - 0.09), 1.13, z, 0.09, 0.07, to - from, cream)
    }
    let start = -d + 0.15
    for (const z of doors) {
      wall(start, z - jamb - trim / 2)
      start = z + jamb + trim / 2
      box(s * (w - 0.075), 1.12, z, 0.02, 2.24, 1.04, '#39281f')
      box(s * (w - 0.1), 1.08, z, 0.05, 2.16, 0.98, '#6d4a33', 'wood')
      box(s * (w - 0.14), 1.05, z + 0.34, 0.05, 0.05, 0.09, bronze, 'metal')
      for (const u of [-jamb, jamb]) box(s * (w - 0.11), 1.12, z + u, 0.09, 2.3, trim, cream)
      box(s * (w - 0.11), 2.28, z, 0.09, 0.1, 1.22, cream)
    }
    wall(start, d - 0.15)
  }
  // A noticeboard of blank flyers and a bench under it.
  k.panel(-w + 0.12, 1.75, -0.15, 1.7, 0.9, painted(384, 208, (c, W, H) => {
    c.fillStyle = '#9b7a55'
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 9; i++) {
      c.fillStyle = ['#f4efe2', '#dbe6ef', '#f1e3b9'][i % 3]
      c.fillRect(14 + (i % 5) * 72, 18 + Math.floor(i / 5) * 92 + (i % 2) * 9, 58, 74)
    }
  }), pi / 2)
  k.solid(-w + 0.36, -0.15, 0.46, 1.6)
  box(-w + 0.36, 0.44, -0.15, 0.44, 0.08, 1.6, walnut, 'wood')
  for (const u of [-0.72, 0.72]) box(-w + 0.36, 0.2, -0.15 + u, 0.4, 0.4, 0.07, walnut, 'wood')
  box(0, 0.006, 0, 1.1, 0.012, 2 * d - 1.1, blue)
  for (const z of [-3, 0, 3]) {
    box(0, h - 0.05, z, 0.62, 0.05, 0.62, bronze, 'metal')
    box(0, h - 0.1, z, 0.5, 0.06, 0.5, '#fff2d6', 'light')
  }
  return {
    court: { x: 0, z: -d + 1.2 },
    exitTo({ x, z }) {
      if (Math.abs(x) >= 1.2) return
      if (z > d - 0.53) return pageLandings.porch
      if (z < 0.53 - d) return pageLandings.court
    },
  }
}

export function fleming(k) {
  const { box, w, d } = k
  coffer(k, 4, 7, '#bf8656', '#deac7a')
  endWall(k)
  const bays = [-2, -1, 0, 1, 2].map((i) => 4.21 * i)
  // Walnut wainscot runs only between the low glazed openings.
  const starts = [-d, ...bays.map((z) => z + 1.22)]
  const ends = [...bays.map((z) => z - 1.22), d]
  const rod = '#24201e'
  for (const s of sides) {
    const view = courtGlass(s < 0 ? 'court' : 'lawn')
    starts.forEach((start, i) => {
      const length = ends[i] - start
      if (length > 0) {
        const x = s * (w - 0.05), z = start + length / 2
        box(x, 0.66, z, 0.125, 1.32, length, walnut, 'wood')
        chairRail(box, x, z, length, pi / 2)
      }
    })
    for (const z of bays) {
      // Sill, head and divider heights are estimates from photos and the tour.
      gardenWindow(k, s * (w - 0.137), z, (-s * pi) / 2, 2.44, 0.08, 4.21, 2, cream, 1, view)
      for (const y of [1, 3.4]) box(s * (w - 0.17), y, z, 0.06, 0.05, 2.44, cream)
      k.drum(s * (w - 0.24), 4.48, z, 0.035, 3.4, 0.035, rod, 'metal', 0, pi / 2)
      for (const a of sides) {
        box(s * (w - .12), 4.48, z + a * 1.62, .24, .032, .028, rod, 'metal')
        k.oval(s * (w - 0.24), 4.48, z + a * 1.7, 0.08, 0.08, 0.08, rod, 'metal')
      }
      for (const a of sides)
        for (let j = 0; j < 6; j++)
          k.drum(
            s * (w - 0.24),
            2.24,
            z + a * (1.077 + j * 0.104),
            0.21,
            4.39,
            0.135,
            j % 2 ? '#7f1122' : '#ac2834',
          )
    }
  }
  flemingDoors(k)
  flemingDining(k)
  flemingLights(k)
  return { customDoor: true, spawn: { x: -0.15, z: 8.98, yaw: 0.06, pitch: 0.084 } }
}
