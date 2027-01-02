import { lobbyLamps, lobbyRows } from './libraryLights'
import { Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import { painted } from '../../interiors/roomKit'
import { pool } from '../../interiors/roomDetails'
import { lowerWindows, vaultOffset } from './fairchildPlan'

// The carpets are matte. One small weave tile supplies the fibers and one
// shadow stamp supplies both the short contact and wider penumbra.
function textile(c, random, level) {
  const value = level === 3 ? [95, 95, 102] : level === 1 ? [105, 110, 106] : [126, 126, 114]
  const tile = document.createElement('canvas')
  tile.width = tile.height = 128
  const t = tile.getContext('2d', { willReadFrequently: true })
  const pixels = t.createImageData(128, 128)
  for (let y = 0, i = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const shade = (random() - 0.5) * 20 + (x % 4 < 2 ? 1 : -1) * (y % 4 < 2 ? 5 : 2)
      for (const tone of value) pixels.data[i++] = tone + shade
      pixels.data[i++] = 255
    }
  t.putImageData(pixels, 0, 0)
  c.fillStyle = c.createPattern(tile, 'repeat')
}

function contacts(c, kit) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 96
  const t = tile.getContext('2d', { willReadFrequently: true })
  t.fillStyle = t.shadowColor = '#1a110d'
  for (const blur of [17, 4]) {
    t.globalAlpha = blur === 17 ? 0.47 : 0.72
    t.shadowBlur = blur
    t.fillRect(24, 24, 48, 48)
  }
  c.save()
  for (const [x, z, w, d, opacity, yaw] of kit.contacts) {
    c.save()
    c.translate(x, z)
    if (yaw) c.rotate(-yaw)
    c.globalAlpha = Math.min(0.94, opacity * 1.46)
    // Keep a wide desk's shadow from doubling the size of the top.
    c.drawImage(tile, -w, -d, 2 * w, 2 * d)
    c.restore()
  }
  if (kit.beanbag) {
    const { x, z } = kit.beanbag
    pool(c, x, z, 1.03, 0.96, '#1a110ddb')
    pool(c, x, z, 0.76, 0.72, '#100d0beb')
  }
  t.clearRect(0, 0, 96, 96)
  t.globalAlpha = 1
  t.shadowBlur = 0
  for (const x of [-0.188, 0.188])
    for (const z of [-0.19, 0.19]) pool(t, 48 + 100 * x, 48 + 100 * z, 8, 8, '#21150ee0')
  for (const { x, y, z, yaw } of kit.seats) {
    if (y !== 1.19) continue
    c.save()
    c.translate(x, z)
    c.rotate(yaw)
    c.drawImage(tile, -0.48, -0.48, 0.96, 0.96)
    c.restore()
  }
  c.restore()
}

// Fine chips in the terrazzo. A local seed leaves the room's random stream alone.
function grit(c) {
  let seed = 1015
  const sample = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (const tone of ['#6b47222e', '#f3d79a38', '#8a6a3c26']) {
    c.fillStyle = tone
    for (let i = 0; i < 1100; i++) {
      const x = -7.54 + sample() * 15.03,
        z = -3.92 + sample() * 8.44
      c.fillRect(x, z, 0.022 + sample() * 0.028, 0.022 + sample() * 0.028)
    }
  }
}

// Subtle diffuse spill on the terrazzo beneath the tubes. A broader
// specular highlight follows the eye (below) instead of sticking here.
function reflections(c) {
  c.save()
  c.globalAlpha = 0.13
  for (const [width, tone] of [
    [0.14, '#fff3cc12'],
    [0.036, '#fff8e030'],
  ]) {
    c.fillStyle = tone
    for (let j = 0; j < 10; j++) {
      const sway = (phase) => 0.024 * Math.sin(j * 1.35 + phase) - width / 2
      for (let i = -2; i <= 2; i++) {
        const x = i * lobbyLamps.x
        for (const z of lobbyRows)
          c.fillRect(x - 0.178 + j * 0.036, z + sway(x + z), 0.036, width)
      }
      // The side fixtures run the other way.
      for (const x of [-5.96, 5.96])
        for (const z of [-3.08, 0, 3.08])
          c.fillRect(x + sway(x + z), z - 0.8 + j * 0.16, width, 0.16)
    }
  }
  c.restore()
}

