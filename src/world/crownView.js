import { Vector4 } from 'three'

// Camera-only cover for grove.js's broadleaf sprays. Index the final
// foliage transforms, including shortened and leaning crowns. Nothing in
// this table belongs to the player's movement or the shared collision map.
export const chaseLength = Math.hypot(5, 1.15)
const cell = n => Math.floor(n / 16)
const key = (x,z) => x * 65536 + z

export function crownView() {
  const tiles = new Map()
  let ceiling = -Infinity
  function include(m) {
    for (let i=0; i<m.length; i+=16) {
      const height = Math.hypot(m[i+4],m[i+5],m[i+6])
      if (height < 4) continue // omitted instances and low plantings
      const x = m[i+12]+.68*m[i+4], y = m[i+13]+.68*m[i+5], z = m[i+14]+.68*m[i+6]
      const spread = Math.max(Math.hypot(m[i],m[i+1],m[i+2]), Math.hypot(m[i+8],m[i+9],m[i+10]))
      const r = .36*spread+.14, h = .32*height+.14
      const tree = {x,y,z, across:1/(r*r), up:1/(h*h)}
      const pad = r+chaseLength
      ceiling = Math.max(ceiling,y+h+chaseLength)
      for (let u=cell(x-pad);u<=cell(x+pad);u++) {
        for (let v=cell(z-pad);v<=cell(z+pad);v++) {
          const id = key(u,v)
          if (!tiles.has(id)) tiles.set(id,[])
          tiles.get(id).push(tree)
        }
      }
    }
  }

  // Cast the segment once per nearby crown instead of probing the leaves
  // at every step of the wall sweep. Evaluate each against the original
  // segment so overlapping trees give the same result in either order.
  function limit(p,dir,reach) {
    if (!reach || p.y>ceiling) return reach
    const near = tiles.get(key(cell(p.x),cell(p.z)))
    if (!near) return reach
    let length = reach
    for (const t of near) {
      const x=p.x-t.x, y=p.y-t.y, z=p.z-t.z
      const a=(dir.x*dir.x+dir.z*dir.z)*t.across+dir.y*dir.y*t.up
      const b=(x*dir.x+z*dir.z)*t.across+y*dir.y*t.up
      const c=(x*x+z*z)*t.across+y*y*t.up
      const d=Math.max(0,Math.min(-b/a,chaseLength))
      const nearest=(a*d+2*b)*d+c
      if (nearest>=1) continue
      // Inside dense foliage keep enough room to see the pilot. Walls
      // always win. The colour pass below clears the last few leaves.
      const entry=Math.max(2.1,(-b-Math.sqrt(Math.max(0,b*b-a*(c-1))))/a-.16)
      // Blend the sparse outer sprays. A tangent pan shouldn't snap to
      // the front of the tree when a single twig crosses the sight line.
      const w=Math.min(1,(1-nearest)/.4)
      length=Math.min(length,chaseLength+(entry-chaseLength)*w*w*(3-2*w))
    }
    return length
  }
  return { include,limit }
}

const leafLens = { value:new Vector4(0,0,0,0) }
export function setLeafView(eye,arm) {
  leafLens.value.set(eye.x,eye.y,eye.z,arm>.65 ? arm*5/chaseLength : 0)
}

// Apply only to the local chase eye. The depth pass, water reflections
// and all load-bearing branches keep the full silhouette.
export function chaseLeaves(shader,wood=false) {
  shader.uniforms.leafLens = leafLens
  if (wood) {
    shader.vertexShader = 'attribute float twig; varying float vTwig;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTwig=twig;')
    shader.fragmentShader = 'varying float vTwig;\n' + shader.fragmentShader
  }
  shader.fragmentShader = 'uniform vec4 leafLens;\n' + shader.fragmentShader.replace(
    '#include <alphatest_fragment>', `
    #include <alphatest_fragment>
    if (${wood?'vTwig>.5 && ':''}leafLens.w>0. && vViewPosition.z<leafLens.w+.25 &&
        distance(leafLens.xyz,cameraPosition)<.01) {
      // The chase arm is 5 m back and 1.15 m up at full extension.
      vec2 offset=vViewPosition.xy-vec2(0.,.23)*vViewPosition.z;
      float edge=length(offset);
      float radius=.46+.102*leafLens.w;
      float passage=1.-smoothstep(radius,radius+.48,edge);
      float fade=1.-smoothstep(leafLens.w-.20,leafLens.w+.25,vViewPosition.z);
      float cut=max(passage,1.-smoothstep(.9,1.55,vViewPosition.z))*fade;
      // Thin the silhouette using its own spray colour. A screen-door
      // pattern here turns the bright sky into a grid as the pilot turns.
      float cover=clamp(.18+.34*diffuseColor.a+1.6*(diffuseColor.g-.09),.18,.89);
      if(cover<cut) discard;
    }`)
}
