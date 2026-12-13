import { pitches } from './fields'
import { pave } from './parking'
import { paintTennis } from './tennis'
// One north-up, metre-scale drawing for both the terrain and the atlas.
export function surfaces(c, data, atlas = false) {
  const colors = {
    'Planting beds': '#648048',
    'Raised planters': '#708847',
    'Shrub borders': '#517548',
    'Tree groves:': '#567342',
    'City Green Space': '#709554',
    'Lawn areas': '#83a755',
    Road: '#74777a',
    Driveway: '#a4998d',
    Path: '#e1d1bb',
    'Tennis Court': '#538477',
    'Athletic Field': '#76a34e',
    water: '#378b99',
  }
  c.save()
  c.fillStyle = atlas ? '#e9e4d5' : '#cfbfa6'
  c.fillRect(-239, -361, 532, 552)
  c.fillRect(-237, 217, 250, 345)
  for (const [kind, ...rings] of data.surfaces) {
    c.beginPath()
    for (const ring of rings) {
      ring.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)))
      c.closePath()
    }
    c.fillStyle = atlas && kind === 'Path' ? '#fff9e9' : colors[kind]
    c.fill('evenodd')
    c.lineWidth = kind === 'water' ? 0.65 : 0.16
    c.strokeStyle = kind === 'water' ? '#eee2d0' : '#504c403d'
    c.stroke()
  }
  pave(c, atlas)
  c.lineWidth = 0.18
  c.strokeStyle = '#fff7df'
  for (let x of [-156.55, -131.1]) {
    c.fillStyle = '#25a9c7'
    c.fillRect(x - 9, 418, 18, 23)
    for (let n = -3; n <= 3; n++) {
      c.fillStyle = '#11648d'
      c.fillRect(x + n * 2.35 - 0.1, 419, 0.2, 21)
    }
  }
  // Exterior paving under the roofed drive, café terrace and west CSS approach.
  c.fillStyle = atlas ? '#fff9e9' : '#d4c9b8'
  c.fillRect(-182, -125, 10.2, 52)
  c.fillRect(-196, -129, 27, 9)
  c.fillRect(128, -34, 7, 18)
  c.beginPath()
  c.moveTo(123, -15)
  c.quadraticCurveTo(128, -18, 130, -30)
  c.lineTo(134, -30)
  c.quadraticCurveTo(132, -19, 128, -15)
  c.fill()
  c.fillRect(315.9, 113, 10.1, 20)
  c.fillRect(309, 119, 23, 8)
  c.fillRect(133, 22, 15.5, 31.1)
  c.fillRect(133, 52, 12, 17)
  c.fillRect(117, 20, 26, 6)
  c.fillRect(232, -94.8, 15, 3.3)
  c.fillRect(239, -98, 5.5, 4.7)
  c.fillRect(53, -295, 5.23, 26)
  c.fillRect(42, -310, 49, 4)
  c.fillRect(50, -307, 8, 18)
  c.fillRect(66, -283, 14, 15)
  c.fillStyle = '#81a251'
  c.fillRect(38, -306, 12, 15.5)
  c.fillStyle = atlas ? '#fff9e9' : '#d4c9b8'
  c.fillRect(-215, -277, 83, 9)
  c.fillRect(-173, -270, 28, 11)
  for (const [x, z, w, d] of [
    [177, 94, 3, 11],
    [188, 173, 3, 16],
    [244, 173, 3, 16],
    [246, 94, 3, 12],
    [187.6, 83, 3, 11],
    [228, 83, 3, 11],
    [280, 42, 15, 3],
    [175, -274, 3, 19],
    [74, -283, 4, 19],
    [268, -33, 3, 16],
    [310, -33, 3, 16],
    [-341, -277, 3, 8],
    [-337, -239, 3, 12],
    [-338, -93, 3, 8],
  ])
    c.fillRect(x - w / 2, z, w, d)
  paintTennis(c, atlas)
  c.beginPath()
  c.roundRect(-199, 461, 164, 93, 46)
  c.fillStyle = '#ae654c'
  c.fill()
  for (let i = 1; i <= 7; i++) {
    c.beginPath()
    c.roundRect(-199 + i, 461 + i, 164 - 2 * i, 93 - 2 * i, 46 - i)
    c.stroke()
  }
  c.beginPath()
  c.roundRect(-191, 469, 148, 77, 38)
  c.fillStyle = '#78a14e'
  c.fill()
  function pitch(x, z, angle) {
    c.strokeStyle = '#fffdf0'
    c.lineWidth = 0.26
    c.save()
    c.translate(x, z)
    c.rotate(angle)
    if (x !== -164)
      for (let i = -5; i < 5; i++) {
        c.fillStyle = i % 2 ? '#83ab56' : '#789e4d'
        c.fillRect(i * 10, -30, 10, 60)
      }
    c.strokeRect(-50, -30, 100, 60)
    c.strokeRect(-50, -30, 50, 60)
    c.beginPath()
    c.arc(0, 0, 9, 0, Math.PI * 2)
    c.stroke()
    for (let i of [-1, 1]) {
      c.strokeRect(i * 50, -20, -i * 16, 40)
      c.strokeRect(i * 50, -9, -i * 5, 18)
    }
    c.restore()
  }
  c.save()
  c.translate(-186, 374)
  c.rotate(-Math.PI / 4)
  c.fillStyle = '#bf8156'
  c.beginPath()
  c.moveTo(0, 0)
  c.arc(0, 0, 47, -Math.PI / 4, Math.PI / 4)
  c.fill()
  c.rotate(Math.PI / 4)
  c.fillStyle = '#80a552'
  c.fillRect(2, -25, 23, 23)
  c.strokeRect(0, -27, 27, 27)
  c.restore()
  for (const args of pitches) pitch(...args)
  c.restore()
}
