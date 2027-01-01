import { Color, Data3DTexture, LinearFilter, MeshLambertMaterial, RGBAFormat, Vector3 } from 'three'
import { finishes, stains } from './finishes'
import { showsSky } from './roomSoup'

// Bounced light from the baked grid: an ambient cube per point, six faces
// stacked along the depth of one 3D texture. RGB is daylight, alpha the lamps.
export function probeUniforms({ data, dims, min, step, scale, lampTint }) {
  const [x, y, z] = dims
  const map = new Data3DTexture(data, x, y, z * 6)
  map.format = RGBAFormat
  map.minFilter = map.magFilter = LinearFilter
  map.unpackAlignment = 1
  map.needsUpdate = true
  return {
    probeMap: { value: map },
    probeMin: { value: new Vector3(...min) },
    probeDims: { value: new Vector3(x, y, z) },
    probeStep: { value: step },
    probeScale: { value: scale },
    lampTint: { value: new Vector3(...lampTint) },
    dayLight: { value: 1 },
    lampLight: { value: 1 },
    // Filled by the room's own reflection, once it has been captured.
    roomMirror: { value: null },
    mirrorCentre: { value: new Vector3() },
    mirrorLow: { value: new Vector3(...min).addScalar(step * 0.5) },
    mirrorHigh: { value: new Vector3(x - 1.5, y - 1, z - 1.5).multiplyScalar(step).add(new Vector3(...min)) },
    mirrorStrength: { value: 0 },
  }
}

const probeGLSL = `
varying vec3 ultraPoint, ultraNormal;
uniform highp sampler3D probeMap;
uniform vec3 probeMin, probeDims, lampTint;
uniform float probeStep, probeScale, dayLight, lampLight, mirrorStrength;
uniform samplerCube roomMirror;
uniform vec3 mirrorCentre, mirrorLow, mirrorHigh;
// The room seen in a polished surface: a cube map pushed out onto the room's box.
vec3 roomGlint(vec3 from, vec3 n, vec3 view, float rough, float gloss){
  vec3 ray = reflect(view, n);
  vec3 far = max((mirrorLow - from)/ray, (mirrorHigh - from)/ray);
  vec3 hit = from + ray*min(far.x, min(far.y, far.z)) - mirrorCentre;
  float fresnel = .04 + .96*pow(1. - clamp(dot(-view, n), 0., 1.), 5.);
  return vec3(fresnel*gloss*mirrorStrength) * textureLod(roomMirror, hit, rough*8.).rgb;
}
vec3 probeFace(vec3 u, float face){
  // Keep the filter inside this face's slab of the texture.
  float w = clamp(u.z, .5/probeDims.z, 1.-.5/probeDims.z);
  vec4 t = texture(probeMap, vec3(u.xy, (face+w)/6.));
  vec4 v = t*t*probeScale;
  return v.rgb*dayLight + v.a*lampTint*lampLight;
}
vec3 ultraIrradiance(vec3 p, vec3 n){
  // Step into the room first, so a wall is not lit by the points inside it.
  vec3 u = ((p + n*.22 - probeMin)/probeStep + .5)/probeDims;
  vec3 s = n*n;
  return s.x*probeFace(u, n.x>0.?0.:1.) + s.y*probeFace(u, n.y>0.?2.:3.) + s.z*probeFace(u, n.z>0.?4.:5.);
}
`

const world = `
  vec3 turned = objectNormal;
  vec4 placed = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    mat3 instance = mat3(instanceMatrix);
    turned = instance*(turned/vec3(dot(instance[0],instance[0]), dot(instance[1],instance[1]), dot(instance[2],instance[2])));
    placed = instanceMatrix*placed;
  #endif
  ultraNormal = mat3(modelMatrix)*turned;
  ultraPoint = (modelMatrix*placed).xyz;
`

