import { guide, tourKey, tourStops, recordVisit } from './tourProgress'
import { obscured } from '../gameplay/geo'
import { pinHeight } from '../world/beckman/instituteRoof'
import { genePool } from '../world/grounds/genePool'
import { gymDoor } from '../world/braun/braunPlan'
import { broadDoor } from '../world/broad/broadCafe'
import { stops, walkStart } from './routes'
import { atlas } from './atlas'
import * as T from 'three'
import { $, icon, dialog } from '../app/ui'
import { reader } from '../audio/narration'

// Use the same arrow as the route controls. A single fallback glyph here
// can block the first layout of a place card on a phone.
const arrow = icon('arrow')

export function tour(
  points,
  ground,
  p,
  setMode,
  drawMap,
  all,
  select,
  play,
  buildingAt,
  roomFor,
  visitLink,
  directions,
) {
  let arrival, storyArrival, narration
  const dest = new T.Vector3()
  function go(i, l = all[i], preserveRoute = false) {
    if (!preserveRoute) directions?.().stop()
    select(i)
    last = previousView = undefined
    arrival = l
    storyArrival = undefined
    dialog.close()
    setMode(0)
    ;[p.x, p.z] = walkStart(i, l)
    p.pitch =
      i === 2
        ? -0.43
        : i === 1
          ? 0.12
          : i === 3
            ? 0.276
            : i === 10
              ? 0.155
              : i === 23
                ? 0.065
                : l.h > 6
                  ? 0.17
                  : -0.07
    const target = {
      2: [8, 99],
      10: gymDoor,
      11: [198, 105],
      26: [-168.7, 415.4],
      56: [11.7, -34.1],
      18: [183, -273],
      20: [321, 121],
      53: [-62.25, 92],
      54: [-64.8, 102.1],
      39: [311, 10],
      40: [246.36, -93.15],
      41: [-24, 264],
      33: [128, -217],
      6: [-197, -112],
      37: [130, -34],
      43: [72, -284],
      55: [59, -297],
      7: [-164, -276],
      16: [220, 85],
      22: [132.6, 27.3],
      23: broadDoor,
      24: [176, -7.5],
    }[i] || [l.x, l.z]
    if (i === 53 || i === 54) p.pitch = 0.29
    if (i === 46 || i === 47 || i === 48) p.pitch = 0.13
    if (i === 47) p.pitch = 0.22
    if (i === 55) p.pitch = 0.024
    if (i === 56) p.pitch = 0.135
    if (i === 57) p.pitch = -0.08
    if (i === 43) p.pitch = 0.075
    if (i === 37) p.pitch = 0.095
    if (i === 42) p.pitch = 0.225
    if (i === 40) p.pitch = 0.21
    if (i === 39 || i === 41) p.pitch = -0.095
    if (i === 20) p.pitch = 0.13
    if (i === 34) p.pitch = -0.102
    if (i === 33 || i === 7 || i === 6) p.pitch = 0.21
    if (l.code === '043') p.pitch = 0.085
    if (l.code === '093') p.pitch = 0.09
    if (l.code === '038') p.pitch = 0.093
    p.yaw = Math.atan2(target[0] - p.x, p.z - target[1])
  }
  const card = $('#card')
  let compact = false
  function collapsePlace() {
    if (!compact || !card.querySelector('article:not(.tradition)') || card.querySelector('#hunt-place')) return
    const button = document.createElement('button')
    button.id = 'hunt-place'
    button.className = 'glass'
    button.innerHTML = icon('pin') + '<span></span>' + icon('down')
    const title = card.querySelector('h3').textContent
    button.querySelector('span').textContent = title
    button.setAttribute('aria-label', 'Show details for ' + title)
    button.onclick = () => button.remove()
    card.prepend(button)
    narration?.stop()
  }
  function compactPlace(enabled) {
    if (compact === enabled) return
    compact = enabled
    if (enabled) collapsePlace()
    else card.querySelector('#hunt-place')?.remove()
  }
  const institute = all.find(l => tourKey(l) === 'beckman-institute')
  const walkthrough = new Set(all.filter(l => tourStops.has(tourKey(l))))
  const chips = all.map((l, i) => {
    let a = document.createElement('button')
    a.hidden = true
    a.textContent = l.name
    a.onclick = () => go(i, l)
    $('#labels').appendChild(a)
    return a
  })
  function lookup(hash) {
    const key = hash.slice(10).toLowerCase()
    return all.findIndex(
      (l) =>
        l.slug === hash.slice(1) ||
        (l.code &&
          l.code.replace(/^0+/, '').toLowerCase() === key.replace(/^0+/, '')),
    )
  }
  // Navigate before the next keydown. Waiting for hashchange after a
  // card click can erase the first movement input or close a reopened map.
  function follow(hash) {
    if (location.hash !== hash) {
      // Pair the entries themselves. A destination in the comparison
      // can have exactly the same URL as the walk that opened it.
      if (hash === '#throop') {
        const walkReturn = Date.now()
        history.replaceState({ ...history.state, walkEntry: walkReturn }, '')
        history.pushState({ walkReturn }, '', hash)
      } else history.pushState(null, '', hash)
    }
    visitLink()
  }
  function openMap(group, goal) {
    const views = [
      { name:'San Pasqual St & Holliston Ave', short:'San Pasqual', indexName:'San Pasqual and Holliston Halston',
        x:226,z:-31,hash:'#holliston-signs' },
      { name:'Steele–Jorgensen service alley', short:'Steele alley', indexName:'Steele alley bike path',
        x:109.3,z:-75.77,hash:'#steele-alley' },
    ]
    atlas([...all,...views], (i,place) => {
      if (!place.hash) return go(i,place)
      dialog.close()
      follow(place.hash)
    }, drawMap, p, group, directions?.(), goal)
  }
  let last, previousView, lastVisit, shown = []
  // Reconnects can change access without a new position or heading.
  // Preserve the expanded text, narration and a dismissed card.
  function refreshEntry() {
    const article = card.querySelector('article')
    if (!last || !article) return
    const enter = roomFor?.(last)
    const button = article.querySelector('.enterRoom')
    if (!enter) return button?.remove()
    if (button) {
      button.onclick = enter
      return
    }
    const action = document.createElement('button')
    action.className = 'wide enterRoom'
    action.innerHTML = 'Enter building' + arrow
    action.onclick = enter
    const parent = article.querySelector('.placeActions') ?? article
    parent.append(action)
  }
  card.addEventListener('roomaccess', refreshEntry)
  const measure = document.createElement('canvas').getContext('2d')
  const widths = new Map()
  let padding, viewWidth, viewHeight, mapBounds, mappedRoute
  function resetWidths() {
    mapBounds = undefined
    viewWidth = innerWidth
    viewHeight = innerHeight
    const style = getComputedStyle(chips[0])
    measure.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily
    padding = 2 * parseFloat(style.paddingLeft) + 4
    widths.clear()
    previousView = undefined
  }
  resetWidths()
  document.fonts.ready.then(resetWidths)
  addEventListener('resize', resetWidths)
  function tick(cam, labels, mode, hide, entry, tradition) {
    if (!tradition && arrival !== storyArrival && (arrival?.i === 53 || arrival?.i === 54)) arrival = null
    const flyingRoute = mode === 1 && directions?.()?.running
    const view = [
      flyingRoute,
      p.x,
      p.z,
      p.yaw,
      p.orbit,
      p.pitch,
      p.alt,
      cam.position.x,
      cam.position.y,
      cam.position.z,
      cam.fov,
      labels,
      mode,
      hide,
      !!p.seat,
      entry?.name ?? entry,
      arrival?.name,
      viewWidth,
      viewHeight,
    ].join('/')
    if (view === previousView) return
    previousView = view
    // Hide the walking card before measuring. On takeoff it still has
    // its old contents until we finish selecting this frame's landmarks.
    const hideCard = !!p.seat || mode === 1
    if (card.hidden !== hideCard) card.hidden = hideCard
    // The minimap moves between corners on short screens and during
    // directions. Measure once per layout change, never per landmark.
    if (mode !== 1 || hide || !labels) mapBounds = undefined
    else if (!mapBounds || mappedRoute !== flyingRoute) {
      mapBounds = $('#mini').getBoundingClientRect()
      mappedRoute = flyingRoute
    }
    if (p.seat || hide) narration?.stop()
    cam.updateMatrixWorld()
    const next = [], candidates = []
    let closest = Infinity,
      current
    if (arrival) {
      const [x, z] = walkStart(arrival.i, arrival)
      if (Math.hypot(p.x - x, p.z - z) > 7) {
        arrival = null
        storyArrival = undefined
      }
    }
    const catsView = mode === 1 && p.x < -395 && p.z < -80 && p.z > -340
    all.forEach((l, i) => {
      if (i === 53 || i === 54) {
        return
      }
      const d = Math.hypot(p.x - l.x, p.z - l.z),
        el = chips[i],
        retained = !el.hidden,
        title =
          i >= 46 && i <= 48
            ? l.name.split(' ·')[0]
            : l.name.length > 34
              ? l.short
              : l.name
      if (
        // A riding visitor has no walking prompt. Near a directory pin
        // prefer its building to a landmark on the opposite side of the street.
        (i < points.length || (mode === 0 && walkthrough.has(l)) || (mode === 2 && d < 6.5)) &&
        mode !== 1 &&
        d < closest &&
        Math.min(d, Math.hypot(p.x - l.walk[0], p.z - l.walk[1]) + 9) <
          (l.h > 10 ? 42 : 27)
      ) {
        closest = d
        current = l
      }
      if (
        p.seat ||
        !labels ||
        (catsView && (i < 46 || i > 48) && i !== 52) ||
        (mode === 0 && arrival && i === 42) ||
        (arrival &&
          mode === 0 &&
          (l.cat || arrival.i >= 53 || arrival.i === 43 || arrival.slug)) ||
        (mode === 1 && l.cat && d > (retained ? 163 : 158)) ||
        arrival?.name === l.name ||
        hide ||
        d > (mode === 1 ? 412 : 60) + (retained ? 5 : 0) ||
        d < (retained ? 20 : 22)
      )
        return
      dest.set(l.x, pinHeight(l, ground, mode === 1), l.z).project(cam)
      const key = title + (mode === 1 ? ' · 888 m' : '')
      if (!widths.has(key)) widths.set(key, Math.ceil(measure.measureText(key).width + padding))
      const x = ((1 + dest.x) * viewWidth) / 2,
        y = ((1 - dest.y) * viewHeight) / 2 - 44,
        w = widths.get(key),
        margin = retained ? 0 : 8
      if (
        (mapBounds &&
          x + w / 2 + margin > mapBounds.left &&
          x - w / 2 - margin < mapBounds.right &&
          y + 20 + margin > mapBounds.top &&
          y - 20 - margin < mapBounds.bottom) ||
        // Keep the flight compass and its destination chevron readable
        // when a distant landmark rises through the horizon on a phone.
        (flyingRoute && Math.abs(x - viewWidth / 2) < w / 2 + 150 &&
          y < (viewHeight <= 540 ? 126 : viewWidth <= 1000 ? 208 : 155) + margin) ||
        dest.z > 1 ||
        dest.z < 0 ||
        x < w / 2 + 10 + margin ||
        x > viewWidth - 10 - margin - w / 2 ||
        y < (mode === 1 && viewWidth > 700 ? 80 : 104) + margin ||
        y > viewHeight - 156 - margin ||
        (Math.abs(x - viewWidth / 2) < 116 + margin && y > viewHeight * 0.54 - margin)
      )
        return
      candidates.push({ l, el, title, x, y, w, d, margin })
    })
    // Keep existing labels in their slots. A new one needs a little more
    // breathing room than a retained one to avoid swapping at the boundary.
    candidates.sort((a, b) => a.margin - b.margin)
    for (const candidate of candidates) {
      const { l, el, title, x, y, w, d, margin } = candidate
      if (next.some((b) => Math.abs(b.x - x) < (b.w + w) / 2 + 8 + margin &&
          Math.abs(b.y - y) < 72 + margin)) continue
      dest.set(l.x, pinHeight(l, ground, mode === 1), l.z)
      if (ground.solids.blocksView(cam.position, dest) ||
          ground.contacts.blocksView(cam.position, dest) ||
          obscured(buildingAt, cam.position, dest)) continue
      const text = title + (mode === 1 ? ' · ' + Math.round(d) + ' m' : '')
      if (el.textContent !== text) el.textContent = text
      next.push(candidate)
      el.style.width = w + 'px'
      if (el.hidden) el.hidden = false
      el.style.transform =
        'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)'
      if (next.length === (viewWidth < 700 ? 2 : 4)) break
    }
    for (const { el } of shown) if (!next.some((b) => b.el === el)) {
      el.hidden = true
      el.style.visibility = ''
    }
    shown = next
    // The Institute owns the promenade. From the east end the center of
    // the round auditorium behind the visitor can be closer than the arcade.
    if (mode === 0 && institute &&
        Math.abs(p.x - genePool.x) < genePool.halfWidth + 2.5 &&
        Math.abs(p.z - genePool.z) < genePool.halfDepth + 4.1) current = institute
    if (arrival && mode === 0) current = arrival
    // An explicit stop keeps its card until the visitor moves away. After
    // that, match the offered door before falling back to a nearby landmark.
    // Named portals keep their existing priority even at a shared arrival.
    if (typeof entry === 'string') current = all.find(l => l.code === entry) ?? current
    else if (entry && !arrival) current = entry
    if (hide) current = null
    // A reset at the current stop should stick until we leave and return.
    const visit = current && !p.seat && mode === 0 ? tourKey(current) : null
    if (visit !== lastVisit) {
      lastVisit = visit
      if (visit) recordVisit(visit)
    }
    if (current !== last) {
      narration?.dispose()
      narration = undefined
      last = current
      const slug = current?.slug || stops[current?.i ?? points.indexOf(current)]
      const stop = tourStops.get(slug)
      const note = stop
        ? `<details class="tour-note"><summary>Walking tour · Stop ${stop.number}</summary><p>${stop.note}</p><a target="_blank" rel="noopener" href="${guide}#page=${stop.page}">Caltech walking guide${arrow}</a></details>`
        : ''
      const cats = slug?.startsWith('catalina')
        ? ' · <a href="#catalina-air">Flyover</a>'
        : slug === 'beckman'
          ? ' · <a href="#parking">North lots</a>'
          : slug === 'pools'
            ? ' · <a href="#pools-air">Pool flyover</a>'
            : slug === 'north-field'
              ? ' · <a href="#diamond">Baseball diamond</a>'
              : slug === 'braun' || slug === 'brown-gym'
                ? ' · <a href="#gym-air">Athletics flyover</a>'
                : ''
      const story = current && current === storyArrival
      const replay = story ? '' :
        slug === 'pumpkin-drop'
          ? '<button class="visit" id="drop-again">Drop again</button>'
          : slug === 'light-tree'
            ? '<button class="visit" id="switch-lights">See Lloyd lettering</button>'
            : ''
      const extra = current?.story
        ? '<a target="_blank" rel="noopener" href="' +
          current.story +
          '">' +
          (current.name.startsWith('Catalina') ? 'Property map' : 'The Tech') +
          arrow + '</a> · '
        : ''
      const related = story
        ? [slug, slug === 'light-tree' ? 'See the light tree' : 'Watch the pumpkin drop']
        : {
        athenaeum: ['inside-einstein', 'Visit the Einstein Suite'],
        'beckman-institute': ['gene-pool-bench', 'Walk to the Gene Pool bench'],
        'turtle-pond': ['turtles', 'Watch the turtles'],
        'building-023': ['mudd-passage', 'Walk through the tiled pavilion'],
        'red-door': ['browne-plaza', 'View the dining terrace'],
        browne: ['browne-plaza', 'View the dining terrace'],
        'north-field': ['north-field-air', 'See the pitch and diamond'],
        'athletics-tennis': ['tennis-air', 'See the eight courts'],
        tennis: ['club-air', 'See the club courts'],
        'south-field': ['fox-track', 'See the track lanes'],
        braun: ['braun-court', 'View the entrance court'],
        catalina: ['catalina-patio', 'Visit the patio'],
        'catalina-south': ['catalina-steps', 'Climb the apartment stairs'],
        'catalina-north': ['del-mar-court', 'See the Del Mar courtyard'],
        cahill: ['cahill-entry', 'Walk to the astronomy lobby'],
        mall: ['mall-steps', 'View the terraces'],
        'bechtel-study': ['bechtel', 'Return to south entrance'],
        bechtel: ['bechtel-study', 'View private courtyard'],
        jorgensen: ['resnick', 'Visit Resnick Sustainability Center'],
        resnick: ['jorgensen', 'Visit Jorgensen Laboratory'],
        lloyd: ['light-tree', 'See the light tree'],
        dabney: ['pumpkin-drop', 'Visit the drop'],
        hall: ['light-tree', 'See the light tree'],
        'light-tree': ['pumpkin-drop', 'Pumpkin drop'],
        'pumpkin-drop': ['light-tree', 'Light tree'],
      }[slug]
      card.innerHTML = current
        ? `<article><header>${icon('pin')}<h3>${current.name}</h3><button aria-label="Dismiss">${icon('close')}</button></header>${current.code && current.grid ? '<small class="where">Building ' + current.code.replace(/^0+/, '') + ' · Grid ' + current.grid + '</small>' : ''}<p>${current.text || 'Building ' + current.code}</p>${note}${extra}${current.url ? '<a href="' + current.url + '" target="_blank" rel="noopener">Source' + arrow + '</a> · ' : ''}<a href="https://www.google.com/maps/@?api=1&map_action=map&center=${34.1377 - current.z / 110935}%2C${-118.1253 + current.x / 92240}&zoom=19&basemap=satellite" target="_blank" rel="noopener">Google Maps${arrow}</a>${slug ? ' · <a target="_blank" rel="noopener" href="#' + slug + '">Share link' + arrow + '</a>' : ''}${slug === 'tennis' || slug === 'athenaeum' ? ' · <a href="#east-campus">Flyover</a>' : ''}${related ? '<div><a class="visit" href="#' + related[0] + '">' + related[1] + arrow + '</a></div>' : ''}${cats}${replay}</article>`
        : ''
      refreshEntry()
      if (replay) traditionCard(card.querySelector('article'), play)
      if (slug === 'turtle-pond' && stop) {
        const past = document.createElement('a')
        past.href = '#throop'
        past.innerHTML = 'Compare the site in 1910, 1957 and 2026' + arrow
        card.querySelector('.tour-note').append(document.createElement('br'), past)
      }
      for (const link of card.querySelectorAll('a[href^="#"]:not([target])')) {
        link.onclick = (e) => {
          if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
          e.preventDefault()
          follow(link.hash)
        }
      }
      if (current) {
        narration = reader(card.querySelector('.tour-note'), current.name)
        if (!replay) placePreview(card.querySelector('article'), narration)
        collapsePlace()
        card.querySelector('header button').onclick = () => {
          narration?.dispose()
          narration = undefined
          card.replaceChildren()
        }
      }
    }
  }
  function clearForPlayers(groups) {
    for (const { el, x, y, w } of shown) {
      const covered = groups.some(
        (pin) =>
          Math.abs(pin.x * viewWidth - x) < w / 2 + 70 &&
          Math.abs(pin.z * viewHeight - y - 14) < 53,
      )
      el.style.visibility = covered ? 'hidden' : ''
    }
  }
  // Reuse the directory's arrival card after walking directions end.
  // Keep the visitor's spot and heading, and release it at the same 7 m limit.
  function reach(place) {
    // Relays and hunts also plan walks. Their targets have no directory
    // article and a relay stop has no walkStart for the next frame.
    if (!all.includes(place) || !walkStart(place.i,place)) return
    // The two Hall events share a viewpoint. Walking there should show
    // the chosen story without starting the display or changing the clock.
    const story = place.i === 53 || place.i === 54 ? place : undefined
    if (story !== storyArrival) last = previousView = undefined
    storyArrival = story
    arrival = place
  }
  return { go, reach, tick, openMap, lookup, follow, compactPlace, clearForPlayers, get arrival() { return arrival } }
}

