// Columns are east, north, up in metres followed by the same axes in m/s².
export function motion(rows, seconds, rate = 50) {
  let k = seconds * rate,
    i = Math.floor(k)
  if (i < 0 || i >= rows.length) return [0, 0, 0, 0, 0, 0]
  let a = rows[i],
    b = rows[i + 1] || a
  return a.map((v, j) => v + (b[j] - v) * (k - i))
}
