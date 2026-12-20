import { presidentEntry } from './hillHouses'
import { bridgeAnnex } from './bridgeAnnex'
import { gymSide } from './braunPlaza'
import { southWindow } from './southHouses'
import { profiles } from './profiles'

const dark = '#292e31',
  metal = '#a2a6a1'
const glazes = ['#415c6b', '#527483', '#466875', '#4e7783']
// Estimated from the North Houses photo. A recessed three-light sash with
// a projecting air conditioner and a short bracket below the center light.
function northWindow(box, u, v, pitch, height) {
  const w = Math.min(2.26, pitch * .68)
  const h = Math.min(1.76, height)
  const frame = '#777679'
  box(u,v,w,h,.064,.15,frame)
  box(u,v,w-.32,h-.32,.145,.035,'#292b32')
  box(u,v,w-.41,h-.41,.17,.025,'#415c6b')
  for (const side of [-1,1]) {
    box(u+side*(w-.41)*.25,v,.041,h-.35,.194,.045,'#373941')
    box(u+side*(w-.16)/2,v,.16,h,.14,.13,frame)
    box(u,v+side*(h-.16)/2,w-.32,.16,.14,.13,frame)
  }
  const y = v-h/2+.44
  box(u,y,.61,.43,.4,.48,'#dfded7')
  box(u,y,.52,.34,.645,.022,'#494c55')
  for(let i=-2;i<=2;i++)box(u,y+i*.058,.5,.019,.663,.02,'#87888a')
  box(u,y-.36,.064,.31,.28,.08,frame)
}

