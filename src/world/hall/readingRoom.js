import { lookoutGlass, frostedFinish, lightGrid } from './lookout'
import * as T from 'three'
import { furniture } from './hallFurniture'
import { painted, roomKit } from '../../interiors/roomKit'
import { seating } from '../../gameplay/seating'
import { hallLifts as elevators } from './hallPlan'

const pi = Math.PI,
  ivory = '#ebe9de',
  paper = '#f5f3eb',
  graphite = '#333539'
const liftLane = (z) => elevators.some((center) => Math.abs(z - center) < 0.5)

function opening(x, y, w, h, r, path = new T.Path()) {
  const a = x - w / 2,
    b = x + w / 2,
    t = y + h
  path.moveTo(a + r, y)
  path.lineTo(b - r, y)
  path.quadraticCurveTo(b, y, b, y + r)
  path.lineTo(b, t - r)
  path.quadraticCurveTo(b, t, b - r, t)
  path.lineTo(a + r, t)
  path.quadraticCurveTo(a, t, a, t - r)
  path.lineTo(a, y + r)
  path.quadraticCurveTo(a, y, a + r, y)
  return path
}

// Three groups of five, just inside the existing external screens.
// A continuous wall with actual rounded openings keeps corners clean in motion.
function windows({ assembly, box, panel, profile }) {
  const glass = profile('Lookout pane', 'skyGlass', new T.PlaneGeometry(1.074, 2.129))
  // Black lettering on the north glass, beside the break in the carrels.
  panel(2.74, 1.29, -7.366, 0.86, 0.435, painted(432, 218, c => {
    c.fillStyle = '#1a2124'
    c.font = 'bold 95px Arial'
    c.fillText('the', 14, 92)
    c.fillText('Lookout', 14, 187)
  })).name = 'The Lookout'
  const wall = new T.Shape()
  wall.moveTo(-11, 0)
  wall.lineTo(-11, 3.2)
  wall.lineTo(11, 3.2)
  wall.lineTo(11, 0)
  wall.lineTo(-11, 0)
  const trims = []
  for (const group of [-1, 0, 1])
    for (let j = -2; j <= 2; j++) {
      const x = group * 7.24 + j * 1.37
      wall.holes.push(opening(x, 0.832, 1.114, 2.168, 0.178))
      const frame = opening(x, 0.824, 1.126, 2.184, 0.178, new T.Shape())
      frame.holes.push(opening(x, 0.859, 1.06, 2.113, 0.158))
      trims.push(frame)
    }
  function pier(shapes, d, color, offset) {
    const geometry = new T.ExtrudeGeometry(shapes, {
      depth: d,
      bevelEnabled: false,
      curveSegments: 6,
    })
    const material = new T.MeshLambertMaterial({ color })
    for (const sign of [-1, 1]) {
      const mesh = new T.Mesh(geometry, material)
      mesh.position.z = sign * (7.265 + offset)
      if (sign < 0) mesh.rotation.y = pi
      assembly.add(mesh)
    }
  }
  pier(wall, 0.188, ivory, 0)
  pier(trims, 0.069, '#2b3037', 0.042)
  for (const side of [-1, 1]) {
    const z = side * 7.265
    box(0, 0.816, z, 21.76, 0.035, 0.168, '#f7f5ed')
    box(0, 0.065, z, 21.933, 0.13, 0.082, '#59544e')
    for (const x of [-10.84, -3.62, 3.62, 10.84]) {
      box(x, 1.574, z, 0.293, 3.17, 0.503, ivory)
      box(x, 0.068, z, 0.302, 0.134, 0.538, '#67615d')
    }
    for (const group of [-1, 0, 1])
      for (let j = -2; j <= 2; j++) {
        const x = group * 7.24 + j * 1.37
        glass(x, 1.916, z + side * 0.132, '#ffffff', side < 0 ? 0 : pi)
        const blind =
          side > 0 ? [0, 0.23, 0.84, 0.31, 0.08, 0.56][Math.abs(j + group * 3 + 41) % 6] : 0.014
        if (blind > 0.02) {
          box(x, 2.976 - blind / 2, z - side * 0.069, 1.173, blind, 0.028, '#ded8c8')
          box(x, 2.976 - blind, z - side * 0.069, 1.18, 0.027, 0.042, '#a5a29c')
        }
      }
  }
}

