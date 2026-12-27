import { Box3, Data3DTexture, Euler, LinearFilter, Matrix4, Vector3 } from 'three'

// A small room-local light field. R holds soft enclosure, G holds warm
// spill from the modeled luminaires and B holds diffuse window light.
// Work in metres before the room is moved into an exterior window view.
export function roomLight(parts, windows = []) {
  const shapes = [],
    room = new Box3()
  function add(x, y, z, w, h, d, yaw, pitch, roll, channel, round = false, offset) {
    const half = new Vector3(Math.abs(w), Math.abs(h), Math.abs(d)).multiplyScalar(0.5)
    const matrix = new Matrix4().makeRotationFromEuler(new Euler(pitch, yaw, roll, 'YXZ'))
    matrix.setPosition(x, y, z)
    if (offset) matrix.multiply(new Matrix4().makeTranslation(offset))
    const box = new Box3(half.clone().negate(), half.clone()).applyMatrix4(matrix)
    room.union(box)
    shapes.push({ box, half, inverse: matrix.invert().elements, channel, round })
  }
  for (const { shape, items, finish, custom } of parts.values()) {
    if (custom) {
      if (finish !== 'light') continue
      // Profiles carry their dimensions in the mesh, not the unit scale of
      // the instance. Measure once before positioning all the shades.
      custom.computeBoundingBox()
      const offset = custom.boundingBox.getCenter(new Vector3())
      const size = custom.boundingBox.getSize(new Vector3())
      for (const [x, y, z, , , , , yaw, pitch, roll] of items) {
        if (y + offset.y < 1.15) continue
        add(x, y, z, size.x, size.y, size.z, yaw, pitch, roll, 1, false, offset)
      }
      continue
    }
    for (const [x, y, z, w, h, d, , yaw, pitch, roll] of items) {
      const area = Math.max(Math.abs(w * h), Math.abs(w * d), Math.abs(h * d))
      if (finish === 'glass' || area < 0.018) continue
      const skylight = finish === 'skylight'
      const lamp = finish === 'light' || skylight
      // The nested rings of an oculus share one opening.
      if (skylight && w < items[0][3]) continue
      // Ignore small product labels, buttons and low footlights.
      if (lamp ? y < 1.15 : area < 0.34) continue
      add(
        x,
        y,
        z,
        w,
        h,
        d,
        yaw,
        pitch,
        roll,
        skylight ? 2 : lamp ? 1 : 0,
        shape === 'drum' && w > 0 && d > 0,
      )
    }
  }
  for (const [x, y, z, width, height, yaw] of windows) add(x, y, z, width, height, 0, yaw, 0, 0, 2)
  room.expandByPoint(new Vector3())
  room.expandByScalar(0.65)
  const span = room.getSize(new Vector3())
  const cells = (extent, cap) => Math.min(cap, Math.max(4, Math.ceil(extent / 0.27)))
  const nx = cells(span.x, 112),
    ny = cells(span.y, 48),
    nz = cells(span.z, 112)
  const dx = span.x / nx,
    dy = span.y / ny,
    dz = span.z / nz
  const bytes = new Uint8Array(nx * ny * nz * 4)
  const origin = room.min
  for (const { box, half, inverse: m, channel, round } of shapes) {
    const radius = channel === 0 ? 0.85 : channel === 1 ? 2.65 : 4.6
    const { min, max } = box.expandByScalar(radius)
    const x0 = Math.max(0, Math.floor((min.x - origin.x) / dx))
    const y0 = Math.max(0, Math.floor((min.y - origin.y) / dy))
    const z0 = Math.max(0, Math.floor((min.z - origin.z) / dz))
    const x1 = Math.min(nx, Math.ceil((max.x - origin.x) / dx))
    const y1 = Math.min(ny, Math.ceil((max.y - origin.y) / dy))
    const z1 = Math.min(nz, Math.ceil((max.z - origin.z) / dz))
    for (let k = z0; k < z1; k++) {
      const z = origin.z + (k + 0.5) * dz
      for (let j = y0; j < y1; j++) {
        const y = origin.y + (j + 0.5) * dy
        let offset = ((k * ny + j) * nx + x0) * 4 + channel
        for (let i = x0; i < x1; i++, offset += 4) {
          const x = origin.x + (i + 0.5) * dx
          const u = Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12])
          const v = Math.abs(m[2] * x + m[6] * y + m[10] * z + m[14])
          const a = Math.max(0, u - half.x)
          const b = Math.max(0, Math.abs(m[1] * x + m[5] * y + m[9] * z + m[13]) - half.y)
          const c = Math.max(0, v - half.z)
          let horizontal = a * a + c * c
          if (round) {
            // Distance along the radius to the rim of an elliptical cylinder.
            const t = (u / half.x) ** 2 + (v / half.z) ** 2
            horizontal = t > 1 ? (u * u + v * v) * (1 - 1 / Math.sqrt(t)) ** 2 : 0
          }
          const r2 = (horizontal + b * b) / (radius * radius)
          if (r2 >= 1) continue
          const value = (1 - r2) ** 2 / (1 + (channel === 0 ? 6 : 4) * r2)
          // A row of touching strip lights should read as one source.
          bytes[offset] = Math.max(bytes[offset], Math.round(255 * value))
        }
      }
    }
  }
  const map = new Data3DTexture(bytes, nx, ny, nz)
  map.minFilter = map.magFilter = LinearFilter
  map.needsUpdate = true
  return {
    roomField: { value: map },
    roomMin: { value: origin },
    fieldScale: { value: new Vector3(1, 1, 1).divide(span) },
    roomDay: { value: 1 },
  }
}

export const roomWash = `
uniform highp sampler3D roomField;
uniform vec3 roomMin, fieldScale;
uniform float roomDay;
vec3 roomWash(vec3 p, vec3 n){
  // Sample out from the surface to avoid shading a wall with itself.
  vec3 probe=(p-roomMin)*fieldScale;
  vec3 field=texture(roomField,probe+n*.44*fieldScale).rgb;
  float foot=1.-smoothstep(.0,.72,p.y);
  float contact=(1.-abs(n.y))*.20*foot;
  vec3 fill=vec3(1.03,1.02,1.015)-field.r*vec3(.36,.37,.39)-contact;
  fill+=vec3(.61,.48,.32)*field.g;
  fill+=vec3(.24,.31,.38)*field.b*roomDay;
  return fill;
}
`
