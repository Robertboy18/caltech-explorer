import { stops } from './routes'
import { atlas, directory } from './atlas'
import * as T from 'three'
import { $, icon, dialog } from './ui'
export function tour(
  points,
  ground,
  p,
  setMode,
  drawMap,
  buildings,
  select,
  play,
) {
  const all = directory(points, buildings)
  let arrival
  const dest = new T.Vector3()
  function go(i, l = all[i]) {
    select(i)
    arrival = l
    dialog.close()
    setMode(0)
    ;[p.x, p.z] = l.walk
    p.pitch =
      i === 1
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
      18: [183, -273],
      20: [321, 121],
      54: [-64.8, 102.1],
      39: [311, 10],
      40: [246.36, -93.15],
      41: [-24, 264],
      33: [128, -217],
      6: [-180, -79],
      7: [-164, -276],
      16: [228, 83.9],
      22: [132.6, 27.3],
      23: [-132.65, -224],
      24: [176, -7.5],
    }[i] || [l.x, l.z]
    if (i === 53 || i === 54) p.pitch = 0.29
    if (i === 46 || i === 47 || i === 48) p.pitch = 0.13
    if (i === 42) p.pitch = 0.225
    if (i === 40) p.pitch = 0.21
    if (i === 39 || i === 41) p.pitch = -0.095
    if (i === 20) p.pitch = 0.13
    if (i === 34) p.pitch = -0.102
    if (i === 33 || i === 7 || i === 6) p.pitch = 0.21
    p.yaw = Math.atan2(target[0] - p.x, p.z - target[1])
  }
  const chips = all.map((l, i) => {
    let a = document.createElement('button')
    a.textContent = l.name
    a.onclick = () => go(i, l)
    $('#labels').appendChild(a)
    return a
  })
  function openMap(group) {
    atlas(all, go, drawMap, p, group)
  }
  let last
  function tick(cam, labels, mode, hide) {
    cam.updateMatrixWorld()
    let boxes = [],
      closest = Infinity,
      current
    if (arrival && Math.hypot(p.x - arrival.walk[0], p.z - arrival.walk[1]) > 7)
      arrival = null
    const catsView = mode === 1 && p.x < -395 && p.z < -80 && p.z > -340
    all.forEach((l, i) => {
      if (i === 53 || i === 54) {
        chips[i].hidden = true
        return
      }
      let d = Math.hypot(p.x - l.x, p.z - l.z),
        el = chips[i],
        title =
          i >= 46 && i <= 48
            ? l.name.split(' ·')[0]
            : l.name.length > 34
              ? l.short
              : l.name
      if (
        i < points.length &&
        mode !== 1 &&
        d < closest &&
        Math.min(d, Math.hypot(p.x - l.walk[0], p.z - l.walk[1]) + 9) <
          (l.h > 10 ? 42 : 27)
      ) {
        closest = d
        current = l
      }
      el.hidden = true
      if (
        !labels ||
        (catsView && (i < 46 || i > 48) && i !== 52) ||
        (mode === 0 && arrival && i === 42) ||
        (arrival && mode === 0 && (l.cat || arrival.i >= 53)) ||
        (mode === 1 && l.cat && d > 158) ||
        arrival?.name === l.name ||
        hide ||
        d > (mode === 1 ? 412 : 60) ||
        boxes.length >= (innerWidth < 700 ? 2 : 4) ||
        d < 22
      )
        return
      dest.set(l.x, ground(l.x, l.z) + l.h, l.z).project(cam)
      let x = ((1 + dest.x) * innerWidth) / 2,
        y = ((1 - dest.y) * innerHeight) / 2 - 44,
        w = title.length * 7 + (mode === 1 ? 95 : 40)
      if (
        dest.z > 1 ||
        dest.z < 0 ||
        x < w / 2 + 14 ||
        x > innerWidth - 14 - w / 2 ||
        y < (mode === 1 && innerWidth > 700 ? 84 : 108) ||
        y > innerHeight - 160 ||
        (Math.abs(x - innerWidth / 2) < 120 && y > innerHeight * 0.54) ||
        boxes.some(
          (b) =>
            Math.abs(b.x - x) < (b.w + w) / 2 + 12 && Math.abs(b.y - y) < 76,
        )
      )
        return
      const text = title + (mode === 1 ? ' · ' + Math.round(d) + ' m' : '')
      if (el.textContent !== text) el.textContent = text
      boxes.push({ x, y, w })
      el.hidden = false
      el.style.transform =
        'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)'
    })
    if (arrival && mode === 0) current = arrival
    if (hide) current = null
    if (current !== last) {
      last = current
      const slug = stops[current?.i ?? points.indexOf(current)]
      const cats = slug?.startsWith('catalina')
        ? ' · <a href="#catalina-air">Flyover</a>'
        : ''
      const replay =
        slug === 'pumpkin-drop'
          ? '<button class="visit" id="drop-again">Drop another pumpkin</button>'
          : ''
      const extra = current?.story
        ? '<a target="_blank" rel="noopener" href="' +
          current.story +
          '">' +
          (current.name.startsWith('Catalina') ? 'Property map' : 'The Tech') +
          ' ↗</a> · '
        : ''
      const related = {
        lloyd: ['light-tree', 'See the light tree'],
        dabney: ['pumpkin-drop', 'Visit the drop'],
        hall: ['light-tree', 'See the light tree'],
        'light-tree': ['pumpkin-drop', 'Pumpkin drop'],
        'pumpkin-drop': ['light-tree', 'Light tree'],
      }[slug]
      $('#card').innerHTML = current
        ? `<article><header>${icon('pin')}<h3>${current.name}</h3><button aria-label="Dismiss">${icon('close')}</button></header><p>${current.text || 'Building ' + current.code}</p>${extra}${current.url ? '<a href="' + current.url + '" target="_blank" rel="noopener">Source ↗</a> · ' : ''}<a href="https://www.google.com/maps/@?api=1&map_action=map&center=${34.1377 - current.z / 110935}%2C${-118.1253 + current.x / 92240}&zoom=19&basemap=satellite" target="_blank" rel="noopener">Google Maps ↗</a>${slug ? ' · <a target="_blank" rel="noopener" href="#' + slug + '">Share link ↗</a>' : ''}${slug === 'tennis' || slug === 'athenaeum' ? ' · <a href="#east-campus">Flyover</a>' : ''}${related ? '<div><a class="visit" href="#' + related[0] + '">' + related[1] + ' →</a></div>' : ''}${cats}${replay}</article>`
        : ''
      if (replay) $('#drop-again').onclick = play
      if (related)
        $('#card a.visit').onclick = (e) => {
          if (location.hash === '#' + related[0]) {
            e.preventDefault()
            go(stops.indexOf(related[0]))
          }
        }
      if (current) $('#card button').onclick = () => ($('#card').innerHTML = '')
    }
  }
  return { go, tick, openMap }
}
