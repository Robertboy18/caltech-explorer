import { InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry } from 'three'
import { painted, polishedFloor } from './roomKit'
import { court } from './braunCourt'

const { PI, cos, sin } = Math
const black = '#09090e',
  orange = '#d96532',
  chalk = '#f8ecdc'
const { halfWidth, halfDepth, width, length, center, baseline, front } = court

function type(c, text, x, y, h, w, color, serif = false) {
  c.font = '900 ' + h + 'px ' + (serif ? 'Georgia,serif' : 'Arial,sans-serif')
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = color
  c.fillText(text, x, y, w)
}

// Block capitals, drawn from strokes so the baseline stencil is identical
// on mobile, in the reflected view and on a machine without campus fonts.
const letters = {
  A: ['0,9 0,1 1,0 4,0 5,1 5,9', '0,5 5,5', '-.5,9 .7,9', '4.3,9 5.5,9'],
  B: ['-.5,0 4,0 5,1 5,3.4 4,4.4 5,5.4 5,8 4,9 -.5,9', '.4,0 .4,9', '.5,4.4 4,4.4'],
  C: ['5,2.1 5,1 4,0 1,0 0,1 0,8 1,9 4,9 5,8 5,6.9'],
  E: ['5,1.3 5,0 0,0 0,9 5,9 5,7.7', '0,4.5 3.7,4.5'],
  H: [
    '0,0 0,9',
    '5,0 5,9',
    '0,4.5 5,4.5',
    '-.5,0 .5,0',
    '4.5,0 5.5,0',
    '-.5,9 .5,9',
    '4.5,9 5.5,9',
  ],
  L: ['-.45,0 1.15,0', '.35,0 .35,9 5,9 5,7.55'],
  R: ['-.4,9 1.3,9', '.4,9 .4,0 4,0 5,1 5,3.7 4,4.7 .4,4.7', '2.75,4.7 5,9 5.4,9'],
  S: ['5,1.5 5,1 4,0 1,0 0,1 0,3.3 1,4.4 4,4.4 5,5.4 5,8 4,9 1,9 0,8 0,7.5'],
  T: ['0,1.45 0,0 5,0 5,1.45', '2.5,0 2.5,9', '1.5,9 3.5,9'],
  V: ['0,0 0,2.5 2.5,9 5,2.5 5,0', '-.5,0 .5,0', '4.5,0 5.5,0'],
}
function varsity(c, text, x, y, w, h, border = chalk, ink = orange) {
  c.save()
  c.translate(x - w / 2, y - h / 2)
  c.scale(w / (8 * text.length), h / 11)
  c.beginPath()
  for (let i = 0; i < text.length; i++)
    for (const path of letters[text[i]]) {
      const points = path.split(' ')
      for (const [j, p] of points.entries()) {
        const [a, b] = p.split(',').map(Number)
        c[j ? 'lineTo' : 'moveTo'](a + 1.5 + i * 8, b + 1)
      }
    }
  c.lineCap = 'square'
  c.lineJoin = 'bevel'
  c.lineWidth = 2.315
  c.strokeStyle = border
  c.stroke()
  c.lineWidth = 1.36
  c.strokeStyle = ink
  c.stroke()
  c.restore()
}
function hardwood(c, random) {
  const palette = [
    '#d5a162',
    '#c58e45',
    '#d49c5c',
    '#d49753',
    '#cb9248',
    '#b9834a',
    '#dbad74',
    '#c5924d',
  ]
  c.fillStyle = '#ba8245'
  c.fillRect(-halfWidth, center - halfDepth, 2 * halfWidth, 2 * halfDepth)
  for (let x = -halfWidth; x < halfWidth; x += 0.065) {
    let z = center - halfDepth - random() * 1.25
    while (z < center + halfDepth) {
      const d = 0.84 + random() * 1.98
      c.fillStyle = palette[Math.floor(random() * palette.length)]
      c.fillRect(x, z, 0.0658, d)
      c.fillStyle = '#82411341'
      c.fillRect(x, z, 0.0065, d)
      c.fillRect(x, z, 0.065, 0.008)
      c.fillStyle = random() > 0.5 ? '#ffefd029' : '#82411322'
      c.fillRect(x + 0.013 + random() * 0.029, z + 0.13, 0.008 + random() * 0.007, d * 0.71)
      z += d
    }
  }
}
function paintLines(c) {
  const { laneWidth, line, arc, corner, freeThrow } = court
  c.lineWidth = line
  const circle = (x, z, r, start = 0, end = 2 * PI) => {
    c.beginPath()
    c.arc(x, z, r, start, end)
    c.stroke()
  }
  function endLines(s) {
    c.save()
    c.translate(0, center)
    if (s < 0) c.rotate(PI)
    c.translate(0, -center)
    c.strokeStyle = black
    c.fillStyle = black
    c.strokeRect(-width / 2, baseline, width, length / 2)
    c.strokeRect(-laneWidth / 2, baseline, laneWidth, freeThrow - baseline)
    for (const d of [-1, 1]) {
      for (const l of [7, 8, 11, 14, 17]) {
        c.fillRect((d * laneWidth) / 2, baseline + 0.3048 * l, d * 0.207, l === 7 ? 0.3048 : line)
      }
      c.fillRect(d * (width / 2 - 0.31), baseline + 8.534, d * 0.31, line)
    }
    circle(0, freeThrow, 1.829, 0, PI)
    c.setLineDash([0.372, 0.266])
    circle(0, freeThrow, 1.829, PI, 2 * PI)
    c.setLineDash([])
    circle(0, 0, 1.219, 0, PI)
    for (const [r, start, color] of [
      [6.325, 0, black],
      [arc, Math.acos(corner / arc), '#e06a23'],
    ]) {
      c.strokeStyle = color
      circle(0, 0, r, start, PI - start)
      for (const side of [-1, 1]) {
        c.fillStyle = color
        c.fillRect(side * cos(start) * r - line / 2, baseline, line, r * sin(start) - baseline)
      }
    }
    c.restore()
  }
  // The white volleyball court and the yellow practice lines remain on
  // the maple between games, including the pairs of side baskets.
  c.strokeStyle = '#e2b53e'
  for (const z of [4.12, 2 * center - 4.12]) {
    c.strokeRect(-12.25, z - 6, 24.5, 12)
    for (const side of [-1, 1]) {
      circle(
        court.sideX * side,
        z,
        5.96,
        side === 1 ? PI / 2 : -PI / 2,
        side === 1 ? PI * 1.5 : PI / 2,
      )
    }
  }
  c.strokeStyle = '#fffcf3'
  c.lineWidth = 0.063
  c.strokeRect(-4.5, center - 9, 9, 18)
  for (const n of [-3, 0, 3]) {
    c.fillStyle = c.strokeStyle
    c.fillRect(-4.5, center + n, 9, 0.05)
  }
  for (const s of [1, -1]) {
    endLines(s)
    c.save()
    c.translate(0, center)
    if (s < 0) c.rotate(PI)
    c.translate(0, -center)
    c.fillStyle = black
    c.fillRect(-width / 2 - 0.684, baseline - 1.164, width + 1.368, 1.164)
    c.fillRect(-width / 2 - 0.684, baseline, 0.684, length)
    varsity(c, s < 0 ? 'CALTECH' : 'BEAVERS', 0, baseline - 0.58, 7.577, 1.013)
    c.restore()
  }
  c.strokeStyle = black
  circle(0, center, 1.829)
  c.save()
  c.translate(0, center)
  c.rotate(-PI / 2)
  varsity(c, 'CALTECH', 0, 0, 3.14, 0.68, black)
  c.translate(0, width / 2 + 0.341)
  c.rotate(PI)
  varsity(c, 'BEAVERS', 0, 0, 5.26, 0.51)
  c.restore()
}

