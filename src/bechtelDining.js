import { northMulch, northPoles } from './northCourt'
import { courtGallery } from './courtGallery'
import { westPlan } from './northLevels'
import { gateTrees, pavilion, pavilionTables, chairAt, fromCampus, wings, bikeHoops, beams, sideDoors, sidePosts, westPosts,
  gardenFurniture, northLink, eastLink, louvres, hiddenBay, westStair, courtPlanters, courtLamps, westApron, courtTrees } from './pavilionPlan'
// The pavilion faces west along local -Z. North (+X) overlooks the student
// courtyard. The south patio faces Moore Walk. The window and door rhythms
// follow Caltech Dining's Setup A and the Bruce Damonte courtyard views.
// Room scale, furnishings, planting and the view across the lawn are estimates.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { roomKit, painted } from './roomKit'
import { sides, pool } from './roomDetails'
import { table } from './roomFurniture'
import { southView, southWalk, porchSoffit } from './pavilionOutlook'
import { mooreTrees, residenceTrees, annenbergTrees } from './mooreWalk'
import { courtBays } from './mooreBays'
import { northFront, northWindows, stairDoors } from './northFacade'
import { northStair } from './northResidence'
import { leafGeometry } from './grove'

const pi = Math.PI,
  frame = '#303134',
  oak = '#c58953'

// Bend one thin seat shell and copy it around all the tables. The
// wire sleds share the same metal batch as the handles and mullions.
function diningChair() {
  const seat = new T.BoxGeometry(0.47, 0.023, 0.45, 4, 1, 2)
  const back = new T.BoxGeometry(0.47, 0.278, 0.024, 4, 2, 1)
  for (const part of [seat, back]) {
    const p = part.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const edge = (x / 0.235) ** 2
      if (part === seat)
        p.setXYZ(i, x * (1 - 1.4 * z * z), 0.444 + y + edge * 0.022, z * (1 - 0.068 * edge))
      else
        p.setXYZ(
          i,
          x * (1 - 4 * y * y),
          0.72 + y * (1 - 0.13 * edge),
          z - 0.223 - 0.109 * y + 0.049 * edge,
        )
    }
    part.computeVertexNormals()
  }
  return mergeGeometries([seat, back])
}

function diningSets(k) {
  const shell = k.profile('Dining chair', 'matte', diningChair())
  for (const [x, z] of pavilionTables) {
    table(k, x, z, 1.75, 1.75, 0.76, '#f8f5ef', true)
    for (let i = 0; i < 6; i++) {
      const [u, v, yaw] = chairAt(x, z, i)
      const chair = k.fixture(u, v, yaw)
      chair.solid(0, 0, 0.49, 0.49)
      shell(u, 0, v, '#282e35', yaw)
      for (const s of sides) {
        const leg = (y, z, h, d, pitch) =>
          chair.box(s * 0.181, y, z, 0.016, h, d, '#a49c91', 'metal', 0, pitch)
        leg(0.232, 0.174, 0.458, 0.016, -0.16)
        leg(0.315, -0.21, 0.63, 0.016, 0.083)
        leg(0.012, -0.012, 0.016, 0.46, 0)
      }
      k.seats.push({ x: u, z: v, y: 1.19, yaw: pi - yaw })
    }
  }
}

