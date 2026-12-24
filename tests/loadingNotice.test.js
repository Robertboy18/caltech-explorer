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
