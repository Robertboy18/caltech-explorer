import { $, icon, modal } from './ui'
import { occupied } from './geo'

const names = [
  'Caltech Hall',
  'Beckman Auditorium',
  'Turtle Pond',
  'Ginsburg',
  'Olive Walk',
  'AWS Quantum',
  'Resnick',
  'Chen',
  'Gates–Thomas',
  'Baxter',
  'Braun Gym',
  'Fleming',
  'Dabney',
  'Blacker',
  'Ricketts',
  'Page',
  'Lloyd',
  'Venerable',
  'Avery',
  'Guggenheim',
  'Athenaeum',
  'Linde',
  'Red Door',
  'Broad Café',
  'Browne Dining',
  'Brown Gym',
  'Pools',
  'Beckman Mall',
  'North Field',
  'South Field',
  'Broad',
  'Avery Dining',
  'Innovation',
  'Annenberg · CMS',
  'Pool bridge',
  'Cahill',
  'Schlinger',
  'Jorgensen',
  'Beckman Institute',
  'Athenaeum tennis',
  'Student Services',
  'Athletics tennis',
  'Student Activities',
]
const aliases = {
  0: 'millikan library',
  1: 'wedding cake',
  3: 'gcqpm quantum precision measurement kip thorne',
  9: 'ramo auditorium',
  10: 'braun athletic center basketball volleyball quantum hoops',
  11: 'cannon',
  12: 'ditch day',
  13: 'ditch day',
  19: 'galcit rocket',
  22: 'red door marketplace caltech store student center hameetman',
  23: 'broad cafe',
  24: 'brown cafe browne cafe dining chandler',
  25: 'fencing',
  29: 'rose bowl track scoreboard',
  33: 'cms computing mathematical sciences annenberg computer science information science',
  34: 'millikan pond curved bridge',
  7: 'chen neuroscience research building',
  35: 'astronomy astrophysics',
  39: 'athenaeum courts tennis club',
  40: 'css student services registrar bursar dean of students housing office writing center',
  41: 'south tennis courts athletics north field',
  42: 'sac south houses bike shop student government',
}
const codes = [
  '032',
  '091',
  '',
  '036',
  '',
  '143',
  '019',
  '018',
  '044',
  '077',
  '003',
  '057',
  '058',
  '060',
  '059',
  '053',
  '054',
  '055',
  '099',
  '045',
  '061',
  '037',
  '051',
  '096C',
  '052',
  '001',
  '',
  '',
  '',
  '',
  '096',
  '',
  '010',
  '016',
  '',
  '017',
  '020',
  '080',
  '074',
  '',
  '086',
  '',
  '057B',
]
const groups = {
  Dining: [22, 23, 24, 31, 20],
  Sports: [10, 25, 26, 28, 29, 39, 41],
  Games: [10, 11, 12, 13, 19, 29],
  Science: [3, 5, 6, 7, 8, 9, 19, 30, 33, 35, 36, 37, 38],
}
const norm = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
export function directory(points, buildings) {
  const list = points.map((l, i) => ({
    ...l,
    i,
    code: codes[i],
    short: names[i],
  }))
  const seen = new Set()
  for (const b of buildings) {
    if (!b.code || !b.name || codes.includes(b.code) || seen.has(b.name))
      continue
    seen.add(b.name)
    const [a, t, c, d] = b.bounds,
      x = (a + c) / 2,
      z = (t + d) / 2
    let walk
    for (let r = 7; !walk && r < 110; r += 2) {
      for (let j = 0; j < 16; j++) {
        let u = x + Math.sin((j * Math.PI) / 8) * r,
          v = z + Math.cos((j * Math.PI) / 8) * r
        if (
          ![
            [0, 0],
            [2, 0],
            [-2, 0],
            [0, 2],
            [0, -2],
          ].some(([dx, dz]) => occupied(buildings, u + dx, v + dz))
        ) {
          walk = [u, v]
          break
        }
      }
    }
    if (walk)
      list.push({
        x,
        z,
        h: b.h,
        walk,
        name: b.name,
        code: b.code,
        short: b.name.split(' | ')[0].slice(0, 21),
      })
  }
  return list
}
export function atlas(list, go, drawMap, p) {
  let x = 25,
    z = 50,
    r = 545,
    category = 'All',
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
    x = 25
    z = 50
    r = 545
  }
  function paint() {
    drawMap(map, p, r, x, z)
    pins.replaceChildren()
    const w = map.clientWidth,
      boxes = []
    let span = r > 285 ? 100 : r > 116 ? 50 : 20
    $('#scale').style.width = (w * span) / (2 * r) + 'px'
    $('#scale').textContent = span + ' m'
    function pin(l) {
      let u = w * (0.5 + (l.x - x) / (2 * r)),
        v = w * (0.5 + (l.z - z) / (2 * r))
      if (u < 1 || v < 1 || u > w - 1 || v > w - 1) return
      let width = l.short.length * 6.35 + 18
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
      btn.textContent = l.short
      btn.title = l.name
      btn.className =
        l === hover
          ? 'active'
          : groups.Dining.includes(l.i)
            ? 'food'
            : groups.Sports.includes(l.i)
              ? 'sport'
              : ''
      btn.style.left = left + 'px'
      btn.style.top = v + 'px'
      btn.onclick = () => go(l.i, l)
      pins.append(btn)
    }
    if (hover) pin(hover)
    if (category === 'All' && !search.value) {
      for (let i of [
        1, 0, 10, 33, 7, 22, 23, 24, 25, 3, 5, 29, 28, 4, 35, 6, 18, 27, 11, 20,
        39, 40, 41, 19, 26, 32, 9, 8, 30, 2,
      ])
        pin(list[i])
      if (r < 300) matches.forEach(pin)
    } else matches.forEach(pin)
  }
  function filter() {
    const q = norm(search.value)
    matches = list.filter(
      (l) =>
        (category === 'All' || groups[category].includes(l.i)) &&
        norm([l.name, l.short, l.code, aliases[l.i] || ''].join(' ')).includes(
          q,
        ),
    )
    stops.replaceChildren()
    hover = null
    if (!matches.length)
      stops.textContent = 'No matches. Try a different name or category.'
    for (const l of matches) {
      let a = document.createElement('button')
      a.innerHTML = '<b></b><span></span>' + icon('arrow')
      a.querySelector('b').textContent = l.code || '•'
      a.querySelector('span').textContent = l.name
      a.onclick = () => go(l.i, l)
      a.onmouseenter = () => {
        hover = l
        paint()
      }
      stops.append(a)
    }
    stops.scrollTop = 0
    if (q && matches.length) {
      x = matches[0].x
      z = matches[0].z
      r = matches.length < 6 ? 145 : 345
    } else fit()
    paint()
  }
  for (const group of ['All', ...Object.keys(groups)]) {
    const b = document.createElement('button')
    b.textContent = group
    b.onclick = () => {
      category = group
      search.value = ''
      $('#types .selected')?.classList.remove('selected')
      b.classList.add('selected')
      filter()
    }
    if (group === 'All') b.classList.add('selected')
    $('#types').append(b)
  }
  function zoom(scale, u = 0, v = 0) {
    let R = Math.max(55, Math.min(560, r * scale))
    x += u * (r - R)
    z += v * (r - R)
    r = R
    paint()
  }
  document.querySelectorAll('#zoom button').forEach(
    (b, i) =>
      (b.onclick = () => {
        if (i === 2) {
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
  map.onpointerdown = (e) => map.setPointerCapture(e.pointerId)
  map.onpointermove = (e) => {
    if (map.hasPointerCapture(e.pointerId)) {
      x = Math.max(
        -455,
        Math.min(455, x - (e.movementX * 2 * r) / map.clientWidth),
      )
      z = Math.max(
        -500,
        Math.min(550, z - (e.movementY * 2 * r) / map.clientWidth),
      )
      paint()
    }
  }
  search.oninput = filter
  search.onkeydown = (e) => {
    if (e.key === 'Enter') stops.querySelector('button')?.click()
  }
  const observer = new ResizeObserver(paint)
  observer.observe(map)
  map
    .closest('dialog')
    .addEventListener('close', () => observer.disconnect(), { once: true })
  filter()
}
