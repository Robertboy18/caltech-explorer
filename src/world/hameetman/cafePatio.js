import { redSurround } from './marketDoor'
import * as T from 'three'
import { painted } from '../../interiors/roomKit'
import { cafeOrigin } from '../../interiors/cafeView'
import { terraceOutdoor, patioTrees, terrace } from './terrace'
import { pageWall } from '../houses/northShelters'
import { browneReturn } from '../browne/browneReturn'
import { browneTrees, browneWest } from '../browne/browne'
import { diningCourt, plazaGrade } from '../grounds/plazas'
import { hameetmanPassage, hameetmanShop, patioEntry } from './hameetman'
import { isBulb, windowGlow } from '../../engine/lighting'
import { contactShade } from '../../materials/contactShade'
import { leafGeometry, spray } from '../grounds/grove'
import { air } from '../../engine/weather'
import { clouds, skyOptions } from '../../engine/sky'

// Red Door looks east from a south-facing coordinate frame. Keep the same
// offsets for the window cameras, local scenery and actual furniture.
const [east, rise, south] = cafeOrigin(0)
const level = () => 0
const windowColors = new Set(['#435557', '#435457', '#40505a', '#38454a'])

// The room owns these batches, including their textures. No campus mesh
// changes parent, and leaving the neighbourhood can release the whole room.
function courtyardBatch(kit, group, datum = 0) {
  const positions = [],
    colors = [],
    indices = []
  const tint = new T.Color()
  return {
    box(x, y, z, w, h, d, color, yaw = 0, roll = 0, pitch = 0) {
      const lit = windowColors.has(color) && windowGlow(x, y, z, Math.max(w, d), h) > 0
      kit.box(
        east - x,
        y - rise - datum,
        south - z,
        w,
        h,
        d,
        color,
        isBulb(color) ? 'light' : lit ? 'window' : 'matte',
        yaw + Math.PI,
        pitch,
        roll,
      )
    },
    cyl(x, y, z, r, h, color) {
      kit.drum(east - x, y - rise - datum, south - z, 2 * r, h, 2 * r, color,
        isBulb(color) ? 'light' : 'matte')
    },
    quad(a, b, c, d, color) {
      const i = positions.length / 3
      indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
      tint.set(color)
      for (const [x, y, z] of [a, b, c, d]) {
        positions.push(east - x, y - rise - datum, south - z)
        colors.push(tint.r, tint.g, tint.b)
      }
    },
    finish() {
      const panels = new T.BufferGeometry()
      panels.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
      panels.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      panels.setIndex(indices)
      panels.computeVertexNormals()
      const material = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
      const mesh = new T.Mesh(panels, material)
      mesh.name = 'patio panels'
      group.add(mesh)
      return [material, ...kit.finish(group)]
    },
  }
}

