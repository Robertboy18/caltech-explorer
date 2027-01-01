// The court as it is drawn: temporary lines, turf, goals and any arena boards,
// the ball and its shadow, team rings under every participant, the ring under
// me and under the receiver (view.receiver), the restart gap, shot trail, net
// ripple, off-screen ball and team mate arrows, a marker over a hidden ball, the
// offside line and a taker's aim. About a dozen draw calls, all made on the
// first match.
import * as T from 'three'
import { lightweight } from '../engine/quality.js'
import { toWorld } from '../gameplay/soccer.js'
import { FLAGS } from '../match/wire.js'
import { courtMarks } from './courtMarks.js'
import { aimLine, offsideLine, playerRings, restartRing, shotTrail } from './markers.js'
import { matchBall } from './matchBall.js'
import { ballArrow, ballBeacon } from './arrow.js'
import { newsReader } from './news.js'

// The most team mates a format can point to, their arrows' colours and size,
// and how high up a figure they aim. A net has stopped swinging after this.
const mates = 4, hues = [[1, 0.48, 0.07], [0.25, 0.5, 1]], small = 0.65, chest = 1, settled = 90

/** Arrows toward the team mates I might pass to, while they are off screen. */
function mateArrows() {
  const pair = hues.map((hue) =>
    Array.from({ length: mates }, () => ballArrow('match mate arrow', hue, small)))
  return {
    meshes: pair.flat().map((a) => a.mesh),
    draw(view, ground) {
      const me = view.players[view.me]
      const on = me ? view.players.filter((p) => p.team === me.team && p !== me &&
        p.role === 'field' && !(p.flags & FLAGS.off)) : []
      pair.forEach((arrows, team) => arrows.forEach((arrow, i) => {
        const mate = me?.team === team ? on[i] : undefined
        arrow.mesh.visible = Boolean(mate)
        if (!mate) return
        const [x, z] = toWorld(view.court.pitch, mate.u, mate.v)
        arrow.target.set(x, ground(x, z) + chest, z)
      }))
    },
  }
}

function build(scene, ground) {
  const root = new T.Group()
  root.name = 'match view'
  const ball = matchBall(ground)
  const rings = playerRings(ground), gap = restartRing(ground)
  const trail = shotTrail(), arrow = ballArrow(), beacon = ballBeacon(), team = mateArrows()
  const offside = offsideLine(ground), aim = aimLine(ground)
  root.add(...ball.meshes, rings.mesh, gap.mesh, trail.mesh, arrow.mesh, beacon.mesh, ...team.meshes,
    offside.mesh, aim.mesh)
  scene.add(root)
  return { root, ball, rings, gap, trail, arrow, beacon, team, offside, aim }
}

/**
 * @param {object} scene  three.js scene to add to
 * @param {(x:number, z:number)=>number} ground
 */
export function matchView(scene, ground) {
  let made = null, marks = null, built = '', read = newsReader(), struck = null
  const feet = new T.Vector3()

  function lay(court, walls) {
    const key = `${court.pitch}/${court.format}/${walls}`
    if (key === built) return
    built = key
    if (marks) {
      made.root.remove(...marks.parts)
      marks.dispose()
    }
    marks = courtMarks(court, ground, walls)
    if (marks.parts.length) made.root.add(...marks.parts)
    struck = null
  }

  // The net shakes where a goal went in, on the match's own clock.
  function shake(view, low) {
    const goal = read(view).findLast((e) => e.kind === 'goal')
    // A new match counts from nothing again: an old goal is done with.
    if (struck && struck.id !== view.id) {
      marks.ripple(struck, Infinity)
      struck = null
    }
    if (goal && !low)
      struck = { id: view.id, end: Math.sign(view.ball.u) || 1, v: view.ball.v, h: view.ball.h, tick: view.tick }
    if (!struck) return
    const age = view.tick - struck.tick
    marks.ripple(struck, age / 60)
    if (age > settled) struck = null
  }

  function markMine(view) {
    const me = view.players[view.me]
    // Over my own penalty it would cover the keeper I am aiming past.
    const aimingPenalty = view.restart?.mine && view.restart.kind === 'penalty'
    if (!me || aimingPenalty) return made.beacon.aim(made.ball.position, null)
    const [x, z] = toWorld(view.court.pitch, me.u, me.v)
    made.beacon.aim(made.ball.position, feet.set(x, ground(x, z), z))
  }

  return {
    /**
     * Show this moment. Called every frame of a match, paused or not.
     * @param {import('./viewState.js').ViewState} view
     */
    draw(view) {
      made ??= build(scene, ground)
      made.root.visible = true
      const low = lightweight(scene.userData.graphics)
      lay(view.court, Boolean(view.walls))
      made.ball.draw(view)
      made.rings.draw(view)
      made.gap.draw(view)
      made.offside.draw(view)
      made.aim.draw(view)
      made.trail.draw(view, made.ball.position, low)
      // A passer-by or a watcher is not looking for the ball.
      made.arrow.mesh.visible = view.me >= 0
      made.arrow.target.copy(made.ball.position)
      made.team.draw(view, ground)
      markMine(view)
      shake(view, low)
    },
    /** Take everything off the scene's view: the match has ended. */
    hide() {
      if (!made) return
      made.root.visible = false
      made.trail.clear()
      made.offside.clear()
      read = newsReader()
      struck = null
    },
  }
}