export function maple(kit) {
  const floor = polishedFloor(kit, -halfWidth, center - halfDepth, 2 * halfWidth, 2 * halfDepth, {
    resolution: [1792, 2048],
    reflectionSize: [768, 448],
    roughness: 0.44,
    paint(c) {
      hardwood(c, kit.random)
      paintLines(c)
      // Edge dimming under the two banks and indirect overhead light.
      const edge = c.createLinearGradient(-halfWidth, 0, front + 0.34, 0)
      for (const [offset, color] of [
        [0, '#2c1a1199'],
        [0.14, '#2c1a110e'],
        [0.58, '#ffe3b422'],
        [0.92, '#2c1a1111'],
        [1, '#2c1a1172'],
      ])
        edge.addColorStop(offset, color)
      c.fillStyle = edge
      c.fillRect(-halfWidth, center - halfDepth, 2 * halfWidth, 2 * halfDepth)
    },
    light: `
    vec3 lit=base*vec3(1.04,1.018,.946);
    float reflection=.041+.31*pow(fresnel,3.);
    // Dark paint and waxed boards scatter direct light differently. A
    // slight variation along the boards breaks up distant ceiling lines.
    float wood=smoothstep(.006,.17,base.r);
    blur*=mix(.48,1.,wood);
    reflection*=.81+.22*wood;
    vec3 lamp=max(vec3(0.),texture2D(tDiffuse,st).rgb-vec3(1.));
    float band=sin(coord.x*1268.+.32*sin(coord.y*64.));
    float grain=mix(1.,.86+.14*band,1.-smoothstep(.001,.004,fwidth(coord.x)));
    lit+=lamp*(.12+.45*fresnel)*grain;
    lit*=.975+.025*grain;
   `,
  })
  floor.mirror.name = 'Braun · hardwood'
  floor.dry.name = 'Braun · matte floor'
  floor.dry.material.map.anisotropy = 8
  return floor
}

