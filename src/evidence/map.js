import { nearestFootprint } from './records'

const width = 800,
  height = 1060,
  left = -408,
  top = -492
const ink = { site: '#86dac5', selected: '#ff934c', other: '#496571', interior: '#f0be76' }

function trace(ctx, points) {
  ctx.moveTo(...points[0])
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i])
}

function outline(ctx, b) {
  ctx.beginPath()
  for (const ring of [b.p, ...b.holes]) {
    trace(ctx, ring)
    ctx.closePath()
  }
}

function baseMap(ctx, data) {
  ctx.fillStyle = '#122734'
  ctx.fillRect(left, top, width, height)
  for (const [points, kind] of data.areas) {
    if (!points.length) continue
    ctx.beginPath()
    trace(ctx, points)
    ctx.fillStyle = kind === 'water' ? '#3f7991' : kind === 'lot' ? '#1f3743' : '#1c4041'
    ctx.fill()
  }
  ctx.lineCap = 'round'
  for (const [points, w] of data.paths) {
    if (!points.length) continue
    ctx.strokeStyle = w >= 6 ? '#415964' : '#27464e'
    ctx.lineWidth = Math.max(w, 1.3)
    ctx.beginPath()
    trace(ctx, points)
    ctx.stroke()
  }
  ctx.fillStyle = '#253e49'
  for (const b of data.buildings) {
    outline(ctx, b)
    ctx.fill('evenodd')
  }
}

export function surveyMap(canvas, data, records, show) {
  const ctx = canvas.getContext('2d')
  const backdrop = document.createElement('canvas')
  backdrop.width = canvas.width = width
  backdrop.height = canvas.height = height
  const base = backdrop.getContext('2d')
  base.translate(-left, -top)
  baseMap(base, data)
  ctx.translate(-left, -top)
  let selection = records
  canvas.onclick = (e) => {
    const box = canvas.getBoundingClientRect()
    const row = nearestFootprint(
      records,
      left + ((e.clientX - box.left) * width) / box.width,
      top + ((e.clientY - box.top) * height) / box.height,
      (10 * width) / box.width,
    )
    // Keep a generous touch radius on small footprints, but never snap a
    // tap on an excluded building to its neighbour across the street.
    if (row && selection.includes(row)) show(row)
  }
  return function paint(filtered, active) {
    selection = filtered
    ctx.drawImage(backdrop, left, top)
    const matching = new Set(filtered)
    ctx.lineWidth = 1.8
    ctx.strokeStyle = '#122734'
    for (const record of records) {
      outline(ctx, record.building)
      ctx.fillStyle = !matching.has(record)
        ? ink.other
        : record.rooms.length
          ? ink.interior
          : ink.site
      ctx.fill('evenodd')
      ctx.stroke()
    }
    if (active) {
      const b = active.building
      const [l, t, r, d] = b.bounds
      const x = (l + r) / 2,
        z = (t + d) / 2
      outline(ctx, b)
      ctx.fillStyle = ink.selected
      ctx.fill('evenodd')
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 3
      ctx.stroke()
      const rad = Math.max(16, Math.hypot(r - l, d - t) / 2 + 6)
      ctx.beginPath()
      ctx.arc(x, z, rad, 0, Math.PI * 2)
      ctx.lineWidth = 8
      ctx.strokeStyle = '#0e2638'
      ctx.stroke()
      ctx.lineWidth = 4
      ctx.strokeStyle = '#ffd19c'
      ctx.stroke()
      const tx = Math.max(left + 58, Math.min(x, left + width - 58)),
        tz = z - top > rad + 66 ? z - rad - 29 : z + rad + 29
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = 'bold 28px sans-serif'
      ctx.fillStyle = '#ffbd80'
      ctx.fillRect(tx - 50, tz - 20, 100, 40)
      ctx.fillStyle = '#162636'
      ctx.fillText(active.code, tx, tz + 1)
    }
    ctx.fillStyle = '#d6e6ed'
    ctx.textAlign = 'left'
    ctx.font = 'bold 25px sans-serif'
    ctx.textBaseline = 'bottom'
    ctx.fillText('↑ N', left + 14, top + 41)
    ctx.fillText('100 m', left + 14, top + height - 24)
    ctx.fillRect(left + 14, top + height - 21, 100, 4)
  }
}
