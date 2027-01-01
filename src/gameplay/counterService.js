import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { figures } from './people'
import { brewTime, returnTime } from './cafe'
import { espresso } from '../world/hameetman/espressoMachine'
import { orderDesk } from '../world/hameetman/storeLobby'

const half = Math.PI / 2
const ease = T.MathUtils.smoothstep
const mix = T.MathUtils.lerp
const till = { x: 3.86, z: -2.5, reach: 0.607 },
  aisle = 2.89,
  counter = 2.72
// The handle is 84 mm from the centre of the cup at the middle of the palm.
const arm = 0.231, // sleeve centreline of figure 3, at scale 1
  cupSide = -arm + 0.084
const cupDrop = 2.1,
  bagDrop = 2.08
const atMachine = espresso.z - cupSide,
  atPickup = 1.14 - cupSide
const cupBase = 0.035,
  bagBase = 0.037,
  foldHeight = 0.092

// Sample an absolute ticket time, including when re-entering with an order.
// Walk down the staff aisle, pull the cup out before lifting, then step in
// and lean to place the order on the board. The return has empty hands.
function servicePose(t, pastry) {
  const exit = ease(t, 335, 1120),
    arrive = ease(t, 665, 1850)
  const walk = ease(t, 3080, 4640),
    step = ease(t, 4270, 4660)
  const leave = ease(t, 5390, 5730),
    back = ease(t, 5520, 7590)
  const home = ease(t, 7220, brewTime + returnTime)
  const x = aisle + (till.x - aisle) * (1 - exit + home) - (aisle - counter) * (step - leave)
  const z = till.z + (atMachine - till.z) * (arrive - back) + (atPickup - atMachine) * (walk - back)
  const yaw =
    half *
    (-2 +
      ease(t, 355, 746) +
      ease(t, 770, 1160) -
      ease(t, 1290, 1760) +
      ease(t, 3090, 3520) -
      ease(t, 4080, 4620) -
      ease(t, 5440, 5850) -
      ease(t, 7170, 7630) +
      ease(t, 7840, 8290))
  const phase =
    ((till.x - aisle) * (exit + home) + z - till.z + 2 * (atPickup - till.z) * back) * 5.1
  const stride = (v) => Math.min(0.88, 7 * v * (1 - v))
  const gait = Math.max(stride(exit), stride(arrive), stride(walk), stride(back), stride(home))
  const pack = ease(t, 175, 414),
    reach = ease(t, 4310, 4870),
    release = ease(t, 5080, 5430)
  const lean =
    0.21 * (ease(t, 0, 175) - pack) +
    0.18 * (ease(t, 1610, 1900) - ease(t, 2820, 3150)) +
    0.34 * (reach - release)
  const carry = 1.245 + Math.sin(phase * 2) * gait * 0.008
  const rest = { y: 1.1, z: 0.156 }
  const grip = (a, b, v) => ({ y: mix(a.y, b.y, v), z: mix(a.z, b.z, v) })
  // Raise the hand inside the aisle before reaching past the hot handle.
  const button = {
    y: mix(rest.y, 1.47, ease(t, 1490, 1790)) - 0.192 * ease(t, 2070, 2390),
    z: mix(rest.z, 0.394, ease(t, 1700, 1920) - ease(t, 1980, 2200)),
  }
  let cup = grip(
    button,
    { y: espresso.grate + cupBase, z: aisle - espresso.x },
    ease(t, 2390, 2760),
  )
  cup.z = mix(cup.z, 0.307, ease(t, 2790, 3060))
  cup.y =
    mix(cup.y, carry, ease(t, 3040, 3230)) + 0.005 * (ease(t, 2760, 2840) - ease(t, 3010, 3200))
  cup = grip(cup, { y: espresso.board + cupBase, z: counter - cupDrop }, ease(t, 4490, 5040))
  const packAt = { y: orderDesk.top + bagBase + foldHeight, z: till.reach }
  let bag = grip(grip(rest, packAt, ease(t, 0, 175)), { y: carry + 0.04, z: 0.226 }, pack)
  bag = grip(
    bag,
    { y: espresso.board + bagBase + foldHeight, z: counter - bagDrop },
    ease(t, 4540, 5080),
  )
  const withdraw = grip(cup, rest, release)
  withdraw.y += 0.026 * (ease(t, 5080, 5180) - ease(t, 5330, 5490))
  return {
    x,
    z,
    yaw,
    lean,
    phase,
    gait,
    palms: [withdraw, pastry ? grip(bag, rest, release) : rest],
  }
}

