import { Vector2 } from 'three'
import { grain } from './grain'
import { roomWash } from '../interiors/roomLight'

// Work before the room's exterior transform. A door and a pencil made
// from the same box should have the same size pores, even in reflections.
const varyings = `
varying vec3 finishPoint, finishNormal;
varying vec2 finishUv;
`
const projection = `
  mat3 axes = mat3(instanceMatrix);
  vec3 span = max(vec3(.0001),vec3(length(axes[0]),length(axes[1]),length(axes[2])));
  finishPoint = (instanceMatrix*vec4(position,1.)).xyz;
  finishNormal = normalize(axes*(normal/(span*span)));
  vec2 size;
  #ifdef ROOM_PLANAR
    // Use the flat face even at the bevel of a rounded box.
    vec3 face = abs(normal);
    size = face.y>max(face.x,face.z) ? span.xz : face.x>face.z ? span.zy : span.xy;
  #else
    // Round tops have disc UVs. Sides unwrap along the perimeter.
    size = abs(normal.y)>.9999 ? span.xz : vec2(3.14159*max(span.x,span.z),span.y);
  #endif
  finishUv = (uv-.5)*size;
  #ifdef ROOM_WOOD
    if(size.x>size.y) finishUv = finishUv.yx;
  #endif
  finishUv += instanceMatrix[3].xz + instanceMatrix[3].y*vec2(.23,.41);
  vec2 pores = finishUv / ROOM_REPEAT;
  #ifdef ROOM_WOOD
    vMapUv = finishUv/vec2(1.14,2.7);
  #endif
  #ifdef USE_BUMPMAP
    vBumpMapUv = pores;
  #endif
  #ifdef USE_SPECULARMAP
    vSpecularMapUv = pores;
  #endif
`
const patina = `
  vec4 fleck = texture2D(roomGrain, finishUv/1.74)-.5;
  float wash = texture2D(roomGrain,finishUv/6.7).a-.5;
  #ifdef ROOM_WOOD
    float vein = texture2D(roomGrain,finishUv*vec2(1.21,.084)+.018*fleck.a).a-.5;
    diffuseColor.rgb *= vec3(1.1,1.28,1.56)*(1.+.54*vein+.25*fleck.a+.17*fleck.r);
  #elif defined(ROOM_CLOTH)
    diffuseColor.rgb *= 1.+.32*fleck.b+.28*fleck.r+.42*fleck.a+.18*wash;
  #else
    diffuseColor.rgb *= 1.+ROOM_GRAIN*(.30*fleck.r+.10*fleck.b+.26*fleck.a+vec3(.22,.27,.32)*wash);
  #endif
`

export function finishRoomMaterial(material, shape, field) {
  const name = material.name
  material.defines = {
    ...material.defines,
    ROOM_REPEAT: name === 'upholstery' ? '.56' : name === 'leather' ? '.38' : '1.68',
    ROOM_GRAIN: name === 'metal' ? '.25' : name === 'granite' ? '.45' : name === 'matte' ? '.49' : '1.0',
  }
  if (shape === 'box' || shape === 'rounded') material.defines.ROOM_PLANAR = 1
  if (name === 'wood') material.defines.ROOM_WOOD = 1
  if (name === 'upholstery' || name === 'leather') material.defines.ROOM_CLOTH = 1
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, field, { roomGrain: { value: grain() } })
    shader.vertexShader =
      varyings +
      shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n' + projection)
    shader.fragmentShader =
      varyings +
      roomWash +
      'uniform sampler2D roomGrain;\n' +
      shader.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + patina)
        .replace(
          '#include <opaque_fragment>',
          'outgoingLight*=roomWash(finishPoint,normalize(finishNormal));\n#include <opaque_fragment>',
        )
  }
}

// Keep the same contact falloff and aggregate when the planar reflection
// is off. The floor canvas already contains painted markings and shadows.
export function floorFinish(field, left, back, width, depth) {
  const uniforms = {
    ...field,
    roomGrain: { value: grain() },
    floorCenter: { value: new Vector2(left + width / 2, back + depth / 2) },
  }
  // Local +Z is height before the floor rotates into the room. This
  // also follows the slope under auditorium seats.
  const vertex = 'varying vec3 slabPoint; uniform vec2 floorCenter;\n'
  const project = 'slabPoint = vec3(floorCenter.x+position.x,position.z,floorCenter.y-position.y);'
  const shader =
    roomWash +
    `
    uniform sampler2D roomGrain;
    varying vec3 slabPoint;
    vec3 floorTint() {
      vec2 p = slabPoint.xz;
      vec4 dust = texture2D(roomGrain,p/1.64)-.5;
      float cloud = texture2D(roomGrain,p/5.8).a-.5;
      return roomWash(slabPoint,vec3(0.,1.,0.))*
        (1.+.31*dust.r+.13*dust.b+.19*dust.a+.18*cloud);
    }
  `
  return { uniforms, vertex, project, shader }
}
