import { facade } from '../kit/campus'
import { northCurve as north, westGlass, southEntry, eastWall, southReturn, wilsonRim, seating, prow, prowLean } from './resnickPlan'
import { resnickLettering } from './resnickLettering'
import { grasses, table } from '../grounds/commons'
const { PI } = Math
const frame = '#303b40',
  trim = '#cbcfd0',
  timber = '#be875f',
  pale = '#d6cfc0'

// Curved northern and southern screens surrounding the timber galleries.
// Keep the mullions vertical while the brise-soleil crosses panel seams.
export function resnick(b, glass, o, ground) {
  const y = o.base
  const box = (x, v, z, ...rest) => b.box(x, y + v, z, ...rest)
  function gallery(left, right, side, edge, front) {
    const N = Math.round((right - left) / 1.33),
      w = (right - left) / N
    // Only the north screen leans, at its Wilson corner.
    const lean = (x, v) => (side < 0 ? prowLean(x, v) : 0)
    const surface = (x, v, s = 0) => [x, y + v, edge(x) + side * s + lean(x, v)]
    // An upright member which follows the leaning screen.
    const post = (x, lo, hi, z, w, d, c) => {
      const run = lean(x, hi) - lean(x, lo)
      box(x, (lo + hi) / 2, z + (lean(x, hi) + lean(x, lo)) / 2, w, Math.hypot(hi - lo, run), d, c, 0, 0, Math.atan2(run, hi - lo))
    }
    const point = (i, v, s = 0) => surface(left + i * w, v, s)
    for (let i = 0; i < N; i++) {
      const x = left + i * w,
        X = x + w
      const groundFloor = front(x + w / 2) ? 0 : 4.3
      const lo = point(i, groundFloor),
        hi = point(i + 1, groundFloor)
      glass.quad(lo, hi, point(i + 1, 17.49), point(i, 17.49), '#517383')
      post(x, groundFloor, 17.58, edge(x), 0.065, 0.17, frame)
      for (let v of [3.2, 4.31, 7.45, 8.69, 11.91, 13.07, 16.34, 17.51]) {
        if (v < groundFloor) continue
        b.quad(
          point(i, v, 0.035),
          point(i + 1, v, 0.035),
          point(i + 1, v + 0.084, 0.035),
          point(i, v + 0.084, 0.035),
          frame,
        )
        if ([4.31, 8.69, 13.07, 17.51].includes(v)) {
          const back = side < 0 ? -107 : -86
          for (let h of [0, -0.26])
            b.quad(
              point(i, v + h),
              point(i + 1, v + h),
              [X, y + v + h, back],
              [x, y + v + h, back],
              h ? '#bf9471' : '#b6b7ae',
            )
          b.quad(
            point(i, v),
            point(i + 1, v),
            point(i + 1, v - 0.26),
            point(i, v - 0.26),
            v === 17.51 ? trim : frame,
          )
        }
      }
      if (i % 3 === 1 && i + 2 <= N) {
        // Solid glulam braces with steel shoes follow the local chord.
        // Braces stay behind the glass where it leans.
        const z = edge(x)-side*.76+lean(x,17.4), dx = 1.62, dz = edge(x+dx)-edge(x)
        const run = Math.hypot(dx,dz), yaw = Math.atan2(-dz,dx)
        box(x,(groundFloor+17.4)/2,z,.29,17.4-groundFloor,.34,timber)
        for (let j=groundFloor ? 1 : 0; j<4; j++) {
          const v=j*4.37, roll=-Math.atan2(run,4.37)
          box(x+dx/2,v+2.185,z+dz/2,.26,Math.hypot(run,4.37),.31,timber,yaw,roll)
          for (const t of [.046,.954])
            box(x+dx*t,v+4.37*t,z+dz*t,.284,.4,.328,frame,yaw,roll)
        }
      }
      if (groundFloor === 0)
        post(x, -0.665, 4.305, edge(x) - side * 0.185, 0.092, 0.16, frame)
    }
    // Each blade runs across several curved bays. Model both its silver edge
    // and its shaded return so the facade reads in oblique views.
    // Trim the same sloping fins to the lobby opening. Continuing the
    // blade pitch through the floor line keeps the white edges aligned.
    const run = (17.49-4.33)/2.73
    const cut = side<0 ? -182 : -202
    for (let u = left - run; u < right; u += 1.05) {
      const a = Math.max(u-4.17/2.73, left),
        end = Math.min(u + run, right)
      const joint = (x, s, width = 0) =>
        surface(x + width, 4.33 + (x - u) * 2.73, s)
      for(const [start,stop] of [[a,Math.min(cut,end)],[Math.max(cut,u,left),end]]){
      for (let x = start; x < stop; x += 0.55) {
        const X = Math.min(stop, x + 0.55)
        b.quad(
          joint(x, 0.135),
          joint(X, 0.135),
          joint(X, 0.545),
          joint(x, 0.545),
          '#a7b3b7',
        )
        b.quad(
          joint(x, 0.545),
          joint(X, 0.545),
          joint(X, 0.553, 0.169),
          joint(x, 0.553, 0.169),
          '#f3f6f4',
        )
      }
    }
    }
  }
  // The corridor is east of the entrance, underneath the teaching labs.
  box(-196.95, 7.56, -96.51, 36.94, 18.26, 21.7, pale)
  // The core and upper south gallery both meet the west face of Noyes.
  const join = -159.94
  const coreX = (eastWall + join) / 2, coreWidth = join - eastWall
  box(coreX, 7.56, -96.51, coreWidth, 18.26, 33.25, pale)
  box(-173.12, 10.53, -96.51, 10.75, 12.54, 25.19, '#beaf98')
  box(-189.2, 17.36, -96.3, 49.06, 0.38, 24, '#d7d2c4')
  box(-191.8, 18.24, -96.5, 34.12, 1.62, 17.5, '#d8d5cf')
  box(-200, 19.35, -97, 9.87, 1.27, 12.31, '#bbb8b1')
  for (let x = -207; x < -178; x += 1.23)
    box(x, 18.31, -105.31, 0.66, 1.2, 0.14, '#989894')
  function rear(s, z) {
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 25; i++) {
        const x = -214.8 + i * 1.92,
          v = j * 4.36
        if (j === 0 && x > -178.5 && x < -166) continue
        box(
          x,
          v + 2.14,
          z,
          1.91,
          4.26,
          0.16,
          ['#415c6b', '#466875', '#527483', '#374449'][(i + 2 * j) % 4],
        )
        box(x + 0.96, v + 2.14, z + s * 0.124, 0.093, 4.3, 0.176, frame)
        if (i % 3 === 1)
          box(x, v + 4.01, z + s * 1.45, 1.86, 0.078, 0.41, '#ffe4a8')
      }
    }
  }
  rear(-1, -107.66)
  rear(1, -85.53)
  const south = (x) =>
    -79.65 +
    8.56 / (1 + Math.exp(-(x + 172.7) * 1.17)) +
    0.71 * Math.sin((x + 175) * 0.78)
  // The prow is glazed to the ground.
  gallery(prow.west, -167.33, -1, north, (x) => x < prow.east)
  gallery(-211.6, join, 1, south, (x) => x < -202)
  // End walls and recessed entrances.
  prowEnd(b, y)
  for (let [x, a, z, Z] of [
    [-167.3, PI / 2, north(-167.33), -107.1],
    [-211.68, -PI / 2, -86, south(-211.6)],
  ]) {
    const f = facade(b, x, y, (z + Z) / 2, a),
      w = Z - z
    const bottom = x === -211.68 ? 0 : 4.3
    for (let j = bottom ? 1 : 0; j < 4; j++) {
      f.box(0, j * 4.36 + 2.17, 0.04, w, 4.3, 0.082, '#527483')
      f.box(0, j * 4.36 + 0.06, 0.09, w, 0.13, 0.12, frame)
    }
    for (let i = -w / 2; i < w / 2; i += 1.41)
      f.box(i, 8.7 + bottom / 2, 0.134, 0.079, 17.5 - bottom, 0.147, frame)
  }
  // Bright slatted soffit in the east throughway.
  for (let i = 0; i < 43; i++)
    box(
      -178.24 + i * 0.252,
      4.17,
      -96.4,
      0.114,
      0.152,
      31,
      i % 13 === 1 ? '#fff6da' : '#a9774d',
    )
  // The north curtain turns into the west wall of the passage. Fit the
  // two doors into individual bays so no mullion crosses a door leaf.
  function bay(x,z,X,Z,door=false) {
    const w = Math.hypot(X-x,Z-z)
    const f = facade(b,(x+X)/2,y,(z+Z)/2,Math.atan2(z-Z,X-x))
    const lobby = z < -108 && Z < -108 && x > -199 && X > -199
    const pane = lobby ? facade(glass,(x+X)/2,y,(z+Z)/2,Math.atan2(z-Z,X-x)) : f
    pane.box(0,1.76,-.035,w+.012,4.6,.07,'#415c6b')
    f.box(-w/2,1.76,0,.065,4.6,.1,frame)
    f.box(0,3.19,0,w,.075,.1,frame)
    f.box(0,.05,0,w,.14,.11,frame)
    if (!door) return
    for (const side of [-1,1]) {
      f.box(side*w*.49,1.41,.045,.071,2.82,.1,frame)
      f.box(side*.036,1.41,.045,.069,2.82,.1,frame)
      if (!lobby) f.box(side*w/4,1.46,.105,w/2-.13,2.56,.04,'#527483')
      f.box(side*.14,1.26,.2,.046,.78,.05,trim)
      for (const v of [.92,1.6]) f.box(side*.14,v,.15,.046,.043,.12,trim)
    }
    f.box(0,2.88,.08,w+.12,.12,.24,trim)
  }
  // West elevation faces Wilson. Centre the entrance on the full-height glass.
  const westX = -215.6, start = north(-215.52), mid = (start-85.5)/2
  function row(x,z,X,Z,n) {
    for(let i=0;i<n;i++) {
      const dx=(X-x)/n, dz=(Z-z)/n
      bay(x+i*dx,z+i*dz,x+(i+1)*dx,z+(i+1)*dz)
    }
  }
  box(westX-.33,2.2,mid+1.65,.48,4.33,.13,'#ebece7')
  // A slanted pier closes the prow beside the lobby door.
  box(westX-.33,2.17,-111.75,.48,Math.hypot(4.33,.9),.24,trim,0,0,Math.atan2(.9,4.33))
  const inner = start + prow.lean * 4.36
  b.quad([westX,y,start],[westX,y,inner],[westX,y+4.36,inner],[westX,y+4.36,inner],'#415c6b')
  row(westX,inner,westX,-111.46,2)
  bay(westX,-111.46,westX,-108.74,true)
  row(westX,-108.74,westX,mid-1.36,6)
  prowFins(b, y, start)
  bay(westX,mid-1.36,westX,mid+1.36,true)
  row(westX,mid+1.36,westX,-85.5,9)
  // Bring both returns up to the south entrance, leaving the covered walk clear.
  row(-202,south(-202),-202,southEntry,2)
  row(-202,southEntry,-183.25,southEntry,14)
  bay(-183.25,southEntry,-180.61,southEntry,true)
  row(-180.61,southEntry,westGlass,southEntry,2)
  row(westGlass,southEntry,westGlass,-85.53,3)
  const corner = north(westGlass)
  const curve = (a,c,n) => {
    for(let i=0;i<n;i++){
      const u=a+(c-a)*i/n, v=a+(c-a)*(i+1)/n
      bay(u,north(u),v,north(v))
    }
  }
  curve(westGlass,-179.35,1)
  bay(-179.35,north(-179.35),-181.75,north(-181.75),true)
  curve(-181.75,prow.east,17)
  // Photographed foyer stair, glass balustrade and wood baffles. Estimated
  // placement behind the north glass keeps the public passage clear.
  box(-188.3,.01,-110.38,19.7,.095,5.84,'#a6a099')
  for(let i=0;i<23;i++)
    box(-184.7-.33*i,(i+1)*4.3/23-.103,-110.62,.346,.206,1.93,'#c9c5ba')
  const tilt=-Math.atan2(4.3,7.59)
  for(const z of [-111.59,-109.65]) {
    box(-188.3,2.095,z,8.74,.21,.087,frame,0,tilt)
    box(-188.3,3.117,z,8.74,.069,.074,trim,0,tilt)
    glass.box(-188.3,y+2.62,z,8.69,.85,.029,'#68899c',0,tilt)
    for(let i=0;i<=5;i++)box(-184.57-1.51*i,.54+.86*i,z,.051,1,.05,trim)
  }
  for(let i=0;i<22;i++)
    box(-188.3,3.93,-107.96-i*.216,19.6,.17,.072,i%7===1?'#fff6da':'#a9774d')
  for(const x of [-183.3,-188.7,-194.1]){
    box(x,1.97,-108.75,.33,3.94,.33,pale)
    box(x,2.82,-108.02,4.65,.043,.105,'#fff6da')
  }
  for(const x of [-183.64,-190.24,-196.84]) {
    const z=north(x)+.64
    box(x,2.07,z,.28,4.14,.325,timber)
    box(x+.71,2.07,z,.216,4.39,.26,timber,0,-.331)
  }
  bay(westGlass,corner+.98,westGlass,corner)
  bay(westGlass,corner+3.38,westGlass,corner+.98,true)
  const width = (corner+3.38+85.53)/18
  for(let i=0;i<18;i++)
    bay(westGlass,-85.53+i*width,westGlass,-85.53+(i+1)*width)

  // Return the concrete at the core instead of boxing in the overhang.
  const white = '#f4f2eb'
  const tip = north(-167.33)
  box(eastWall,1.7,(southReturn+tip)/2,.12,4.7,southReturn-tip,white)
  box(coreX,1.7,(tip-113.135)/2,coreWidth+.12,4.7,Math.abs(tip+113.135)+.12,white)
  box(coreX,1.7,southReturn,coreWidth+.12,4.7,.12,white)
  for(const [x,z] of seating) table(b,x,ground(x,z),z)
  wilsonSteps(b,y)
  resnickLettering(b)
  for (let [x, z, w, d] of [
    [-201, -116.55, 18, 1.65],
    [-188, -115.9, 6, 1.61],
    // Stay inside the north planter, leaving clearance for the leaf tips.
    [-162.48, -114.55, 4.56, 1.62],
    [-166, -68, 3, 2.1],
  ])
    grasses(b, ground, x, z, w, d, 95)
}

