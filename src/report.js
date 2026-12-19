import { $, modal, dialog } from './ui'

// The simulator is a static page with no server. A report is assembled in
// the browser, then handed to the system share sheet or to a prefilled
// GitHub issue where the images are pasted.
const issues = 'https://github.com/Robertboy18/caltech-explorer/issues/new'
export const limits = { photos: 6, megabytes: 15, note: 1500, where: 200 }
const range = { x: 495, z: 575, alt: 190, pitch: 1.46 }
const maxAddress = 6000

// Campus metres to WGS84, the inverse of scripts/campus.py.
export const latLon = (x, z) => [34.1377 - z / 110935, x / 92240 - 118.1253]

/**
 * @typedef {{x:number,z:number,yaw:number,pitch:number,alt:number,mode:number}} OutdoorView
 * @typedef {{x:number,z:number,yaw:number,pitch:number,room:string,entry:string,seat?:{x:number,z:number}}} IndoorView
 *
 * A link that returns to one exact view of the simulator.
 * @param {string} base page address without a fragment
 * @param {OutdoorView|IndoorView} view
 * @returns {string}
 */
export function viewLink(base, view) {
  const { x, z, yaw, pitch } = view
  const turn = Math.atan2(Math.sin(yaw), Math.cos(yaw))
  if ('room' in view) {
    const { room, entry, seat } = view
    // Keep the standing point separate from the seat so standing up is safe.
    const pose = [x, z, turn, pitch]
    if (seat) pose.push(seat.x, seat.z)
    return `${base.split('#')[0]}#room=${room},${entry},${pose.map(v => v.toFixed(8)).join(',')}`
  }
  const { alt, mode } = view
  return `${base.split('#')[0]}#at=${[x.toFixed(1), z.toFixed(1), turn.toFixed(2), pitch.toFixed(2), alt.toFixed(1), mode].join(',')}`
}

/**
 * Read a link from viewLink. Anything malformed or off the map is refused.
 * @param {string} hash
 * @returns {OutdoorView|IndoorView|undefined}
 */
export function parseView(hash) {
  if (hash.startsWith('#room=')) {
    if (hash.length > 160) return
    const [room, entry, ...pose] = hash.slice(6).split(',')
    if (!/^[a-zA-Z0-9-]{1,24}$/.test(room) || !entry) return
    if (entry !== 'main' && !(
      (room === '051' && entry === 'patio') ||
      (room === '052' && entry === 'porch') ||
      (room === 'ramo' && entry === 'east')
    )) return
    if (![4, 6].includes(pose.length) || pose.some(v => !/^-?\d+(\.\d+)?$/.test(v) || Math.abs(+v) > 100)) return
    const [x, z, yaw, pitch, sx, sz] = pose.map(Number)
    if (Math.abs(yaw) > Math.PI + 1e-8 || Math.abs(pitch) > range.pitch) return
    return { room, entry, x, z, yaw, pitch, seat: sx === undefined ? undefined : { x: sx, z: sz } }
  }
  if (!hash.startsWith('#at=')) return
  const parts = hash.slice(4).split(',')
  if (parts.length !== 6 || parts.some((v) => !/^-?\d+(\.\d+)?$/.test(v))) return
  const [x, z, yaw, pitch, alt, mode] = parts.map(Number)
  if (Math.abs(x) > range.x || Math.abs(z) > range.z || ![0, 1, 2].includes(mode)) return
  if (Math.abs(yaw) > Math.PI + 0.01 || Math.abs(pitch) > range.pitch || alt < 0 || alt > range.alt) return
  return { x, z, yaw, pitch, alt, mode }
}

/**
 * Keep image files within the count and size limits.
 * @param {Array<{name:string,type:string,size:number}>} files
 * @returns {{kept:Array, refused:string[]}}
 */
export function acceptPhotos(files) {
  const kept = [],
    refused = []
  let total = 0
  for (const file of files) {
    if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) || !file.size) refused.push(`${file.name} is not an image`)
    else if (file.size > limits.megabytes * 2 ** 20) refused.push(`${file.name} is over ${limits.megabytes} MB`)
    else if (kept.length >= limits.photos) refused.push(`${file.name} is past the limit of ${limits.photos} photos`)
    else if (total + file.size > limits.megabytes * 2 ** 20)
      refused.push('Photos exceed the combined ' + limits.megabytes + ' MB limit')
    else {
      kept.push(file)
      total += file.size
    }
  }
  return { kept, refused }
}

