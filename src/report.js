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
  for (const file of files) {
    if (!file.type.startsWith('image/')) refused.push(`${file.name} is not an image`)
    else if (file.size > limits.megabytes * 2 ** 20) refused.push(`${file.name} is over ${limits.megabytes} MB`)
    else if (kept.length >= limits.photos) refused.push(`${file.name} is past the limit of ${limits.photos} photos`)
    else kept.push(file)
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
    `${issues}?${new URLSearchParams({ title, body: reportText({ ...details, note }), labels: 'campus-fix' })}`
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

function toPNG(blob) {
  return createImageBitmap(blob).then(
    (image) =>
      new Promise((resolve, reject) => {
        const canvas = document.createElement('canvas')
        canvas.width = image.width
        canvas.height = image.height
        canvas.getContext('2d').drawImage(image, 0, 0)
        canvas.toBlob((png) => (png ? resolve(png) : reject(new Error('No PNG'))), 'image/png')
      }),
  )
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
  const urls = []
  const address = (blob) => {
    const url = URL.createObjectURL(blob)
    urls.push(url)
    return url
  }
  const name = `caltech-explorer-${Math.round(view.x)}-${Math.round(view.z)}.jpg`
  const screenshot = shot && new File([shot], name, { type: 'image/jpeg' })
  const sharing = !!navigator.canShare?.(screenshot ? { files: [screenshot] } : { text: 'report' })
  modal(
    'Report a fix',
    `<p>Seen something that doesn’t match the real campus? Send this view with a photo of the real place.</p>
 ${screenshot ? `<figure class="shot"><img alt="Current simulator view" src="${address(shot)}"><figcaption>This view${view.place ? ' · near ' + escape(view.place) : ''}</figcaption></figure>` : '<p class="status">The screenshot could not be captured here. The link to this view is still included.</p>'}
 <label class="field">What looks off?<textarea id="reportNote" rows="3" maxlength="${limits.note}" placeholder="The doors on the north side are glass, not wood…"></textarea></label>
 <label class="field">Where and when was your photo taken?<input id="reportWhere" maxlength="${limits.where}" placeholder="North side of Lloyd, facing south, May 2026"></label>
 <label class="field">Photos of the real place<input id="reportPhotos" type="file" accept="image/*" multiple></label>
 <div id="reportThumbs"></div><p class="status" id="reportStatus" role="status"></p>
 ${sharing ? '<button class="primary" id="reportShare">Share report with images…</button>' : ''}
 <button${sharing ? '' : ' class="primary"'} id="reportIssue">Open a GitHub issue</button>
 ${screenshot ? '<button id="reportSave">Save the screenshot</button>' : ''}
 <p class="hint">Nothing uploads from this page. The GitHub issue opens already filled in, with the screenshot on your clipboard. Paste it and drop your photos into the issue text. Photos can carry their location, so check them before posting.</p>`,
    'chat',
  )
  let photos = []
  const status = (text) => ($('#reportStatus').textContent = text)
  const details = () => ({
    ...view,
    note: $('#reportNote').value,
    where: $('#reportWhere').value,
    photos: photos.length,
    screenshot: !!screenshot,
  })
  $('#reportPhotos').onchange = (e) => {
    const { kept, refused } = acceptPhotos([...e.target.files])
    photos = kept
    const thumbs = $('#reportThumbs')
    for (const old of thumbs.children) URL.revokeObjectURL(old.src)
    thumbs.replaceChildren(
      ...kept.map((file) => {
        const image = document.createElement('img')
        image.src = address(file)
        image.alt = file.name
        return image
      }),
    )
    status(refused.join('. '))
  }
  if (sharing)
    $('#reportShare').onclick = async () => {
      const files = [screenshot, ...photos].filter(Boolean)
      try {
        await navigator.share({
          title: 'Caltech Explorer fix',
          text: reportText(details()),
          ...(navigator.canShare({ files }) ? { files } : {}),
        })
        status('Shared. Thank you!')
      } catch (error) {
        if (error.name !== 'AbortError') status('Sharing failed here. Try the GitHub issue instead.')
      }
    }
  $('#reportIssue').onclick = async () => {
    // Open the tab first, while the click still counts as a user action.
    // A noopener window always returns null, so detach the opener by hand.
    const opened = open(issueURL(details()), '_blank')
    if (opened) opened.opener = null
    let copied = false
    if (screenshot && navigator.clipboard?.write && window.ClipboardItem) {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': toPNG(shot) })])
        copied = true
      } catch {
        copied = false
      }
    }
    if (screenshot && !copied) save(shot, name)
    status(
      (opened ? '' : 'Allow pop-ups to open the issue. ') +
        (copied
          ? 'Screenshot copied. Paste it into the issue, then drop in your photos.'
          : screenshot
            ? 'Screenshot saved to your downloads. Drop it and your photos into the issue.'
            : 'Drop your photos into the issue.'),
    )
  }
  if (screenshot) $('#reportSave').onclick = () => save(shot, name)
  dialog.addEventListener('close', () => urls.forEach((url) => URL.revokeObjectURL(url)), { once: true })
}