// One draw per independently moving part, including the porcelain handle,
// paper seams and the two streams. Built only when the room is created.
function piece(material, name, parts) {
  const geometry = mergeGeometries(
    parts.map(([g, tint]) => {
      const color = new T.Color(tint)
      const rgb = new Float32Array(g.attributes.position.count * 3)
      for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i)
      return g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    }),
  )
  const mesh = new T.Mesh(geometry, material)
  mesh.name = name
  return mesh
}

function makeCup(material) {
  const profile = [
    [0, -cupBase],
    [0.029, -cupBase],
    [0.035, -0.028],
    [0.041, -0.013],
    [0.047, 0.032],
    [0.045, cupBase],
    [0.042, cupBase],
    [0.041, 0.029],
    [0.035, -0.006],
    [0.026, -0.026],
    [0, -0.026],
  ]
  const cup = piece(material, 'Espresso', [
    [
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        20,
      ),
      0x36353e,
    ],
    [new T.TorusGeometry(0.021, 0.005, 6, 12).translate(-0.052, 0, 0), 0x36353e],
  ])
  const coffee = piece(material, 'Crema', [
    [new T.CircleGeometry(0.88, 20), 0x743515],
    [new T.RingGeometry(0.88, 1, 20), 0xc08848],
  ])
  coffee.rotation.x = -half
  cup.add(coffee)
  return { cup, coffee }
}

function makeBag(material) {
  // Pinch the upper half of the paper sleeve into a folded seam.
  const paper = new T.BoxGeometry(0.154, 0.11, 0.19, 1, 2, 1).translate(0, 0.055 - bagBase, 0)
  const p = paper.attributes.position
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.05) p.setZ(i, p.getZ(i) * 0.09)
  paper.computeVertexNormals()
  return piece(material, 'Pastry bag', [
    [paper, 0xdab084],
    [new T.BoxGeometry(0.157, 0.021, 0.024).translate(0, 0.065, 0.005), 0xe2bb8b],
    [new T.BoxGeometry(0.042, 0.028, 0.028).translate(0, 0.064, 0.006), 0xb73625],
  ])
}

// Fade the contact at lift-off without adding a shadow map to the room.
function contact(model, prop, width, depth) {
  const disc = new T.CircleGeometry(1, 16)
  const tint = new Float32Array(disc.attributes.position.count * 4).fill(1)
  for (let i = 7; i < tint.length; i += 4) tint[i] = 0
  disc.setAttribute('color', new T.BufferAttribute(tint, 4))
  const patch = new T.Mesh(
    disc,
    new T.MeshBasicMaterial({
      color: 0x22130c,
      transparent: true,
      vertexColors: true,
      depthWrite: false,
    }),
  )
  patch.rotation.x = -half
  patch.scale.set(width, depth, 1)
  model.add(patch)
  return (bottom, surface, fade) => {
    patch.visible = prop.visible && fade > 0 && bottom < surface + 0.06
    patch.rotation.z = prop.rotation.y
    patch.position.set(prop.position.x, surface + 0.001, prop.position.z)
    patch.material.opacity = 0.79 * fade * (1 - ease(bottom, surface, surface + 0.06))
  }
}

