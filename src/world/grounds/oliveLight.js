// 4096 sky directions per unique corner, baked by scripts/bake-olive.py
// through the alpha masks of the other 67 sprays. UV order BL BR TR TL.
// Stored separately from sunlight so the existing day/night and wind still work.
const exposure = [
  148,141,196,210,147,83,182,206,150,138,192,206,149,113,208,213,
  129,104,174,200,119,86,103,206,133,31,148,196,139,74,74,180,
  127,55,146,205,112,30,57,116,119,43,80,90,76,10,194,159,
  111,72,79,44,86,36,109,158,29,60,48,67,60,55,100,94,
  42,50,94,180,59,97,82,143,10,60,176,212,65,120,85,108,
  31,86,110,156,12,70,140,95,79,155,163,94,36,116,155,177,
  76,136,203,122,41,111,194,140,39,115,238,244,112,131,140,209,
  24,95,234,251,53,83,205,221,108,93,205,225,120,67,212,247,
  143,75,230,220,109,62,220,215,110,86,236,249,112,46,188,219,
  60,35,244,250,116,48,179,222,118,91,253,254,81,9,219,189,
  44,105,246,225,63,73,227,193,74,78,204,200,37,48,247,247,
  7,36,177,190,47,75,240,231,42,51,223,243,19,108,188,215,
  38,48,182,234,34,52,130,191,49,71,246,243,11,98,217,247,
  144,143,189,231,43,136,119,253,75,125,212,213,162,126,254,254,
  159,134,255,255,130,173,255,255,139,212,255,255,87,89,255,255,
  103,74,254,255,133,213,255,255,140,124,253,254,155,149,254,254,
  116,155,255,255,106,102,255,255,111,201,255,255,171,191,239,225,
]
const corners = [0,1,2,0,2,3]
export function tintOlive(geometry) {
  const color = geometry.attributes.color
  if (color.count !== exposure.length * 1.5) return false
  for (let i=0; i<color.count; i++) {
    const sky = exposure[Math.floor(i/6)*4 + corners[i%6]] / 255
    // Lift the exposed silvery tips while retaining light in the understorey.
    const value = .65 + .62*sky
    color.setXYZ(i,color.getX(i)*value,color.getY(i)*value,color.getZ(i)*value)
  }
  return true
}
