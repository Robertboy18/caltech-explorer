import { seating } from './seating'
import { books } from './storeLobby'

export const northExit = { x: 130.2, z: 22.35, yaw: 0, pitch: 0.06 }
export const patioExit = { x: 135.46, z: 51.34, yaw: Math.PI / 2, pitch: 0 }
export const atPatio = ({ x, z }) => x > 133.49 && Math.hypot(x - 133.74, z - 51.34) < 2.72

export function cafe(seats) {
  const chairs = seating(seats)
  let order = false,
    readyAt = 0,
    noticeUntil = 0,
    ticket = 0
  return {
    get seat() {
      return chairs.seat
    },
    stand: chairs.stand,
    label(now) {
      if (order)
        return now < readyAt
          ? 'Red Door · Order ' + ticket
          : 'Order ' + ticket + ' · Pick up by the espresso machine'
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
      if (x > -0.08 && x < 1.6) {
        if (!order && z > 0.67 && z < 3.08)
          return [
            'Order an espresso',
            () => {
              ticket++
              order = true
              readyAt = now + 3200
            },
          ]
        if (order && now >= readyAt && z > -2.24 && z < -0.33)
          return [
            'Pick up espresso · ' + ticket,
            () => {
              order = false
            },
          ]
      }
      return chairs.action({ x, z })
    },
  }
}
