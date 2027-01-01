// The hosted site build, as served on this machine at port 4192. Two things
// differ from production: the local address counts as a site with rooms, and an
// open page looks for a new release every 20 seconds instead of every half hour.
import { existsSync, readFileSync } from 'node:fs'
import base from '../../vite.config.js'

// A private listening library can be mounted beside local releases.
const library = new URL('../../.cache/listen/games/catalog.json', import.meta.url)
const port = Number(process.env.CANDIDATE_PORT || 4193)
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('Invalid candidate port')
const changes = {
  '/src/together/availability.js': [
    "origin === 'https://caltech.world' ||",
    `origin === 'http://localhost:4192' || origin === 'http://127.0.0.1:4192' || origin === 'http://127.0.0.1:${port}' || origin === 'http://localhost:${port}' ||\n    origin === 'https://caltech.world' ||`,
  ],
  '/src/main.js': ['&& checkForUpdate()', '&& checkForUpdate({manualReload:true})'],
  '/src/app/install.js': ['30 * 60 * 1000', '20 * 1000'],
}

export default {
  ...base,
  define: {
    ...base.define,
    __GAME_SCORE__: existsSync(library) ? readFileSync(library, 'utf8') : 'null',
  },
  plugins: [
    {
      name: 'local-site',
      apply: 'build',
      enforce: 'pre',
      transformIndexHtml(html) {
        // Tells two builds of one commit apart when testing the update button.
        if (process.env.STAMP) return html.replace('</head>', '<meta name="stamp" content="' + process.env.STAMP + '"></head>')
      },
      transform(code, id) {
        const file = Object.keys(changes).find((name) => id.split('?')[0].endsWith(name))
        if (!file) return
        const [from, to] = changes[file]
        // Fail loudly rather than publish a build that quietly lacks the change.
        if (!code.includes(from)) throw Error('local-site: ' + file + ' no longer contains ' + from)
        return code.replace(from, to)
      },
    },
    ...base.plugins,
  ],
}
