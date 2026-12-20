// Capture the one-use browser prompt even while the campus is loading.
let offer
let installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone
let offline = 'Saving campus…'

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault()
  offer = event
  refresh()
})
window.addEventListener('appinstalled', () => {
  installed = true
  offer = null
  refresh()
})

function refresh() {
  const button = document.querySelector('#install')
  if (!button) return
  button.disabled = !!installed
  button.querySelector('span').textContent = installed ? 'App installed' : 'Install app'
  button.querySelector('small').textContent = offline
}

export async function saveCampus() {
  try {
    const raw = typeof DecompressionStream === 'undefined'
    const registration = await navigator.serviceWorker.register(raw ? './sw.js?raw' : './sw.js')
    const worker = registration.installing
    if (!registration.active && worker) {
      await new Promise((resolve, reject) => {
        const changed = () => {
          if (worker.state === 'activated') resolve()
          if (worker.state === 'redundant') reject()
        }
        worker.addEventListener('statechange', changed)
        changed()
      })
    }
    offline = 'Ready offline'
  } catch {
    offline = 'Offline unavailable'
  }
  refresh()
}

function instructions() {
  if (!window.isSecureContext) return 'Open Caltech Explorer on HTTPS or localhost to install it.'
  const agent = navigator.userAgent
  if (/iPhone|iPad|iPod/.test(agent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
    return 'In Safari, choose Share → Add to Home Screen. Turn on Open as Web App if shown, then tap Add.'
  if (/Android/.test(agent)) return 'In Chrome, open the ⋮ menu and choose Add to Home screen → Install.'
  if (/Edg\//.test(agent)) return 'In Edge, open the … menu and choose Apps → Install this site as an app.'
  if (/Chrome\//.test(agent)) return 'Use the install icon in the address bar, or open the ⋮ menu and choose Cast, save, and share → Install page as app.'
  if (/Safari\//.test(agent)) return 'In Safari on macOS Sonoma or later, choose File → Add to Dock.'
  return 'Open this page in Chrome or Edge and choose Install from the address bar, or use File → Add to Dock in Safari on Mac.'
}

export function installButton(button) {
  refresh()
  button.onclick = async () => {
    const help = document.querySelector('#installHelp')
    const prompt = offer
    if (prompt) {
      offer = null
      help.hidden = true
      try {
        await prompt.prompt()
        // Only appinstalled confirms that installation completed.
        await prompt.userChoice
        return
      } catch {
        // A suppressed or expired prompt can still have a browser menu route.
      }
    }
    help.textContent = instructions()
    help.hidden = !help.hidden
  }
}