export function counterService(model) {
  const barista = figures(model, 1)
  const uniform = {
    id: 3,
    shirt: 0x352e2d,
    pants: 0x31353b,
    hair: 0x211c19,
    skin: 0xb87757,
    size: 1,
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  const { cup, coffee } = makeCup(material)
  const bag = makeBag(material)
  const pour = piece(
    material,
    'Extraction',
    [-1, 1].map((side) => [
      new T.CylinderGeometry(0.003, 0.0018, 1, 5).translate(
        espresso.x,
        -0.5,
        espresso.z + side * 0.022,
      ),
      0x74340f,
    ]),
  )
  const cupShadow = contact(model, cup, 0.072, 0.072)
  const bagShadow = contact(model, bag, 0.102, 0.132)
  model.add(cup, bag, pour)
  // Leave the barista's landing spot clear at (2.10, 1.14). Five
  // completed orders fit along the front edge, three behind them.
  const backRow = [0.92, 1.317, 1.537]
  const waiting = []
  let previous, queue = ''
  function pendingOrders(orders) {
    // Ticket numbers restart in a new room. The overhead view may
    // skip the idle frame between two different groups’ first orders.
    const key = orders?.map(q => q.ticket + (q.pastry ? 'p' : '') + (q.drink === false ? 'f' : '')).join('/') || ''
    if (key === queue) return false
    queue = key
    for (const pair of waiting) pair.cup.visible = pair.bag.visible = false
    orders?.forEach((ticket, i) => {
      if (!waiting[i]) {
        const served = cup.clone(), wrapped = bag.clone()
        served.rotation.y = wrapped.rotation.y = -half
        const liquid = served.children[0]
        liquid.visible = true
        liquid.scale.setScalar(0.041)
        liquid.position.y = 0.025
        model.add(served,wrapped)
        waiting.push({cup:served,bag:wrapped})
      }
      const pair = waiting[i]
      const front = i < 5
      const z = front ? 0.905 + 0.162 * i : backRow[i - 5]
      pair.cup.position.set(front ? 1.738 : 2.28, espresso.board + cupBase, z)
      pair.bag.position.set(front ? 1.885 : 2.12, espresso.board + bagBase, z)
      pair.cup.visible = ticket.drink !== false
      pair.bag.visible = ticket.pastry
    })
    return true
  }
  function update(order) {
    // Keep the idle canvas reusable, including while a finished order waits.
    const frame = order ? Math.floor(Math.min(brewTime + returnTime, order.elapsed) * 0.03) : -1
    const key = order ? frame * 8 + (order.drink === false ? 4 : 0) + (order.pastry ? 2 : 0) + (order.collected ? 1 : 0) : -1
    const queueChanged = pendingOrders(order?.waiting)
    const stamp = queue ? key + ':' + queue : key
    if (!queueChanged && key === previous) return stamp
    previous = key
    const t = (Math.max(0, frame) * 1000) / 30
    const pose = servicePose(t, order?.pastry)
    update.cashier = pose
    barista.begin()
    barista.draw(
      { ...uniform, ...pose },
      pose.x,
      0,
      pose.z,
      pose.yaw,
      pose.phase,
      true,
      0,
      pose.gait,
    )
    barista.finish(true)

    cup.visible = !!order && !order.collected && order.drink !== false
    bag.visible = !!order && !order.collected && order.pastry
    const fill = ease(t, espresso.start, espresso.end)
    coffee.visible = fill > 0
    coffee.position.y = mix(-0.024, 0.025, fill)
    coffee.scale.setScalar(mix(0.027, 0.041, fill))
    pour.visible = cup.visible && fill > 0 && fill < 1
    pour.position.y = espresso.y
    pour.scale.y = espresso.y - espresso.grate - cupBase - coffee.position.y

    const { x, z, yaw, palms } = pose
    function hold(prop, palm, side, offset) {
      prop.rotation.y = yaw
      prop.position.set(
        x + side * Math.cos(yaw) + palm.z * Math.sin(yaw),
        palm.y - offset,
        z - side * Math.sin(yaw) + palm.z * Math.cos(yaw),
      )
    }
    if (t < 2760) {
      cup.rotation.y = -half
      cup.position.set(espresso.x, espresso.grate + cupBase, espresso.z)
    } else hold(cup, palms[0], cupSide, 0)
    if (t < 175) {
      bag.position.set(till.x - arm, orderDesk.top + bagBase, till.z - till.reach)
      bag.rotation.y = -Math.PI
    } else hold(bag, palms[1], arm, foldHeight)
    if (t >= 5080) {
      cup.rotation.y = bag.rotation.y = -half
      cup.position.set(cupDrop, espresso.board + cupBase, atPickup + cupSide)
      bag.position.set(bagDrop, espresso.board + bagBase, atPickup + arm)
    }
    const land = ease(t, 4790, 5040)
    cupShadow(
      cup.position.y - cupBase,
      t < 3100 ? espresso.grate : espresso.board,
      1 - ease(t, 2760, 2820) + land,
    )
    bagShadow(
      bag.position.y - bagBase,
      t < 430 ? orderDesk.top : espresso.board,
      1 - ease(t, 175, 218) + land,
    )
    return stamp
  }
  update(null)
  return update
}
