import { gardenSeats, walkX, rail, west, east, turnZ, frontZ } from './chenPlan'
import { ConeGeometry } from 'three'
import { lamp } from '../grounds/walkDetails'
import { grasses, table, teakFrame, umbrellaOrange } from '../grounds/commons'
import { facade } from '../kit/campus'
import { chenSeating } from './chenSeating'
import { northFace, stakes, westFace } from './chenCladding'
const ink = '#333738',
  beam = '#817d72',
  cap = '#bbb8ab'
const { PI } = Math

// Three occupied levels. A deep brise-soleil floats over the plaza,
// with bronze fins hanging from the upper two levels.
export function chen(b, o, ground, glass) {
  const y = o.base
  const box = (x, v, z, ...rest) => b.box(x, y + v, z, ...rest)
  function wing(x, z, w, d, inset = 0) {
    const l = x - w / 2 + 1.7 + inset,
      r = x + w / 2 - 1.7
    const setback = inset ? z + d / 2 - 1.65 - frontZ + 0.16 : 0
    for (const [start, stop] of inset
      ? [
          [l, west],
          [east, r],
        ]
      : [[l, r]])
      box(
        (start + stop) / 2,
        (4.95 - o.foundationDepth) / 2,
        z - setback / 2,
        stop - start,
        4.95 + o.foundationDepth,
        d - 3.3 - setback,
        '#3a3a33',
      )
    box(x, 10.13, z, w, 10.56, d, ink)
    box(x, 15.44, z, w - 0.13, 0.23, d - 0.12, '#c7c4b9')
    box(x, 15.83, z, w - 6, 0.64, d - 6, '#ded8cd')
  }
  wing(-176.58, -292.16, 79.15, 31.4, 2.66)
  wing(-199.5, -326.45, 30.9, 37.48)
  wing(-135, -298.92, 4.28, 18)
  function elevation(x, z, a, len, overhang, entry = false, skin) {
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
    box(
      0,
      4.52,
      entry ? -1.55 : -0.95,
      len,
      0.15,
      entry ? 3.65 : 2.45,
      '#665341',
    )
    // A face with its own cladding replaces the usual glass bays.
    if (skin) skin({ box, pt }, len, a)
    else for (let i = 0; i < n; i++) {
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
      if (!(entry && i < 3) && x !== -216.16) {
        const low = x === -136.99 ? -3.7 : -0.33
        const r = entry ? frontZ - z : -1.52
        // Local u runs north on the east face. Stop at the recessed corner.
        const start = x === -136.99 ? Math.max(u, z - frontZ)
          : entry && x + u >= west ? Math.max(u, east - x) : u
        const stop =
          entry && x + u < west
            ? Math.min(u + w, west - x)
            : entry
                ? Math.min(u + w, -138.51 - x)
                : u + w
        if (stop - start > 0.05) {
          panel(start, low, stop - start - 0.049, 4.57 - low, r, '#344454')
          box(start, (4.57 + low) / 2, r + 0.06, 0.076, 4.57 - low, 0.103, ink)
          box(
            (start + stop) / 2,
            3.29,
            r + 0.11,
            stop - start,
            0.068,
            0.14,
            ink,
          )
        }
        if (i % 5 === 1)
          b.cyl(
            ...pt(
              entry && x + u > west && x + u < east ? west - x - 0.42 : u,
              2.05,
              -0.34,
            ),
            0.191,
            5.08,
            beam,
          )
      }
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
          : x === -216.16
            ? [0, 1, 3, 4, 6, 8, 9, 11, 13, 15, 20].includes(i)
            : i % 11 < 4 || i > n - 3
      ) {
        for (let k = 0; k < 8; k++) {
          const v = u + ((k + 0.5) * w) / 8
          const copper = ['#874e3e', '#744638', '#9e6050', '#855142'][k % 4]
          b.box(...pt(v, 10.07, 0.45), 0.093, 10.35, 0.48, copper, a + 0.24)
        }
      }
    }
    for (const h of skin ? [5.1, 15.29] : [5.1, 10.11, 15.29])
      box(0, h, 0.22, len, 0.177, 0.35, ink)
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
  westEntrance(b, ground, y)
  elevation(-214.97, -326.45, -PI / 2, 37.48, 3.65, false, westFace)
  elevation(-199.5, -345.19, PI, 30.91, 3.86, false, (f, len, a) =>
    northFace(b, f, len, a),
  )
  stakes(b, ground)
  // Distances run from the east corner towards the court, then north
  // along the return. Copper bay widths are estimates from the three views.
  function court(x, z, a, len, bands, end = false) {
    const { pt, box } = facade(b, x, y, z, a)
    const n = Math.round(len / 1.4),
      w = len / n
    box(0, 4.84, -0.57, len, 0.36, 2.1, ink)
    // Split the rear spandrel above the basement at both jambs.
    function band(h, r, height, d, color) {
      if (a !== PI) return box(0, h, r, len, height, d, color)
      for (const [l, t] of [
        [x - len / 2, west],
        [east, x + len / 2],
      ])
        box(x - (l + t) / 2, h, r, t - l, height, d, color)
    }
    box(0, -3.31, -1.55, len, 6.42, 0.33, '#c4ad91')
    band(0.57, -1.55, 1.34, 0.33, '#c4ad91')
    if (!end) {
      // Deep light-well glazing recessed behind the colonnade.
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) * w - len / 2
        box(u, -2.9, -1.29, w, 5.08, 0.09, '#315565')
        box(u - w / 2, -2.9, -1.22, 0.075, 5.16, 0.13, ink)
      }
      for (const h of [-5.44, -1.37, -0.36])
        box(0, h, -1.22, len, 0.1, 0.14, ink)
    }
    if (!end) band(1.22, -1.32, 0.12, 0.24, cap)
    for (let h = -6; h < 1.3; h += 0.6) band(h, -1.37, 0.026, 0.05, '#a18f7c')
    for (let i = 0; i < n; i++) {
      const u = i * w - len / 2
      const start = a === PI && x - u <= east ? Math.max(u, x - west) : u
      const stop = a === PI && x - u > east ? Math.min(u + w, x - east) : u + w
      if (stop - start > 0.04) {
        box(
          (start + stop) / 2,
          end ? 0.47 : 2.96,
          -1.34,
          stop - start - 0.04,
          end ? 8.34 : 3.48,
          0.09,
          '#315565',
        )
        box(
          start,
          end ? 0.47 : 2.96,
          -1.26,
          0.064,
          end ? 8.34 : 3.48,
          0.13,
          ink,
        )
      }
      if (i % 5 === 1) {
        const column =
          a === PI && x - u > west - 0.25 && x - u < east + 0.25
            ? x - (x - u < (west + east) / 2 ? west - 0.45 : east + 0.45)
            : u
        b.cyl(...pt(column, -0.91, -0.43), 0.175, 11.28, beam)
      }
      for (const v of [5, 10.18]) {
        b.quad(
          pt(u, v, 0.075),
          pt(u + w, v, 0.075),
          pt(u + w, v + 5.18, 0.075),
          pt(u, v + 5.18, 0.075),
          ['#276c71', '#4e7783', '#466875', '#276c71'][i % 4],
          0.82,
        )
        box(u, v + 2.59, 0.14, 0.055, 5.18, 0.14, ink)
      }
    }
    for (const h of [
      5, 5.55, 6.42, 9.2, 10.18, 10.74, 11.54, 14.03, 14.76, 15.36,
    ])
      box(0, h, 0.15, len, 0.064, 0.12, ink)
    const copper = ['#915848', '#804437', '#a56550', '#935443', '#9f6251']
    for (const [start, stop] of bands) {
      const cols = Math.ceil((stop - start) / 0.31),
        pitch = (stop - start) / cols
      for (let i = 0; i < cols; i++) {
        const u = start + (i + 0.5) * pitch - len / 2
        if (a === PI / 2 && start === 0) {
          for (const h of [7.76, 12.93])
            box(u, h + 1.2, 0.31, pitch, 2.4, 0.17, copper[i % 5])
          continue
        }
        box(u, 10.16, 0.31, pitch, 10.38, 0.17, copper[(i + cols) % 5])
        box(u, 10.16, 0.42, 0.045, 10.38, 0.09, '#945737')
      }
      if (a === PI / 2 && start === 0) continue
      for (let j = 1; j < 5; j++)
        box(
          (start + stop - len) / 2,
          4.97 + j * 2.08,
          0.45,
          stop - start,
          0.029,
          0.05,
          '#69422e',
        )
    }
    if (end) {
      for (let i = 0; i < 23; i++)
        for (let j = 0; j < 5; j++) {
          if (i >= 7 && i < 16 && j > 0 && j < 4) continue
          const u = len * ((i + 0.5) / 23 - 0.5),
            h = 6 + j * 2.08
          box(u, h, 0.28, len / 23, 2.071, 0.16, '#cfbb99')
          for (let k = 0; k < 2; k++)
            b.box(
              ...pt(
                u - 0.24 + k * 0.19 + 0.16 * Math.sin(i * 3 + j * 7),
                h,
                0.58,
              ),
              0.145,
              2.04,
              0.4,
              copper[(i + j + k) % 5],
              a + 0.22,
            )
        }
    }
    // Continue the slats across the outside corner.
    const depth = end ? 3.41 : 4.02
    const extra = end ? 4.02 : a === PI ? -3.41 : 0
    box(extra / 2, 15.99, depth, len + Math.abs(extra), 0.24, 0.19, cap)
    for (let i = 0; i < depth; i += 0.23)
      box(
        Math.min(extra, 0) / 2,
        16.01,
        i,
        len + Math.max(-extra, 0),
        0.104,
        0.145,
        '#aaa99f',
      )
    for (let i = 0; i <= n; i += 2) {
      box(i * w - len / 2, 15.86, depth / 2, 0.11, 0.17, depth, beam)
      box(i * w - len / 2, 15.58, 0.08, 0.12, 0.55, 0.21, ink)
    }
  }
  court(-184.02, -326.46, PI / 2, 37.48, [
    [0, 2],
    [4, 4.52],
    [7, 7.8],
    [10, 10.5],
    [14, 15],
    [19, 19.56],
    [23, 24.7],
    [26, 29.7],
    [31, 32.2],
    [33.7, 36.1],
    [37, 37.48],
  ])
  court(-158.45, -307.87, PI, 51.19, [
    [0, 6],
    [7.2, 10.8],
    [12.4, 13.16],
    [14.4, 17.8],
    [24, 24.52],
    [31, 31.6],
    [36, 36.4],
    [41, 41.58],
    [45, 45.53],
  ])
  court(-132.85, -298.93, PI / 2, 18.01, [], true)
  // Align the two recessed ground-floor faces at the inside corner.
  box(-184.7, -0.89, -306.53, 1.48, 11.2, 0.12, '#315565')
  box(-185.36, -0.89, -307.24, 0.12, 11.2, 1.55, '#315565')
  box(-185.28, -0.89, -306.61, 0.12, 11.2, 0.12, ink)
  // Glazed south return at the step in the east elevation.
  for (const [left, right, lo, hi, rails] of [
    [-138.54, -134.15, -3.72, 4.69, [3.29, 4.65]],
    [
      -137.08,
      -132.83,
      4.96,
      15.36,
      [5, 6.41, 9.02, 10.17, 11.52, 14.13, 15.32],
    ],
  ]) {
    const w = right - left
    box((left + right) / 2, (lo + hi) / 2, -289.84, w, hi - lo, 0.1, '#466875')
    for (let i = 0; i <= 3; i++)
      box(left + (i * w) / 3, (lo + hi) / 2, -289.76, 0.068, hi - lo, 0.12, ink)
    for (const v of rails)
      box((left + right) / 2, v, -289.76, w, 0.069, 0.12, ink)
  }
  function door(x, h, z) {
    box(x, h + 1.23, z, 1.21, 2.46, 0.12, ink)
    box(x, h + 1.24, z - 0.07, 1.07, 2.28, 0.06, '#276c71')
    box(x + 0.41, h + 1.1, z - 0.15, 0.04, 0.59, 0.07, cap)
  }
  for (const h of [5.08, 10.25]) {
    door(-182.54, h + 0.17, -308.18)
    for (let i = 0; i < 5; i++)
      box(
        -183.2 + i * 0.27,
        h + 3.87,
        -308.2,
        0.245,
        2.47,
        0.16,
        i % 2 ? '#915848' : '#804437',
      )
    box(-181.36, h, -309.24, 5.92, 0.34, 3.29, '#bfb7a7')
    box(-181.36, h + 1.18, -310.77, 5.92, 0.05, 0.06, cap)
    for (let i = 0; i <= 6; i++)
      box(-184.26 + i * 0.98, h + 0.68, -310.77, 0.038, 1.04, 0.05, cap)
    for (const v of [0.42, 0.69, 0.94])
      box(-181.36, h + v, -310.77, 5.92, 0.024, 0.03, cap)
  }
  northWalk(b, glass, y)
  passage(b, y)
  northGarden(b, ground)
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
  const center = -196,
    landing = y + 0.73
  // Common landing wraps around the southwest column before either descent.
  b.tread(center + 0.615, landing - 0.59, -276.8, 32.77, 1.18, 5.85, '#c9c6b9')
  for (const side of [-1, 1]) {
    const x = center + side * 14
    const width = side < 0 ? 11.03 : 6
    const foot = ground(x, -271),
      rise = landing - foot
    for (let i = 0; i < 5; i++)
      b.tread(
        side < 0 ? -212.515 : x,
        foot + (rise * (i + 1)) / 5 - 0.55,
        -271.3 - i * 0.58,
        width,
        1.1,
        0.59,
        '#c4baaa',
      )
    for (const offset of side < 0
      ? [-7.87, -5.3, -2.85, 0, 2.85]
      : [-2.85, 0, 2.85]) {
      for (const t of [0, 0.5, 1])
        b.cyl(
          x + offset,
          foot + 0.45 + t * rise,
          -271 - 2.9 * t,
          0.032,
          0.94,
          cap,
        )
      box(
        x + offset,
        foot - y + 0.91 + rise / 2,
        -272.45,
        0.065,
        0.065,
        Math.hypot(2.9, rise),
        cap,
        0,
        0,
        Math.atan2(rise, 2.9),
      )
    }
    const doorX = side < 0 ? x + 2 : x
    box(doorX, 2.17, -279.5, 2.68, 2.88, 0.16, ink)
    for (const leaf of [-1, 1]) {
      box(doorX + leaf * 0.64, 2.17, -279.39, 1.21, 2.74, 0.08, '#466875')
      box(doorX + leaf * 0.13, 1.95, -279.3, 0.046, 0.54, 0.09, cap)
    }
  }
  box(center, 0.18, -272.6, 22, 1.1, 2.62, '#c4baaa')
  // The long planter between the flights sits above grade. Keep planting
  // behind the two inscriptions and below the sightline to the lobby.
  box(center,.744,-272.83,21.63,.05,1.76,'#96704d')
  for (let i=0;i<40;i++){
    const x=center-10.43+i*.535
    b.steps?.shrubs?.push([x,y+.744,-272.54,.56+.08*Math.cos(i*4),1.1])
  }
  grasses(b,()=>y+.765,center,-273.25,21,.75,80)
  box(-201.4, 0.82, -271.39, 11.2, 1.17, 0.71, '#452f26')
  box(-190.4, 0.46, -270.95, 9.95, 0.68, 0.66, '#e5ddce')
}

