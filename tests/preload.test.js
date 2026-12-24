import { expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import config from '../vite.config.js'

// What the built document asks for before any module has run.
function preloads(globals) {
  const plugin = config.plugins.find((p) => p.name === 'campus-heights')
  const html = plugin.transformIndexHtml(readFileSync('index.html', 'utf8'))
  const head = html.slice(0, html.indexOf('</head>'))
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

test('a modern browser preloads the packed terrain and never the original', () => {
  const found = preloads({ DecompressionStream })
  expect(found).toContain('./data/terrain.packed?v=campus61')
  expect(found).not.toContain('./data/terrain.json?v=campus61')
})

test('a browser without DecompressionStream preloads the original terrain', () => {
  const found = preloads({})
  expect(found).toContain('./data/terrain.json?v=campus61')
  expect(found.filter((href) => href.includes('.packed'))).toEqual([])
})
