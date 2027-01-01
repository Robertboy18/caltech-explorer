import * as T from 'three'
import { uvFinish } from '../../materials/finishMaps'
import { grain } from '../../materials/grain'
import { windows } from './brownePlan'
import { painted } from '../../interiors/roomKit'

export const diningFinishes = {
  laminate() {
    const { data } = grain().image
    const size = 128
    const pixels = new Uint8ClampedArray(size * size * 4)
    for (let i = 0; i < pixels.length; i += 4) {
      const value = (data[i + 2] - 128) * 0.088 + (data[i] - 128) * 0.054
      pixels[i] = 66 + value
      pixels[i + 1] = 61 + value
      pixels[i + 2] = 58 + value
      pixels[i + 3] = 255
    }
    const map = new T.DataTexture(new Uint8Array(pixels.buffer), size, size)
    map.colorSpace = T.SRGBColorSpace
    map.generateMipmaps = true
    map.magFilter = T.LinearFilter
    map.minFilter = T.LinearMipmapLinearFilter
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.set(3, 3)
    map.anisotropy = 4
    map.needsUpdate = true
    return new T.MeshPhongMaterial({ map, ...uvFinish('panel', .00065), specular: 0x676975, shininess: 10 })
  },
  screen() {
    const map = painted(192, 384, (c) => {
      const wash = c.createLinearGradient(0, 0, 0, 384)
      wash.addColorStop(0, '#997957')
      wash.addColorStop(0.125, '#c99f68')
      wash.addColorStop(0.49, '#f5ce87')
      wash.addColorStop(0.88, '#ceac74')
      wash.addColorStop(1, '#947048')
      c.fillStyle = wash
      c.fillRect(0, 0, 192, 384)
      for (let i = -2; i <= 50; i++) {
        const x = i * 4 + 1.6 * Math.sin(i * 7.7)
        c.strokeStyle = ['#ffefa876', '#6943254a', '#fff7df9a', '#eac89082', '#8058307b'][
          Math.abs(i) % 5
        ]
        c.lineWidth = 1.1 + (i & 3) * 0.64
        c.beginPath()
        c.moveTo(x, 0)
        c.bezierCurveTo(x + 16 * Math.cos(i), 124, x - 11 * Math.cos(i), 255, x, 384)
        c.stroke()
      }
    })
    return new T.MeshPhongMaterial({ map, ...uvFinish('cloth', .0008), specular: 0x886842, shininess: 12, emissive: 0x5c4219 })
  },
}

// Stamp each steel frame's four glides and soft shade onto the carpet
// during room assembly. One small tile is shared by all 44 chairs.
export function carpet(c, chairs) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 96
  const b = tile.getContext('2d', { willReadFrequently: true })
  const weave = b.createImageData(96, 96)
  const { data } = grain().image
  for (let y = 0, k = 0; y < 96; y++) {
    for (let x = 0; x < 96; x++, k += 4) {
      // Quarter-turn carpet tiles, two across each repeat. Keep the low
      // frequency tone difference when the individual threads mip out.
      const turn = (x < 48) !== (y < 48)
      const stitch = (turn ? x : y) % 8
      const value =
        (data[k + 2] - 128) * 0.06 + (stitch < 3 ? 4 : -3) + (turn ? 3 : -3)
      weave.data[k] = 59 + value
      weave.data[k + 1] = 50 + value
      weave.data[k + 2] = 46 + value
      weave.data[k + 3] = 255
    }
  }
  b.putImageData(weave, 0, 0)
  c.save()
  c.fillStyle = c.createPattern(tile, 'repeat')
  const s = 1.63 / 96
  c.scale(s, s)
  c.fillRect(-17.4 / s, -22.6 / s, 8.11 / s, 23.43 / s)
  c.fillRect(-9.29 / s, 0.8 / s, 18.74 / s, 5.4 / s)
  c.restore()
  b.clearRect(0, 0, 96, 96)
  b.scale(80, 80)
  b.translate(0.6, 0.6)
  function shade(x, z, r, a) {
    const g = b.createRadialGradient(x, z, 0, x, z, r)
    g.addColorStop(0, 'rgba(12,8,5,' + a + ')')
    g.addColorStop(1, 'rgba(12,8,5,0)')
    b.fillStyle = g
    b.fillRect(x - r, z - r, r * 2, r * 2)
  }
  shade(0, 0, 0.54, 0.78)
  for (const u of [-0.188, 0.188]) for (const v of [-0.189, 0.196]) shade(u, v, 0.104, 0.91)
  for (const [x, z, yaw] of chairs) {
    c.save()
    c.translate(x, z)
    c.rotate(-yaw)
    c.drawImage(tile, -0.6, -0.6, 1.2, 1.2)
    c.restore()
  }
}

