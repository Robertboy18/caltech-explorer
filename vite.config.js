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
        const data = new Int16Array(
          file.buffer,
          file.byteOffset,
          file.length / 2,
        )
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
      generateBundle(_, bundle) {
        // Version the entire playable snapshot, including un-hashed survey data.
        const worker = readFileSync('src/offline-worker.js', 'utf8')
        const files = [
          'app.webmanifest', 'campus-192.png', 'campus-512.png', 'campus-maskable.png',
          'data/campus.json', 'data/terrain.json', 'data/stars.json',
          'data/landmarks.json', 'data/events.json', 'data/relief.bin',
          ...Object.keys(bundle),
        ].sort()
        const hash = createHash('sha256').update(worker)
        for (const path of files) {
          const asset = bundle[path]
          hash.update(path).update(asset ? asset.code ?? asset.source : readFileSync('public/' + path))
        }
        const revision = hash.digest('hex').slice(0, 20)
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: `const revision = "${revision}", files = ${JSON.stringify(files)}\n${worker}`,
        })
      },
    },
  ],
}