// Specular images of the fixed lights in the three glazed walls. The
// drawing is in metres and uses the same endpoints as the strips overhead.
// Project it from the camera so the highlights slide as a visitor turns,
// with a single sampler on each original pane and no extra render pass.
function pendantGlass({ w, d, h }, runs) {
  const map = painted(320, 448, (c, width, height) => {
    c.scale(width / (2 * w), height / (2 * d))
    c.translate(w, d)
    c.fillStyle = '#28221f'
    c.fillRect(-w, -d, w * 2, d * 2)
    c.fillStyle = '#7e533d'
    for (let i = -17; i <= 17; i++) c.fillRect(i * .414 - .04, -d, .08, 2 * d)
    c.fillStyle = '#946443'
    for (const z of beams) c.fillRect(-w, z - .14, 2 * w, .28)
    c.strokeStyle = '#fff7da'
    c.lineWidth = .083
    c.beginPath()
    for (const [x, z, u, v] of runs) {
      c.moveTo(x, z)
      c.lineTo(u, v)
    }
    c.stroke()
  })
  function project(shader) {
    const io = 'varying vec3 hallPoint, hallNormal;\n'
    shader.vertexShader = io + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       hallPoint=(modelMatrix*vec4(position,1.)).xyz;
       hallNormal=normalize(modelMatrix[2].xyz);`,
    )
    shader.fragmentShader = io + shader.fragmentShader.replace(
      '#include <map_fragment>',
      `vec3 sight=normalize(hallPoint-cameraPosition);
       vec3 reflected=reflect(sight,hallNormal);
       float height=${(h - .911).toFixed(3)}-hallPoint.y;
       vec2 lampUV=(hallPoint.xz+reflected.xz*height/max(reflected.y,.01)) /
         vec2(${(2 * w).toFixed(2)},${(-2 * d).toFixed(2)})+.5;
       vec2 edge=abs(lampUV-.5);
       float visible=smoothstep(0.,.32,height)*smoothstep(.01,.04,reflected.y)*
         (1.-smoothstep(.43,.5,max(edge.x,edge.y)));
       vec3 light=texture2D(map,lampUV).rgb*visible;
       float grazing=pow(1.-clamp(abs(dot(sight,hallNormal)),0.,1.),3.);
       float daylight=diffuseColor.r;
       vec3 tint=vec3(.29,.437,.505)*daylight;
       diffuseColor=vec4(tint*(1.-.74*visible)+light*.83,
         .066+.22*grazing+light.r*(.36-.21*daylight));`,
    )
  }
  return { map, project }
}

function enclosure(k, runs) {
  const { w, h, d } = k
  const { map, project } = pendantGlass(k, runs)
  function glazing(f, width, height, posts, pairs) {
    const pane = f.panel(0, height / 2, 0, width, height, map)
    pane.material.onBeforeCompile = project
    Object.assign(pane.material, { transparent: true, alphaTest: 0, depthWrite: false })
    k.dayPanes.push(pane)
    for (const x of posts) f.box(x, height / 2, 0, 0.063, height, 0.134, frame, 'metal')
    for (const y of [0.044, height - 0.032]) f.box(0, y, 0, width, 0.068, 0.114, frame)
    if (height > 3) f.box(0, 2.892, 0, width, 0.068, 0.11, frame, 'metal')
    for (const u of pairs) {
      f.box(u, 1.45, 0, 0.089, 2.9, 0.12, frame, 'metal')
      for (const s of sides) {
        f.box(u + s * 0.13, 1.12, 0.079, 0.032, 0.455, 0.037, '#aba6a0', 'metal')
        for (const y of [0.91, 1.33])
          f.box(u + s * 0.13, y, 0.038, 0.032, 0.032, 0.088, '#aba6a0', 'metal')
        f.box(u + s * 0.83, 2.8, 0.06, 0.39, 0.12, 0.082, frame)
      }
    }
  }
  const west = k.fixture(0, -d, 0)
  glazing(west, 8.32, 2.9, westPosts, [0])
  west.box(0, 3.26, 0.12, 8.37, 0.32, 0.073, '#392b21')
  for (const s of sides) {
    const f = k.fixture(s * w, 0, (-s * pi) / 2)
    glazing(f, d * 2, 3.86, sidePosts, sideDoors)
    f.box(0, 4.23, 0, d * 2, 0.78, 0.33, oak, 'wood')
    if (s < 0) porchSoffit(k)
    else f.box(0, 3.9, -0.94, d * 2, 0.123, 1.92, '#af743f', 'wood')
    for (const x of beams) {
      f.box(x, 1.93, 0.094, 0.184, 3.86, 0.178, frame, 'metal')
      f.box(x, 3.95, 0.18, 0.29, 0.27, 0.16, frame)
    }
    // The Facilities B30 view faces the opposite, dark end. Retain the
    // simulator's central east threshold in front of the serving backdrop.
    const panels = k.fixture(0, s * d, s > 0 ? pi : 0)
    const span = s < 0 ? 4.16 : 5.55
    if (s > 0) {
      panels.box(0, 1.55, 0, 7.12, 3.1, 0.098, '#1c1d20')
      panels.box(0, 3.12, 0.065, 11.2, 0.152, 0.157, frame)
      for (const sign of sides) panels.box(sign * 4.55, 1.55, 0.038, 2, 3.1, 0.123, oak, 'wood')
    }
    const timber = ['#b78052', '#cf9865', '#bc8554', '#d1a06d', '#c5946a']
    for (const [left, right, base] of [
      [-w, -span, 0],
      [-span, span, s < 0 ? 2.9 : 3.1],
      [span, w, 0],
    ]) {
      const count = Math.round((right - left) / 0.29),
        width = (right - left) / count
      for (let i = 0; i < count; i++)
        panels.box(
          left + (i + 0.5) * width,
          (base + h) / 2,
          0,
          width,
          h - base,
          0.16,
          timber[Math.floor(k.random() * timber.length)],
          'wood',
        )
    }
  }
}

// The pendant runs branch at their joints rather than following the beams.
function ceiling({ box, w, h, d }) {
  box(0, h - 0.036, 0, 2 * w, 0.086, 2 * d, '#292725')
  for (let i = -17; i <= 17; i++) box(i * 0.414, h - 0.138, 0, 0.067, 0.176, 2 * d, '#d99d66', 'wood')
  for (const z of beams) box(0, h - 0.505, z, 2 * w, 0.652, 0.275, oak, 'wood')

  const y = h - 0.861
  const runs = []
  function arm(x, z, u, v) {
    runs.push([x, z, u, v])
    const angle = Math.atan2(u - x, v - z),
      length = Math.hypot(u - x, v - z)
    box((x + u) / 2, y, (z + v) / 2, 0.082, 0.092, length + 0.025, '#33302d', 'metal', angle)
    box((x + u) / 2, y - 0.05, (z + v) / 2, 0.062, 0.014, length + 0.018, '#fff4da', 'light', angle)
  }
  for (const z of [-7.5, -2.5, 2.5, 7.5]) {
    const side = z > 0 ? 1 : -1
    const joints = [-5, -3, -1, 1, 3, 5]
    for (const [i, x] of joints.entries()) {
      const a = side * (i % 2 ? -1 : 1)
      const v = z + a * 0.55
      box(x, (h + y) / 2, v, 0.011, h - y, 0.011, '#6c6253', 'metal')
      if (i) arm(x - 2, z - a * 0.55, x, v)
      arm(x, v, x, v + a * 0.88)
      if (Math.abs(x) === 5) arm(x, v, x * 1.31, z - a * 0.34)
    }
  }
  return runs
}

const trees = [
  // Match the tree rows visible from the walk on each side of the glass.
  ...[
    ...courtTrees,
    [75, -305, 6], [92, -309, 9], ...gateTrees,
    // Three established trunks in the outdoor scene predate the new row.
    [84.73,-252.56,12.96], [30.06,-256.05,12.94], [29.31,-252.79,9.02],
    ...mooreTrees, ...residenceTrees, ...annenbergTrees.slice(0,6),
  ].map(([x, z, h, spread]) => [...fromCampus(x, z), h, spread]),
  [10, -18, 5.9],
  [-5.6, -19.2, 6.7],
]

// A small room-local canopy atlas. Keep the outdoor world and its shadow
// map out of the view, including during the polished floor's second pass.
function planting(k) {
  const { random } = k
  const map = painted(128, 128, (c) => {
    const colors = ['#4d5e44', '#637a51', '#83945e', '#9ba772', '#b8bf92']
    for (let i = 0; i < 550; i++) {
      const a = random() * 2 * pi,
        r = 55 * Math.sqrt(random())
      const x = 64 + r * Math.cos(a),
        y = 64 + r * Math.sin(a)
      c.fillStyle = colors[Math.floor(random() * 3 + (128 - y) / 64)]
      c.beginPath()
      c.ellipse(x, y, 1.4 + random() * 1.9, 2 + random() * 5.7, random() - 0.5, 0, 2 * pi)
      c.fill()
    }
  })
  const leaves = new T.MeshLambertMaterial({
    map,
    alphaTest: 0.36,
    side: T.DoubleSide,
    vertexColors: true,
  })
  const canopy = new T.InstancedMesh(leafGeometry(3, random), leaves, trees.length)
  const obj = new T.Object3D()
  for (const [i, [x, z, h, spread = .86]] of trees.entries()) {
    k.box(x, h * 0.28, z, 0.138, h * 0.56, 0.138, '#7c6951')
    for (const s of sides)
      k.box(x + s * 0.31, h * 0.46, z, 0.083, 1.8, 0.083, '#7b6955', 'matte', 0, 0, -s * 0.41)
    obj.position.set(x, 0, z)
    obj.rotation.y = random() * pi
    obj.scale.set(h * spread, h, h * spread)
    obj.updateMatrix()
    canopy.setMatrixAt(i, obj.matrix)
  }
  return canopy
}

function paving(k) {
  // Six pixels per metre. Contacts belong to the view only, never to
  // the indoor motion survey.
  const map = painted(768, 768, (c) => {
    c.scale(6, 6)
    c.translate(72, 54)
    c.fillStyle = '#a3b777'
    c.fillRect(-72, -54, 128, 128)
    c.fillStyle = '#ccb69e'
    c.fillRect(-15.5, -22, 31, 39)
    c.fillStyle = '#ede4db'
    c.fillRect(-11.6, -16, 24.2, 29)
    c.fillRect(-18, -17.6, 29, 2.1)
    c.fillRect(11.4, -23, 1.7, 38)
    c.fillRect(25.7, -27, 5, 52)
    c.fillStyle = '#5b5f693b'
    c.fillRect(-10.3, -12.4, 19.8, 25.4)
    c.fillStyle = '#928c806e'
    for (let i = -10; i <= 10; i++) {
      c.fillRect(-11.6, 1.44 * i - 1.6, 24.2, 0.052)
      c.fillRect(1.16 * i, -16, 0.052, 29)
    }
    c.save()
    const [ox, oz] = fromCampus(0, 0)
    c.translate(ox, oz)
    c.rotate(pi/2 + pavilion.angle)
    westApron(c)
    northMulch(c)
    southWalk(c)
    for (const [x,z] of bikeHoops) pool(c, x, z, .34, .81, '#37261b91')
    for (const [x,z] of courtPlanters) pool(c, x, z, 1.93, 1.48, '#37261bad')
    pool(c, 50.14, -289.16, 6.4, 1.73, '#392f2689')
    c.restore()
    gardenFurniture(() => {}, (x, z, w, d) => pool(c, x, z, w * .92, d * .95, '#37261b94'))
    for (const [x, z, h] of trees) {
      pool(c, x, z, 1.25, 1.25, '#433628b2')
      pool(c, x + 1.2, z - 1, h * 0.58, h * 0.42, '#31403e68')
    }
  })
  return k.panel(-8, -0.025, 10, 128, 128, map, 0, -pi / 2).material
}

function patio(k) {
  gardenFurniture(k.box)
  for (const [x,z] of courtPlanters) {
    const f = k.fixture(...fromCampus(x,z), -pi/2 - pavilion.angle)
    f.box(0, .235, 0, 2.3, .48, 1.67, '#a99e89')
    f.box(0, .484, 0, 2.17, .04, 1.5, '#676b41')
  }
  for (const [x,z] of northPoles) {
    const [u,v] = fromCampus(x,z)
    k.box(u, 2.14, v, .118, 4.28, .118, frame)
    k.box(u, 4.235, v, .488, .085, .488, '#ffedc3', 'light')
    k.box(u, 4.337, v, .734, .14, .734, frame)
  }
  for (const [x,z] of courtLamps) {
    const [u,v] = fromCampus(x,z)
    k.box(u, .36, v, .168, .72, .168, frame)
    k.box(u, .716, v, .171, .138, .171, '#ffdcaa', 'light')
  }
  for (const point of bikeHoops) {
    const rack = k.fixture(...fromCampus(...point), -pi / 2 - pavilion.angle)
    for (const s of sides) rack.box(0, .344, s * .586, .045, .68, .045, '#343537')
    rack.box(0, .7, 0, .047, .049, 1.22, '#343537')
  }
}

// A simplified, bounded view of the two- and three-level residence wings.
function wing(f, width, levels, X, Z, face) {
  const bays = Math.round(width / 3.69), height = levels * 3.67
  f.box(0, height / 2 - .1, 0, width, height + .2, 1.2, '#b8b1a5')
  const columns = northFront(X, face)
  if (columns) {
    f.box(0, height-.09, .737, width, .383, .491, '#dedbd0')
    northWindows(f.box, X, columns, true)
  } else f.box(0, height, .6, width, .16, .26, '#66625b')
  f.box(0, .24, .608, width, .48, .052, '#918779')
  for (let floor = 0; floor < levels; floor++) {
    f.box(0, floor * 3.67 + .1, .612, width, .026, .045, '#736d5e')
    for (let i = 0; i < bays; i++) {
      const x = ((i + .5) / bays - .5) * width
      if (hiddenBay(X, Z, face, floor, x)) continue
      const study = i === Math.floor(bays / 2) && width > 20 && face % 2 === 0
      if (!study && bays > 7 && i % 7 === 0) continue
      const w = study ? width / bays : 1.78, h = study ? 3.52 : 2.36
      const y = floor * 3.67 + (study ? .11 : .81) + h / 2
      const lit = (floor + 3 * i) % 7 === 1
      const pane = ['#517383', '#315565', '#415c6b', '#374449'][(i + floor) % 4]
      f.box(x, y, .648, w, h, .13, frame)
      f.box(x, y, .731, w - .16, h - .15, .041, lit ? '#ffce94' : pane, lit ? 'light' : 'matte')
      f.box(x, y, .775, .056, h, .085, frame)
      f.box(x, y + h * .25, .766, w, .055, .11, frame)
      f.box(x, y - h / 2, .801, w + .09, .077, .46, frame)
      for (let j = 0; j < (study ? 10 : 3); j++)
        f.box(x, y + h / 2 - .09 - j * .146, .85, w, .039, .29, study ? '#ab683c' : frame)
    }
  }
}

function courtyard(k) {
  // Use separate batches so the background does not expand the room's
  // light field. The room's normal disposal pass owns all these resources.
  const court = roomKit(814)
  const turn = pi / 2 + pavilion.angle
  for (const [x, z, w, d, levels, faces] of wings) {
    for (const face of faces) {
      // Only the faces towards the hall can be seen through the glazing.
      const yaw = face * pi / 2
      const dx = Math.sin(yaw), dz = Math.cos(yaw)
      if ((pavilion.x - x) * dx + (pavilion.z - z) * dz < (face % 2 ? w : d) * .5) continue
      if (x === 45.8 && face === 2) {
        court.fixture(...fromCampus(x,westPlan.back+.6), yaw-turn)
          .box(0,3.57,0,w,7.54,1.2,'#b8b1a5')
        const gap = westPlan.back - (z-d/2)
        court.fixture(...fromCampus(x,westPlan.back-gap/2), yaw-turn)
          .box(0,7.165,0,w,.35,gap,'#b8b1a5')
        continue
      }
      const inset = x===45.8 && face===1 ? westPlan.back-(z-d/2) : 0
      const centre = fromCampus(x + dx * (w * .5 - .6), z + dz * (d * .5 - .6)+inset/2)
      wing(court.fixture(...centre, yaw - turn), face % 2 ? d-inset : w, levels, x, z, face)
    }
  }
  function screen(x, z, X, Z, levels, draw = louvres) {
    const centre = fromCampus((x + X) / 2, (z + Z) / 2)
    const f = court.fixture(...centre, Math.atan2(z - Z, X - x) - turn)
    draw(f.box, Math.hypot(X - x, Z - z), levels)
  }
  screen(...northLink.slice(0, 4), northLink[8], stairDoors)
  screen(eastLink[6], eastLink[7], eastLink[4], eastLink[5], eastLink[8])
  courtBays(court.fixture(...fromCampus(35.6,0),pi/2-turn).box,true)
  const west = (x, y, z, w, h, d, tint, slope = 0) => {
    const [u, v] = fromCampus(x, z)
    court.box(u, y, v, w, h, d, tint, 'matte', -turn, 0, slope)
  }
  westStair(west)
  courtGallery(west,undefined,undefined,true)
  northStair((x, y, z, w, h, d, tint, pitch = 0) => {
    const [u, v] = fromCampus(x, z)
    court.box(u, y, v, w, h, d, tint, 'matte', -turn, pitch, 0)
  })
  southView(court)
  patio(court)
  const canopy = planting(court)
  k.assembly.add(canopy)
  const ground = paving(k)
  const materials = court.finish(k.assembly)
  const wingLight = materials.find((m) => m.name === 'light')
  const concrete = materials.find((m) => m.name === 'matte')
  return (day) => {
    k.scene.background.setRGB(0.018 + day * 0.48, 0.03 + day * 0.68, 0.062 + day * 0.82)
    ground.color.setScalar(0.11 + day * 0.94)
    concrete.color.setScalar(0.15 + day * 1.16)
    canopy.material.color.setScalar(0.17 + day * 1.68)
    wingLight.color.setScalar(0.84 - day * 0.44)
  }
}

export function bechtel(k) {
  const runs = ceiling(k)
  enclosure(k, runs)
  diningSets(k)
  return { spawn: { x: 0, z: 8.72, pitch: 0.077 }, light: courtyard(k) }
}