// The Wilson end of the screen, cut back where the north corner leans.
function prowEnd(b, y) {
  const x = -215.56,
    south = -85.5,
    first = north(prow.west),
    edge = (v) => first + prow.lean * v
  const sheet = (X, lo, hi, color) =>
    b.quad([X, y + lo, edge(lo)], [X, y + lo, south], [X, y + hi, south], [X, y + hi, edge(hi)], color)
  for (let j = 1; j < 4; j++) {
    sheet(x - 0.04, j * 4.36 + 0.02, j * 4.36 + 4.32, '#527483')
    sheet(x - 0.1, j * 4.36, j * 4.36 + 0.13, frame)
  }
  for (let z = first + 1.41; z < south; z += 1.41) {
    const top = Math.min(17.45, (z - first) / prow.lean)
    if (top > 4.4) b.box(x - 0.134, y + (4.3 + top) / 2, z, 0.147, top - 4.3, 0.079, frame)
  }
  // The silver arris of the leaning corner.
  const rise = 17.55
  b.box(x - 0.14, y + rise / 2, edge(rise / 2), 0.34, Math.hypot(rise, prow.lean * rise), 0.26, trim, 0, 0, Math.atan(prow.lean))
}

// The blades turn onto Wilson. They fan from nearly upright at the leaning
// corner to slack farther south, and a few cross them low on the prow. Only
// the prow carries them to the ground. Slopes are estimates.
function prowFins(b, y, start) {
  const x = -215.6,
    south = -85.5,
    door = -111.8
  // Heights at which a blade base - q h keeps inside every limit.
  function blade(base, q, top) {
    for (const [lo, hi, foot] of [[-Infinity, door, 0.16], [door, south, 4.33]]) {
      let a = foot, end = top
      // Each limit reads c + m h >= 0: both sides of the bay, then the corner.
      for (const [c, m] of [[base - lo, -q], [hi - base, q], [base - start, -q - prow.lean]]) {
        if (!Number.isFinite(c)) continue
        if (m > 1e-6) a = Math.max(a, -c / m)
        else if (m < -1e-6) end = Math.min(end, -c / m)
        else if (c < 0) end = a
      }
      if (end - a < 0.3) continue
      const pt = (h, d, w = 0) => [x - d, y + h, base - q * h + w]
      const face = q > 0 ? 0.55 : 0.49
      b.quad(pt(a, 0.14), pt(end, 0.14), pt(end, face), pt(a, face), '#a7b3b7')
      b.quad(pt(a, face), pt(end, face), pt(end, face, 0.16), pt(a, face, 0.16), '#f3f6f4')
    }
  }
  for (let base = start; base < south + 9; base += 1.05) {
    const t = Math.min(1, Math.max(0, (base - start) / 18))
    blade(base, 0.1 + 0.42 * t, 17.49)
  }
  for (let i = 0; i < 4; i++) blade(start + 0.15 + 0.9 * i, -0.4, 6.6 - 0.5 * i)
}


