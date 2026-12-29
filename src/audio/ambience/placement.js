// The ear follows the virtual camera. Distances are in campus metres.
export function placement(ear, source, radius) {
  const dx = source.x - ear.x,
    dz = source.z - ear.z,
    dy = source.y - ear.y
  const range = Math.hypot(dx, dy, dz)
  const pan = (dx * Math.cos(ear.yaw) + dz * Math.sin(ear.yaw)) / Math.max(1, range)
  const fade = Math.max(0, 1 - range / radius)
  return { pan, gain: fade * fade * (3 - 2 * fade) }
}
