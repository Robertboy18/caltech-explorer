import { DataArrayTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RedFormat, RGFormat } from 'three'
import { finishPixels, layers, mapSize } from './finishPixels'

// One sampler for all finishes in a district. Each array slice gets its own
// mip chain, so distant wood can never bleed into an adjacent pane of glass.
let maps
const uvPairs = new Map()
function filter(texture) {
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.anisotropy = 4
  return texture
}

export function finishMaps(schedule) {
  if (maps) return maps
  maps = filter(new DataArrayTexture(null, mapSize, mapSize, layers.length))
  maps.format = RGFormat
  if (schedule) schedule(maps, finishPixels, () => {
    for (const [name, pair] of uvPairs) unpack(name, pair)
  })
  else {
    maps.image.data = finishPixels()
    maps.needsUpdate = true
  }
  return maps
}

// Regular UV meshes use Three's native Phong maps. Split only the layers
// they actually use, sharing the textures across rooms and planting tiles.
function unpack(name, { bumpMap, specularMap }) {
  const count = mapSize * mapSize, start = layers.indexOf(name) * count * 2
  const data = maps.image.data
  for (const [channel, texture] of [bumpMap, specularMap].entries()) {
    const pixels = new Uint8Array(count)
    for (let i = 0; i < count; i++) pixels[i] = data[start + 2*i + channel]
    texture.image.data = pixels
    texture.needsUpdate = true
  }
}

export function uvFinish(name, bumpScale) {
  if (!uvPairs.has(name)) {
    const channel = () => filter(new DataTexture(null, mapSize, mapSize, RedFormat))
    const pair = { bumpMap: channel(), specularMap: channel() }
    uvPairs.set(name, pair)
    if (finishMaps().image.data) unpack(name, pair)
  }
  return { ...uvPairs.get(name), bumpScale }
}

// Estimated repeat length in metres, height range in millimetres, normal
// incidence reflectance and Blinn-Phong exponent. Mortar uses the same grid
// as the color shader and is recessed separately, in world units.
export const finishes = {
  plaster:   [2.35, 9, .043, 11],
  glass:     [3.8, 1.1, .064, 126],
  timber:    [1.68, 4.6, .065, 25],
  metal:     [1.54, 1.1, .32, 74],
  stone:     [2.48, 10, .064, 19],
  panel:     [2.2, 2.3, .075, 43],
  aggregate: [2.15, 10, .058, 17],
  patina:    [1.94, 5.4, .16, 28],
  varnish:   [1.71, 2.9, .134, 47],
  bronze:    [1.52, 1.8, .31, 52],
  brick:     [1.5, 5.6, .052, 15],
  mulch:     [1.63, 14, .028, 7],
  cloth:     [.67, 1.2, .031, 8],
  limestone: [2.56, 8, .062, 21],
  tile:      [1.75, 4, .102, 36],
  concrete:  [2.46, 8, .064, 18],
  asphalt:   [1.7, 6, .06, 13],
  turf:      [1.43, 9, .041, 12],
  bark:      [1.86, 17, .042, 9],
  leaf:      [.52, 1.7, .073, 23],
}
const profiles = layers.map((name, i) => {
  const [span, height, reflectance, power] = finishes[name]
  return `const Surface m_${name}=Surface(${i}.,${span},${height / 1000},${reflectance},${power}.);`
}).join('\n')

const header = `
uniform highp sampler2DArray finishAtlas;
const float brickTone=.81;
struct Surface { float layer; float span; float height; float shine; float power; };
${profiles}

// Compare neighbouring height samples before lighting. Project the two
// slopes back onto the tangent plane, including on angled and curved faces.
vec2 surfaceMaps(Surface m, vec3 p, vec3 n, float recess, inout vec3 shadingNormal){
  #ifdef DISTANT_SURFACE
    // At zero weight the normal still goes through the final normalization.
    shadingNormal=normalize(shadingNormal);
    return vec2(0.,m.power);
  #else
  // The same result at zero weight, without reading the maps.
  float nearWeight=1.-smoothstep(26.,93.,length(vViewPosition));
  if(nearWeight<=0.){
    shadingNormal=normalize(shadingNormal);
    return vec2(0.,m.power);
  }
  bool top=abs(n.y)>.74;
  vec3 u=top||abs(n.z)>=abs(n.x)?vec3(1,0,0):vec3(0,0,1);
  vec3 v=top?vec3(0,0,1):vec3(0,1,0);
  vec2 uv=vec2(dot(u,p),dot(v,p))/m.span;
  vec3 coord=vec3(uv,m.layer);
  vec2 data=texture(finishAtlas,coord).rg;
  // Use a constant physical step even when the mip level changes.
  const float texel=1./${mapSize}.;
  float du=texture(finishAtlas,coord+vec3(texel,0,0)).r-data.r;
  float dv=texture(finishAtlas,coord+vec3(0,texel,0)).r-data.r;
  vec3 slope=(du*u+dv*v)*(${mapSize}.*m.height/m.span);
  slope-=n*dot(n,slope);
  // Gradient of the antialiased joint mask on this surface. Clamp the
  // bevel at silhouettes and where the paving changes material.
  vec3 X=dFdx(p), Y=dFdy(p);
  vec3 a=cross(Y,n), b=cross(n,X);
  float det=dot(X,a);
  vec3 bevel=(a*dFdx(recess)+b*dFdy(recess))*sign(det)/max(abs(det),1e-9);
  slope-=bevel*min(.006,.48/max(.001,length(bevel)));
  shadingNormal=normalize(shadingNormal-nearWeight*mat3(viewMatrix)*slope);
  float spec=data.g*(1.-.88*clamp(recess,0.,1.))*nearWeight;
  return vec2(spec*m.shine,m.power);
  #endif
}
`

