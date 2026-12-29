// The driver's side tells the room where the cart is going while someone rides
// along; the passenger's side shows it on a card.
import stops from '../tours/stops.json' with { type: 'json' }
import { stopName } from '../tours/client'
import { tourKey } from '../../tourProgress.js'

// Places are shared by their key in the stop table. Anything else is not sent.
const listed = (place) => {
  const key = place?.stop ?? tourKey(place)
  return key && Object.hasOwn(stops, key) ? key : null
}

/**
 * @param {object} c
 * @param {(message:{type:'heading', to:string|null}) => unknown} c.send
 * @param {() => object|undefined} c.destination  the place this visitor is heading to
 */
export function cartHeading({ send, destination }) {
  let said, dismissed
  return {
    /** @param {{driver:number|null, passenger:number|null, to?:string}|undefined} cart  their own */
    update(cart, self) {
      if (cart?.driver !== self) {
        said = undefined
        return
      }
      const to = cart.passenger ? listed(destination()) : null
      // Against what was last said, which the room may not have answered yet.
      if (to !== (said === undefined ? (cart.to ?? null) : said) && !send({ type: 'heading', to })) return
      said = to
    },
    card(cart, self) {
      if (!cart || cart.passenger !== self) dismissed = undefined
      else if (cart.to && cart.to !== dismissed)
        return {
          key: `ride-${cart.to}`,
          title: `Riding to ${stopName(cart.to)}`,
          lines: [],
          buttons: [{ label: '×', name: 'Dismiss', small: true, press: () => (dismissed = cart.to) }],
        }
      return null
    },
  }
}
