import { availableParallelism } from 'node:os'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { packHeights, packTerrain } from './src/engine/heights.js'
const terrainPreload = /<link rel="preload"[^>]*data\/terrain\.json[^>]*>/
// Startup waits for all of its data, but main.js only asks once the whole module
// graph has run, so the document asks first. Only the build has the packed files,
// and only the browser knows whether it can read them: fetch exactly what
// src/engine/heights.js will, or a second download is wasted.
const preloads = ['stars', 'landmarks', 'events']
  .map((name) => `<link rel="preload" as="fetch" crossorigin href="./data/${name}.json?v=campus61" onload="window.campusProgress?.()" />`)
  .join('\n    ')
const preloadScript = `<script>
      for (const file of typeof DecompressionStream === 'undefined'
        ? ['terrain.json']
        : ['terrain.packed', 'heights.packed']) {
        const link = document.createElement('link')
        link.rel = 'preload'
        link.as = 'fetch'
        link.crossOrigin = 'anonymous'
        link.onload = () => window.campusProgress?.()
        link.href = './data/' + file + '?v=campus61'
        document.head.append(link)
      }
    </script>`
export default {
  base: './',
  // Each survey or routing worker unpacks its own copy of the campus. Bound
  // concurrent copies so CPU contention doesn't exhaust the test timeout.
  test: { include: ['tests/*.test.js'], maxWorkers: Math.min(2, availableParallelism()) },
  plugins: [
    // Keep developer reference URLs out of the player and offline cache.
    // Only ship search terms and the local survey fields the index uses.
    {
      name: 'campus-index',
      enforce: 'pre',
      load(id) {
        const [file, query] = id.split('?')
        if (file.endsWith('/src/map/interiorPhotos.json') && new URLSearchParams(query).has('catalog')) {
          const groups = JSON.parse(readFileSync(file, 'utf8'))
          delete groups.unplaced
          for (const key of Object.keys(groups))
            groups[key] = groups[key].map(({ subject, related, photos }) => ({ subject, related, count: photos.length }))
          return 'export default ' + JSON.stringify(groups)
        }
        if (file.endsWith('/src/map/interiorPhotos.json') && new URLSearchParams(query).has('subjects')) {
          const sources = JSON.parse(readFileSync(file, 'utf8'))
          const terms = {}
          for (const [key, groups] of Object.entries(sources)) {
            if (key !== 'unplaced') terms[key] = groups.map((g) => g.subject).join(' ')
          }
          return 'export default ' + JSON.stringify(terms)
        }
        if (file.endsWith('/docs/exterior-ledger.md') && new URLSearchParams(query).has('survey')) {
          const rows = []
          for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
            if (!/^\| \d/.test(line)) continue
            const [code, location, heights, , note] = line.slice(2, -2).split(' | ')
            const [, name, view, number] = location.match(/^\[(.*)\]\(.*?(#at=[^)]*)\) · (\d+)$/)
            rows.push({ code, name, view, raw: Number(number), heights, note })
          }
          return 'export default ' + JSON.stringify(rows)
        }
      },
    },
    {
      name: 'campus-heights',
      apply: 'build',
      generateBundle() {
        const file = readFileSync('public/data/relief.bin')
        const data = new Int16Array(file.buffer, file.byteOffset, file.length / 2)
        this.emitFile({
          type: 'asset',
          fileName: 'data/heights.packed',
          source: gzipSync(packHeights(data), { level: 9 }),
        })
        const terrain = JSON.parse(readFileSync('public/data/terrain.json', 'utf8'))
        this.emitFile({
          type: 'asset',
          fileName: 'data/terrain.packed',
          source: gzipSync(packTerrain(terrain), { level: 9 }),
        })
      },
      transformIndexHtml(html) {
        if (!terrainPreload.test(html)) throw Error('Missing terrain preload')
        return html.replace(terrainPreload, () => preloads + '\n    ' + preloadScript)
      },
    },
    {
      name: 'offline-campus',
      apply: 'build',
      enforce: 'post',
      generateBundle: {
        // Hash the final chunks, after Vite replaces dynamic-import preload markers.
        order: 'post',
        handler(_, bundle) {
          // Version the entire playable snapshot, including un-hashed survey data.
          const worker = readFileSync('src/app/offline-worker.js', 'utf8')
          // Each earthquake recording is a file of its own, named by events.json.
          const quakes = JSON.parse(readFileSync('public/data/events.json', 'utf8'))
          const files = [
            'app.webmanifest',
            'campus-192.png',
            'campus-512.png',
            'campus-maskable.png',
            'data/campus.json',
            'data/terrain.json',
            'data/stars.json',
            'data/landmarks.json',
            'data/events.json',
            ...quakes.map(({ id }) => 'data/' + id + '.json'),
            'data/relief.bin',
            ...Object.keys(bundle),
          ].sort()
          const hash = createHash('sha256').update(worker)
          const integrity = {}
          for (const path of files) {
            const asset = bundle[path]
            const bytes = asset ? (asset.code ?? asset.source) : readFileSync('public/' + path)
            hash.update(path).update(bytes)
            // Hosts may rewrite the HTML. The worker checks its release stamp.
            if (path !== 'index.html')
              integrity[path] = 'sha256-' + createHash('sha256').update(bytes).digest('base64')
          }
          const revision = hash.digest('hex').slice(0, 20)
          // Keep the document, its early fetches and the matching campus data
          // attached to the same release, including on an offline recovery tab.
          const entry = bundle['index.html']
          entry.source = entry.source
            .toString()
            .replace('<html ', '<html data-release="' + revision + '" ')
            .replaceAll('?v=campus61', '?v=' + revision)
          this.emitFile({
            type: 'asset',
            fileName: 'sw.js',
            source: `const revision = "${revision}", files = ${JSON.stringify(files)}, integrity = ${JSON.stringify(integrity)}\n${worker}`,
          })
        },
      },
    },
  ],
}
