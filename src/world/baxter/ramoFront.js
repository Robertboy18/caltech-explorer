import * as T from 'three'
import { ramoCanopy, ramoDoors, ramoFront } from './ramoPlan'

const bronze = '#4b4136',
  iron = '#322e2b',
  glass = '#333842',
  metal = '#a59a88'

function pairedDoors(len, base, face, box, notices) {
  const center = len / 2,
    width = (len - 0.26) / 2
  face(0.044, base - 0.113, len - 0.088, 2.39, 0.014, iron)
  for (const s of [-1, 1]) {
    const x = center + (s * width) / 2
    for (const [y, h] of [
      [0.175, 0.771],
      [1.056, 1.054],
    ])
      face(x - width / 2 + 0.064, base + y, width - 0.128, h, 0.029, glass, 0.078)
    box(x, base + 0.057, width - 0.015, 0.222, 0.067, 0.069, bronze)
    box(x, base + 1.002, width - 0.025, 0.098, 0.062, 0.083, bronze)
    // Slim bronze rails and the pulls at the meeting stiles.
    box(x, base + 1.046, width - 0.19, 0.038, 0.148, 0.038, '#827566')
    for (const j of [-1, 1])
      box(x + j * (width / 2 - 0.124), base + 1.046, 0.032, 0.04, 0.119, 0.074, metal)
    for (const j of [-1, 1])
      box(x + j * (width / 2 - 0.027), base + 1.11, 0.052, 2.206, 0.068, 0.062, bronze)
  }
  for (const u of [center - width - 0.041, center + width + 0.041])
    box(u, base + 1.115, 0.088, 2.32, 0.103, 0.139, metal)
  box(center, base + 2.194, width * 2 + 0.169, 0.148, 0.092, 0.133, bronze)
  box(center, base + 2.281, len - 0.18, 0.043, 0.118, 0.175, metal)
  if (notices)
    for (const [i, paper] of ['#e3dfd6', '#eee8d8'].entries()) {
      const u = center + 0.089 + i * 0.299
      face(u, base + 1.382, 0.222, 0.307, 0.047, paper)
      face(u + 0.025, base + 1.623, 0.163, 0.027, 0.054, i === 0 ? '#34393b' : '#8c4d42')
      for (let j = 0; j < 5; j++)
        face(u + 0.025, base + 1.579 - j * 0.031, j === 4 ? 0.092 : 0.169, 0.012, 0.054, '#706e68')
    }
}

function centerBay(b, len, face, box) {
  const { x, z, width, depth, bottom, top } = ramoCanopy
  // The pale central panel has an outlet and two strips of dark glazing.
  // Its canopy does not mark a door. The fluted metal continues above it.
  face(0.025, 0.411, len - 0.05, 13.62, 0.023, iron)
  for (const s of [-1, 1]) {
    const u = len / 2 + s * 0.941
    face(u - 0.229, 0.463, 0.458, 13.566, 0.044, glass, 0)
    box(u, 1.563, 0.477, 0.067, 0.074, 0.052, bronze)
    for (const j of [-1, 1]) box(u + j * 0.239, 7.23, 0.055, 13.66, 0.094, 0.11, bronze)
  }
  box(len / 2, 1.67, 1.305, 2.83, 0.096, 0.171, '#e4d9bf')
  box(len / 2 + 0.281, 0.995, 0.165, 0.151, 0.218, 0.131, '#d0c9b9')
  box(len / 2 + 0.281, 0.988, 0.133, 0.096, 0.286, 0.021, metal)
  for (const u of [0.062, len - 0.062]) box(u, 7.226, 0.146, 13.82, 0.119, 0.253, '#c3ad90')
  for (let i = -9; i <= 9; i++)
    box(len / 2 + i * 0.068, 8.67, 0.025, 10.61, 0.086, 0.064, '#8e7b63')
  b.box(x, (top + bottom) / 2, z, width, top - bottom, depth, '#65584d')
  b.box(x, bottom + 0.007, z, width - 0.066, 0.026, depth - 0.046, '#b69f83')
  b.box(x, bottom - 0.011, z, 1.57, 0.02, 0.279, iron)
  b.box(x, bottom - 0.025, z, 1.38, 0.014, 0.168, '#fff3d4')
  b.steps.solids.wall(x, z, width, depth, 0, bottom - 0.032, top)
}

function display(len, face, box) {
  const u = len / 2,
    y = 1.64
  box(u, y, 0.717, 1.171, 0.083, 0.156, '#72695b')
  box(u, y, 0.654, 1.095, 0.17, 0.036, '#ada491')
  face(u - 0.281, y - 0.499, 0.562, 0.998, 0.193, '#ded4bf')
  for (const s of [-1, 1]) {
    box(u + s * 0.327, y, 0.035, 1.154, 0.182, 0.075, metal)
    box(u, y + s * 0.553, 0.677, 0.044, 0.184, 0.077, metal)
  }
}

