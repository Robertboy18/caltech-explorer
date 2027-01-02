// The pointers: at the edge of the screen toward a ball or team mate that is
// out of view, and over a ball my own figure hides. Each is placed as the
// picture is drawn, so it suits any camera.
import * as T from 'three'

// How far from the middle the arrow sits, in screen halves: the sides, and the
// top and bottom, which leaves room for the scoreboard and buttons.
const edgeX = 0.88, edgeY = 0.72
// A ball nearer the edge than this still counts as in view.
const seen = 0.98
// In front of the camera, and how big on screen.
const depth = 2, size = 0.07

const relative = new T.Vector3()

/**
 * @param {T.Camera} camera  with its matrices up to date
 * @param {T.Vector3} point  in the world
 * @returns {null|{x:number, y:number, angle:number}} where on the screen
 *   (-1..1) and which way to point, null while the point is in view
 */
export function edgeArrow(camera, point) {
  relative.copy(point).applyMatrix4(camera.matrixWorldInverse)
  const sx = camera.projectionMatrix.elements[0], sy = camera.projectionMatrix.elements[5]
  const w = -relative.z
  let x = relative.x * sx, y = relative.y * sy
  if (w > camera.near && Math.abs(x) <= seen * w && Math.abs(y) <= seen * w) return null
  // Dead behind: point down, back toward it.
  if (Math.hypot(x, y) < 1e-6) y = -1
  const k = 1 / Math.max(Math.abs(x) / edgeX, Math.abs(y) / edgeY)
  return { x: x * k, y: y * k, angle: Math.atan2(y, x * (sy / sx)) }
}

const gold = [1, 0.82, 0.1], rim = [0.02, 0.03, 0.05]

function shape(fill) {
  // A dark rim drawn first, then the arrow over it.
  const triangle = (s) => [s, 0, 0, -0.7 * s, 0.75 * s, 0, -0.7 * s, -0.75 * s, 0]
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute([...triangle(1.35), ...triangle(1)], 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(
    [...rim, ...rim, ...rim, ...fill, ...fill, ...fill], 3))
  return geometry
}

/** A triangle drawn over everything, placed by its own onBeforeRender. */
function pointer(name, fill) {
  const mesh = new T.Mesh(shape(fill), new T.MeshBasicMaterial({
    vertexColors: true, depthTest: false, depthWrite: false, transparent: true, side: T.DoubleSide,
    fog: false, toneMapped: false,
  }))
  mesh.name = name
  mesh.renderOrder = 20
  mesh.frustumCulled = false
  mesh.matrixAutoUpdate = false
  mesh.matrixWorldAutoUpdate = false
  return mesh
}

/**
 * @param {string} [name]
 * @param {number[]} [fill]  red, green, blue
 * @param {number} [scaled]  against the ball's arrow
 */
export function ballArrow(name = 'match arrow', fill = gold, scaled = 1) {
  const mesh = pointer(name, fill)
  const target = new T.Vector3()
  const at = new T.Vector3(), turn = new T.Quaternion(), roll = new T.Quaternion()
  const scale = new T.Vector3(), axis = new T.Vector3(0, 0, 1)
  // Runs after the scene's matrices are set and before this one is used.
  mesh.onBeforeRender = (renderer, scene, camera) => {
    const found = edgeArrow(camera, target)
    if (!found) return void mesh.matrixWorld.makeScale(0, 0, 0)
    const halfHeight = depth / camera.projectionMatrix.elements[5]
    const halfWidth = depth / camera.projectionMatrix.elements[0]
    at.set(found.x * halfWidth, found.y * halfHeight, -depth).applyMatrix4(camera.matrixWorld)
    turn.setFromRotationMatrix(camera.matrixWorld).multiply(roll.setFromAxisAngle(axis, found.angle))
    // By the shorter side, so a phone held upright does not get a huge one.
    mesh.matrixWorld.compose(at, turn, scale.setScalar(Math.min(halfWidth, halfHeight) * size * scaled))
  }
  return { mesh, target }
}

// My figure as the eye sees past it, how far over the ball its marker hangs,
// and the marker's size.
const girth = 0.45, height = 1.9, hang = 2.3, mark = 0.34

/**
 * Whether a figure standing at feet is between the eye and the ball.
 * @param {T.Vector3} eye
 * @param {T.Vector3} ball
 * @param {T.Vector3} feet
 */
export function hides(eye, ball, feet) {
  const dx = ball.x - eye.x, dz = ball.z - eye.z
  const ox = eye.x - feet.x, oz = eye.z - feet.z
  // Where the sight line passes through the upright cylinder round the figure.
  const a = dx * dx + dz * dz, b = 2 * (ox * dx + oz * dz), c = ox * ox + oz * oz - girth * girth
  const root = b * b - 4 * a * c
  if (!a || root < 0) return false
  const enter = Math.max(0, (-b - Math.sqrt(root)) / (2 * a))
  const leave = Math.min(1, (-b + Math.sqrt(root)) / (2 * a))
  if (leave <= enter) return false
  const at = (t) => eye.y + (ball.y - eye.y) * t
  return Math.min(at(enter), at(leave)) < feet.y + height && Math.max(at(enter), at(leave)) > feet.y
}

/** A marker pointing down at the ball while my figure hides it. */
export function ballBeacon() {
  const mesh = pointer('match beacon', gold)
  const ball = new T.Vector3(), feet = new T.Vector3()
  const at = new T.Vector3(), turn = new T.Quaternion()
  const down = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -Math.PI / 2)
  const scale = new T.Vector3().setScalar(mark)
  let playing = false
  mesh.onBeforeRender = (renderer, scene, camera) => {
    if (!playing || !hides(camera.position, ball, feet)) return void mesh.matrixWorld.makeScale(0, 0, 0)
    turn.setFromRotationMatrix(camera.matrixWorld).multiply(down)
    mesh.matrixWorld.compose(at.copy(ball).setY(ball.y + hang), turn, scale)
  }
  /** @param {T.Vector3} drawn the ball  @param {T.Vector3|null} mine where my figure stands */
  function aim(drawn, mine) {
    playing = Boolean(mine)
    ball.copy(drawn)
    if (mine) feet.copy(mine)
  }
  return { mesh, aim }
}
