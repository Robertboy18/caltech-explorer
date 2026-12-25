// Render what the game's music would do, using its own sequencer and player,
// and cut out each change of track as a clip to listen to.
// Usage: CHROME_PATH=… node scripts/music-preview.mjs [folder] ['{"rest":{"day":0.6}}']
import { execFileSync } from 'node:child_process'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'

const folder = process.argv[2] ?? '.cache/music-preview'
const overrides = JSON.parse(process.argv[3] ?? '{}')

// Each scene is a timeline of what the listener and the sky do.
const scenes = [
  { name: 'evening', seconds: 620, period: 'evening', seed: 3 },
  { name: 'day', seconds: 420, period: 'day', seed: 5 },
  { name: 'night', seconds: 420, period: 'night', seed: 2 },
  { name: 'sunset-jump', seconds: 75, period: 'day', seed: 1, events: [[31.3, { period: 'evening', jumped: true }]] },
  { name: 'next-pressed', seconds: 60, period: 'day', seed: 4, events: [[24.7, 'skip']] },
  { name: 'picked', seconds: 60, period: 'evening', seed: 6, events: [[23.1, { choice: 'snowy-village' }]] },
]

const server = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1' } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
try {
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0] + 'src/soundtrack/timing.js')
  await rm(folder, { recursive: true, force: true })
  await mkdir(folder, { recursive: true })
  const report = []
  for (const scene of scenes) {
    const { wav, log } = await page.evaluate(render, { scene, overrides })
    const whole = `${folder}/${scene.name}.wav`
    await writeFile(whole, Buffer.from(wav, 'base64'))
    // A clip from shortly before each exit until the next track is under way.
    const changes = log.filter((c) => c.type === 'leave' || (c.type === 'start' && !c.first))
    let clips = 0, end = 0
    for (const change of changes) {
      const from = change.type === 'leave' ? change.from : change.at
      if (from < end || from > scene.seconds - 4) continue
      end = from + 16
      const clip = `${folder}/${scene.name}-change-${++clips}.mp3`
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-ss', String(Math.max(0, from - 8)), '-t', '24',
        '-i', whole, '-b:a', '128k', clip])
    }
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', whole, '-b:a', '128k', `${folder}/${scene.name}.mp3`])
    await rm(whole)
    report.push(`## ${scene.name}\n` + log.map((c) =>
      c.type === 'start' ? `${c.at.toFixed(2).padStart(7)}  start  ${c.id}`
        : `${c.from.toFixed(2).padStart(7)}  fade to ${c.to.toFixed(2)}`).join('\n'))
    console.log(scene.name, clips, 'clips')
  }
  await writeFile(`${folder}/timeline.txt`, report.join('\n\n') + '\n')
} finally {
  await browser.close()
  await server.close()
}

async function render({ scene, overrides }) {
  const { director } = await import('/src/soundtrack/director.js')
  const { player, busGain } = await import('/src/soundtrack/player.js')
  const { loadTrack } = await import('/src/soundtrack/load.js')
  const { tracks } = await import('/src/soundtrack/tracks.js')
  const { theme } = await import('/src/soundtrack/theme.js')
  const { timing } = await import('/src/soundtrack/timing.js')
  for (const [key, value] of Object.entries(overrides))
    timing[key] = typeof value === 'object' ? { ...timing[key], ...value } : value

  // Recordings are addressed from the site root, wherever this page is.
  document.head.append(Object.assign(document.createElement('base'), { href: '/' }))
  const rate = 44100
  const offline = new OfflineAudioContext(2, scene.seconds * rate, rate)
  const bus = offline.createGain()
  // Twice the level of the game, so the clips are comfortable to judge.
  bus.gain.value = busGain * 8
  bus.connect(offline.destination)
  let now = 0, seed = scene.seed
  const ctx = {
    get currentTime() { return now },
    sampleRate: rate,
    createGain: () => offline.createGain(),
    createBufferSource: () => offline.createBufferSource(),
  }
  const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647)
  const plan = director({ tracks, fallback: theme, random })
  const wanted = [], missing = []
  const deck = player(ctx, bus, {
    tracks: [...tracks, theme],
    load: (track) => loadTrack(track, offline),
    ready: (id) => wanted.push(id),
    failed: (id) => missing.push(id),
  })
  const log = []
  const obey = (commands) => {
    for (const command of commands) {
      if (command.type === 'announce' || command.type === 'waiting') continue
      deck.obey(command)
      if (command.type === 'start') log.push({ ...command, first: !log.length })
      if (command.type === 'leave') log.push(command)
      if (command.type === 'cancel') log.splice(log.findIndex((c) => c.voice === command.voice && c.type === 'start'), 1)
    }
  }
  const show = { period: scene.period, speed: 1, jumped: false, choice: 'auto' }
  const events = [...(scene.events ?? [])]
  const settle = async () => {
    // Let decodes finish, then report them at the present moment.
    for (let tries = 0; tries < 4000 && !missing.length; tries++) {
      await new Promise((resolve) => setTimeout(resolve, 5))
      if (wanted.length) return obey(plan.ready(wanted.shift(), now))
    }
  }
  let waiting = 0
  const run = async (commands) => {
    waiting += commands.filter((c) => c.type === 'load').length
    obey(commands)
    while (waiting > 0) {
      waiting--
      await settle()
    }
  }
  await run(plan.start(0, show))
  for (now = 0.25; now < scene.seconds; now += 0.25) {
    while (events.length && events[0][0] <= now) {
      const [, event] = events.shift()
      if (event === 'skip') await run(plan.skip(now))
      else Object.assign(show, event)
    }
    await run(plan.tick(now, show))
    show.jumped = false
  }
  if (missing.length) throw Error('Could not load ' + missing.join(', '))
  const audio = await offline.startRendering()
  const channels = [audio.getChannelData(0), audio.getChannelData(1)]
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
    for (let c = 0; c < 2; c++)
      data.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, channels[c][i])) * 32767, true)
  const bytes = new Uint8Array(data.buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return { wav: btoa(binary), log }
}
