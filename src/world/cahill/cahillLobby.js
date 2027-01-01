import * as T from 'three'
import { campusView, windowModel } from '../../interiors/cafeView'
import { cahillEntry as entry, glassAt, cahillLanding, cahillEyeHeight } from './cahillPlan'
import { roomKit, painted, polishedFloor, warmRoom } from '../../interiors/roomKit'
import { seating } from '../../gameplay/seating'
import { lightWall, starPrints } from './cahillDisplay'
import { cahillStair, landingClear, landingStart, slot } from './cahillStair'

// The room is turned exactly 180° around the entrance. Positive local x
// points west. Use the same frame for outside views and the overhead walk.
const west = entry.door - entry.back,
  east = entry.door - entry.east,
  bend = entry.door - entry.kink
const edge = (x) => entry.glass - glassAt(entry.door - x)
const bays = [
  [east, bend, 2],
  [bend, -1.904, 7],
  [-1.904, 1.904, 4, true],
  [1.904, west, 2],
]
const ceiling = 3.64
const white = '#e7e6e0',
  matte = '#4c4d4d',
  trim = '#646662',
  alum = '#a6aaa5'
const origin = [entry.door, entry.floor + 0.041, entry.glass]
const drop = -9.02
// The recess by the back door and the top of the stair reach past the west wall
// and the screen of the outdoor model, which would then fill every window.
const viewWithin = [west - 0.39, entry.glass - entry.screen + 0.16]
const outline = [
  [west, edge(west)],
  [bend, edge(bend)],
  [east, edge(east)],
  [east, -4.57],
  [-3.19, -4.57],
  [-3.19, drop],
  [3.73, drop],
  [3.73, -7.87],
  [7.25, -7.87],
  [7.25, -1.01],
  [west, -1.01],
]
export function cahillWindows(world, cull, build, schedule) {
  // Bound each bay tightly. A single axis-aligned curtain box contains the
  // spawn, causing a second campus render even when facing the stairs.
  const through = campusView(world, cull, origin, [
    ...bays.flatMap(([l, r, n]) =>
      Array.from({ length: n }, (_, j) => {
        const a = l + ((r - l) * j) / n,
          b = l + ((r - l) * (j + 1)) / n
        return new T.Box3(
          new T.Vector3(a - 0.05, 0, Math.min(edge(a), edge(b)) - 0.055),
          new T.Vector3(b + 0.05, ceiling, Math.max(edge(a), edge(b)) + 0.055),
        )
      }),
    ),
    new T.Box3(new T.Vector3(east - 0.1, 0, -4.6), new T.Vector3(east + 0.1, ceiling, -0.9)),
  ], viewWithin)
  return { ...windowModel(world, origin, [-67, 231], build, schedule), through }
}
export function lobbyPlan(kit) {
  return {
    title: 'Cahill · Astronomy lobby',
    lookout: 'cahill',
    spawn: { x: 0, z: -1.47, yaw: 0 },
    maxStride: 0.076,
    eyeHeight: cahillEyeHeight,
    blocked(x, z) {
      if (x < east + 0.26 || x > 7 || !landingClear(x, z)) return true
      if (z > edge(x) - (Math.abs(x) < 1.715 ? 0.036 : 0.26)) return true
      if (x > west - 0.24 && z > -1.24) return true
      if ((z < -4.305 && x < -2.91) || (z < -7.59 && x > 3.45)) return true
      return kit.blocked(x, z)
    },
    // Offer the return view on the half landing. Leave free look alone
    // until the visitor explicitly chooses it.
    viewpoint({ x, z }, { yaw, pitch }) {
      if (z > landingStart) return
      const angle = Math.atan2(-0.42 - x, z + 9.17)
      if (Math.cos(yaw - angle) > 0.97 && Math.abs(pitch - 0.575) < 0.18) return
      return { label: 'Look up the atrium', yaw: angle, pitch: 0.575 }
    },
    exitTo({ x, z }) {
      if (Math.abs(x) < 1.715 && z > edge(x) - 0.243) return cahillLanding(x)
    },
    seating: seating(kit.seats),
  }
}