// Round seating groups on the wide turns of the eastern garden path.
function northGarden(b, ground) {
  const shade=new ConeGeometry(1.52,.34,10)
  for(const [x,z,n] of gardenSeats){
    const y=ground(x,z)
    table(b,x,y,z,n,false,'round')
    for(let k=0;k<n;k++){
      const a=k*2*PI/n+.38, q=Math.sin(a), r=Math.cos(a)
      for(let i=-2;i<=2;i++)
        b.box(x+1.18*q+i*.07*r,y+.66,z+1.18*r-i*.07*q,.04,.43,.036,teakFrame,a)
    }
    if(n===4){
      b.cyl(x,y+1.34,z,.036,2.68,ink)
      b.shape(shade,x,y+2.45,z,1,1,1,umbrellaOrange)
    }
  }
  for(const [x,z] of [[-120,-326.3],[-116.7,-331.3],[-114.9,-336.8]])lamp(b,ground,x,z)
  grasses(b,ground,-115,-329,2.4,6,46)
  function agave(x, z, size) {
    const y = ground(x, z)
    for (let k = 0; k < 21; k++) {
      const a = k * 2.4,
        c = Math.cos(a),
        s = Math.sin(a),
        r = size * (0.86 - 0.037 * k)
      const tip = [x + r * c, y + size * 0.98 - r * 0.65, z + r * s]
      const root = [x, y - 0.08, z],
        mid = [x + r * c * 0.41, y + size * 0.37, z + r * s * 0.41]
      for (const side of [-1, 1]) {
        const edge = [
          mid[0] + s * 0.09 * side,
          mid[1] - 0.08,
          mid[2] - c * 0.09 * side,
        ]
        b.quad(root, edge, tip, mid, side === 1 ? '#71824a' : '#49633f')
      }
    }
  }
  for (const [x, z] of [
    [-131, -329],
    [-146, -317],
    [-156, -316],
    [-178, -339],
    [-173, -342],
    [-172, -330],
    [-176, -322],
    [-175, -314],
    [-168, -313],
    [-180, -329],
    [-178, -342],
    [-155, -344],
    [-142, -312],
    [-151, -313],
    [-144, -344],
    [-128, -343],
  ]) {
    grasses(b, ground, x, z, 5, 4, 23)
    for (let i = 0; i < 5; i++)
      agave(
        x + 2 * Math.sin(i * 4),
        z + 1.6 * Math.cos(i * 4),
        0.63 + 0.18 * Math.sin(i + x),
      )
  }
  for (const [x, z] of [
    [-136, -331],
    [-153, -320],
    [-158.5, -321],
    [-173, -326],
    [-165, -336],
    [-142, -340],
    [-130, -316],
  ]) {
    const y = ground(x, z)
    b.cyl(x, y + 2.31, z, 0.064, 4.62, '#49372c')
    b.cyl(x, y + 4.59, z, 0.23, 0.2, '#ead7ae')
    b.cyl(x, y + 4.74, z, 0.51, 0.084, '#43352c')
    b.cyl(x, y + 0.15, z, 0.17, 0.34, beam)
  }
  for (let i = 0; i < 3; i++) {
    const x = -146 + i * 2,
      y = ground(x, -348.67)
    b.box(x, y + 0.21, -348.67, 2, 0.48, 0.74, cap)
    for (let j = 0; j < 6; j++)
      b.box(x, y + 0.49, -348.96 + j * 0.115, 1.99, 0.08, 0.108, '#a76643')
  }
  // Join the tubular guard to both glass rails. Follow the west edge of
  // the paved apron around the planted inlet to the back of the garden.
  for (const [a, c, X, Z] of gardenRails) {
    const distance = Math.hypot(X - a, Z - c),
      count = Math.ceil(distance / 1.55)
    const dx = (X - a) / count,
      dz = (Z - c) / count,
      yaw = Math.atan2(-dz, dx)
    for (let i = 0; i <= count; i++) {
      const x = a + i * dx,
        z = c + i * dz,
        y = ground(x, z)
      b.cyl(x, y + 0.55, z, 0.035, 1.18, cap)
      if (i === count) break
      const rise = ground(x + dx, z + dz) - y
      for (let j = 1; j <= 8; j++)
        b.box(
          x + dx / 2,
          y + rise / 2 + j * 0.14,
          z + dz / 2,
          Math.hypot(dx, dz, rise),
          j === 8 ? 0.05 : 0.022,
          0.035,
          cap,
          yaw,
          Math.atan2(rise, distance / count),
        )
    }
  }
}
const gardenRails = [
  [-130, -320.1, east, -320.1],
  [walkX - rail, -320.1, -170.1, -320.1],
  [-170.1, -320.1, -170.1, -327.6],
  [-170.1, -327.6, -166, -328.5],
  [-166, -328.5, -163.5, -330.3],
  [-163.5, -330.3, -163.3, -333.7],
  [-163.3, -333.7, -165.7, -336.7],
  [-165.7, -336.7, -168, -337.9],
  [-168, -337.9, -168, -340.1],
]

