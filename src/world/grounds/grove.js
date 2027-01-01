import { tintOlive } from './oliveLight'
import { limb, oliveCards, olivePaths, oliveSpray, oliveTips, oliveTrunks, oliveVariant } from './oliveShape'
import * as T from 'three'
import { uvFinish, mappedLighting } from '../../materials/finishMaps'
import { needles, redwoodLimb } from './redwood'
import { haze } from '../../materials/detail'
import { lampGlow } from '../../engine/lighting'
import { chaseLeaves } from '../../engine/crownView'
import { air } from '../../engine/weather'

export { oliveTips, oliveTrunks, oliveVariant }

const { sin, cos, PI } = Math
function sheet(size) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  return canvas.getContext('2d')
}

// A spray is built from a branching skeleton, with groups of sun and shade
// leaves on the terminal twigs. Its silhouette also cuts out the shadow.
export function spray(kind, random, olive) {
  const c = sheet(512)
  if (olive) return oliveSpray(c, random)
  const pigment = [
    [
      '#263527',
      '#364629',
      '#526633',
      '#667e39',
      '#859c44',
      '#a0ad57',
      '#c3c775',
    ],
    [],
    [
      '#393335',
      '#495533',
      '#596534',
      '#635082',
      '#896da7',
      '#a689c6',
      '#cdb5ed',
    ],
    [
      '#29352c',
      '#3c4e34',
      '#516541',
      '#66784e',
      '#809461',
      '#9aac72',
      '#b9b988',
    ],
    [
      '#35402a',
      '#556136',
      '#717331',
      '#898543',
      '#999047',
      '#ae934a',
      '#d8b968',
    ],
    ['#183825', '#224530', '#335e32', '#447134', '#638738', '#85a441', '#b6c65b'],
  ][kind]
  function twig(x, y, t, size, depth) {
    const X = x + size * sin(t),
      Y = y - size * cos(t)
    c.lineWidth = 0.55 + depth * depth * 0.22
    c.strokeStyle = depth > 2 ? '#544534' : '#645630'
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(X, Y)
    c.stroke()
    if (depth) {
      for (let side of [-1, 0, 1])
        twig(
          X,
          Y,
          t + side * (0.36 + random() * 0.62) + random() * 0.45 - 0.23,
          size * (0.56 + random() * 0.31),
          depth - 1,
        )
    } else {
      if (X < 33 || X > 479 || Y < 36 || Y > 482) return
      const tint = random() * 2.5 + (260 - Y) / 90
      for (let i = 0; i < 36; i++) {
        const a = random() * 6.28,
          r = Math.sqrt(random()) * 29,
          u = X + cos(a) * r,
          v = Y + sin(a) * r
        const tone = Math.min(
          6,
          Math.max(
            0,
            Math.floor(1.7 + tint + (Y - v) / 16 + 3.1 * random() - 1.65),
          ),
        )
        c.fillStyle = pigment[tone]
        c.beginPath()
        c.ellipse(
          u,
          v,
          2.8 + random() * 5.5,
          1.6 + random() * 2.4,
          t + a * 0.53,
          0,
          6.29,
        )
        c.fill()
      }
    }
  }
  for (let i = -2; i <= 2; i++) twig(256, 488, i * 0.415, 69 + random() * 30, 4)
  return c.canvas
}
function frond(random) {
  const c = sheet(256)
  for (let s of [-1, 1]) {
    for (let j = 0; j < 86; j++) {
      const y = 249 - j * 2.8,
        width = sin(PI * (0.045 + j / 91)) ** 0.58 * (75 + random() * 39),
        v = 22 + random() * 33,
        x = 128 + s * width
      c.fillStyle = [
        '#394b24',
        '#4e672d',
        '#708236',
        '#819244',
        '#a1a15a',
        '#4e622c',
      ][Math.floor(random() * 6)]
      c.beginPath()
      c.moveTo(128, y + 4)
      c.quadraticCurveTo(
        128 + s * width * 0.69,
        y - v * 0.7,
        x,
        y - v + random() * 16,
      )
      c.quadraticCurveTo(128 + s * width * 0.75, y - v * 0.78, 128, y - 0.5)
      c.fill()
    }
  }
  c.fillStyle = '#8e8850'
  c.fillRect(126, 0, 4, 256)
  return c.canvas
}
function crown(kind, rand, fan, forked) {
  const mature = forked === 'olive'
  const map = new T.CanvasTexture(kind === 1 ? frond(rand) : forked==='redwood'?needles(sheet(512),rand):spray(kind, rand, mature))
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 2
  const material = new T.MeshPhongMaterial({
    ...uvFinish('leaf', .0014),
    specular: 0x393d2e, shininess: 23,
    map,
    // Sparse olive leaves would vanish from the smaller mips at the usual cut.
    alphaTest: forked==='redwood' ? .416 : mature ? .27 : .35,
    side: T.DoubleSide,
    vertexColors: true,
  })
  material.onBeforeCompile = (s) => {
    haze(s)
    lampGlow(s)
    chaseLeaves(s)
    s.uniforms.airTime = air.airTime
    s.uniforms.wind = air.wind
    s.vertexShader = 'uniform float airTime; uniform vec2 wind;\n' + s.vertexShader.replace(
      '#include <begin_vertex>', `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        // Only the sprays move. Transform the same world breeze back into
        // each tree's rotated local axes so the canopy bends together.
        mat3 tree=mat3(instanceMatrix);
        vec3 root=instanceMatrix[3].xyz;
        float nearby=1.-smoothstep(45.,126.,distance(root,cameraPosition));
        if(nearby>0. && dot(wind,wind)>.01){
          float phase=airTime*1.56-dot(root.xz,vec2(.142,-.05));
          float ripple=.65*sin(phase)+.23*sin(phase*1.81+position.z*8.);
          float lift=smoothstep(.2,1.,position.y)*nearby;
          vec3 gust=vec3(wind.x,0.,wind.y)*(.005+.0046*ripple)*lift;
          vec3 offset=gust*tree;
          transformed+=offset*length(tree[1])/vec3(dot(tree[0],tree[0]),dot(tree[1],tree[1]),dot(tree[2],tree[2]));
        }
      #endif`)
    // An olive card seen edge on would draw as a dark blade. Let it go.
    if (mature) s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `
      vec3 card=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
      diffuseColor.a*=smoothstep(.06,.4,abs(dot(card,normalize(vViewPosition))));
      #include <alphatest_fragment>`)
    // Give each spray a rounded normal field and partial back-lighting.
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\n normal*=faceDirection;',
      )
      .replace(
        '#include <opaque_fragment>',
        `
     outgoingLight += reflectedLight.indirectDiffuse * vec3(.12,.135,.07);
     #include <opaque_fragment>`,
      )
  }
  const geometry = leafGeometry(kind, rand, fan, forked)
  if (mature && kind === 3) tintOlive(geometry)
  return { geometry, material }
}