function ceiling({ box, drum }) {
  box(0, 3.185, 0, 22.21, 0.108, 15.01, '#f4f4f4')
  // Keep the tile joints almost flush. Raised bars produce very dark bands
  // in the depth-based contact pass at grazing angles.
  for (let j = -18; j <= 18; j++) box(j * 0.61, 3.131, 0, 0.006, 0.001, 14.79, '#dadad8')
  for (let k = -6; k <= 6; k++) box(0, 3.131, k * 1.22, 21.99, 0.0014, 0.006, '#dadad8')
  for (let j = -5; j <= 5; j++) {
    const x = lightGrid.x * j
    for (let k = -3; k <= 3; k++) {
      const z = k * lightGrid.z
      if (Math.abs(x) < 3.9 && Math.abs(z) < 2.74) continue
      box(x, 3.113, z, 1.226, 0.046, 0.33, '#797874')
      box(x, lightGrid.y + 0.01, z, lightGrid.w, 0.019, lightGrid.d, '#fff4d9', 'light')
      for (const end of [-1, 1]) box(x + end * 0.598, 3.086, z, 0.03, 0.012, 0.28, '#515252')
    }
  }
  for (const x of [-8.53, -2.44, 1.22, 6.1, 9.15]) {
    for (const z of [-4.879, 4.879]) {
      drum(x, 3.102, z, 0.169, 0.06, 0.169, '#b4b1a9')
      drum(x, 3.069, z, 0.132, 0.017, 0.132, ivory)
      drum(x + 0.432, 3.102, z, 0.045, 0.044, 0.045, graphite)
    }
  }
}

function core({ box, panel, solid, drum }) {
  for (const side of [-1, 1]) {
    // The ends are solid in the interior views.
    box(side * 10.949, 1.564, 0, 0.18, 3.17, 14.801, ivory)
    box(side * 10.841, 0.067, 0, 0.074, 0.134, 14.293, '#625b54')
    box(0, 1.562, side * 2.644, 8.04, 3.159, 0.118, '#dededc')
    box(0, 0.065, side * 2.704, 8.039, 0.13, 0.049, '#605c56')
  }
  box(3.921, 1.56, 0, 0.126, 3.154, 5.223, ivory)
  box(-3.807, 1.56, 0, 0.28, 3.154, 5.223, '#b7b6ae')
  box(-10.919, 1.087, 0.147, 0.209, 2.248, 1.886, '#464949')
  for (const side of [-1, 1]) {
    const z = 0.147 + 0.441 * side
    box(-10.799, 1.072, z, 0.052, 2.144, 0.851, '#9c9b93')
    box(-10.761, 1.502, z, 0.026, 0.661, 0.331, '#66777a', 'metal')
    box(-10.716, 1, z, 0.076, 0.049, 0.691, '#afb3b0', 'metal')
  }
  for (const z of elevators) {
    box(-3.864, 1.11, z, 0.143, 2.251, 1.565, graphite)
    for (const side of [-1, 1]) {
      box(-3.96, 1.056, z + side * 0.349, 0.043, 2.109, 0.683, '#a7a8a6', 'metal')
      box(-4.003, 1.148, z + side * 0.731, 0.131, 2.296, 0.074, '#767b7e', 'metal')
      box(-4.007, 1.25, z + side * 0.831, 0.04, 0.498, 0.134, '#7f8283', 'metal')
    }
    box(-4.001, 2.249, z, 0.114, 0.129, 1.54, '#888a8a', 'metal')
    box(-4.006, 2.392, z, 0.036, 0.117, 0.326, '#282625')
    panel(
      -4.033,
      2.392,
      z,
      0.26,
      0.091,
      painted(144, 51, (c) => {
        c.fillStyle = '#302d29'
        c.fillRect(0, 0, 144, 51)
        c.fillStyle = '#ffb755'
        c.font = 'bold 41px monospace'
        c.fillText('9', 57, 41)
      }),
      -pi / 2,
    )
    const end = 1.69 * Math.sign(z)
    box(4.029, 1.092, end, 0.114, 2.18, 1.027, graphite)
    box(4.092, 1.052, end, 0.046, 2.098, 0.938, '#99816c')
    box(4.153, 0.914, end + 0.33, 0.098, 0.048, 0.188, '#b6b5b0', 'metal')
    box(4.143, 1.605, end, 0.053, 0.201, 0.218, '#31554e')
    drum(4.176, 1.637, end, 0.04, 0.013, 0.04, '#f4f2ee', 'matte', 0, 0, pi / 2)
    box(4.176, 1.58, end, 0.011, 0.064, 0.028, paper)
  }
  box(-4.008, 1.173, -0.057, 0.172, 2.394, 1.279, '#e0dfd7')
  box(-4.101, 1.142, -0.071, 0.03, 0.37, 0.163, '#a5a4a1', 'metal')
  drum(-4.13, 1.116, -0.075, 0.054, 0.032, 0.054, '#4d4d48', 'metal', 0, 0, pi / 2)
  // The enclosed resource room is shown from the common area only.
  box(-8.749, 1.576, 4.236, 4.32, 3.185, 0.126, '#e5e1d5')
  solid(-8.817, 5.81, 4.467, 3.331, false)
}

