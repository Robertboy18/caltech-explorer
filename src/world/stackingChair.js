import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A shared moulded shell for the Avery, Bechtel and Lloyd.
// Back towards local -Z. Instantiate once per room so the room owns it.
export function chairShell(padding = 0) {
  const seat = new T.BoxGeometry(0.47, 0.023 + padding, 0.45, 4, 1, 2)
  const back = new T.BoxGeometry(0.47, 0.278, 0.024 + padding, 4, 2, 1)
  for (const part of [seat, back]) {
    const p = part.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const edge = (x / 0.235) ** 2
      if (part === seat)
        p.setXYZ(i, x * (1 - 1.4 * z * z), 0.444 + y + edge * 0.022, z * (1 - 0.068 * edge))
      else
        p.setXYZ(
          i,
          x * (1 - 4 * y * y),
          0.72 + y * (1 - 0.13 * edge),
          z - 0.223 - 0.109 * y + 0.049 * edge,
        )
    }
    part.computeVertexNormals()
  }
  return mergeGeometries([seat, back])
}
