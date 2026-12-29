// Track the last outdoor view without allocating a string for each animation
// frame. Explicit scene invalidation and time-based effects stay in main.
export function outdoorView() {
  let x, y, z, fov, pitch, yaw, orbit, cafe, travel, cart, brake, reduced, width, height, bucket
  return (camera, pose, ready, mode, riding, low, w, h, time) => {
    const position = camera.position
    const braking = riding && pose.braking
    const interval = Math.floor(time / 15000)
    if (
      x === position.x && y === position.y && z === position.z && fov === camera.fov &&
      pitch === pose.pitch && yaw === pose.yaw && orbit === pose.orbit &&
      cafe === ready && travel === mode && cart === riding && brake === braking &&
      reduced === low && width === w && height === h && bucket === interval
    ) return false

    x = position.x
    y = position.y
    z = position.z
    fov = camera.fov
    pitch = pose.pitch
    yaw = pose.yaw
    orbit = pose.orbit
    cafe = ready
    travel = mode
    cart = riding
    brake = braking
    reduced = low
    width = w
    height = h
    bucket = interval
    return true
  }
}
