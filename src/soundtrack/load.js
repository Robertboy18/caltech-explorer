// Fetch and decode one recording, or render the theme.

// Phones decode at 32 kHz: a third less memory, and no audible difference at
// the level the music plays.
function decoder(ctx) {
  if (!globalThis.matchMedia?.('(pointer: coarse)').matches) return ctx
  try {
    return new OfflineAudioContext(2, 1, 32000)
  } catch {
    return ctx // Some browsers refuse that rate, or lack offline contexts.
  }
}

// Read in pieces, so a slow but steady download is not mistaken for a stall.
async function read(response, progress) {
  const reader = response.body?.getReader?.()
  if (!reader) return response.arrayBuffer()
  const pieces = []
  let size = 0
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    pieces.push(part.value)
    size += part.value.length
    progress()
  }
  const whole = new Uint8Array(size)
  pieces.reduce((at, piece) => (whole.set(piece, at), at + piece.length), 0)
  return whole.buffer
}

export async function loadTrack(track, ctx, signal, progress = () => {}) {
  signal?.throwIfAborted?.()
  if (track.render) return track.render(ctx.sampleRate)
  const url = new URL(`${track.folder ?? 'music'}/${track.id}.mp3?v=${track.bytes}`, document.baseURI)
  const response = await fetch(url, { signal })
  if (!response.ok) throw Error(`Music unavailable: ${response.status}`)
  const bytes = await read(response, progress)
  signal?.throwIfAborted?.()
  return decoder(ctx).decodeAudioData(bytes)
}
