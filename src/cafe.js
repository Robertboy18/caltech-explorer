import { books } from './storeLobby'

export const northExit = { x: 130.2, z: 22.35, yaw: 0, pitch: 0.06 }
export const patioExit = { x: 135.46, z: 51.34, yaw: Math.PI / 2, pitch: 0 }
export const atPatio = ({ x, z }) => x > 133.49 && Math.hypot(x - 133.74, z - 51.34) < 2.72

// Leave the visitor's last standing position untouched while seated. Moving or
// standing restores that clear position, even at a table against the windows.
export function cafe(seats) {
  let seat,
    order = false,
    readyAt = 0,
    noticeUntil = 0,
    ticket = 0
  const stand = () => {
    seat = undefined
  }
  return {
    get seat() {
      return seat
    },
    stand,
    label(now) {
      if (order)
        return now < readyAt
          ? 'Red Door · Order ' + ticket
          : 'Order ' + ticket + ' · Pick up by the espresso machine'
      if (now < noticeUntil) return 'Moshaal · Take a book or leave one for another reader'
      return 'Red Door · Café'
    },
    action({ x, z }, now) {
      if (seat) return ['Stand up', stand]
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
      let nearest,
        distance = 0.965
      for (const candidate of seats) {
        const gap = Math.hypot(x - candidate.x, z - candidate.z)
        if (gap < distance) {
          nearest = candidate
          distance = gap
        }
      }
      if (nearest)
        return [
          'Sit down',
          () => {
            seat = nearest
          },
        ]
    },
  }
}
