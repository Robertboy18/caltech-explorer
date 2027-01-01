import { ExtrudeGeometry, Path, Shape } from 'three'

// The two Treehouse chairs are moulded in one piece. A handhold passes
// through the back above the seat. Use the same shell at the two yaws.
export function readingChairs(k) {
  const back = new Shape()
  back.moveTo(-.235, .426)
  back.lineTo(.235, .426)
  back.bezierCurveTo(.258, .63, .189, .86, .146, .882)
  back.bezierCurveTo(.061, .924, -.061, .924, -.146, .882)
  back.bezierCurveTo(-.189, .86, -.258, .63, -.235, .426)
  const grip = new Path()
  grip.absellipse(0, .548, .131, .063, 0, Math.PI * 2, true)
  back.holes.push(grip)
  const shell = new ExtrudeGeometry(back, { depth: .029, bevelEnabled: false, curveSegments: 9 })
  const p = shell.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), x = p.getX(i)
    p.setZ(i, p.getZ(i) - .235 + 1.6 * x * x - .157 * (y - .488))
  }
  shell.computeVertexNormals()
  const place = k.profile('chairBack', 'matte', shell)
  const red = '#bd2027'
  for (const [x, z, yaw] of [[-.92, -2.92, Math.PI], [1.24, -.72, -1.22]]) {
    const f = k.fixture(x, z, yaw)
    f.solid(0, 0, .49, .49, true, .97)
    k.seats.push({ x, z, y: 1.19, yaw: Math.PI - yaw })
    place(x, 0, z, red, yaw)
    f.rounded(0, .447, .014, .47, .066, .461, red)
    for (const s of [-1, 1]) {
      f.rounded(s * .223, .54, -.006, .047, .096, .334, red, 'matte', 0, .25)
      f.rounded(s * .216, .503, -.103, .052, .139, .161, red)
      for (const v of [-1, 1])
        f.drum(s * .184, .212, v * .168, .029, .435, .029, '#25232b', 'metal', 0, -.134 * v, .17 * s)
    }
  }
}

// Chrome frame wrapping three sides of the dark-upholstered sofa.
export function sofaRails(k, x, z, width, yaw) {
  const { box } = k.fixture(x, z, yaw)
  const metal = '#d9dcdd'
  const edge = width / 2
  box(0, .126, -.413, width - .132, .042, .076, metal, 'metal')
  box(0, .126, .255, width + .038, .042, .036, metal, 'metal')
  box(0, .644, -.438, width + .046, .021, .022, metal, 'metal')
  for (const side of [-1, 1]) {
    box(side * (edge + .014), .644, -.088, .023, .021, .704, metal, 'metal')
    for (const t of [-1, 1]) {
      const u = side * (t < 0 ? edge - .075 : edge + .014)
      const v = t < 0 ? -.437 : .255
      box(u, .322, v, .019, .644, .021, metal, 'metal')
      box(u, .01, v, .044, .02, .043, metal, 'metal')
    }
  }
}