// The two end baskets have shot clocks in the Athletics game photographs.
// Reuse them as a five-shot practice display. Both faces share one upload.
function practiceClocks(kit) {
  function face(c, w, h, made, count) {
    c.fillStyle = '#171517'
    c.fillRect(0, 0, w, h)
    const active = count !== undefined
    c.fillStyle = '#0e0d0d'
    c.fillRect(8, 8, w - 16, 61)
    c.fillRect(8, 75, w - 16, 141)
    type(c, active ? 'MADE  ' + made : '88:88', w / 2, 41, 45, 212, active ? '#ffcb55' : '#352c24')
    type(c, active ? 'SHOTS LEFT' : '', w / 2, 95, 22, 197, chalk)
    type(
      c,
      active ? String(Math.max(0, 5 - count)) : '88',
      w / 2,
      168,
      114,
      179,
      active ? '#ff4021' : '#321f1f',
    )
  }
  const map = painted(256, 224, face)
  const clocks = new InstancedMesh(
    new PlaneGeometry(0.754, 0.652),
    new MeshBasicMaterial({ map }),
    2,
  )
  clocks.name = 'Braun · practice clocks'
  for (const i of [0, 1]) {
    const { x, z, yaw } = court.rims[i]
    const m = new Matrix4().makeRotationY(yaw)
    clocks.setMatrixAt(i, m.setPosition(x, 5.26, z - 0.48 * cos(yaw)))
  }
  kit.scene.add(clocks)
  return (made, count) => {
    face(map.image.getContext('2d'), 256, 224, made, count)
    map.needsUpdate = true
  }
}

