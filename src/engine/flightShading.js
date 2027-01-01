// A district and a ground tile can span hundreds of metres. Only specialize
// a whole draw once even its nearest corner or face is beyond the last fade.
// Allow another metre for projection, sampling and floating point error.
const materials = new WeakMap()

export function flightMaterials(base, distance) {
  const variants = [base]
  for (let i = 1; i <= 3; i++) {
    const material = base.clone()
    material.onBeforeCompile = base.onBeforeCompile
    material.defines = { ...base.defines }
    if (i & 1) material.defines.DRY_DAY_FLIGHT = 1
    if (i & 2) material.defines.DISTANT_SURFACE = 1
    material.userData.surfaceOrder = base.id
    variants.push(material)
  }
  materials.set(base, { variants, distance })
  return base
}

// Three sorts opaque meshes by material before depth. Keep the same tie
// breaks for overlapping pavement, roof trim and other coplanar details.
export function surfaceOrder(a, b) {
  return (
    a.groupOrder - b.groupOrder ||
    a.renderOrder - b.renderOrder ||
    (a.material.userData.surfaceOrder ?? a.material.id) -
      (b.material.userData.surfaceOrder ?? b.material.id) ||
    a.materialVariant - b.materialVariant ||
    a.z - b.z ||
    a.id - b.id
  )
}

export function flightShading(scene, prepare) {
  const draws = [],
    warmed = new Set()
  for (const mesh of scene.children) {
    const base = mesh.material
    const set = materials.get(base)
    if (!set || !(mesh.userData.staticTile || mesh.userData.districtInRange !== undefined)) continue
    draws.push({ mesh, base, set })
    if (warmed.has(base)) continue
    warmed.add(base)
    try {
      for (const variant of set.variants.slice(1)) {
        mesh.material = variant
        prepare(mesh)
      }
    } finally {
      mesh.material = base
    }
  }
  const active = []
  return (eye, daylight, draw, grounded = false) => {
    try {
      for (const item of draws) {
        const { mesh, base, set } = item
        if (!mesh.visible || mesh.material !== base) continue
        const far = mesh.geometry.boundingBox.distanceToPoint(eye) > set.distance
        // The close dry-day shader omits the rider shadow. A bicycle,
        // cart or walker needs the full shader within its 22 m reach.
        if (!far && (!daylight || grounded)) continue
        mesh.material = set.variants[(far ? 2 : 0) + (daylight ? 1 : 0)]
        active.push(item)
      }
      return draw()
    } finally {
      // Window views, close-up cameras and the next shadow pass all start
      // with the ordinary materials, even if the draw was interrupted.
      for (const { mesh, base } of active) mesh.material = base
      active.length = 0
    }
  }
}
