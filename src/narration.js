// Read one guide note, on request. Never let the browser choose an
// unspecified default, which can send the text to a network service.
export function englishVoice(voices) {
  const english = voices.filter(
    (voice) => voice.localService === true && /^en(?:[-_]|$)/i.test(voice.lang),
  )
  return (
    english.find((v) => v.default) ?? english.find((v) => /^en[-_]US$/i.test(v.lang)) ?? english[0]
  )
}

export function reader(note, title) {
  if (!note || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return
  const synth = window.speechSynthesis
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'listen'
  button.title = 'Read this stop using an on-device English voice'
  note.querySelector('a').before(button)
  let current
  const reset = () => {
    button.textContent = 'Listen'
  }
  function stop() {
    if (!current) return
    current.onend = current.onerror = null
    current = undefined
    synth.cancel()
    reset()
  }
  function changed() {
    if (!current && englishVoice(synth.getVoices())) reset()
  }
  function toggle() {
    if (!note.open) return stop()
    // Safari and Chromium can populate local voices asynchronously.
    synth.getVoices()
  }
  function hide() {
    if (document.hidden) stop()
  }
  reset()
  note.addEventListener('toggle', toggle)
  document.addEventListener('visibilitychange', hide)
  window.addEventListener('pagehide', stop)
  synth.addEventListener('voiceschanged', changed)
  button.onclick = () => {
    if (current) return stop()
    const voice = englishVoice(synth.getVoices())
    if (!voice) {
      button.textContent = 'No local English voice · Retry'
      return
    }
    const text = title + '. ' + note.querySelector('p').textContent
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.voice = voice
    utterance.lang = voice.lang
    current = utterance
    function finish(failed) {
      if (utterance !== current) return
      current = undefined
      if (failed) button.textContent = 'Voice unavailable · Retry'
      else reset()
    }
    utterance.onend = () => finish(false)
    utterance.onerror = () => finish(true)
    button.textContent = 'Stop listening'
    try {
      synth.speak(utterance)
    } catch {
      finish(true)
    }
  }
  return {
    stop,
    dispose() {
      stop()
      window.removeEventListener('pagehide', stop)
      document.removeEventListener('visibilitychange', hide)
      synth.removeEventListener('voiceschanged', changed)
      note.removeEventListener('toggle', toggle)
    },
  }
}