// The clock in a wire guard below the cardio window keeps campus time even
// while the two shot clocks show attempts. Paint the guard into the same map.
export function wallClock(kit) {
  const f = kit.fixture(0, center + halfDepth, PI)
  const x = 4.792, y = 3.635
  f.drum(x, y, .055, .416, .115, .416, 0x736e65, 'matte', 0, PI / 2)
  const map = painted(192, 192, () => {})
  f.panel(x, y, .119, .58, .58, map).name = 'Braun · wall clock'
  let last
  return (hour, minute) => {
    // Hour is local. Minute is the simulation's epoch minute, including
    // before 1970. Pacific daylight and standard offsets are whole hours.
    const time = (hour % 12) * 60 + ((minute % 60) + 60) % 60
    if (!Number.isFinite(time) || last === time) return false
    last = time
    const c = map.image.getContext('2d')
    c.clearRect(0, 0, 192, 192)
    c.save()
    c.translate(96, 96)
    function disk(radius, color) {
      c.fillStyle = color
      c.beginPath()
      c.arc(0, 0, radius, 0, 2 * PI)
      c.fill()
    }
    disk(69, '#3e3935')
    disk(62, '#fff8e0')
    c.fillStyle = '#231f25'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 18px Arial'
    for (let i = 1; i <= 12; i++)
      c.fillText(String(i), 49 * sin(i * PI / 6), -49 * cos(i * PI / 6))
    function hand(angle, length, width) {
      c.save()
      c.rotate(angle)
      c.fillRect(-width / 2, -length, width, length + 8)
      c.restore()
    }
    hand(time * PI / 360, 32, 7)
    hand((time % 60) * PI / 30, 54, 4)
    disk(5, '#962b13')
    c.strokeStyle = '#514c41ab'
    c.lineWidth = 2
    c.beginPath()
    c.arc(0, 0, 86, 0, PI * 2)
    for (let i = -60; i <= 60; i += 30) {
      const reach = Math.sqrt(86 ** 2 - i ** 2)
      c.moveTo(i, -reach)
      c.lineTo(i, reach)
      c.moveTo(-reach, i)
      c.lineTo(reach, i)
    }
    c.stroke()
    c.restore()
    map.needsUpdate = true
    return true
  }
}

// Both end boards are dark in the empty court views. During Quantum Hoops
// they share the same made/attempt count, even when viewed from the stands.
export function scoreboard(kit, badge, emblem) {
  let previous
  const clocks = practiceClocks(kit)
  function draw(c, w, h, points, count) {
    c.fillStyle = '#151516'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#e2ded4'
    c.lineWidth = 5
    c.strokeRect(5, 5, w - 10, h - 10)
    type(c, 'HOME OF THE BEAVERS', 512, 55, 71, 923, chalk)
    c.fillStyle = '#e6d7c9'
    for (const v of [112, 484]) c.fillRect(5, v, 1014, 5)
    for (const u of [225, 795]) c.fillRect(u, 116, 3, 369)
    type(c, 'CALIFORNIA INSTITUTE', 512, 532, 50, 943, chalk)
    type(c, 'OF TECHNOLOGY', 512, 589, 51, 923, chalk)
    type(c, 'FOULS', 116, 202, 29, 172, chalk)
    type(c, 'FOULS', 907, 202, 29, 172, chalk)
    const live = count !== undefined
    type(c, live ? 'MADE' : 'CALTECH', 338, 181, 35, 178, chalk)
    type(c, live ? 'SHOTS' : 'GUEST', 682, 181, 35, 178, chalk)
    type(c, live ? 'LIMIT' : 'PERIOD', 511, 335, 31, 128, chalk)
    if (live) {
      type(c, String(points), 338, 278, 129, 164, '#ff4d32')
      type(c, String(count), 682, 278, 129, 164, '#ff5030')
      type(c, '5', 511, 406, 79, 96, '#ffca4b')
    } else {
      type(c, '88', 338, 278, 129, 164, '#231b1c')
      type(c, '88', 682, 278, 129, 164, '#231b1c')
    }
    type(c, live ? 'FREE THROWS' : 'PLAYER     FOUL     TIME OUTS', 512, 452, 23, 508, chalk)
  }
  // The smaller board over the BEAVERS exit has a clock between two
  // emblems. Reuse the court's existing artwork for those corner panels.
  function drawAuxiliary(c, w, h, points, count) {
    const live = count !== undefined
    c.fillStyle = '#15131a'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#e2ded4'
    c.lineWidth = 4
    c.strokeRect(3, 3, w - 6, h - 6)
    c.strokeRect(161, 3, 206, 72)
    c.drawImage(badge.image, 41, 9, 85, 69)
    c.drawImage(emblem.image, 411, 9, 66, 66)
    type(c, live ? 'MADE' : 'CALTECH', 84, 99, 26, 140, chalk)
    type(c, live ? 'SHOTS' : 'GUEST', 444, 99, 26, 140, chalk)
    type(c, live ? 'LIMIT' : 'PERIOD', 264, 106, 21, 107, chalk)
    if (live) {
      type(c, 'PRACTICE', 264, 42, 34, 181, '#ffca4b')
      type(c, String(points), 84, 157, 82, 131, '#ff4d32')
      type(c, String(count), 444, 157, 82, 131, '#ff5030')
      type(c, '5', 264, 157, 66, 77, '#ffca4b')
    }
    type(c, 'PLYR    FOUL    PTS', 264, 205, 17, 222, chalk)
    for (const side of [-1, 1]) {
      type(c, 'FOULS', 264 + side * 211, 205, 17, 82, chalk)
      type(c, 'T.O.L.', 264 + side * 141, 280, 17, 76, chalk)
    }
  }
  const primary = painted(1024, 620, draw)
  const auxiliary = painted(528, 300, drawAuxiliary)
  function update(points, count) {
    const key = count === undefined ? undefined : points + '/' + count
    if (key === previous) return
    previous = key
    clocks(points, count)
    draw(primary.image.getContext('2d'), 1024, 620, points, count)
    drawAuxiliary(auxiliary.image.getContext('2d'), 528, 300, points, count)
    primary.needsUpdate = true
    auxiliary.needsUpdate = true
  }
  return { primary, auxiliary, update }
}

