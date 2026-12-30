import { RepeatWrapping } from 'three'
import { painted } from '../roomKit'

// House photos show light stucco, shaded paving, red casements at Fleming
// and tubular racks on the Lloyd terrace. Distances, trees and repetition
// are estimates. A soft backdrop is enough here. There is no second scene.
// The top 11 m of the atlas show the far elevation. The bottom 5 units
// cover the walk from the wall back to the sill.
function court(kind) {
  const terrace = kind === 'terrace'
  const broad = kind === 'broad'
  const lawn = kind === 'lawn' || broad
  let seed = terrace ? 671 : lawn ? 223 : 927
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const tex = painted(768, 256, c => {
    c.scale(16, 16)
    const slab = (x, y, w, h, color) => {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    const wash = (start, end, colors) => {
      const grad = c.createLinearGradient(0, start, 0, end)
      colors.forEach((col, i) => grad.addColorStop(i / (colors.length - 1), col))
      slab(0, start, 48, end - start, grad)
    }
    const leaf = (x, y, w, h, color) => {
      c.beginPath()
      c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI)
      c.fillStyle = color
      c.fill()
    }
    wash(0, 11, ['#b0d8f6', '#dcebf5', '#fcf5e9'])
    if (!lawn) {
      const top = terrace ? 3.6 : 2.7
      wash(top, 11, ['#9b9294', terrace ? '#dfcfab' : '#f7f3e9', '#cfc6b9'])
      slab(0, top - 0.18, 48, 0.18, '#805648')
      slab(0, top, 48, 0.19, '#5e5051')
      slab(0, 10.55, 48, 0.45, '#927064')
      for (let i = 0; i < 12; i++) {
        for (const y of [top + 1, 8.1]) {
          const x = 1.28 + 4 * i
          slab(x - 0.07, y - 0.07, 1.54, 1.95, terrace ? '#908274' : '#a76355')
          slab(x, y, 1.4, 1.81, '#66777d')
          slab(x, y, 1.4, 0.3, '#505559')
          slab(x + 0.665, y, 0.07, 1.8, '#c5b0a1')
          slab(x - 0.21, y + 1.8, 1.82, 0.13, '#faf0e0')
        }
      }
    }
    wash(11, 16, terrace ? ['#727883', '#a6aab3'] : ['#a7a58b', '#f3e2cd'])
    for (let i = 0; i < 48; i++) slab(i, 11, 0.032, 5, '#5a575233')
    for (let i = 11; i < 16; i += 0.65) slab(0, i, 48, 0.022, '#6259563d')
    if (!terrace) {
      wash(10.48, lawn ? 13.7 : 11.45, ['#68865b', '#aabc81'])
      slab(0, lawn ? 13.68 : 11.44, 48, 0.12, '#f5eadc')
    }
    for (const x of (lawn ? [5, 10, 15, 19, 27, 33, 37, 43] : [5, 16, 30, 41])) {
      const y = 3.7 + 2 * random()
      leaf(x, 11.5, 3.1, 0.44, '#313a4447')
      slab(x - 0.22, y, 0.45, 11.3 - y, '#625951')
      slab(x - 0.17, y, 0.11, 11.3 - y, '#817266')
      for (let i = 0; i < 140; i++) {
        const a = i * 2.4, r = 3.4 * Math.sqrt(random())
        const u = x + r * Math.sin(a), v = y + r * Math.cos(a)
        leaf(u, v, 0.25 + random() * .72, .28 + random() * .47,
          v > y ? '#455e43ae' : i % 3 ? '#74945cb6' : '#9fb470ca')
        const fleck = i % 3 ? '#bac6727d' : '#2a522f99'
        for (let j = 0; j < 3; j++)
          leaf(u + random() - 0.5, v + random() - 0.5, 0.09 + random() * .23, 0.14, fleck)
        leaf(u, 11.3 + random() * 3.9, 0.2 + 0.7 * random(), 0.06 + 0.28 * random(), '#3d485024')
      }
    }
    if (terrace) {
      for (let x = 12; x < 36; x += 1.6) {
        for (const [width, color] of [[0.11, '#40495b'], [0.055, '#bccad3']]) {
          c.beginPath()
          c.moveTo(x, 11.02)
          c.lineTo(x, 10.34)
          c.bezierCurveTo(x, 9.89, x + 0.68, 9.89, x + 0.68, 10.34)
          c.lineTo(x + 0.68, 11.02)
          c.strokeStyle = color
          c.lineWidth = width
          c.stroke()
        }
      }
    }
    if (broad) {
      // The round supports and blue umbrellas of Broad's recessed patio.
      wash(11, 16, ['#898e97', '#cfcdc9'])
      for (let i = 0; i < 48; i += 1.5) slab(i, 11, .027, 5, '#55546844')
      for (const x of [4, 11, 17, 28, 34, 39, 46]) {
        const y = 11
        leaf(x, y, 1.7, .3, '#404d6b56')
        slab(x - .04, y - 2.63, .08, 2.63, '#2b383d')
        slab(x - .85, y - .8, 1.7, .1, '#595f6c')
        for (const s of [-1, 1]) {
          slab(x + .76 * s - .03, y - .75, .06, .75, '#505765')
          slab(x + 1.05 * s - .25, y - .8, .5, .5, '#565b62')
          slab(x + 1.05 * s - .18, y - .4, .05, .4, '#565b62')
        }
        c.fillStyle = '#165579'
        c.beginPath()
        c.moveTo(x - 1.7, y - 2.23)
        c.lineTo(x, y - 2.75)
        c.lineTo(x + 1.7, y - 2.23)
        c.fill()
      }
      for (let x = 6; x < 48; x += 9) {
        leaf(x, 11, 1.2, .25, '#363b514d')
        slab(x - .7, 6.5, 1.4, 4.5, '#b2a799')
        slab(x - .7, 6.5, .38, 4.5, '#d1c8bd')
        for (let i = 1; i <= 6; i++) slab(x - .7, 6.5 + i * .73, 1.4, .04, '#746e66')
      }
      slab(0, 6.33, 48, .56, '#818995')
    }
    wash(0, 16, broad ? ['#fffefe29', '#c7def91b', '#6e95c41c'] :
      terrace ? ['#bfe5ff6a', '#b4d2fe61', '#839bc42d'] :
      ['#ffffff63', '#fff8eb5e', '#b9d8fb42'])
  })
  tex.wrapS = RepeatWrapping
  return tex
}