// Page’s western return, the passage and the hedges remain recognizable across
// the court. Keep distant openings shallow and let the fog hide the rest.
function backdrop(b) {
  // Beyond the glazing each sightline ends on a wall, bed, or turf.
  b.box(134, -0.19, 32, 94, 0.24, 112, '#838556')
  b.box(127.7, 5.01, -33.56, 36, 10.08, 4, '#c7b7a6')
  b.box(98, 5.42, 10.4, 4, 11.95, 17.61, '#d9ceb3')
  b.box(99, 4.46, 64, 3, 10.83, 27, '#d6c8ae')
  b.box(182.84, 3.58, 29.63, 2, 7.71, 20.74, '#c59972')
  b.box(182.8, 7.51, 29.63, 2.51, 0.21, 21.28, '#996044')
  for (let j = 0; j < 6; j++)
    for (const h of [1.94, 5.19]) b.box(181.77, h, 21.61 + j * 3.2, 0.17, 1.63, 1.32, '#435457')
  for (let j = 0; j < 11; j++) b.box(112.6 + j * 2.85, 4.71, -31.54, 1.86, 3.42, 0.31, '#435557')
  redSurround(b.box)
  patioEntry(b, 0)
  b.box(168.12, 2.63, 48.8, 20.45, 6.84, 20.22, '#d3bfa6')
  b.box(168, 6.28, 48.8, 21.41, .46, 21.18, '#884f39')
  // Match Page's three pairs of windows and the breeze screen across
  // the walk. From the café the perforations are barely a pixel across.
  b.box(157.86,2.83,40.55,.14,4.74,.48,'#726653')
  for (const [z,w] of [[44.73,2.26],[48.77,2.26],[52.8,1.12]]) {
    for (const y of [.89,4.32]) {
      b.box(157.86,y,z,.15,1.76,w,'#777679')
      b.box(157.77,y,z,.046,1.39,w-.36,'#435457')
      if (w>2 && y>4) b.box(157.52,y-.44,z,.48,.43,.61,'#dfded7')
    }
  }
  // Upper wing over the open passage. The west side is the shop return.
  b.box(132.4, 7.36, 60.44, 33.4, 6.62, 14.88, '#f8f7f2')
  b.box(144.6, 7.23, 52.93, 1.81, 3.93, 0.25, '#476878')
  hameetmanShop(b, 0)
  hameetmanPassage(b, 0)
  for (const [x, z] of [
    [132.61, 17.83],
    [145.1, 26.43],
  ]) {
    b.cyl(x, 1.68, z, 0.059, 3.39, '#343435')
    b.box(x, 3.37, z, 0.47, 0.137, 0.47, '#fff2ca')
    b.cyl(x, 3.466, z, 0.27, 0.099, '#343435')
  }
}

// The northwest court is lower than Browne’s west porch. Sample its
// existing grade for the treads, planter, and table legs on both levels.
export function diningBackdrop(kit, group, base, shrubs) {
  const b = courtyardBatch(kit, group, base)
  const ground = (x, z) => plazaGrade(x, z, base)
  browneWest(b)
  b.fine = () => {}
  browneReturn(b)
  b.box(165.03,1.79,22.27,10.42,4.92,5.58,'#dac5aa')
  pageWall(b,true)
  b.box(164.22, 2.04, 10.1, 10.4, 4.23, 18.8, '#dfceb6')
  b.box(173.4, 3.02, 10.1, 13.4, 6.13, 19, '#c8b497')
  b.box(156.0675, -0.88, 12.62, 5.215, 1.7, 24.81, '#d4c9ab')
  b.box(151.46, -0.92, 12.185, 4, 1.05, 13.92, '#ad986c')
  b.tread = b.box
  // Replace dense clipped foliage with a few sprays in the same beds.
  let n = 0
  b.shape = (_g, x, y, z, w, h, d) => {
    if (n++ % 5 === 0) shrubs.push([x, z, y - base - 1.37 * h, 6 * w, 2.1 * h, 6 * d])
  }
  diningCourt(b, ground)
  return b.finish()
}

const trees = [
  ...patioTrees,
  ...browneTrees,
  [110, -4.1, 3, 11.42],
  [116.6, -12.2, 3, 10.92],
  [129.74, -18.82, 3, 10.18],
  [139.56, -10.84, 3, 11.81],
  [147.23, -8.51, 3, 9.38],
  [124, 14, 3, 10.1],
  [113.5, 7.2, 3, 10.3],
  [158.55, 29.08, 3, 2.92],
  [151.6, 45, 3, 8.9],
  [154.2, 56.2, 3, 9.78],
  [148.8, 71, 3, 10],
  [133.6, 77, 3, 11],
  [141.9, 79.5, 3, 8.9],
  [128, -1.2, 3, 8.8],
]

