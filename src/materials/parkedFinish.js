import * as T from 'three'
import { environment } from './glazing'
import { receiveBikeShadow } from '../engine/bikeShadow'
import { haze } from './detail'
import { lampGlow } from '../engine/lighting'
import { vehicleTrim, trim, texel } from './parkedTrim'

// First byte selects painted, glazed or fixed-color parts. The other two
// carry the sheet coordinates. Reserve zero for surfaces without artwork.
export function paintParkedCar(mesh, { enamelEnd, wheels, faces, halfLength, belt }) {
  const { position, normal } = mesh.geometry.attributes
  const finish = new T.Uint8BufferAttribute(3 * position.count, 3, true)
  for (let i = 0; i < enamelEnd; i++) finish.setX(i, 1)
  for (const { start, kind, reverse } of faces) {
    const [l, t, r, b] = kind === 'glass' ? [0, 0, 1, 1] : trim[kind]
    for (let k = 0; k < 6; k++) {
      const i = start + k
      // Batch.quad emits A B C A C D.
      const right = (k === 1 || k === 2 || k === 4) !== reverse
      const top = k === 2 || k === 4 || k === 5
      if (kind === 'glass') finish.setXYZ(i, 0.5, right ? r : l, top ? b : t)
      else if (kind === 'door') {
        const x = (position.getZ(i) / halfLength + 1) / 2
        const y = (position.getY(i) - 0.36) / (belt - 0.36)
        texel(finish, i, l + x * (r - l), b - Math.min(1, y) * (b - t), 1)
      } else texel(finish, i, right ? r : l, top ? t : b)
    }
  }
  // Only the outer cap gets spokes. The tread and inner face stay dark.
  for (const { start, end, side, hubY, z, radius } of wheels) {
    for (let i = start; i < end; i++) {
      if (normal.getX(i) * side < 0.99) continue
      texel(
        finish,
        i,
        80 + ((position.getZ(i) - z) * 77 * side) / radius,
        80 - ((position.getY(i) - hubY) * 77) / radius,
      )
    }
  }
  mesh.geometry.setAttribute('carFinish', finish)
  mesh.material = mesh.material.clone()
  // The closed body can now cast from its back faces. Sampling the front
  // faces of the same car produced dark bands across the paint in sunlight.
  mesh.material.side = T.FrontSide
  mesh.material.onBeforeCompile = clearcoat
  return mesh
}

// Share the procedural sky strip with the campus glazing. Reflection moves
// with the eye and falls away after dark, even for the instanced cars.
function clearcoat(shader) {
  haze(shader)
  lampGlow(shader)
  shader.vertexShader =
    'attribute vec3 carFinish; varying vec3 surfaceTag;\n' +
    shader.vertexShader.replace(
      '#include <color_vertex>',
      '#include <color_vertex>\n surfaceTag=carFinish; if(carFinish.x<.75) vColor.rgb=color;',
    )
  // The body and trim share this program. Derive the world position
  // from the view vector after instancing, just as for the moving cab.
  receiveBikeShadow(shader, 'cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz')
  shader.uniforms.vehicleTrim = { value: vehicleTrim() }
  shader.uniforms.coatSky = { value: environment() }
  shader.fragmentShader =
    'varying vec3 surfaceTag; uniform sampler2D coatSky, vehicleTrim;\n' +
    shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        bool glass = surfaceTag.x>.25 && surfaceTag.x<.75;
        if(!glass && surfaceTag.y>.005){
          vec3 trim = texture2D(vehicleTrim,surfaceTag.yz).rgb;
          // Subpixel details tend to sample the neighbor on the sheet.
          // Fade them back to their panel color as the footprint grows.
          vec2 footprint=fwidth(surfaceTag.yz)*vec2(textureSize(vehicleTrim,0));
          float fade = smoothstep(6.,25.,max(footprint.x,footprint.y));
          if (surfaceTag.x>.75) trim*=diffuseColor.rgb;
          diffuseColor.rgb=mix(trim,diffuseColor.rgb,fade);
        }`,
      )
      .replace(
        '#include <opaque_fragment>',
        `
    vec3 v=normalize(vViewPosition);
    vec3 r=reflect(-v,normal)*mat3(viewMatrix);
    vec3 sky=texture2D(coatSky,vec2(.5+atan(r.z,r.x)*.15915,.49+.59*r.y)).rgb;
    float edge=pow(1.-abs(dot(normal,v)),3.);
    float day=clamp(dot(irradiance,vec3(.21,.24,.17)),0.,1.);
    if(surfaceTag.x>.75)
      outgoingLight+=sky*day*(.042+.25*edge);
    else if(glass) {
      vec2 border = min(surfaceTag.yz,1.-surfaceTag.yz);
      float seal=smoothstep(.006,.012,border.x)*smoothstep(.025,.040,border.y);
      vec3 tint = sky*day*vec3(.242,.29,.318)*(.49+1.05*edge);
      float height = smoothstep(.0,.78,surfaceTag.z);
      outgoingLight=mix(outgoingLight*.18, (outgoingLight*.41+tint)*(.5+.81*height),seal);
    }
    #include <opaque_fragment>
  `,
      )
}
