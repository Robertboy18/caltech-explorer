// Match local footprint centers to the numbers printed on the 2026 directory.
// The long east wing of 120 consists of two mapped outlines.
export const catalina = [
  [100, -332, -153],
  [101, -354, -143],
  [102, -345, -119],
  [103, -353, -87],
  [104, -328, -78],
  [105, -321, -115],
  [106, -338, -98],
  [107, -330, -169],
  [108, -354, -180],
  [109, -319, -198],
  [110, -346, -203],
  [111, -337, -223],
  [112, -354, -234],
  [113, -329, -245],
  [114, -332, -263],
  [115, -357, -271],
  [116, -341, -283],
  [117, -349, -303],
  [118, -357, -327],
  [119, -331, -336],
  [120, -327, -314],
  [120, -324, -288],
]
export const rooms = [106, 111, 116]
export function catsNumber([l, t, r, d]) {
  if (l < -370 || l > -308 || d > -69 || t < -350) return
  const x = (l + r) / 2,
    z = (t + d) / 2
  return catalina.find(([, a, b]) => Math.hypot(x - a, z - b) < 1.7)?.[0]
}
export function cluster(n) {
  return n >= 114 ? 'North' : n >= 107 ? 'Central' : 'South'
}
export const houses = [11, 12, 13, 14, 15, 16, 17, 18]
export const homes = [...houses, 43, 44, 45, 46, 47, 48]

