import { seating } from './seating'
import { books } from './storeLobby'

export const northExit = { x: 130.2, z: 22.35, yaw: 0, pitch: 0.06 }
export const patioExit = { x: 135.46, z: 51.34, yaw: Math.PI / 2, pitch: 0 }
export const atPatio = ({ x, z }) => x > 133.49 && Math.hypot(x - 133.74, z - 51.34) < 2.72

export const brewTime = 5200
export const returnTime = 3100

export function cafe(seats) {
  const chairs = seating(seats)
  let order = false,
    pastry = false,
    readyAt = 0,
    noticeUntil = 0,
    ticket = 0
  return {
    get seat() {
      return chairs.seat
    },
    stand: chairs.stand,
    service(now) {
      if (!ticket || (!order && now >= readyAt + returnTime)) return null
      return { elapsed: Math.max(0, now - readyAt + brewTime), pastry, collected: !order }
    },
    label(now) {
      if (order)
        return now < readyAt
          ? 'Order ' + ticket + ' · Making espresso'
          : 'Order ' + ticket + ' · Pick up at the main counter'
      if (now < noticeUntil) return 'Moshaal · Take a book or leave one for another reader'
      return 'Red Door · Café'
    },
    action({ x, z }, now) {
      if (chairs.seat) return chairs.action({ x, z })
      if (!order && Math.hypot(x - books.x, z - books.z) < 1.3 && z > books.z)
        return [
          'Browse the book exchange',
          () => {
            noticeUntil = now + 4400
          },
        ]
      if (!order && x > 2.78 && x < 4.51 && z < -3.7 && z > -5.14)
        return [
          'Order at the register',
          (withPastry = false, placed = now) => {
            ticket++
            order = true
            pastry = withPastry
            readyAt = placed + brewTime
          },
          'register',
        ]
      if (order && now >= readyAt && x > -0.08 && x < 1.6 && z > 0.31 && z < 2.07)
        return [
          (pastry ? 'Pick up espresso and croissant' : 'Pick up espresso') + ' · ' + ticket,
          () => { order = false },
        ]
      return chairs.action({ x, z })
    },
  }
}
