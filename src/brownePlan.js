// Heights relative to the west terrace. B23 medians are 4.2–4.3 m over the
// low wing and 6.0–6.3 m behind it, with an additional north portal cap.
export const lowDeck = 4.27,
  mainDeck = 6.19,
  portal = 6.58
export const front = 158.66,
  entryZ = 10.1
export const porchX = 163.9,
  porchZ = -5.22
export const windows = [-7.42, -4.86, -2.55, 2.55, 5.06, 7.59]

export function browneHeight(x, z) {
  if (x <= 166.02 && z <= 0.75) return portal
  if (x >= 165.88 && x <= 167 && z >= 0.65 && z <= 2.1) return mainDeck
  if (x >= 166 && x <= 186 && z < 1.15) return 3.9 + (z + 7.28) * 0.27
  if (x >= 167 && x <= 195.3 && z >= 1.15 && z <= 19.55) return mainDeck
  if (x >= 195 && x <= 202.84 && z >= 1.79 && z <= 10.48) return mainDeck
  return lowDeck
}
