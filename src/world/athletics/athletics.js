import { gymBarrier } from '../braun/braunPlan'

// Six lanes around and eight on the south straight, per Caltech's SCIAC meet
// notes. Esri World Imagery shows lane lines 1.067 m apart and curbs 64.3 m
// apart, which fit a 98 m straight on the 400 m lap. Centre and the 0.5°
// turn are measured from the same view and match the Facilities outline to
// half a metre. The May 2024 NAIP stripe at local x ≈ 35.9 m lines up
// with the 100 and 110 m starts. Finish and field fixtures remain estimates.
export const straight = 98,
  radius = (400 - 2 * straight) / (2 * Math.PI) - 0.3,
  lane = 1.067
export const oval = [-114.2, 502.7, -0.008]
export const sprintFinish = 36, trackColor = '#d65c31'
const half = straight / 2,
  chute = 38.9,
  runout = 8.5
export const firstMark = -half - chute, lastMark = half + runout

// Staggers start along the straight until a lane's extra lap distance
// reaches the east bend. Lane one is measured 30 cm in, others at 20 cm.
export function lapStart(i) {
  const extra = i ? 2 * Math.PI * (i * lane - .1) : 0
  const ahead = sprintFinish + extra - half
  const r = radius + i * lane + .2
  return { x: half + Math.min(ahead, 0), angle: -Math.max(0, ahead) / r }
}
// Landing mat on the east apron. Measured 3.3 by 5.5 m, height estimated.
export const highJump = [-38.35, 504.45, 3.3, 5.5, 0.62]
export function track(c, paint, analytic = false) {
  c.save()
  c.translate(oval[0], oval[1])
  c.rotate(oval[2])
  function ring(r) {
    c.beginPath()
    c.roundRect(-half - r, -r, straight + 2 * r, 2 * r, r)
  }
  if (!paint) {
    // Cool concrete apron between the drive and the north straight.
    // Both corners extend to the outside of the turn in the 2026 aerial.
    c.fillStyle = '#c8cace'
    c.fillRect(-82, -44.3, 162, 9.8)
    c.fillRect(-82, -36, 31, 16)
    c.fillRect(51, -36, 29, 14)
    c.fillStyle = trackColor
    ring(radius + 6 * lane + 0.3)
    c.fill()
    // The sprint lanes run straight on past the west curve.
    c.fillRect(-half - chute, radius, straight + chute + runout, 8 * lane + 0.3)
    ring(radius)
    c.fillStyle = '#78a14e'
    c.fill()
    c.save()
    c.clip()
    // Mowing bands follow the long axis in the aerial.
    c.fillStyle = '#83ab56'
    for (let i = -11; i < 11; i += 2) c.fillRect(-half - radius, i * 3, straight + 2 * radius, 3)
    // Surfaced segment inside the west curve and the paved high-jump apron
    // inside the east curve, both from the Facilities infield outline.
    // The apron is the same red surfacing as the lanes in the aerial.
    c.fillStyle = trackColor
    c.fillRect(-half - radius, -radius, half + radius - 76.1, 2 * radius)
    c.fillRect(54.3, -11.2, 30, 4.9)
    c.fillRect(60.6, -6.4, 24, 17)
    c.restore()
  } else {
    // At compact quality the campus texture has only one texel per
    // metre. Draw the narrow surfaces on the 9 texel/m field decal
    // and on the atlas so the long jump run doesn't inherit slab joints.
    c.fillStyle = trackColor
    c.fillRect(-28, 47.6, 41.1, 1.4)
    c.fillRect(-33.8, 54.35, 36.1, 1.36)
    for (const u of [-37.25, 13.1]) {
      c.fillStyle = '#b3aa99'
      c.fillRect(u, 46.47, 9.26, 3.66)
      c.fillStyle = '#ddc89e'
      c.fillRect(u + 0.16, 46.66, 8.94, 3.28)
      c.fillStyle = '#ad8f6633'
      for (let j = 0; j < 26; j++) c.fillRect(u + 0.31, 46.74 + j * 0.119, 8.64, 0.037)
    }
    // Two throwing pads behind the west goal.
    c.save()
    c.fillStyle = '#cdc7bc'
    c.fillRect(-68.35, -0.24, 3.23, 3.17)
    c.translate(-69.1, 9.32)
    c.rotate(0.66)
    c.fillRect(-1.74, -1.16, 3.48, 2.32)
    c.restore()
    c.strokeStyle = c.fillStyle = '#fffaf0'
    c.lineWidth = 0.105
    for (const [x, z, r] of [
      [-66.73, 1.36, 1.25],
      [-69.1, 9.32, 1.067],
    ]) {
      c.beginPath()
      c.arc(x, z, r, 0, 2 * Math.PI)
      c.stroke()
    }
    c.strokeRect(-28, 47.6, 41.1, 1.4)
    c.strokeRect(-33.8, 54.35, 36.1, 1.36)
    for (const u of [-20.1, -17.1, 2.08, 5.08]) c.fillRect(u, 47.6, 0.2, 1.4)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 0.94px sans-serif'
    for (let i = 0; i <= 8; i++) {
      const r = radius + i * lane
      if (!analytic) {
        c.fillRect(firstMark, r - 0.05, i >= 6 ? lastMark - firstMark : chute, 0.105)
        if (i <= 6) {
          ring(r)
          c.stroke()
        }
        if (i < 8) {
          for (const x of [sprintFinish - 110, sprintFinish - 100, sprintFinish])
            c.fillRect(x - 0.06, r, 0.12, lane)
          c.save()
          c.translate(sprintFinish - 1.2, r + lane / 2)
          c.rotate(Math.PI / 2)
          c.fillText(String(i + 1), 0, 0)
          c.restore()
        }
      }
      if (i >= 6) continue
      if (i) {
        const { x, angle } = lapStart(i)
        c.save()
        c.translate(x, 0)
        c.rotate(angle)
        c.fillRect(-0.06, r, 0.12, lane)
        // The small map only needs one set of lane numbers at the finish.
        if (analytic) {
          c.translate(1.05, r + lane / 2)
          c.rotate(Math.PI / 2)
          c.fillText(String(i + 1), 0, 0)
        }
        c.restore()
      }
      for (const x of [-30, 20]) {
        c.fillStyle = '#ffe174'
        c.fillRect(x, r, 0.16, 0.4)
        c.fillStyle = '#fffaf0'
      }
    }
  }
  c.restore()
}

