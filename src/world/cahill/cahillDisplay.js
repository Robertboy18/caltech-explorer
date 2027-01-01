import * as T from 'three'
import { painted } from '../../interiors/roomKit'

// The wall faces the glass across the long timber seat. Caltech's photos
// show overlapping projections on a gently folded surface. This is an
// original light study, not the footage. Bright stars use the same J2000
// catalogue as outside, oriented north up and east left around Orion.
export function fieldPoint(ra, dec) {
  const a = ((ra - 84) * Math.PI) / 180,
    d = (dec * Math.PI) / 180,
    tilt = (-3 * Math.PI) / 180
  const u = Math.sin(a) * Math.cos(d),
    v = Math.cos(a) * Math.cos(d)
  const z = v * Math.cos(tilt) + Math.sin(d) * Math.sin(tilt)
  if (z <= 0) return
  const x = 0.5 - (0.71 * u) / z,
    y = 0.5 - (2.84 * (Math.sin(d) * Math.cos(tilt) - v * Math.sin(tilt))) / z
  if (x >= 0 && x <= 1 && y >= 0 && y <= 1) return [x, y]
}
function field(stars, random) {
  return painted(1536, 384, (g, w, h) => {
    g.fillStyle = '#000'
    g.fillRect(0, 0, w, h)
    g.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 3940; i++) {
      const r = 0.6 + random() ** 6 * 1.45
      g.fillStyle = i % 3 ? '#ffe7de4d' : '#dbf3ffa6'
      g.fillRect(random() * w, random() * h, r, r)
    }
    for (const [ra, dec, mag, , bv] of stars) {
      const p = fieldPoint(ra, dec)
      if (!p) continue
      const x = p[0] * w,
        y = p[1] * h,
        r = 0.63 + Math.max(0, 6.5 - mag) ** 2 * 0.127
      const ink = bv > 0.76 ? '#ffc1a0' : '#c8e7ff'
      const glow = g.createRadialGradient(x, y, 0, x, y, r * 8)
      glow.addColorStop(0, '#ffffff')
      glow.addColorStop(0.16, ink + 'd2')
      glow.addColorStop(0.44, ink + '38')
      glow.addColorStop(1, ink + '00')
      g.fillStyle = glow
      g.fillRect(x - r * 8, y - r * 8, r * 16, r * 16)
      g.fillStyle = '#ffffff'
      g.beginPath()
      g.arc(x, y, r, 0, 2 * Math.PI)
      g.fill()
    }
  })
}

