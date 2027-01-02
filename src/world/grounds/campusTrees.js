// Planted groups in campus metres [east, south, species, estimated height].
export const terraceTrees = [[65.7,-117.3,4,14],[64.6,-115.9,4,12]]
export const oliveTrees = [
  [84,102,4,14],[98,102,4,15],[63,87,4,13],[79,86,4,14],[96,88,4,12],
  [70,94,0,10],[87,93,3,9],[103,94,0,9],
]
export const planterTree = [48.835,-189.03,4,14]
// Peaks of the B23 crowns in the garden on California. Stem positions and
// spread are estimates. The narrow rail keeps the sidewalk outside the bed.
export const wellTrees = [
  [-74.86,218.91,3,6.76,-.048,.037,'olive',1.14],
  [-59.97,219.29,3,5.61,.055,-.026,'olive',1.16],
]
export const campusTrees = [...terraceTrees,planterTree,...oliveTrees,...wellTrees]

export function trunkBarrier(x,z,height,pad){
  if(height>=4 || x<47 || x>105 || z< -191 || z>104)return false
  return campusTrees.some(([u,v])=>(x-u)**2+(z-v)**2<(.4+pad)**2)
}
