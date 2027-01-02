import { $, dialog } from './ui'
import { acceptPhotos, limits, reportText } from './report'
import {
  draftDetails,
  keepReport,
  reviewImage,
  savedReports,
  reviewReport,
  reviewLimits,
  sizeOf,
} from './reviewQueue'
import './review.css'

// Redraw the decoded pixels into a new stream. Never keep the original
// filename or carry camera, location, thumbnail or EXIF records forward.
async function compactImage(file, limit) {
  if (!file) return
  const image = new Image()
  const source = URL.createObjectURL(file)
  try {
    image.src = source
    await image.decode()
    const w = image.naturalWidth,
      h = image.naturalHeight
    const scale = Math.min(1, limit / Math.max(w, h))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(w * scale))
    canvas.height = Math.max(1, Math.round(h * scale))
    const ctx = canvas.getContext('2d', { alpha: false })
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    const jpeg = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.84))
    if (!jpeg || jpeg.type !== 'image/jpeg') throw Error()
    return jpeg
  } catch {
    throw Error('Could not make a local image copy. Try a smaller JPEG or PNG.')
  } finally {
    URL.revokeObjectURL(source)
    image.src = ''
  }
}

function picture(parent, file, title) {
  const frame = document.createElement('figure')
  const photo = new Image()
  const label = document.createElement('figcaption')
  const url = URL.createObjectURL(file)
  photo.onload = photo.onerror = () => URL.revokeObjectURL(url)
  photo.src = url
  photo.alt = title
  label.textContent = title
  frame.append(photo, label)
  parent.append(frame)
}

const mb = (n) => (n / 2 ** 20).toFixed(1) + ' MB'