export function facadeBay(b, o, len, plane, box, pos, rnd, ground, edge, houseCourt = false) {
  const theme = profiles[houseCourt ? '053' : o.code]
  if (!theme) return false
  const { style, wall, trim, pitch } = theme,
    h = o.h
  const southHouse = ['057','058','059','060'].includes(o.code)
  const northHouse = houseCourt || ['053','054','055'].includes(o.code)
  const passage =
    o.code === '074' &&
    Math.abs(pos(0, 0, 0)[2] - pos(len, 0, 0)[2]) > 14 &&
    (pos(0, 0, 0)[2] + 166) * (pos(len, 0, 0)[2] + 166) < 0
  const eastGallery = (o.code === '027' && Math.abs(pos(0,0,0)[0]+104)<.01)
  const broad = style === 'broad'
  const wilson = broad && Math.abs(pos(0,0,0)[0]+217.15)<.1 && len>25
  const n = houseCourt && edge === 4 ? 9 : wilson ? 7 : passage
        ? len > 20
          ? 21
          : 5
        : Math.max(1, Math.round(len / pitch)),
    w = len / n
  const floors = o.code==='031' ? 2 : broad || o.code==='030' ? 3 : Math.min(7, Math.max(1, Math.round(h / 4))),
    fh = h / floors
  const panel = (u, y, width, height, depth, color) =>
    plane(u - width / 2, y, width, height, depth, color)
  const glazing = (
    u,
    y,
    W,
    H,
    depth = 0.075,
    glass = glazes[(rnd() * 4) | 0],
  ) => {
    panel(u, y, W, H, depth, dark)
    panel(u, y + 0.068, W - 0.115, H - 0.135, depth + 0.026, glass)
  }
  function stripe(y, H, d, c) {
    box(len / 2, y, len + 0.025, H, d * 0.45, d, c)
  }
  function diagonal(u, v, U, V, width, d, c) {
    const a = Math.atan2(V - v, U - u),
      x = Math.sin(a) * width * 0.5,
      y = Math.cos(a) * width * 0.5
    b.quad(
      pos(u - x, v + y, d),
      pos(U - x, V + y, d),
      pos(U + x, V - y, d),
      pos(u + x, v - y, d),
      c,
    )
  }
  if (o.code === '003' && (edge === 24 || edge === 25)) {
    // Account for the former window tints without changing the seed
    // for the rest of the campus. One of the lower bays was a door.
    for (let i = 0; i < floors * n - 1; i++) rnd()
    gymSide(b, o, edge, len, pos, box)
    return true
  }
  if (style === 'mall') return false
  if (len < 1.4) return true
  if (broad) {
    // White panel joints and the continuous stair glazing at the north end.
    for(let i=1;i<18;i++)
      panel(len/2,h*i/18,len,i%6 ? .033 : .095,.029,'#afb6ba')
    for(let i=1;i<n;i++) panel(i*w,0,.035,h,.032,'#b7bfc2')
    if(wilson){
      glazing(w/2,.17,2.28,h-.55)
      for(let i=1;i<18;i++)
        panel(w/2,h*i/18,2.3,i%6 ? .055 : .17,.13,'#d5dce0')
    }
    if(len<3) return true
  }
  if (style === 'plant') {
    if (['273','274','276'].includes(o.code)) {
      // Low opaque service screens. No loading bays or upper storeys.
      const count = Math.ceil(len/2.6)
      for (let i=0;i<count;i++)
        box(i*len/count,h/2,.12,h,.08,.18,trim)
      stripe(h-.13,.12,.21,trim)
      return true
    }
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * w
      box(i * w, h * 0.5, 0.31, h, 0.17, 0.33, trim)
      if (i % 3 === 1)
        for (let j = 0; j < 8; j++)
          panel(u, h * 0.46 + 0.14 * j, w * 0.7, 0.106, 0.11, '#5c5c56')
    }
    stripe(h - 0.45, 0.22, 0.47, trim)
    if (len > 9 && h > 2.6) {
      const u = w * 0.5,
        H = Math.min(h - 0.7, 3.58),
        [x, , z] = pos(u, 0, 0.6)
      const v = ground(x, z) - o.base
      panel(u, v, 3.05, H, 0.19, '#494744')
      for (let j = 0; j < 14; j++)
        panel(
          u,
          v + 0.05 + (j * (H - 0.1)) / 14,
          2.78,
          (H - 0.12) / 14 - 0.025,
          0.227,
          '#9e9889',
        )
      box(u, v + H + 0.17, 3.49, 0.16, 0.48, 0.97, '#655e52')
    }
    return true
  }
  if (style === 'garage') {
    // Facilities photos show broad open bays above the skirt and exposed
    // columns. Wilson South has blue screens along the lower openings.
    const south = o.code === '124'
    const rows = 3
    const opening = south ? 1.86 : 2.03
    const pitch = h/rows
    if (len < 3.5) return true
    for (let j = 0; j < rows; j++) {
      const v = (j+1)*pitch - opening - .48
      plane(0, v, len, opening, .052, '#282628')
      stripe(v-.1, .2, .34, wall)
      stripe(v+opening+.12, .24, .34, wall)
      if (!j && south) {
        plane(0, v, len, opening*.78, .095, '#305462')
        stripe(v+opening*.78, .076, .21, trim)
      }
    }
    for (let i = 0; i <= n; i++) {
      const [x,,z] = pos(i*w,0,.42), v = Math.min(0, ground(x,z)-o.base-.12)
      box(i*w, (h+v)/2, south ? .52 : .61, h-v, .22, .54, wall)
      if (south) box(i*w,(h+v)/2,.04,h-v,.492,.012,trim)
    }
    if ((south && edge === 2) || (o.code === '123' && edge === 6)) {
      // Align the pairs of garage doors to the Facilities driveway polygons.
      // Wilson North has separate drives at z=-244 and -254.
      for (const i of south ? [1,2] : [7,9]) {
        const u = (i+.5)*w, [x,,z] = pos(u,0,.48)
        const v = ground(x,z) - o.base - .12
        panel(u, v, w-.57, pitch-.47-v, .36, '#19191b')
        if (south) box(u,pitch-.62,w-.65,.31,.39,.09,'#284e48')
        else for (let a = .5; a < w-.34; a += .15)
          box(i*w+a, (v+pitch-.47)/2, .037, pitch-.47-v, .38, .04, '#555452')
      }
    }
    return true
  }
  if (o.code === '001') {
    // The track-facing end has a continuous dark band below the barrel
    // and a low, flat service wing with a blue door on its east end.
    if (len < 4) return true
    if (edge === 13) {
      plane(.35, 1.75, len-.7, 1.16, .057, '#263034')
      for (let u = .35; u < len-.2; u += 1.7)
        box(u,2.33,.057,1.19,.091,.07,metal)
    } else {
      const bays = Math.max(1,Math.round(len/2.2))
      const span = len/bays
      for(let i=0; i<bays; i++) {
        const u = (i+.5)*span
        if ((edge === 11 && i === bays-4) || (edge === 5 && i === 2)) {
          const [x,,z] = pos(u,0,.22), v = ground(x,z) - o.base
          panel(u,v,span,2.51,.084,'#35414c')
          for (const s of [-1,1]) {
            panel(u+s*span/4,v+.03,span/2-.087,2.39,.11,'#245587')
            box(u+s*.14,v+1.1,.046,.27,.16,.06,metal)
          }
        } else if(edge !== 11 || i < bays-4) {
          glazing(u,1.61,span-.24,1.06,.067,'#455456')
          box(u,2.84,span,.16,.23,.51,trim)
        }
      }
    }
    return true
  }
  if (['prism', 'bronze', 'fins', 'blades', 'quantum'].includes(style)) {
    if ((o.code === '036' && len > 40) || (o.code === '143' && len > 25))
      return true
    const bronze = style === 'bronze',
      blade = style === 'blades',
      fins = style === 'fins'
    const tint = bronze
      ? '#276c71'
      : fins
        ? '#567691'
        : blade
          ? '#797966'
          : '#68899c'
    for (let j = 0; j < floors; j++) {
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) * w,
          v = j * fh
        glazing(u, v, w, fh, 0.115, k % 4 === 0 ? '#415c6b' : tint)
        panel(u, v + fh * 0.68, w, 0.042, 0.16, dark)
        if (j > 0 && (k * 7 + j) % 9 === 0)
          panel(u, v + fh * 0.62, w - 0.23, fh * 0.32, 0.165, '#939488')
      }
      stripe(j * fh + 0.08, bronze ? 0.35 : 0.12, 0.33, dark)
      if (blade)
        for (let i = 1; i <= 5; i++)
          stripe(j * fh + (i * fh) / 6, 0.12, 0.78, i === 5 ? trim : '#897960')
    }
    for (let k = 0; k <= n; k++) {
      box(k * w, h / 2, 0.072, h, 0.21, 0.19, bronze ? dark : trim)
      if (bronze && (k % 7 < 3 || k < 3 || k >= n - 3)) {
        for (let i = 0; i < 6; i++) {
          const u = k * w + (i * w) / 6
          if (u < len)
            box(
              u,
              h * 0.63,
              0.158,
              h * 0.75,
              0.39,
              0.6,
              i % 2 ? '#86573e' : '#704632',
            )
        }
      } else if (blade) box(k * w, h / 2, 0.51, h, 0.5, 1.24, '#c7a97a')
      else if (style === 'prism' && k % 3 === 0)
        box(k * w, h * 0.63, 0.1, h * 0.73, 0.32, 0.45, '#d5d8ce')
    }
    if (fins) {
      for (let u = -5; u < len; u += 0.88) {
        const start = Math.max(0, u),
          end = Math.min(len, u + 5)
        diagonal(
          start,
          3.7 + ((start - u) * (h - 3.7)) / 5,
          end,
          3.7 + ((end - u) * (h - 3.7)) / 5,
          0.14,
          0.57,
          '#edece7',
        )
        diagonal(
          start,
          3.7 + ((start - u) * (h - 3.7)) / 5 - 0.16,
          end,
          3.7 + ((end - u) * (h - 3.7)) / 5 - 0.16,
          0.13,
          0.49,
          '#77848d',
        )
      }
      stripe(3.73, 0.34, 0.83, trim)
    }
    if (len > 10) {
      stripe(h, 0.25, bronze || blade ? 2.1 : 0.65, trim)
      stripe(3.51, 0.13, style === 'prism' ? 2.1 : 0.84, '#897854')
      for (let i = 1; i < n; i += 4)
        box(i * w, 1.7, 0.13, 3.55, 1.05, 0.15, dark)
      const u = len * 0.5
      box(u, 3.23, 6, 0.16, 1.54, 3.35, metal)
      for (let s of [-1, 1]) {
        glazing(u + s * 0.87, 0, 1.74, 3.17, 0.51, '#315565')
        box(u + s * 0.19, 1.32, 0.047, 0.75, 0.67, 0.11, '#edcd92')
      }
    }
    return true
  }
  if (len < 2.3) return true
  if(o.code==='034' && (edge===0 || edge===4)){
    // Five bays center the courtyard door between two pairs of casements.
    const bays=edge===4?5:n
    bridgeAnnex(b,o,len/bays,bays,plane,box,pos,ground,edge)
    return true
  }
  const bridgeCourt=(o.code==='033W' && edge===0)||(o.code==='033E' && edge===7)
  const bridgeArcade=(o.code==='033W' && edge===1)||(o.code==='033E' && edge===6)
  // Fleming's only arches are the open bays built by southFront.
  const arches = !['057', '034', '023'].includes(o.code) && /arcade|cloister|institute/.test(style),
    classical = /portal|stone|classical|institute/.test(style)
  const strip = /strip|ledge|ribs|terrace/.test(style)
  const house = /cottage|timber|dorm|balcony|portalhouse/.test(style)
  if (style === 'storefront' && o.code === '096C' && len < 6) return true
  if (o.code === '051' && len < 9 && len > 8) return true
  // Estimated offsets along the footprint edges to the paved approaches.
  const president = o.code === '220' && edge === 25
  const entry = o.code === '055'
    ? { 0: 7.4, 2: 16.56, 3: 7.6, 4: 12.8, 9: 14.8, 10: 7.6 }[edge]
    : houseCourt && edge === 4 ? len / 2 : undefined
  const doorWidth = houseCourt ? 2.2 : 1.16
  if (entry !== undefined) {
    const [x, , z] = pos(entry, 0, 0.22)
    const base = ground(x, z) - o.base
    const left = entry - doorWidth / 2, right = entry + doorWidth / 2
    box(left / 2, 0.32, left, 0.5, 0.1125, 0.25, trim)
    box((right + len) / 2, 0.32, len - right, 0.5, 0.1125, 0.25, trim)
    box(entry, base + 1.17, doorWidth, 2.42, 0.06, 0.14, '#e2ded1')
    for (const side of houseCourt ? [-1, 1] : [1]) {
      const center = houseCourt ? entry + side * 0.51 : entry
      box(center, base + 1.22, 0.94, 2.11, 0.14, 0.05, '#25333a')
      box(center, base + 1.04, 0.96, 0.065, 0.18, 0.05, dark)
      box(center - side * 0.41, base + 1.07, 0.045, 0.29, 0.23, 0.06, metal)
    }
  }
  if (classical || house) {
    if (!passage && !eastGallery && entry === undefined) {
      // The lower terrace at Lloyd has full-height doors and glazing.
      if (o.code === '054' && edge === 4) {
        const start = 231.93 - o.p[edge][0]
        box((start + len) / 2, 0.32, len - start, 0.5, 0.1125, 0.25, trim)
      } else stripe(0.32, 0.5, 0.25, trim)
    }
    stripe(h - 0.43, 0.15, 0.6, trim)
    stripe(h - 0.7, 0.1, 0.34, '#aa9581')
  }
  for (let j = 0; j < floors; j++) {
    const v = j * fh,
      top = j === floors - 1
    if (strip) {
      if (j || style !== 'ledge') stripe(v + 0.48, 0.9, style === 'ledge' ? 1.74 : 0.44, wall)
      stripe(v + 0.92, 0.13, 0.41, trim)
      if (style === 'ledge') stripe(v + fh - 0.21, 0.3, 1.86, trim)
    }
    if (style === 'classical' && j > 0 && !(bridgeArcade && j===1)) stripe(v, 0.19, 0.39, trim)
    for (let k = 0; k < n; k++) {
      // The last west bay runs behind the east wall of Arms.
      if(o.code==='033W' && edge===1 && k===n-1)continue
      const u = (k + 0.5) * w,
        door =
          j === 0 && !wilson && !houseCourt &&
          !(o.code === '083' && Math.abs(pos(len/2,0,0)[0]-152.74)<.1) &&
          k === Math.floor(n / 2) &&
          n >= 4 &&
          ![
            '014',
            '053',
            '054',
            '055',
            '057',
            '058',
            '059',
            '060',
            '088',
            '089',
            '099',
          ].includes(o.code)
      if(o.code==='040' && edge===4 && !j && Math.abs(pos(u,0,0)[0]-8)<2.4) continue
      if(o.code==='027' && !j && pos(u,0,0)[0]< -212 && pos(u,0,0)[2]>71.6) continue
      if(eastGallery && !j && k===0) continue
      // A continuous ground-floor ledge would cover the bottom of the doors.
      if (!j && style === 'ledge' && !door)
        box(u, .48, w, .9, .783, 1.74, wall)
      if (!j && entry !== undefined && Math.abs(u - entry) < doorWidth / 2 + w * 0.26) continue
      // Blank ground-floor bay beside the Browne–Page ivy gate.
      if (o.code==='053' && j===0 && k===n-1 && Math.abs(pos(u,0,0)[2]-38.65)<.1) continue
      if (o.code==='053' && j===0 && Math.abs(pos(u,0,0)[2]-58.9)<.1 &&
        Math.abs(pos(u,0,0)[0]-173.1)<3) continue
      if (arches && j === 0 && n > 2) {
        if (passage && k === Math.floor(n / 2)) {
          for (let i = 0; i < 16; i++) {
            const point = (j, r, d) =>
              pos(
                u + r * Math.cos((j * Math.PI) / 16),
                2.3 + r * Math.sin((j * Math.PI) / 16),
                d,
              )
            const a = point(i, 1.4, 0.1),
              c = point(i + 1, 1.4, 0.1)
            b.quad(
              a,
              c,
              [c[0], o.base + 3.74, c[2]],
              [a[0], o.base + 3.74, a[2]],
              wall,
            )
            b.quad(
              point(i, 1.4, 0.4),
              point(i + 1, 1.4, 0.4),
              point(i + 1, 1.55, 0.4),
              point(i, 1.55, 0.4),
              trim,
            )
            b.quad(a, c, point(i + 1, 1.4, 0.4), point(i, 1.4, 0.4), trim)
          }
          for (const side of [-1, 1])
            box(u + side * 1.48, 1, 0.16, 2.6, 0.2, 0.4, trim)
          continue
        }
        const r = w * 0.415,
          H = Math.max(1.52, fh - r - 0.39)
        const [ax, , az] = pos(u, 0, 0.45)
        // The north end of Noyes's west arcade terminates inside Resnick.
        if (o.code === '072' && ax < -160 && az < -80) continue
        const foot = Math.min(H - 0.55, ground(ax, az) - o.base)
        panel(u, foot - 0.23, r * 2, H - foot + 0.25, 0.11, '#362e28')
        glazing(u, foot + 0.03, r * 1.21, H - foot - 0.22, 0.14, '#364543')
        box(
          u - w / 2,
          (H + foot) / 2,
          w * 0.165,
          H - foot + 0.17,
          0.32,
          0.79,
          wall,
        )
        box(u - w / 2, H, 0.8, 0.27, 0.34, 1.04, trim)
        for (let i = 0; i < 10; i++) {
          const arc = (a, s, d) =>
            pos(
              u + Math.cos((a * Math.PI) / 10) * s,
              H + Math.sin((a * Math.PI) / 10) * s,
              d,
            )
          b.quad(
            arc(i, r, 0.13),
            arc(i + 1, r, 0.13),
            arc(0, 0, 0.13),
            arc(0, 0, 0.13),
            '#362e28',
          )
          b.quad(
            arc(i, r, 0.13),
            arc(i + 1, r, 0.13),
            arc(i + 1, r, 0.71),
            arc(i, r, 0.71),
            '#8e7961',
          )
          b.quad(
            arc(i, r, 0.71),
            arc(i + 1, r, 0.71),
            arc(i + 1, r + 0.18, 0.71),
            arc(i, r + 0.18, 0.71),
            trim,
          )
        }
        continue
      }
      if (broad && !door) {
        if(wilson && !k) continue
        // Narrow punched windows under projecting, slatted aluminum shades.
        const sill=v+fh*.24, top=sill+1.78
        glazing(u,sill,1.24,1.72)
        box(u,sill,1.42,.1,.15,.34,'#bbc4ca')
        for(const side of [-1,1]){
          box(u+side*.65,sill+.86,.08,1.76,.1,.17,'#d2d8da')
          box(u+side*.63,top-1.07,.045,.045,.52,.94,'#59636d')
        }
        const edge=(side,t)=>pos(u+side*.72,top-1.08*t,.09+.91*t)
        for(let i=0;i<6;i++){
          const a=i/6, d=(i+1)/6
          b.quad(edge(-1,d),edge(1,d),edge(1,a),edge(-1,a),'#8896a4')
          box(u,top-1.08*d,1.45,.036,.09+.91*d,.04,'#657381')
        }
        continue
      }
      if (style === 'gym' && j === 1 && floors > 2) continue
      if (style === 'dining' && k % 3 === 0 && !door) continue
      const width = door
        ? Math.min(2.58, w * 0.84)
        : w *
          (style === 'ribs'
            ? 0.73
            : strip
              ? 0.96
              : style === 'storefront'
                ? 0.89
                : style === 'gym'
                  ? 0.39
                  : house
                    ? 0.46
                    : 0.49)
      let height = door
        ? Math.min(3.34, fh * 0.84)
        : fh *
          (strip
            ? 0.61
            : style === 'storefront'
              ? 0.84
              : style === 'gym'
                ? 0.37
                : style === 'ribs'
                  ? 0.79
                  : 0.52)
      const [X, , Z] = pos(u, 0, 0.5)
      // The door pairs and shaded terrace replace the first ground-floor bays.
      if (o.code === '054' && !j && edge === 4 && X < 231) continue
      const grade = ground(X, Z) - o.base
      let Y = door ? grade - 0.06 : v + (fh - height) / 2
      // Orange Walk drops away from the entrance datum along Fleming's west wing.
      if (o.code === '057' && !j && X < 161) Y += Math.min(0, grade)
      // Shorten uphill ground-floor windows from below, preserving the lintel.
      if (!door && !j && Y < grade + 0.24) {
        const lift = grade + 0.24 - Y
        if (height - lift < 0.65) continue
        height -= lift
        Y += lift
      }
      // Entry reveals project beyond the horizontal ledges. Align the
      // threshold, hardware and lintel to the same local grade.
      if (door) {
        if (president) {
          presidentEntry(b,ground)
          continue
        }
        const depth = style === 'ledge' ? 1.26 : 0.44
        const wood = house || classical
        box(
          u,
          Y + height * 0.5,
          width + 0.18,
          height + 0.27,
          depth * 0.49,
          depth + 0.058,
          trim,
        )
        panel(u, Y, width, height, depth + 0.046, wood ? '#48382f' : dark)
        for (const side of [-1, 1]) {
          const a = u + side * width * 0.244
          panel(
            a,
            Y + 0.136,
            width * 0.429,
            height - 0.254,
            depth + 0.067,
            wood ? '#694737' : '#315565',
          )
          if (wood) {
            panel(
              a,
              Y + height * 0.31,
              width * 0.326,
              height * 0.593,
              depth + 0.083,
              '#374449',
            )
            panel(
              a,
              Y + 0.17,
              width * 0.308,
              height * 0.17,
              depth + 0.083,
              '#4f3528',
            )
          }
          box(
            u + side * 0.122,
            Y + 1.27,
            0.042,
            0.48,
            depth + 0.139,
            0.07,
            wood ? '#ab8d61' : metal,
          )
        }
        box(u, Y + 0.075, width + 0.38, 0.154, depth + 0.08, 0.48, trim)
        box(
          u,
          Y + height + 0.145,
          width + 0.57,
          0.175,
          depth,
          0.99,
          wood ? trim : dark,
        )
        if (wood) {
          for (let side of [-1, 1])
            box(
              u + side * (width / 2 + 0.19),
              Y + height * 0.53,
              0.24,
              height * 1.061,
              depth + 0.01,
              0.324,
              trim,
            )
          box(
            u,
            Y + height + 0.333,
            width + 0.86,
            0.157,
            depth + 0.1,
            1.14,
            wall,
          )
        }
        continue
      }
      if(o.code==='033W'||o.code==='033E'){
        // Narrow steel casements along Arms Circle, paired lights on the
        // court returns. Keep the entrance bays and masonry courses above.
        const court=o.code==='033W'?pos(u,0,0)[0]>-90:pos(u,0,0)[0]<-65
        const pair=court&&len>15&&(k===0||k===2||k===n-1||k===n-3)
        const W=pair?.98:1.11
        // Match the upper sashes on both court walls, above the base course.
        const tall=j>0 || bridgeCourt
        const rows=tall?4:3
        const sill=j?v+.76:Math.max(grade+.2,bridgeCourt?.76:.33)
        // Clear the arcade roof at 5.32 while retaining the original lintel.
        const bottom=bridgeArcade && j===1?Math.max(sill,5.68-o.base):sill
        const H=(tall?2.16:1.47)-(bottom-sill)
        if(H<.65)continue
        for(const a of pair?[u-.79,u+.79]:[u]){
          const color=court&&tall?'#e6ddca':'#292729'
          panel(a,bottom-.07,W+.14,H+.14,.04,'#37332e')
          panel(a,bottom,W,H,.06,'#333842')
          for(const sign of [-1,1])panel(a+sign*W/6,bottom,.043,H,.085,color)
          for(let t=1;t<rows;t++)panel(a,bottom+H*t/rows,W,.036,.09,color)
          box(a,bottom-.073,W+.22,.088,.074,.18,trim)
        }
        continue
      }
      // Narrow, six-pane windows in the two short returns beside the
      // Athletic Center arches. Both use the pattern in the east wing.
      if (o.code === '003' && (edge === 17 || edge === 23)) {
        const bottom = j ? 4.82 : grade + 0.17
        const span = j ? 1.18 : 1.24,
          rise = j ? 1.83 : 2.14
        box(u, bottom + rise / 2, span + 0.24, rise + 0.23, 0.024, 0.075, '#d4c6b2')
        glazing(u, bottom, span, rise)
        box(u, bottom - 0.063, span + 0.28, 0.098, 0.101, 0.184, '#ede2d2')
        panel(u, bottom, 0.053, rise, 0.132, dark)
        for (const d of [1, 2]) panel(u, bottom + (d * rise) / 3, span, 0.051, 0.134, dark)
        continue
      }
      if (northHouse) {
        northWindow(box,u,Y+height/2,w,height)
        continue
      }
      if (southHouse) {
        // Double doors set in the back wall of each covered court. These
        // sit on the local grade even at the sunken end of Dabney.
        const gallery = !j && k===Math.floor(n/2) && len>11 && (
          (o.code==='057' && Math.abs(Z-118.31)<.12 && X>170 && X<192) ||
          (o.code==='059' && Math.abs(Z-118.38)<.12 && X>242 && X<256) ||
          (o.code==='058' && Math.abs(Z-161.05)<.12 && X>175 && X<192) ||
          (o.code==='060' && Math.abs(Z-161.14)<.12 && X>239 && X<262))
        if (gallery) {
          box(u,grade+1.19,2.18,2.78,.09,.27,'#c9b797')
          box(u,grade+2.57,2.42,.17,.19,.41,'#e7dbc4')
          box(u,grade+1.12,1.76,2.48,.23,.13,'#382b23')
          for(const s of [-1,1]){
            const x=u+s*.419
            box(x,grade+1.54,.69,1.38,.297,.07,'#374955')
            for(const y of [1.26,1.8])box(x,grade+y,.7,.04,.353,.04,dark)
            box(x,grade+.44,.66,.58,.305,.071,'#523c30')
            box(u+s*.121,grade+1.06,.046,.34,.384,.077,'#caac71')
          }
          continue
        }
        southWindow(box,u,Y+height/2,Math.min(height,1.64))
      } else {
        glazing(u, Y, width, height, 0.08, house ? '#374449' : undefined)
        panel(u, Y, width + 0.09, 0.094, 0.148, trim)
        if(style==='avery'){
          const frame='#384a43'
          for(const s of [-1,1]){
            box(u+s*width/2,Y+height/2,.097,height+.17,.114,.23,'#e6d9bf')
            panel(u+s*width*.245,Y,.041,height,.151,frame)
          }
          panel(u,Y+height*.69,width,.052,.153,frame)
          box(u,Y-.079,width+.29,.136,.145,.33,'#c8b695')
          box(u,Y+height+.06,width+.24,.123,.11,.25,'#e4d9c2')
        }
        panel(u, Y, width * 0.036, height, 0.15, house ? dark : trim)
        if (classical || house || style === 'ribs') {
          for (let s of [-1, 1])
            box(
              u + (s * width) / 2,
              Y + height / 2,
              0.097,
              height,
              0.148,
              0.27,
              wall,
            )
          box(u, Y + height, width + 0.22, 0.16, 0.15, 0.3, wall)
          box(u, Y, width + 0.29, 0.13, 0.19, 0.42, trim)
          panel(u, Y + height * 0.64, width, 0.038, 0.166, house ? dark : trim)
        }
      }
      if (style === 'ribs') box(k * w, v + fh / 2, 0.27, fh, 0.24, 0.65, trim)
      if (style === 'cottage' || style === 'timber') {
        for (let s of [-1, 1]){
          panel(u + s * width * 0.65, Y, width * 0.23, height, 0.19, trim)
          for (const f of [.08,.5,.92])
            panel(u+s*width*.65,Y+height*f,width*.24,.055,.213,dark)
        }
        panel(u,Y+height*.33,width,.041,.171,dark)
        box(u,Y-.1,width+.26,.105,.185,.39,'#e8dcca')
      }
      if (
        (style === 'balcony' || style === 'classical') &&
        j === 1 &&
        k % 2 === 0
      ) {
        box(u, Y - 0.07, width + 0.41, 0.19, 0.42, 0.84, wall)
        box(u, Y + 0.74, width + 0.33, 0.057, 0.83, 0.052, dark)
        for (let m = -4; m <= 4; m++)
          panel(u + (m * (width + 0.31)) / 8, Y, 0.035, 0.75, 0.83, dark)
      }
    }
  }
  return true
}
