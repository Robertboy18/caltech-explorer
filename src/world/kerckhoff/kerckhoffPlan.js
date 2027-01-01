// Wilson Avenue. The surveyed west wall is almost parallel to the street.
// A low sandstone parapet occupies the former straight-on route.
export const kerckhoffEntryZ = 64.56
export const kerckhoffSill = 1.38
export const kerckhoffBack = -210.75
export const kerckhoffHead = 2.915

export const kerckhoffRecess = (x,z) =>
  x > -212.3 && x < kerckhoffBack && Math.abs(z-kerckhoffEntryZ)<1.047
