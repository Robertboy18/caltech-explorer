const rad = Math.PI / 180,
  lat = 34.1377 * rad,
  lon = -118.1253
const sin = (a) => Math.sin(a * rad),
  cos = (a) => Math.cos(a * rad)
export const days = (ms) => ms / 86400000 - 10957.5
export function horizontal(ha, dec) {
  const a = cos(dec) * cos(ha),
    b = sin(dec)
  return [
    -cos(dec) * sin(ha),
    Math.cos(lat) * a + Math.sin(lat) * b,
    Math.sin(lat) * a - Math.cos(lat) * b,
  ]
}
// NOAA solar calculator, geometric elevation and conventional apparent refraction
export function solar(ms) {
  const t = days(ms) / 36525,
    L = (280.46646 + t * (36000.76983 + 0.0003032 * t)) % 360
  const M = 357.52911 + t * (35999.05029 - 0.0001537 * t),
    e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t)
  const c =
    sin(M) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    sin(2 * M) * (0.019993 - 0.000101 * t) +
    0.000289 * sin(3 * M)
  const w = 125.04 - 1934.136 * t,
    lambda = L + c - 0.00569 - 0.00478 * sin(w)
  const ob =
    23 +
    (26 + (21.448 - t * (46.815 + t * (0.00059 - 0.001813 * t))) / 60) / 60 +
    0.00256 * cos(w)
  const dec = Math.asin(sin(ob) * sin(lambda)) / rad,
    y = Math.tan((ob * rad) / 2) ** 2
  const eq =
    (4 / rad) *
    (y * sin(2 * L) -
      2 * e * sin(M) +
      4 * e * y * sin(M) * cos(2 * L) -
      0.5 * y * y * sin(4 * L) -
      1.25 * e * e * sin(2 * M))
  const ha = ((ms % 86400000) / 60000 + eq) / 4 + lon - 180
  const dir = horizontal(ha, dec),
    elevation = Math.asin(dir[1]) / rad,
    azimuth = (360 + Math.atan2(dir[0], -dir[2]) / rad) % 360
  let a = elevation,
    u = Math.tan(a * rad)
  const corr =
    a > 85
      ? 0
      : a > 5
        ? 58.1 / u - 0.07 / u ** 3 + 0.000086 / u ** 5
        : a > -0.575
          ? 1735 + a * (-518.2 + a * (103.4 + a * (-12.79 + a * 0.711)))
          : -20.772 / u
  return { dir, elevation, apparent: a + corr / 3600, azimuth, eq, lambda }
}
export function sunrise(ms) {
  let noon = Math.floor((ms - 8 * 3600000) / 86400000) * 86400000 + 20 * 3600000
  let lo = noon - 43200000,
    hi = noon
  for (let i = 0; i < 24; i++) {
    let mid = (lo + hi) / 2
    if (solar(mid).elevation > -0.833) hi = mid
    else lo = mid
  }
  return hi
}
export const sidereal = (ms) => 280.46061837 + 360.98564736629 * days(ms) + lon
export function lunar(ms) {
  const d = days(ms),
    L = 218.316 + 13.176396 * d,
    M = 134.963 + 13.064993 * d,
    F = 93.272 + 13.22935 * d,
    D = 297.85 + 12.190749 * d
  const l =
    L +
    6.289 * sin(M) +
    1.274 * sin(2 * D - M) +
    0.658 * sin(2 * D) +
    0.214 * sin(2 * M) -
    0.186 * sin(357.529 + 0.9856 * d)
  const b = 5.128 * sin(F) + 0.28 * sin(M + F) + 0.277 * sin(M - F),
    e = 23.439
  const ra =
    Math.atan2(sin(l) * cos(e) - Math.tan(b * rad) * sin(e), cos(l)) / rad
  const dec = Math.asin(sin(b) * cos(e) + cos(b) * sin(e) * sin(l)) / rad
  return {
    dir: horizontal(sidereal(ms) - ra, dec),
    phase: (1 - cos(l - solar(ms).lambda) * cos(b)) / 2,
  }
}
const fmt = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  hour: 'numeric',
  minute: '2-digit',
})
export const clock = (ms) => fmt.format(ms)
export const afternoon = (ms) =>
  Math.floor((ms - 8 * 3600000) / 86400000) * 86400000 + 22.5 * 3600000
