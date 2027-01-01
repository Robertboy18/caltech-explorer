import { $, modal, dialog, icon } from '../app/ui'
import { guide as booklet } from '../map/tourProgress'
import { hunts, decode, encode, begin, goalFor, nearby, currentClue, answer } from '../rules/hunts'
import './hunts.css'

export function huntsUI({ p, guide, menu, outdoors, stopFor, found }, store) {
  const games = $('#games')
  const narrow = matchMedia('(max-width: 850px), (max-height: 580px)')
  const compact = () => guide.compactPlace(ready && narrow.matches)
  narrow.addEventListener('change', compact)
  let book = decode(),
    clue,
    goal,
    preview,
    ready,
    next = 0
  function present() {
    return !!clue && outdoors() && nearby(clue, p)
  }
  function badge() {
    compact()
    if (!clue) {
      delete games.dataset.clue
      delete games.dataset.near
      games.removeAttribute('aria-label')
      games.removeAttribute('title')
      return
    }
    const n = book.counts[book.active] + 1
    games.dataset.clue = String(n)
    games.dataset.near = String(ready)
    games.title = 'Games · Clue ' + n + ' · ' + (ready ? 'Answer here' : clue.clue)
    games.setAttribute('aria-label', games.title)
  }
  function change(value, save = true) {
    const nextClue = currentClue(value)
    if (nextClue !== clue) {
      if (goal) stopFor(goal)
      preview?.abort()
      clue = nextClue
      preview = clue && new AbortController()
      goal = clue && { ...goalFor(clue), expires: preview.signal }
    }
    book = value
    ready = present()
    badge()
    if (save) store.save(encode(book))
  }
  function tick(now) {
    if (now < next) return
    next = now + 200
    const near = present()
    if (near !== ready) {
      ready = near
      badge()
    }
  }
  function page(title, html) {
    modal(title, '<section id="hunt">' + html + '</section>', 'games')
    $('#close').focus({ preventScroll: true })
    $('#hunt-games').onclick = menu
  }
  const gamesLink = '<button id="hunt-games">Other games</button>'
  function library() {
    const rows = hunts.map(({ name, note, clues }, i) => {
      const count = book.counts[i]
      const action = count === clues.length ? 'Play again' : count ? 'Resume' : 'Start'
      return (
        '<button class="chapter" data-chapter="' +
        i +
        '"><span><b>' +
        name +
        '</b><em>' +
        note +
        '</em></span><span>' +
        count +
        ' / ' +
        clues.length +
        '<em>' +
        action +
        ' →</em></span></button>'
      )
    })
    page(
      'Campus hunts',
      '<p>Choose a set of clues. Walk or bike to each spot, then tap Games to answer. The number turns green when you’re close.</p>' +
        rows.join('') +
        '<p class="hunt-fine">This browser remembers your progress in a cookie. Reset it in Settings.</p><footer>' +
        gamesLink +
        '</footer>',
    )
    for (const button of dialog.querySelectorAll('.chapter')) {
      button.onclick = () => {
        if (store.sync()) return
        change(begin(book, Number(button.dataset.chapter)))
        show()
      }
    }
  }
  function footer() {
    return '<footer><button id="hunt-pause">Pause hunt</button>' + gamesLink + '</footer>'
  }
  function show() {
    if (!clue) return library()
    const target = clue,
      chapter = hunts[book.active],
      index = book.counts[book.active]
    ready = present()
    badge()
    const choices = target.options
      .map((label, k) => '<button data-choice="' + k + '">' + label + '</button>')
      .join('')
    const near = ready
      ? '<h3>' +
        target.question +
        '</h3><div class="answers">' +
        choices +
        '</div><p id="hunt-feedback" role="status"></p>'
      : '<button class="primary" id="hunt-look">Look for it</button><p class="hunt-fine">Return to Games when the number turns green. Answer on foot or bike, outdoors.</p>'
    page(
      chapter.name,
      '<small>Clue ' +
        (index + 1) +
        ' of ' +
        chapter.clues.length +
        (ready ? ' · You’re here' : '') +
        '</small>' +
        '<p>' +
        target.clue +
        '</p>' +
        near +
        '<details id="hunt-hint"' +
        (ready && (!narrow.matches || target.night) ? ' open' : '') +
        '><summary>' +
        (ready ? 'Viewpoint and route' : 'Show hint') +
        '</summary>' +
        '<b>' +
        target.name +
        '</b><div><button id="hunt-jump">' +
        (target.night ? 'See the lights' : 'Jump to view') +
        '</button>' +
        '<button id="hunt-route">' +
        icon('map') +
        ' Map route</button></div></details>' +
        footer(),
    )
    $('#hunt-pause').onclick = () => {
      if (store.sync()) return
      change({ ...book, active: -1 })
      library()
    }
    $('#hunt-jump').onclick = () => {
      if (store.sync()) return
      dialog.close()
      guide.follow('#' + target.slug)
    }
    $('#hunt-route').onclick = () => {
      if (store.sync()) return
      guide.openMap('All', goal)
    }
    if (!ready) {
      $('#hunt-look').onclick = () => dialog.close()
      return
    }
    for (const button of dialog.querySelectorAll('[data-choice]')) {
      button.onclick = () => {
        if (store.sync()) return
        if (!present()) return show()
        const updated = answer(book, target, Number(button.dataset.choice), true)
        if (updated === book) {
          $('#hunt-feedback').textContent = 'Take another look. You can try again.'
          button.disabled = true
          return
        }
        found?.(book.active, index, Number(button.dataset.choice))
        change(updated)
        const link = target.url || booklet + '#page=' + target.page
        page(
          clue ? 'Found it' : chapter.name + ' complete',
          '<small>' +
            target.name +
            ' · ' +
            (index + 1) +
            ' of ' +
            chapter.clues.length +
            '</small>' +
            '<h3>' +
            target.options[target.right] +
            '</h3><p>' +
            target.fact +
            ' <a href="' +
            link +
            '" target="_blank" rel="noopener">Source ↗</a></p>' +
            '<button id="hunt-next" class="primary">' +
            (clue ? 'Next clue' : 'All hunts') +
            '</button><footer>' +
            gamesLink +
            '</footer>',
        )
        $('#hunt-next').onclick = show
      }
    }
  }
  return {
    show,
    tick,
    get active() {
      return !!clue
    },
    restore(value) {
      change(decode(value), false)
      if (dialog.open && $('#hunt')) show()
    },
  }
}