// Seven estimated risers from the motor court to the west lobby.
export function wilsonSteps(b,y){
  const stone='#cec6b9', foot=2.28, rise=y-foot
  b.tread(-217.08,y-.74,-110.1,3.1,1.48,5.2,stone)
  for(let i=0;i<7;i++){
    const flare=Math.max(0,3-i)*.51
    b.tread(-223.18+.7*i,foot+rise*(i+1)/7-.78,-110.1-flare/2,.705,1.56,5.2+flare,stone)
  }
  for(const z of [-112.58,-110.1,-107.62]){
    for(const t of [0,.5,1]) b.cyl(-223.53+4.9*t,foot+.55+rise*t,z,.03,1.1,trim)
    b.box(-221.08,foot+1.1+rise/2,z,Math.hypot(4.9,rise),.061,.061,trim,0,Math.atan2(rise,4.9))
  }
  for(let i=0;i<36;i++){
    const u=-4.5+i*.25
    const [x,z]=wilsonRim(u), [X,Z]=wilsonRim(u+.25)
    b.box((x+X)/2,2.43,(z+Z)/2,.27,1.5,.41,stone,Math.atan2(z-Z,X-x))
    const soil=(s,r)=>{const [a,c]=wilsonRim(s,r);return [a,3.13,c]}
    b.quad(soil(u,9.4),soil(u+.25,9.4),soil(u+.25,7.4),soil(u,7.4),'#685539')
    if(i%3===0){
      const [a,c]=wilsonRim(u+.35,8.45)
      grasses(b,()=>3.13,a,c,.8,.8,12)
    }
  }
}
