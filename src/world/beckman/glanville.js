import * as T from 'three'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { flowTime } from '../grounds/flow'
import { grain } from '../../materials/grain'
import { environment } from '../../materials/glazing'
import { glanville, basinRadius } from './glanvillePlan'

// Caltech Magazine's Fountain of Knowledge identifies a granite snub cube.
// Coordinates are the 24 rotations of one vertex, scaled to the photo.
export function snubCube() {
  const t = 1.839286755214161,
    vertices = []
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      for (const c of [-1, 1]) {
        const v = a * b * c > 0 ? [a, b / t, c * t] : [a / t, b, c * t]
        for (let i = 0; i < 3; i++) {
          vertices.push(new T.Vector3(...v).normalize())
          v.push(v.shift())
        }
      }
  return new ConvexGeometry(vertices)
}

// Gray and Schaefer's sculpture carries a film of water down the granite.
// The animated normal affects highlights. The underlying 38 facets, their
// edges and the silhouette stay completely still.
function wetGranite(night) {
  const material = new T.MeshStandardMaterial({
    color: '#272429',
    metalness: 0.117,
    roughness: 0.224,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grit = { value: grain() }
    shader.uniforms.neighborhood = { value: environment() }
    shader.uniforms.seconds = flowTime
    shader.uniforms.dusk = night
    shader.vertexShader =
      'varying vec3 granitePoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ngranitePoint=position;',
      )
    shader.fragmentShader =
      `
      varying vec3 granitePoint;
      uniform sampler2D grit,neighborhood;
      uniform float seconds,dusk;
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec3 q=granitePoint;
        vec2 sheet=vec2(q.x+.77*q.z, q.y-.54*q.z);
        vec3 grains=texture2D(grit,sheet*.71).rgb;
        float mica=clamp(.79+3.3*(grains.r-.49)+1.14*(grains.b-.5),.13,2.7);
        diffuseColor.rgb*=mica;
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        #include <normal_fragment_maps>
        vec3 outward=inverseTransformDirection(normal,viewMatrix);
        // Anchor the water to the stone, independent of camera direction.
        // Four wraps across the pedestal let the same streaks continue
        // over the seam and over neighboring planes of the snub cube.
        float around=.63661977*atan(q.x,q.z);
        vec2 course=vec2(around,q.y-.62*length(q.xz));
        vec2 run=course*vec2(.5,.143)+vec2(0.,seconds*.218);
        // Use local derivatives across the angular seam as well. The
        // periodic change from +2 to -2 should not blur an entire mip.
        vec2 gx=dFdx(run),gy=dFdy(run);
        gx.x-=2.*round(gx.x*.5);
        gy.x-=2.*round(gy.x*.5);
        float wake=textureGrad(grit,run,gx,gy).a-.5;
        vec2 repeatRate=vec2(1.5,.52);
        vec2 trickle=textureGrad(grit,run*repeatRate+vec2(wake*.021,.17*seconds),
          gx*repeatRate,gy*repeatRate).rg-.5;
        vec3 slope=vec3(outward.z,0.,-outward.x)*trickle.x+vec3(0.,trickle.y,0.);
        normal=normalize(normal+mat3(viewMatrix)*slope*.114);
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
        vec3 facet=inverseTransformDirection(normal,viewMatrix);
        vec3 mirrored=reflect(-eye,facet);
        float edge=pow(1.-clamp(dot(eye,facet),0.,1.),3.);
        vec2 uvStone=vec2(.5+atan(mirrored.z,mirrored.x)*.159155,.5+.911*mirrored.y);
        vec3 sky=texture2D(neighborhood,uvStone).rgb;
        // A shaded lower hemisphere and small bright ribbons of running
        // water on the vertical facets. Filter the streaks as they recede.
        vec3 coolSky=mix(sky*vec3(.23,.25,.41),1.4*sky,smoothstep(-.08,.28,mirrored.y));
        vec3 reflected=mix(coolSky,vec3(.102,.053,.017),dusk);
        float line=fract(5.*course.x+.16*wake+.012*sin(14.*q.y+6.*seconds));
        float aa=clamp(10.*(abs(gx.x)+abs(gy.x)),.01,.44);
        float bright=1.-smoothstep(.006,.019+aa,abs(line-.5));
        float fall=(bright*.009/(aa+.025)+max(0.,4.1*trickle.x+.54*wake-.24))
          *(1.-abs(outward.y))*(.27+.73*smoothstep(-.29,.15,wake));
        outgoingLight+=(.101+.264*edge)*reflected*(.56+.41*mica+.44*wake);
        outgoingLight+=vec3(.32,.54,.72)*(.235*fall+.079*max(0.,mica-1.28))*(1.-.9*dusk);
        #include <opaque_fragment>
      `,
        )
  }
  return material
}

export function courtFountain(scene, b, ground, night = { value: 0 }) {
  const { x, z, water, rim } = glanville,
    y = ground(x, z)
  const stone = snubCube()
  stone.rotateZ(0.26).rotateY(-0.251).scale(0.788, 0.788, 0.788).translate(0, 1.512, 0)
  const pedestal = new T.CylinderGeometry(0.363, 0.236, 0.73, 32, 1, true)
  const base = pedestal.toNonIndexed().deleteAttribute('uv').translate(0, 0.553, 0)
  const sculpture = new T.Mesh(mergeGeometries([stone, base]), wetGranite(night))
  for (const g of [stone, base, pedestal]) g.dispose()
  sculpture.name = 'Glanville granite'
  sculpture.userData.prepareShader = true
  sculpture.position.set(x, y, z)
  sculpture.castShadow = sculpture.receiveShadow = true
  sculpture.userData.flowRadius = 2.36
  scene.add(sculpture)

  // Each course meets a cream bullnose. The stone coping is wider than
  // the blue-tiled base and the water sits below its inner lip.
  const point = (i, offset, h) => {
    const a = (i * Math.PI) / 64,
      r = basinRadius(a, offset)
    return [x + r * Math.cos(a), y + h, z + r * Math.sin(a)]
  }
  const blue = ['#203f66', '#2c548f', '#335784', '#244a7f', '#3e638a']
  const granite = ['#c4bdb3', '#c4bbae', '#cfc5bc', '#b9b0a3']
  for (let i = 0; i < 128; i++) {
    const tile = blue[(7 * i + Math.floor(i / 3)) % 5],
      cap = granite[(i >> 2) % 4]
    function strip(from, h, to, H, c, s = 0) {
      b.quad(
        point(i + s, from, h),
        point(i + s, to, H),
        point(i + 1 - s, to, H),
        point(i + 1 - s, from, h),
        c,
      )
    }
    strip(rim - 0.068, -0.327, rim - 0.068, 0.261, '#998e84')
    strip(rim - 0.062, -0.31, rim - 0.062, 0.245, tile, 0.023)
    strip(rim - 0.058, 0.242, rim - 0.03, 0.267, '#686562')
    strip(rim - 0.03, 0.267, rim, 0.292, cap)
    strip(rim, 0.292, rim, 0.346, cap)
    strip(rim, 0.346, rim - 0.036, 0.382, cap)
    strip(rim - 0.036, 0.382, 0.034, 0.382, cap)
    strip(0.034, 0.382, 0, 0.356, cap)
    strip(0, 0.356, 0, 0.291, cap)
    strip(0, 0.291, 0, 0.166, '#a0a899')
  }
  return { x, y: y + water, z, radius: (a) => basinRadius(a), segments: 128 }
}
