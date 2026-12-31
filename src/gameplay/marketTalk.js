// Patrons occupy the open side of the café. Only the person at the till
// can be reached across the counter. Tables are low enough to talk over.
export function conversation(patrons) {
  let held
  return ({x,z}, yaw, occupied, cashier) => {
    let best, score = Infinity
    const fx = Math.sin(yaw), fz = -Math.cos(yaw)
    function consider(id, px, pz) {
      const dx = px-x, dz = pz-z
      const d = Math.hypot(dx,dz)
      const keep = id === held
      if (d < .1 || d > (keep ? 3.15 : 2.85)) return
      const facing = (dx*fx+dz*fz)/d
      if (facing < (keep ? .22 : .53)) return
      const rank = d - facing*2 - (keep ? .36 : 0)
      if (rank < score) {
        score = rank
        best = id
      }
    }
    if (cashier && cashier.z < -2 && x >= 2.43 && x <= 4.6 && z < -3.7)
      consider('barista',cashier.x,cashier.z)
    if (x < 1.6 || z < -5.15) {
      for (let i = 0; i < occupied; i++) {
        const [px,pz] = patrons[i]
        consider(i,px,pz)
      }
    }
    held = best
    return best
  }
}