function grove(b, group, random, items) {
  const map = new T.CanvasTexture(spray(3, random))
  map.colorSpace = T.SRGBColorSpace
  const foliage = new T.MeshLambertMaterial({
    map,
    alphaTest: 0.35,
    side: T.DoubleSide,
    vertexColors: true,
  })
  // The crowns, including far hedges, all use the same leaf spray.
  for (const [x, z, , h] of trees) {
    const r = h * 0.78
    items.push([x, z, -0.1, r, h, r])
    b.cyl(x, h * 0.285, z, h * 0.016, h * 0.58, '#6c5c4e')
    for (let j = 0; j < 4; j++) {
      const a = j * 1.57 + x + z
      b.box(
        x + h * 0.083 * Math.sin(a),
        h * 0.456,
        z + h * 0.083 * Math.cos(a),
        h * 0.018,
        h * 0.322,
        h * 0.019,
        '#77675a',
        a,
        0,
        0.57,
      )
    }
  }
  for (const [x, z, dx, dz, n] of [
    [151.6, 25, 0.04, 1, 37],
    [135.64, 17.33, -1, -0.37, 12],
    [141, -2.5, -1, 0.03, 28],
    [152, 79.42, -1, 0, 31],
  ]) {
    b.box(
      x + (dx * (n - 1)) / 2,
      0.17,
      z + (dz * (n - 1)) / 2,
      1.18,
      0.49,
      n + 0.3,
      '#465537',
      Math.atan2(dx, dz),
    )
    for (let i = 0; i < n; i++) {
      const h = 1.08 + random() * 0.73
      items.push([x + i * dx, z + i * dz, -0.46, 2.7, h, 2.38])
    }
  }
  const crowns = new T.InstancedMesh(leafGeometry(3, random), foliage, items.length)
  const obj = new T.Object3D()
  items.forEach(([x, z, y, w, h, d], i) => {
    obj.position.set(east - x, y - rise, south - z)
    obj.rotation.y = random() * Math.PI * 2
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    crowns.setMatrixAt(i, obj.matrix)
  })
  crowns.name = 'patio foliage'
  group.add(crowns)
  return foliage
}
// Paint ground contacts once at 12 pixels per metre. Thin expansion joints
// need a separate filtered line so that they hold their width at grazing angles.
function paving(group, random) {
  const map = painted(576, 864, (c, w, h) => {
    c.fillStyle = '#c5bbab'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 8300; j++) {
      c.fillStyle = j % 2 ? '#604c3f16' : '#fff7e813'
      c.fillRect(random() * w, random() * h, 1 + random() * 2, 1 + random() * 2)
    }
    c.scale(12, 12)
    c.translate(-112, -4)
    c.fillStyle = '#788554'
    c.fillRect(112, 4, 24.2, 15.9)
    c.fillRect(150, 26, 10, 29)
    c.fillRect(112, 71.4, 48, 5)
    for (const [x, z, , h] of trees) contactShade(c, x, z, h * 0.49, h * 0.49, 0.41)
    terrace({
      table(x, z) {
        contactShade(c, x, z, 1.55, 1.55, 0.55)
      },
      chair(x, z) {
        contactShade(c, x, z, 0.5, 0.5, 0.56)
      },
      shade(x, z) {
        contactShade(c, x, z, 2.72, 2.72, 0.235)
      },
    })
    const shade = c.createLinearGradient(133, 0, 144, 0)
    shade.addColorStop(0, '#2b263a76')
    shade.addColorStop(1, '#28233600')
    c.fillStyle = shade
    c.fillRect(112, 25.5, 32, 42.4)
    c.fillStyle = '#29203367'
    c.fillRect(133.57, 53, 15.54, 14.88)
    for (const [x, z] of patioTrees) contactShade(c, x, z, 0.931, 0.931, 0.68)
  })
  const mat = new T.MeshBasicMaterial({ map })
  const glow = { value: 0 }
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { damp: air.damp, skylight: air.skylight, glow })
    s.fragmentShader =
      'uniform float damp,glow;uniform vec3 skylight;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec2 p=vec2(112.,76.)+vMapUv*vec2(48.,-72.);
      vec2 grid=(p-vec2(133.57,25.55))/2.34;
      vec2 a=max(fwidth(grid),vec2(.0001));
      vec2 line=(1.-smoothstep(vec2(.001),.003+a,abs(fract(grid+.5)-.5)))*min(.009/a,1.);
      float paved=step(19.9,p.y)*step(p.x,150.);
      diffuseColor.rgb*=1.-.5*paved*max(line.x,line.y);
      if(damp>0.){
        vec2 origin=vec2(130.2,30.93)-cameraPosition.xz;
        float gloss=smoothstep(2.,14.,distance(origin,p));
        diffuseColor.rgb=mix(diffuseColor.rgb,skylight*(.24+.36*gloss),damp*(.24+.36*gloss));
      }
      vec2 post=vec2(distance(p,vec2(132.61,17.83)),distance(p,vec2(145.1,26.43)));
      diffuseColor.rgb+=vec3(.29,.165,.066)*glow*exp(-.57*min(post.x,post.y));
    `,
      )
  }
  const floor = new T.Mesh(new T.PlaneGeometry(48, 72), mat)
  floor.rotation.set(-Math.PI / 2, Math.PI, 0, 'YXZ')
  floor.position.set(east - 136, -rise, south - 40)
  floor.name = 'patio paving'
  group.add(floor)
  return (day) => {
    glow.value = 1 - day
    mat.color.setRGB(0.023 + day * 0.87, 0.037 + day * 0.91, 0.069 + day)
  }
}

function patioSky(group) {
  const mat = new T.MeshBasicMaterial({ side: T.BackSide, fog: false, depthWrite: false })
  const day = { value: 1 },
    clearSky = { value: false }
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { day, clearSky, overcast: air.overcast, cloudShift: air.cloudShift })
    s.vertexShader =
      'varying vec3 ray;\n' +
      s.vertexShader
        .replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      ray=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
    `,
        )
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n gl_Position.z=gl_Position.w;',
        )
    s.fragmentShader =
      clouds +
      'uniform float day; varying vec3 ray;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      vec3 r=normalize(ray)*vec3(-1.,1.,-1.);
      float h=max(0.,r.y);
      vec3 blue=mix(vec3(.68,.81,.98),vec3(.066,.25,.55),sqrt(h));
      float f=cloud(r);
      vec3 daylight=mix(blue,vec3(.64,.69,.77)+vec3(.28,.235,.17)*f,cover(f,h));
      diffuseColor.rgb=mix(vec3(.019,.028,.054),daylight,day);
    `,
      )
  }
  const sky = new T.Mesh(new T.SphereGeometry(56, 16, 8, 0, 2 * Math.PI, 0, 0.56 * Math.PI), mat)
  sky.position.z = -8
  sky.name = 'patio sky'
  sky.renderOrder = 1
  group.add(sky)
  return (d) => {
    day.value = d
    clearSky.value = skyOptions.clear
  }
}

export function cafePatio(kit, group, base = -1.36) {
  const shrubs = []
  const upper = diningBackdrop(kit, group, base, shrubs)
  const b = courtyardBatch(kit, group)
  terraceOutdoor(b, level)
  backdrop(b)
  const leaves = grove(b, group, kit.random, shrubs)
  const ground = paving(group, kit.random)
  const sky = patioSky(group)
  const materials = [...upper, ...b.finish()]
  return (day, cloud) => {
    const outdoor = day * (1 - 0.31 * cloud)
    ground(outdoor)
    sky(day)
    for (const m of materials) {
      if (m.isMeshBasicMaterial) continue
      if (m.name === 'window') m.emissive.setRGB(0.91, 0.48, 0.18).multiplyScalar(1 - day)
      m.color.setRGB(0.056 + outdoor * 0.828, 0.086 + outdoor * 0.839, 0.149 + outdoor * 0.88)
    }
    leaves.color.setRGB(0.067 + outdoor * 1.1, 0.102 + outdoor * 1.1, 0.166 + outdoor * 1.14)
  }
}
