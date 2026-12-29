// One quiet, short bell. Only play on an already unlocked effects output.
export function notification() {
  let last = -Infinity
  return (ctx, now = performance.now()) => {
    if (ctx?.state !== 'running' || now - last < 1000) return
    last = now
    const tone = ctx.createOscillator()
    const level = ctx.createGain()
    const start = ctx.currentTime
    tone.frequency.value = 659.25
    level.gain.setValueAtTime(0, start)
    level.gain.linearRampToValueAtTime(0.017, start + 0.014)
    level.gain.exponentialRampToValueAtTime(0.00001, start + 0.44)
    tone.connect(level).connect(ctx.destination)
    tone.onended = () => { tone.disconnect(); level.disconnect() }
    tone.start(start)
    tone.stop(start + 0.45)
  }
}