export function lightByProbes(material, uniforms, { glow = 0, gloss = 0, rough = 0.3 } = {}) {
  if (material.userData.probeLit) return
  material.userData.probeLit = true
  const compile = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer)
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = 'varying vec3 ultraPoint, ultraNormal;\n' +
      shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + world)
    shader.fragmentShader = probeGLSL + shader.fragmentShader
      // The room's stand-in for bounced light gives way to the baked one.
      .replace('outgoingLight*=roomWash(finishPoint,normalize(finishNormal));\n', '')
      .replace('#include <opaque_fragment>',
        `// The sky light stays on for visitors. These surfaces use the baked grid instead.
outgoingLight -= reflectedLight.indirectDiffuse;
vec3 ultraFace = normalize(ultraNormal)*(gl_FrontFacing?1.:-1.);
outgoingLight += diffuseColor.rgb*(ultraIrradiance(ultraPoint, ultraFace) + ${glow.toFixed(3)});
${gloss ? `outgoingLight += roomGlint(ultraPoint, ultraFace, normalize(ultraPoint - cameraPosition), ${rough.toFixed(2)}, ${gloss.toFixed(2)});` : ''}
#include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => ['ultra', glow, gloss, rough, key].join(':')
  material.needsUpdate = true
}

const lying = (mesh) => mesh.geometry.type === 'PlaneGeometry' && Math.abs(mesh.rotation.x + Math.PI / 2) < 0.001

// A copy that keeps the shader edits `clone` leaves behind.
function copy(material) {
  const twin = material.clone()
  twin.onBeforeCompile = material.onBeforeCompile
  twin.customProgramCacheKey = material.customProgramCacheKey
  if (material.defines) twin.defines = { ...material.defines }
  return twin
}

// The showcase version of a surface. The floor and the cove slats paint their
// own light as built, so they become lit surfaces.
function surface(plain, uniforms) {
  const material = plain.isMeshBasicMaterial
    ? new MeshLambertMaterial({ map: plain.map, name: plain.name, side: plain.side })
    : copy(plain)
  if (stains[material.name]) material.color.multiply(stains[material.name])
  lightByProbes(material, uniforms, finishes[material.name])
  return material
}

// The instances of a shared glowing mesh that show the sky.
function openingsIn(mesh) {
  const openings = [], tint = new Color()
  if (!mesh.isInstancedMesh || !mesh.instanceColor) return openings
  for (let i = 0; i < mesh.count; i++) {
    mesh.getColorAt(i, tint)
    if (showsSky(mesh.material.name, tint)) openings.push([i, tint.clone()])
  }
  return openings
}

function dim(mesh, openings, amount) {
  const tint = new Color()
  for (const [i, base] of openings) mesh.setColorAt(i, tint.copy(base).multiplyScalar(amount))
  mesh.instanceColor.needsUpdate = true
}

// Make showcase versions of what a room built, without editing the originals:
// materials may be shared, and the plain room must come back on lower settings.
// Anything added to the room later, such as visitors, is left alone.
export function upgradeRoom(roots, uniforms) {
  const swaps = [], slats = [], lamps = new Map(), made = new Map()
  for (const root of roots) root.traverse((mesh) => {
    if (!mesh.isMesh || mesh.isReflector) return
    const plain = mesh.material
    if (Array.isArray(plain) || plain.transparent) return
    const glows = plain.name === 'light' || plain.name === 'skylight'
    // Signs and screens stay as drawn.
    if (!glows && plain.isMeshBasicMaterial && !lying(mesh) && plain.name !== 'cove') return
    if (!made.has(plain)) made.set(plain, glows ? copy(plain) : surface(plain, uniforms))
    const rich = made.get(plain)
    swaps.push({ mesh, plain, rich, lit: !glows, cast: mesh.castShadow, receive: mesh.receiveShadow })
    if (!glows) return
    lamps.set(rich, plain)
    const openings = openingsIn(mesh)
    if (openings.length) slats.push({ mesh, openings })
  })
  return {
    on() {
      for (const { mesh, rich, lit } of swaps) {
        mesh.material = rich
        if (lit) mesh.castShadow = mesh.receiveShadow = true
      }
    },
    off() {
      for (const { mesh, plain, cast, receive } of swaps) {
        mesh.material = plain
        mesh.castShadow = cast
        mesh.receiveShadow = receive
      }
      for (const { mesh, openings } of slats) dim(mesh, openings, 1)
    },
    // Lamps keep one brightness. Openings to the sky follow the day.
    glow(day) {
      const sky = 0.1 + 4 * day
      for (const [rich, plain] of lamps)
        rich.color.copy(plain.color).multiplyScalar(plain.name === 'skylight' ? sky : 3.5)
      for (const { mesh, openings } of slats) dim(mesh, openings, sky / 3.5)
    },
    dispose() {
      for (const material of made.values()) material.dispose()
    },
  }
}
