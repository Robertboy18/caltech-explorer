import { DataTexture, InstancedBufferAttribute, LinearFilter, LinearMipmapLinearFilter, RedFormat } from 'three'
import { worktops } from './market'
import { orderDesk } from './storeLobby'
import { supports } from '../../interiors/furnitureShade'

// One metre per strip, including a gutter for mip filtering. The first
// texel is left at full light for the other parts in the same batch.
const scale = 128

function bake(model, tops, length, across) {
  const width = scale * tops.length, height = scale * length
  const light = new Uint8Array(width * height).fill(255)
  supports(model, (x, y, z, w, h, d, angle, round) => {
    for (const [i, top] of tops.entries()) {
      const gap = y - top.y - top.thickness / 2
      if (gap < -.014 || gap > .07) continue
      const du = across ? z - top.z : x - top.x
      const dv = across ? x - top.x : z - top.z
      if (Math.abs(du) > .46 || Math.abs(dv) > length/2) continue
      const cx = scale * (i + .5 + du)
      const cz = height / 2 + scale * dv
      const turn = across ? Math.PI / 2 - angle : angle
      const c = Math.cos(turn), s = Math.sin(turn)
      const a = scale * w / 2, b = scale * d / 2
      const rise = Math.max(0, gap)
      const spread = scale * (.035 + .33 * Math.min(.24, h) + rise * .7)
      // Even a thin foot plate hides most of the diffuse light directly beneath it.
      const strength = .76 * Math.min(1, .55 + h * 5) / (1 + 32 * rise)
      const u = Math.abs(c) * a + Math.abs(s) * b + spread
      const v = Math.abs(s) * a + Math.abs(c) * b + spread
      const x0 = Math.max(i * scale + 1, Math.floor(cx - u))
      const x1 = Math.min((i + 1) * scale - 1, cx + u)
      const z0 = Math.max(1, Math.floor(cz - v))
      const z1 = Math.min(height - 1, cz + v)
      for (let row = z0; row < z1; row++) {
        for (let col = x0; col < x1; col++) {
          const dx = col + .5 - cx, dz = row + .5 - cz
          const p = Math.abs(dx * c + dz * s), q = Math.abs(dz * c - dx * s)
          const edge = round ? Math.sqrt(p*p + q*q) - a : Math.sqrt(Math.max(0,p-a)**2 + Math.max(0,q-b)**2)
          const cover = Math.max(0, 1 - Math.max(0, edge) / spread)
          const k = row * width + col
          light[k] = Math.min(light[k], Math.round(255 * (1 - strength * cover * cover)))
        }
      }
    }
  })
  const map = new DataTexture(light, width, height, RedFormat)
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

function lightTops(model, name, tops, length, across = false) {
  const mesh = model.children.find(o => o.isInstancedMesh && o.name === name)
  if (!mesh) return
  const lanes = new Float32Array(mesh.count)
  const m = mesh.instanceMatrix.array
  for (let i = 0; i < mesh.count; i++) {
    const p = 16 * i
    const slot = tops.findIndex(top =>
      Math.abs(m[p+12] - top.x) < .001 && Math.abs(m[p+13] - top.y) < .001 &&
      Math.abs(m[p+14] - top.z) < .001 && Math.abs(m[p+10] - top.depth) < .001)
    lanes[i] = slot + 1
  }
  if (!lanes.some(Boolean)) return
  mesh.geometry.setAttribute('worktop', new InstancedBufferAttribute(lanes, 1))
  const material = mesh.material
  const map = bake(model, tops, length, across)
  material.aoMap = map
  material.addEventListener('dispose', () => map.dispose())
  const before = material.onBeforeCompile
  material.defines.WORKTOP_LENGTH = length.toFixed(1)
  material.onBeforeCompile = shader => {
    before.call(material, shader)
    // Use local box coordinates so a view from the courtyard samples
    // exactly the same light. No decal, depth bias or per-frame pass.
    shader.vertexShader = 'attribute float worktop;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', `
      #include <begin_vertex>
      vAoMapUv = vec2(0.);
      if(worktop > .5 && normal.y > .99){
        vec2 local = (instanceMatrix * vec4(position, 0.)).${across ? 'zx' : 'xz'};
        vAoMapUv = (vec2(worktop-.5, WORKTOP_LENGTH * .5) + local) /
                   vec2(${tops.length}., WORKTOP_LENGTH);
      }`)
    // Also occlude the broad ceiling sources close to each contact.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <aomap_fragment>', `
      #include <aomap_fragment>
      reflectedLight.directDiffuse *= mix(1., ambientOcclusion, .54);
      reflectedLight.directSpecular *= ambientOcclusion;`)
  }
}

export function shadeCounters(model) {
  lightTops(model, 'box metal', worktops, 6)
  const desk = { ...orderDesk, y: orderDesk.top - orderDesk.thickness / 2 }
  lightTops(model, 'box wood', [desk], 3, true)
}
