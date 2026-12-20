export const profiles = {
  low: { name: 'Low', scale: 0.66, pixels: 1430000, reflection: 120 },
  performance: { name: 'Performance', scale: 0.81, pixels: 1560000, reflection: 100 },
  balanced: { name: 'Balanced', scale: 0.83, pixels: 1700000, reflection: 85 },
  high: { name: 'High', scale: 1, pixels: 2420000, reflection: 50 },
  maximum: { name: 'Maximum', scale: 1, pixels: 5400000, reflection: 33 },
}
const levels = Object.keys(profiles)
const high = levels.indexOf('high')
export const lightweight = level => level === 'low' || level === 'performance'
const key = 'caltech.quality'

export function readQuality() {
  try {
    const value = localStorage.getItem(key)
    if (levels.includes(value)) return value
  } catch {
    /* Storage can be disabled in private tabs. */
  }
  return 'auto'
}

export function pixelRatio(level, dpr, width, height) {
  const { scale, pixels } = profiles[level]
  const native = lightweight(level) ? 1 : Math.min(level === 'maximum' ? 2 : 1.5, dpr)
  return Math.min(native * scale, Math.sqrt(pixels / Math.max(1, width * height)))
}

// Count rendered movement, never wall-clock time spent at a menu or at rest.
// The percentile guards against isolated shader or GC spikes. Promotion
// requires substantially more evidence than demotion. Back off failed probes.
export function qualityController(initial = readQuality(), compact = false) {
  // Frame timing cannot detect memory pressure before the first frame.
  const start = compact ? levels.indexOf('low') : high
  const ceiling = compact ? levels.indexOf('performance') : levels.length - 1
  let choice = initial,
    index = initial === 'auto' ? start : levels.indexOf(initial)
  let last,
    lastActive,
    skipUntil = 0,
    windowMs = 0,
    samples = [],
    slow = 0,
    fast = 0,
    target = 60,
    stalls = 0,
    capped = 0
  const recent = []
  let promotedAt = -Infinity,
    retryAt = 0
  function clear() {
    windowMs = 0
    samples = []
  }
  function reset(now) {
    clear()
    recent.length = 0
    last = undefined
    fast = slow = stalls = capped = 0
    skipUntil = now + 1200
  }
  function select(value, now) {
    if (!levels.includes(value) && value !== 'auto') return
    choice = value
    index = value === 'auto' ? start : levels.indexOf(value)
    target = 60
    retryAt = 0
    promotedAt = -Infinity
    reset(now)
    try {
      localStorage.setItem(key, choice)
    } catch {
      /* Session only. */
    }
  }
  function observe(now, active) {
    if (active) {
      if (last === undefined && now - lastActive > 2500) {
        clear()
        fast = slow = capped = 0
      }
      lastActive = now
    }
    let dt = now - last
    last = active ? now : undefined
    if (!active) recent.length = 0
    if (!active || dt <= 350) stalls = 0
    if (choice !== 'auto' || !active || now < skipUntil) return false
    if (!Number.isFinite(dt) || dt <= 0) return false
    // An isolated stall is not a performance trend. Several in succession
    // are actionable, even if every frame misses the regular sample window.
    recent.push(dt)
    if (recent.length > 64) recent.shift()
    let periodic = false
    if (dt > 350) {
      // Separate bursts can consume most of the active time even when
      // every intervening frame meets the target.
      let lost = 0, total = 0, count = 0, bursts = 0
      for (let i = 0; i < recent.length; i++) {
        total += recent[i]
        if (recent[i] <= 350) continue
        if (!i || recent[i - 1] <= 350) bursts++
        lost += recent[i]
        count++
      }
      periodic = count >= 4 && bursts >= 2 && lost > total * 0.6
      if (++stalls < 3 && !periodic) return false
      dt = 350
    }
    samples.push(dt)
    windowMs += dt
    if (!periodic && (windowMs < 1200 || (samples.length < 12 && stalls < 6))) return false
    samples.sort((a, b) => a - b)
    const median = samples[Math.floor(samples.length * 0.5)]
    const p85 = samples[Math.floor(samples.length * 0.85)]
    const uniform30 = samples[Math.floor(samples.length * 0.15)] > 32 && p85 < 34.5
    clear()
    // A very regular 30 Hz cadence that survives a quality reduction can
    // indicate a capped display. Probe upward slowly, watching for misses.
    capped = uniform30 ? capped + 1 : 0
    if (index < high && capped >= 2) target = 30
    if (target === 30 && median < 19 && p85 < 22) target = 60
    const slipping = target === 60 ? median > 21 || p85 > 27 : median > 38 || p85 > 44
    const headroom = (median < 18 && p85 < 19.5) || (target === 30 && uniform30)
    slow = slipping ? slow + 1 : 0
    fast = headroom && now >= retryAt ? fast + 1 : 0
    if (periodic || slow >= 2) {
      recent.length = 0
      if (index === 0) {
        target = 30
        slow = 0
        return false
      }
      if (now - promotedAt < 18000) retryAt = now + 90000
      // Skip the intermediate resolution when even 20 fps is out of reach.
      index = levels[index] === 'balanced' && median > 50 ? 0 : index - 1
    } else if (
      fast >= (index === high ? 10 : 5) * (target === 30 ? 2 : 1) &&
      index < ceiling
    ) {
      index++
      promotedAt = now
    } else return false
    reset(now)
    skipUntil = now + 3500
    return true
  }
  return {
    get choice() {
      return choice
    },
    get level() {
      return levels[index]
    },
    get target() {
      return target
    },
    select,
    observe,
    reset,
  }
}