export function leafGeometry(kind, rand, fan = false, forked = false) {
  const mature = forked === 'olive'
  const pos = [],
    uv = [],
    norm = [],
    rgb = []
  const tan = new T.Vector3()
  const uv6 = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 0],
    [1, 1],
    [0, 1],
  ]
  if(forked==='redwood'){
    for(let i=0;i<=73;i++){
      const {x,y,z,lift,width,f,tx,tz,lean}=redwoodLimb(i)
      // Cross the main branch with a shorter, drooping secondary spray
      // so that the crown still has depth looking up from the path.
      for(let j=0;j<2;j++){
        const tilt=j?1.27+lean*.69:.57*lean
        for(let k=0;k<2;k++)for(const [u,t] of uv6){
          const v=(t+k)/2
          const side=(u-.5)*width*(j?.77:1)
          const travel=j?v*.817+.109:v
          const shift=side*cos(tilt)+width*lean*travel*travel*.14
          const px=travel*x+tz*shift
          const pz=travel*z-tx*shift
          const dip=width*v*((1-v)*.257+(j?.253:0))
          pos.push(px,y+travel*lift+side*sin(tilt)-dip,pz)
          uv.push(u,v)
          tan.set(px,.082+.102*v,pz).normalize()
          norm.push(tan.x,tan.y,tan.z)
          const tint=.592+.185*f+.215*v+.071*lean
          rgb.push(.941*tint,tint,.987*tint)
        }
      }
    }
  }else if(mature){
    for(const [X,Y,Z,w,h,heading,tilt,hangs] of oliveCards(rand)){
      for(const [u,v] of uv6){
        // A hanging spray keeps its stem at the top and swings out below it.
        const across=(u-.5)*w, along=(v-.5)*h
        const out=along*sin(tilt), up=along*cos(tilt)*(hangs?-1:1)
        const x=X+across*cos(heading)+out*sin(heading), y=Y+up,
          z=Z-across*sin(heading)+out*cos(heading)
        pos.push(x,y,z)
        uv.push(u,v)
        tan.set(x,y-.6,z).normalize()
        norm.push(tan.x,tan.y,tan.z)
        const k=.99+.9*(Y-.55)+(hangs?1-v:v)*.27
        rgb.push(k*.97,k,k*.99)
      }
    }
  }else if(forked==='cypress'){
    // Layer short upright sprays around a narrow, tapered core.
    for(let i=0;i<65;i++){
      const a=i*2.4, f=i/64, y=.134+.799*f,
        r=(.035-.032*f*f)*(.9+rand()*.19),
        w=(.119-.087*f*f)*(.84+rand()*.23)
      for(const [u,v] of uv6){
        const side=(u-.5)*w, d=r+v*.007,
          x=side*cos(a)+d*sin(a), z=d*cos(a)-side*sin(a)
        pos.push(x,y+(v-.5)*(.238-.109*f),z)
        uv.push(u,v)
        tan.set(x,.004+v*.012,z).normalize()
        norm.push(tan.x,tan.y,tan.z)
        const k=.456+.123*f+.112*v
        rgb.push(k*.713,k,k*.942)
      }
    }
  }else if (forked) {
    // The Mall crowns grow upward in distinct tufts around the ends of
    // each fork. Close the top with inclined sprays, with air below.
    for (let i = 0; i < 55; i++) {
      const j = i % 5,
        a = j * 2.4 + 0.37,
        t = i * 2.733,
        end = mallStems[j * 3 + 3][1],
        upper = i >= 40,
        tilt = upper ? 0.42 + rand() * 0.83 : 0.145 + rand() * 0.739,
        radius = (i < 25 ? 0.114 : 0.087) + rand() * 0.033,
        breadth = 0.262 + rand() * 0.123,
        height = (upper ? 0.244 : 0.324) + rand() * 0.125,
        X = end[0] + radius * sin(t),
        Z = end[2] + radius * cos(t),
        Y = (i < 25 ? .52 : upper ? 0.779 : 0.671) + 0.043 * sin(a) + rand() * 0.071,
        orientation = t + rand() * 0.56
      for (const [u, v] of uv6) {
        const dx = (u - 0.5) * breadth,
          dz = (v - 0.38) * height * sin(tilt)
        const x = X + dx * cos(orientation) + dz * sin(orientation),
          y = Y + (v - 0.38) * height * cos(tilt),
          z = Z - dx * sin(orientation) + dz * cos(orientation)
        pos.push(x, y, z)
        uv.push(u, v)
        tan.set(x, y - 0.592, z).normalize()
        norm.push(tan.x, tan.y, tan.z)
        const k = 0.691 + 1.31 * (Y - 0.5) + v * 0.33
        rgb.push(k * 0.924, k, k * 1.075)
      }
    }
  } else if (kind !== 1) {
    // Outward inclined sprays and a second upper tier close holes from overhead.
    for (let i = 0; i < 28; i++) {
      const a = i * 2.4,
        r = i < 13 ? 0.218 : i < 22 ? 0.165 : 0.066
      const Y = (i < 13 ? 0.54 : i < 22 ? 0.68 : 0.775) + rand() * 0.1
      const t = a + rand() * 1.6 - 0.8,
        tilt = i % 4 === 0 ? 1.38 : 0.16 + rand() * 0.95
      const w = 0.41 + rand() * 0.12,
        h = 0.36 + rand() * 0.13
      for (const [u, v] of uv6) {
        const dx = (u - 0.5) * w,
          dz = (v - 0.37) * h * sin(tilt)
        const x = r * sin(a) + dx * cos(t) + dz * sin(t),
          z = r * cos(a) - dx * sin(t) + dz * cos(t),
          y = Y + (v - 0.37) * h * cos(tilt)
        pos.push(x, y, z)
        uv.push(u, v)
        tan.set(x, y - 0.59, z).normalize()
        norm.push(tan.x, tan.y, tan.z)
        const k = 0.52 + (Y - 0.5) * 1.42 + v * 0.29
        rgb.push(k, k, k)
      }
    }
  } else {
    for (let i = 0; i < 33; i++) {
      const t = i * 2.4,
        skirt = fan && i < 9,
        height = i / 32,
        r = skirt ? 0.116 : 0.07 + 0.195 * sin(0.28 + height * PI * 0.88) + rand() * 0.04,
        up = skirt ? 0.026 : 0.08 + 0.12 * height,
        d = 0.285 + 0.035 * rand() - 0.042 * height
      for (let j = 0; j < 5; j++) {
        for (const [u, v] of uv6) {
          const q = (j + v) / 5,
            w = (u - 0.5) * (0.053 + 0.038 * sin(height * PI))
          pos.push(
            sin(t) * r * q + cos(t) * w,
            1 + q * (up * 2 - d * q),
            cos(t) * r * q - sin(t) * w,
          )
          uv.push(u, q)
          tan.set(sin(t) * (d * q - up), r * 0.5, cos(t) * (d * q - up)).normalize()
          norm.push(...tan.toArray())
          const k = height * 0.52 + 0.74
          if (skirt) rgb.push(1.15, 0.63, 0.41)
          else rgb.push(k, k, k * (i < 5 ? 0.47 : 1))
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  for (const [name, list] of Object.entries({
    position: pos,
    normal: norm,
    color: rgb,
    uv,
  }))
    g.setAttribute(name, new T.Float32BufferAttribute(list, name === 'uv' ? 2 : 3))
  return g
}

// Tapering forks grow from the trunk to the centre of each leaf cluster.
// A palm has no broadleaf fork. Reuse the rendered taper up to the
// crown when fitting contacts to an inclined shaft.
export const palmShaft = [
  [[0, -0.04, 0], [0.006, 0.33, -0.004], 0.024, 0.013, '#877764'],
  [[0.006, 0.33, -0.004], [0, 1, 0], 0.013, 0.0105, '#8e826e'],
]
const trunkSegments = [
  [[0, -0.04, 0], [0.009, 0.084, 0.001], 0.036, 0.021],
  [[0.009, 0.084, 0.001], [-0.013, 0.3, 0.007], 0.023, 0.019],
  [[-0.013, 0.3, 0.007], [0.02, 0.56, -0.014], 0.02, 0.012],
  [[0.02, 0.55, -0.014], [-0.018, 0.87, 0], 0.012, 0.003],
]

// Tilting a stack of separate open cylinders leaves daylight around
// each bend. Share the rim between sections, even at the flared root.
function continuousTrunk(b, segments, n, color) {
  const angles = Array.from({length:n}, (_,i) => i * 2 * PI / n)
  const ring = ([x,y,z], r) => angles.map(a => [x + r * sin(a), y, z + r * cos(a)])
  let bottom = ring(segments[0][0], segments[0][2])
  for (const [, end, , radius, tone = color] of segments) {
    const top = ring(end, radius)
    for (let i=0; i<n; i++) {
      const next = (i+1) % n
      b.quad(bottom[i], bottom[next], top[next], top[i], tone)
    }
    bottom = top
  }
}

// Forked trunks meet the soil in a single fluted flare. The thin outer
// edges are buried, even on the downhill side of a planting bed.
function rootFlare(b, [a, end, r, R], mature) {
  const tone = mature ? ['#615446','#7d6956'] : ['#817768','#8e8374']
  const n = 20
  function point(i) {
    const t = (i % n) * 2 * PI / n
    // Five rounded buttresses, each over four points of the rim.
    const lobe = (.5 + .5 * cos(5*t)) * (.88 + .12 * sin(2*t+.7))
    const at = (x,y,z,h) => [x+sin(t)*h, y, z+cos(t)*h]
    return [
      at(...a, r + .006 + .018 * lobe),
      at(0,.009 + .006*lobe,0, r * .91 + .005*lobe),
      at(...end, R * (1 + .04 * sin(3*t+.7)))
    ]
  }
  let last=point(0)
  for (let i=1; i<=n; i++) {
    const next=point(i)
    for (const j of [0,1]) b.quad(last[j],next[j],next[j+1],last[j+1],tone[i%2])
    if (!(i%2)) b.quad(point(i-2)[2],last[2],next[2],end,tone[0])
    last=next
  }
}

// Keep the original tile and transform order. Each instance consumes a
// fixed sequence of random values, including the one for its collision radius.
// Split a tile only when its trunk geometry changes.
export function treeBatches(trees, matches) {
  const tiles = new Map()
  for (const [x, z, type, h, lean, pitch, forked = false, spread] of trees) {
    if (!matches(x, z, type)) continue
    const key = Math.floor(x / 160) + ',' + Math.floor(z / 160)
    if (!tiles.has(key)) tiles.set(key, [])
    const tile = tiles.get(key)
    const variant = forked === 'olive' ? oliveVariant(x, z) : 0
    const run = tile.at(-1)
    if (run?.forked !== forked || run.variant !== variant) tile.push({ forked, variant, list: [] })
    tile.at(-1).list.push([x, z, h, lean, pitch, spread])
  }
  return Array.from(tiles.values()).flat()
}

// Low, splayed forks in the planting beds along the two long fronts.
// Share the limb axes with collision tests so the opening stays clear.
export const mallStems = [[[0, -0.024, 0], [0, 0.055, 0], 0.042, 0.035]]
for (let i = 0; i < 5; i++) {
  const t = i * 2.4 + 0.37
  const point = (r, y, delta) => [sin(t + delta) * r, y, cos(t + delta) * r]
  const root = point(0.021, 0.017 + 0.007 * i, 0)
  const knee = point(0.067, 0.15 + 0.038 * sin(12.3 * i), 0.163)
  const elbow = point(0.139 + 0.026 * sin(i * 3.91), 0.357 + 0.063 * cos(i * 2.31), -0.093)
  const crown = point(0.205 + 0.054 * sin(i * 4.4), 0.651 + 0.095 * cos(i * 2.1), 0.058)
  mallStems.push(
    [root, knee, 0.021, 0.017],
    [knee, elbow, 0.017, 0.012],
    [elbow, crown, 0.012, 0.0044],
  )
}

// The first olive shape, for checks which need only one.
export const oliveStems = oliveTrunks[0]

// For leaning trunks and forked specimens use the same bends as the mesh,
// expanding each slice by half its horizontal travel so no gaps can open.
export function leaningTrunk(contacts, tree, segments = trunkSegments) {
  const radius = Math.max(tree.scale.x, tree.scale.z)
  const center = new T.Vector3()
  for (const [a, z, r, R] of segments) {
    const start = new T.Vector3(...a).applyMatrix4(tree.matrix)
    const end = new T.Vector3(...z).applyMatrix4(tree.matrix)
    const travel = Math.hypot(start.x - end.x, start.z - end.z)
    const count = Math.max(1, Math.ceil(travel / 0.21))
    const step = (end.y - start.y) / count
    for (let i = 0; i < count; i++) {
      center.lerpVectors(start, end, (i + 0.5) / count)
      const width = radius * T.MathUtils.lerp(r, R, i / count) + travel / (count * 2)
      contacts.circle(center.x, center.z, width, center.y - step / 2, center.y + step / 2)
    }
  }
}

// The bole and limbs of one olive, with a few fine shoots into the crown.
function oliveStem(b, variant, stem) {
  const paths = olivePaths[variant], [bole, ...limbs] = paths
  const tones = ['#655a4c','#7a6c5d','#6d6153']
  const [foot, foothill] = bole
  rootFlare(b, [foot.slice(0,3), foothill.slice(0,3), foot[3], foothill[3]], true)
  // Start inside the flare so that the two rims never leave a slot.
  const low = foot.map((v, i) => v + (foothill[i] - v) * .72)
  const top = limb(b, [low, ...bole.slice(1)], 12, tones, .09)
  const [x, y, z] = bole.at(-1)
  for (let j = 0; j < top.length; j += 2)
    b.quad(top[j], top[j+1], top[(j+2) % top.length], [x, y+.014, z], tones[0])
  for (const path of limbs) limb(b, path, path[0][3] > .019 ? 8 : 6, tones, .055)
  b.twigStart = b.count
  for (const [i, tip] of oliveTips.entries()) {
    const path = limbs.find(p => p.at(-1).slice(0,3).every((v, k) => v === tip[k]))
    const from = path.at(-2).slice(0,3)
    for (let j = 0; j < 3; j++) {
      const a = i * 1.7 + j * 2.1
      const base = from.map((v, k) => v + (tip[k] - v) * (.35 + .25 * j))
      stem(base, [tip[0] + .1*sin(a), tip[1] + .04*(j-1), tip[2] + .1*cos(a)],
        .0045, .0012, '#756a58', 3)
    }
  }
}

export function tree(b, kind, random, fan = false, forked = false, variant = 0) {
  const wood = kind === 3 ? '#695b4e' : kind === 4 ? '#98806a' : '#716252'
  function stem(a, z, r, R, c = wood, n = 5) {
    const A = new T.Vector3(...a),
      Z = new T.Vector3(...z),
      D = Z.clone().sub(A)
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), D.clone().normalize())
    const rot = new T.Euler().setFromQuaternion(q, 'YXZ')
    const g = new T.CylinderGeometry(R, r, 1, n, 1, true)
    b.shape(g, ...A.lerp(Z, 0.5).toArray(), 1, D.length(), 1, c, rot.y, rot.z, rot.x)
    g.dispose()
  }
  if(forked==='redwood'){
    // Flared fibrous bases and a clear trunk beneath the high boughs.
    const color='#684738'
    stem([0,-.054,0],[0,.034,0],.032,.0207,color,13)
    stem([0,.034,0],[0,.31,0],.0207,.0165,color,13)
    stem([0,.31,0],[0,.718,0],.0165,.0091,color,9)
    stem([0,.718,0],[0,.99,0],.0091,.0024,color,7)
    b.twigStart = b.count
    for(let i=0;i<72;i++){
      const {x,y,z,lift,f}=redwoodLimb(i)
      stem([0,y,0],[x*.638,y+lift*.638,z*.638],.0031-.00165*f,.00071,color,4)
    }
  }else if(forked==='cypress'){
    stem([0,-.04,0],[0,.81,0],.012,.003,wood,7)
    // Dense inner needles hold the column silhouette between sprays.
    stem([0,.063,0],[0,.51,0],.026,.031,'#253527',8)
    stem([0,.51,0],[0,.99,0],.031,.0022,'#2d3d2a',8)
  }else if (forked === 'olive') {
    oliveStem(b, variant, stem)
  }else if (forked) {
    rootFlare(b,mallStems[0],false)
    for (let i = 1; i < mallStems.length; i += 3) {
      // Each of the five limbs is one tube through its three sections.
      const [first, ...rest] = mallStems.slice(i, i + 3)
      const path = [[...first[0], first[2]], [...first[1], first[3]], ...rest.map(s => [...s[1], s[3]])]
      limb(b, path, 10, ['#817768','#8e8374','#8e8374'], .045)
    }
    b.twigStart = b.count
    for (let i = 0; i < 5; i++) {
      const [a, end] = mallStems[i * 3 + 3]
      for (let j = 0; j < 5; j++) {
        const t = i * 2.4 + j * 2.114
        const pos = a.map((x, k) => x + (end[k] - x) * (0.19 + j * 0.116))
        const split = [pos[0] + sin(t) * 0.092, pos[1] + 0.094, pos[2] + cos(t) * 0.085]
        stem(pos, split, 0.008 - 0.00073 * j, 0.0041, '#807766')
        for (const s of [-1, 1]) {
          const q = [split[0] + sin(t + s) * 0.067, split[1] + 0.13, split[2] + cos(t + s) * 0.055]
          stem(split, q, 0.0042, 0.0018, '#675947', 4)
        }
      }
    }
  } else if (fan) {
    stem([0, -0.04, 0], [0, 0.17, 0], 0.048, 0.034, '#655044', 12)
    stem([0, 0.17, 0], [0, 0.96, 0], 0.034, 0.03, '#574438', 12)
    stem([0, 0.86, 0], [0, 1, 0], 0.035, 0.018, '#503725', 12)
  } else if (kind === 1) {
    continuousTrunk(b, palmShaft, 12)
    stem([0, 0.89, 0], [0, 0.982, 0], 0.013, 0.026, '#625339', 10)
    stem([0, 0.973, 0], [0, 1.012, 0], 0.027, 0.01, '#554528', 10)
  } else {
    continuousTrunk(b, trunkSegments, 7, wood)
    b.twigStart = b.count
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4,
        y = 0.29 + i * 0.033
      const end = [0.114 * sin(a), y + 0.128, 0.114 * cos(a)]
      stem([-0.013 + 0.004 * i, y, 0.007 - 0.0025 * i], end, 0.014, 0.0095)
      for (const side of [-1, 1]) {
        const t = a + side * 0.45
        const e = [sin(t) * 0.21, y + 0.24 + 0.045 * sin(i * 123.7), cos(t) * 0.21]
        stem(end, e, 0.009, 0.0037, wood, 4)
      }
    }
  }

  // Weld the normals of broadleaf wood so that trunks read as round bark
  // rather than prisms. This adds no triangles.
  if (!fan && (forked === true || forked === 'olive' || (!forked && kind !== 1)))
    (b.curved ??= []).push([0, b.count])

  // Fruit shares the trunk and canopy transform, including wind-independent
  // variation in height, spread and rotation along Orange Walk.
  if (kind === 5) {
    const orange = new T.IcosahedronGeometry(1)
    for (let i = 0; i < 54; i++) {
      const a = i * 2.4,
        r = 0.22 + random() * 0.074
      const size = 0.011 + random() * 0.005
      b.shape(
        orange,
        sin(a) * r,
        0.49 + random() * 0.27,
        cos(a) * r,
        size,
        size,
        size,
        i % 3 ? '#ff870b' : '#ffad16',
      )
    }
    orange.dispose()
  }
  return crown(kind, random, fan, forked)
}