function carpet(kit) {
  const { random, contacts, scene } = kit
  const width = 22,
    depth = 14.9
  const map = painted(1408, 960, (c, w, h) => {
    const palette = ['#585755', '#5b5956', '#565553', '#535257', '#575658']
    const px = w / width,
      py = h / depth
    for (let i = 0; i < 37; i++)
      for (let j = 0; j < 25; j++) {
        const x = Math.round(i * 0.61 * px),
          y = Math.round(j * 0.61 * py)
        const lime = (i >= 13 && i <= 15 && j >= 7 && j <= 8) || (i === 22 && j === 18)
        const blue = i >= 24 && i <= 26 && j >= 18 && j <= 19
        c.fillStyle = lime
          ? '#a4a85d'
          : blue
            ? '#214691'
            : palette[Math.floor(random() * palette.length)]
        c.fillRect(x, y, 40, 41)
        if (blue || lime || random() < 0.14) continue
        for (let n = 0; n < 45; n++) {
          c.fillStyle =
            n % 17 === 0
              ? '#d9b85a21'
              : n % 13 === 0
                ? '#6f88b329'
                : n % 2
                  ? '#1f213e23'
                  : '#fffaec12'
          const v = random() * 39
          if ((i + j) % 2) c.fillRect(x + v, y, 0.646, 39)
          else c.fillRect(x, y + v, 39, 0.646)
        }
      }
    c.scale(px, py)
    c.translate(11, 7.45)
    c.shadowColor = '#1d1512'
    c.fillStyle = '#120e16'
    for (const [x, z, w, d, a] of contacts) {
      c.shadowBlur = 13
      c.globalAlpha = a * 0.66
      c.fillRect(x - w / 2, z - d / 2, w, d)
    }
  })
  const daylight = { value: 1 },
    sun = { value: new T.Vector3() }
  const material = new T.ShaderMaterial({
    uniforms: { floorMap: { value: map }, daylight, sun },
    vertexShader: `varying vec2 at;
      void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 at;
      uniform sampler2D floorMap;
      uniform float daylight;
      uniform vec3 sun;
      void main(){
        vec2 p=(at-.5)*vec2(22.,-14.9);
        float glow=exp(-.52*(7.45-abs(p.y)));
        vec3 base=texture2D(floorMap,at).rgb;
        vec3 c=base*(vec3(.65,.62,.57)+daylight*vec3(.22,.27,.36)*(1.+glow*1.83));
        float t=(sign(sun.z)*7.32-p.y)/max(.001,abs(sun.z))*sign(sun.z);
        float h=sun.y*t;
        float x=p.x+t*sun.x;
        float panel=abs(mod(x+3.62,7.24)-3.62);
        float bay=abs(mod(panel+.685,1.37)-.685);
        float lit=smoothstep(.84,.88,h)*(1.-smoothstep(2.84,2.95,h))*
          (1.-smoothstep(.49,.55,bay))*(1.-smoothstep(3.19,3.3,panel));
        c+=base*vec3(2.35,2.14,1.87)*lit*daylight*smoothstep(.04,.34,sun.y);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  })
  const surface = new T.Mesh(new T.PlaneGeometry(width, depth), material)
  surface.rotation.x = -pi / 2
  scene.add(surface)
  return {
    light(day, dir) {
      daylight.value = day
      sun.value.fromArray(dir)
    },
    dispose() {
      map.dispose()
    },
  }
}

export function readingRoom() {
  const daylight = { value: 1 }
  const kit = roomKit(3209, {
    finishes: { skyGlass: () => lookoutGlass(daylight), frost: frostedFinish },
  })
  const { scene, blocked, seats } = kit
  const cam = new T.PerspectiveCamera(68, 1, 0.035, 64)
  scene.background = new T.Color('#cfdaed')
  windows(kit)
  ceiling(kit)
  core(kit)
  furniture(kit)
  kit.finish(kit.assembly, [[0, 1.916, -7.265, 21.6, 2.13, 0], [2, 1.916, 7.265, 17.6, 2.13, pi]])
  const floor = carpet(kit)
  const bounce = new T.HemisphereLight(0xfffbf1, 0xe9d8c3, 1.24)
  const north = new T.DirectionalLight(0xe3edff, 1.76)
  const west = new T.DirectionalLight(0xfff4e0, 0.512)
  north.position.set(0, 4, -9)
  west.position.set(-4, 6, 3)
  scene.add(north, bounce, west)
  function occupied(x,z,y) {
    if (Math.abs(x) > 10.518 || Math.abs(z) > 6.977) return true
    if (x > -4.338 && x < 4.36 && Math.abs(z) < 2.961) return !(x <= -3.873 && liftLane(z))
    return blocked(x,z,y)
  }
  return {
    scene,
    cam,
    title: 'Caltech Hall · 9th floor',
    lookout: true,
    spawn: { x: -4.78, z: -1.65 },
    seating: seating(seats),
    leaveAt: ({ x, z }) => x > -4.28 && x < -3.85 && liftLane(z),
    blocked: (x,z) => occupied(x,z),
    blocksLabel: occupied,
    light(day, low, dir = [0, 1, 0]) {
      daylight.value = day
      kit.field.roomDay.value = day
      bounce.intensity = 1.383 + day * 0.28
      north.intensity = 0.09 + day * 1.066
      west.intensity = 0.581 + day * 0.225
      floor.light(day, dir)
    },
    dispose() {
      floor.dispose()
      kit.dispose()
    },
  }
}
