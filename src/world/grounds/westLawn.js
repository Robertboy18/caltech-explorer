// Beckman West Lawn between Wilson Ave and the Institute. Fit a smooth
// terrace to the survey at either end rather than individual canopy returns.
const clamp = t => Math.max(0, Math.min(1, t))
export function westLawn(x, z) {
  return x > -238.6 && x < -168.8 && z > -203.9 && z < -129
}

export function lawnGrade(x, z, h) {
  if (x < -241 || x > -164 || z < -212 || z > -124) return h
  const weight = clamp(Math.min((x + 241) / 4, (-164 - x) / 5,
    (z + 212) / 2, (-124 - z) / 5))
  const edge = clamp((x + 238) / 17)
  const slope = edge * edge * (3 - 2 * edge)
  const south = clamp((z + 203) / 75)
  const lawn = 3.1 - .68 * south + slope * (.98 + .48 * south) + .12 * clamp((x + 221) / 52)
  // Broad's south walk. Estimated risers over the measured overall rise.
  const terrace = 3.48 + .36 * clamp((x + 218) / 6) + .9 * clamp((x + 206) / 3)
  const blend = clamp((-194 - z) / 10) * clamp((x + 229) / 9)
  return h + weight * (lawn + blend * (terrace - lawn) - h)
}

// The survey maps the entire pair as a single line. Separate the two
// pitches so treads, handrails and player contact use the same landings.
export function stairPaths(paths) {
  return paths.flatMap(path => {
    const [line, , kind] = path
    if (kind !== 'steps' || Math.abs(line[0][0] + 205.19) > .1 ||
        Math.abs(line[0][1] + 206.57) > 1.5) return [path]
    // From the Broad wall to the edge of West Lawn.
    return [[-218, -212], [-206, -203]].map(([a, b]) =>
      [[[a, -206.67], [b, -206.67]], 5.54, kind, 'broad'])
  })
}