// The lettered panels face the lawn from the back of each recess.
// Short, deeply scored panels sit above the dark bronze on the angled faces.
export function ramoWall(b, edge, len, face, box) {
  const door = ramoDoors.find((d) => d.edge === edge)
  if (door) {
    pairedDoors(len, door.base, face, box, edge === 3)
    for (let i = 0; i <= 9; i++) face(0.04, 3.084 + 1.16 * i, len - 0.08, 0.042, 0.024, '#635347')
  } else if (edge === 7) {
    centerBay(b, len, face, box)
  } else if (edge === 0 || edge === 14) {
    display(len, face, box)
  } else if (len > 1) {
    for (const y of [2.43, 6.12, 9.794, 13.453]) {
      face(0, y, len, 0.038, 0.012, '#9d8973')
      face(0, y + 0.038, len, 0.016, 0.012, '#e1cdb0')
    }
    // Pale arrises frame the exposed aggregate on the projecting piers.
    if (edge === 4 || edge === 10)
      for (const u of [0.086, len - 0.086]) box(u, 7.097, 0.164, 14.23, 0.021, 0.096, '#d6c4a9')
  }
}

export function ramoSigns(scene) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 172
  const c = canvas.getContext('2d')
  c.font = 'bold 61px Arial'
  c.textAlign = 'center'
  c.letterSpacing = '14px'
  for (const [i, text] of ['Ramo Auditorium &', 'Baxter Lecture Hall'].entries()) {
    const y = 67 + i * 70
    // Small stand-offs leave a dark rim under each raised metal letter.
    c.fillStyle = '#211e1ca1'
    c.fillText(text, 514, y + 4, 941)
    c.fillStyle = '#3b3b39'
    c.fillText(text, 512, y, 941)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const plane = new T.PlaneGeometry(2.94, 0.496)
  const mat = new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false })
  for (const side of [2, 12]) {
    const [x, z] = ramoFront[side],
      [X, Z] = ramoFront[side + 1]
    const sign = new T.Mesh(plane, mat)
    sign.position.set((x + X) / 2, side === 2 ? 2.854 : 2.714, (z + Z) / 2 + 0.028)
    sign.rotation.y = Math.atan2(z - Z, X - x)
    sign.receiveShadow = true
    scene.add(sign)
  }
}

// Three isolated returns on the lawn reach 2.21 m above datum. Match the
// split casting and recessed disc in the Caltech Auditoriums photograph.
// The profile on the pond side and the patina are estimates.
export function pondSculpture(b, ground) {
  const x = 11.54,
    z = -20.79,
    base = ground(x, z) - 0.075
  const w = 0.738,
    h = 0.851,
    y = 2.21 - h / 2
  b.contacts.box(x, z, w, 0.418, 0, base, 2.21)
  b.box(x, (base + 2.21) / 2, z, w, 2.21 - base, 0.271, '#344947')
  for (const side of [-1, 1]) {
    const pt = (u, v, d) => [x + side * u, y + v, z + side * d]
    const start = y - h / 2
    b.box(x, (base + start) / 2, z + side * 0.167, w, start - base - 0.016, 0.082, '#59726b')
    b.box(x, start - 0.051, z + side * 0.209, w, 0.064, 0.012, '#608178')
    // Radial strips from the high center to the rim and the four edges.
    // Leave a narrow gap down the middle for the two separate halves.
    const n = 40
    function section(i) {
      const a = (i * Math.PI * 2) / n,
        u = Math.cos(a),
        v = Math.sin(a)
      const edge = 0.5 / Math.max(Math.abs(u), Math.abs(v))
      const texture = 0.004 * Math.sin(18.365 * i) + 0.003 * Math.cos(5.3 * i)
      const slit = Math.abs(u) < 0.001
      return [
        pt(0, 0, 0.202),
        pt(0.074 * u, 0.17 * v, 0.178 + texture),
        pt(0.218 * u, 0.236 * v, 0.144 + texture),
        pt(0.265 * u, 0.265 * v, 0.142),
        pt(0.27 * u, 0.27 * v, slit ? 0.169 : 0.186 + texture),
        pt(0.296 * u, 0.296 * v, slit ? 0.187 : 0.211 + texture),
        pt(w * edge * u, h * edge * v, 0.205 + texture),
        pt(w * edge * u, h * edge * v, 0.137),
      ]
    }
    for (let i = 0; i < n; i++) {
      const a = section(i),
        c = section((i + 1) % n)
      const shade = 0.9 + 0.081 * Math.sin(i * 17.76)
      const tones = ['#576365', '#48565a', '#424e56', '#2b4040', '#566466', '#716e6b', '#42504c']
      for (const [j, tone] of tones.entries()) {
        // Separate the two top pieces at the vertical saw cut.
        if (j >= 3) {
          for (const ray of [a, c]) {
            if (Math.abs(ray[j][0] - x) < 0.001)
              for (let k = j; k < ray.length; k++)
                ray[k][0] += side * (i < 10 || i >= 30 ? 0.012 : -0.012)
          }
        }
        b.quad(a[j], a[j + 1], c[j + 1], c[j], tone, shade)
      }
    }
    b.box(x, y, z + side * 0.183, 0.009, 0.337, 0.044, '#303b3c')
  }
}
