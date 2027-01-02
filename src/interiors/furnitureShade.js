import { BoxGeometry, CylinderGeometry } from 'three'

// Use the static, room-local instances, before their outdoor transform.
// The bottom of a tilted leg can be several centimetres off its centre.
export function supports(model, visit) {
  for (const mesh of model.children) {
    if (!mesh.isInstancedMesh || mesh.material.transparent || mesh.material.isMeshBasicMaterial) continue
    // Dual-resolution drums share a merged buffer across quality levels.
    const round = mesh.geometry instanceof CylinderGeometry || mesh.name.startsWith('small drum ')
    if (!round && !(mesh.geometry instanceof BoxGeometry)) continue
    const m = mesh.instanceMatrix.array
    for (let i = 0; i < mesh.count * 16; i += 16) {
      const height = Math.abs(m[i + 5])
      if (height < .008) continue
      const side = Math.sign(m[i + 5]) / 2
      const x = m[i + 12] - side * m[i + 4]
      const z = m[i + 14] - side * m[i + 6]
      const bottom = m[i + 13] - height / 2
      if (bottom < -.012 || bottom > 1.15) continue
      const w = Math.hypot(m[i], m[i + 2])
      const d = Math.hypot(m[i + 8], m[i + 10])
      if (w < .008 || d < .008) continue
      visit(x, bottom, z, w, height, d, Math.atan2(m[i + 2], m[i]), round)
    }
  }
}

// Tight ambient shadow beneath individual feet. Paint it once into the
// existing floor before the broad furniture shade, including on Low.
export function furnitureFeet(c, model) {
  supports(model, (x, y, z, w, h, d, angle) => {
    if (y > .009 || h < .023 || Math.min(w, d) > .105 || Math.max(w, d) > .68) return
    c.save()
    c.translate(x, z)
    c.rotate(angle)
    c.scale(w / 2 + .078, d / 2 + .078)
    const shade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    shade.addColorStop(0, '#201615a6')
    shade.addColorStop(.32, '#23191970')
    shade.addColorStop(1, '#251b1a00')
    c.fillStyle = shade
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  })
}