export function wilson(c) {
  c.save()
  c.fillStyle = '#f8f4df'
  for (let x = -251; x < -240; x += 1.45) c.fillRect(x, 183, 0.71, 6)
  for (let x = -253; x < -237; x += 1.5) c.fillRect(x, 208, 0.78, 3.6)
  for (let z = 191; z < 205; z += 1.45) c.fillRect(-258, z, 4, 0.76)
  for (let z = 191; z < 205; z += 1.45) c.fillRect(-235, z, 4, 0.76)
  c.translate(-246, 258)
  c.rotate(-0.0038)
  c.translate(246, -258)
  for (const x of [-249.1, -242.9]) c.fillRect(x, 258, 0.19, 289)
  c.fillStyle = '#f8ce56'
  for (const x of [-246.25, -245.75]) c.fillRect(x, 213, 0.18, 334)
  c.restore()
}
export function courtBarrier(x, z, height, pad, top) {
  if (height <= 1.5 && Math.abs(z - 210) < 0.33 + pad && Math.abs(x + 267) < 6.5 + pad)
    return true
  return gymBarrier(x, z, height, pad, top)
}
export function athletics(b, ground, sign) {
  const stone = '#d7bf98',
    metal = '#2c3739'
  // High-jump landing mat under its grey cover, with the standards and bar
  // on the approach side.
  const [x, z, w, d, h] = highJump,
    y = ground(x, z)
  b.contacts?.box(x, z, w, d, oval[2], y - 0.1, y + h)
  b.box(x, y + 0.05, z, w + 0.3, 0.1, d + 0.3, '#3a3d40', -oval[2])
  b.box(x, y + h / 2 + 0.05, z, w, h, d, '#c6c4be', -oval[2])
  for (const s of [-1, 1]) b.cyl(x - w / 2 - 0.35, y + 1, z + s * 2.05, 0.025, 2, '#d9dcdc')
  b.box(x - w / 2 - 0.35, y + 1.6, z, 0.03, 0.03, 4.1, '#f2d34a')
  // Monument at the California / Wilson corner, facing the boulevard.
  b.box(-267, ground(-267, 210) + 0.64, 210, 13, 1.55, 0.65, stone)
  sign(-267, 209.58, 1, 11, 'POLYTECHNIC SCHOOL', Math.PI, stone, metal, 0.88)
  sign(
    -267,
    209.58,
    0.39,
    9,
    '1030 E. CALIFORNIA  •  PARKING ON WILSON AVE',
    Math.PI,
    stone,
    metal,
    0.35,
  )
}
export function pitchDetails(c, width = 0.12, length = 100, wide = 60) {
  const end = length / 2,
    side = wide / 2,
    spot = end - 11
  c.strokeStyle = c.fillStyle = '#fffdf0'
  c.lineWidth = width
  c.strokeRect(-end, -side, length, wide)
  c.beginPath()
  c.arc(0, 0, 9.15, 0, 2 * Math.PI)
  c.stroke()
  for (const s of [-1, 1]) {
    c.strokeRect(s * end, -20.16, -s * 16.5, 40.32)
    c.strokeRect(s * end, -9.16, -s * 5.5, 18.32)
  }
  c.fillRect(-0.065, -side, 0.13, wide)
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    c.beginPath()
    c.arc(
      spot,
      0,
      9.15,
      Math.PI - Math.acos(5.5 / 9.15),
      Math.PI + Math.acos(5.5 / 9.15),
    )
    c.stroke()
    for (const y of [-side, side]) {
      c.beginPath()
      c.arc(
        end,
        y,
        1,
        y > 0 ? Math.PI : Math.PI / 2,
        y > 0 ? Math.PI * 1.5 : Math.PI,
      )
      c.stroke()
    }
    c.beginPath()
    c.arc(spot, 0, 0.19, 0, 2 * Math.PI)
    c.fill()
    c.restore()
  }
  c.beginPath()
  c.arc(0, 0, 0.2, 0, Math.PI * 2)
  c.fill()
}