export function review({ details, shot, save, status }) {
  const form = $('#reportForm')
  const root = $('#local-review')
  const title = dialog.querySelector('h2')
  const live = () => back.isConnected && dialog.open && !root.hidden
  form.hidden = true
  root.hidden = false
  title.textContent = 'Local review'
  root.innerHTML = `
  <button id="review-back">← Report form</button>
  <p class="privacy">Only in this browser profile. Anyone using it can see the drafts. Nothing is uploaded. Clearing site data removes them.</p>
  <section id="review-new">
    <h3>Current view</h3>
    <label class="field">What looks off?<textarea id="review-copy" rows="2" maxlength="${limits.note}" placeholder="Describe the change you noticed…"></textarea></label>
    <label id="review-choose">Optional campus photo
      <input id="review-photo" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif">
    </label>
    <div id="review-check" hidden>
      <div id="review-preview" class="review-pair"></div>
      <button id="review-detach">Remove photo</button>
      <label class="field">Where and when was it taken?<input id="review-where" maxlength="${limits.where}" placeholder="East patio, October 2026"></label>
      <label><input type="checkbox" id="review-consent"> I can share this photo. It shows a public space without identifiable people or private details.</label>
      <small>A resized copy up to 1440 px is saved without the original camera metadata. Check the picture itself for private details.</small>
    </div>
    <button class="primary" id="review-keep">Save for review</button>
    <button id="review-note-file" hidden>Download unsaved note as text</button>
  </section>
  <p id="review-status" role="status"></p>
  <section id="review-entries"></section>`
  dialog.scrollTop = 0
  const back = $('#review-back'),
    compose = $('#review-new'),
    entries = $('#review-entries')
  const file = $('#review-photo'),
    consent = $('#review-consent'),
    where = $('#review-where'),
    disclosure = $('#review-check')
  where.value = details.where
  const note = $('#review-status')
  const say = (message) => {
    note.textContent = message
  }
  function returnToForm() {
    disconnect()
    root.hidden = true
    root.replaceChildren()
    form.hidden = false
    title.textContent = 'Report a fix'
    dialog.scrollTop = 0
    $('#reportLocal').focus()
  }
  back.onclick = returnToForm
  back.focus()
  const copy = $('#review-copy')
  const preview = $('#review-preview')
  copy.value = details.note.trim()
  const keep = $('#review-keep')
  const download = $('#review-note-file')
  download.onclick = () => {
    const text = reportText({
      ...details,
      note: copy.value,
      where: file.files.length ? where.value : details.where,
      photos: 0,
      screenshot: false,
    })
    save(new Blob([text], { type: 'text/plain;charset=utf-8' }), 'campus-note.txt')
  }
  function failure(e) {
    if (!live()) return
    download.hidden = false
    say(
      e?.constructor === Error && e?.message
        ? e.message
        : 'Local storage is unavailable or full. You can still download your note as text.',
    )
    note.scrollIntoView({ block: 'nearest' })
  }
  file.onchange = () => {
    say('')
    preview.replaceChildren()
    consent.checked = false
    const chosen = file.files[0]
    if (chosen && acceptPhotos([chosen]).refused.length) {
      say('Choose a JPEG, PNG, WebP or supported HEIC photo up to 15 MB.')
      file.value = ''
    }
    disclosure.hidden = !file.files.length
    if (!disclosure.hidden) picture(preview, chosen, 'Selected photo')
  }
  const detach = $('#review-detach')
  detach.onclick = () => {
    file.value = ''
    file.onchange()
    file.focus()
  }
  keep.onclick = async () => {
    if (!copy.value.trim()) {
      say('Describe the problem first.')
      copy.focus()
      return
    }
    const chosen = file.files[0]
    if (chosen && !consent.checked) {
      say('Confirm you have permission and checked the photo before saving it.')
      consent.focus()
      return
    }
    if (chosen && !where.value.trim()) {
      say('Add where and when the photo was taken.')
      where.focus()
      return
    }
    const controls = [keep, copy, file, consent, where, detach, back]
    for (const el of controls) el.disabled = true
    say('Preparing local copy…')
    try {
      const draft = draftDetails({
        ...details,
        note: copy.value,
        where: chosen ? where.value : details.where,
      })
      const photo = await compactImage(chosen, 1440)
      const image = await compactImage(shot, 1024)
      if (!live()) return
      await keepReport({ ...draft, photo, shot: image })
      if (!live()) return
      notify()
      file.value = ''
      preview.replaceChildren()
      download.hidden = true
      consent.checked = false
      disclosure.hidden = true
      compose.hidden = true
      status('Saved for local review. No issue sent.')
      say('Saved on this device. Choose the report below to check it.')
      await list()
      dialog.scrollTop = 0
    } catch (e) {
      failure(e)
    } finally {
      for (const el of controls) el.disabled = false
      if (invalidated) refresh()
    }
  }

  let generation = 0,
    current
  async function list(refresh = false) {
    const key = ++generation
    const rows = await savedReports()
    if (!live() || key !== generation) return
    if (current && refresh) {
      if (
        rows.some(
          (row) =>
            row.id === current.id &&
            row.status === current.status &&
            row.created === current.created,
        )
      )
        return
      compose.hidden = false
      say('This report changed. Reopen it to check the latest copy.')
    }
    current = undefined
    entries.innerHTML = '<h3>Saved here</h3><small></small>'
    const used = rows.reduce((total, d) => total + sizeOf(d), 0)
    entries.querySelector('small').textContent =
      rows.length +
      ' of ' +
      reviewLimits.count +
      ' reports · ' +
      mb(used) +
      ' of ' +
      mb(reviewLimits.bytes)
    for (const row of rows) {
      const button = document.createElement('button')
      button.className = 'review-entry'
      button.innerHTML = '<span><b></b><small></small></span><em></em>'
      button.querySelector('b').textContent = row.place || 'Campus view'
      button.querySelector('small').textContent = row.note
      button.querySelector('em').textContent = row.status === 'pending' ? 'Pending' : 'Approved'
      button.onclick = async () => {
        try {
          const fresh = (await savedReports()).find((item) => item.id === row.id)
          if (!button.isConnected || !live()) return
          if (fresh) inspect(fresh)
          else await list()
        } catch (e) {
          failure(e)
        }
      }
      entries.append(button)
    }
  }

  function inspect(row) {
    generation++
    current = row
    say('')
    compose.hidden = true
    const approved = row.status === 'approved'
    entries.innerHTML = `<button id="review-list">← Saved reports</button>
      <h3></h3>
      <small></small>
      <p class="review-description"></p>
      <p class="review-where"></p>
      <div class="review-pair"></div>
      <button id="review-visit">Revisit simulator view</button>
      <p class="privacy">${approved ? 'Approved locally. Download only what you want to share. Nothing has been posted.' : 'Check the view, description and photo rights. Look for faces, names, badges and private spaces. Approval enables local downloads only.'}</p>
      <div id="review-actions">
      ${
        approved
          ? `<button data-save="text">Report text</button>
        ${row.shot ? '<button data-save="shot">Simulator image</button>' : ''}
        ${row.photo ? '<button data-save="photo">Photo copy</button>' : ''}`
          : ''
      }
      <button id="review-decision">${approved ? 'Reopen for review' : 'Approve for export'}</button>
      <button id="review-remove">${approved ? 'Delete' : 'Decline and delete'}</button>
      </div>
      <div id="review-confirm" hidden><p>Delete this report and its saved images from this browser?</p>
      <button id="review-delete">Delete permanently</button>
      <button id="review-cancel">Cancel</button></div>`
    entries.querySelector('h3').textContent = row.place || 'Campus view'
    entries.querySelector('small').textContent =
      (approved ? 'Approved' : 'Pending') + ' · Saved ' + new Date(row.created).toLocaleDateString()
    entries.querySelector('.review-description').textContent = row.note
    entries.querySelector('.review-where').textContent = row.where
    const pair = entries.querySelector('.review-pair')
    if (row.shot) picture(pair, reviewImage(row.shot), 'Simulator')
    if (row.photo) picture(pair, reviewImage(row.photo), 'Reference photo')
    const previous = $('#review-list')
    previous.onclick = () => {
      compose.hidden = false
      say('')
      list().catch(failure)
      dialog.scrollTop = 0
    }
    $('#review-visit').onclick = () => {
      dialog.close()
      if (location.hash === row.hash) window.dispatchEvent(new HashChangeEvent('hashchange'))
      else location.hash = row.hash
    }
    const confirm = $('#review-confirm'),
      actions = $('#review-actions')
    $('#review-remove').onclick = () => {
      confirm.hidden = false
      actions.hidden = true
      $('#review-cancel').focus()
    }
    $('#review-cancel').onclick = () => {
      confirm.hidden = true
      actions.hidden = false
      $('#review-remove').focus()
    }
    async function change(action) {
      const request = ++generation
      previous.disabled = true
      const activeButtons = entries.querySelectorAll('button')
      for (const button of activeButtons) button.disabled = true
      try {
        await reviewReport(row.id, action)
        if (!live() || request !== generation) return
        notify()
        if (action === 'remove') {
          compose.hidden = false
          say('Deleted from this browser.')
          await list()
        } else {
          const updated = (await savedReports()).find((item) => item.id === row.id)
          if (!live() || request !== generation) return
          if (!updated) return await list()
          inspect(updated)
        }
      } catch (e) {
        failure(e)
      } finally {
        for (const button of activeButtons) button.disabled = false
        if (invalidated) refresh()
      }
    }
    $('#review-delete').onclick = () => change('remove')
    $('#review-decision').onclick = () => change(approved ? 'reopen' : 'approve')
    for (const button of actions.querySelectorAll('[data-save]')) {
      button.onclick = async () => {
        try {
          const item = (await savedReports()).find((o) => o.id === row.id)
          if (!live() || !button.isConnected) return
          if (item?.status !== 'approved')
            throw Error('This report changed. Reopen the review list.')
          const kind = button.dataset.save
          if (kind === 'text') {
            const text = reportText({
              ...item,
              link: location.origin + location.pathname + item.hash,
              screenshot: !!item.shot,
              photos: item.photo ? 1 : 0,
            })
            save(
              new Blob([text], { type: 'text/plain;charset=utf-8' }),
              'campus-report-' + item.id + '.txt',
            )
          } else save(reviewImage(item[kind]), 'campus-' + kind + '-' + item.id + '.jpg')
        } catch (e) {
          failure(e)
        }
      }
    }
    previous.focus()
    dialog.scrollTop = 0
  }
  // Other tabs only receive an invalidation, never the photo or the note.
  let channel,
    invalidated = false
  function refresh() {
    if (!live()) return disconnect()
    invalidated =
      document.hidden || keep.disabled || !!entries.querySelector('#review-list:disabled')
    if (invalidated) return
    list(true).catch(failure)
  }
  function notify() {
    channel?.postMessage('refresh')
  }
  function disconnect() {
    channel?.close()
    channel = undefined
    document.removeEventListener('visibilitychange', refresh)
    dialog.removeEventListener('close', disconnect)
    observer.disconnect()
  }
  const observer = new MutationObserver(() => {
    if (!root.isConnected) disconnect()
  })
  observer.observe(dialog, { childList: true })
  try {
    channel = new BroadcastChannel('caltech.review:' + new URL('.', location.href).pathname)
    channel.onmessage = refresh
  } catch {
    /* Recheck on visibility and when opening a report. */
  }
  document.addEventListener('visibilitychange', refresh)
  dialog.addEventListener('close', disconnect)
  list().catch(failure)
}
