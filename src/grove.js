import * as T from 'three'
import { haze } from './detail'

const { sin, cos, PI } = Math
function sheet(size) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  return canvas.getContext('2d')
}

// A spray is built from a branching skeleton, with groups of sun and shade
// leaves on the terminal twigs. Its silhouette also cuts out the shadow.
function spray(kind, random) {
  const c = sheet(512)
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
function crown(kind, rand, fan) {
  const map = new T.CanvasTexture(kind === 1 ? frond(rand) : spray(kind, rand))
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 2
  const material = new T.MeshLambertMaterial({
    map,
    alphaTest: 0.35,
    side: T.DoubleSide,
    vertexColors: true,
  })
  material.onBeforeCompile = (s) => {
    haze(s)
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
  if (kind !== 1) {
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
        skirt = fan && i<9,
        height = i / 32,
        r = skirt ? .116 : 0.07 + 0.195 * sin(0.28 + height * PI * 0.88) + rand() * 0.04,
        up = skirt ? .026 : 0.08 + 0.12 * height,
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
          tan
            .set(sin(t) * (d * q - up), r * 0.5, cos(t) * (d * q - up))
            .normalize()
          norm.push(...tan.toArray())
          const k = height * 0.52 + 0.74
          if(skirt) rgb.push(1.15,.63,.41)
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
    g.setAttribute(
      name,
      new T.Float32BufferAttribute(list, name === 'uv' ? 2 : 3),
    )
  return { geometry: g, material }
}

// Tapering forks grow from the trunk to the centre of each leaf cluster.
const trunkSegments = [
  [[0, -0.04, 0], [0.009, 0.084, 0.001], 0.036, 0.021, 9],
  [[0.009, 0.084, 0.001], [-0.013, 0.3, 0.007], 0.023, 0.019, 9],
  [[-0.013, 0.3, 0.007], [0.02, 0.56, -0.014], 0.02, 0.012, 7],
  [[0.02, 0.55, -0.014], [-0.018, 0.87, 0], 0.012, 0.003, 5],
]

// Only the leaning pines need depth slices. Use the same bends as the mesh,
// expanding each slice by half its horizontal travel so no gaps can open.
export function leaningTrunk(contacts, tree) {
  const radius = Math.max(tree.scale.x, tree.scale.z)
  const center = new T.Vector3()
  for (const [a, z, r, R] of trunkSegments) {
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

export function tree(b, kind, random, fan=false) {
  const wood = kind === 3 ? '#695b4e' : kind === 4 ? '#98806a' : '#716252'
  function stem(a, z, r, R, c = wood, n = 5) {
    const A = new T.Vector3(...a),
      Z = new T.Vector3(...z),
      D = Z.clone().sub(A)
    const q = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      D.clone().normalize(),
    )
    const rot = new T.Euler().setFromQuaternion(q, 'YXZ')
    const g = new T.CylinderGeometry(R, r, 1, n, 1, true)
    b.shape(
      g,
      ...A.lerp(Z, 0.5).toArray(),
      1,
      D.length(),
      1,
      c,
      rot.y,
      rot.z,
      rot.x,
    )
    g.dispose()
  }
  if (fan) {
    stem([0,-.04,0],[0,.17,0],.048,.034,'#655044',12)
    stem([0,.17,0],[0,.96,0],.034,.03,'#574438',12)
    stem([0,.86,0],[0,1,0],.035,.018,'#503725',12)
  } else if (kind === 1) {
    stem([0, -0.04, 0], [0.006, 0.33, -0.004], 0.024, 0.013, '#877764', 12)
    stem([0.006, 0.33, -0.004], [0, 1, 0], 0.013, 0.0105, '#8e826e', 12)
    stem([0, 0.89, 0], [0, 0.982, 0], 0.013, 0.026, '#625339', 10)
    stem([0, 0.973, 0], [0, 1.012, 0], 0.027, 0.01, '#554528', 10)
  } else {
    for(const [a,z,r,R,n] of trunkSegments) stem(a,z,r,R,wood,n)
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4,
        y = 0.29 + i * 0.033
      const end = [0.114 * sin(a), y + 0.128, 0.114 * cos(a)]
      stem([-0.013 + 0.004 * i, y, 0.007 - 0.0025 * i], end, 0.014, 0.0095)
      for (const side of [-1, 1]) {
        const t = a + side * 0.45
        const e = [
          sin(t) * 0.21,
          y + 0.24 + 0.045 * sin(i * 123.7),
          cos(t) * 0.21,
        ]
        stem(end, e, 0.009, 0.0037, wood, 4)
      }
    }
  }

  // Fruit shares the trunk and canopy transform, including wind-independent
  // variation in height, spread and rotation along Orange Walk.
  if (kind === 5) {
    const orange = new T.IcosahedronGeometry(1)
    for (let i = 0; i < 54; i++) {
      const a = i * 2.4, r = .22 + random() * .074
      const size = .011 + random() * .005
      b.shape(orange, sin(a) * r, .49 + random() * .27, cos(a) * r,
        size, size, size, i % 3 ? '#ff870b' : '#ffad16')
    }
    orange.dispose()
  }
  return crown(kind, random, fan)
}
export function bark(s) {
  haze(s)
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
 float split=sin(2881.*(p.x+p.z*.64)+sin(p.y*154.)*.61);
 float ring=sin(p.y*618.+cos(p.x*106.)*.74);
 diffuseColor.rgb *= (.86+.21*n+.083*split+.059*ring)*(.64+.36*smoothstep(0.,.12,p.y));
 `,
    )
}