// Broad, soft highlights from the nine north bays, the porch and the six
// west windows. Only the upward-facing laminate can catch the glazing.
export function lightTables(materials, floor) {
  const mat = materials.find((m) => m.name === 'laminate')
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.daylight = floor.mirror.material.uniforms.daylight
    shader.vertexShader =
      'varying vec3 pointOnTable;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      pointOnTable=(instanceMatrix*vec4(position,1.)).xyz;
      `,
      )
    shader.fragmentShader =
      'varying vec3 pointOnTable; uniform float daylight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 N=normalize(normal*mat3(viewMatrix));
      vec3 ray=reflect(normalize(pointOnTable-cameraPosition),N);
      if (N.y>.85 && ray.y>0.) {
        float t=(pointOnTable.x+16.61)/max(.001,-ray.x);
        vec2 g=pointOnTable.yz+t*ray.yz;
        float bay=abs(fract((g.y+5.68)/1.504)-.5);
        float north=(1.-smoothstep(2.6,4.7,g.x))*(1.-smoothstep(6.4,7.5,abs(g.y+12.45)))*(1.-.68*smoothstep(.17,.6,bay));
        float edge=pointOnTable.x < -9.29 ? .76 : 6.;
        float westTime=(edge-pointOnTable.z)/max(.001,ray.z);
        vec2 h=pointOnTable.xy+westTime*ray.xy;
        float spans=1.-smoothstep(1.14,2.,abs(h.x+15.32));
        if (edge>1.) {
          spans=1.-smoothstep(.4,1.09,abs(h.x));
          ${windows.map((u) => `spans=max(spans,1.-smoothstep(.13,.947,abs(h.x-(${u.toFixed(2)}))));`).join('\n')}
        }
        float west=(1.-smoothstep(2.4,4.3,h.y))*spans;
        float edgeLight=1.-smoothstep(.2,.93,ray.y);
        outgoingLight+=mix(vec3(.086,.052,.023),vec3(.073,.097,.132),daylight)*daylight*daylight*max(west,north)*edgeLight;
      }
      #include <opaque_fragment>`,
      )
  }
}

// The servery starts at x = -9.29 and ends at z = 0.8. Apply the mask
// before sampling the floor, which may still contain the previous view.
export const glossy = '(-17.4 + 26.85 * coord.x > -9.29 && 6.2 - 28.8 * coord.y < .8)'

// Only the rectangle on the servery side of the two carpet edges reflects.
// If even this slightly padded rectangle misses the eye, no second camera
// or blur samples are needed for this view.
export function carpetReflection(mirror) {
  const tiles = new T.Box3(new T.Vector3(-9.31, -0.01, -22.62), new T.Vector3(9.47, 0.01, 0.82))
  const render = mirror.onBeforeRender,
    m = new T.Matrix4(),
    frustum = new T.Frustum()
  mirror.onBeforeRender = function (renderer, scene, cam, geometry, material, group) {
    frustum.setFromProjectionMatrix(
      m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    if (frustum.intersectsBox(tiles)) render.call(this, renderer, scene, cam, geometry, material, group)
  }
}
