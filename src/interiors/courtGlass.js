import { RepeatWrapping } from 'three'
import { painted } from './roomKit'
import { paintGallery } from '../world/avery/averyView'
import { libraryAtlas, libraryShader } from '../world/avery/averyOptics'

// House photos show light stucco, shaded paving, red casements at Fleming
// and tubular racks on the Lloyd terrace. Distances, trees and repetition
// are estimates. A soft backdrop is enough here. There is no second scene.
// The top 11 m of the atlas show the far elevation. The bottom 5 units
// cover the walk from the wall back to the sill.
function court(kind) {
  const terrace = kind === 'terrace'
  const broad = kind === 'broad'
  const residence = kind === 'bechtel'
  const avery = kind === 'avery'
  const garden = kind === 'dabney'
  const lawn = kind === 'lawn' || broad || garden
  let seed = terrace ? 671 : lawn ? 223 : 927
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const scale = residence || avery ? 24 : 16
  const tex = painted(scale * 48, scale * (avery ? 24 : 16), c => {
    c.scale(scale, scale)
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
    if (residence) {
      // ZGF's commons photographs show the opposite wing between
      // trees. Reuse its concrete bands, paired lights and sunshades.
      wash(.54, 11, ['#b8b2ad', '#eee4d2', '#b9b2a0'])
      slab(0, .39, 48, .165, '#5a5655')
      for (let j = 0; j < 3; j++) {
        const y = 1.28 + 3.34 * j
        slab(0, y - .73, 48, .22, '#b9afa3')
        for (let i = 0; i < 16; i++) {
          const x = i * 3 + .81
          slab(x - .11, y - .18, 1.63, 2.32, '#a6978d')
          slab(x, y, 1.39, 2.08, '#39444a')
          for (const offset of [.055, .758]) {
            slab(x + offset, y + .04, .58, .5, '#626665')
            slab(x + offset, y + .61, .58, 1.414, j === 2 ? '#697370' : '#829fae')
          }
          for (let l = 0; l < 4; l++) slab(x - .07, y + l * .139, 1.53, .065, '#262d33')
          slab(x - .12, y + 2.08, 1.65, .07, '#f5f0e6')
        }
      }
      for (const x of [10.75, 30.9]) {
        slab(x, .54, 2.69, 10.46, '#855839')
        for (let i = 1; i < 14; i++) slab(x + i * .181, .57, .08, 10.41, '#633925')
      }
    } else if (garden) {
      // Low cream walls and an olive canopy overlook the east hall.
      wash(9.03,11,['#e8dab6','#c3b598'])
      slab(0,9,48,.12,'#efdfc5')
      for(let i=1;i<48;i+=5) slab(i,9.07,.114,1.95,'#a79788')
    } else if (!lawn) {
      const top = terrace ? 3.6 : 2.7
      wash(top, 11, ['#9b9294', terrace ? '#dfcfab' : '#f7f3e9', '#cfc6b9'])
      slab(0, top - 0.18, 48, 0.18, '#805648')
      slab(0, top, 48, 0.19, '#5e5051')
      slab(0, 10.55, 48, 0.45, '#927064')
      for (let i = 0; i < 12; i++) {
        for (const y of [top + 1, 8.1]) {
          const x = 1.28 + 4 * i
          slab(x - 0.07, y - 0.07, 1.54, 1.95, avery ? '#37453d' : terrace ? '#908274' : '#a76355')
          // In the Avery far layer, alpha marks scattered lit rooms.
          // Painting the mullions and foliage on top masks the glow, too.
          const lit=avery && (i*5+(y>6?2:0))%7 < 3
          if(lit) c.clearRect(x,y,1.4,1.81)
          slab(x, y, 1.4, 1.81, lit ? '#66777d45' : '#66777d')
          slab(x, y, 1.4, 0.3, '#505559')
          slab(x + 0.665, y, 0.07, 1.8, '#c5b0a1')
          slab(x - 0.21, y + 1.8, 1.82, 0.13, '#faf0e0')
        }
      }
    }
    wash(11, 16, terrace ? ['#727883', '#a6aab3'] : ['#a7a58b', '#f3e2cd'])
    for (let i = 0; i < 48; i++) slab(i, 11, 0.032, 5, '#5a575233')
    for (let i = 11; i < 16; i += 0.65) slab(0, i, 48, 0.022, '#6259563d')
    if (!terrace && !avery) {
      wash(10.48, garden ? 12.04 : lawn ? 13.7 : 11.45, ['#68865b', '#aabc81'])
      slab(0, lawn ? 13.68 : 11.44, 48, 0.12, '#f5eadc')
    }
    for (const x of (avery ? [32] : lawn ? [5, 10, 15, 19, 27, 33, 37, 43] : [5, 16, 30, 41])) {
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
    if (garden) {
      for (const x of [16.4,26.32]) {
        slab(x,10.53,5.2,.83,'#bbae95')
        slab(x,10.42,5.22,.157,'#e4d7c0')
        slab(x+.68,10.96,2.63,.142,'#f5e2c7')
        for(const dx of [.925,2.863]) slab(x+dx,11.1,.174,.341,'#837467')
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
    if (avery || broad) {
      // The library looks west across the stepped paving to the green
      // umbrellas. The orange row is on the viewer's side of the court.
      wash(11, 16, ['#898e97', '#cfcdc9'])
      for (let i = 0; i < 48; i += 1.5) slab(i, 11, .027, 5, '#55546844')
      if (avery) {
        for(let i=0;i<4;i++){
          slab(0,14.99+i*.11,48,.052,'#655e5d')
          slab(0,15.04+i*.11,48,.058,'#c4b5a5')
        }
        for(const x of [17.4,21.5,26.2,30.2]){
          slab(x,14.8,.78,.163,'#af5c46')
          slab(x,13.46,.78,.16,'#a25540')
        }
        wash(15.46,16,['#71635450','#483a349f'])
      }
      for (const x of (avery ? [9,20,27,38] : [4, 11, 17, 28, 34, 39, 46])) {
        const y = 11
        leaf(x, y, 1.7, .3, '#404d6b56')
        slab(x - .04, y - 2.63, .08, 2.63, '#2b383d')
        slab(x - .85, y - .8, 1.7, .1, '#595f6c')
        for (const s of [-1, 1]) {
          slab(x + .76 * s - .03, y - .75, .06, .75, '#505765')
          slab(x + 1.05 * s - .25, y - .8, .5, .5, '#565b62')
          slab(x + 1.05 * s - .18, y - .4, .05, .4, '#565b62')
        }
        c.fillStyle = avery ? '#174f41' : '#165579'
        c.beginPath()
        c.moveTo(x - 1.7, y - 2.23)
        c.lineTo(x, y - 2.75)
        c.lineTo(x + 1.7, y - 2.23)
        c.fill()
      }
      for (let x = avery ? 4.5 : 6; x < 48; x += 9) {
        if (avery) {
          for(const t of [-.2,.2]) slab(x+t-.14,8.19,.28,2.44,'#e4d3ba')
          slab(x-.41,10.54,.82,.46,'#f4e8d1')
          continue
        }
        leaf(x, 11, 1.2, .25, '#363b514d')
        slab(x - .7, 6.5, 1.4, 4.5, '#b2a799')
        slab(x - .7, 6.5, .38, 4.5, '#d1c8bd')
        for (let i = 1; i <= 6; i++) slab(x - .7, 6.5 + i * .73, 1.4, .04, '#746e66')
      }
      slab(0, avery ? 7.95 : 6.33, 48, avery ? .31 : .56, avery ? '#7b4433' : '#818995')
    }
    wash(0, 16, avery ? ['#f5fcff30','#fff8eb16','#93b0d626'] :
      broad ? ['#fffefe29', '#c7def91b', '#6e95c41c'] :
      terrace ? ['#bfe5ff6a', '#b4d2fe61', '#839bc42d'] :
      ['#ffffff63', '#fff8eb5e', '#b9d8fb42'])
    if(avery) paintGallery(c,slab,leaf)
  })
  tex.wrapS = RepeatWrapping
  return tex
}

// Keep consecutive bays in the same coordinate system. Project the two
// sight lines at the vertices. At each pixel take the nearer of the walk
// and the opposite wall, including when drawn in a floor reflection.
function project(shader, rise, depth, avery) {
  const declaration = 'varying vec4 vCourt;\n'
  shader.uniforms.courtRise = { value: rise }
  shader.uniforms.courtDepth = { value: depth }
  shader.vertexShader = 'uniform float courtRise, courtDepth;\n' + declaration +
    shader.vertexShader.replace('#include <project_vertex>', `
    #include <project_vertex>
    vec3 pane = (modelMatrix * vec4(transformed, 1.)).xyz;
    vec3 ray = pane - cameraPosition;
    vec3 farSide = pane + ray * (courtDepth / max(.12, -dot(ray, modelMatrix[2].xyz)));
    vCourt = vec4(dot(pane, modelMatrix[0].xyz), pane.y + courtRise,
                  dot(farSide, modelMatrix[0].xyz), farSide.y + courtRise);
  `)
  if(avery) shader.uniforms.libraryScene = {value:libraryAtlas()}
  shader.fragmentShader = 'uniform float courtDepth;\n' + declaration +
    (avery ? libraryShader : '') + shader.fragmentShader.replace('#include <map_fragment>', `
    float depthToWalk = vCourt.w < 0. ? vCourt.y / max(.001, vCourt.y - vCourt.w) : 1.;
    float xCourt = mix(vCourt.x, vCourt.z, depthToWalk);
    float yCourt = depthToWalk * 5. + clamp(vCourt.w, 0., 10.97);
    float sheen = smoothstep(3., 18., abs(vCourt.z - vCourt.x));
    #ifdef AVERY_COURT
      vec4 farWall = texture2D(map, vec2(.5 + xCourt / 48., (max(.06,yCourt) + 8.) / 24.));
      vec3 view = farWall.rgb;
      vec2 tablePoint = mix(vCourt.xy, vCourt.zw, 7.1 / courtDepth);
      vec4 terrace = texture2D(map, vec2(.5 + tablePoint.x / 48., clamp(tablePoint.y + 4.69, 4.06, 7.94) / 24.));
      float cover=terrace.a * step(-.53, tablePoint.y);
      view = mix(view, terrace.rgb, cover);
      vec2 column = mix(vCourt.xy, vCourt.zw, 2.85 / courtDepth);
      vec4 portico = texture2D(map, vec2(.5 + column.x / 48., clamp(column.y + .55, .06, 3.86) / 24.));
      view = mix(view, portico.rgb, portico.a);
      // The observer looks west, so the north shelves in the reflected
      // room belong on the right. Use the same projection as the exterior.
      vec2 turn=vec2(-1.,1.);
      vec3 reflection=libraryView(vCourt.xy*turn,(vCourt.zw-vCourt.xy)*turn/courtDepth,1.46);
      float night=1.-smoothstep(.033,.70,diffuseColor.r);
      diffuseColor.rgb *= mix(view,vec3(.76,.84,.91),.033+.105*sheen);
      // At the sill, filtered taps may reach the transparent strip
      // below the paving. Only the far wall can emit light.
      float windows=step(5.,yCourt)*(1.-farWall.a)*(1.-cover)*(1.-portico.a);
      diffuseColor.rgb += night*windows*vec3(.54,.23,.062);
      diffuseColor.rgb += reflection*vec3(1.,.9,.78)*(.036+.054*night+.049*sheen);
    #else
      vec3 view = texture2D(map, vec2(.5 + xCourt / 48., yCourt / 16.)).rgb;
      diffuseColor.rgb *= mix(view, vec3(.82, .92, 1.), .12 + .53 * sheen);
    #endif
  `)
}

// The closure belongs to just one wall and one room visit. The existing
// room disposer tracks all material maps and releases each only once.
export function courtGlass(kind, rise = 0, depth = 9) {
  let map
  return (frame, y, width, h, { x = 0, inset = 0 } = {}) => {
    map ??= court(kind)
    const pane = frame.panel(x, y, inset, width, h, map)
    if(kind==='avery') pane.material.defines={ ...pane.material.defines, AVERY_COURT:1 }
    pane.material.onBeforeCompile = shader => project(shader, rise, depth, kind==='avery')
    return pane
  }
}
