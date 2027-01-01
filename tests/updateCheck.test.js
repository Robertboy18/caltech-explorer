import { afterEach, beforeEach, expect, test, vi } from 'vitest'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.resetModules()
})

const pending = () => new Promise(() => {})
const after = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms))
function newWorker(activatesAt) {
  const worker = new EventTarget()
  worker.state = 'installing'
  if (activatesAt)
    setTimeout(() => {
      worker.state = 'activated'
      worker.dispatchEvent(new Event('statechange'))
    }, activatesAt)
  return worker
}

// How long startup waits for the check, to the millisecond.
async function held(registration, getRegistration = async () => registration) {
  const window = Object.assign(new EventTarget(), { setInterval: () => 0 })
  vi.stubGlobal('window', window)
  vi.stubGlobal('document', Object.assign(new EventTarget(), { querySelector: () => null }))
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const serviceWorker = Object.assign(new EventTarget(), { controller: {}, getRegistration })
  vi.stubGlobal('navigator', { serviceWorker, onLine: true })
  const { checkForUpdate } = await import('../src/app/install.js')
  let waited
  const start = Date.now()
  checkForUpdate().then(() => (waited = Date.now() - start))
  await vi.advanceTimersByTimeAsync(60000)
  return waited
}

test('a quick answer that nothing changed does not wait at all', async () => {
  expect(await held({ update: () => after(120) })).toBe(120)
})

test.each([
  ['the server is slow to answer', { update: () => after(3000) }],
  ['the connection has stalled', { update: pending }],
])('startup goes on after a moment when %s', async (_, registration) => {
  expect(await held(registration)).toBe(600)
})

test('startup goes on after a moment when the registration never arrives', async () => {
  expect(await held(null, pending)).toBe(600)
})

test('a release already installing is waited for', async () => {
  expect(await held({ installing: newWorker(1400), update: pending })).toBe(1400)
})

test('a release found by the check is waited for', async () => {
  const registration = {
    async update() {
      await after(200)
      this.installing = newWorker(1700)
    },
  }
  // The worker starts its install at 200 ms and takes over 1700 ms later.
  expect(await held(registration)).toBe(1900)
})

test.each([
  ['installing', 'installing'],
  ['waiting', 'waiting'],
])('a release still %s does not hold startup past the old limit', async (_, stage) => {
  expect(await held({ [stage]: newWorker(), update: pending })).toBe(2500)
})

test('a release that appears while the server is still answering is waited for', async () => {
  const registration = { update: pending }
  setTimeout(() => (registration.installing = newWorker()), 300)
  expect(await held(registration)).toBe(2500)
})

// Chrome can leave a fully installed release waiting, despite its own
// skipWaiting(), when the install ends after the page has loaded.
function installedAt(ms, activatesAt) {
  const worker = newWorker(activatesAt)
  worker.postMessage = vi.fn()
  setTimeout(() => {
    worker.state = 'installed'
    worker.dispatchEvent(new Event('statechange'))
  }, ms)
  return worker
}

test('a release left waiting is asked to take over again', async () => {
  const worker = installedAt(800)
  await held({ installing: worker, update: pending })
  expect(worker.postMessage.mock.calls).toEqual([['campus-activate']])
})

test('a release that takes over by itself is left alone', async () => {
  const worker = installedAt(800, 900)
  await held({ installing: worker, update: pending })
  expect(worker.postMessage).not.toHaveBeenCalled()
})

test('the local preview lets a loading tab decide when to reload', async () => {
  const service = Object.assign(new EventTarget(), {controller:{}, getRegistration: async () => null})
  const reload = vi.fn()
  const append = vi.fn()
  vi.stubGlobal('location', {reload})
  vi.stubGlobal('navigator', {serviceWorker:service, onLine:true})
  vi.stubGlobal('matchMedia', () => ({matches:false}))
  vi.stubGlobal('window', Object.assign(new EventTarget(), {setInterval:vi.fn()}))
  vi.stubGlobal('document', Object.assign(new EventTarget(), {
    querySelector: key => key === '#loading' ? {} : null, createElement: () => ({}), body:{append},
  }))
  const {checkForUpdate} = await import('../src/app/install.js')
  await checkForUpdate({manualReload:true})
  service.controller = {}
  service.dispatchEvent(new Event('controllerchange'))
  expect(reload).not.toHaveBeenCalled()
  const button = append.mock.calls[0][0]
  expect(button.textContent).toContain('Update ready')
  button.onclick()
  expect(reload).toHaveBeenCalledOnce()
})