function lettering(text, width = 768, height = 128, bg, fg = '#414345') {
  return painted(width, height, (g, w, h) => {
    if (bg) {
      g.fillStyle = bg
      g.fillRect(0, 0, w, h)
    }
    g.fillStyle = fg
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const lines = text.split('\n')
    g.font = '500 ' + Math.round((h * 0.74) / lines.length) + 'px sans-serif'
    lines.forEach((line, i) => g.fillText(line, w * 0.5, (h * (i + 0.5)) / lines.length, w * 0.96))
  })
}
function storefront(kit) {
  const jamb = '#464a48'
  function section(x, z, X, Z, bays, door = false) {
    const len = Math.hypot(X - x, Z - z),
      w = len / bays,
      angle = Math.atan2(z - Z, X - x)
    const { box, drum } = kit.fixture(x, z, angle)
    for (let j = 0; j <= bays; j++) {
      const u = j * w
      if (!j || !door || j === bays) box(u, ceiling / 2, 0, 0.062, ceiling, 0.099, jamb, 'metal')
      if (j === bays) break
      const m = u + w / 2
      box(m, ceiling / 2, 0, w - 0.018, ceiling - 0.04, 0.018, '#91c5c4', 'glass')
      if (!door) continue
      const pull = m + (j % 2 === 0 ? 1 : -1) * (w / 2 - 0.118)
      for (const side of [-1, 1]) {
        box(m + side * (w / 2 - 0.027), 1.215, 0, 0.043, 2.43, 0.061, alum, 'metal')
        drum(pull, 1.125, 0.095 * side, 0.033, 0.497, 0.033, matte, 'metal')
      }
      for (const h of [0.905, 1.334]) box(pull, h, 0, 0.036, 0.034, 0.2, trim, 'metal')
      box(m, 0.082, 0, w, 0.151, 0.055, alum, 'metal')
      box(m, 2.39, 0, w, 0.078, 0.066, alum, 'metal')
      box(m, 2.534, 0, w - 0.03, 0.154, 0.121, '#bebfbb', 'metal')
      box(m, 2.27, 0, w * 0.255, 0.102, 0.028, '#d7e2dc', 'matte')
    }
    for (const y of [0.035, ceiling - 0.031, 3.024])
      box(len / 2, y, 0, len, 0.062, 0.105, jamb, 'metal')
    if (!door) box(len / 2, 1.107, 0, len, 0.041, 0.102, jamb, 'metal')
  }
  for (const [a, b, n, entrance] of bays) section(a, edge(a), b, edge(b), n, entrance)
  section(east, -4.57, east, edge(east), 2)
  // Long ash seat follows the glass with a break under the pairs of doors.
  for (const [a, b] of [
    [-13.46, -1.981],
    [2.008, 3.73],
  ]) {
    const length = (b - a) * Math.hypot(1, entry.slope)
    const angle = -Math.atan(entry.slope)
    const u = (a + b) / 2,
      v = edge(u) - 0.52
    const { box, solid } = kit.fixture(u, v, angle)
    solid(0, 0, length, 0.424, false)
    // Keep a soft penumbra under the raised bench. Reserve the darkest
    // contacts for its metal footplates, including at reduced quality.
    kit.contact(u, v, length, 0.424, 0.14, angle)
    for (let j = 0; j < 7; j++)
      box(0, 0.456, (j - 3) * 0.061, length, 0.055, 0.058, ['#d4a468', '#e2b678', '#deb171', '#d7a96b'][j % 4], 'wood')
    const count = Math.ceil(length / 2.09)
    for (let j = 0; j <= count; j++) {
      const x = length * 0.5 - 0.172 - (j * (length - 0.344)) / count
      kit.contact(u + x * Math.cos(angle), v - x * Math.sin(angle), 0.106, 0.222, 0.55, angle)
      box(x, 0.222, 0, 0.064, 0.424, 0.143, alum, 'metal')
      box(x, 0.013, 0, 0.093, 0.026, 0.205, trim, 'metal')
      box(x, 0.4, 0, 0.074, 0.052, 0.407, trim, 'metal')
    }
    for (let x = a + (a > 0 ? 0.861 : 0.5); x < b - 0.23; x += 1.12)
      kit.seats.push({ x, z: edge(x) - 0.594, y: 1.225, yaw: Math.atan(entry.slope), pitch: 0.127 })
  }
  kit.panel(
    0.15,
    2.805,
    edge(0.15) - 0.105,
    0.478,
    0.167,
    lettering('EXIT', 288, 112, '#17563c', '#e8fff4'),
    Math.PI - Math.atan(entry.slope),
  )
}