/**
 * Plain-text body shared by the issue and the share sheet.
 * @param {{note?:string,where?:string,link:string,x:number,z:number,place?:string,clock?:string,photos?:number,screenshot?:boolean}} details
 * @returns {string}
 */
export function reportText({ note = '', where = '', link, x, z, place, clock, photos = 0, screenshot }) {
  const [lat, lon] = latLon(x, z)
  const lines = [
    note.trim().slice(0, limits.note) || '(Describe what looks off.)',
    '',
    `Simulator view: ${link}`,
    `Position: x ${x.toFixed(1)} m east, z ${z.toFixed(1)} m south (${lat.toFixed(5)}, ${lon.toFixed(5)})`,
  ]
  if (place) lines.push(`Nearest building: ${place}`)
  if (clock) lines.push(`Simulator time: ${clock}`)
  if (where.trim()) lines.push(`Reference photo taken: ${where.trim().slice(0, limits.where)}`)
  const images = [screenshot && 'the simulator screenshot', photos && `${photos} reference photo${photos > 1 ? 's' : ''}`]
    .filter(Boolean)
    .join(' and ')
  if (images) lines.push('', `Images to attach: ${images}.`)
  return lines.join('\n')
}

/** @returns {string} address of a new issue with the report filled in */
export function issueURL(details) {
  const subject = details.note?.trim().split('\n')[0].slice(0, 70)
  const title = `Campus fix: ${subject || details.place || 'report'}`
  const address = (note) =>
    `${issues}?${new URLSearchParams({ title, body: reportText({ ...details, note }) })}`
  // Non-Latin text grows when encoded. Shorten the note until the address
  // fits what GitHub accepts. The full text stays in the form to copy.
  let note = details.note ?? '',
    url = address(note)
  while (url.length > maxAddress && note.length > 40) {
    note = note.slice(0, Math.floor(note.length * 0.8))
    url = address(note + '…')
  }
  return url
}

const escape = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

async function toPNG(blob) {
  const image = await createImageBitmap(blob)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    canvas.getContext('2d').drawImage(image, 0, 0)
    return await new Promise((resolve, reject) => {
      canvas.toBlob(png => png ? resolve(png) : reject(new Error('No PNG')), 'image/png')
    })
  } finally {
    image.close()
  }
}

// A small local guard against double taps and repeated handoffs across
// tabs. GitHub owns authentication and submission. Store only timestamps.
const historyKey = 'caltech.reportTimes'
let recent = []
export function beginReport(now) {
  try {
    const raw = localStorage.getItem(historyKey)
    const saved = raw && raw.length < 128 ? JSON.parse(raw) : null
    if (Array.isArray(saved)) recent = [...new Set([...recent, ...saved])]
  } catch { /* Use the in-memory limit when storage is unavailable. */ }
  recent = recent.filter(t => Number.isFinite(t) && t <= now && now - t < 60000).sort((a, b) => a - b).slice(-3)
  if (recent.length >= 3) return Math.ceil((recent[0] + 60000 - now) / 1000)
  if (now - recent.at(-1) < 3000) return Math.ceil((recent.at(-1) + 3000 - now) / 1000)
  recent.push(now)
  try { localStorage.setItem(historyKey, JSON.stringify(recent)) } catch { /* Session only. */ }
  return 0
}

function save(blob, name) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}

/**
 * Open the report form.
 * @param {Blob|null} shot screenshot of the current view, if one was captured
 * @param {{link:string,x:number,z:number,place?:string,clock?:string}} view
 */