const wall = `
  Surface finish=m_plaster;
  float recess=0.;
  vec2 face=vec2(dot(pointOnWall.xz,vec2(.933,.97)),pointOnWall.y);
  // Furniture shares timber's color, patina and sheen. Its slats are
  // already modeled individually, so skip the siding joint mask.
  int id=int(finishId+.5);
  bool furnitureSide=id==21 && abs(flatWorld.y)<.74;
  float pane=id==21?2.:id==22?3.:id==24?11.:finishId;
  if(id==1 || (id>=5&&id<=8) || id==17 || id==18) finish=m_glass;
  else if(id==2 || id==21){
    finish=m_timber;
    if(furnitureSide) finish.height*=.22;
    if(id==2 && abs(flatWorld.y)<.74) recess=grout(face*vec2(7.,.19),.038);
  }else if(id==3 || id==22){
    finish=m_metal;
    if(id==22) finish.height*=.18;
  }
  else if(id==4 || id==23) {
    finish=m_stone;
    if(id==23) finish.height*=.15;
  }
  else if(id==9) finish=m_panel;
  else if(id==10) finish=Surface(0.,1.,0.,0.,1.);
  else if(id==11 || id==24) {
    finish=m_aggregate;
    // The pool walk has fine, almost flush chips. Use the same map as
    // the rough walls with a smaller repeat and much shallower relief.
    if(id==24) { finish.span*=.43; finish.height*=.11; }
  }
  else if(id==12) finish=m_patina;
  else if(id==13) finish=m_varnish;
  else if(id==14) finish=m_bronze;
  else if(id==15 || id==20){
    if(id==15) finish=m_brick; else finish=m_limestone;
    vec2 block=face/(id==15?vec2(.211,.089):vec2(1.65,.75));
    block.x+=.5*mod(floor(block.y),2.);
    recess=grout(block,id==15?.052:.014);
  }else if(id==16) finish=m_mulch;
  else if(id==19) finish=m_cloth;
  else if(flatWorld.y>.56&&vColor.r>2.05*vColor.g) finish=m_tile;
  else if(abs(flatWorld.y)>.74 || (vColor.r>.28&&vColor.r-vColor.b<.1)){
    finish=m_concrete;
    if(abs(flatWorld.y)<.1) recess=grout(face/vec2(2.48,1.24),.003);
    else if(abs(flatWorld.y)>.99 && vColor.r>.19) recess=grout(pointOnWall.xz/1.87,.004);
  }
  vec2 response=surfaceMaps(finish,pointOnWall,flatWorld,recess,normal);
  // Half-metre barrel runs lean the normal across the slope, so the sun still
  // ribs a clay roof where the tile maps have faded.
  if(finish.layer==m_tile.layer && flatWorld.y<.998 && vColor.g>1.1*vColor.b){
    vec2 down=flatWorld.xz/max(.001,length(flatWorld.xz));
    vec3 across=vec3(down.y,0.,-down.x);
    float column=dot(pointOnWall,across)*2.;
    float wave=sin(column*6.2832)*(1.-smoothstep(.22,.5,fwidth(column)))
      *smoothstep(12.,45.,length(vViewPosition));
    normal=normalize(normal+mat3(viewMatrix)*across*(.38*wave));
  }
`

const ground = `
  Surface finish=m_concrete;
  float recess=max(paverJoint,pavement*seam);
  if(verge<=0.) { finish=m_asphalt; recess=0.; }
  else if(exposedStone) finish=m_aggregate;
  else if(soil>.45) finish=m_mulch;
  else if(lawnMask>.45) finish=m_turf;
  else if(flagstone) finish=m_stone;
  else if(firedClay) finish=m_brick;
  else if(pavement<.2 && base.r<.22) finish=m_asphalt;
  recess*=1.-max(soil,lawnMask);
  vec2 response=surfaceMaps(finish,terrainPoint,flatWorld,recess,normal);
`

const bark = `
  vec3 trunkPoint=cameraPosition-vViewPosition*mat3(viewMatrix);
  vec2 response=surfaceMaps(m_bark,trunkPoint,flatWorld,0.,normal);
`

// Keep Three's lighting and shadow loops. The Phong chunks add a view-
// dependent lobe to Lambert's diffuse term using the same shadowed lights.
export function mappedLighting(shader, surface) {
  shader.uniforms.finishAtlas = { value: finishMaps() }
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <lights_lambert_pars_fragment>', '#include <lights_phong_pars_fragment>\n' + header)
    .replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      vec3 flatWorld=normalize(normal*mat3(viewMatrix));
      ${surface === 'terrain' ? ground : surface === 'bark' ? bark : wall}
      vec3 bumpedWorld=normalize(normal*mat3(viewMatrix));
    `)
    .replace('#include <lights_lambert_fragment>', `
      BlinnPhongMaterial material;
      material.diffuseColor=diffuseColor.rgb;
      material.specularColor=vec3(response.x);
      material.specularShininess=response.y;
      material.specularStrength=step(.0001,response.x);
    `)
}

export const highlights = `
  // Feather the sky lobe in shade. The direct component already includes
  // sun occlusion. Keep this separate from the emissive and wet passes.
  vec3 viewRay=normalize(vViewPosition);
  float grazing=1.-clamp(dot(normal,viewRay),0.,1.);
  float sky=clamp((reflect(-viewRay,normal)*mat3(viewMatrix)).y*.65+.38,0.,1.);
  outgoingLight+=reflectedLight.directSpecular
    +response.x*sky*(.32+1.8*grazing*grazing)*vec3(.66,.81,1.)*dayAmount;
`