function poly(c, points, fill) {
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.closePath()
  c.fillStyle = fill
  c.fill()
}
function disc(c, x, y, r, fill) {
  c.beginPath()
  c.arc(x, y, r, 0, 2 * PI)
  c.fillStyle = fill
  c.fill()
}

export function wordmark(name, fill = orange, border = chalk) {
  return painted(1024, 242, (c) => varsity(c, name, 512, 121, 987, 225, border, fill))
}
export function torch() {
  return painted(448, 448, (c) => {
    disc(c, 224, 224, 219, orange)
    poly(
      c,
      [
        [206, 435],
        [211, 192],
        [238, 192],
        [242, 435],
      ],
      chalk,
    )
    poly(
      c,
      [
        [180, 185],
        [268, 185],
        [250, 210],
        [198, 210],
      ],
      chalk,
    )
    poly(
      c,
      [
        [225, 47],
        [263, 112],
        [257, 153],
        [229, 177],
        [240, 134],
        [221, 105],
        [228, 161],
        [207, 173],
        [183, 147],
        [184, 119],
      ],
      chalk,
    )
    poly(
      c,
      [
        [143, 437],
        [157, 291],
        [183, 252],
        [236, 257],
        [263, 284],
        [259, 338],
        [225, 351],
        [212, 311],
        [186, 433],
      ],
      chalk,
    )
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#9e4a2d'
      c.fillRect(190, 272 + 17 * i, 60 - 3 * i, 4)
    }
  })
}
// Small, original beaver insignia for the pads and side wall.
export function beaver() {
  return painted(512, 415, (c) => {
    for (const s of [-1, 1]) {
      disc(c, 256 + 93 * s, 132, 55, black)
      disc(c, 256 + 93 * s, 132, 41, '#914228')
    }
    disc(c, 256, 192, 141, black)
    disc(c, 256, 192, 130, '#b64d26')
    for (const s of [-1, 1]) {
      disc(c, 256 + 43 * s, 177, 21, chalk)
      disc(c, 256 + 43 * s, 178, 14, black)
      disc(c, 256 + 37 * s, 238, 43, chalk)
    }
    disc(c, 256, 213, 24, black)
    c.fillStyle = chalk
    c.fillRect(229, 268, 24, 39)
    c.fillRect(259, 268, 24, 39)
    varsity(c, 'CALTECH', 256, 58, 488, 101, chalk, '#843421')
    varsity(c, 'BEAVERS', 256, 372, 355, 74, chalk, black)
  })
}
export function flag() {
  return painted(360, 576, (c, w, h) => {
    for (let i = 0; i < 13; i++) {
      c.fillStyle = i % 2 ? '#f0e6df' : '#9e2932'
      c.fillRect((i * w) / 13, 0, w / 13 + 1, h)
    }
    c.fillStyle = '#192139'
    c.fillRect(0, 0, (7 * w) / 13, h * 0.404)
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < (j % 2 ? 5 : 6); i++) {
        const x = 19 + 19.5 * j,
          y = 18.6 + 39 * i + 19.5 * (j % 2)
        poly(
          c,
          Array.from({ length: 10 }, (_, n) => {
            const a = (n * PI) / 5,
              r = n % 2 ? 4 : 8.4
            return [x + r * sin(a), y - r * cos(a)]
          }),
          chalk,
        )
      }
  })
}
export function conference() {
  return painted(780, 678, (c) => {
    const colors = [
      '#46779e',
      '#ce6b38',
      '#654053',
      '#7e2319',
      '#922e1f',
      '#365339',
      '#d98251',
      '#366dad',
      '#80392b',
      '#522e65',
    ]
    const schools = [
      'SCIAC',
      'Caltech',
      'CAL LUTHERAN',
      'CHAPMAN',
      'CMS',
      'LA VERNE',
      'OCCIDENTAL',
      'POMONA · PITZER',
      'REDLANDS',
      'WHITTIER',
    ]
    for (const [i, name] of schools.entries()) {
      const x = i ? ((i - 1) % 3) * 260 : 260,
        y = i ? Math.ceil(i / 3) * 168 : 0
      c.fillStyle = colors[i]
      c.fillRect(x + 3, y + 3, 249, 158)
      type(c, name, x + 128, y + 81, 37, 229, chalk, true)
    }
  })
}