// Keep consecutive bays in the same coordinate system. Project the two
// sight lines at the vertices. At each pixel take the nearer of the walk
// and the opposite wall, including when drawn in a floor reflection.
function project(shader) {
  const declaration = 'varying vec4 vCourt;\n'
  shader.vertexShader = declaration + shader.vertexShader.replace('#include <project_vertex>', `
    #include <project_vertex>
    vec3 pane = (modelMatrix * vec4(transformed, 1.)).xyz;
    vec3 ray = pane - cameraPosition;
    vec3 farSide = pane + ray * (9. / max(.12, -dot(ray, modelMatrix[2].xyz)));
    vCourt = vec4(dot(pane, modelMatrix[0].xyz), pane.y,
                  dot(farSide, modelMatrix[0].xyz), farSide.y);
  `)
  shader.fragmentShader = declaration + shader.fragmentShader.replace('#include <map_fragment>', `
    float depthToWalk = vCourt.w < 0. ? vCourt.y / max(.001, vCourt.y - vCourt.w) : 1.;
    float xCourt = mix(vCourt.x, vCourt.z, depthToWalk);
    float yCourt = depthToWalk * 5. + clamp(vCourt.w, 0., 10.97);
    vec3 view = texture2D(map, vec2(.5 + xCourt / 48., yCourt / 16.)).rgb;
    float sheen = smoothstep(3., 18., abs(vCourt.z - vCourt.x));
    diffuseColor.rgb *= mix(view, vec3(.82, .92, 1.), .12 + .53 * sheen);
  `)
}

// The closure belongs to just one wall and one room visit. The existing
// room disposer tracks all material maps and releases each only once.
export function courtGlass(kind) {
  let map
  return (frame, y, width, h) => {
    map ??= court(kind)
    const pane = frame.panel(0, y, 0, width, h, map)
    pane.material.onBeforeCompile = project
    return pane
  }
}