export function lightWall(kit, stars = []) {
  const map = field(stars, kit.random),
    grain = new Uint8Array(128 * 128)
  for (let i = 0; i < grain.length; i++) grain[i] = kit.random() * 256
  const tex = new T.DataTexture(grain, 128, 128, T.RedFormat)
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.needsUpdate = true
  const phase = { value: 0 }
  const material = new T.MeshBasicMaterial({ map })
  const projection = (octaves) => `
      uniform sampler2D grainMap;
      uniform float cycle;
      float cloud(vec2 p){
        float g=${octaves === 3 ? '.047' : '0.'}, a=.5;
        for(int i=0;i<${octaves};i++){
          g+=a*texture2D(grainMap,p/128.).r;
          p=mat2(1.62,-1.23,1.23,1.62)*p+4.2;
          a*=.5;
        }
        return g;
      }
      vec3 nebula(vec2 st) {
        vec2 pos=st*vec2(12.,3.);
        float t=.5+.5*sin(cycle);
        vec2 offset=vec2(cos(cycle),sin(cycle))*.45;
        float seed=cloud(pos*.71+offset);
        float gas=cloud(pos+vec2(seed*2.6,seed*2.)+offset);
        float dust=cloud(pos*2.2+seed*2.-offset);
        float flame=pow(max(0.,gas-.22)*2.3,1.69);
        float lane=smoothstep(.03,.12,abs(dust-.53));
        vec3 c1=mix(vec3(1.12,.144,.246),vec3(.84,.093,.241),t);
        vec3 c2=mix(vec3(.033,.59,.62),vec3(.108,.365,.557),t);
        vec3 emission=mix(c1,c2,smoothstep(.26,.65,dust));
        vec3 col=vec3(.027,.046,.09)+flame*emission*(.42+.61*lane);
        col+=vec3(.38,.53,.73)*pow(max(0.,flame-.48),2.);
        return col;
      }`
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grainMap = { value: tex }
    shader.uniforms.cycle = phase
    shader.fragmentShader =
      projection(5) +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        vec2 st=vMapUv;
        vec3 col=nebula(st)+texture2D(map,st).rgb*1.6;
        float feather=smoothstep(0.,.024,min(st.x,1.-st.x))*
          smoothstep(0.,.041,min(st.y,1.-st.y));
        diffuseColor.rgb=mix(vec3(.25,.316,.29),col*diffuseColor.rgb,feather);
      `,
      )
  }
  // Spread one continuous image across four shallow, alternating facets.
  const width = 8.88,
    h = 2.19
  const surface = new T.PlaneGeometry(width, h, 4, 1)
  const p = surface.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    p.setXYZ(
      i,
      p.getX(i) * (1 - y * 0.023),
      y * (0.969 + Math.cos((i % 5) * 1.57) * 0.031),
      (i % 5) % 2 ? 0.179 : 0,
    )
  }
  const mesh = new T.Mesh(surface, material)
  mesh.position.set(-10.87, 1.98, -4.385)
  mesh.name = 'Cahill panorama'
  kit.assembly.add(mesh)
  material.addEventListener('dispose', () => tex.dispose())
  // Behind the glass, reflect only the coloured light cast by the display.
  // A fixed floor-to-wall transform also works with the whole lobby rotated
  // for outdoors. No extra frame, secondary view or reflection target.
  const gain = { value: 1 }
  function reflectOn(slab) {
    mesh.updateMatrix()
    slab.updateMatrix()
    const toWall = mesh.matrix.clone().invert().multiply(slab.matrix)
    const previous = slab.material.onBeforeCompile
    slab.material.onBeforeCompile = (shader) => {
      previous.call(slab.material, shader)
      Object.assign(shader.uniforms, {
        grainMap: { value: tex },
        cycle: phase,
        toWall: { value: toWall },
        gain,
      })
      const io = 'varying vec3 wallAt, wallRay;\n'
      shader.vertexShader =
        'uniform mat4 toWall;\n' +
        io +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        // Slab has unit scale, with its local +Z pointing up.
        vec3 eye=-(vec4(modelViewMatrix[3].xyz,0.)*modelViewMatrix).xyz;
        vec3 ray=position-eye;
        wallAt=(toWall*vec4(position,1.)).xyz;
        wallRay=(toWall*vec4(ray.xy,-ray.z,0.)).xyz;
      `,
        )
      shader.fragmentShader =
        projection(3) +
        io +
        'uniform float gain;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
        if(wallRay.z<-.001 && wallAt.z>.09) {
          vec2 hit=wallAt.xy+wallRay.xy*((.09-wallAt.z)/wallRay.z);
          vec2 st=hit/vec2(${width},${h})+.5;
          vec2 mask=smoothstep(vec2(0.),vec2(.06,.22),min(st,1.-st));
          float grazing=1.-clamp(wallRay.y/length(wallRay),0.,1.);
          if(mask.x*mask.y>0.)
            diffuseColor.rgb=mix(diffuseColor.rgb,nebula(st)*gain,mask.x*mask.y*(.12+.34*grazing*grazing));
        }
      `,
        )
    }
  }
  return {
    reflectOn,
    update(minute) {
      if (Number.isFinite(minute)) phase.value = ((minute % 61) / 61) * Math.PI * 2
    },
    light(daylight) {
      gain.value = 1.56 - daylight * 0.57
      material.color.setScalar(gain.value)
    },
  }
}

// The 2016 installation by Lia Halloran extends over multiple levels.
// These original astronomical sketches suggest the scale and arrangement
// of the round prints visible from the lobby. They use no image assets.
export function starPrints({ assembly, drum, random }) {
  const grid = 6,
    count = grid * grid,
    size = 192
  const map = painted(size * grid, size * grid, (g, w, h) => {
    g.fillStyle = '#10131a'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < count; i++) {
      g.save()
      g.translate(((i % grid) + 0.5) * size, (Math.floor(i / grid) + 0.5) * size)
      for (let j = 0; j < 527; j++) {
        const a = random() * 6.283,
          r = 92 * Math.sqrt(random()),
          s = 0.42 + random() ** 4 * 1.54
        g.fillStyle = j % 3 ? '#e5e9ff95' : '#ffffffd4'
        g.fillRect(r * Math.cos(a), r * Math.sin(a), s, s)
      }
      g.rotate(6.283 * random())
      const tilt = 0.32 + random() * 0.68
      const type = i % 4
      const radius = 17 + 39 * random()
      g.fillStyle = '#f2f5ff89'
      for (let j = 0; j < 1750; j++) {
        const t = random(),
          a = random() * Math.PI * 2
        let r = t * t
        if (type === 1) r = 0.74 + 0.23 * random()
        if (type === 2) r = t * (0.63 + 0.35 * random())
        const angle = type === 3 ? (j % 2) * Math.PI + 4 * r + a * 0.166 : a
        const k = j % 11 === 0 ? 1.8 : 0.84
        const x = r * radius * Math.cos(angle),
          y = r * radius * Math.sin(angle) * tilt
        g.fillRect(x + (random() - 0.5) * 5, y + (random() - 0.5) * 5, k, k)
      }
      g.restore()
    }
  })
  // Combine each disc into one batch with distinct UVs. Backings and
  // stand-offs share the same cylinder instances as the handrails.
  const vertices = [],
    uv = [],
    indices = []
  const n = 40
  function print(i, x, y, z, d, side) {
    const start = vertices.length / 3
    const u = ((i % grid) + 0.5) / grid,
      v = 1 - (Math.floor(i / grid) + 0.5) / grid
    vertices.push(x + 0.039 * side, y, z)
    uv.push(u, v)
    for (let k = 0; k < n; k++) {
      const t = (k * 2 * Math.PI) / n,
        c = Math.cos(t),
        s = Math.sin(t)
      vertices.push(x + 0.039 * side, y + d * s * 0.5, z - side * d * c * 0.5)
      uv.push(u + (0.483 * c) / grid, v + (0.483 * s) / grid)
      indices.push(start, start + 1 + k, start + 1 + ((k + 1) % n))
    }
    drum(x + 0.017 * side, y, z, d * 0.39, 0.033, d * 0.39, '#484848', 'metal', 0, 0, Math.PI / 2)
    drum(x + 0.031 * side, y, z, d, 0.012, d, '#292b30', 'matte', 0, 0, Math.PI / 2)
  }
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / 6),
      col = i % 6
    const right = i >= 24
    const z = right ? -9.38 - col * 0.669 : -5.557 - col * 0.593
    const h = right ? 2.334 + (row - 4) * 0.692 + col * 0.301 : 1.213 + 0.644 * row + 0.124 * col
    const d = 0.352 + random() * 0.097
    print(i, right ? 3.66 : -3.176, h + random() * 0.148, z + random() * 0.108, d, right ? -1 : 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  const m = new T.Mesh(g, new T.MeshPhongMaterial({ map, specular: 0x222222, shininess: 54 }))
  m.name = 'Cahill round star studies'
  assembly.add(m)
}
