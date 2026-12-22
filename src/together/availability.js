import { protocol } from './protocol.js'

// Only the production Pages origins can host the same-origin room gateway.
// Never send invitations or cookies when checking availability.
export function roomSite(origin) {
  return (
    origin === 'https://caltech.world' ||
    origin === 'https://www.caltech.world' ||
    origin === 'https://caltech-world.pages.dev'
  )
}

async function probe(origin, mismatch) {
  if (!roomSite(origin)) return false
  try {
    const response = await fetch('/_room/status', {
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(3500),
    })
    if (response.status >= 500 || response.status === 408 || response.status === 429) return null
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json'))
      return false
    const status = await response.json()
    if (status.service === 'campus-rooms' && status.protocol !== protocol) mismatch?.()
    return status.service === 'campus-rooms' && status.protocol === protocol
  } catch {
    return null
  }
}

export async function siteAvailable(origin) {
  return (await probe(origin)) === true
}

// A missing binding or incompatible service keeps this edition solo. Only
// transient failures retry. Keep at most one timer or request in flight.
export async function waitForRooms(origin, events = window, mismatch) {
  let delay = 2000
  for (;;) {
    const ready = await probe(origin, mismatch)
    if (ready !== null) return ready
    await new Promise((resolve) => {
      function resume() {
        clearTimeout(timer)
        events.removeEventListener('online', resume)
        resolve()
      }
      const timer = setTimeout(resume, delay)
      events.addEventListener('online', resume)
    })
    delay = Math.min(delay * 4, 120000)
  }
}
