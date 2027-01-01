import { libraryOrigin, librarySlab } from '../world/fairchild/fairchildPlan'
import { windowClip } from '../engine/windowClip'
import { Box3, PerspectiveCamera, Quaternion, Vector3 } from 'three'

import { lightweight } from '../engine/quality'
import { hallFloor } from '../world/hall/hallPlan'
import { northCurve } from '../world/resnick/resnickPlan'
import { cullCourtyard } from '../engine/distance'
import { entryZ, porchU, porchV, roomOrigin, windows } from '../world/browne/brownePlan'

// The glass starts an estimated 0.85 m above the ninth-floor carpet.
export function hallView(world, base, cull) {
  return windowView(
    world,
    cull,
    'Caltech Hall exterior',
    [
      new Box3(new Vector3(-10.84, 0.82, -7.54), new Vector3(10.84, 3.05, -7.19)),
      new Box3(new Vector3(-6.82, 0.82, 7.19), new Vector3(10.84, 3.05, 7.54)),
    ],
    new Vector3(-77.5, base + hallFloor, 92),
  )
}

export function techView(world, base, cull, { panes, screens }) {
  return windowView(world, cull, 'Caltech Hall exterior', panes,
    new Vector3(-77.5, base, 92), 0, false, null, screens)
}

export function diningView(world, cull) {
  const panes = windows.map(
    (u) => new Box3(new Vector3(u - 0.46, 0.49, 5.85), new Vector3(u + 0.46, 2.92, 6.12)),
  )
  panes.push(
    new Box3(new Vector3(-1.04, 0, 5.82), new Vector3(1.04, 2.81, 6.12)),
    new Box3(
      new Vector3(porchU - 1.54, 0, porchV - 0.08),
      new Vector3(porchU + 1.54, 3.16, porchV + 0.08),
    ),
    new Box3(new Vector3(-16.74, 0.1, -19.36), new Vector3(-16.51, 3.52, -5.58)),
  )
  return windowView(
    world,
    cull,
    'Browne exterior',
    panes,
    new Vector3(roomOrigin, 0, entryZ),
    -Math.PI / 2,
    true,
  )
}

// Approximate upper-floor viewpoints. The room axes follow the window walls.
export function loungeView(world, cull, code, base, { w, d, h, eastBay }) {
  const resnick = code === '019'
  const panes = [new Box3(new Vector3(-w, 0, -d), new Vector3(w, h, -d + .2))]
  if (resnick) panes.push(new Box3(new Vector3(-w, 0, -d), new Vector3(-w + .2, h, d)))
  if (eastBay) panes.push(new Box3(new Vector3(w - .2, 0, -d), new Vector3(w, h, eastBay - d)))
  // The Treehouse wraps the projecting northeast corner over the first
  // treads. Align both faces with the two curtain runs in annenberg.js.
  return windowView(world, cull, code + ' exterior', panes,
    resnick ? new Vector3(-215.56 + w, base + 8.69, northCurve(-215.52) + d)
      : new Vector3(160.04 - w, base + 3.85, -243.05 + d),
    0, false, world.getObjectByName(code + ' glass'))
}

export function libraryView(world, cull, base, { panes, level, offset, screens }) {
  const { x, z } = libraryOrigin
  const height = librarySlab[level]
  return windowView(
    world,
    cull,
    '043 exterior',
    panes,
    new Vector3(x, base + height, z - offset),
    level === 3 ? Math.PI : 0,
    false,
    null,
    screens,
  )
}

function windowView(world, cull, name, panes, origin, angle = 0, courtyard = false, glass, screens) {
  const shell = world.getObjectByName(name)
  const orientation = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), angle)
  const clip = windowClip(panes,screens)
  const eye = new PerspectiveCamera(68, 1, 0.23, 34000)
  const shadow = world.children.find((o) => o.isDirectionalLight && o.castShadow)?.shadow.camera
  let compact, maximum

  function draw(renderer) {
    const shadows = renderer.shadowMap
    const updateShadows = shadows.enabled && shadows.needsUpdate
    clip.restrict(eye, () => {
      if (courtyard) cullCourtyard(eye, cull, updateShadows, maximum)
      else cull(eye.position, compact, eye, updateShadows, maximum)
    })
    const mask = shell.layers.mask
    const glassMask = glass?.layers.mask
    const oldShadow = shadow?.layers.mask
    try {
      // The light still sees the building even when the eye looks through it.
      // Restore both layer masks before any other campus view.
      shell.layers.set(3)
      glass?.layers.set(3)
      shadow?.layers.enable(3)
      renderer.render(world, eye)
    } finally {
      shell.layers.mask = mask
      if (glass) glass.layers.mask = glassMask
      if (shadow) shadow.layers.mask = oldShadow
    }
  }

  draw.position = eye.position
  return {
    through(cam, level) {
      if (!clip.measure(cam)) return
      eye.position.copy(cam.position).applyQuaternion(orientation).add(origin)
      eye.quaternion.multiplyQuaternions(orientation, cam.quaternion)
      eye.fov = cam.fov
      eye.aspect = cam.aspect
      eye.updateProjectionMatrix()
      maximum = level === 'maximum'
      compact = level === 'balanced' || lightweight(level)
      return draw
    },
  }
}
