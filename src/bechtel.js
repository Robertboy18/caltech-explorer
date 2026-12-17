import { facade } from './campus'
import { pane, grasses, solar, graphite, oak } from './commons'
const { PI } = Math
const concrete = '#b8b1a5',
  wood = '#ab683c',
  cap = '#dedbd0',
  steel = '#343537'

// The angled southern footprint is a single dining pavilion. Keep the Moore Walk
// doors closed. The terrace has its own tour view.
export function bechtel(b, glass, o, ground) {
  const y = o.base
  function wing(x, z, w, d, levels, faces) {
    const h = levels * 3.67
    b.box(x, y + h / 2 - 1.02, z, w, h + 2.04, d, concrete)
    b.box(x, y + h + 0.06, z, w - 0.21, 0.14, d - 0.21, cap)
    solar(b, facade(b, x, y, z, 0), w - 4, d - 5, h + 0.16)
    for (const i of faces) {
      const len = i % 2 ? d : w,
        a = (i * PI) / 2
      const f = facade(
          b,
          x + (Math.sin(a) * w) / 2,
          y,
          z + (Math.cos(a) * d) / 2,
          a,
        ),
        box = f.box
      // Centres follow the three breaks in the mapped planting strips.
      const entries = i===3 && x===27.03 ? [-316.2-z,-287.48-z]
        : i===2 && x===44.78 ? [x-23.2] : []
      for(const u of entries){
        const [X,,Z]=f.pt(u,0,.22)
        const foot=ground(X,Z)-y
        box(u,(foot+3.21)/2,.07,2.19,3.21-foot,.18,graphite)
        box(u,2.88,.18,2.03,.48,.06,'#415c6b')
        for(const s of [-1,1]){
          box(u+s*.51,(foot+2.53)/2,.18,.95,2.53-foot,.08,'#315565')
          box(u+s*.51,foot+.14,.24,.97,.22,.06,steel)
          box(u+s*.115,foot+1.12,.285,.044,.63,.09,'#d0c5ae')
        }
        box(u,3.26,.25,2.48,.12,.67,concrete)
      }
      const bays = Math.round(len / 3.69)
      box(0, h, 0, len, 0.16, 0.26, '#66625b')
      for (let j = 0; j < levels; j++) {
        const v = j * 3.67
        box(0, v + 0.1, 0.012, len, 0.026, 0.045, '#736d5e')
        for (let k = 0; k < bays; k++) {
          const u = ((k + 0.5 - bays * 0.5) * len) / bays
          // Omit the entire bay, including fins and projecting sill, at joins.
          if (x===107.89 && i===2 && x-u+1.08>104.735) continue
          if (x===95.15 && i===0 && x+u+1.08>104.735) continue
          if (x===44.78 && i===0 && j<2 && x+u-1.08<35.6) continue
          if (x===27.03 && i===1 && (z-u> -288.62 ||
              (z-u> -305.19 && z-u< -296.81))) continue
          if((x===44.78 && i===1 && z-u< -324) || (x===95.15 && i===3)) continue
          if(!j && entries.some(v=>Math.abs(u-v)<2.1)) continue
          const study =
            k === Math.floor(bays / 2) && len > 20 && (i === 0 || i === 2)
          if (!study && bays > 7 && k % 7 === 0) continue
          const W = study ? len / bays : 1.78,
            H = study ? 3.52 : 2.36,
            base = v + (study ? 0.11 : 0.81)
          box(u, base + H / 2, 0.048, W, H, 0.13, graphite)
          box(
            u,
            base + H / 2,
            0.131,
            W - 0.16,
            H - 0.15,
            0.041,
            ['#517383', '#315565', '#415c6b', '#374449'][(k + j) % 4],
          )
          box(u, base + H / 2, 0.175, 0.056, H, 0.085, steel)
          box(u, base + H * 0.75, 0.166, W, 0.055, 0.11, steel)
          box(u, base, 0.201, W + 0.09, 0.077, 0.46, steel)
          for (let s of [-1, 1])
            box(
              u + s * (W / 2 + 0.07),
              base + H / 2,
              0.136,
              0.11,
              H + 0.04,
              0.32,
              concrete,
            )
          for (let l = 0; l < (study ? 10 : 3); l++)
            box(
              u,
              base + H - 0.09 - l * 0.146,
              0.25,
              W,
              0.039,
              0.29,
              study ? wood : graphite,
            )
        }
      }
    }
  }
  wing(44.78, -327.02, 54.1, 16.52, 3, [0, 1, 2, 3])
  wing(95.15, -332.86, 41.42, 16.47, 3, [0, 1, 2, 3])
  wing(27.03, -298.52, 17.14, 40.81, 2, [0, 1, 3])
  wing(44.27, -282.83, 17.3, 9.41, 2, [0, 1, 2])
  wing(107.89, -293.99, 14.86, 34.51, 3, [0, 1, 2, 3])
  wing(110.15, -319.9425, 10.83, 9.365, 3, [1, 3])
  // Join the wings at their actual corners, including the staggered north faces.
  function screen(x,z,X,Z,levels){
    const h=levels*3.67
    const w=Math.hypot(X-x,Z-z)
    const {box}=facade(b,(x+X)/2,y,(z+Z)/2,Math.atan2(z-Z,X-x))
    box(0,h/2,-.09,w+.06,h,.22,graphite)
    for(let j=0;j<levels;j++){
      box(0,1.9+j*3.67,.06,w-.08,3.48,.11,'#517383')
      box(0,3.6+j*3.67,.14,w,.14,.24,steel)
    }
    const n=Math.ceil(w/.39)
    for(let i=0;i<n;i++) box(w*((i+.5)/n-.5),h/2,.26,.096,h,.31,wood)
  }
  function link(x,z,X,Z,A,B,C,D,levels){
    const h=levels*3.67
    screen(x,z,X,Z,levels)
    screen(C,D,A,B,levels)
    const lid=v=>[[x,y+v,z],[X,y+v,Z],[C,y+v,D],[A,y+v,B]]
    const top=lid(h+.12),base=lid(h-.05)
    b.quad(...top,cap)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      b.quad(base[i],base[j],top[j],top[i],steel)
    }
  }
  link(71.83,-325.1,74.44,-325.1,71.83,-335.28,74.44,-341.095,3)
  link(115.32,-311.245,115.565,-315.26,104.735,-311.245,104.735,-315.26,3)
  screen(35.65,-297.89,35.65,-304.11,2)
  // West exterior stairs, upper landing and mesh rails.
  for (let i = 0; i < 22; i++) {
    b.box(
      45.6 - i * 0.285,
      y + 0.09 + i * 0.166,
      -288.52,
      0.32,
      0.13,
      1.58,
      steel,
    )
    if (i % 3 === 0)
      b.box(
        45.6 - i * 0.285,
        y + 0.61 + i * 0.166,
        -289.27,
        0.044,
        1.08,
        0.048,
        steel,
      )
  }
  b.box(42.6, y + 2.97, -289.27, 7.12, 0.067, 0.073, graphite, 0, -0.527)
  b.box(38.13, y + 3.65, -288.52, 2.75, 0.18, 1.61, graphite)
  mooreEntrance(b, y, ground)
  // Glazed dining hall, deep black standing-seam fascia and timber soffit.
  const turn = -0.138,
    f = facade(b, 76.74, y, -288.66, turn),
    { box, pt } = f
  box(0, -0.29, 0, 36.75, 0.68, 18.27, '#c5bcb0')
  box(0, 4.68, 0, 37, 1.48, 18.22, steel)
  box(0, 3.925, 0, 36.85, 0.115, 18.22, wood)
  box(0, 5.44, 0, 36.64, 0.16, 17.97, cap)
  solar(b, f, 29, 14, 5.55)
  for (let s of [-1, 1]) {
    for (let j = -18; j <= 18; j++)
      box(j, 4.72, s * 9.14, 0.055, 1.44, 0.092, '#20242a')
    const z = s * 7.16
    pane(glass, f, -16.2, z, 32.4, 3.9)
    for (let k = -9; k <= 9; k++) {
      box(k * 1.8, 1.99, z, 0.064, 3.94, 0.13, graphite)
      if (k % 3 === 0) box(k * 1.8, 2, z - s * 0.23, 0.29, 4, 0.32, oak)
    }
    box(0, 3.04, z, 32.5, 0.071, 0.141, graphite)
    box(0, 3.75, s * 7.6, 32.46, 0.37, 0.46, oak)
    box(0, 3.84, s * 8.39, 28, 0.067, 0.093, '#ffe8ac')
    for (let u of [-17, 17]) {
      box(u, 1.94, s * 8.12, 2.94, 4, 1.95, wood)
      box(u, 1.94, s * 9.11, 2.94, 4, 0.095, steel)
    }
    // The west end faces the outdoor study terrace.
    let [X, , Z] = pt(s * 16.15, 0, 0)
    const side = facade(b, X, y, Z, turn + (s * PI) / 2)
    pane(glass, side, -7.1, 0, 14.2, 3.9)
    for (let i = -4; i <= 4; i++)
      side.box(i * 1.775, 1.96, 0, 0.067, 3.9, 0.15, graphite)
    side.box(0, 3, 0, 14.2, 0.085, 0.15, graphite)
    side.box(0, 4.63, 2.32, 18.2, 1.52, 0.2, steel)
    for (let i = -9; i <= 9; i++)
      side.box(i, 4.63, 2.44, 0.049, 1.52, 0.081, graphite)
  }
  // Continue the pavilion to the east wing on Moore Walk. The last bay
  // overlaps the residence to close the angled joint.
  box(22,4.68,0,7.1,1.48,17.8,steel)
  box(22,5.44,0,7.1,.16,17.72,cap)
  box(22,3.89,0,7.1,.15,17.8,wood)
  box(22,-.36,0,7.1,.8,17.8,concrete)
  for(const side of [-1,1]){
    box(22,1.93,side*8.16,7.1,3.86,.14,'#456473')
    box(22,3,side*8.26,7.1,.085,.12,graphite)
    for(let i=0;i<=7;i++){
      box(18.5+i,4.7,side*8.93,.055,1.45,.09,graphite)
      box(18.5+i,1.94,side*8.26,.075,3.88,.13,graphite)
    }
    for(const u of [18.62,24.73]) box(u,1.94,side*8.38,.34,3.88,.51,wood)
  }
  for (const u of [-13.5, -8.1, -2.7, 2.7, 8.1, 13.5]) {
    box(u, 3.65, 0, 0.31, 0.52, 14.8, oak)
    box(u + 0.19, 3.48, 0, 0.041, 0.065, 13.95, '#fff4cc')
  }
  for (let u = -4; u <= 4; u += 2)
    box(u, 1.41, 7.23, 0.058, 2.8, 0.14, graphite)
  for (let u of [-0.14, 0.14]) box(u, 1.21, 7.39, 0.044, 0.63, 0.066, '#c8b399')
  // Court paving and plantings under trees beside the glass wall.
  b.box(55, y - 0.073, -298, 8.1, 0.192, 17.5, '#c4bdb0')
  for (let z = -306; z < -289; z += 2.84)
    b.box(55, y + 0.026, z, 8.11, 0.007, 0.021, '#756e64')
  for (const [x, z] of [
    [46, -306],
    [47, -301],
    [47, -296],
    [46, -291],
  ]) {
    b.box(x, y + 0.235, z, 2.3, 0.48, 1.67, '#a99e89')
    b.box(x, y + 0.484, z, 2.17, 0.04, 1.5, '#766146')
    grasses(b, () => y + 0.49, x, z, 2, 1.28, 42)
  }
  for (let i = 0; i < 10; i++) {
    let x = 40.85 + i * 0.92
    for (let s of [-1, 1])
      b.box(x, y + 0.344, -289.18 + s * 0.39, 0.045, 0.68, 0.045, steel)
    b.box(x, y + 0.7, -289.18, 0.047, 0.049, 0.83, steel)
  }
  for (const z of [-308, -300, -292]) {
    b.cyl(51.23, y + 0.36, z, 0.09, 0.72, graphite)
    b.cyl(51.23, y + 0.716, z, 0.091, 0.138, '#ffe0a4')
  }
}

