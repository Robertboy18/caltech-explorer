// Campus heights in metres. Only flight and saved views check these upper
// projections. The walk and cycle lanes run below the entrances.
const keck = {
  west:56.14, east:60.59, center:-71.31, reach:7.1,
  ribs:58.46, upper:6.35, edge:57.28, inset:3.38,
  soffit:2.94, fascia:2.921, ledge:3.3, roof:12.3,
}

// Keep the three broad faces. A hanging lamp may stop the local camera
// slightly earlier, but never close the whole walk at the lamp height.
export function keckPanels(solid, base) {
  const { west, east, center, reach, ribs, upper, edge, inset, soffit, fascia, ledge, roof } = keck
  solid(west,ribs,center-upper,center+upper,base+roof,base+ledge)
  solid(edge,east,center-reach,center+reach,base+ledge,base+fascia)
  solid(west,edge,center-inset,center+inset,base+ledge,base+soffit)
}

export function labOverhang(o, x, z, bottom, top) {
  if (o.code === '078') {
    // Keck east. The covered walk is open beneath the soffit. Allow a
    // camera radius around the projecting fascia and the six upper ribs.
    const offset = Math.abs(z - keck.center)
    if (offset > keck.reach || x < keck.west || x > keck.east) return
    if (offset < keck.upper && x < keck.ribs && top > o.base + keck.ledge && bottom < o.base + keck.roof)
      return o.base + keck.roof
    if (bottom < o.base + keck.ledge && (offset < keck.inset || x > keck.edge)) {
      const lamp = Math.abs(offset - 1.25) < .27 && Math.abs(x - 58.78) < .27
      const underside = lamp ? 2.901 : x > keck.edge ? keck.fascia : keck.soffit
      if (top > o.base + underside) return o.base + keck.ledge
    }
    return
  }
  if (o.code === '022' && z > 461.53 && z < 494.96) {
    const offset = o.bounds[0] - x
    if (offset < -0.01 || offset > 1.06) return
    // The fluted western skirt leans back into the ribbon glazing.
    const base = o.base
    if (offset < 0.61 && top > base + 7.33 && bottom < base + o.h + 0.1) return base + o.h + 0.1
    const lean = Math.min(1, Math.max(0, (1.04 - offset) / 0.64))
    const upper = base + 5.11 + 0.82 * lean
    if (bottom < upper && top > base + 2.03) return upper
    return
  }
  if (o.code === '021' && z > 163.1 && z < 182.98 && x > -221.57 && x < -219.2) {
    const roof = o.base + o.h
    if (top > roof - 0.18 && bottom < roof + 0.18) return roof + 0.18
    if (z < 164.39 || z > 181.72 || x > -219.71) return
    // Vertical piers between the high cells, and the balcony doors behind the rail.
    if (x > -220.18 && bottom < roof && top > roof - 3.11 && z > 166 && z < 180.12) return roof
    if (x > -219.98 && Math.abs(z - 172.87) < 1 && bottom < 8.91 && top > 5.89) return 8.91
    if (bottom < 6.99 && top > 5.61 && Math.hypot(x + 219.76, z - 172.87) < 1.74) return 6.99
    // The two ends curve down to meet the wall.
    const edge = Math.min(z - 164.52, 181.59 - z)
    if (top > (edge < 1.82 ? 3.45 : 4.35) && bottom < 4.77) return 4.77
  }
  if (o.code === '081' && x > 89.5 && x < 92.99 && z > -126 && z < -79.3) {
    // Sample the fourteen window strips independently. Two stop at the canopy.
    if (x > 92.64 && bottom < o.base + 12.81) {
      const pitch = 46.69 / 14,
        u = z + 125.99
      const i = Math.floor(u / pitch)
      if (
        Math.abs(u - (i + 0.5) * pitch) < 0.65 &&
        top > (i === 2 || i === 3 ? 4.2 : o.base + 0.22)
      )
        return o.base + 12.81
    }
    if (z > -120.57 && z < -111.53 && top > 3.75 && bottom < 4.21) return 4.21
  }
}
