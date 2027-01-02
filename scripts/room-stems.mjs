// Bake only. Capture exactly the lower cylinders used by the scene, including
// leaning, forked and seeded trunks. Preserve the full client collision map.
export function surveyTrunks(contacts, ground, stems) {
  return {
    circle(x, z, r, low, high) {
      contacts.circle(x, z, r, low, high)
      const y = ground(x, z)
      if (low > y + 2.1 || high < y) return
      const u = Math.round(x * 100),
        v = Math.round(z * 100)
      // Expand by the actual error of moving the centre to the centimetre grid.
      stems.push([u, v, Math.ceil(r * 100 + Math.hypot(x * 100 - u, z * 100 - v))])
    },
  }
}
