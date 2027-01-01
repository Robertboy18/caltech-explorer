// An original late sun street miniature for the Avery student art area,
// painted for a 768 x 336 canvas.

function shape(c, color, points) {
  c.fillStyle = color
  c.beginPath()
  c.moveTo(...points[0])
  for (const point of points.slice(1)) c.lineTo(...point)
  c.lineTo(...points[0])
  c.fill()
}

function line(c, color, width, points) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.moveTo(...points[0])
  for (const point of points.slice(1)) c.lineTo(...point)
  c.stroke()
}

function dab(c, color, x, y, rx, ry, angle = 0) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2)
  c.fill()
}

function wash(c, x, y, w, h, top, bottom) {
  const gradient = c.createLinearGradient(0, y, 0, y + h)
  gradient.addColorStop(0, top)
  gradient.addColorStop(1, bottom)
  c.fillStyle = gradient
  c.fillRect(x, y, w, h)
}

function sky(c, random) {
  wash(c, 0, 0, 768, 240, '#4fc3c9', '#f6dcb4')
  for (let i = 0; i < 8; i++)
    dab(
      c,
      '#d9f0df8c',
      250 + random() * 220,
      48 + random() * 70,
      18 + random() * 26,
      3 + random() * 4,
      -0.12,
    )
}

// Low stucco fronts step down toward the vanishing point at the left.
function storefronts(c) {
  shape(c, '#f1ddae', [
    [0, 164],
    [118, 154],
    [118, 146],
    [254, 134],
    [254, 144],
    [370, 132],
    [500, 118],
    [500, 234],
    [0, 214],
  ])
  shape(c, '#e6c795', [
    [118, 146],
    [254, 134],
    [254, 219],
    [118, 219],
  ])
  line(c, '#a9664a', 4, [
    [0, 165],
    [118, 155],
    [118, 147],
    [254, 135],
    [254, 145],
    [370, 133],
    [498, 119],
  ])
  for (const [x, y, w, h] of [
    [18, 181, 25, 28],
    [62, 178, 34, 34],
    [132, 171, 42, 44],
    [206, 169, 34, 49],
    [272, 166, 42, 56],
    [332, 163, 46, 61],
    [398, 158, 58, 70],
  ]) {
    shape(c, '#345f70', [
      [x, y],
      [x + w, y - 3],
      [x + w, y + h],
      [x, y + h - 2],
    ])
    line(c, '#f8e7bd', 2, [
      [x + w / 2, y],
      [x + w / 2, y + h - 3],
    ])
    line(c, '#b96e50', 6, [
      [x - 4, y - 3],
      [x + w + 4, y - 7],
    ])
  }
  shape(c, '#806c9950', [
    [500, 122],
    [500, 190],
    [330, 221],
    [272, 221],
  ])
  shape(c, '#806c9940', [
    [244, 145],
    [254, 154],
    [150, 217],
    [118, 217],
  ])
}

function brickShop(c, random) {
  shape(c, '#a4493b', [
    [500, 62],
    [768, 28],
    [768, 264],
    [500, 234],
  ])
  shape(c, '#6f313b80', [
    [500, 62],
    [590, 51],
    [520, 236],
    [500, 234],
  ])
  for (let i = 0; i < 18; i++) {
    const x = 510 + random() * 230,
      y = 78 + random() * 60
    line(c, i % 2 ? '#c6654a' : '#7f3435', 3, [
      [x, y],
      [x + 9 + random() * 12, y - 2],
    ])
  }
  line(c, '#e2b587', 7, [
    [501, 66],
    [764, 33],
  ])
  line(c, '#5b2a35', 3, [
    [501, 75],
    [766, 43],
  ])
  for (const [x, y] of [
    [522, 90],
    [600, 82],
    [682, 74],
  ]) {
    shape(c, '#20385c', [
      [x, y],
      [x + 48, y - 6],
      [x + 48, y + 49],
      [x, y + 52],
    ])
    line(c, '#d99a73', 3, [
      [x - 3, y + 55],
      [x + 52, y + 51],
    ])
    line(c, '#7fa0ae', 2, [
      [x + 24, y - 2],
      [x + 24, y + 49],
    ])
    line(c, '#52718c', 2, [
      [x + 3, y + 25],
      [x + 45, y + 21],
    ])
  }
  for (const [x, w] of [
    [512, 62],
    [590, 54],
    [660, 96],
  ]) {
    shape(c, '#182d4d', [
      [x, 180],
      [x + w, 178],
      [x + w, 251],
      [x, 243],
    ])
    line(c, '#d5946a', 2, [
      [x, 180],
      [x, 243],
      [x + w, 251],
      [x + w, 178],
    ])
  }
  line(c, '#f3b66d90', 4, [
    [670, 236],
    [710, 196],
  ])
  shape(c, '#d9532f', [
    [500, 156],
    [756, 140],
    [768, 188],
    [482, 192],
  ])
  for (let x = 520; x < 750; x += 46)
    line(c, '#ee7a3e', 9, [
      [x + 8, 160],
      [x, 186],
    ])
  line(c, '#8f3029', 4, [
    [483, 193],
    [766, 189],
  ])
}

