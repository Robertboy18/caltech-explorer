// First standing mode of a shallow rectangular basin along each axis.
// Drive it at the recording's sample rate regardless of GPU frame time.
// Depths and damping are illustrative. Coordinates are east and south.
export function response(rows, rate, width, length, depth) {
  const modes = [width, length].map((L) => {
    const k = Math.PI / L
    return {
      w2: 9.81 * k * Math.tanh(k * depth),
      force: (4 * L) / (Math.PI ** 2 * 9.81),
      y: 0,
      v: 0,
    }
  })
  return rows.map((row) =>
    modes.map((m, i) => {
      const a = i ? -row[4] : row[3]
      m.v -= (m.w2 * (m.y + m.force * a) + 0.24 * Math.sqrt(m.w2) * m.v) / rate
      m.y += m.v / rate
      return m.y
    }),
  )
}
export const waterMotion = { value: new Float32Array(4) }