// Wilson entrance. The stair width and recess are estimated from the west view.
function westEntrance(b, ground, y) {
  const stone = '#d8cbb7',
    metal = '#888d8c'
  const z = -288.8,
    landing = y + 0.73
  const f = facade(b, -211.8, y, z, -PI / 2)
  f.box(-11.72, 1, -0.04, 15.3, 7, 0.24, stone)
  for (let j = 0; j < 10; j++)
    f.box(-11.72, 4.36 - j * 0.5, 0.09, 15.3, 0.017, 0.02, '#b2a692')
  // End the west glazing and its backing at the recessed south doors.
  const start = -4.125, end = frontZ - z, bay = (end - start) / 9
  f.box((start + end) / 2, 2.17, 0, end - start, 4.65, 0.2, ink)
  for (let i = 0; i < 9; i++)
    f.box(start + (i + .5) * bay, 2.42, 0.14, bay - .07, 4.05, 0.07, '#466875')
  for (const s of [-1, 1]) {
    f.box(s * 1.32, 1.94, 0.24, 2.56, 2.91, 0.14, metal)
    for (const k of [-1, 1]) {
      f.box(s * 1.32 + k * 0.61, 1.92, 0.34, 1.14, 2.76, 0.07, '#315565')
      f.box(s * 1.32 + k * 0.13, 1.69, 0.42, 0.052, 0.72, 0.094, cap)
    }
  }
  b.box(-214, y + 4.47, -286.22, 5.3, 0.23, 19.5, '#ac9e8c')
  b.cyl(-215.4, landing + 1.95, -281.2, 0.43, 3.9, metal)
  // Carry the landing and stair flight south to meet the Lura walk.
  const width = 18.98,
    center = -273.875 - width / 2
  b.tread(-214.9, landing - 0.85, center, 6.26, 1.7, width, stone)
  const foot = ground(-221.2, z),
    rise = landing - foot
  for (let i = 0; i < 7; i++)
    b.tread(
      -221.02 + i * 0.46,
      foot + (rise * (i + 1)) / 7 - 0.62,
      center,
      0.465,
      1.24,
      width,
      stone,
    )
  for (const offset of [-4, -1.35, 1.35, 4, 7.6, 11.6, 14.7]) {
    for (const t of [0, 0.5, 1])
      b.cyl(
        -221.23 + 3.22 * t,
        foot + 0.51 + rise * t,
        z + offset,
        0.032,
        1.02,
        metal,
      )
    b.box(
      -219.62,
      foot + 1.02 + rise / 2,
      z + offset,
      Math.hypot(3.22, rise),
      0.065,
      0.065,
      metal,
      0,
      Math.atan2(rise, 3.22),
    )
  }
  for (const side of [-1, 1])
    b.box(
      -219.6,
      landing - 0.67,
      center + side * (width / 2 + 0.34),
      3.42,
      1.42,
      0.67,
      stone,
    )
  // Low planting strip along the approach, leaving a paved walk at the sign.
  b.box(
    -227,
    ground(-227, -293.33) + 0.02,
    -293.33,
    10.9,
    0.26,
    1.55,
    '#82624a',
  )
  for (const offset of [-0.83, 0.83])
    b.box(
      -227,
      ground(-227, -293.33) + 0.03,
      -293.33 + offset,
      11,
      0.36,
      0.14,
      stone,
    )
  grasses(
    b,
    (x, z) => ground(-227, -293.33) + 0.15,
    -227,
    -293.33,
    10.2,
    1.17,
    43,
  )
}

