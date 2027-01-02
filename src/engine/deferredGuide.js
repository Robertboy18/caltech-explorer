// The guide owns a star index, line geometry and lazily painted labels.
// Keep it cold during daylight and hide the last visible frame exactly once.
export function deferredGuide(create) {
  let draw, shown = false
  return (camera, options, night, magnitudes) => {
    const visible = night && !!(options.names || options.lines || options.planets)
    if (!visible && !shown) return
    draw ??= create()
    draw(camera, options, visible, magnitudes)
    shown = visible
  }
}
