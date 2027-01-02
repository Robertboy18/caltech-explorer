import { roomGlow } from '../../engine/lighting'

// Background massing only. Keep the survey outline, floor heights and two
// quads per bay. Split each opening with real wall between the framed panes
// instead of a floating strip of trim. Use the same family on every face.
export function pasadenaBays(plane, length, floors, height, left, north, face = 0) {
  const style = Math.abs(Math.round(left) * 7 + Math.round(north) * 11) % 3
  const count = Math.max(1, Math.floor(length / 3.75))
  const pitch = length / count
  const width = Math.min(3.25, pitch * [0.56, 0.68, 0.61][style])
  const gap = 0.084
  for (let floor = 0; floor < floors; floor++) {
    const bottom = (floor + 0.23) * height
    const rise = 0.55 * height
    for (let i = 0; i < count; i++) {
      const start = (i + 0.5) * pitch - width / 2
      // Both panes of an opening belong to one room.
      const room = roomGlow(Math.round(left), Math.round(north), face, floor, i)
      const pane = (u, v, w, h) => plane(u, v, w, h, 0.08, '#415c6b', undefined, room)
      if (style === 1 && rise > 1.75) {
        const lower = (rise - gap) * 0.69
        pane(start, bottom, width, lower)
        pane(start, bottom + lower + gap, width, rise - lower - gap)
      } else {
        const first = (width - gap) * (style === 2 ? 0.36 : 0.5)
        pane(start, bottom, first, rise)
        pane(start + first + gap, bottom, width - first - gap, rise)
      }
    }
  }
}
