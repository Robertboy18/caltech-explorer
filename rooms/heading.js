// Where a cart is going, so whoever rides along can see it. Only the driver
// says, and only as the key of a listed place, never free text.
import stops from '../src/gameplay/tours/stops.json' with { type: 'json' }

export function headingCommand(s, p, { to }) {
  const cart = s.carts.find((c) => c.driver === p.id)
  if (!cart || (to !== null && !Object.hasOwn(stops, to)) || (cart.to ?? null) === to) return false
  cart.to = to ?? undefined
  return true
}
