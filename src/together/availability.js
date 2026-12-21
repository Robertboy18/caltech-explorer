import { protocol } from './protocol.js'

// Only the two canonical Pages origins can host the same-origin room gateway.
// Never send invitations or cookies when checking availability.
export function roomSite(origin) {
  return origin === 'https://caltech.world' || origin === 'https://caltech-world.pages.dev'
}

export async function siteAvailable(origin) {
  if (!roomSite(origin)) return false
  try {
    const response = await fetch('/_room/status', {
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(3500),
    })
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return false
    const status = await response.json()
    return status.service === 'campus-rooms' && status.protocol === protocol
  } catch {
    return false
  }
}
