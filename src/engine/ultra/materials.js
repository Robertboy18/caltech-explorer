import { Color, Data3DTexture, LinearFilter, MeshLambertMaterial, RGBAFormat, Vector3 } from 'three'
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
        `vec3 ultraFace = normalize(ultraNormal)*(gl_FrontFacing?1.:-1.);
outgoingLight += diffuseColor.rgb*(ultraIrradiance(ultraPoint, ultraFace) + ${glow.toFixed(3)});
${gloss ? `outgoingLight += roomGlint(ultraPoint, ultraFace, normalize(ultraPoint - cameraPosition), ${rough.toFixed(2)}, ${gloss.toFixed(2)});` : ''}
#include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => ['ultra', glow, gloss, rough, key].join(':')
  material.needsUpdate = true
}

const lying = (mesh) => mesh.geometry.type === 'PlaneGeometry' && Math.abs(mesh.rotation.x + Math.PI / 2) < 0.001

// Lamps keep one brightness. Openings to the sky follow the day, whether a
// whole material shows it or only some instances of a shared one.
function glowing(mesh, glows) {
  const { material } = mesh
  if (!glows.materials.has(material)) glows.materials.set(material, material.color.clone())
  if (!mesh.isInstancedMesh || !mesh.instanceColor) return
  const tint = new Color(), sky = []
  for (let i = 0; i < mesh.count; i++) {
    mesh.getColorAt(i, tint)
    if (showsSky(material.name, tint)) sky.push([i, tint.clone()])
  }
  if (sky.length) glows.slats.push({ mesh, sky })
}

// How each finish takes light: a hidden glow, and how much it mirrors the room.
const finishes = {
  // No mirror on the vault: a flat-box reflection draws rings across its curve.
  cove: { glow: 0.16 },
  wood: { gloss: 0.9, rough: 0.2 },
  // Table tops, painted with the pool of their own lamp.
  litOak: { gloss: 0.9, rough: 0.14 },
  metal: { gloss: 1, rough: 0.18 },
  leather: { gloss: 0.4, rough: 0.35 },
  granite: { gloss: 1, rough: 0.1 },
}
// The library's furniture is a deeper cherry than the drawn oak.
const stains = { wood: new Color(0.76, 0.6, 0.54), litOak: new Color(0.7, 0.55, 0.5) }

// Turn a built room into one lit by the baked grid and a shadowing sun.
// Returns a function that sets what glows for a given amount of daylight.
export function upgradeRoom(scene, uniforms) {
  const glows = { materials: new Map(), slats: [] }, lit = new Map()
  scene.traverse((mesh) => {
    if (!mesh.isMesh || mesh.isReflector) return
    let material = mesh.material
    if (Array.isArray(material) || material.transparent) return
    if (material.name === 'light' || material.name === 'skylight') return glowing(mesh, glows)
    if (material.isMeshBasicMaterial) {
      // The floor and the cove slats paint their own light. Light them properly.
      // Signs and screens stay as drawn.
      if (!lying(mesh) && material.name !== 'cove') return
      if (!lit.has(material))
        lit.set(material, new MeshLambertMaterial({ map: material.map, name: material.name, side: material.side }))
      material = mesh.material = lit.get(material)
    }
    mesh.castShadow = mesh.receiveShadow = true
    if (!material.userData.probeLit && stains[material.name]) material.color.multiply(stains[material.name])
    lightByProbes(material, uniforms, finishes[material.name])
  })
  const tint = new Color()
  return (day) => {
    const sky = 0.1 + 4 * day
    for (const [material, base] of glows.materials)
      material.color.copy(base).multiplyScalar(material.name === 'skylight' ? sky : 3.5)
    for (const { mesh, sky: openings } of glows.slats) {
      for (const [i, base] of openings) mesh.setColorAt(i, tint.copy(base).multiplyScalar(sky / 3.5))
      mesh.instanceColor.needsUpdate = true
    }
  }
}
