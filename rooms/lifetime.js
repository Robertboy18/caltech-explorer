// Gameplay timers stop in an empty room. Connection and moderation deadlines
// always use wall time, including while no browser is connected.
export function roomNow(s, wall) {
  return (s.elapsed ?? 0) + (s.since == null ? 0 : Math.max(0, wall - s.since))
}
export function wake(s, wall) {
  if (s.since != null) return
  s.since = wall
  const clock = s.world?.clock
  if (clock?.live) Object.assign(clock, { ms: wall, at: roomNow(s, wall) })
}
export function sleep(s, wall) {
  s.elapsed = roomNow(s, wall)
  s.since = null
}