function service(kit) {
  const { box, drum, solid, panel } = kit
  function leaf(x, z, w = 1.04) {
    box(x, 1.495, z, w + 0.117, 2.995, 0.136, trim, 'metal')
    box(x, 1.462, z + 0.065, w, 2.864, 0.058, '#a5a49d')
    box(x, 2.3, z + 0.096, w, 0.019, 0.017, matte)
    box(x + w * 0.347, 1.128, z + 0.169, 0.026, 0.49, 0.034, trim, 'metal')
    for (const y of [0.91, 1.34])
      box(x + w * 0.347, y, z + 0.13, 0.031, 0.028, 0.076, trim, 'metal')
    box(x, 0.144, z + 0.103, w, 0.186, 0.021, alum, 'metal')
  }
  const z = -4.568
  box((east - 3.12) / 2, ceiling / 2, z - 0.093, -3.12 - east, ceiling, 0.174, white)
  box((east - 3.12) / 2, 0.08, z + 0.012, -3.12 - east, 0.152, 0.035, '#92918c', 'metal')
  leaf(-16.824, z + 0.039)
  leaf(-5.28, z + 0.039)
  box(-3.919, ceiling / 2, z + 0.114, 1.535, ceiling, 0.284, white)
  panel(-3.9, 2.395, z + 0.263, 1.19, 0.262, lettering('HAMEETMAN\nAUDITORIUM', 768, 210))
  panel(
    -3.97,
    1.373,
    z + 0.27,
    0.58,
    0.326,
    lettering('HAMEETMAN\nAUDITORIUM', 512, 288, '#946c41', '#292322'),
  )
  // Signed recess, two receptacles, narrow sideboard and folding table.
  for (const [i, x] of [-4.272, -3.648].entries()) {
    const green = '#347856'
    if (i) {
      drum(x, 0.444, -3.969, 0.437, 0.844, 0.437, alum, 'metal')
      drum(x, 0.822, -3.969, 0.447, 0.087, 0.447, green)
      drum(x, 0.934, -3.969, 0.389, 0.147, 0.389, trim, 'metal')
      drum(x, 1.013, -3.969, 0.225, 0.029, 0.225, '#181d20')
    } else {
      box(x, 0.434, -3.969, 0.474, 0.839, 0.43, '#294d40')
      box(x, 0.857, -3.969, 0.509, 0.044, 0.462, green)
      box(x, 0.891, -3.969, 0.366, 0.041, 0.3, '#28312e')
      panel(x, 0.49, -3.746, 0.361, 0.116, lettering('Recycle', 396, 106, null, '#dee8dd'))
    }
  }
  solid(-3.966, -3.97, 1.156, 0.528)
  box(-6.738, 0.502, -4.012, 1.46, 0.984, 0.522, '#5f5144')
  box(-6.738, 1.021, -4.012, 1.529, 0.058, 0.581, '#b7ad9e')
  box(-6.738, 0.54, -3.733, 1.32, 0.832, 0.051, '#393934')
  solid(-6.738, -4.012, 1.466, 0.576)
  box(-6.485, 1.321, -3.885, 0.034, 0.601, 0.036, matte)
  panel(
    -6.485,
    1.452,
    -3.703,
    1.071,
    0.406,
    lettering('HAMEETMAN\nAUDITORIUM', 640, 236, '#1c3549', '#ecf4f7'),
  )
  box(-8.656, 0.741, -3.91, 2.1, 0.053, 0.634, '#b8b4ac')
  solid(-8.656, -3.91, 2.1, 0.634)
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      box(
        -8.656 + 0.663 * i,
        0.371,
        -3.92 + 0.189 * j,
        0.026,
        0.737,
        0.026,
        matte,
        'metal',
        0,
        0,
        i * 0.339,
      )
  // Open stair approach and the short west recess.
  box(west - 0.073, ceiling / 2, -0.211, 0.146, ceiling, 1.752, white)
  box(6.297, ceiling / 2, -0.949, 1.97, ceiling, 0.156, white)
  box(7.325, ceiling / 2, -4.46, 0.15, ceiling, 6.96, white)
  box(5.56, ceiling / 2, -7.93, 3.746, ceiling, 0.128, white)
  for (const i of [-1, 1]) leaf(5.41 + i * 0.512, -7.845, 1)
  box(3.365, ceiling / 2, -5.685, 1.956, ceiling, 1.731, white)
  box(3.065, 0.985, -4.795, 1.142, 1.969, 0.109, '#a5a6a3', 'metal')
  solid(3.365, -5.685, 1.956, 1.731)
  box(-3.271, ceiling / 2, -6.86, 0.19, ceiling, 4.695, white)
  // A shallow ceiling beam over the stair opening.
  box(0.271, ceiling - 0.165, -5.023, 6.93, 0.326, 0.185, white)
}