// A byte per vertex on each shared tree mesh. Leave the solid trunk
// and load-bearing forks intact, including the flared root skirt.
export function stemGeometry(batch) {
  const g = batch.mesh().geometry
  const twigs = new Uint8Array(g.attributes.position.count)
  if (batch.twigStart !== undefined) twigs.fill(1,batch.twigStart)
  g.setAttribute('twig',new T.BufferAttribute(twigs,1))
  return g
}

export function bark(s) {
  haze(s)
  lampGlow(s)
  chaseLeaves(s,true)
  mappedLighting(s, 'bark')
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>',
    'outgoingLight+=reflectedLight.directSpecular;\n#include <opaque_fragment>')
  s.vertexShader =
    'varying vec3 barkPoint;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nbarkPoint=position;',
    )
  s.fragmentShader =
    'varying vec3 barkPoint;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `
 #include <color_fragment>
 vec3 p=barkPoint;
 float n=fract(52.982*fract(dot(floor(vec2(p.x+p.z*.74,p.y*.35)*1700.),vec2(.06711,.005837))));
 // Fade the fine pattern below a screen pixel, especially in flight.
 float footprint=length(fwidth(p));
 float grain=1.-smoothstep(.00038,.0016,footprint);
 float split=sin(2881.*(p.x+p.z*.64)+sin(p.y*154.)*.61);
 float rind=sin(488.*(p.x-p.z*.87)+sin(p.y*93.)*1.9+sin(291.*p.z));
 float ring=sin(p.y*618.+cos(p.x*106.)*.74);
 float grooves=(.112*rind+.052*ring)*(1.-smoothstep(.002,.009,footprint));
 diffuseColor.rgb *= (.965+grain*(.29*(n-.5)+.145*split)+grooves)*(.61+.39*smoothstep(0.,.12,p.y));
 `,
    )
}
