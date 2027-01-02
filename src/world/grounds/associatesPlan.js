// Shared by the ground atlas, foliage cutout and procedural paving.
export const court = [.21,5.07,22.48,45.99]
export const terraceEnd = 18.12
export const lowerSand = [3.04,terraceEnd,20.74,43.02]
export const gardenFloor = (x,z)=>x>court[0] && x<court[2] && z>court[1] && z<court[3]
export const stairAxis=12.1, stairHead=17.766, treadDepth=.46
export const stairFoot=stairHead+3*treadDepth
