import * as THREE from 'three'

// Perforated concrete screen. Proportions are fractions of one square cell.
const columns=30, rows=25
const cellPixels=64, tilePixels=cellPixels*2
const frame=.075, slab=.065, lip=.045, fade=.35
const cream=[237,229,218], trim=[221,208,189], sill=[168,141,112]
const brown=[74,51,36], deep=[31,21,16]

// Reuse a small shade ramp instead of allocating a colour per texel.
const shades=Array.from({length:64},(_,j)=>brown.map((c,i)=>Math.round(c+(deep[i]-c)*j/63)))

// x and y run right and up within a cell; odd cells mirror the slab.
function cellColor(x,y,odd){
  const across=(y-(odd?1-x:x))/Math.SQRT2
  if(Math.min(x,1-x,y,1-y)<frame)return cream
  if(Math.abs(across)<slab)return trim
  // Each void has a sunlit ledge below and falls into shade above it.
  const rise=across>0?across-slab:y-frame
  if(rise<lip)return sill
  const shade=Math.min(1,rise/fade)
  return shades[Math.round(shade*63)]
}

// Two by two cells hold the full checkerboard repeat.
function screenTexture(){
  const data=new Uint8Array(tilePixels*tilePixels*4)
  for(let j=0;j<tilePixels;j++)for(let i=0;i<tilePixels;i++){
    const odd=(Math.floor(i/cellPixels)+Math.floor(j/cellPixels))%2===1
    const x=(i%cellPixels+.5)/cellPixels,y=(j%cellPixels+.5)/cellPixels
    const offset=(j*tilePixels+i)*4
    data.set(cellColor(x,y,odd),offset)
    data[offset+3]=255
  }
  const texture=new THREE.DataTexture(data,tilePixels,tilePixels)
  texture.colorSpace=THREE.SRGBColorSpace
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping
  texture.magFilter=THREE.LinearFilter
  texture.minFilter=THREE.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.anisotropy=4
  texture.needsUpdate=true
  return texture
}

// Corners run counterclockwise from the lower left, seen from outside each face.
function screenGeometry({left,right,front,back,bottom,top,cap}){
  const low=bottom+cap,high=top-cap,u=columns/2,v=rows/2
  const face=(from,to,z)=>[from,low,z, to,low,z, to,high,z, from,high,z]
  const attribute=(values,size)=>new THREE.Float32BufferAttribute(values,size)
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',attribute([...face(right,left,front),...face(left,right,back)],3))
  geometry.setAttribute('normal',attribute([-1,1].flatMap(z=>[0,0,z,0,0,z,0,0,z,0,0,z]),3))
  geometry.setAttribute('uv',attribute([0,1].flatMap(()=>[0,0,u,0,u,v,0,v]),2))
  geometry.setIndex([0,1,2,0,2,3,4,5,6,4,6,7])
  return geometry
}

/**
 * Adds both long faces of the screen as one draw. The caller supplies the backing and caps.
 * @param {THREE.Object3D} scene
 * @param {{left:number,right:number,front:number,back:number,bottom:number,top:number,cap:number}} bounds
 * @returns {THREE.Mesh}
 */
export function flightScreen(scene,bounds){
  const mesh=new THREE.Mesh(screenGeometry(bounds),
    new THREE.MeshLambertMaterial({map:screenTexture()}))
  mesh.receiveShadow=true
  scene.add(mesh)
  return mesh
}