export function passage(b, y) {
  const mid = (west + east) / 2,
    width = east - west,
    soffit = 4.445,
    depth = frontZ - turnZ,
    centerZ = (frontZ + turnZ) / 2
  b.tread(
    mid,
    y - 0.15,
    (turnZ - 276.5) / 2,
    width,
    0.3,
    -276.5 - turnZ,
    '#d2cbbd',
  )
  b.box(mid, y + soffit + 0.205, centerZ, width, 0.41, depth, '#aaa8a1')
  // Long metal panels run with the path. The walk shows a post at each
  // end and a closer pair in the middle, west of the clear bridge axis.
  // Offsets and diameter are estimates from the column-to-ceiling ratios.
  for (let i = 1; i < 12; i++)
    b.box(west + (i * width) / 12, y + soffit, centerZ, 0.019, 0.024, depth, '#756f67')
  const columnX = walkX - rail - 0.64,
    radius = 0.38
  for (const z of [turnZ + 1.1, -293.6, -290.25, frontZ + 1.1]) {
    b.cyl?.(columnX, y + soffit / 2, z, radius, soffit, '#aab0b2')
    b.steps?.solids?.circle(columnX, z, radius, y, y + soffit)
  }
  for (let z = -282; z > -307; z -= 4)
    for (const x of [west + 1.4, east - 1.4])
      b.box(x, y + 4.43, z, 0.18, 0.04, 1.25, '#fff2d7')
  for (const side of [1, -1]) {
    const x = side === 1 ? west : east
    const top = side === 1 ? 3.29 : 4.48
    const wall = (z, h, d, H, color, r = 0, t = 0.14) =>
      b.box(x + side * r, y + h, z, t, H, d, color)
    function panes(from, to) {
      const n = Math.ceil((from - to) / 1.5),
        w = (from - to) / n
      wall((from + to) / 2, top / 2 - 0.01, from - to, top + 0.02, '#315565')
      wall((from + to) / 2, 3.29, from - to, 0.07, ink, 0.09, 0.09)
      for (let i = 0; i <= n; i++)
        wall(from - i * w, top / 2 - 0.01, 0.07, top + 0.02, ink, 0.09, 0.09)
    }
    function entry(z) {
      wall(z, top / 2 - 0.01, 2.26, top + 0.02, ink)
      wall(z, (top + 2.88) / 2, 2.16, top - 3.04, '#466875', 0.08, 0.05)
      for (const sign of [-1, 1]) {
        const c = z + sign * 0.565
        wall(c, 1.47, 1.04, 2.82, '#466875', 0.08, 0.05)
        wall(c - sign * 0.43, 1.28, 0.046, 0.66, cap, 0.16, 0.08)
      }
    }
    const concrete = (from, to) =>
      wall((from + to) / 2, 2.23, from - to, 4.5, '#eeeade')
    if (side === 1) {
      // Looking south from the garden, the west storefront runs from
      // the light well past paired doors to the plaza, under a metal header.
      const center = -292.9
      panes(frontZ, center + 1.13)
      entry(center)
      panes(center - 1.13, turnZ)
      wall(centerZ, (top + soffit) / 2, depth, soffit - top, '#aaa9a2', 0.05, 0.12)
    } else {
      panes(frontZ, -283.17)
      entry(-284.3)
      concrete(-285.43, -300.47)
      entry(-301.6)
      concrete(-302.73, turnZ)
    }
  }
  chenSeating(b, y)
}

