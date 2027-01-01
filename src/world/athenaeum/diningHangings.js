// The two painted wall coverings of the Athenaeum's Main Dining Room.
import { RepeatWrapping } from 'three'
import { circle } from '../../interiors/roomDetails'
import { painted } from '../../interiors/roomKit'

const pi = Math.PI

// Gold on olive-bronze in the June 2026 view (A9Yfk1XMoTE at 103 s). The
// baroque repeat is an original drawing at about the scale seen there.
export function damask() {
  const map = painted(192, 224, g => {
    g.fillStyle = '#644c29'
    g.fillRect(0, 0, 192, 224)
    const leaf = (x, y, rx, ry, turn, color) => {
      g.fillStyle = color
      g.beginPath()
      g.ellipse(x, y, rx, ry, turn, 0, 2 * pi)
      g.fill()
    }
    // One half of the motif. It is mirrored about its stem.
    const half = () => {
      // A palmette opening over a two-handled vase.
      for (const [a, reach, color] of [[1.25, 33, '#8b6c34'], [.8, 42, '#99783b'], [.38, 49, '#8b6c34']])
        leaf(Math.sin(a) * reach * .55, -Math.cos(a) * reach * .55, 7.5, reach * .5, a, color)
      g.fillStyle = '#99783b'
      g.beginPath()
      g.moveTo(0, 4)
      g.bezierCurveTo(27, 2, 25, 27, 7, 31)
      g.lineTo(6, 39)
      g.bezierCurveTo(14, 42, 17, 47, 0, 47)
      g.fill()
      leaf(10, 16, 4, 8, -.5, '#644c29')
      // Acanthus sweeping from the foot into an ogee around the vase.
      g.strokeStyle = '#8b6c34'
      g.lineWidth = 7
      g.beginPath()
      g.moveTo(3, 63)
      g.bezierCurveTo(42, 66, 76, 30, 68, -10)
      g.bezierCurveTo(62, -40, 30, -46, 24, -71)
      g.bezierCurveTo(21, -84, 31, -94, 42, -87)
      g.stroke()
      for (const [x, y, turn, long] of [
        [30, 55, 2.1, 14], [55, 38, 2.6, 16], [71, 9, .35, 16], [64, -26, -.5, 15],
        [42, -43, -1.15, 13], [22, -62, .65, 11], [48, 15, -.75, 12], [41, -18, .7, 10],
      ]) leaf(x, y, long * .36, long, turn, turn > 1 ? '#99783b' : '#82632f')
      circle(g, 40, -82, 5, '#99783b')
      leaf(12, 62, 5, 13, .95, '#99783b')
      leaf(19, 79, 4, 11, 2.25, '#82632f')
    }
    const motif = (x, y) => {
      for (const s of [-1, 1]) {
        g.save()
        g.translate(x, y)
        g.scale(s, 1)
        half()
        g.restore()
      }
      leaf(x, y - 47, 5, 13, 0, '#99783b')
      circle(g, x, y - 66, 6.5, '#8b6c34')
      leaf(x, y - 80, 3, 9, 0, '#99783b')
      circle(g, x, y + 57, 7, '#8b6c34')
      leaf(x, y + 74, 4, 10, 0, '#99783b')
    }
    // Drop repeat, with a small quatrefoil where four motifs meet.
    for (const [x, y] of [[96, 112], [0, 0], [192, 0], [0, 224], [192, 224]]) motif(x, y)
    for (const [x, y] of [[0, 112], [192, 112], [96, 0], [96, 224]]) {
      for (let i = 0; i < 4; i++) {
        const a = i * pi / 2
        leaf(x + 11 * Math.sin(a), y - 11 * Math.cos(a), 5, 11, a, '#8b6c34')
      }
      circle(g, x, y, 4, '#99783b')
    }
    // Warp threads break up the flat gold.
    g.fillStyle = '#2b21101c'
    for (let x = 0; x < 192; x += 3) g.fillRect(x, 0, 1, 224)
  })
  map.wrapS = map.wrapT = RepeatWrapping
  map.repeat.set(26, 5)
  return map
}

