// Avoid formatting local time and touching the DOM on unchanged frames.
export function frameHud(time, compass, clock, icon) {
  let lastMinute, lastHeading
  return (ms, minute, elevation, heading) => {
    if (minute !== lastMinute) {
      lastMinute = minute
      const label = clock(ms)
      time.innerHTML = icon(elevation > 0 ? 'sun' : 'moon') + label + icon('down')
      time.setAttribute('aria-label', 'Sky and time, ' + label)
    }
    if (heading !== lastHeading) {
      lastHeading = heading
      const shift = -((((((heading * 4) / Math.PI) % 8) + 12) % 8) - 4) * 57
      compass.style.transform = 'translateX(' + shift + 'px)'
    }
  }
}
