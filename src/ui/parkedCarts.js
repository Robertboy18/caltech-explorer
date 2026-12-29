// Full map only. One badge per visible cluster at this zoom.
export function parkedMarkers(fleet, x, z, radius, width) {
  const gap = 20 * (2 * radius / width)
  const points = []
  for (const car of fleet.models) {
    if (car === fleet.active || car.occupied) continue
    const { x: a, z: b } = car.position
    if (Math.max(Math.abs(a - x), Math.abs(b - z)) > radius) continue
    if (!points.some(([u, v]) => Math.hypot(u - a, v - b) < gap)) points.push([a, b])
  }
  return points
}

// World coordinates with a fixed-size golf cart icon in screen pixels.
export function paintCarts(ctx, fleet, x, z, radius, canvas) {
  const width = canvas.clientWidth || canvas.width
  const pixel = 2 * radius / width
  for (const [a, b] of parkedMarkers(fleet, x, z, radius, width)) {
    ctx.save()
    ctx.translate(a, b)
    ctx.scale(pixel, pixel)
    ctx.beginPath()
    ctx.arc(0, 0, 9, 0, Math.PI * 2)
    ctx.fillStyle = '#205461'
    ctx.fill()
    ctx.lineWidth = 1.4
    ctx.strokeStyle = ctx.fillStyle = '#fff'
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-5, -4)
    ctx.lineTo(4, -4)
    ctx.moveTo(-4, -4)
    ctx.lineTo(-4, 1)
    ctx.lineTo(5, 1)
    ctx.lineTo(3, -4)
    ctx.stroke()
    ctx.fillRect(-5, 1, 11, 2)
    for (const u of [-3, 4]) {
      ctx.beginPath()
      ctx.arc(u, 4, 1.3, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
}