export function report(shot, view) {
  const preview = shot && URL.createObjectURL(shot)
  const name = `caltech-explorer-${Math.round(view.x)}-${Math.round(view.z)}.jpg`
  const screenshot = shot && new File([shot], name, { type: 'image/jpeg' })
  const sharing = !!(navigator.share && navigator.canShare)
  modal(
    'Report a fix',
    `<p>Reports go to the <strong>public Caltech Explorer issue tracker</strong>. Review your draft on GitHub, sign in and select <strong>Create issue</strong> to send it.</p>
 ${screenshot ? `<figure class="shot"><img alt="Current simulator view" src="${preview}"><figcaption>This view${view.place ? ' · near ' + escape(view.place) : ''}</figcaption></figure>` : '<p class="status">The screenshot could not be captured here. The link to this view is still included.</p>'}
 <div class="field">
   <label for="reportNote">What looks off?</label>
   <p class="hint" id="reportPhotoHint">A real-life photo from the same angle is especially helpful. You can attach it on GitHub.</p>
   <textarea id="reportNote" aria-describedby="reportPhotoHint" rows="3" required maxlength="${limits.note}" placeholder="The doors on the north side are glass, not wood…"></textarea>
 </div>
 <label class="field">Where and when was your photo taken?<input id="reportWhere" maxlength="${limits.where}" placeholder="North side of Lloyd, facing south, May 2026"></label>
 <p class="hint">Your description and view link go to GitHub when you open the draft. Leave out personal details. Check photos for faces and location metadata before attaching them.</p>
 <button class="primary" id="reportIssue">Review on GitHub ↗</button>
 <p class="status" id="reportStatus" role="status"></p>
 ${screenshot ? '<button id="reportSave">Save screenshot</button>' : ''}
 <button id="reportText">Save full report as text</button>
 ${sharing ? `<details><summary>Share a copy with someone else</summary>
 <label class="field">Optional photos · up to ${limits.photos}, ${limits.megabytes} MB total<input id="reportPhotos" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple></label>
 <button id="reportShare">Choose recipient…</button></details>` : ''}`,
    'chat',
  )
  const message = $('#reportStatus')
  const note = $('#reportNote')
  const where = $('#reportWhere')
  const status = text => { message.textContent = text }
  let photos = []
  const details = () => ({
    ...view,
    note: note.value,
    where: where.value,
    photos: photos.length,
    screenshot: !!screenshot,
  })
  function allowed() {
    if (!note.value.trim()) {
      status('Describe the problem first.')
      note.focus()
      return false
    }
    const wait = beginReport(Date.now())
    if (wait) status('Please wait ' + wait + ' seconds before trying again. Your draft is still here.')
    return !wait
  }
  if (sharing) {
    const share = $('#reportShare')
    $('#reportPhotos').onchange = e => {
      const input = e.target
      // Reject the entire selection instead of silently dropping photos.
      const selection = acceptPhotos(Array.prototype.slice.call(input.files, 0, limits.photos + 1))
      const error = selection.refused[0]
      photos = error ? [] : selection.kept
      if (error) input.value = ''
      status(error ? error + '. Choose the photos again.' : '')
    }
    share.onclick = async () => {
      const files = [screenshot, ...photos].filter(Boolean)
      const data = { title: 'Caltech Explorer fix', text: reportText(details()) }
      if (files.length) data.files = files
      try {
        if (!navigator.canShare(data)) return status('This device cannot share this selection. Save the files instead.')
        if (!allowed()) return
        share.disabled = true
        await navigator.share(data)
        status('Copy shared. To report the issue to the project, use GitHub.')
      } catch (error) {
        status(error.name === 'AbortError' ? 'Sharing cancelled.' : 'Sharing failed. Your draft is still here.')
      } finally {
        share.disabled = false
      }
    }
  }
  const issue = $('#reportIssue')
  issue.onclick = async () => {
    if (!allowed()) return
    const draft = { ...details(), photos: 0 }
    const url = issueURL(draft)
    let opened
    try {
      opened = window.open(url, '_blank')
      if (opened) opened.opener = null
    } catch { /* Keep the draft when pop-ups are unavailable. */ }
    if (!opened) {
      status('GitHub did not open. Allow pop-ups or save your report and open the tracker manually.')
      const link = document.createElement('a')
      link.href = issues
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      link.textContent = ' Open tracker'
      message.append(link)
      return
    }
    issue.disabled = true
    const shortened = new URL(url).searchParams.get('body') !== reportText(draft)
    let copied = false
    try {
      if (screenshot && navigator.clipboard?.write && window.ClipboardItem) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': toPNG(shot) })])
        copied = true
      }
    } catch {
      // The screenshot remains available for manual download.
    } finally {
      issue.disabled = false
    }
    status([
      'Draft opened. Select Create issue on GitHub to submit.',
      shortened && 'The draft was shortened. Save the full report and paste its text into GitHub.',
      screenshot && (copied ? 'Paste the copied screenshot there.' : 'Save and attach the screenshot there.'),
    ].filter(Boolean).join(' '))
  }
  $('#reportText').onclick = () => save(new Blob([reportText({ ...details(), photos: 0 })], {
    type: 'text/plain;charset=utf-8',
  }), 'caltech-explorer-report.txt')
  if (screenshot) {
    $('#reportSave').onclick = () => save(shot, name)
    dialog.addEventListener('close', () => URL.revokeObjectURL(preview), { once: true })
  }
}