// Reflect the ceiling grid analytically on the one existing lobby mesh.
// Find the closest strip and round fitting on their respective planes.
function polishedLobby(shader) {
  const point = 'varying vec2 floorPoint;\n'
  shader.vertexShader =
    point +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n floorPoint = (modelMatrix * vec4(position,1.)).xz;',
    )
  shader.fragmentShader =
    point +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    if (floorPoint.y > -3.92 && floorPoint.y < 4.32 &&
        (abs(floorPoint.x) < 6.14 || abs(floorPoint.y) > 1.29)) {
      vec2 ray = (floorPoint-cameraPosition.xz)/max(.2,cameraPosition.y);
      vec2 hit = floorPoint + 3.278 * ray;
      // Break up the reflected edges with the stone grain, in world space.
      hit += .032 * sin(floorPoint.yx*29.5 + floorPoint.xy*8.3);
      vec2 pitch = vec2(3.24,2.008);
      vec2 offset = hit + vec2(0.,.715);
      vec2 index = clamp(floor(offset/pitch + .5),vec2(-1.,-7.),vec2(1.,-3.));
      vec2 a = abs(offset - index*pitch) - vec2(.945,.16);
      hit -= .0205 * ray;
      float row = clamp(floor(hit.y/3.08+.5),-5.,1.);
      vec2 b = abs(vec2(abs(hit.x)-5.96,hit.y-row*3.08)) - vec2(.105,.79);
      float gap = min(max(a.x,a.y),max(b.x,b.y));
      // Pendants and recessed lamps replace the four centre strip rows.
      vec2 lamp = hit - (3.2575-${lobbyLamps.y}) * ray;
      vec2 cell = vec2(${lobbyLamps.x}, ${lobbyLamps.z});
      vec2 delta = vec2(abs(lamp.x), lamp.y - (${lobbyLamps.center}));
      vec2 slot = clamp(floor(delta/cell + .5), vec2(0.,-1.), vec2(2.,1.));
      vec2 dist = abs(delta - slot*cell);
      dist.x = min(dist.x,abs(delta.x-${lobbyLamps.side}));
      dist.y = min(dist.y,abs(lamp.y-(${lobbyLamps.rear})));
      gap = min(gap,length(dist)-.077);
      float glint = 1.-smoothstep(-.135,.26,gap);
      float haze = 1.-smoothstep(-.12,1.,gap);
      float gloss = .42+.58*smoothstep(.3,3.,length(ray));
      // The reading desks and shelves break up the distant reflections.
      float fade = 1. - smoothstep(3., 6., length(ray));
      // A ray across the bowed front hits wood before it can see a lamp.
      if (ray.y < 0. && floorPoint.y > -2.97) {
        float front = -2.46 - .16 * floorPoint.x * floorPoint.x;
        float t = (front - floorPoint.y) / ray.y;
        float onDesk = 1. - smoothstep(1.60, 1.88, abs(floorPoint.x + t * ray.x));
        if (t > 0.) fade *= 1. - onDesk * (1. - smoothstep(.91, 1.12, t));
      }
      outgoingLight += vec3(1.,.902,.65) * gloss * fade * (.196*glint+.043*haze);
    }
    #include <opaque_fragment>`,
    )
}

// Small round maintenance plugs, set in pairs.
function plugs(c) {
  for (const [x, z] of [
    [-2.35, -1.62],
    [2.18, 0.64],
    [-1.18, 1.76],
    [4.72, -1.55],
  ])
    for (const u of [x, x + 0.17])
      for (const [r, tone] of [
        [0.058, '#6f6a5ccc'],
        [0.038, '#c4c0b0'],
      ]) {
        c.fillStyle = tone
        c.beginPath()
        c.arc(u, z, r, 0, 2 * Math.PI)
        c.fill()
      }
}

// Tight darkness where the desks, checkouts and printers meet the floor.
// Footprints follow serviceFloor; the bowed desk face is traced as an arc.
function kicks(c) {
  for (const [grow, tone] of [
    [0.1, '#2a1a0c24'],
    [0.045, '#2a1a0c48'],
  ]) {
    c.fillStyle = c.strokeStyle = tone
    for (const [x, z, w, d] of [
      [-5.58, 1.67, 3.53, 0.694],
      [-5.75, 2.876, 3.19, 1.618],
      [0, -3.856, 3.285, 1.842],
      [-4.16, -3.41, 1.3, 0.635],
      [4.16, -3.41, 1.3, 0.635],
      [5.03, 2.393, 0.672, 0.682],
      [6.383, 2.393, 0.672, 0.682],
    ]) {
      const near = Math.max(-3.92, z - d / 2 - grow)
      c.fillRect(x - w / 2 - grow, near, w + 2 * grow, z + d / 2 + grow - near)
    }
    c.lineWidth = 2 * grow
    c.beginPath()
    for (let i = 0; i <= 12; i++) {
      const a = (i / 6 - 1) * 0.635,
        x = 3.27 * Math.sin(a),
        z = -5.73 + 3.27 * Math.cos(a)
      if (i) c.lineTo(x, z)
      else c.moveTo(x, z)
    }
    c.stroke()
  }
}

