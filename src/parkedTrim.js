import * as T from 'three'

// One small mipmapped sheet for all the stationary vehicles. Leave gutters
// around the regions so the colors stay separate from across a parking lot.
const width = 512,
  height = 256
export const trim = {
  lamp: [170, 6, 312, 57],
  tail: [170, 66, 308, 119],
  nose: [321, 6, 396, 57],
  rear: [320, 66, 391, 119],
  plate: [405, 6, 507, 55],
  grille: [168, 129, 495, 170],
  door: [6, 181, 506, 251],
}

function wheel(g) {
  g.save()
  g.translate(80, 80)
  g.fillStyle = '#181b1e'
  g.fillRect(-80, -80, 160, 160)
  function circle(x, y, radius, color) {
    g.beginPath()
    g.arc(x, y, radius, 0, 2 * Math.PI)
    g.fillStyle = color
    g.fill()
  }
  const ring = (radius, color) => circle(0, 0, radius, color)
  ring(77, '#101114')
  ring(75.4, '#242527')
  ring(69.4, '#191b1e')
  ring(67.5, '#222429')
  ring(55.9, '#14171b')
  const rimColor = g.createLinearGradient(-13, -53, 21, 52)
  for (const [t, color] of [
    [0, '#e2e3e6'],
    [0.32, '#93979c'],
    [0.53, '#afb4b9'],
    [0.9, '#787b84'],
    [1, '#d6d8dc'],
  ])
    rimColor.addColorStop(t, color)
  ring(53.6, rimColor)
  ring(49, '#434750')
  ring(46.3, '#16191e')
  ring(41, '#363840')
  ring(36, '#45474a')
  ring(21, '#22242a')
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3)
    for (const [r, tint] of [
      [8, '#616771'],
      [6, '#bcc1c8'],
    ]) {
      g.beginPath()
      g.moveTo(-r, -13)
      g.lineTo(-r * 0.62, -39)
      g.lineTo(-r * 1.24, -49)
      g.lineTo(r * 1.24, -49)
      g.lineTo(r * 0.62, -39)
      g.lineTo(r, -13)
      g.closePath()
      g.fillStyle = tint
      g.fill()
    }
  }
  ring(18, rimColor)
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3)
    circle(0, -13, 2.3, '#3c4246')
    circle(0, -13, 1.4, '#9a9aa0')
  }
  ring(9, '#414247')
  ring(7.5, rimColor)

  g.restore()
}

function panels(g) {
  const rect = (x, y, w, h, c) => {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  const gradient = (y, h, colors) => {
    const shade = g.createLinearGradient(0, y, 0, y + h)
    colors.forEach((c, i) => shade.addColorStop(i / (colors.length - 1), c))
    return shade
  }
  const dot = (x, y, r, c) => {
    g.fillStyle = c
    g.beginPath()
    g.arc(x, y, r, 0, 2 * Math.PI)
    g.fill()
  }
  const lamp = gradient(8, 46, ['#30363d', '#7a858c', '#e9eeed', '#768490', '#ecf4ed'])
  rect(165, 1, 235, 60, '#3b4043')
  rect(174, 10, 132, 43, lamp)
  for (const x of [209, 263]) {
    dot(x, 31, 18, '#4a575a')
    dot(x, 31, 16, '#adb9c2')
    dot(x, 31, 12, '#3a454e')
    dot(x, 31, 9, '#8999a0')
    dot(x + 3, 26, 4, '#e9f8fa')
  }
  rect(178, 47, 125, 4, '#e7f6f8')
  rect(320, 10, 74, 43, lamp)
  rect(365, 10, 27, 43, gradient(10, 43, ['#773f0c', '#f5a02f', '#dc7628']))
  rect(320, 47, 46, 4, '#e7f6f8')
  const tail = gradient(69, 47, ['#631916', '#e54a3b', '#bc231d', '#74120e', '#c4221f'])
  rect(165, 62, 235, 60, '#601316')
  rect(175, 70, 130, 44, tail)
  rect(320, 70, 67, 44, tail)
  for (let x = 179; x < 385; x += 8) rect(x, 73, 3, 15, '#ff8072')
  rect(178, 92, 43, 11, '#f7ded2')
  rect(226, 92, 76, 6, '#ed7362')
  rect(320, 92, 61, 6, '#ed7362')
  rect(400, 2, 112, 59, '#65666a')
  rect(408, 10, 96, 41, '#eeefe6')
  rect(429, 14, 54, 3, '#b15649')
  for (const x of [417, 495]) for (const y of [15, 45]) dot(x, y, 1.9, '#66696c')
  rect(164, 124, 340, 51, '#14161a')
  for (let y = 134; y <= 165; y += 10)
    rect(175, y, 310, 4, gradient(y, 4, ['#8a8d8e', '#43464a', '#16191b']))
  // Multiply just the door paint. A quarter-light and narrow shut lines
  // read more cleanly than coplanar black strips as the camera moves.
  rect(0, 176, 512, 80, gradient(181, 70, ['#d5d6d7', '#ffffff', '#e8e9ea', '#f8f8f8', '#d6d8d9']))
  g.strokeStyle = '#757679'
  g.lineWidth = 1.35
  for (const [x, k] of [
    [134, 4],
    [268, -2],
    [389, -29],
  ]) {
    g.beginPath()
    g.moveTo(x, 178)
    g.lineTo(x, 205)
    g.quadraticCurveTo(x, 218, x + k * 0.4, 226)
    g.lineTo(x + k, 253)
    g.stroke()
  }
  rect(139, 205, 241, 1, '#c9c9ca')
}
let sheet
export function vehicleTrim() {
  if (sheet) return sheet
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const g = canvas.getContext('2d')
  wheel(g)
  panels(g)
  sheet = new T.CanvasTexture(canvas)
  sheet.anisotropy = 4
  sheet.colorSpace = T.SRGBColorSpace
  return sheet
}

export function texel(attr, i, x, y, paint = 0) {
  attr.setXYZ(i, paint, x / width, 1 - y / height)
}
