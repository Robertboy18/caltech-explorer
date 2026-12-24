// Read the night light map by texel of the whole 2 km grid. Only the window
// around the fixtures is stored; everything outside it is dark.
export function lightTexel(map, i, j, channel) {
  const { data, width, height } = map.image
  const { x, y } = map.userData.window
  const a = i - x,
    b = j - y
  return a < 0 || b < 0 || a >= width || b >= height ? 0 : data[2 * (b * width + a) + channel]
}
