import { roomObjects } from './roomObjects'
import { brewTime, returnTime, atRegister, atHandoff } from './roomRules'
import { seating } from './seating'
import { marketDoor, patioGlass } from './marketDoor'
import { books } from './storeLobby'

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
  if (!pending || !/^[1-9]\d{0,8}\.[01]\.\d{13}$/.test(pending)) return
  const [ticket, pastry, placed] = pending.split('.').map(Number)
  const elapsed = Date.now() - placed
  if (elapsed >= 0 && elapsed < lifetime * 1000)
    return { ticket, pastry: Boolean(pastry), readyAt: performance.now() + brewTime - elapsed }
}

export function cafe(seats) {
  const chairs = seating(seats)
  const saved = readOrder()
  let order = !!saved,
    pastry = saved?.pastry ?? false,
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
      return { elapsed: Math.max(0, now - readyAt + brewTime), pastry, collected: !order }
    },
    label(now) {
      const shared = roomObjects?.ticket()
      if (shared) {
        const age = roomObjects.now()-shared.start
        return 'Order ' + shared.ticket + ' · ' + (age < 0 ? 'In queue' :
          age < brewTime ? 'Making espresso' : 'Pick up at the main counter')
      }
      if (!roomObjects && order)
        return now < readyAt
          ? 'Order ' + ticket + ' · Making espresso'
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
      if (!outstanding && atRegister({x,z}))
        return [
          'Order at the register',
          (withPastry = false, placed = now) => {
            if (roomObjects) return roomObjects.order(withPastry)
            ticket++
            order = true
            pastry = withPastry
            readyAt = placed + brewTime
            saveOrder([ticket, Number(pastry), Date.now()].join('.'))
          },
          'register',
        ]
      if (shared && roomObjects.now() >= shared.start + brewTime && atHandoff({x,z}))
        return [
          (shared.pastry ? 'Pick up espresso and croissant' : 'Pick up espresso') + ' · ' + shared.ticket,
          () => roomObjects.collect(shared.ticket),
        ]
      if (!roomObjects && order && now >= readyAt && atHandoff({x,z}))
        return [
          (pastry ? 'Pick up espresso and croissant' : 'Pick up espresso') + ' · ' + ticket,
          () => {
            order = false
            saveOrder()
          },
        ]
      return chairs.action({ x, z })
    },
  }
}