// The public courtyard faces have open galleries and continuous wood rails.
// Keep the stair flights in one bay along that gallery, clear of the walk.
export function catsFacade(b, o, len, plane, box, pos) {
  const h = o.h,
    mid = len / 2
  const timber = '#694934',
    edge = '#453632',
    slat = '#92775f',
    rail = '#543f32'
  const [l, t, r, d] = o.bounds
  const common = rooms.includes(o.cat)
  if (common) {
    const n = Math.round(len / 2.63),
      w = len / n
    plane(0, -1, len, h + 0.99, 0.023, timber)
    for (let i = 0; i < n; i++) {
      const u = i * w
      plane(u + 0.14, 0.45, w - 0.28, 2.68, 0.044, edge)
      plane(u + 0.24, 0.54, w - 0.48, 2.48, 0.061, '#364543')
      box(u + w / 2, 1.8, 0.08, 2.53, 0.08, 0.06, edge)
      box(u + 0.038, 1.8, 0.182, 4.56, 0.19, 0.4, '#915435')
      box(u + w / 2, 0.42, w - 0.25, 0.089, 0.165, 0.29, slat)
    }
    box(mid, h - 0.27, len + 0.5, 0.8, 0.18, 0.43, '#523828')
    // Low hipped shingle roof, with a deep soffit on every side.
    const peak = [(l + r) / 2, o.base + h + 1.84, (t + d) / 2]
    box(mid, h - 0.05, len + 1.36, 0.22, 0.33, 0.77, '#392f2c')
    const at = (u, k) => {
      const v = pos(u, h, 0.7)
      return v.map((q, j) => q + (peak[j] - q) * k)
    }
    for (let i = 0; i < 24; i++) {
      const p = i / 24,
        q = (i + 1) / 24
      b.quad(
        at(-0.7, p),
        at(len + 0.7, p),
        at(len + 0.7, q),
        at(-0.7, q),
        i % 2 ? '#936548' : '#865d47',
        0.62,
      )
    }
    return
  }
  box(mid, h + 0.08, len + 0.39, 0.35, 0.085, 0.42, edge)
  box(mid, h + 0.31, len + 0.34, 0.118, 0.07, 0.38, '#776254')
  box(mid, h - 0.3, len + 0.48, 0.45, 0.07, 0.5, timber)
  if (len < 14) {
    if (o.cat === 120 && Math.abs(pos(mid, 0, 0)[2] + 302) < 0.28) return
    if (len < 2.9) return
    plane(0.09, -0.46, len - 0.18, h + 0.18, 0.027, '#805038')
    for (let i = 0.32; i < len - 0.16; i += 0.253)
      plane(i, -0.39, 0.028, h - 0.07, 0.045, '#533523')
    for (const s of [-1, 1])
      box(mid + s * (mid - 0.157), h / 2, 0.245, h, 0.18, 0.38, timber)
    return
  }
  const [, cx, cz] = catalina.find(
    ([id]) => id === (o.cat >= 114 ? 116 : o.cat >= 107 ? 111 : 106),
  )
  const [x, , z] = pos(mid, 0, 0),
    [X, , Z] = pos(mid, 0, 1)
  const gallery =
    (X - x) * (cx - (l + r) / 2) + (Z - z) * (cz - (t + d) / 2) > 0
  const n = Math.round(len / 5.35),
    pitch = len / n,
    level = (h - 0.47) / 3
  const stair = gallery ? Math.floor(n / 2) : -1
  const reach = gallery ? 1.67 : 0.5
  box(mid, h - 0.52, len + 0.84, 0.2, reach / 2, reach + 0.37, '#a9774d')
  box(mid, h - 0.38, len + 0.83, 0.27, reach + 0.16, 0.21, edge)
  if (gallery) {
    for (let j = 0; j <= n; j++) {
      box(j * pitch, h / 2 - 0.27, 0.15, h - 0.4, 1.55, 0.16, rail)
      const [x,y,z]=pos(j*pitch,0,1.55)
      b.contacts?.circle(x,z,.105,y-.3,y+h-.4)
    }
  } else {
    // Each long roof carries its own row of ventilators.
    for (let i = 0; i < n; i++) {
      const u = (i + 0.53) * pitch
      box(u, h + 0.24, 1.95, 0.47, -5.35, 1.15, '#a2a6a1')
      box(u, h + 0.51, 1.37, 0.085, -5.35, 0.86, '#484d4a')
      for (let j = -3; j <= 3; j++)
        box(u + j * 0.18, h + 0.57, 0.06, 0.03, -5.35, 0.86, '#989894')
    }
  }
  function window(u, y, W, H) {
    plane(u - W / 2 - 0.094, y - 0.08, W + 0.188, H + 0.17, 0.045, '#40352d')
    plane(u - W / 2, y, W, H, 0.07, '#42525c')
    plane(u - 0.025, y, 0.05, H, 0.098, edge)
    box(u, y+H+.058, W+.21, .084, .11, .22, timber)
    box(u, y - 0.1, W + 0.25, 0.114, 0.108, 0.22, edge)
  }
  for (let j = 0; j < 3; j++) {
    const y = j * level + 0.15
    if (gallery && j > 0) {
      for (const side of [-1, 1]) {
        const a = side === -1 ? 0 : (stair + 1) * pitch,
          end = side === -1 ? stair * pitch : len
        box((a + end) / 2, y - 0.17, end - a, 0.29, 0.82, 1.69, timber)
        box((a + end) / 2, y + 1.07, end - a, 0.086, 1.66, 0.104, rail)
        box((a + end) / 2, y + 0.13, end - a, 0.065, 1.66, 0.086, rail)
        for (let u = a + 0.04; u < end; u += 0.143)
          plane(u, y - 0.09, 0.083, 1.18, 1.721, slat)
      }
    }
    for (let i = 0; i < n; i++) {
      const u = i * pitch
      if (i === stair) {
        if (j === 2) continue
        const N = 20
        // Two parallel flights with a half landing between floors.
        for (let k = 0; k < N; k++) {
          const back = k >= N / 2,
            f = back ? N - 1 - k : k
          const du = (pitch - 1.83) / 10
          const a = u + 0.88 + (f + 0.5) * du,
            v = y + (level * (k + 1)) / N
          box(
            a,
            v - 0.065,
            du + 0.015,
            0.13,
            back ? 1.38 : 0.49,
            0.89,
            '#52392b',
          )
          const [tx,ty,tz]=pos(a,v,back ? 1.38 : .49)
          b.contacts?.box(tx,tz,du,.89,Math.atan2(X-x,Z-z),ty-.13,ty)
          if (k % 2 === 0)
            box(a, v + 0.46, 0.046, 1, back ? 1.832 : 0.067, 0.048, rail)
        }
        for (let back of [false, true]) {
          const s = back ? 1.84 : 0.077
          const A = pos(u + 0.88, y + (back ? level : 0) + 1, s),
            B = pos(u + pitch - 0.95, y + level / 2 + 1, s)
          b.quad(
            A,
            B,
            [B[0], B[1] + 0.078, B[2]],
            [A[0], A[1] + 0.078, A[2]],
            rail,
          )
        }
        box(u + pitch - 0.49, y + level / 2 - 0.09, 1, 0.18, 0.94, 1.88, timber)
        box(u + 0.45, y + level - 0.11, 0.93, 0.22, 0.94, 1.88, timber)
        box(u + pitch - 0.48, y + level / 2 + 1, 1, 0.081, 1.86, 0.089, rail)
        for (let m = 0; m < 7; m++)
          plane(
            u + pitch - 0.98 + m * 0.14,
            y + level / 2,
            0.082,
            1,
            1.87,
            slat,
          )
        continue
      }
      if (gallery) {
        const a = u + pitch * 0.25
        plane(a - 0.594, y - 0.11, 1.19, 2.3, 0.04, edge)
        plane(a - 0.511, y - 0.08, 1.02, 2.19, 0.07, '#e5dcca')
        box(a,y-.082,1.08,.06,.128,.23,'#8e877e')
        box(a + 0.39, y + 1.02, 0.075, 0.1, 0.12, 0.099, ironDoor)
        box(a + 0.87, y + 1.98, 0.32, 0.29, 0.123, 0.21, '#ecdec2')
        window(u + pitch * 0.701, y + 0.71, pitch * 0.326, 1.55)
        if (i === 1)
          box(u + 0.067, y + 1.43, 0.23, 0.49, 0.096, 0.17, '#a12b21')
      } else {
        window(u + pitch * 0.32, y + 0.83, pitch * 0.39, 1.44)
        window(u + pitch * 0.763, y + 0.83, pitch * 0.177, 1.44)
        if (j === 1) box(u, h / 2, 0.082, h - 0.56, 0.076, 0.09, '#735945')
      }
    }
  }
}
const ironDoor = '#413732'
