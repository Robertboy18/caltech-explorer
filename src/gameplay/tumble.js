// How a player goes down and gets back up, from the time since they were hit.
// Campus walkers keep their simpler fall. Players push up on their hands,
// come through a crouch and shake it off.
const flat = 1.47
const ease = (age, from, to) => {
  const u = Math.max(0, Math.min(1, (age - from) / (to - from)))
  return u * u * (3 - 2 * u)
}
const mix = (a, b, u) => a + (b - a) * u

export function tumble({ age, tilt }) {
  const push = ease(age, 2200, 2800)
  const kneel = ease(age, 2800, 3350)
  const stand = ease(age, 3350, 3900)
  const pitch = age < 2200 ? flat * tilt : mix(mix(mix(flat, 1.02, push), 0.35, kneel), 0, stand)
  const crouch = mix(kneel, 0, stand)
  const brace = mix(mix(push, 0.5, kneel), 0, stand)
  const shake = age > 3350 ? Math.sin(((age - 3350) / 600) * 3 * Math.PI) * 0.22 * (1 - stand) : 0
  return {
    pitch,
    shake,
    // The model turns about its feet. Lift it only as far as the face and
    // belly would otherwise go into the ground.
    raise: 0.36 * (pitch / flat) ** 4,
    // Planted hands reuse the cannon lift's crouch and reach.
    lift: { crouch, hold: brace, hands: 1.05 - 0.46 * crouch },
  }
}
