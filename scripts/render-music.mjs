// Render each piece of the campus music to a WAV file through the same synth the
// game uses, and report its level. Usage: CHROME_PATH=… node scripts/render-music.mjs [folder]
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'

const folder = process.argv[2] ?? '.cache/music-samples'
const server = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1' } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
try {
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0] + 'src/musicPieces.js')
  await mkdir(folder, { recursive: true })
  for (const id of await page.evaluate(async () => Object.keys((await import('/src/musicPieces.js')).pieces))) {
    const { wav, ...stats } = await page.evaluate(render, id)
    await writeFile(`${folder}/${id}.wav`, Buffer.from(wav, 'base64'))
    console.log(id, JSON.stringify(stats))
  }
} finally {
  await browser.close()
  await server.close()
}

async function render(id) {
  const { pieces, passes, arrange } = await import('/src/musicPieces.js')
  const { synth } = await import('/src/musicSynth.js')
  const piece = pieces[id]
  const eighth = 60 / piece.bpm / 2
  const rate = 44100
  const seconds = passes * piece.chords.length * piece.bar * eighth + 3
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate)
  const bus = ctx.createGain()
  bus.gain.value = 0.54
  bus.connect(ctx.destination)
  const band = synth(ctx, bus)
  let when = 0.06
  for (let pass = 0; pass < passes; pass++)
    for (let bar = 0; bar < piece.chords.length; bar++)
      for (let step = 0; step < piece.bar; step++, when += eighth)
        for (const e of arrange(piece, pass, bar, step))
          band.note(e.part, piece.voices[e.part], e.note, when + e.at * eighth, e.len * eighth, e.gain)
  const audio = await ctx.startRendering()
  const channels = [audio.getChannelData(0), audio.getChannelData(1)]
  let sum = 0, peak = 0
  const data = new DataView(new ArrayBuffer(44 + audio.length * 4))
  const text = (at, value) => [...value].forEach((c, i) => data.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  data.setUint32(4, 36 + audio.length * 4, true)
  text(8, 'WAVEfmt ')
  data.setUint32(16, 16, true)
  data.setUint16(20, 1, true)
  data.setUint16(22, 2, true)
  data.setUint32(24, rate, true)
  data.setUint32(28, rate * 4, true)
  data.setUint16(32, 4, true)
  data.setUint16(34, 16, true)
  text(36, 'data')
  data.setUint32(40, audio.length * 4, true)
  for (let i = 0; i < audio.length; i++)
    for (let c = 0; c < 2; c++) {
      const sample = channels[c][i]
      sum += sample * sample
      peak = Math.max(peak, Math.abs(sample))
      data.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, sample)) * 32767, true)
    }
  const bytes = new Uint8Array(data.buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  const db = (x) => Number((20 * Math.log10(x)).toFixed(1))
  return {
    wav: btoa(binary),
    seconds: Math.round(seconds),
    rmsDb: db(Math.sqrt(sum / (audio.length * 2))),
    peakDb: db(peak),
  }
}
