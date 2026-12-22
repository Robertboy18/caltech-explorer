import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { packHeights } from './src/heights.js'
export default {
  base: './',
  test: { include: ['tests/*.test.js'] },
  plugins: [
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
          const worker = readFileSync('src/offline-worker.js', 'utf8')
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
