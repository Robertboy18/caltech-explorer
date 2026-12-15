import { facade } from './campus'
const ink = '#333738',
  beam = '#817d72',
  cap = '#bbb8ab'
const { PI } = Math

// Three occupied levels. A deep brise-soleil floats over the plaza,
// with bronze fins hanging from the upper two levels.
export function chen(b, o, ground) {
  const y = o.base
  const box = (x, v, z, ...rest) => b.box(x, y + v, z, ...rest)
  function wing(x, z, w, d) {
    box(
      x,
      (4.95 - o.foundationDepth) / 2,
      z,
      w - 3.4,
      4.95 + o.foundationDepth,
      d - 3.3,
      '#3a3a33',
    )
    box(x, 10.13, z, w, 10.56, d, ink)
    box(x, 15.44, z, w - 0.13, 0.23, d - 0.12, '#c7c4b9')
    box(x, 15.83, z, w - 6, 0.64, d - 6, '#ded8cd')
  }
  wing(-176.58, -292.16, 79.15, 31.4)
  wing(-199.5, -326.45, 30.9, 37.48)
  wing(-135, -298.92, 4.28, 18)
  function elevation(x, z, a, len, overhang, entry = false) {
    const { box, pt } = facade(b, x, y, z, a)
    const n = Math.round(len / 1.54),
      w = len / n
    const panel = (u, v, W, H, r, c) =>
      b.quad(
        pt(u, v, r),
        pt(u + W, v, r),
        pt(u + W, v + H, r),
        pt(u, v + H, r),
        c,
        0.67,
      )
    box(0, 4.85, -0.91, len, 0.47, 2.7, ink)
    box(0, 4.52, -0.95, len, 0.15, 2.45, '#665341')
    for (let i = 0; i < n; i++) {
      const u = -len / 2 + i * w
      const tint = ['#276c71', '#466875', '#315565', '#4e7783', '#28424b'][
        i % 5
      ]
      for (let j = 0; j < 2; j++) {
        const h = 5.06 + j * 5.11
        panel(u, h, w - 0.043, 4.93, 0.06, tint)
        box(u, h + 2.44, 0.154, 0.044, 4.97, 0.15, ink)
        for (const v of [1.35, 3.96])
          box(u + w * 0.5, h + v, 0.123, w, 0.045, 0.092, ink)
        if ((i + j * 11) % 7 === 1)
          panel(u + 0.048, h + 3.99, w - 0.15, 0.94, 0.11, '#82928e')
      }
      panel(u, -0.33, w - 0.049, 4.9, -1.52, '#344454')
      box(u, 2, -1.46, 0.076, 4.96, 0.103, ink)
      box(u + w * 0.5, 3.29, -1.41, w, 0.068, 0.14, ink)
      if (i % 5 === 1) b.cyl(...pt(u, 2.05, -0.34), 0.191, 5.08, beam)
      // Leave the middle of the entry elevation largely clear.
      const bay = i / n
      if (
        entry
          ? bay < 0.055 ||
            bay > 0.934 ||
            (bay > 0.089 && bay < 0.14) ||
            (bay > 0.236 && bay < 0.277) ||
            (bay > 0.43 && bay < 0.454) ||
            (bay > 0.604 && bay < 0.67) ||
            (bay > 0.795 && bay < 0.842)
          : i % 11 < 4 || i > n - 3
      ) {
        for (let k = 0; k < 8; k++) {
          const v = u + ((k + 0.5) * w) / 8
          const copper = ['#a66a41', '#915435', '#bf8959', '#a9774d'][k % 4]
          b.box(...pt(v, 10.07, 0.45), 0.093, 10.35, 0.48, copper, a + 0.24)
        }
      }
    }
    for (const h of [5.1, 10.11, 15.29]) box(0, h, 0.22, len, 0.177, 0.35, ink)
    box(0, 15.96, overhang, len + 0.28, 0.22, 0.19, cap)
    for (let i = 0; i <= Math.ceil(len / 2.85); i++) {
      const u = len * (i / Math.ceil(len / 2.85) - 0.5)
      box(u, 15.94, overhang / 2, 0.101, 0.188, overhang, beam)
      box(u, 15.53, 0.12, 0.13, 0.81, 0.29, ink)
    }
    for (let i = 0; i < overhang; i += 0.246)
      box(0, 16.064, i, len, 0.057, 0.101, '#96958a')
  }
  elevation(-176.58, -276.46, 0, 79.15, 6.33, true)
  elevation(-216.16, -292.16, -PI / 2, 31.4, 3.65)
  elevation(-214.97, -326.45, -PI / 2, 37.48, 3.65)
  elevation(-199.5, -345.19, PI, 30.91, 3.86)
  elevation(-184.02, -326.46, PI / 2, 37.48, 4.02)
  elevation(-158.45, -307.87, PI, 51.19, 4.01)
  elevation(-132.85, -298.93, PI / 2, 18.01, 3.41)
  elevation(-136.99, -283.18, PI / 2, 13.44, 3.41)
  // Roof plant, metal screening, service runs and skylights.
  for (const [x, z, w, d] of [
    [-201, -317, 6, 43],
    [-170, -292, 24, 8],
    [-189, -295, 9, 11],
    [-147, -298, 8, 9],
  ]) {
    box(x, 16.75, z, w, 1.6, d, '#9e9d93')
    box(x, 17.59, z, w + 0.15, 0.14, d + 0.15, '#dad7cd')
    for (let j = -1; j <= 1; j++)
      b.cyl(x + w * j * 0.27, y + 17.71, z + j * d * 0.27, 0.94, 0.21, beam)
  }
  for (let k = 0; k < 3; k++)
    box(-177, 16.54, -282 - k * 0.88, 60, 0.32, 0.66, '#c0bcac')
  // The name walls separate two stair flights on the western Lura frontage.
  const center=-196, landing=y+.73
  b.tread(center,landing-.59,-275.94,34,1.18,4.13,'#c9c6b9')
  for(const side of [-1,1]){
    const x=center+side*14
    const foot=ground(x,-271), rise=landing-foot
    for(let i=0;i<5;i++)
      b.tread(x,foot+rise*(i+1)/5-.55,-271.3-i*.58,6,1.1,.59,'#c4baaa')
    for(const offset of [-2.85,0,2.85]){
      for(const t of [0,.5,1])
        b.cyl(x+offset,foot+.45+t*rise,-271-2.9*t,.032,.94,cap)
      box(x+offset,foot-y+.91+rise/2,-272.45,.065,.065,Math.hypot(2.9,rise),cap,0,0,Math.atan2(rise,2.9))
    }
    box(x,2.17,-277.8,2.68,2.88,.16,ink)
    for(const leaf of [-1,1]){
      box(x+leaf*.64,2.17,-277.69,1.21,2.74,.08,'#466875')
      box(x+leaf*.13,1.95,-277.6,.046,.54,.09,cap)
    }
  }
  box(center,.18,-272.6,22,1.1,2.62,'#c4baaa')
  box(-201.4,.82,-271.39,11.2,1.17,.71,'#452f26')
  box(-190.4,.46,-270.95,9.95,.68,.66,'#e5ddce')
}
