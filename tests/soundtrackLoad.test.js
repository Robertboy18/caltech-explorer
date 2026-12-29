import { afterEach, expect, test, vi } from 'vitest'
import { loadTrack } from '../src/soundtrack/load'

afterEach(() => vi.unstubAllGlobals())

const site = (bytes) => {
  vi.stubGlobal('document', { baseURI: 'https://example.org/campus/' })
  const fetcher = vi.fn(async () => new Response(bytes))
  vi.stubGlobal('fetch', fetcher)
  return fetcher
}
const ctx = { decodeAudioData: vi.fn(async (buffer) => ({ length: buffer.byteLength })) }

test('a recording is fetched beside the page, read in pieces and decoded', async () => {
  const fetcher = site(new Uint8Array([1, 2, 3, 4, 5]))
  const progress = vi.fn()
  expect(await loadTrack({ id: 'x', bytes: 9 }, ctx, undefined, progress)).toEqual({ length: 5 })
  expect(String(fetcher.mock.calls[0][0])).toBe('https://example.org/campus/music/x.mp3?v=9')
  expect(progress).toHaveBeenCalled()
})

test('a phone that cannot make the lighter decoder uses the player’s own', async () => {
  site(new Uint8Array([1, 2]))
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  vi.stubGlobal('OfflineAudioContext', class { constructor() { throw Error('unsupported') } })
  expect(await loadTrack({ id: 'x', bytes: 2 }, ctx)).toEqual({ length: 2 })
})

test('a missing file is an error rather than a silent track', async () => {
  vi.stubGlobal('document', { baseURI: 'https://example.org/' })
  vi.stubGlobal('fetch', async () => new Response('no', { status: 404 }))
  await expect(loadTrack({ id: 'x' }, ctx)).rejects.toThrow('404')
})

test('muting during the last network chunk avoids a needless decode', async () => {
  site(new Uint8Array([1, 2, 3]))
  const controller = new AbortController()
  const decodeAudioData = vi.fn()
  await expect(loadTrack({ id: 'a', bytes: 3 }, { decodeAudioData }, controller.signal,
    () => controller.abort())).rejects.toMatchObject({ name: 'AbortError' })
  expect(decodeAudioData).not.toHaveBeenCalled()
})
