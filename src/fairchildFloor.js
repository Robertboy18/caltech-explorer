import { Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import { painted } from './roomKit'
import { pool } from './roomDetails'
import { lowerWindows, vaultOffset } from './fairchildPlan'

// The carpets are matte. One small weave tile supplies the fibers and one
// shadow stamp supplies both the short contact and wider penumbra.
function textile(c, random, level) {
  const value = level === 3 ? [95, 95, 102] : level === 1 ? [105, 110, 106] : [126, 126, 114]
  const tile = document.createElement('canvas')
  tile.width = tile.height = 128
  const t = tile.getContext('2d', { willReadFrequently: true })
  const pixels = t.createImageData(128, 128)
  for (let y = 0, i = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const shade = (random() - 0.5) * 20 + (x % 4 < 2 ? 1 : -1) * (y % 4 < 2 ? 5 : 2)
      for (const tone of value) pixels.data[i++] = tone + shade
      pixels.data[i++] = 255
    }
  t.putImageData(pixels, 0, 0)
  c.fillStyle = c.createPattern(tile, 'repeat')
}

function contacts(c, kit) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 96
  const t = tile.getContext('2d', { willReadFrequently: true })
  t.fillStyle = t.shadowColor = '#1a110d'
  for (const blur of [17, 4]) {
    t.globalAlpha = blur === 17 ? 0.47 : 0.72
    t.shadowBlur = blur
    t.fillRect(24, 24, 48, 48)
  }
  c.save()
  for (const [x, z, w, d, opacity, yaw] of kit.contacts) {
    c.save()
    c.translate(x, z)
    if (yaw) c.rotate(-yaw)
    c.globalAlpha = Math.min(0.91, opacity * 1.23)
    // Keep a wide desk's shadow from doubling the size of the top.
    c.drawImage(tile, -w, -d, 2 * w, 2 * d)
    c.restore()
  }
  if (kit.beanbag) {
    const { x, z } = kit.beanbag
    pool(c, x, z, 1.03, 0.96, '#1a110ddb')
    pool(c, x, z, 0.76, 0.72, '#100d0beb')
  }
  t.clearRect(0, 0, 96, 96)
  t.globalAlpha = 1
  t.shadowBlur = 0
  for (const x of [-0.188, 0.188])
    for (const z of [-0.19, 0.19]) pool(t, 48 + 100 * x, 48 + 100 * z, 8, 8, '#21150ee0')
  for (const { x, y, z, yaw } of kit.seats) {
    if (y !== 1.19) continue
    c.save()
    c.translate(x, z)
    c.rotate(yaw)
    c.drawImage(tile, -0.48, -0.48, 0.96, 0.96)
    c.restore()
  }
  c.restore()
}

export function libraryFloor(kit, level, windows) {
  const back = level === 3 ? -21 - vaultOffset : -21,
    end = level === 3 ? 21 - vaultOffset : level === 1 ? 14.96 : 21
  const extension = level === 0 ? lowerWindows.wall - 7.48 : 0
  const width = 15.06 + extension,
    depth = end - back
  const map = painted(
    576,
    level === 2 ? 1536 : 1344,
    (c, w, h) => {
      textile(c, kit.random, level)
      c.fillRect(0, 0, w, h)
      c.scale(w / width, h / depth)
      c.translate(7.53, -back)
      if (level === 3) {
        // The media room and the adjacent seminar room have lower ceilings
        // and a darker carpet than the reading room.
        c.fillStyle = '#670d0eaf'
        c.fillRect(-7.53, back, 15.06, 6.064)
        c.fillStyle = '#14071324'
        for (let i = 0; i < 60; i++) c.fillRect(-7.53, back + i * 0.1, 15.06, 0.03)
      }
      if (level === 1) {
        c.fillStyle = '#c5bba8'
        c.fillRect(-7.54, -3.92, 15.08, 8.49)
        c.fillStyle = '#64584c38'
        for (let i = -12; i <= 12; i++) c.fillRect(i * 0.637, -3.92, 0.018, 8.49)
        for (let i = -6; i <= 7; i++) c.fillRect(-7.54, i * 0.637, 15.08, 0.018)
        for (const s of [-1, 1]) {
          c.fillStyle = '#404344'
          c.fillRect(7.5 * s, -1.29, -s * 1.356, 2.58)
          c.fillStyle = '#8b887862'
          for (let i = 0; i < 25; i++) c.fillRect(s * (7.47 - i * 0.053), -1.27, 0.018, 2.54)
        }
      }
      for (const s of [-1, 1]) {
        c.fillStyle = '#28140509'
        for (let j = 0; j < 21; j++) {
          const x = s * 7.56,
            d = -s * j * 0.036
          if (s === 1 && extension) {
            c.fillRect(x, back, d, 21 - lowerWindows.edge)
            c.fillRect(x + extension, -lowerWindows.edge, d, 2 * lowerWindows.edge)
            c.fillRect(x, lowerWindows.edge, d, 21 - lowerWindows.edge)
          } else c.fillRect(x, back, d, end - back)
        }
      }

      for (const pane of windows) {
        const x = (pane.min.x + pane.max.x) / 2,
          z = (pane.min.z + pane.max.z) / 2
        pool(c, x, z, 2.82, 1.46, '#e5dfc42f')
      }
      contacts(c, kit)
    },
    { willReadFrequently: true },
  )
  const floor = new Mesh(new PlaneGeometry(width, depth), new MeshBasicMaterial({ map }))
  floor.rotation.x = -Math.PI / 2
  floor.position.set(extension / 2, 0, (end + back) / 2)
  kit.scene.add(floor)
  return (day) => floor.material.color.setScalar(0.736 + 0.298 * day)
}