// The service desk lobby is polished honey terrazzo. Fixed offsets keep its
// mottling stable, and the reflections sit below the ceiling strips.
function lobby(c) {
  c.fillStyle = '#b2915c'
  c.fillRect(-7.54, -3.92, 15.08, 8.49)
  for (let i = 0; i < 48; i++)
    pool(
      c,
      ((i * 5.37) % 14) - 7,
      ((i * 2.89) % 5.6) - 3.6,
      0.45 + (i % 4) * 0.12,
      0.2 + (i % 3) * 0.06,
      i % 2 ? '#6d4a2614' : '#f2d27c1f',
    )
  grit(c)
  c.fillStyle = '#5a412618'
  for (let i = -3; i <= 3; i++) c.fillRect(i * 1.92, -3.92, 0.012, 8.49)
  for (const z of [-2.04, 0.19]) c.fillRect(-7.54, z, 15.08, 0.012)
  for (const x of [-2 * lobbyLamps.x, 0, 2 * lobbyLamps.x])
    for (const z of lobbyRows) pool(c, x, z, 1.16, 0.61, '#ffe6b524')
  reflections(c)
  plugs(c)
  kicks(c)
  // A narrow dark edge separates the paler stair landing.
  c.fillStyle = '#3f3024b8'
  c.fillRect(-2.2, 4.32, 4.4, 0.053)
  c.fillStyle = '#cfc0a2'
  c.fillRect(-2.2, 4.373, 4.4, 0.197)
  c.fillRect(-2.2, 4.57, 4.4, 3.85)
  c.fillStyle = '#816d5452'
  c.fillRect(-2.2, 4.373, 4.4, 4.05)
  c.fillStyle = '#493e3038'
  for (let i = 1; i < 7; i++) c.fillRect(-2.2 + 0.627 * i, 4.373, 0.014, 4.05)
  c.fillRect(-2.2, 4.764, 4.4, 0.023)
  c.fillRect(-2.2, 4.373, 4.4, 0.036)
}

export function libraryFloor(kit, level, windows) {
  const back = level === 3 ? -21 - vaultOffset : -21,
    end = level === 3 ? 21 - vaultOffset : level === 1 ? 14.96 : 21
  const extension = level === 0 ? lowerWindows.wall - 7.48 : 0
  const width = 15.06 + extension,
    depth = end - back
  const map = painted(
    576,
    level === 2 ? 1536 : 1344,
    (c, w, h) => {
      textile(c, kit.random, level)
      c.fillRect(0, 0, w, h)
      c.scale(w / width, h / depth)
      c.translate(7.53, -back)
      if (level === 3) {
        // The media room and the adjacent seminar room have lower ceilings
        // and a darker carpet than the reading room.
        c.fillStyle = '#670d0eaf'
        c.fillRect(-7.53, back, 15.06, 6.064)
        c.fillStyle = '#14071324'
        for (let i = 0; i < 60; i++) c.fillRect(-7.53, back + i * 0.1, 15.06, 0.03)
      }
      if (level === 1) {
        lobby(c)
        for (const s of [-1, 1]) {
          c.fillStyle = '#404344'
          c.fillRect(7.5 * s, -1.29, -s * 1.356, 2.58)
          c.fillStyle = '#8b887862'
          for (let i = 0; i < 25; i++) c.fillRect(s * (7.47 - i * 0.053), -1.27, 0.018, 2.54)
        }
      }
      for (const s of [-1, 1]) {
        c.fillStyle = '#28140509'
        for (let j = 0; j < 21; j++) {
          const x = s * 7.56,
            d = -s * j * 0.036
          if (s === 1 && extension) {
            c.fillRect(x, back, d, 21 - lowerWindows.edge)
            c.fillRect(x + extension, -lowerWindows.edge, d, 2 * lowerWindows.edge)
            c.fillRect(x, lowerWindows.edge, d, 21 - lowerWindows.edge)
          } else c.fillRect(x, back, d, end - back)
        }
      }

      for (const pane of windows) {
        const x = (pane.min.x + pane.max.x) / 2,
          z = (pane.min.z + pane.max.z) / 2
        pool(c, x, z, 2.82, 1.46, '#e5dfc42f')
      }
      contacts(c, kit)
    },
    { willReadFrequently: true },
  )
  const floor = new Mesh(new PlaneGeometry(width, depth), new MeshBasicMaterial({ map }))
  if (level === 1) floor.material.onBeforeCompile = polishedLobby
  floor.rotation.x = -Math.PI / 2
  floor.position.set(extension / 2, 0, (end + back) / 2)
  kit.scene.add(floor)
  return (day) => floor.material.color.setScalar(0.736 + 0.298 * day)
}
