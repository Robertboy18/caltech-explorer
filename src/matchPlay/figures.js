// The CPU players: players with human === null, drawn with the campus walker
// view in their kits (poses.js). People are drawn by the usual avatars and
// peers, not here.
import { walkerView } from '../gameplay/walkerView.js'
import { lightweight } from '../engine/quality.js'
import { figurePoser } from './poses.js'

// The most CPU players a format can field.
const capacity = 10
const nowhere = { x: 0, y: 0, z: 0 }

/**
 * @param {object} scene
 * @param {(x:number, z:number)=>number} ground
 */
export function matchFigures(scene, ground) {
  // Made on the first match, so a visit without one pays nothing.
  let crowd = null, pose = figurePoser(ground)
  return {
    /**
     * Pose and draw the figures for this moment. walkerView's draw happens here.
     * @param {import('./viewState.js').ViewState} view
     * @param {object} cam  the camera, for fading near the eye
     */
    draw(view, cam) {
      crowd ??= walkerView(scene, capacity)
      const eye = cam.position
      crowd.begin()
      for (const f of pose(view, { eye, low: lightweight(scene.userData.graphics) }))
        crowd.queue(f.person, f.y, f.yaw, f.phase, f.close, f.fall, f.gait)
      // At most ten figures: not worth culling by a frame-old camera.
      crowd.draw(null, eye)
    },
    hide() {
      if (!crowd) return
      crowd.begin()
      crowd.draw(null, nowhere)
      pose = figurePoser(ground)
    },
  }
}
