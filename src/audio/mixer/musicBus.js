// Music has its own bus. Do not attenuate the cart, match or campus sounds
// that happen to use the same device. Overlapping speakers release separately.
export function musicBus(profile, base) {
  const speakers = new Set()
  let ctx, gain
  const target = () => base * profile.music * (speakers.size ? 0.36 : 1)
  function update(seconds) {
    if (gain) gain.setTargetAtTime(target(), ctx.currentTime, seconds)
  }
  return {
    connect(context) {
      ctx = context
      const bus = ctx.createGain()
      gain = bus.gain
      gain.value = target()
      bus.connect(ctx.destination)
      return bus
    },
    volume(value) {
      profile.music = value
      update(0.025)
    },
    // Call the returned release on finish, cancellation and speech errors.
    narrating() {
      const token = {}
      speakers.add(token)
      update(0.08)
      return () => { if (speakers.delete(token) && !speakers.size) update(0.26) }
    },
  }
}