const railHeight = 1.14
export function northWalk(b, glass, y) {
  const apron = -320.1,
    length = turnZ - apron,
    middle = (turnZ + apron) / 2
  // Three bays of capped stone give way to glass over the light well.
  // Length and thickness are estimates from the garden approach.
  const stone = length / 3,
    width = 0.44,
    joint = apron + stone,
    bay = (turnZ - joint) / 6
  b.tread(walkX, y - 0.15, middle, 3.8, 0.3, length, '#d2cbbd')
  for (const side of [-1, 1]) {
    const x = walkX + side * rail
    b.box(walkX + (side * rail) / 3, y, middle, 0.012, 0.008, length, '#8e8373')
    // Keep the inner face at the original rail. The extra width lies
    // over the well, so its camera stop uses the absolute deck height.
    const X = x + side * (width / 2 - 0.04),
      Z = apron + stone / 2
    b.box(X, y + 0.54, Z, width - 0.022, 1.08, stone, '#ded5c6')
    b.box(X, y + 1.11, Z, width, 0.06, stone, '#eeeade')
    b.steps?.solids?.box(X, Z, width, stone, 0, y, y + railHeight)
    for (let i = 0; i < 6; i++) {
      const z = joint + i * bay
      glass.box(x, y + 0.57, z + bay / 2, 0.037, 1.1, bay - 0.02, '#85b6c0')
      b.box(x, y + 0.57, z, 0.04, railHeight, 0.018, beam)
    }
    for (const v of [0.025, railHeight - 0.025])
      b.box(x, y + v, (joint + turnZ) / 2, 0.075, 0.05, turnZ - joint, cap)
    b.box(x, y - 3.14, -309, 0.31, 5.99, 0.48, beam)
  }
  const start = west,
    span = walkX - rail - start
  for (let i = 0; i < 4; i++) {
    glass.box(
      start + ((i + 0.5) * span) / 4,
      y + 0.57,
      turnZ,
      span / 4 - 0.02,
      1.1,
      0.037,
      '#85b6c0',
    )
    b.box(
      start + (i * span) / 4,
      y + 0.57,
      turnZ,
      0.047,
      railHeight,
      0.045,
      beam,
    )
  }
  for (const h of [0.025, railHeight - 0.025])
    b.box(start + span / 2, y + h, turnZ, span, 0.05, 0.075, cap)
}
export function northWalkBarrier(x, z, h, pad) {
  if(x> -169 && x< -115 && z> -342 && z< -321 &&
    gardenSeats.some(([a,c,n])=>h<(n===4?2.65:.94) && Math.hypot(x-a,z-c)<1.17+pad))return true
  if (x < -172 || x > -128 || z < -342 || z > -306 || h > railHeight)
    return false
  if (
    z < -319 &&
    gardenRails.some(([a, c, X, Z]) => {
      const dx = X - a,
        dz = Z - c,
        t = Math.max(
          0,
          Math.min(1, ((x - a) * dx + (z - c) * dz) / (dx * dx + dz * dz)),
        )
      return (x - a - dx * t) ** 2 + (z - c - dz * t) ** 2 < (pad + 0.04) ** 2
    })
  )
    return true
  if (
    Math.abs(z - turnZ) < pad + 0.04 &&
    x >= west - pad &&
    x <= walkX - rail + pad
  )
    return h <= railHeight
  return (
    z >= -320.1 - pad &&
    z <= -307.05 + pad &&
    h <= railHeight &&
    Math.abs(Math.abs(x - walkX) - rail) < pad + 0.04
  )
}
