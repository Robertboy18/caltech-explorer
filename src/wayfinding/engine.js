import { expand } from './grid.js'
import dataURL from './links.bin?url'

// The optional map has its own lazy asset. A worker owns path weights,
// priority queue and search scratch, never the renderer or collision world.
export async function engine(paths) {
  const response = await fetch(dataURL, { signal: AbortSignal.timeout?.(15000) })
  if (!response.ok) throw Error('Path data unavailable')
  const links = expand(new Uint8Array(await response.arrayBuffer()))
  let worker,
    local,
    serial = 0
  const pending = new Map()
  function stop() {
    worker?.terminate()
    worker = undefined
    for (const resolve of pending.values()) resolve(undefined)
    pending.clear()
  }
  if (typeof Worker !== 'undefined') {
    try {
      worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data: { id, line } }) => {
        pending.get(id)?.(line)
        pending.delete(id)
      }
      worker.onerror = (event) => {
        event.preventDefault()
        stop()
      }
      worker.onmessageerror = stop
      worker.postMessage({ links, paths })
    } catch {
      stop()
    }
  }
  async function search(starts, targets, bike, excluded, signal) {
    signal?.throwIfAborted()
    const args = [starts, targets, bike, excluded]
    if (worker) {
      const line = await new Promise((resolve, reject) => {
        // On suspended phones the worker may disappear without an error.
        // Unblock all its waiters and retry locally with the same link data.
        const timer = setTimeout(stop, 6000)
        const id = ++serial
        function abort() {
          clearTimeout(timer)
          pending.delete(id)
          reject(signal.reason)
        }
        signal?.addEventListener('abort', abort, { once: true })
        pending.set(id, (result) => {
          clearTimeout(timer)
          signal?.removeEventListener('abort', abort)
          resolve(result)
        })
        try {
          worker.postMessage({ id, args })
        } catch {
          stop()
        }
      })
      signal?.throwIfAborted()
      if (line !== undefined) return line
    }
    if (!local) {
      const { planner } = await import('./search.js')
      signal?.throwIfAborted()
      local = planner(links, paths)
    }
    return local(...args)
  }
  return { search, links, stop }
}
