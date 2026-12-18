// Soft ground occlusion in world units on the static landscape texture.
export function contactShade(ctx, x, z, w, d, alpha) {
  ctx.save()
  ctx.translate(x, z)
  ctx.scale(w, d)
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, 'rgba(42,26,22,' + alpha + ')')
  g.addColorStop(1, '#2a1a1600')
  ctx.fillStyle = g
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
}
