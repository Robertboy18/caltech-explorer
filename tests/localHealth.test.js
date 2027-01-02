import { test, expect } from 'vitest'
import { health } from '../scripts/local-site/health.mjs'
import { protocol } from '../src/together/protocol.js'

const revision = '01234567890123456789'
const status = { service: 'campus-rooms', protocol }
const probe = async url => url.endsWith('/_room/status') ? Response.json(status)
  : new Response('<html data-release="' + revision + '">')

test('local verification reads only the HTML and the two read-only status endpoints', async () => {
  const urls = []
  const info = await health(4193, 4293, url => {
    urls.push(url)
    return probe(url)
  })
  expect(info).toEqual({ revision, protocol })
  expect(urls.sort()).toEqual(['http://127.0.0.1:4193/', 'http://127.0.0.1:4193/_room/status',
    'http://127.0.0.1:4293/_room/status'])
})
test('diagnoses missing Worker separately from a broken gateway or a stale build', async () => {
  await expect(health(4192, 4292, async url => {
    if (url.includes(':4292')) throw Error('ECONNREFUSED')
    return new Response('', {status:502})
  })).rejects.toThrow(/Worker.*ECONNREFUSED/)
  await expect(health(4192, 4292, url => url.includes('4192/_room') ?
    Response.json({...status, protocol:'older'}) : probe(url))).rejects.toThrow(/gateway.*protocol/)
  await expect(health(4192, 4292, url => url.endsWith('/') ? new Response('loading') : probe(url)))
    .rejects.toThrow(/release/)
})