function ceilingGrid(kit) {
  const { box, drum } = kit
  const high = ceiling
  // Grid of open metal squares. One repeated map for the fine mesh.
  const mesh = painted(128, 128, (g, w, h) => {
    g.fillStyle = '#474a47'
    g.fillRect(0, 0, w, h)
    for (let j = 0; j < 128; j += 8) {
      g.fillStyle = '#666b66'
      g.fillRect(j, 0, 1, h)
      g.fillRect(0, j, w, 1)
    }
  })
  mesh.wrapS = mesh.wrapT = T.RepeatWrapping
  const shape = new T.Shape(
    [
      [east, -4.57],
      [-3.12, -4.57],
      [-3.12, -5.12],
      [7.25, -5.12],
      [7.25, -1.01],
      [west, -1.01],
      [west, edge(west)],
      [bend, edge(bend)],
      [east, edge(east)],
    ].map(([x, z]) => new T.Vector2(x, z)),
  )
  const { left, right, front, rear } = slot
  shape.holes.push(
    new T.Path(
      [
        [left, front],
        [right, front],
        [right, rear],
        [left, rear],
      ].map(([x, z]) => new T.Vector2(x, z)),
    ),
  )
  const plane = new T.ShapeGeometry(shape)
  const { uv, position } = plane.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / 1.25, position.getY(i) / 1.25)
  const tile = new T.Mesh(plane, new T.MeshBasicMaterial({ map: mesh }))
  tile.position.set(0, high, 0)
  tile.rotation.x = Math.PI / 2
  kit.assembly.add(tile)
  box(5.332, high + 0.064, -6.611, 4.03, 0.133, 3.37, '#4d504f')
  for (let i = 0; i < 21; i++) {
    const x = -17.89 + i * 1.25,
      front = x > west ? -1.02 : edge(x)
    const rear = x < -3.12 ? -4.57 : -5.12
    const span = (a, b) => box(x, high - 0.02, (a + b) / 2, 0.027, 0.047, b - a, '#989b94', 'metal')
    if (x > slot.left + 0.01 && x < slot.right - 0.01) {
      span(rear, slot.rear)
      span(slot.front, front)
    } else span(rear, front)
  }
  for (let j = 0; j <= 4; j++) {
    const z = -4.57 + j * 1.25
    for (const [a, b] of bays) {
      const lo = edge(a),
        hi = edge(b)
      if (z > Math.max(lo, hi)) continue
      const cut = a + ((z - lo) * (b - a)) / (hi - lo)
      const left = z <= lo ? a : cut,
        right = z <= hi ? b : cut
      const span = (a, b) => {
        if (b > a) box((a + b) * 0.5, high - 0.018, z, b - a, 0.045, 0.029, '#939691', 'metal')
      }
      if (z > slot.rear + 0.01 && z < slot.front - 0.01) {
        span(left, Math.min(right, slot.left))
        span(Math.max(left, slot.right), right)
      } else span(left, right)
    }
  }
  for (let x = -16; x < 6; x += 3.75) {
    for (const z of [-3.27, -0.758]) {
      if (x > left - 0.24 && x < right + 0.24 && z >= rear - 0.24 && z <= front + 0.24) continue
      if (z === -0.758 && z > edge(x) - 0.4) continue
      box(x, high - 0.057, z, 0.458, 0.033, 0.457, '#e6e3d6', 'metal')
      box(x, high - 0.08, z, 0.373, 0.023, 0.373, '#fffaea', 'light')
    }
    if (x < -6) {
      box(x, high - 0.169, -2.07, 0.426, 0.245, 0.278, trim, 'metal')
      box(x, high - 0.286, -2.064, 0.451, 0.121, 0.377, '#363a3b')
      drum(x - 0.09, high - 0.286, -2.273, 0.106, 0.058, 0.106, '#7c9ba9', 'light', 0, Math.PI / 2)
    }
  }
}
const slab = {
  resolution: [1536, 768],
  reflectionSize: [448, 272],
  outline,
  color: '#706e68',
  roughness: 0.61,
  // A thin reflection along the polished landing follows the strip under
  // the basement rail. Keep the pool of warm light on the dry floor too.
  paint(g) {
    function pool(x, z, sx, sz, core, falloff) {
      g.save()
      g.translate(x, z)
      g.scale(sx, sz)
      const light = g.createRadialGradient(0, 0, 0, 0, 0, 1)
      light.addColorStop(0, core)
      light.addColorStop(0.39, falloff)
      light.addColorStop(1, '#ffedcb00')
      g.fillStyle = light
      g.fillRect(-1, -1, 2, 2)
      g.restore()
    }
    pool(-2.338, -8.97, 1.655, 2.115, '#ffdfadc4', '#eecda359')
    pool(-2.462, -8.773, 0.095, 0.923, '#fffeedee', '#ffecaf65')
    pool(3.565, -8.95, 0.84, 1.46, '#f8fcffc1', '#e8f3ff41')
  },
  light: `
   float sky=smoothstep(.56,1.,coord.y);
   vec3 lit=base*(.53+daylight*(.18+.38*sky))*vec3(1.,.99,.954);
   float reflection=.115+.246*fresnel*fresnel;
 `,
}
export function cahillLobby(stars) {
  const kit = roomKit(1216)
  const { scene, assembly: model, box } = kit
  const cam = new T.PerspectiveCamera(68, 1, 0.033, 65)
  storefront(kit)
  service(kit)
  ceilingGrid(kit)
  cahillStair(kit)
  const display = lightWall(kit, stars)
  starPrints(kit)
  box(0.01, 0.003, -0.511, 3.72, 0.006, 0.834, '#535452', 'matte', -Math.atan(entry.slope))
  for (let i = 0; i < 56; i++)
    box(
      -1.79 + i * 0.065,
      0.0085,
      -0.511 + (-1.79 + i * 0.065) * entry.slope,
      0.014,
      0.002,
      0.807,
      '#757671',
      'metal',
      -Math.atan(entry.slope),
    )
  kit.finish()
  const fill = lobbyLighting(model)
  const floor = polishedFloor(kit, -18.1, -9.05, 25.7, 9.78, slab)
  display.reflectOn(floor.dry)
  const sun = new T.DirectionalLight(0xfff4e6, 1)
  const sky = new T.HemisphereLight(0xf9fbff, 0xc1b8a7, 1.7)
  const ref = new T.PointLight(0xff9ca8, 7, 8, 1.4)
  ref.position.set(-10.12, 1.876, -3.91)
  const shaft = new T.PointLight(0xe0f0ff, 19, 13, 1.34)
  shaft.position.set(0.471, 6.94, -9.93)
  const warm = new T.PointLight(0xffcf83, 5.6, 5, 1.7)
  warm.position.set(-2.211, 0.744, -10.07)
  scene.background = new T.Color()
  scene.add(sun, sky, ref, shaft, warm)
  function light(day, low, dir = [0, 1, 0]) {
    floor.update(day, low, dir)
    sun.position.set(-0.74, 0.97, 0.56)
    sun.intensity = 0.42 + day * 0.42
    sky.intensity = 1.025 + day * 0.323
    shaft.intensity = 6 + day * 7.25
    scene.background.setRGB(0.028 + 0.651 * day, 0.036 + 0.729 * day, 0.045 + 0.812 * day)
    display.light(day)
  }
  light(1, false)
  return {
    ...lobbyPlan(kit),
    model,
    cam,
    scene,
    light,
    display,
    seats: kit.seats,
    warm: (renderer) => warmRoom(renderer, scene, cam, floor.mirror, { subject: model }),
    windowLight(day) {
      if (floor.dry.parent !== model) model.add(floor.dry)
      floor.update(day, true, [0, 1, 0])
      display.light(day)
      fill.value = 0.41 - day * 0.305
    },
    reset() {
      this.seating.stand()
      if (floor.dry.parent !== scene) scene.add(floor.dry)
      fill.value = 0
    },
    dispose: kit.dispose,
  }
}

