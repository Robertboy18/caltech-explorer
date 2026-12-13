import { readFileSync } from 'node:fs'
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
  ],
}
