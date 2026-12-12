import * as T from 'three'
import { $, icon, dialog, modal } from './ui'
export function tour(points, ground, p, setMode, drawMap) {
  const dest = new T.Vector3()
  function go(i) {
    let l = points[i]
    dialog.close()
    setMode(0)
    ;[p.x, p.z] = l.walk
    p.pitch = i === 3 ? 0.276 : l.h > 6 ? 0.17 : -0.13
    p.yaw = Math.atan2(l.x - p.x, p.z - l.z)
  }
  const chips = points.map((l, i) => {
    let a = document.createElement('button')
    a.textContent = l.name
    a.onclick = () => go(i)
    $('#labels').appendChild(a)
    return a
  })
  function openMap() {
    modal(
      'Campus map',
      '<div id="atlas"><canvas class="map" width="900" height="900"></canvas></div><p>North is up. Select a stop to walk there.</p><div id="stops"></div>',
      'map',
    )
    drawMap($('.map'), p, 580, 0, 0)
    points.forEach(({ name, x, z }, i) => {
      let b = document.createElement('button')
      b.textContent = i + 1
      b.style.left = 50 + x / 11.6 + '%'
      b.style.top = 50 + z / 11.6 + '%'
      b.title = name
      $('#atlas').append(b)
      b.onclick = () => go(i)
      let a = document.createElement('button')
      a.innerHTML = '<b>' + (i + 1) + '</b>' + name + icon('arrow')
      a.onclick = b.onclick
      $('#stops').append(a)
    })
  }
  let last
  function tick(cam, labels, mode, hide) {
    cam.updateMatrixWorld()
    let boxes = [],
      closest = Infinity,
      current
    points.forEach((l, i) => {
      let d = Math.hypot(p.x - l.x, p.z - l.z),
        el = chips[i]
      if (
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
        hide ||
        d > (mode === 1 ? 365 : 85) ||
        boxes.length >= (innerWidth < 700 ? 2 : 4) ||
        d < 22
      )
        return
      dest.set(l.x, ground(l.x, l.z) + l.h, l.z).project(cam)
      let x = ((1 + dest.x) * innerWidth) / 2,
        y = ((1 - dest.y) * innerHeight) / 2 - 44,
        w = l.name.length * 7 + 40
      if (
        dest.z > 1 ||
        dest.z < 0 ||
        x < w / 2 + 14 ||
        x > innerWidth - 14 - w / 2 ||
        y < 108 ||
        y > innerHeight - 160 ||
        (Math.abs(x - innerWidth / 2) < 120 && y > innerHeight * 0.48) ||
        boxes.some(
          (b) =>
            Math.abs(b.x - x) < (b.w + w) / 2 + 12 && Math.abs(b.y - y) < 76,
        )
      )
        return
      boxes.push({ x, y, w })
      el.hidden = false
      el.style.transform =
        'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)'
    })
    if (hide) current = null
    if (current !== last) {
      last = current
      $('#card').innerHTML = current
        ? `<article><header>${icon('pin')}<h3>${current.name}</h3><button aria-label="Dismiss">${icon('close')}</button></header><p>${current.text}</p><a href="${current.url}" target="_blank" rel="noopener">Source ↗</a></article>`
        : ''
      if (current) $('#card button').onclick = () => ($('#card').innerHTML = '')
    }
  }
  return { go, tick, openMap }
}
