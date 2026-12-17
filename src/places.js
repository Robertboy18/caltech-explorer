import { $ } from './ui'
import { gym } from './exhibits'
import { move } from './geo'

const events = [
  [177, 94, 0, 'Fleming cannon'],
  [188, 181, 2, 'Ditch Day'],
  [245, 183, 2, 'Ditch Day'],
  [70, 97, 3, 'GALCIT rocket test'],
  [-119, 462, 1, 'Rose Bowl ’84'],
  [-119, 508, 1, 'Rose Bowl ’84'],
]
export function places(p, replay, cartAction) {
  let court,
    inside = false,
    action,
    here
  const button = $('#interact'),
    exit = $('#exitGym')
  const distance = (x, z) => Math.hypot(x - p.x, z - p.z)
  function leave() {
    if (!inside) return
    inside = false
    document.body.classList.remove('indoors')
    Object.assign(p, { x: -180, z: 403.5, yaw: 1.01, pitch: 0 })
    show()
  }
  function enter() {
    if (inside) return court
    replay.stop()
    court ??= gym()
    inside = true
    here = { x: 0, z: 17.3 }
    p.yaw = 0
    p.pitch = 0.075
    document.body.classList.add('indoors')
    show()
    return court
  }
  function show(title, fn) {
    action = fn
    button.hidden = !title
    if (title && button.textContent !== title) button.textContent = title
  }
  exit.onclick = leave
  button.onclick = () => action?.()
  function update(games, mode, moving) {
    if (games.running) return show()
    if (inside) {
      if (here.z > 28.1 && Math.abs(here.x) < 1.7) return leave()
      if (here.z < 15.6) {
        show('Play Quantum Hoops', () => games.open(4))
      } else if (here.z > 25) show('Exit to campus', leave)
      else
        show('Step onto the court', () => {
          here.z = 12
          p.yaw = 0
        })
      return
    }
    const cart = mode !== 1 && cartAction?.()
    if (cart) return show(...cart)
    if (mode !== 0) return show()
    const d = distance(-185.22, 407)
    if (d < 2.4 && moving) return enter()
    if (d < 17.5) return show('Enter Braun Gym', enter)
    const e = events.find(([x, z]) => distance(x, z) < 18)
    if (e && !(e[2] === 0 && p.x > 182 && p.z < 100))
      return show(e[3], () => games.open(e[2]))
    show()
  }
  return {
    enter,
    leave,
    update,
    get inside() {
      return inside
    },
    interact() {
      action?.()
    },
    walk(dx, dz) {
      move(here, dx, dz, (x, z) => Math.abs(x) > 7.9 || z < -3.2 || z > 28.25)
    },
    draw(renderer, aspect) {
      const { cam, scene, ball } = court
      cam.aspect = aspect
      cam.updateProjectionMatrix()
      cam.position.set(here.x, 1.76, here.z)
      cam.rotation.set(p.pitch, -p.yaw, 0, 'YXZ')
      ball.position.set(0.86, 0.143, 6)
      renderer.render(scene, cam)
    },
  }
}
