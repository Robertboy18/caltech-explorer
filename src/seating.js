// Keep the player's clear standing position while moving the eye to a chair.
// A step can then stand up without testing the middle of the chair for collisions.
export function seating(seats) {
  let seat
  function stand() {
    seat = undefined
  }
  return {
    get seat() {
      return seat
    },
    stand,
    action({ x, z }) {
      if (seat) return ['Stand up', stand]
      let nearest,
        distance = 0.965
      for (const candidate of seats) {
        const gap = Math.hypot(x - candidate.x, z - candidate.z)
        if (gap < distance) {
          nearest = candidate
          distance = gap
        }
      }
      if (nearest)
        return [
          'Sit down',
          () => {
            seat = nearest
          },
        ]
    },
  }
}
