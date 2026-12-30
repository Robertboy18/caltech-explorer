// Crouching on foot. Other players learn of it from `pose.crouch`.
let on = false
let body = null

export const crouch = {
  get on() {
    return on
  },
  /** The heading a frozen body holds, or null when it follows the camera. */
  get body() {
    return on ? body : null
  },
  set(next) {
    on = !!next
    if (!on) body = null
  },
  toggle() {
    this.set(!on)
  },
  /**
   * A crouched hider who stands still keeps its tail where it is while the
   * player looks around.
   * @param {number} heading  the way the avatar would otherwise face
   * @param {boolean} moving
   * @param {boolean} freeze  false for a seeker, who tags the way they look
   */
  heading(heading, moving, freeze = true) {
    if (!on || !freeze) {
      body = null
      return heading
    }
    if (moving || body === null) body = heading
    return body
  },
}
