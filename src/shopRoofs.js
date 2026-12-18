// The eave rectangles also close the soffits. The four inset points can
// collapse to a ridge line (hip), two gable ends, or a single pitched sheet.
export function shopRoofs(b, o) {
  const office = o.code === '083' || o.code === '084'
  const trim = office ? '#805b3c' : o.shop.cap ? '#d5c7ae' : '#978875'
  const roofing = office ? '#898275' : o.shop.cap ? '#a1a198' : '#928775'
  for (const { l, t, r, d, eave, peak, bottom, u, v, shed } of o.shop.sections) {
    const x = (l + r) / 2,
      z = (t + d) / 2
    const housing = bottom > o.shop.floor + 1
    const edge = housing ? '#afa99a' : trim
    const plate = eave - bottom
    const lip = Math.min(0.065, plate / 3)
    b.box(x, bottom + (plate - lip) / 2, z, r - l, plate - lip, d - t, edge)
    b.box(
      x,
      eave - lip / 2,
      z,
      r - l + 0.054,
      lip,
      d - t + 0.054,
      peak === eave ? roofing : '#675f55',
    )
    if (peak === eave) continue
    const base = [
      [l, eave, t],
      [r, eave, t],
      [r, eave, d],
      [l, eave, d],
    ]
    const south = shed ? d : d - v
    const ridge = [
      [l + u, peak, t + v],
      [r - u, peak, t + v],
      [r - u, peak, south],
      [l + u, peak, south],
    ]
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4,
        a = base[i],
        c = base[j],
        p = ridge[i],
        q = ridge[j]
      const end = i % 2 ? !u : !v || (shed && i === 2)
      const finish = end ? edge : roofing
      for (const pt of [a, c, q]) b.vertex(...pt, finish)
      if (Math.hypot(p[0] - q[0], p[2] - q[2]) > 0.001)
        for (const pt of [a, q, p]) b.vertex(...pt, finish)
    }
  }
}
