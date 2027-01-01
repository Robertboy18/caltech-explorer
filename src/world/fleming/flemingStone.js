// North entrance, looking up from Olive Walk. The 2019 house tour at
// 1:51 and July 2020 walk at 19:11 agree on a stepped arch, scrolls
// against a solid field and a swag below. Profiles and depths estimated.
const stone = '#deceb3'
const pale = '#f2e8d6'
const under = '#c7b69c'

export function flemingStone(b, x, y, z) {
  const p = (u, h, v) => [x + u, y + h, z - v]
  const box = (u, h, w, height, front, back, color) =>
    b.box(...p(u, h, (front + back) / 2), w, height, front - back, color)
  const close = draw => b.fine ? b.fine(draw) : draw()
  // Stone backing comes right out of the wall, including the part behind
  // the curls. Keep the main blocks when the small relief is out of range.
  const block = (u, h, w, height, front, color) => {
    const draw = b.beam ?? b.box
    draw.call(b, ...p(u, h, front / 2 - .004), w, height, front + .008, color)
  }
  block(0, 4.269, 2.053, .424, .253, stone)
  block(0, 4.622, 2.25, .383, .192, under)
  block(0, 4.892, 1.72, .203, .198, under)
  block(0, 4.943, .827, 1.012, .374, stone)
  box(0, 4.931, .721, .91, .403, .362, pale)
  b.contacts?.box?.(x, z - .126, 2.058, .252, 0, y + 4.052, y + 4.49)
  b.contacts?.box?.(x, z - .202, .828, .404, 0, y + 4.429, y + 5.45)

  for (const side of [-1, 1]) {
    block(side * 1.186, 4.51, .674, .164, .36, stone)
    box(side * 1.186, 4.62, .753, .058, .406, -.012, pale)
    b.contacts?.box?.(x + side * 1.194, z - .201, .768, .403, 0, y + 4.427, y + 4.651)

    // A recessed crown in the middle, then projecting outer wings. Share
    // section endpoints so that no wedges of sky show through the curve.
    const arch = (a, r, v) => p(side * r * Math.sin(a), 2.85 + r * Math.cos(a), v)
    const point = (a, i, extra = 0) => {
      const [radius, depth] = i
      return arch(a, radius, depth + extra)
    }
    const profile = [[2.189, -.013], [2.189, .279], [2.225, .322], [2.257, .322],
      [2.266, .289], [2.39, .338], [2.405, .37], [2.472, .37], [2.472, -.012]]
    function sweep(start, end, n, offset) {
      for (let i = 0; i < n; i++) {
        const a = start + (end - start) * i / n, t = start + (end - start) * (i + 1) / n
        for (let j = 1; j < profile.length; j++) {
          const v = profile[j - 1], w = profile[j]
          const lift = v[1] < 0 ? 0 : offset, rise = w[1] < 0 ? 0 : offset
          b.quad(point(a,v,lift), point(t,v,lift), point(t,w,rise), point(a,w,rise),
            j === 1 || j === 4 ? under : j === 5 ? stone : pale)
        }
        const m = (a + t) / 2
        b.contacts?.box?.(x + side * 2.33 * Math.sin(m), z - (.37 + offset) / 2,
          .13, .37 + offset, 0, y + 2.85 + 2.189 * Math.cos(t), y + 2.85 + 2.472 * Math.cos(a))
      }
    }
    sweep(.148, .373, 5, -.096)
    sweep(.373, .691, 8, .112)
    const join = (a, back) => {
      for (let j = 1; j < profile.length - 2; j++) {
        const v = profile[j], w = profile[j + 1]
        b.quad(point(a,v,.112), point(a,w,.112), arch(a,w[0],back), arch(a,v[0],back), stone)
      }
    }
    join(.373, .15)
    join(.691, -.009)
    close(() => {
      // Two flanking carved volutes and their returning stems.
      const trace = []
      for (let i = 0; i <= 16; i++) {
        const a = Math.PI * (i / 8 - 1.5), r = .023 + .0075 * i
        trace.push([.566 + r * Math.cos(a), 4.63 + r * Math.sin(a)])
      }
      trace.push([.566,4.834],[.509,4.855],[.463,4.921],[.45,5.025],[.477,5.038])
      for (let i = 1; i < trace.length; i++) {
        const [u, h] = trace[i - 1], [U, H] = trace[i]
        const d = Math.hypot(U - u, H - h)
        b.box(...p(side * (U + u) / 2, (H + h) / 2, .24), d + .012, .046, .13, stone,
          0, Math.atan2(H - h, side * (U - u)))
      }
      box(side * .421, 5.166, .072, .308, .354, .078, pale)
      // Small overlapping leaves follow a shallow hanging garland.
      for (let j = 0; j < 12; j++) {
        const u = .043 + j * .078, h = 4.148 + .264 * u * u
        b.box(...p(side * u, h, j % 2 ? .273 : .269), .115, .049, .047, j % 2 ? pale : stone,
          0, side * (Math.atan(.528 * u) + (j % 2 ? .155 : -.155)))
      }
      box(side * .935, 4.288, .054, .167, .289, .242, under)
    })
  }
  box(0, 4.461, 1.821, .038, .326, .209, pale)
}
