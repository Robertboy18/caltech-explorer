import * as T from 'three'
import { axle } from './motion'

// The sun's campus map is cached for seconds at a time. Render just the
// animated visitor and bike from the same direction, at about 1 cm per texel.
const size = 256
const camera = new T.OrthographicCamera(-1.65, 1.65, 1.65, -1.65, .1, 16)
const depth = new T.DepthTexture(size, size)
depth.minFilter = depth.magFilter = T.LinearFilter
depth.compareFunction = T.LessEqualCompare
const target = new T.WebGLRenderTarget(size, size, { depthTexture: depth })
const caster = new T.MeshBasicMaterial({ colorWrite: false })
const center = new T.Vector3()
const uniforms = {
  bikePresent: { value: false },
  bikeSun: { value: false },
  bikeLocal: { value: new T.Matrix4() },
  contactA: { value: new T.Vector3() },
  contactB: { value: new T.Vector3() },
  contactScale: { value: new T.Vector3() },
  bikeProjection: { value: new T.Matrix4() },
  bikeDepth: { value: null },
}

export function renderBikeShadow(renderer, sun, bike, walking = false) {
  uniforms.bikePresent.value = !!bike
  uniforms.bikeSun.value = false
  if (!bike) return
  const a = uniforms.contactA.value, b = uniforms.contactB.value
  if (walking) {
    const [left, right] = bike.userData.feet
    a.copy(left).y -= .055
    b.copy(right).y -= .055
    uniforms.contactScale.value.set(1 / .16, 1 / .155, 1 / .205)
  } else {
    a.set(0, 0, -axle)
    b.set(0, 0, axle)
    uniforms.contactScale.value.set(1 / .094, 1 / .10, 1 / .20)
  }
  bike.updateWorldMatrix(true, false)
  uniforms.bikeLocal.value.copy(bike.matrixWorld).invert()
  if (!renderer.shadowMap.enabled || !sun.intensity || sun.position.y <= sun.target.position.y) return

  center.set(0, 1, 0).applyMatrix4(bike.matrixWorld)
  camera.position.subVectors(sun.position, sun.target.position).setLength(4).add(center)
  camera.lookAt(center)
  camera.updateMatrixWorld()
  uniforms.bikeProjection.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  const previous = renderer.getRenderTarget()
  const material = bike.overrideMaterial
  const visible = bike.visible
  try {
    // A close wall can hide the rider from our eye, but not from the sun.
    bike.visible = true
    bike.overrideMaterial = caster
    renderer.setRenderTarget(target)
    renderer.render(bike, camera)
    uniforms.bikeDepth.value = depth
    uniforms.bikeSun.value = true
  } finally {
    bike.visible = visible
    bike.overrideMaterial = material
    renderer.setRenderTarget(previous)
  }
}

// Both terrain and the built surfaces (stairs, bridges, walls) have world
// positions. Modulate sunlight only, so a building's shade stays the same.
export function receiveBikeShadow(shader, point) {
  Object.assign(shader.uniforms, uniforms)
  shader.fragmentShader = `
    uniform bool bikePresent, bikeSun;
    uniform vec3 contactA, contactB, contactScale;
    uniform mat4 bikeLocal, bikeProjection;
    uniform highp sampler2DShadow bikeDepth;
    float riderShadow(vec3 world) {
      vec3 q = (bikeProjection * vec4(world, 1.)).xyz * .5 + .5;
      if (any(lessThan(q, vec3(0.))) || any(greaterThan(q, vec3(1.)))) return 0.;
      float shade = 0.;
      vec2 texel = 1. / vec2(textureSize(bikeDepth, 0));
      for (int y = -1; y <= 1; y++)
        for (int x = -1; x <= 1; x++)
          shade += 1. - texture(bikeDepth, vec3(q.xy + vec2(x,y)*texel, q.z - .0006));
      return shade * (1. - smoothstep(.74, 1., q.z)) / 9.;
    }
  ` + shader.fragmentShader.replace('#include <lights_fragment_end>', `
    #include <lights_fragment_end>
    if (bikePresent && length(vViewPosition) < 22.) {
      if (bikeSun) reflectedLight.directDiffuse *= 1. - riderShadow(${point});
      // Soft contact at the tyres or paws, even in shade or on Low.
      // Foot lift and drops both release the shadow from the ground.
      vec3 local = (bikeLocal * vec4(${point}, 1.)).xyz;
      vec3 a = (local - contactA) * contactScale, b = (local - contactB) * contactScale;
      float contact = 1. - .48 * exp(-min(dot(a, a), dot(b, b)));
      reflectedLight.indirectDiffuse *= contact;
      reflectedLight.directDiffuse *= contact;
    }
  `)
}
