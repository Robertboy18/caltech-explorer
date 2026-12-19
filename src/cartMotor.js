// A low, pulsing motor with a quieter gear whine. Run the pitch and volume
// envelopes on the audio clock so they stay smooth during slow frames.
export function cartMotor() {
  let ctx, wave, motor, whine, volume, throttle = 0
  return function drive(next = 0) {
    if (next === throttle) return
    if (!next) {
      const now = ctx.currentTime
      volume.gain.setTargetAtTime(0, now, 0.035)
      motor.frequency.setTargetAtTime(29, now, 0.09)
      whine.frequency.setTargetAtTime(235, now, 0.09)
      motor.stop(now + 0.22)
      whine.stop(now + 0.22)
      throttle = 0
      return
    }
    if (!throttle) {
      try {
        if (!ctx || ctx.state === 'closed') {
          ctx = new AudioContext()
          const harmonics = new Float32Array([0, .32, .9, .17, .46, .09, .25, .06, .14])
          wave = ctx.createPeriodicWave(new Float32Array(harmonics.length), harmonics)
        }
        if (ctx.state !== 'running') ctx.resume().catch(() => {})
      } catch {
        // Driving also works when the browser has disabled audio.
        return
      }
      volume = ctx.createGain()
      volume.gain.value = 0
      volume.connect(ctx.destination)
      motor = ctx.createOscillator()
      motor.setPeriodicWave(wave)
      motor.frequency.value = 29
      motor.connect(volume)
      whine = ctx.createOscillator()
      whine.frequency.value = 235
      const gears = ctx.createGain()
      gears.gain.value = 0.075
      whine.connect(gears).connect(volume)
      motor.start()
      whine.start()
    }
    throttle = next
    const now = ctx.currentTime
    const hz = next === 2 ? 87 : 61
    motor.frequency.setTargetAtTime(hz, now, 0.32)
    whine.frequency.setTargetAtTime(hz * 8.06, now, 0.32)
    volume.gain.setTargetAtTime(next === 2 ? 0.13 : 0.105, now, 0.045)
  }
}
