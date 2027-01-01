import { Color, CubeCamera, HalfFloatType, LinearMipmapLinearFilter, Vector3, WebGLCubeRenderTarget } from 'three'
import { hdrPipeline } from './hdr'
import { probeUniforms, upgradeRoom } from './materials'
import { readProbes } from './probeFile'
import { roomSoup } from './roomSoup'
import { packSoup } from './soupFile'

function base64(bytes) {
  let text = ''
  for (let at = 0; at < bytes.length; at += 0x8000)
    text += String.fromCharCode(...bytes.subarray(at, at + 0x8000))
  return btoa(text)
}

// The reading room is the campus turned half a circle about the vertical.
const inRoom = (sun) => [-sun[0], sun[1], -sun[2]]

function stage(room, probes) {
  const uniforms = probeUniforms(probes)
  const glow = upgradeRoom(room.scene, uniforms)
  let sun, sky
  room.scene.traverse((o) => {
    if (o.isDirectionalLight) sun = o
    if (o.isHemisphereLight) sky = o
  })
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 80 })
  Object.assign(sun.shadow, { bias: -0.0004, normalBias: 0.03, radius: 2.5 })
  const centre = new Vector3(0, 0, -6), toward = new Vector3()
  room.scene.add(sun.target)
  let lit = ''
  // The room as its polished surfaces see it, redrawn when the light changes.
  const mirror = new WebGLCubeRenderTarget(256, {
    type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter,
  })
  const eye = new CubeCamera(0.1, 80, mirror)
  eye.position.set(0, 1.9, -6)
  uniforms.mirrorCentre.value.copy(eye.position)
  const daylight = new Color(2.2, 2.5, 2.9)
  // The shadow map, reflection and grid leave the GPU with the room.
  const dispose = room.dispose
  room.dispose = () => {
    mirror.dispose()
    sun.shadow.dispose()
    uniforms.probeMap.value.dispose()
    dispose?.()
  }
  return {
    exposure: probes.exposure,
    reflect(renderer, day) {
      const behind = room.scene.background
      uniforms.mirrorStrength.value = 0
      uniforms.roomMirror.value = null
      try {
        // Open windows show the sky to the room's surfaces.
        room.scene.background = daylight.clone().multiplyScalar(0.04 + day)
        renderer.shadowMap.needsUpdate = true
        eye.update(renderer, room.scene)
      } finally {
        room.scene.background = behind
      }
      uniforms.roomMirror.value = mirror.texture
      uniforms.mirrorStrength.value = 1
    },
    // Call after the room's own day and night settings, which this replaces.
    light(day, direction) {
      toward.fromArray(inRoom(direction))
      sky.intensity = 0
      sun.intensity = probes.sunStrength * day * Math.min(1, Math.max(0, toward.y * 8))
      sun.position.copy(centre).addScaledVector(toward, 40)
      sun.target.position.copy(centre)
      uniforms.dayLight.value = day
      glow(day)
      // The shadow map is redrawn only when the sun has moved.
      const now = toward.toArray().map((v) => v.toFixed(3)).join()
      const stale = now !== lit
      lit = now
      return stale
    },
  }
}

// The opt-in showcase, loaded only for `?ultra`. With `?ultra=bake` it hands
// the room being shown to the light baker instead of changing how it looks.
export function ultraView(mode, base = import.meta.env.BASE_URL) {
  const staged = new WeakMap()
  let probes, loading, pipeline
  return {
    // Changes when the room should be drawn again.
    get stamp() {
      return probes ? 1 : 0
    },
    present(renderer, room, background, sun, day, low) {
      if (mode === 'bake') {
        window.__ultraSoup = () =>
          base64(packSoup(roomSoup(room.scene), { room: room.libraryKey, sun: inRoom(sun) }))
        return false
      }
      if (low) return false
      if (!probes) {
        loading ??= fetch(`${base}ultra/${room.libraryKey}.light`)
          .then((response) => {
            if (!response.ok) throw Error('No baked light for this room: ' + response.status)
            return response.arrayBuffer()
          })
          .then(readProbes)
          .then((read) => (probes = read))
          .catch((error) => console.warn(error))
        return false
      }
      if (!staged.has(room)) staged.set(room, stage(room, probes))
      const state = staged.get(room)
      const stale = state.light(day, sun)
      pipeline ??= hdrPipeline(renderer)
      if (stale) state.reflect(renderer, day)
      const { scene, cam } = room
      const behind = scene.background
      try {
        pipeline.draw(() => {
          if (background) {
            background(renderer)
            renderer.autoClear = false
            pipeline.brighten(1.7 / state.exposure)
            renderer.clearDepth()
            scene.background = null
          }
          renderer.render(scene, cam)
        }, cam, state.exposure)
      } finally {
        scene.background = behind
      }
      return true
    },
  }
}