function paving(c, random) {
  shape(c, '#e9b995', [
    [0, 212],
    [500, 232],
    [768, 262],
    [768, 336],
    [0, 336],
  ])
  shape(c, '#d8bfdc90', [
    [0, 214],
    [260, 224],
    [768, 312],
    [768, 336],
    [0, 336],
  ])
  for (let i = 0; i < 24; i++) {
    const colors = ['#f6c99a', '#d9c4e4', '#f9dcae']
    dab(
      c,
      colors[i % 3],
      30 + random() * 708,
      268 + random() * 62,
      9 + random() * 18,
      1.5 + random() * 2,
      -0.07,
    )
  }
  // Joints run toward the left middle of the street.
  for (const x of [10, 230, 470, 720])
    line(c, '#a9829a80', 1.5, [
      [120 + (x - 120) * 0.27, 237],
      [x, 336],
    ])
  line(c, '#a9829a70', 1.5, [
    [0, 246],
    [768, 292],
  ])
  // Low sun from the upper right throws long shadows down and left.
  shape(c, '#6d5c9655', [
    [186, 260],
    [208, 262],
    [88, 336],
    [20, 336],
  ])
  shape(c, '#6d5c9645', [
    [434, 260],
    [442, 261],
    [334, 336],
    [320, 336],
  ])
  shape(c, '#6d5c9640', [
    [560, 241],
    [700, 256],
    [520, 336],
    [350, 336],
  ])
}

function tree(c, random) {
  const crowns = [
    [96, 74, 84, 50],
    [186, 62, 100, 48],
    [284, 80, 88, 46],
    [134, 112, 80, 34],
    [248, 118, 66, 30],
    [56, 114, 44, 30],
    [336, 108, 44, 26],
  ]
  for (const [x, y, rx, ry] of crowns) dab(c, '#526f3b', x, y, rx * 0.82, ry * 0.76)
  shape(c, '#392b32', [
    [156, 267],
    [171, 218],
    [167, 158],
    [146, 108],
    [158, 106],
    [181, 144],
    [184, 90],
    [194, 90],
    [192, 156],
    [197, 222],
    [212, 267],
  ])
  for (const [x, y, endX, endY] of [
    [174, 164, 70, 92],
    [188, 156, 290, 82],
    [186, 128, 230, 54],
  ]) {
    c.strokeStyle = '#392b32'
    c.lineWidth = 6
    c.beginPath()
    c.moveTo(x, y)
    c.bezierCurveTo(x, y - 30, (x + endX) / 2, endY + 10, endX, endY)
    c.stroke()
  }
  line(c, '#b6704f', 3, [
    [191, 164],
    [193, 220],
    [204, 259],
  ])
  const greens = ['#f2cf45', '#c7d84a', '#9fbd3f', '#668a3c']
  for (const [x, y, rx, ry] of crowns)
    for (let i = 0; i < 20; i++) {
      const turn = random() * Math.PI * 2,
        reach = Math.sqrt(random()) * 0.95,
        rise = Math.sin(turn) * reach
      // Sunlit yellow and lime sit high, deeper greens underneath.
      const tone = greens[Math.min(3, Math.floor((rise + 1) * 1.4 + random() * 1.3))]
      dab(
        c,
        tone,
        x + Math.cos(turn) * reach * rx,
        y + rise * ry,
        5 + random() * 6,
        2.5 + random() * 3,
        random() - 0.8,
      )
    }
}

function lamppost(c) {
  line(c, '#29404a', 4, [
    [438, 262],
    [438, 112],
  ])
  line(c, '#29404a', 2, [
    [428, 126],
    [438, 118],
    [448, 126],
  ])
  shape(c, '#ffe39a', [
    [431, 98],
    [445, 98],
    [442, 113],
    [434, 113],
  ])
  line(c, '#29404a', 3, [
    [428, 99],
    [438, 90],
    [448, 99],
    [428, 99],
  ])
  line(c, '#29404a', 7, [
    [438, 250],
    [438, 263],
  ])
  line(c, '#f4b56c', 1.5, [
    [441, 122],
    [441, 246],
  ])
}

export function paintAveryScene(c) {
  let seed = 2022
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  c.save()
  c.lineCap = 'round'
  sky(c, random)
  storefronts(c)
  brickShop(c, random)
  paving(c, random)
  tree(c, random)
  lamppost(c)
  c.restore()
}