// Estimated from the Moore Walk view. The recessed doors stay on the
// former gate line, with the roof overlapping the angled dining fascia.
function mooreEntrance(b, y, ground) {
  const dark = '#24292f', timber = '#995735', white = '#e1dfd4'
  const { box } = facade(b, 55.2, y, -282.2, 0)
  box(.32, 4.67, 1.8, 5.32, 1.5, 3.8, steel)
  box(.32, 5.44, 1.8, 5.37, .12, 3.84, dark)
  box(2.61, 1.89, 1.8, .49, 4.1, 3.8, steel)
  box(0, 3.89, 1.82, 3.94, .12, 3.73, timber)
  for (let i = 0; i <= 20; i++)
    box(-2.31 + i * .26, 4.67, 3.72, .028, 1.48, .056, dark)
  for (let i = 0; i < 14; i++)
    box(0, 3.82, .15 + i * .26, 3.94, .022, .018, '#6c432c')
  for (const side of [-1, 1]) {
    box(side * 2.13, 1.89, 1.8, .48, 4.1, 3.8, steel)
    box(side * 1.89, 1.89, 1.84, .1, 3.92, 3.73, timber)
    box(side * 1.68, 1.9, 0, .39, 3.86, .21, timber)
  }
  box(0, 3.25, 0, 3.14, 1.19, .2, timber)
  box(0, 1.3, -.07, 3.1, 2.7, .15, graphite)
  for (let i = -1.5; i <= 1.5; i++)
    box(i * .75, 1.32, .035, .696, 2.51, .06, '#31454e')
  for (const side of [-1, 1]) {
    box(side * .38, .88, .08, .71, .26, .05, dark)
    box(side * .102, 1.11, .14, .036, .55, .06, '#bbc2c0')
  }
  // Low concrete planter returns step back near the doors.
  for (const [x,z,w,d] of [[57.68,-269.52,.28,5.94],[60.68,-272.55,8.5,.28],[57.06,-275.02,.26,4.78]]) {
    const top = ground(x,z) + .46
    b.box(x,top-.52,z,w,1.04,d,white)
  }
  for (const z of [-268.8,-273.6,-277.1]) {
    const h = ground(52.32,z)
    b.cyl(52.32,h+.36,z,.094,.74,graphite)
    b.cyl(52.32,h+.72,z,.096,.08,'#ffedc3')
  }
  grasses(b,ground,50.1,-274.7,3.7,4.3,70)
}