// North Field's artificial turf carries the diamond and one soccer pitch.
// Home plate, the 9 ft mound and the 95 ft skinned arc about the rubber are
// measured from Esri World Imagery and agree with NAIP within half a metre.
// Base paths are regulation. The clay is a coloured insert in level turf.
export const home = [-191.5, 372.8]
export const basePath = 27.43
const rubber = 18.44 / Math.SQRT2,
  mound = 17.98 / Math.SQRT2
export function diamond(c, paint) {
  c.save()
  c.translate(...home)
  const clay = '#a9483a',
    chalk = '#fff6de'
  if (!paint) {
    c.fillStyle = clay
    // The skin stops a metre outside each foul line. Only the home plate
    // circle crosses it.
    c.save()
    c.beginPath()
    c.rect(-1.05, -60, 60, 61.05)
    c.clip()
    c.beginPath()
    c.arc(rubber, -rubber, 28.96, 0, 2 * Math.PI)
    c.fill()
    c.fillStyle = '#63924d'
    c.fillRect(0.8, -26.4, 25.6, 25.6)
    c.fillStyle = clay
    for (const [x, z, r] of [
      [basePath, 0, 2.4],
      [0, -basePath, 2.4],
      [basePath, -basePath, 3.4],
      [mound, -mound, 2.74],
      [0, 0, 3.96],
    ]) {
      if (!x && !z) c.restore()
      c.beginPath()
      c.arc(x, z, r, 0, 2 * Math.PI)
      c.fill()
    }
  } else {
    c.fillStyle = c.strokeStyle = chalk
    c.lineWidth = 0.11
    c.beginPath()
    c.moveTo(0, -99)
    c.lineTo(0, 0)
    c.lineTo(100, 0)
    c.stroke()
    c.rotate(Math.PI / 4)
    c.fillRect(-0.305, -18.44, 0.61, 0.16)
    for (const s of [-1, 1]) c.strokeRect(0.38 * s, -1.12, s * 1.22, 1.83)
    c.strokeRect(-0.55, 0.85, 1.1, 1.7)
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(-0.215, -0.215)
    c.lineTo(-0.215, -0.43)
    c.lineTo(0.215, -0.43)
    c.lineTo(0.215, -0.215)
    c.closePath()
    c.fill()
  }
  c.restore()
}

// Two wordmarks inlaid in the turf: red block letters with a white outline
// and no backing panel. One reads from the south beyond the outfield, the
// other reads from the west inside the centre circle. Each measures about
// 15.2 by 3.5 m in the aerial. Typeface is an approximation.
export const wordmarks = [
  [-99.4, 333.3, Math.PI / 2],
  [-151.5, 281, 0],
]
export function northFieldMarks(c) {
  for (const [x, z, a] of wordmarks) {
    c.save()
    c.translate(x, z)
    c.rotate(a)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '900 4px "Arial Black", Impact, sans-serif'
    c.lineJoin = 'round'
    // Fit the measured length whichever face the browser supplies.
    const natural = c.measureText('CALTECH')?.width
    if (natural) c.scale(14.4 / natural, 1)
    for (const [width, color] of [
      [0.66, '#4d2a22'],
      [0.48, '#fff3e2'],
    ]) {
      c.lineWidth = width
      c.strokeStyle = color
      c.strokeText('CALTECH', 0, 0.12)
    }
    c.fillStyle = '#c4452d'
    c.fillText('CALTECH', 0, 0.12)
    c.restore()
  }
}
