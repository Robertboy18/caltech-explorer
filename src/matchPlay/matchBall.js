// The match ball as drawn: it rolls the way it travels, bobs as it is carried,
// has a shadow, and shows through whatever hides it.
import * as T from 'three'
import { ballRadius, toWorld } from '../gameplay/soccer.js'
import { ballMesh } from '../gameplay/soccerPlay.js'

// Carried faster than this, it hops a little with each stride.
const walking = 1, hop = 0.06, strides = 4
// Further than this between frames is a new place, not a roll.
const jump = 3

function faint(ball) {
  const mesh = new T.Mesh(ball.geometry, new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, depthFunc: T.GreaterDepth,
  }))
  mesh.renderOrder = 10
  return mesh
}

/** @param {(x:number, z:number)=>number} ground */
export function matchBall(ground) {
  const ball = ballMesh()
  ball.name = 'match ball'
  ball.add(faint(ball))
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.22, 20).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3, depthWrite: false }),
  )
  shadow.name = 'match shadow'
  const axis = new T.Vector3()
  let rolled = 0, last = null

  function draw(view) {
    const { u, v, h } = view.ball
    const [x, z] = toWorld(view.court.pitch, u, v)
    const level = ground(x, z)
    const dx = last ? x - last.x : 0, dz = last ? z - last.z : 0, far = Math.hypot(dx, dz)
    last = { x, z }
    if (far > 1e-4 && far < jump) {
      rolled += far
      ball.rotateOnWorldAxis(axis.set(dz / far, 0, -dx / far), far / ballRadius)
    }
    const carried = view.owner >= 0 && !view.hands && view.players[view.owner]?.speed > walking
    ball.position.set(x, level + h + (carried ? hop * Math.abs(Math.sin(rolled * strides)) : 0), z)
    shadow.position.set(x, level + 0.045, z)
    shadow.scale.setScalar(Math.max(0.45, Math.min(1, 1 - (h - ballRadius) * 0.15)))
  }

  return { meshes: [ball, shadow], position: ball.position, draw }
}
