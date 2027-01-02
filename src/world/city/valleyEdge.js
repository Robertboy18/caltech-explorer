import * as T from 'three'
import { sample } from '../../gameplay/geo'
import { valleyTexture } from './valley'
import { districtSites, skyline } from './skyline'

// One small atlas spans four levels of development. The roofs and foliage
// within a cell only suggest distance. No individual addresses are inferred.
function profiles() {
  const sheet = document.createElement('canvas')
  sheet.width = 768
  sheet.height = 192
  const ctx = sheet.getContext('2d')
  let seed = 51
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      ctx.save()
      ctx.translate(192 * i, 48 * j)
      ctx.beginPath()
      ctx.rect(1, 1, 190, 46)
      ctx.clip()
      const crown = (x, h) => {
        const radius = 3 + random() * 8
        ctx.fillStyle = ['#576356', '#526353', '#485b4e', '#607353'][Math.floor(4 * random())]
        ctx.beginPath()
        ctx.ellipse(x, 44 - h, radius, h * 0.84, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#354636'
        ctx.fillRect(x - 0.9, 44 - h, 1.8, h + 1)
      }
      for (let k = 0; k < 40 - j * 10; k++) crown(192 * random(), 4 + 15 * random())
      for (let k = 0; k < j * 3; k++) {
        const x = 192 * random()
        const w = 13 + random() * 25
        const h = 8 + (3 + j * j * 1.5) * random()
        ctx.fillStyle = ['#9c9684', '#968e83', '#b6b2a8', '#afb2ad'][Math.floor(random() * 4)]
        ctx.fillRect(x, 45 - h, w, h)
        ctx.fillStyle = '#696b65'
        ctx.fillRect(x, 45 - h, w * 0.28, h)
        ctx.fillStyle = '#c2b9a9'
        ctx.fillRect(x - 0.4, 44 - h, w + 0.8, 1.6)
        for (let y = 48 - h; y < 41; y += 5)
          for (let u = x + 1; u < x + w - 3; u += 4) {
            ctx.fillStyle = random() < 0.17 ? '#ffd473' : '#51575c'
            ctx.fillRect(u, y, 2.3, 2)
          }
      }
      for (let k = 0; k < 22 - j * 3; k++) crown(192 * random(), 3 + 8 * random())
      ctx.restore()
    }
  const texture = new T.CanvasTexture(sheet)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}

// A card runs along the tangent (-z,x). Test the two map axes and its
// normal against nearby roof rectangles. Clipping just its centre can
// leave as much as 77 m of painted houses behind a surveyed facade.
function crossesRoof(roofs, x, z, size, r) {
  if (Math.abs(x) > 2304 + size || Math.abs(z) > 2048 + size) return false
  const ax = Math.abs(x), az = Math.abs(z)
  const rx = size * az/r, rz = size * ax/r
  for (const roof of roofs) {
    const dx = roof[0]-x, dz = roof[1]-z
    const w = roof[2], d = roof[3]
    if (Math.abs(dx) > w+rx || Math.abs(dz) > d+rz) continue
    if (Math.abs(dx*x + dz*z) <= w*ax + d*az) return true
  }
  return false
}

// At a shallow angle even anisotropic filtering flattens a ground map into
// horizontal streaks. Stand profiles on the same far-terrain samples. Keep
// them fixed to the landscape so the silhouette never pivots during flight.
export function fringe(near, farHeight, data, sites = districtSites()) {
  const roofs = sites.filter(row => row[2]).map(([x,z,w,d]) => [x+w/2,z+d/2,w/2,d/2])
  const datum = sample(near, 0, 0)
  const elevation = (x, z) =>
    Math.max(Math.abs(x), Math.abs(z)) < 1000 ? sample(near, x, z) - datum : farHeight(x, z)
  let seed = 1201
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pos = [],
    uv = [],
    indices = []
  for (let u = -45; u <= 45; u++)
    for (let v = -45; v <= 45; v++) {
      const x = (u + random()) * 120,
        z = (v + random()) * 120
      const r = Math.hypot(x, z)
      if (Math.max(Math.abs(x), Math.abs(z)) < 718 || r > 5050) continue
      const built = data[Math.floor(128 + x / 60) + Math.floor(128 + z / 60) * 256] / 255
      const base = elevation(x, z)
      if (base > 280 || (built < 0.15 && random() > 0.42)) continue
      const row = Math.min(3, Math.floor(3.6 * built + random() * 0.52))
      const column = Math.floor(random() * 4)
      const size = 49 + 28 * random()
      const height =
        size * (0.245 + 0.225 * random()) * (1 - 0.8 * T.MathUtils.smoothstep(r, 3910, 5050))
      // The foreground and the westward view through the Civic Center
      // now have surveyed massing. Include the ends of the cards in the
      // clearance and consume the draws before rejecting the whole span.
      if (r < 1370 || (x+size > -1840 && x-size < -540 &&
          z+size > -1260 && z-size < -352) || crossesRoof(roofs,x,z,size,r)) continue
      const i = pos.length / 3
      for (const side of [-1, 1]) {
        const px = x - (side * size * z) / r,
          pz = z + (side * size * x) / r
        const h = elevation(px, pz) - 3.2
        pos.push(px, h, pz, px, h + height, pz)
        const t = (column + (side < 0 ? 0.024 : 0.976)) / 4
        uv.push(t, 1 - (row + 0.934) / 4, t, 1 - (row + 0.08) / 4)
      }
      indices.push(i, i + 2, i + 1, i + 1, i + 2, i + 3)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  return g
}

export function suburbs(near, farHeight, night) {
  const material = new T.MeshBasicMaterial({ map: profiles(), alphaTest: 0.46 })
  material.onBeforeCompile = (s) => {
    s.uniforms.lights = night
    s.fragmentShader =
      'uniform float lights;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float light=smoothstep(.60,.89,diffuseColor.r)*(1.-smoothstep(.22,.37,diffuseColor.b));
      float depth=smoothstep(500.,5700.,vFogDepth);
      vec3 sunlit=mix(diffuseColor.rgb*.87,fogColor*vec3(.62,.68,.72),.07+.29*depth);
      vec3 dark=diffuseColor.rgb*.038+fogColor*(.05+.42*depth)+light*vec3(1.,.58,.24);
      outgoingLight=mix(sunlit,dark,lights);
      #include <opaque_fragment>
    `,
      )
  }
  const sites = districtSites()
  const mesh = new T.Mesh(fringe(near, farHeight, valleyTexture().image.data, sites), material)
  mesh.name = 'Pasadena beyond campus'
  mesh.add(skyline(near, farHeight, night, sites))
  return mesh
}