// In the campus pass the room has no point lights. Preserve instance colors
// and the local shading of recessed folds under the exterior light rig.
function lobbyLighting(model) {
  const fill = { value: 0 }
  model.traverse(({ material: m }) => {
    if (!m?.emissive) return
    const glass = m.transparent
    m.customProgramCacheKey = () => (glass ? 'cahill-glass' : 'cahill-fill')
    const previous = m.onBeforeCompile
    m.onBeforeCompile = (shader) => {
      previous.call(m, shader)
      shader.uniforms.lobbyFill = fill
      shader.fragmentShader =
        'uniform float lobbyFill;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          glass
            ? `
        vec3 eye=normalize(vViewPosition);
        float edge=1.-clamp(dot(normal,eye),0.,1.);
        float grazing=edge*edge*edge;
        // The shallow angle catches cool light from the street and the
        // canopy. Only the steel jambs interrupt the transmitted image.
        float up=(vec4(reflect(-eye,normal),0.)*viewMatrix).y;
        vec3 tint=vec3(.018,.165,.138)*(.65+.42*smoothstep(-.2,.35,up));
        outgoingLight=outgoingLight*.126+tint;
        diffuseColor.a=.138+.39*grazing+lobbyFill*.22;
        #include <opaque_fragment>
       `
            : `
        float top=(vec4(normal,0.)*viewMatrix).y;
        vec3 fixture=mix(vec3(.88,.95,.9),vec3(1.21,1.21,1.08),max(0.,top));
        outgoingLight+=lobbyFill*diffuseColor.rgb*fixture;
        #include <opaque_fragment>
       `,
        )
    }
  })
  return fill
}
