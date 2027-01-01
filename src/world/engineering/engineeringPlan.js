// Central Engineering Services (#085). Absolute roof elevations from
// LA-B23 medians, fitted to the long seams in the May 2024 orthophoto.
// Split surveyed edges by interpolation, including the slight skew at i17.
export const westDeck=10.93, centerDeck=9.68, eastDeck=6.24, southDeck=5.72
export const seam=-180, returnSeam=-161.8, joint=173.96

export function engineeringRoof(p) {
  const along=(a,b,z)=>[a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]),z]
  const b=[p[9][0],seam], c=along(p[12],p[13],seam)
  const d=[joint,p[0][1]+(p[17][1]-p[0][1])*(joint-p[0][0])/(p[17][0]-p[0][0])]
  const e=[joint,returnSeam], f=along(p[8],p[9],returnSeam)
  const fields=[
    {ring:[...p.slice(0,8),d],deck:westDeck,rim:12.1},
    {ring:[d,e,f,p[9],b,c,...p.slice(13)],deck:centerDeck,rim:10.95},
    {ring:[p[9],p[10],p[11],p[12],c,b],deck:eastDeck,rim:7.5},
    {ring:[e,p[7],p[8],f],deck:southDeck,rim:7},
  ]
  const returns=[
    [p[7],e,westDeck,southDeck],[e,d,westDeck,centerDeck],
    [e,f,centerDeck,southDeck],[p[9],b,centerDeck,eastDeck],[b,c,centerDeck,eastDeck],
  ]
  return {fields,returns,plant:[],panels:[],peak:12.1,low:southDeck}
}
