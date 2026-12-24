import { expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import config from '../vite.config.js'

const preloadScript = (html) => /<script>[\s\S]*rel = 'preload'[\s\S]*<\/script>/.test(html)

// What the built document asks for before any module has run.
function preloads(globals) {
  const plugin = config.plugins.find((p) => p.name === 'campus-heights')
  const html = plugin.transformIndexHtml(readFileSync('index.html', 'utf8'))
  const head = html.slice(0, html.indexOf('</head>'))
  expect(preloadScript(head)).toBe(true)
  const found = [...head.matchAll(/<link rel="preload"[^>]*href="([^"]+)"/g)].map((m) => m[1])
  const document = {
    createElement: () => ({}),
    head: {
      append: (...links) =>
        links.forEach((link) => {
          expect(link).toMatchObject({ rel: 'preload', as: 'fetch', crossOrigin: 'anonymous' })
          found.push(link.href)
        }),
    },
  }
  for (const [, script] of head.matchAll(/<script>([\s\S]*?)<\/script>/g))
    runInNewContext(script, { document, ...globals })
  return found.sort()
}

// Every file src/main.js waits for before it can start building.
const startup = (terrain, ...heights) =>
  ['campus.json', 'events.json', 'landmarks.json', 'stars.json', terrain, ...heights]
    .map((file) => './data/' + file + '?v=campus61')
    .sort()

test('a modern browser preloads everything startup waits for, and nothing it will not read', () => {
  expect(preloads({ DecompressionStream })).toEqual(startup('terrain.packed', 'heights.packed'))
})

test('a browser without DecompressionStream never preloads a packed file', () => {
  expect(preloads({})).toEqual(startup('terrain.json'))
})

test('the development document preloads only files the dev server has', () => {
  const html = readFileSync('index.html', 'utf8')
  expect(html).not.toContain('.packed')
  expect(preloadScript(html)).toBe(false)
})

// On a slow link the downloads outlast the loading screen's patience, though
// nothing has stalled.
test('each preload that lands counts as loading progress', () => {
  let landed = 0
  const window = { campusProgress: () => landed++ }
  const plugin = config.plugins.find((p) => p.name === 'campus-heights')
  const html = plugin.transformIndexHtml(readFileSync('index.html', 'utf8'))
  const written = [...html.matchAll(/<link rel="preload"[^>]*>/g)].map(([link]) => link)
  expect(written.length).toBeGreaterThan(0)
  for (const link of written) expect(link).toContain('onload="window.campusProgress?.()"')
  const added = []
  runInNewContext(html.match(/<script>([^<]*rel = 'preload'[\s\S]*?)<\/script>/)[1], {
    document: { createElement: () => ({}), head: { append: (link) => added.push(link) } },
    DecompressionStream,
    window,
  })
  for (const link of added) link.onload()
  expect(landed).toBe(added.length)
  expect(added.length).toBeGreaterThan(0)
})