export function ceilingTiles({ random }, length, span) {
  return painted(1536, 672, (c, w, h) => {
    c.fillStyle = '#d0bda6'
    c.fillRect(0, 0, w, h)
    const l = w / 38,
      d = h / 12
    for (let i = 0; i < 38; i++)
      for (let j = 0; j < 12; j++) {
        c.fillStyle = random() < 0.4 ? '#5a331012' : '#ffeed11c'
        c.fillRect(i * l, j * d, l, d)
        c.strokeStyle = '#5f4e424a'
        c.lineWidth = 0.74
        c.strokeRect(i * l, j * d, l, d)
      }
    // Static indirect shade behind the six roof trusses and along both
    // supply ducts. This stays fixed across quality changes.
    function shade(x, y, u, v) {
      c.save()
      c.translate(x, y)
      c.scale(u, v)
      const gradient = c.createLinearGradient(-1, 0, 1, 0)
      for (const [offset, alpha] of [
        [0, '00'],
        [0.3, '38'],
        [0.5, 'a2'],
        [0.7, '38'],
        [1, '00'],
      ])
        gradient.addColorStop(offset, '#41342c' + alpha)
      c.fillStyle = gradient
      c.fillRect(-1, 0, 2, 1)
      c.restore()
    }
    for (let i = 0; i < 6; i++)
      shade(w * (0.5 + ((i - 2.5) * 5.531) / length), 0, (1.294 * w) / length, h)
    c.translate(w, 0)
    c.rotate(PI / 2)
    for (const p of [0, 0.424, 1]) shade(h * p, 0, (1.08 * h) / span, w)
  })
}

export function wallWash(width, count) {
  return painted(1024, 384, (c, w, h) => {
    c.scale(w / width, h / 10)
    const wash = c.createLinearGradient(0, 0, 0, 10)
    for (const [p, color] of [
      [0, '#948672'],
      [0.14, '#ad9d88'],
      [0.43, '#c8bba9'],
      [0.72, '#c1b5a4'],
      [0.91, '#b5ae9e'],
      [1, '#857767'],
    ])
      wash.addColorStop(p, color)
    c.fillStyle = wash
    c.fillRect(0, 0, width, 10)
    const step = width / count
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * step
      const g = c.createRadialGradient(x, 5.6, 0, x, 5.6, step * 0.71)
      g.addColorStop(0, '#f5fbffeb')
      g.addColorStop(0.59, '#ebf6ff74')
      g.addColorStop(1, '#fffffe00')
      c.fillStyle = g
      c.fillRect(x - step, 0, 2 * step, 10)
    }
    c.fillStyle = '#241f1e'
    c.fillRect(0, 7.223, width, 0.207)
    c.fillRect(0, 9.877, width, 0.123)
  })
}

