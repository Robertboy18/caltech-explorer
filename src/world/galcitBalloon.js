import { BufferGeometry, Float32BufferAttribute, MeshPhongMaterial } from 'three'

// The Caltech opening photograph shows a pearly, translucent film.
// Draw only the front wall. Two panes would double the opacity and sort
// incorrectly against the gallery glazing when seen from below.
export const balloonFinishes = {
  membrane: () => new MeshPhongMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    opacity: .922,
    specular: 0xfffae8,
    shininess: 48,
    emissive: 0x60411f,
    onBeforeCompile(shader) {
      // Filter narrow heat-sealed edges at a distance. Approximate the
      // two strips of studio lights in room space without another probe.
      shader.vertexShader = 'attribute float seam; varying float weld;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nweld=seam;')
      shader.fragmentShader = 'varying float weld;\n' +
        shader.fragmentShader.replace('#include <opaque_fragment>', `
          float fw=max(.001,fwidth(weld));
          float strip=smoothstep(.914-fw*.52,.999,weld)*min(1.,.15/fw);
          vec3 eye=normalize(vViewPosition);
          vec3 r=transformDirectionByInverseViewMatrix(reflect(-eye,normal),viewMatrix);
          float line=max(0.,1.-abs(r.y-.42)*2.25);
          float rim=1.-clamp(dot(normal,eye),0.,1.);
          float flash=line*line*(.074+.42*pow(abs(r.x*.94+r.z*.342),6.));
          outgoingLight+=vec3(1.,.924,.77)*(.24*strip+flash+.36*rim*rim);
          #include <opaque_fragment>
        `)
    },
  }),
}

// One watertight shell. Four strips per gore let the highlight roll over
// each lobe without burying dozens of overlapping spheres inside the skin.
function envelope() {
  const count = 36 * 4, bands = 12
  const points = [], colors = [], index = [], seam = []
  const height = 1.235
  const last = count * (bands + 1)
  for (let j = 0; j <= bands; j++) {
    const t = 1.5 * (2 * j / bands - 1)
    const y = height * Math.sin(t)
    const r = 1.794 * Math.cos(t) ** .935
    for (let i = 0; i < count; i++) {
      const angle = i * 2 * Math.PI / count
      const depth = [1, .21, 0, .21][i % 4]
      const radius = r * (1 - .013 * depth)
      points.push(radius * Math.sin(angle), y, radius * Math.cos(angle))
      colors.push(1, .894 + .083 * depth, .684 + .218 * depth)
      seam.push(i % 4 === 0 ? 1 : 0)
      const a = count * j + i, b = count * j + (i + 1) % count
      if (j < bands) index.push(a, b, a + count, a + count, b, b + count)
      if (!j) index.push(last, b, a)
      if (j === bands) index.push(last + 1, a, b)
    }
  }
  points.push(0, -height, 0, 0, height, 0)
  colors.push(1, .96, .83, 1, .96, .83)
  seam.push(0, 0)
  const geometry = new BufferGeometry()
  geometry.setIndex(index)
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setAttribute('seam', new Float32BufferAttribute(seam, 1))
  geometry.computeVertexNormals()
  return geometry
}

export function galcitBalloon({ profile, drum, h }) {
  const y = 3.91, z = -1.49, brass = '#98703e'
  profile('Balloon', 'membrane', envelope())(0, y, z, '#fff3df')
  // Both poles terminate on a collar. The central line reaches the
  // overhead rig and the light payload hangs below the lower seam.
  const top = y + 1.235, bottom = y - 1.235
  drum(0, (h + top) / 2, z, .016, h - top, .016, '#433c2f', 'metal')
  drum(0, top, z, .185, .032, .185, brass, 'metal')
  drum(0, bottom, z, .186, .042, .186, brass, 'metal')
  drum(0, bottom - .093, z, .124, .159, .124, '#78543b', 'metal')
  drum(0, bottom - .17, z, .139, .02, .139, brass, 'metal')
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4
    drum(.064 * Math.cos(angle), bottom - .09, z + .064 * Math.sin(angle),
      .016, .172, .016, '#e2c58f', 'metal')
  }
}
