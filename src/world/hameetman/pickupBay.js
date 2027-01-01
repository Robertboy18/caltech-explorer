import { painted } from '../../interiors/roomKit'

// The 2024 view across the long island shows two separate reveals.
// The left side held dishes and condiments on that visit. Stock varies.
// Keep the openings within the solid cabinet, clear of the passing aisle.
const white = '#fbfaf7'
const shadow = '#1d1d1d'
const steel = '#aba9a2'

function dishes({ drum, cone }) {
  for (const z of [.963, 1.168, 1.373]) {
    for (let i = 0; i < 3; i++) {
      const y = .533 + i * .019
      drum(1.74, y, z, .149, .036, .149, i === 2 ? '#f6e7d4' : '#dbd9d0')
      drum(1.74, y + .012, z, .175, .014, .175, '#f3f4f1')
    }
  }
  // Sauce and straw holders, with separate tops and bright paper collars.
  const tones = ['#692c20', '#edab3d', '#bab9b8', '#d0b25f', '#a23115', '#677b4d', '#9b5234']
  for (const [i, tint] of tones.entries()) {
    const z = 1.542 + i * .102
    const height = [.168, .188, .121][i % 3]
    drum(1.728, .515 + height / 2, z, .079, height, .079, tint)
    drum(1.728, .587, z, .081, .064, .081, i % 2 ? '#d2cdaf' : '#f1efd9')
    if (i % 3 === 2) {
      for (const offset of [-.018, 0, .018])
        drum(1.728, .682, z + offset, .007, .135, .007, white, 'matte', 0, offset * 6)
    } else {
      cone(1.728, .542 + height, z, .067, .054, .067, tint)
      drum(1.728, .582 + height, z, .019, .029, .019, '#ededdb')
    }
  }
}

export function pickupBay(k, { south, north }) {
  const { box, drum, panel } = k
  const span = north - south, center = (north + south) / 2
  box(2.15, .552, center, .5, .896, span, white)
  box(1.75, .297, center, .3, .386, span, white)
  box(1.75, .9735, center, .3, .053, span, white)
  for (const [a, b] of [[south, .72], [2.3, 2.45], [4.03, north]])
    box(1.75, .7185, (a + b) / 2, .3, .457, b - a, white)
  for (const z of [1.51, 3.24]) {
    box(1.877, .718, z, .045, .457, 1.58, shadow)
    for (const side of [-1, 1])
      box(1.731, .718, z + side * .776, .246, .457, .028, shadow)
    box(1.731, .5025, z, .246, .025, 1.524, shadow)
    box(1.735, .925, z, .238, .044, 1.524, shadow)
    box(1.746, .9, z, .082, .01, 1.476, '#fff4d9', 'light')
    box(1.612, .709, z, .008, .388, 1.524, '#bfe2ee', 'glass')
    box(1.61, .925, z, .014, .031, 1.46, steel, 'metal')
    box(1.61, .501, z, .014, .011, 1.45, steel, 'metal')
  }
  dishes(k)
  for (let i = 0; i < 12; i++) {
    const z = 2.569 + i * .122
    const tint = ['#cfb645', '#4f865f', '#b47038', '#6d8ea2'][Math.floor(i / 3)]
    const height = i < 3 ? .17 : .183
    drum(1.746, .515 + height / 2, z, .095, height, .095, white)
    drum(1.746, .589, z, .096, .093, .096, tint)
    drum(1.746, .527 + height, z, .047, .025, .047, white)
    drum(1.746, .548 + height, z, .052, .018, .052, tint)
  }
  // The little paper notice on the glass is above the pumps. The lower
  // counter sign remains readable while approaching a waiting espresso.
  const card = painted(256, 204, (c, w, h) => {
    c.fillStyle = '#fbf8e9'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#713627'
    c.textAlign = 'center'
    c.font = 'bold 48px sans-serif'
    c.fillText('PICK UP', 128, 61)
    c.fillText('HERE', 128, 117)
    c.fillStyle = '#da5331'
    c.fillRect(65, 154, 110, 9)
    c.beginPath()
    c.moveTo(164, 139)
    c.lineTo(195, 158)
    c.lineTo(164, 178)
    c.fill()
  })
  panel(1.671, 1.51, .611, .269, .214, card, -Math.PI / 2)
}