// Keep the entrance available at the first tap on phones. Move
// the existing links rather than recreating them on every rotation.
let sentences
function placePreview(article, narration) {
  const lead = article.querySelector('p')
  if (Intl.Segmenter && lead.childNodes.length === 1 && lead.firstChild.nodeType === Node.TEXT_NODE) {
    sentences ??= new Intl.Segmenter('en', { granularity: 'sentence' })
    const text = lead.textContent
    const first = sentences.segment(text).containing(0)?.segment
    if (first && first.length < text.length) {
      const rest = document.createElement('span')
      rest.append(lead.firstChild.splitText(first.length))
      lead.append(rest)
    }
  }
  const enter = article.querySelector('.enterRoom')
  const story = document.createElement('div')
  story.id = 'placeStory'
  while (lead.nextSibling) story.append(lead.nextSibling)
  const actions = document.createElement('div')
  actions.className = 'placeActions'
  const toggle = document.createElement('button')
  toggle.id = 'placeDetails'
  toggle.innerHTML = 'Details' + icon('down')
  toggle.setAttribute('aria-controls', story.id)
  toggle.setAttribute('aria-expanded', 'false')
  toggle.onclick = () => {
    const open = toggle.getAttribute('aria-expanded') === 'true'
    toggle.setAttribute('aria-expanded', String(!open))
    if (open) {
      narration?.stop()
      article.scrollTop = 0
    }
  }
  actions.append(toggle)
  if (enter) actions.append(enter)
  article.append(story, actions)
}

function traditionCard(article, play) {
  article.classList.add('tradition')
  article.setAttribute('aria-label', article.querySelector('h3').textContent)
  const button = article.querySelector('#drop-again, #switch-lights')
  button.onclick = () => {
    const caption = play()
    if (caption) button.textContent = caption
  }
  const info = document.createElement('div')
  info.id = 'tradition-info'
  const about = document.createElement('button')
  about.textContent = 'Story'
  about.setAttribute('aria-controls', info.id)
  about.setAttribute('aria-expanded', 'false')
  about.onclick = () => {
    about.setAttribute('aria-expanded', String(about.getAttribute('aria-expanded') !== 'true'))
  }
  const header = article.firstElementChild
  while (header.nextSibling) info.append(header.nextSibling)
  if (button.id === 'switch-lights') {
    const source = document.createElement('a')
    source.href = 'https://lloyd.caltech.edu/lloyd/index'
    source.target = '_blank'
    source.rel = 'noopener'
    source.innerHTML = 'Lloyd photo' + arrow
    info.append(source)
  }
  article.append(button, about, info)
}
