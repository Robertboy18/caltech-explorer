import { validBasket, packing, describeItem } from '../shared/contracts/marketMenu'
import { roomObjects } from '../interiors/roomObjects'
import { brewTime, returnTime, atRegister, atHandoff } from './roomRules'
import { seating } from './seating'
import { marketDoor, patioGlass } from '../world/hameetman/marketDoor'
import { books } from '../world/hameetman/storeLobby'

export const northExit = { x: 130.2, z: 22.35, yaw: 0, pitch: 0.06 }
export const patioExit = { x: 135.46, z: patioGlass.z, yaw: Math.PI / 2, pitch: 0 }
export const atPatio = ({ x, z }) => x > 133.49 && Math.hypot(x - 133.74, z - patioGlass.z) < 2.72

export function marketExit({ x, z }) {
  // Leave space for the walker's shoulders beside the fixed sidelights.
  if (z > marketDoor.threshold && Math.abs(x) < marketDoor.leaf - 0.16) return northExit
  if (x < -2.78 && Math.abs(z + 20.406) < 0.84) return patioExit
}

export { brewTime, returnTime }

const cookie = 'caltech_order_v1='
const lifetime = 86400
let pending, observed, activeReset
function storedOrder() {
  return document.cookie.split(/;\s*/).find(c => c.startsWith(cookie))?.slice(cookie.length)
}
function saveOrder(value) {
  pending = value
  try {
    document.cookie = cookie + (value || '') + '; Path=' + new URL('.', location.href).pathname +
      '; SameSite=Lax; Max-Age=' + (value ? lifetime : 0)
    observed = storedOrder()
  } catch { /* Retain the ticket in memory when cookies are blocked. */ }
}
export function resetCafeOrder() {
  activeReset?.()
  saveOrder()
}

function readOrder() {
  if (typeof document === 'undefined') return
  try {
    const current = storedOrder()
    if (current !== observed) pending = current
    observed = current
  } catch { /* Cookies blocked. */ }
  if (!pending || !/^[1-9]\d{0,8}\.[a-z0-9:~-]{1,300}\.\d{13}$/.test(pending)) return
  const [number, items, placed] = pending.split('.')
  const ticket = Number(number)
  const basket = items === '0' || items === '1' ? undefined : items.split('~')
  if (basket && !validBasket(basket)) return
  const contents = basket ? { basket, ...packing(basket) } : { pastry: items === '1' }
  const elapsed = Date.now() - placed
  if (elapsed >= 0 && elapsed < lifetime * 1000)
    return { ticket, ...contents, readyAt: performance.now() + brewTime - elapsed }
}

function pickup({ ticket, basket, pastry }) {
  const label = basket ? (basket.length > 1 ? basket.length + ' items' : describeItem(basket[0]).split(' · ')[0])
    : pastry ? 'espresso and croissant' : 'espresso'
  return 'Pick up ' + label + ' · ' + ticket
}

export function cafe(seats) {
  const chairs = seating(seats)
  const saved = readOrder()
  let order = !!saved,
    contents = saved ?? {},
    readyAt = saved?.readyAt ?? 0,
    noticeUntil = 0,
    ticket = saved?.ticket ?? 0
  activeReset = () => {
    ticket = 0
    order = false
  }
  return {
    get seat() {
      return chairs.seat
    },
    seats,
    stand: chairs.stand,
    service(now) {
      if (roomObjects) return roomObjects.service()
      if (!ticket || (!order && now >= readyAt + returnTime)) return null
      return { elapsed: Math.max(0, now - readyAt + brewTime), pastry: contents.pastry, drink: contents.drink, collected: !order }
    },
    label(now) {
      const shared = roomObjects?.ticket()
      if (shared) {
        const age = roomObjects.now()-shared.start
        return 'Order ' + shared.ticket + ' · ' + (age < 0 ? 'In queue' :
          age < brewTime ? (shared.basket ? 'Preparing order' : 'Making espresso') : 'Pick up at the main counter')
      }
      if (!roomObjects && order)
        return now < readyAt
          ? 'Order ' + ticket + (contents.basket ? ' · Preparing order' : ' · Making espresso')
          : 'Order ' + ticket + ' · Pick up at the main counter'
      if (now < noticeUntil) return 'Moshaal · Take a book or leave one for another reader'
      const queued = roomObjects?.orders.filter(q => !q.collected && roomObjects.now() < q.start + brewTime)
      if (queued?.length) return 'Red Door · Making order ' + queued[0].ticket
      return 'Red Door · Café'
    },
    action({ x, z }, now) {
      if (chairs.seat) return chairs.action({ x, z })
      const shared = roomObjects?.ticket()
      const outstanding = roomObjects ? !!shared : order
      if (!outstanding && Math.hypot(x - books.x, z - books.z) < 1.3 && z > books.z)
        return [
          'Browse the book exchange',
          () => {
            noticeUntil = now + 4400
          },
        ]
      const server = roomObjects
      const full = !server || server.menu === true
      if (!outstanding && atRegister({x,z},full))
        return [
          'Order at the register',
          (selection = false, placed = now) => {
            if (server !== roomObjects || chairs.seat) return false
            const custom = typeof selection !== 'boolean'
            if (custom && (!full || !validBasket(selection))) return false
            if (server) return !server.ticket() && server.order(selection)
            if (order) return false
            ticket++
            order = true
            contents = custom ? { basket:selection.slice(), ...packing(selection) } : { pastry:selection }
            readyAt = placed + brewTime
            saveOrder([ticket, custom ? selection.join('~') : Number(selection), Date.now()].join('.'))
            return true
          },
          'register',
          full,
        ]
      if (shared && roomObjects.now() >= shared.start + brewTime && atHandoff({x,z}))
        return [
          pickup(shared),
          () => roomObjects.collect(shared.ticket),
        ]
      if (!roomObjects && order && now >= readyAt && atHandoff({x,z}))
        return [
          pickup({ ...contents, ticket }),
          () => {
            order = false
            saveOrder()
          },
        ]
      return chairs.action({ x, z })
    },
  }
}
