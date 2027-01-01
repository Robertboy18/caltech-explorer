import { oval, radius, straight, trackColor } from './athletics'
import { Color } from 'three'

const f = n => n.toFixed(7)
const [x,z,a] = oval
const rgb = color => 'vec3('+new Color(color).toArray().map(f).join(',')+')'

// Use exactly the same local metres for the moving grass edge as for
// lane paint. The circle centres are half a straight from the midpoint.
export const trackFrame = point => `
  const float halfStraight=${f(straight/2)}, inside=${f(radius)};
  const float c=${f(Math.cos(a))}, s=${f(Math.sin(a))};
  vec2 q=mat2(c,-s,s,c)*(${point}-vec2(${f(x)},${f(z)}));
  float ring=length(vec2(max(0.,abs(q.x)-halfStraight),q.y))-inside;
`

// The general planting pass would put a paved curb between turf and
// rubber. Only replace its narrow transition. The separate decal above
// still supplies all the race, throwing circle and soccer markings.
export const trackEdge = `
#ifndef DISTANT_SURFACE
  if(x> -198. && x< -30. && z>466. && z<539. && sharp>0.) {
    ${trackFrame('campus')}
    // Both steps of the east apron share one north boundary. Blend
    // across exposed edges only, never down the overlap at y = -6.35.
    float rubberEdge=max(max(ring,-76.1-q.x),
      min(q.y+11.2,max(min(q.x-54.3,-6.3-q.y),min(q.x-60.6,10.6-q.y))));
    float edgeWeight=sharp*(1.-smoothstep(.77,1.45,abs(rubberEdge)));
    float bladeWidth=clamp(1000.*(length(mapDx)+length(mapDy)),.007,.26);
    float rubber=smoothstep(-bladeWidth,bladeWidth,rubberEdge);
    // Match the clipped 3 m mowing bands in athletics.js.
    float stripe=1.5-abs(mod(q.y+1.5,6.)-3.);
    vec3 turf=mix(${rgb('#78a14e')},${rgb('#83ab56')},1.-smoothstep(-bladeWidth,bladeWidth,stripe));
    base=mix(base,mix(turf,${rgb(trackColor)},rubber),edgeWeight);
    lawnMask=mix(lawnMask,1.-rubber,edgeWeight);
    pavement*=1.-edgeWeight;
  }
#endif
`
