import { Frustum, Matrix4 } from 'three'

// A mirror drawn from inside the view is a nested render with its own light
// state, so every lit material rebuilds its program parameters. Draw the
// mirrors which the view is about to show first, as renders of their own.

const frustum = new Frustum(),
  projection = new Matrix4()

export function reflector(scene, mirror) {
  const render = mirror.onBeforeRender
  let ahead
  mirror.onBeforeRender = function (renderer, scene, cam, ...rest) {
    if (cam !== ahead) render.call(this, renderer, scene, cam, ...rest)
  }
  ;(scene.userData.mirrors ??= []).push({
    mirror,
    draw(renderer, cam) {
      ahead = undefined
      mirror.onBeforeRender(renderer, scene, cam)
      ahead = cam
    },
    done() {
      ahead = undefined
    },
  })
}

// Call done() on the result once the view itself has been drawn. A room
// casts no shadows, so its mirrors need not wait for a pending rebuild.
export function reflectAhead(renderer, scene, cam, shadowless = false) {
  const drawn = []
  // A shadow map being rebuilt is drawn by the view, ahead of its mirrors.
  if (scene.userData.mirrors && (shadowless || !renderer.shadowMap.needsUpdate)) {
    cam.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    for (const entry of scene.userData.mirrors) {
      const { mirror } = entry
      // A room's first frame comes here before anything has placed its floor.
      mirror.updateWorldMatrix(true, false)
      if (!mirror.visible || !mirror.layers.test(cam.layers) || !frustum.intersectsObject(mirror)) continue
      entry.draw(renderer, cam)
      drawn.push(entry)
    }
  }
  return () => {
    for (const entry of drawn) entry.done()
  }
}
