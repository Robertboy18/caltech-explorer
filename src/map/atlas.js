import { atlasLabels } from './mapPins'
import { friendChanges } from '../gameplay/friends'
import { tourKey, tourStops, hasVisited, visitCount, suggestedStop } from './tourProgress'
import '../gameplay/walk.css'
import { directionsPanel } from '../wayfinding/finder'
import { dragControl } from '../app/drag'
import { homes, houses } from './housing'
import { streetNumber } from '../world/catalina/catalinaPlan'
import { $, icon, modal } from '../app/ui'
import { matchNumber, searchAliases } from './directory'
import { openStories } from './campusStories'

const tourLabels = {
  '093': 'Moore Lab',
  '078': 'Keck Labs',
  '031': 'Parsons-Gates',
  '023': 'North Mudd',
  '024': 'Linde Lab',
}
const aliases = {
  0: 'millikan library',
  20: 'einstein suite parlor',
  6: 'rsc sustainability center resnick institute',
  37: 'jrg jcap earle m jorgensen',
  55: 'bechtel courtyard study spot patio glass pavilion betchel study',
  56: 'ramo auditorium',
  57: 'parking structure 3 california avenue',
  1: 'wedding cake',
  3: 'gcqpm quantum precision measurement kip thorne',
  9: 'baxter lecture hall',
  10: 'braun athletic center basketball volleyball quantum hoops',
  4: 'olive walk rotation',
  11: 'cannon flemchella',
  14: 'ricketts hovse norse',
  15: 'page y2k',
  16: 'lloyd lloyderhouse tom mannion office student activities and programs',
  17: 'ruddock grant d venerable',
  18: 'ravery',
  43: 'unaffiliated residence dorm betchel bechtel residence',
  44: 'unaffiliated dorm',
  45: 'unaffiliated dorm',
  26: 'braun swimming pools water polo diving aquatics',
  46: 'cats north catalina apartments grad housing',
  47: 'cats catalina graduate apartments central grad catalina',
  48: 'cats south catalina apartments grad housing',
  49: 'community garden',
  51: 'theater arts scene shop',
  52: 'sustainability park pergola community garden',
  53: 'lloyd lights holiday tree christmas winter',
  54: 'pumpkin drop halloween',
  12: 'ditch day dabney hovse lunar new year',
  13: 'ditch day blacker hovse olympics',
  19: 'galcit rocket',
  22: 'red door marketplace caltech store student center hameetman',
  23: 'broad cafe',
  24: 'brown cafe browne cafe dining chandler',
  25: 'fencing',
  29: 'rose bowl track scoreboard',
  33: 'cms computing mathematical sciences annenberg computer science information science',
  34: 'millikan pond curved bridge',
  7: 'tianqiao and chrissy chen neuroscience research building cnrb',
  35: 'astronomy astrophysics',
  39: 'athenaeum courts tennis club',
  40: 'css student services registrar bursar dean of students housing office writing center',
  41: 'south tennis courts athletics north field',
  42: 'sac south houses bike shop student government',
}
const groups = {
  Housing: [...homes, 55],
  Traditions: [53, 54, 4, ...houses, 2, 19, 20, 29, 49, 50, 51, 52],
  Dining: [22, 23, 24, 31, 20],
  Sports: [10, 25, 26, 28, 29, 39, 41],
  Games: [10, 11, 12, 13, 19, 29],
  Science: [6, 3, 5, 7, 8, 9, 19, 30, 33, 35, 36, 37, 38],
}
const norm = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
export function atlas(list, jump, drawMap, p, initial = 'All', nav, goal) {
  let panel,preview
  function go(i,l) {
    if(!panel?.choose(l)) jump(i,l)
  }
  const number = l => tourStops.get(tourKey(l))?.number
  const suggestion = suggestedStop()
  const next = list.find(l => suggestion && tourKey(l) === suggestion)
  let x = 25,
    z = 50,
    r = 545,
    category = initial,
    matches = list,
    hover
  modal(
    'Campus map',
    `<div id="directory"><div id="atlas"><canvas class="map" width="1500" height="1500"></canvas><div id="pins"></div><b id="north">↑ N</b><div id="scale"></div><div id="zoom"><button title="Zoom in">+</button><button title="Zoom out">−</button><button title="Fit campus">⌂</button></div></div>
 <div id="finder"><input id="search" type="search" aria-label="Find a campus location" placeholder="Find a building, café or game…"><div id="types"></div><div id="stops"></div><small>Caltech Facilities · 2026 &nbsp; <a target="_blank" rel="noopener" href="https://www.caltech.edu/documents/162/2026_Campus_Map_with_Directory.2026-07-16.pdf">Official map ↗</a></small></div></div>`,
    'map',
  )
  const map = $('.map'),
    pins = $('#pins'),
    stops = $('#stops'),
    search = $('#search')
  const fit = () => {
    if (category === 'Tour') {
      x = 40
      z = -28
      r = 364
    } else if (category === 'Housing') {
      x = -22
      z = -90
      r = 450
    } else {
      x = 25
      z = 50
      r = 545
    }
  }
  function paint() {
    // The stories view replaces the contents of this same dialog.
    if (!map.isConnected) return
    drawMap(map,preview?.marker??p,r,x,z,preview)
    paintPlaces()
    atlasLabels(map.parentElement)
  }
  function paintPlaces() {
    pins.replaceChildren()
    const w = map.clientWidth,
      boxes = []
    let span = r > 285 ? 100 : r > 116 ? 50 : r>35?20:r>12?5:2
    $('#scale').style.width = (w * span) / (2 * r) + 'px'
    $('#scale').textContent = span + ' m'
    if(preview)return
    if (
      category === 'Housing' &&
      !search.value &&
      r === 450 &&
      x === -22 &&
      z === -90
    ) {
      // Offset the names in the two dense residential clusters. Dots remain
      // at their surveyed footprints, including on narrow screens.
      const labels = [
        [0.533, 0.731],
        [0.586, 0.84],
        [0.824, 0.837],
        [0.892, 0.741],
        [0.49, 0.611],
        [0.69, 0.6],
        [0.877, 0.61],
        [0.738, 0.174],
        [0.49, 0.167],
        [0.695, 0.405],
        [0.893, 0.408],
        [0.222, 0.23],
        [0.238, 0.363],
        [0.247, 0.49],
      ]
      const c = map.getContext('2d')
      c.save()
      c.scale(map.width, map.height)
      c.lineWidth = 0.003
      homes.forEach((i, k) => {
        const l = list[i],
          [u, v] = labels[k]
        const a = 0.5 + (l.x - x) / (2 * r),
          b = 0.5 + (l.z - z) / (2 * r)
        const ink = k < 8 ? '#19374b' : k < 11 ? '#84451d' : '#006256'
        c.strokeStyle = ink
        c.beginPath()
        c.moveTo(a, b)
        c.lineTo(u, v)
        c.stroke()
        c.beginPath()
        c.arc(a, b, 0.008, 0, 2 * Math.PI)
        c.fillStyle = ink
        c.fill()
        c.strokeStyle = 'white'
        c.stroke()
        const button = document.createElement('button')
        button.className = 'house-pin'
        button.textContent = l.short
        button.title = l.name
        button.style.cssText =
          'left:' +
          u * 100 +
          '%;top:' +
          v * 100 +
          '%;background:' +
          (hover === l ? '#cd4c0e' : ink)
        button.onclick = () => go(i, l)
        pins.append(button)
      })
      c.restore()
      return
    }
    function pin(l) {
      let u = w * (0.5 + (l.x - x) / (2 * r)),
        v = w * (0.5 + (l.z - z) / (2 * r))
      if (u < 1 || v < 1 || u > w - 1 || v > w - 1) return
      const seen = category === 'Tour' && hasVisited(tourKey(l))
      const short = category === 'Tour' ? tourLabels[l.code] || l.short : l.short
      const label = seen ? '✓ ' + short : short
      let width = label.length * 6.35 + 18
      const left = Math.min(w - width - 4, Math.max(u - width / 2, 4))
      if (
        boxes.some(
          ([a, b, c]) =>
            left < a + c + 5 && left + width + 5 > a && Math.abs(v - b) < 26,
        )
      )
        return
      boxes.push([left, v, width])
      const btn = document.createElement('button')
      btn.textContent = label
      btn.title = l.name
      btn.className =
        l === hover || (category === 'Tour' && l === next)
          ? 'active'
          : groups.Dining.includes(l.i)
            ? 'food'
            : groups.Sports.includes(l.i)
              ? 'sport'
              : ''
      if (seen) btn.classList.add('walked')
      btn.style.left = left + 'px'
      btn.style.top = v + 'px'
      btn.onclick = () => go(l.i, l)
      pins.append(btn)
    }
    if (hover) pin(hover)
    if (category === 'Tour') {
      if (next && matches.includes(next)) pin(next)
      for (const l of matches) if (hasVisited(tourKey(l))) pin(l)
    }
    if (category === 'All' && !search.value) {
      for (let i of [
        1, 0, 10, 6, 43, 47, 33, 7, 22, 23, 24, 25, 3, 5, 29, 28, 4, 35, 18, 27,
        11, 20, 39, 40, 41, 19, 26, 32, 9, 8, 30, 2,
      ])
        pin(list[i])
      if (r < 300) matches.forEach(pin)
    } else matches.forEach(pin)
  }
  function filter() {
    const q = norm(search.value)
    matches = list.filter(
      (l) =>
        (category === 'All' ||
          (category === 'Tour' ? number(l) : groups[category].includes(l.i)) ||
          (category === 'Housing' && l.cat) ||
          (category === 'Traditions' && l.code === '047')) &&
        (streetNumber(l.code)===Number(q) || (matchNumber(q, l.code) ??
          norm(
            [
              l.name,
              l.short,
              l.indexName || '',
              l.code,
              searchAliases(l.code),
              aliases[l.i] || '',
              houses.includes(l.i)
                ? 'undergraduate house interhouse rotation'
                : '',
              homes.includes(l.i) ? 'housing' : '',
              l.cat ? 'graduate apartments' : '',
              [46, 47, 48].includes(l.i) ? 'catalina ' + l.code : '',
            ].join(' '),
          ).includes(q))),
    )
    if (category === 'Tour') matches.sort((a, b) => number(a) - number(b))
    else if (category !== 'All')
      matches.sort(
        (a, b) =>
          (groups[category].indexOf(a.i) + 1 || 100) -
            (groups[category].indexOf(b.i) + 1 || 100) || a.code - b.code,
      )
    stops.replaceChildren()
    if (category === 'Traditions' && !q) {
      const link = document.createElement('a')
      link.href = '#stories'
      link.textContent = 'Caltech stories & traditions →'
      link.className = 'storyLink'
      link.onclick = (event) => {
        event.preventDefault()
        observer.disconnect()
        openStories()
      }
      stops.append(link)
    }
    hover = null
    if (category === 'Tour' && matches.length) {
      const summary = document.createElement('h4')
      summary.textContent = visitCount() + ' of ' + tourStops.size + ' visited · ' +
        (next ? 'Explore in any order' : 'Walk complete')
      stops.append(summary)
    }
    if (!matches.length)
      stops.textContent = 'No matches. Try a different name or category.'
    for (const l of matches) {
      if (category === 'Housing' && !q) {
        const title =
          {
            11: 'Undergraduate Houses',
            43: 'Unaffiliated residences',
            46: 'Catalina graduate housing',
          }[l.i] || (l.code === '100' ? 'Catalina apartment buildings' : '')
        if (title) {
          const node = document.createElement('h4')
          node.textContent = title
          stops.append(node)
        }
      }
      let a = document.createElement('button')
      a.innerHTML = '<b></b><span></span>' + icon('arrow')
      a.querySelector('b').textContent = l.code || '•'
      a.querySelector('span').textContent = l.name
      if (category === 'Tour') {
        const seen = hasVisited(tourKey(l))
        a.querySelector('b').textContent = (seen ? '✓ ' : '') + number(l)
        if (seen) a.classList.add('walked')
        if (l === next) {
          const suggestion = document.createElement('small')
          suggestion.textContent = 'Suggested'
          a.querySelector('span').prepend(suggestion)
          a.classList.add('suggested')
        }
      }
      a.onclick = () => go(l.i, l)
      a.onmouseenter = () => {
        hover = l
        paint()
      }
      stops.append(a)
    }
    stops.scrollTop = 0
    if (q && matches.length) {
      const xs = matches.map((o) => o.x),
        zs = matches.map((o) => o.z)
      x = (Math.min(...xs) + Math.max(...xs)) / 2
      z = (Math.min(...zs) + Math.max(...zs)) / 2
      r = Math.max(
        matches.length === 1 ? 112 : 135,
        0.62 * (Math.max(...xs) - Math.min(...xs)),
        0.62 * (Math.max(...zs) - Math.min(...zs)),
      )
    } else fit()
    paint()
  }
  for (const group of ['All', 'Tour', ...Object.keys(groups)]) {
    const b = document.createElement('button')
    b.textContent = group
    b.onclick = () => {
      category = group
      search.value = ''
      $('#types .selected')?.classList.remove('selected')
      b.classList.add('selected')
      filter()
    }
    if (group === category) b.classList.add('selected')
    $('#types').append(b)
  }
  function zoom(scale, u = 0, v = 0) {
    let R = Math.max(preview?.indoor?4:preview?18:55, Math.min(preview?.indoor?32:preview?820:560, r * scale))
    x += u * (r - R)
    z += v * (r - R)
    r = R
    paint()
  }
  document.querySelectorAll('#zoom button').forEach(
    (b, i) =>
      (b.onclick = () => {
        if (i === 2) {
          if(preview)return frameTrip(preview)
          fit()
          paint()
        } else zoom(i ? 1.45 : 0.69)
      }),
  )
  map.onwheel = (e) => {
    e.preventDefault()
    zoom(
      e.deltaY > 0 ? 1.19 : 0.84,
      (2 * e.offsetX) / map.clientWidth - 1,
      (2 * e.offsetY) / map.clientHeight - 1,
    )
  }
  dragControl(map, (event, dx, dy) => {
    x = Math.max(-455, Math.min(455, x - (dx * 2 * r) / map.clientWidth))
    z = Math.max(-500, Math.min(550, z - (dy * 2 * r) / map.clientWidth))
    paint()
  })
  search.oninput = filter
  search.onkeydown = (e) => {
    if (e.key === 'Enter') stops.querySelector('button')?.click()
  }
  const observer = new ResizeObserver(paint)
  observer.observe(map)
  map.addEventListener('parkingchange', paint)
  friendChanges.addEventListener('change', paint)
  const sheet = map.closest('dialog')
  sheet.addEventListener('close', () => {
    observer.disconnect()
    map.removeEventListener('parkingchange', paint)
    friendChanges.removeEventListener('change', paint)
    // The closed dialog keeps the canvas, so free its pixels. This event
    // is queued, so leave a dialog that has already reopened alone.
    if (!sheet.open) map.width = map.height = 1
  }, { once: true })
  function frameTrip(trip) {
    preview=trip
    if(trip){
      const all=[...trip.line,...(trip.finish??[])]
      const bounds=axis=>{
        const v=all.map(p=>p[axis])
        return [Math.min(...v),Math.max(...v)]
      }
      const [a,b]=bounds(0), [u,v]=bounds(1)
      x=(a+b)/2
      z=(u+v)/2
      r=Math.max(trip.indoor?6:26,.68*Math.max(b-a,v-u))
      $('#north').textContent=trip.indoor?'Indoor · schematic':'↑ N'
      paint()
    }else{
      $('#north').textContent='↑ N'
      filter()
    }
  }
  filter()
  if(nav)panel=directionsPanel($('#finder'),nav,frameTrip,{ goal, list, jump })
}
