import { ExtrudeGeometry, Float32BufferAttribute, MeshPhongMaterial, ShaderMaterial, Shape } from 'three'

// Shared by the fixtures and the window reflection. The ceiling is flat, so
// intersect the reflected eye ray with the light grid instead of rendering
// a second room. The elevator core interrupts the two inner rows.
export const lightGrid = { x: 1.83, z: 1.95, y: 3.08, w: 1.16, d: 0.272 }

export function lookoutGlass(daylight) {
  const { x, z, y, w, d } = lightGrid
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { daylight },
    vertexShader: `
      varying vec3 pane;
      void main() {
        vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.);
        pane = p.xyz;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 pane;
      uniform float daylight;
      void main() {
        vec3 ray = pane - cameraPosition;
        vec2 hit = pane.xz + vec2(ray.x, -ray.z) * ((${y} - pane.y) / max(.01, ray.y));
        vec2 pitch = vec2(${x}, ${z});
        vec2 lamp = floor(hit / pitch + .5);
        vec2 edge = abs(hit - lamp * pitch) - vec2(${w}, ${d}) * .5;
        vec2 blur = clamp(fwidth(hit), vec2(.014), vec2(.14));
        vec2 lit = 1. - smoothstep(-blur, blur, edge);
        float light = lit.x * lit.y;
        if (ray.y <= 0. || abs(lamp.x) > 5. || abs(lamp.y) > 3. ||
           (abs(lamp.x) <= 2. && abs(lamp.y) <= 1.)) light = 0.;
        // Clip the reflected segment to the two faces of the lift core.
        // The pane always starts outside this slab, on the north or south.
        if (light > 0. && hit.y * sign(pane.z) < 2.71) {
          vec2 t = min((abs(pane.z) - vec2(2.71, -2.71)) / abs(hit.y - pane.z), 1.);
          vec2 x = mix(vec2(pane.x), vec2(hit.x), t);
          if (min(x.x, x.y) < 4.04 && max(x.x, x.y) > -4.04) light = 0.;
        }
        float grazing = 1. - abs(normalize(ray).z);
        float tint = .05 + .16 * grazing * grazing;
        float shine = light * mix(.28, .095, daylight);
        float alpha = tint + shine;
        vec3 glass = mix(vec3(.058,.079,.135), vec3(.27,.51,.76), daylight);
        gl_FragColor = vec4(mix(glass, vec3(1.,.93,.8), shine / alpha), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

// The paired upper and lower panels turn back along one side of the
// chair, leaving a clear approach. Radii, thickness and tint are estimates.
function wrap(width, height, frost = false) {
  const path = new Shape()
  function rim(radius, reverse) {
    const x = 0.446, z = 0.559
    const points = [[-0.222, z + radius]]
    for (let corner = 0; corner < 3; corner++) {
      for (let j = 0; j <= 5; j++) {
        const a = (1 + corner + j / 5) * Math.PI / 2
        points.push([
          (corner === 2 ? x : -x) + radius * Math.cos(a),
          (corner === 0 ? z : -z) + radius * Math.sin(a),
        ])
      }
    }
    points.push([x + radius, 0.396])
    if (reverse) points.reverse()
    for (const [i, [u, v]] of points.entries()) {
      if (!reverse && !i) path.moveTo(u, v)
      else path.lineTo(u, v)
    }
  }
  rim(0.16 + width / 2, false)
  rim(0.16 - width / 2, true)
  path.closePath()
  const geometry = new ExtrudeGeometry(path, { depth: height, bevelEnabled: false })
  geometry.rotateX(Math.PI / 2).translate(0, height, 0)
  if (frost) {
    // Approximate the wash of daylight diffused through the top. Opaque
    // screens avoid sorting dozens of overlapping panes against the city.
    const tint = [], position = geometry.attributes.position
    for (let i = 0; i < position.count; i++) {
      const t = position.getY(i) / height
      // Lower the front edge around both bends so a seated reader can see out.
      const front = Math.max(0, Math.min(1, (-position.getZ(i) - 0.559) / 0.15))
      position.setY(i, t * (height - 0.165 * front))
      tint.push(0.43 + 0.36 * t, 0.49 + 0.35 * t, 0.67 + 0.28 * t)
    }
    geometry.computeVertexNormals()
    geometry.setAttribute('color', new Float32BufferAttribute(tint, 3))
  }
  return geometry
}

export function frostedFinish() {
  return new MeshPhongMaterial({ vertexColors: true, emissive: 0x22293a, shininess: 18 })
}

export function deskScreens(kit) {
  const base = kit.profile('Lookout base', 'matte', wrap(0.054, 0.578))
  const edge = kit.profile('Lookout lip', 'matte', wrap(0.061, 0.025))
  const frost = kit.profile('Lookout wrap', 'frost', wrap(0.014, 0.513, true))
  return x => {
    const z = -6.411
    base(x, 0.165, z, '#173563')
    edge(x, 0.743, z, '#f2ead7')
    frost(x, 0.768, z, '#f2f8ff')
    for (const [u, v] of [[-0.6, -0.48], [0.6, -0.48], [-0.4, 0.71], [0.6, 0.36]]) {
      kit.box(x + u, 0.085, z + v, 0.055, 0.17, 0.054, '#e8e6e0')
      kit.contact(x + u, z + v, 0.099, 0.09, 0.61)
    }
    for (const [u, v] of [[-0.606, 0], [-0.224, 0.719], [0.606, 0.39], [0, -0.719]]) {
      const h = v < -0.7 ? 0.315 : 0.462
      kit.box(x + u, 0.765 + h / 2, z + v, 0.031, h, 0.033, '#d4cfc1')
    }
  }
}
