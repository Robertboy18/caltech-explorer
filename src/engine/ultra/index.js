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

// The campus shares this flag. A room frame must neither use up its request
// for new shadows nor leave one of its own behind.
function keepingShadows(renderer, wanted, draw) {
  const campus = renderer.shadowMap.needsUpdate
  renderer.shadowMap.needsUpdate = wanted
  try {
    draw()
  } finally {
    renderer.shadowMap.needsUpdate = campus
  }
}

function stage(room, probes) {
  const uniforms = probeUniforms(probes)
  const dressing = upgradeRoom(room.own ?? [...room.scene.children], uniforms)
  let sun, sky
  room.scene.traverse((o) => {
    if (o.isDirectionalLight) sun = o
    if (o.isHemisphereLight) sky = o
  })
  const plain = { position: sun.position.clone(), cast: sun.castShadow }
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
  return {
    exposure: probes.exposure,
    on() {
      dressing.on()
      sun.castShadow = true
    },
    // The room as it was built, for the lower quality levels.
    off() {
      dressing.off()
      sun.castShadow = plain.cast
      sun.position.copy(plain.position)
      sun.target.position.set(0, 0, 0)
    },
    // Gives the large buffers back. They are drawn again when next needed.
    release() {
      sun.shadow.dispose()
      sun.shadow.map = null
      mirror.dispose()
      lit = ''
    },
    free() {
      this.off()
      this.release()
      dressing.dispose()
      uniforms.probeMap.value.dispose()
    },
    reflect(renderer, day) {
      const behind = room.scene.background
      uniforms.mirrorStrength.value = 0
      uniforms.roomMirror.value = null
      try {
        // Open windows show the sky to the room's surfaces.
        room.scene.background = daylight.clone().multiplyScalar(0.04 + day)
        keepingShadows(renderer, true, () => eye.update(renderer, room.scene))
      } finally {
        room.scene.background = behind
      }
      uniforms.roomMirror.value = mirror.texture
      uniforms.mirrorStrength.value = 1
    },
    // Call after the room's own day and night settings, which this replaces.
    light(day, direction) {
      toward.fromArray(inRoom(direction))
      // Only visitors and other late arrivals still take the sky light.
      sky.intensity = 0.9
      sun.intensity = probes.sunStrength * day * Math.min(1, Math.max(0, toward.y * 8))
      sun.position.copy(centre).addScaledVector(toward, 40)
      sun.target.position.copy(centre)
      uniforms.dayLight.value = day
      dressing.glow(day)
      // The shadow map and reflection are redrawn only when the sun has moved.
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
  const staged = new WeakMap(), live = new Set()
  let probes, loading, pipeline, tries = 0, drawing = false

  function load(key) {
    if (loading || tries >= 3) return
    tries++
    loading = fetch(`${base}ultra/${key}.light`)
      .then((response) => {
        if (!response.ok) throw Error('No baked light for this room: ' + response.status)
        return response.arrayBuffer()
      })
      .then(readProbes)
      .then((read) => (probes = read))
      .catch((error) => {
        console.warn(error)
        loading = undefined
      })
  }

  function add(room) {
    const state = stage(room, probes)
    staged.set(room, state)
    live.add(state)
    // Put the room back as built before it frees itself.
    const dispose = room.dispose
    room.dispose = () => {
      live.delete(state)
      state.free()
      dispose?.()
    }
    return state
  }

  // Called on leaving a room, on low quality and if the graphics context goes.
  function release() {
    if (!drawing) return
    drawing = false
    pipeline.dispose()
    for (const state of live) state.release()
  }

  function start(renderer) {
    renderer.domElement.addEventListener('webglcontextlost', release)
    return hdrPipeline(renderer)
  }

  return {
    // Changes when the room should be drawn again.
    get stamp() {
      return probes ? 1 : 0
    },
    release,
    present(renderer, room, background, sun, day, low) {
      if (mode === 'bake') {
        window.__ultraSoup = () => base64(packSoup(
          roomSoup(room.own ?? room.scene), { room: room.libraryKey, sun: inRoom(sun) }))
        return false
      }
      if (low) {
        staged.get(room)?.off()
        release()
        return false
      }
      if (!probes) {
        load(room.libraryKey)
        return false
      }
      const state = staged.get(room) ?? add(room)
      state.on()
      const stale = state.light(day, sun)
      pipeline ??= start(renderer)
      drawing = true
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
          keepingShadows(renderer, false, () => renderer.render(scene, cam))
        }, cam, state.exposure)
      } finally {
        scene.background = behind
      }
      return true
    },
  }
}
