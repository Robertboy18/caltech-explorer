// Local metres. The two openings extend the original 057 room, keeping
// the entrance, seat numbering and coordinates in the dining hall.
export const hallWidth = 5.9, hallDepth = 11.2
export const gardenExit = 15.46, lawnExit = 13.76

export function flemingExit(x, z) {
  return (z > hallDepth - .53 && z < hallDepth && Math.abs(x) < 1.2) ||
    (Math.abs(x) > hallWidth - .57 && Math.abs(z - (x < 0 ? gardenExit : lawnExit)) < .93)
}

// Last usable row in the original room, including its wall clearance.
export const diningLimit = hallDepth - .32
