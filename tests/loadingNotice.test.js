import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { readFileSync } from 'node:fs'

// The loading screen is run by a plain script in the page, so that it still
// works when no module arrives. Run that script against a stand-in document.
const script = readFileSync('index.html', 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1]

function page() {
  const listeners = {}
  const links = [{ href: '' }, { href: '', hidden: true }]
  const retry = { hidden: true, querySelectorAll: () => links }
  const status = { textContent: 'Loading the campus…' }
  let loading = true
  const document = {
    documentElement: { dataset: {} },
    getElementById: (id) => loading ? (id === 'retry' ? retry : id === 'loading' ? {} : null) : null,
    querySelector: (query) => loading && query === '#loading span' ? status : null,
  }
  const window = {}
  const location = { href: 'https://campus.test/', origin: 'https://campus.test', reload() {} }
  const listen = (type, fn) => (listeners[type] = fn)
  new Function('window', 'document', 'location', 'navigator', 'addEventListener', script)(
    window, document, location, {}, listen)
  return {
    window, retry, status, links,
    emit: (type, event) => listeners[type]?.(event),
    finish: () => (loading = false),
  }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

test('a load that is still making progress is not offered a reload', () => {
  const { window, retry } = page()
  for (let i = 0; i < 5; i++) {
    vi.advanceTimersByTime(10000)
    expect(retry.hidden, i + '').toBe(true)
    window.campusProgress()
  }
})

test('a stalled load is offered a reload after 16 seconds without progress', () => {
  const { window, retry } = page()
  vi.advanceTimersByTime(10000)
  window.campusProgress()
  vi.advanceTimersByTime(15999)
  expect(retry.hidden).toBe(true)
  vi.advanceTimersByTime(1)
  expect(retry.hidden).toBe(false)
})

test('a main module that never starts is still offered a reload', () => {
  const { retry } = page()
  vi.advanceTimersByTime(16000)
  expect(retry.hidden).toBe(false)
})

test('the offer is withdrawn when the load moves on', () => {
  const { window, retry } = page()
  vi.advanceTimersByTime(16000)
  window.campusProgress()
  expect(retry.hidden).toBe(true)
})

test('progress after the campus is ready does nothing', () => {
  const { window, finish } = page()
  finish()
  expect(() => window.campusProgress()).not.toThrow()
})

const own = 'https://campus.test/assets/index.js'
const offered = ({ retry, status }) => [retry.hidden, status.textContent]
const failed = [false, 'The campus could not load.']
const loading = [true, 'Loading the campus…']

test('a script that does not arrive is reported at once', () => {
  const view = page()
  view.emit('error', { target: { tagName: 'SCRIPT' } })
  expect(offered(view)).toEqual(failed)
})

test('an error from the campus code, or a request it could not finish, is reported', () => {
  for (const emit of [
    (view) => view.emit('error', { target: {}, error: Error('404 loading campus'), filename: own }),
    (view) => view.emit('unhandledrejection', { reason: TypeError('Failed to fetch') }),
  ]) {
    const view = page()
    emit(view)
    expect(offered(view)).toEqual(failed)
  }
})

test('a missing WebGL context has its own wording', () => {
  const view = page()
  view.emit('error', { target: {}, error: Error('THREE.WebGLRenderer: Error creating WebGL context.'), filename: own })
  expect(offered(view)).toEqual([false, '3D graphics (WebGL) could not start in this browser.'])
})

test('a preload hint or somebody else’s script is not a failed load', () => {
  const view = page()
  view.emit('error', { target: { tagName: 'LINK' } })
  view.emit('error', { target: {}, error: Error('x'), filename: 'chrome-extension://abc/inject.js' })
  view.emit('error', { target: {}, message: 'ResizeObserver loop limit exceeded' })
  expect(offered(view)).toEqual(loading)
})

test('a rejection from an extension’s script in the page is not a failed load', () => {
  for (const home of ['chrome-extension://abc', 'moz-extension://abc', 'safari-web-extension://abc']) {
    const view = page()
    const reason = Error('Failed to connect')
    reason.stack = 'Error: Failed to connect\n    at connect (' + home + '/inpage.js:1:1)'
    view.emit('unhandledrejection', { reason })
    expect(offered(view), home).toEqual(loading)
  }
  // One that wraps fetch also appears in the stack of a real campus failure.
  const view = page()
  const reason = TypeError('Failed to fetch')
  reason.stack = 'TypeError: Failed to fetch\n    at fetch (chrome-extension://abc/inpage.js:1:1)\n    at load (' + own + ':1:1)'
  view.emit('unhandledrejection', { reason })
  expect(offered(view)).toEqual(failed)
})

test('other files arriving do not withdraw a failure', () => {
  const view = page()
  view.emit('error', { target: { tagName: 'SCRIPT' } })
  view.window.campusProgress()
  expect(offered(view)).toEqual(failed)
})

test('nothing is reported once the campus is ready', () => {
  const view = page()
  view.finish()
  view.emit('unhandledrejection', { reason: Error('later') })
  expect(offered(view)).toEqual(loading)
})
