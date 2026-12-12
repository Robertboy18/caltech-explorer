import { homes, houses, cluster } from './housing'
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
  'Bechtel',
  'Braun',
  'Marks',
  'Cats North',
  'Cats Central',
  'Cats South',
  'Avery Garden',
  'Music House',
  'TACIT',
  'Cats Garden',
  'Lloyd lights',
  'Pumpkin drop',
]
const aliases = {
  0: 'millikan library',
  1: 'wedding cake',
  3: 'gcqpm quantum precision measurement kip thorne',
  9: 'ramo auditorium',
  10: 'braun athletic center basketball volleyball quantum hoops',
  4: 'olive walk rotation',
  11: 'cannon flemchella',
  14: 'ricketts hovse norse',
  15: 'page y2k',
  16: 'lloyd lloyderhouse',
  17: 'ruddock grant d venerable',
  18: 'ravery',
  43: 'unaffiliated residence dorm',
  44: 'unaffiliated dorm',
  45: 'unaffiliated dorm',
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
  '014',
  '088',
  '089',
  '116',
  '111',
  '106',
  '',
  '070',
  '067',
  '',
  '',
  '',
]
const groups = {
  Housing: homes,
  Traditions: [53, 54, 4, ...houses, 29, 49, 50, 51, 52],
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
    const code = b.cat ? String(b.cat) : b.code
    const name = b.cat ? 'Catalina ' + code + ' · ' + cluster(b.cat) : b.name
    if (!code || !name || codes.includes(code) || seen.has(name)) continue
    seen.add(name)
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
        name,
        code,
        cat: !!b.cat,
        ...(b.cat
          ? {
              text:
                'Part of Catalina ' +
                cluster(b.cat) +
                '. Caltech numbers the graduate housing complex from 100 to 120.',
              url: 'https://www.caltech.edu/documents/162/2026_Campus_Map_with_Directory.2026-07-16.pdf',
            }
          : {}),
        short: name.split(' | ')[0].slice(0, 21),
      })
  }
  return list
}
export function atlas(list, go, drawMap, p, initial = 'All') {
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
    if (category === 'Housing') {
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
    drawMap(map, p, r, x, z)
    pins.replaceChildren()
    const w = map.clientWidth,
      boxes = []
    let span = r > 285 ? 100 : r > 116 ? 50 : 20
    $('#scale').style.width = (w * span) / (2 * r) + 'px'
    $('#scale').textContent = span + ' m'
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
        1, 0, 10, 47, 33, 7, 22, 23, 24, 25, 3, 5, 29, 28, 4, 35, 6, 18, 27, 11,
        20, 39, 40, 41, 19, 26, 32, 9, 8, 30, 2,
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
          groups[category].includes(l.i) ||
          (category === 'Housing' && l.cat)) &&
        norm(
          [
            l.name,
            l.short,
            l.code,
            aliases[l.i] || '',
            houses.includes(l.i)
              ? 'undergraduate house interhouse rotation'
              : '',
            homes.includes(l.i) ? 'housing' : '',
            l.cat ? 'graduate apartments' : '',
            [46, 47, 48].includes(l.i) ? 'catalina ' + l.code : '',
          ].join(' '),
        ).includes(q),
    )
    if (category !== 'All')
      matches.sort(
        (a, b) =>
          (groups[category].indexOf(a.i) + 1 || 100) -
            (groups[category].indexOf(b.i) + 1 || 100) || a.code - b.code,
      )
    stops.replaceChildren()
    hover = null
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
    if (group === category) b.classList.add('selected')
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