export function championship(index) {
  return painted(244, 344, (c, w, h) => {
    c.fillStyle = index < 2 ? '#1a131b' : '#963d34'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#c89463'
    c.lineWidth = 4
    c.strokeRect(5, 5, w - 10, h - 10)
    varsity(c, 'CALTECH', w / 2, 44, 200, 54, '#f1d0af', '#994639')
    if (index < 2) {
      type(c, index ? 'Point Club' : 'Rebound Club', 122, 99, 28, 220, chalk, true)
    } else {
      c.fillStyle = chalk
      c.fillRect(5, 78, 234, 35)
      const sport = ['VOLLEYBALL', "WOMEN’S BASKETBALL", "MEN’S BASKETBALL"][index - 2]
      type(c, sport, 122, 97, 21, 218, '#812c28')
    }
    for (let i = 0; i < 12; i++) {
      c.fillStyle = i % 2 ? '#ebd5c2' : '#c79e89'
      c.fillRect(34, 133 + i * 15, 93 + 17 * cos(i), 6)
      c.fillRect(174, 133 + i * 15, 32, 6)
    }
  })
}
export function exitLight() {
  return painted(216, 94, (c, w, h) => {
    c.fillStyle = '#deedd3'
    c.fillRect(0, 0, w, h)
    type(c, 'EXIT', 108, 46, 74, 187, '#268057')
  })
}
// A generic squad: heads over uniform shirts, in one photograph's frame.
function squad(c, x, y, w, h, count, uniform, backdrop) {
  c.fillStyle = backdrop
  c.fillRect(x, y, w, h)
  const step = w / count,
    r = Math.min(step * 0.22, h * 0.11)
  for (let j = 0; j < count; j++) {
    const cx = x + step * (j + 0.5),
      top = y + h * (j % 2 ? 0.5 : 0.44)
    disc(c, cx, top - r, r, j % 3 ? '#b98263' : '#805442')
    c.fillStyle = uniform
    c.fillRect(cx - step * 0.38, top, step * 0.76, y + h - top)
  }
}
export function teamPosters() {
  const uniforms = [orange, '#8b8e91', '#202b4c', '#efe2c4']
  return painted(1200, 196, (c) => {
    for (let i = 0; i < 7; i++) {
      const x = i * 173,
        uniform = uniforms[i % 4]
      c.fillStyle = i % 2 ? '#eeece2' : '#e7e3d5'
      c.fillRect(x, 0, 148, 196)
      c.fillStyle = '#a9322f'
      if (i % 2) for (const u of [2, 143]) c.fillRect(x + u, 8, 3, 180)
      else c.fillRect(x + 8, 6, 132, 4)
      // One landscape group, two stacked rows, or a three-photo collage.
      if (i % 3 === 0) squad(c, x + 8, 17, 132, 88, 6 + (i % 2), uniform, '#667461')
      else if (i % 3 === 1) {
        squad(c, x + 8, 17, 80, 88, 3, uniform, '#9a7b5c')
        squad(c, x + 92, 17, 48, 42, 2, uniforms[(i + 1) % 4], '#56667d')
        squad(c, x + 92, 63, 48, 42, 2, uniform, '#77584f')
      } else {
        squad(c, x + 8, 17, 132, 42, 7, uniform, '#56667d')
        squad(c, x + 8, 61, 132, 44, 5, uniform, '#9a7b5c')
      }
      const count = 2 + (i % 3),
        w = (132 - 4 * (count - 1)) / count
      for (let j = 0; j < count; j++) {
        const u = x + 8 + j * (w + 4)
        c.fillStyle = '#29242a'
        c.fillRect(u, 114, w, 34)
        disc(c, u + w * (j % 2 ? 0.62 : 0.4), 125, 5, '#765246')
        c.fillStyle = '#514750'
        c.fillRect(u + w * 0.2, 132, w * 0.6, 16)
      }
      c.fillStyle = '#55505a'
      for (let j = 0; j < 4; j++) c.fillRect(x + 8, 157 + j * 8, 107 + 12 * sin(i + 7 * j), 2)
    }
  })
}
