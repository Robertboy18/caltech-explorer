import * as T from 'three'
import { figures } from './people'
import { brewTime, returnTime } from './cafe'

const half = Math.PI / 2
const ease = (t, start, end) => T.MathUtils.smoothstep(t, start, end)

// Local metres. Walk through the gap between the register and the island,
// face the group head, then carry the shot to the open end of the bar.
export function servicePose(t) {
  const turn = ease(t, 0, 450)
  const walk = ease(t, 240, 1910)
  const face = ease(t, 1440, 1940)
  const carry = ease(t, 3120, 4730)
  const back = ease(t, brewTime + 450, brewTime + returnTime - 550)
  const travel = walk * 1.95 + carry * 1.69 - back * 3.64
  const depart = ease(t, brewTime + 180, brewTime + 700)
  const step = (walk > 0 && walk < 1) || (carry > 0 && carry < 1) || (back > 0 && back < 1)
  return {
    x: 3.75 - 0.93 * ease(t, 160, 850) + 0.93 * ease(t, brewTime + 2450, brewTime + returnTime),
    z: -2.5 + travel,
    yaw: -Math.PI + Math.PI * turn - half * (face + depart),
    phase: travel * 5.2,
    stationary: !step,
    serving: !step || (carry > 0 && !depart),
    press: Math.sin(ease(t, 1920, 3000) * Math.PI * 2) * 0.085,
    carry,
  }
}

export function counterService(model) {
  const barista = figures(model, 1)
  const uniform = { id: 3, shirt: 0x352e2d, pants: 0x31353b, hair: 0x211c19, skin: 0xb87757, size: 0.99 }
  const cup = new T.Group()
  cup.name = 'Espresso'
  const piece = (geometry, color) => new T.Mesh(geometry, new T.MeshLambertMaterial({ color }))
  const porcelain = piece(new T.CylinderGeometry(0.05, 0.035, 0.084, 16), 0xfff7eb)
  const coffee = piece(new T.CircleGeometry(0.044, 16), 0x7a3b17)
  coffee.rotation.x = -half
  coffee.position.y = 0.043
  const handle = piece(new T.TorusGeometry(0.022, 0.005, 6, 12), 0xfff7eb)
  handle.rotation.y = half
  handle.position.z = 0.05
  cup.add(porcelain, coffee, handle)
  const bag = piece(new T.BoxGeometry(0.17, 0.074, 0.23), 0xd4a673)
  const fold = piece(new T.BoxGeometry(0.055, 0.008, 0.233), 0xe2b67f)
  fold.position.set(0.056, 0.04, 0)
  const seal = piece(new T.BoxGeometry(0.111, 0.006, 0.046), 0xb73022)
  seal.position.set(0.008, 0.048, 0)
  bag.add(fold, seal)
  bag.position.set(1.89, 1.107, 1.5)
  model.add(cup, bag)
  let previous
  function update(order) {
    // Keep the idle canvas reusable, including while a finished order waits.
    const frame = order ? Math.floor(Math.min(brewTime + returnTime, order.elapsed) * 0.03) : -1
    const key = order?.collected ? -frame - 2 : frame
    if (key === previous) return key
    previous = key
    const t = frame * 1000 / 30
    const pose = servicePose(t)
    barista.begin()
    barista.draw({ ...uniform, ...pose }, pose.x, 0, pose.z, pose.yaw, pose.phase, true)
    barista.finish(true)
    cup.visible = t >= 1930 && !order.collected
    bag.visible = cup.visible && order.pastry && t >= brewTime
    const drop = ease(t, 4650, brewTime)
    const lift = ease(t, 2870, 3180)
    cup.position.set(
      2.44 + lift * 0.13 - drop * 0.66,
      1.292 + lift * 0.034 - 0.213 * drop,
      -0.55 + pose.carry * 1.69,
    )
    return key
  }
  update(null)
  return update
}