// The 061-0 photograph shows a large, dark verdure tapestry on the window side
// of the left wall. This is an original scene, not a copy of the weaving.
export function tapestry(random) {
  return painted(640, 400, (g, w, h) => {
    const leaf = (x, y, rx, ry, turn, color) => {
      g.fillStyle = color
      g.beginPath()
      g.ellipse(x, y, rx, ry, turn, 0, 2 * pi)
      g.fill()
    }
    const pick = list => list[Math.floor(random() * list.length)]
    const cluster = (x, y, rx, ry, n, colors, size = 7) => {
      for (let i = 0; i < n; i++) {
        const a = random() * 2 * pi, r = Math.sqrt(random())
        leaf(x + rx * r * Math.cos(a), y + ry * r * Math.sin(a),
          size * (.4 + .4 * random()), size * (.7 + .6 * random()), random() * pi, pick(colors))
      }
    }
    // A wide border of fruit and leaves between two narrow gold fillets.
    g.fillStyle = '#35200f'
    g.fillRect(0, 0, w, h)
    const garland = (x, y) => {
      cluster(x, y, 11, 12, 7, ['#5e4620', '#4b4620', '#6d5226'])
      circle(g, x + 4 * random() - 2, y + 4 * random() - 2, 3.4, pick(['#6e2f1b', '#80602a']))
    }
    for (let x = 22; x < w - 10; x += 19) for (const y of [22, h - 22]) garland(x, y)
    for (let y = 44; y < h - 40; y += 19) for (const x of [22, w - 22]) garland(x, y)
    for (const inset of [3, 40]) {
      g.fillStyle = '#7d6330'
      for (const y of [inset, h - inset - 4]) g.fillRect(inset, y, w - 2 * inset, 4)
      for (const x of [inset, w - inset - 4]) g.fillRect(x, inset, 4, h - 2 * inset)
    }
    // Field: a dim glade with hills far off, closed in by old trees. Plain
    // foliage only: the figures and buildings cannot be made out in the photo.
    const sky = g.createLinearGradient(0, 44, 0, h - 44)
    sky.addColorStop(0, '#2c3220')
    sky.addColorStop(.4, '#5e5a36')
    sky.addColorStop(.62, '#3a381c')
    sky.addColorStop(1, '#1f1a0a')
    g.fillStyle = sky
    g.fillRect(44, 44, w - 88, h - 88)
    cluster(322, 128, 150, 52, 90, ['#6c6844', '#57593a', '#7a7048'], 9)
    for (const [x, y, rx, color] of [[250, 196, 110, '#48502e'], [392, 188, 120, '#515434']])
      leaf(x, y, rx, 30, 0, color)
    for (let i = 0; i < 11; i++)
      cluster(90 + 46 * i, 226 + 18 * Math.sin(2.3 * i), 46, 28, 40, ['#2f371c', '#3c3f1f', '#27301a'], 7)
    // A worn path of light through the middle, as in the photo.
    cluster(332, 262, 88, 24, 70, ['#6e5c2a', '#7d6a33', '#5b501f'], 8)
    cluster(306, 292, 40, 22, 34, ['#665628', '#554a1e'], 7)
    g.strokeStyle = '#27180a'
    for (const [x, top, spread] of [[84, 88, 66], [160, 112, 60], [232, 150, 40], [416, 128, 50], [486, 92, 66], [562, 112, 60]]) {
      const lean = random() * 20 - 10
      g.lineWidth = spread / 5
      g.beginPath()
      g.moveTo(x - lean, h - 68)
      g.bezierCurveTo(x + lean, h - 140, x - lean, top + 90, x, top + 30)
      g.stroke()
      g.lineWidth = spread / 13
      for (const side of [-1, 1]) {
        g.beginPath()
        g.moveTo(x, top + 96)
        g.bezierCurveTo(x + side * 14, top + 62, x + side * 24, top + 58, x + side * spread * .6, top + 30)
        g.stroke()
      }
      for (const [dx, dy] of [[0, 0], [-.6, .55], [.55, .5], [-.15, 1.05], [.3, 1.5], [.2, -.5]]) {
        cluster(x + dx * spread, Math.max(58, top + dy * spread), spread * .74, spread * .5, 40,
          ['#131a09', '#1e2810', '#293214'], 8)
        cluster(x + dx * spread - 6, Math.max(54, top + dy * spread - 9), spread * .56, spread * .3, 15,
          ['#4a4b22', '#5c5026', '#37401d'], 5)
      }
    }
    cluster(320, 66, 262, 30, 260, ['#1b240e', '#27300f', '#37381a', '#423c1a'], 8)
    for (const x of [170, 470]) cluster(x, 276, 58, 34, 90, ['#1c240d', '#35381a', '#4d461f'], 7)
    for (let x = 58; x < w - 50; x += 27)
      cluster(x, h - 66 + 12 * random(), 24, 20, 28, ['#171d0a', '#2b3011', '#44401a', '#321b0a'], 8)
    for (let i = 0; i < 40; i++)
      circle(g, 60 + random() * (w - 120), h - 90 + random() * 36, 2.2, pick(['#704324', '#7f6a36']))
    // Faded flecks and weft ribs make it read as a weaving, not a painting.
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = pick(['#b39a5a1c', '#0b070130', '#7b3d1c18'])
      g.fillRect(46 + random() * (w - 94), 46 + random() * (h - 94), 2 + 3 * random(), 2)
    }
    g.fillStyle = '#120c0530'
    for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1)
  })
}
