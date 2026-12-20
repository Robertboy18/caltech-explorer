import galleries from './interiorPhotos.json'
import { latLon } from './report'
import { photoKey, roomEvidence } from './photoCatalog'
import { modal, $ } from './ui'

function comparisonLinks({ x, z, walk, code }) {
  const center = latLon(x, z).map((v) => v.toFixed(6))
  // Use the simulated arrival, facing the building. At Resnick, Wilson
  // has street photography whereas the lawn pin can snap to another road.
  const [u, v] = code === '019' ? [-249, -100] : (walk ?? [x, z])
  const viewpoint = latLon(u, v).map((n) => n.toFixed(6))
  const heading = Math.round(((Math.atan2(x - u, v - z) * 180) / Math.PI + 360) % 360) % 360
  const maps = 'https://www.google.com/maps/@?api=1&map_action='
  return [
    ['Google Earth', 'https://earth.google.com/web/@' + center.join(',') + ',240a,330d,35y,0h,32t,0r'],
    ['Satellite', maps + 'map&center=' + center.join('%2C') + '&zoom=19&basemap=satellite'],
    ['Street map', maps + 'map&center=' + center.join('%2C') + '&zoom=18&basemap=roadmap'],
    ['Street View', maps + 'pano&viewpoint=' + viewpoint.join('%2C') + '&heading=' + heading],
  ]
}

function element(parent, tag, label) {
  const node = document.createElement(tag)
  if (label) node.textContent = label
  parent.append(node)
  return node
}

function external(parent, title, url) {
  const link = element(parent, 'a', title)
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.href = url
  return link
}

export function compare(item, place, back) {
  const groups = galleries[photoKey(item)] ?? []
  modal('Compare views', '<section id="comparison"></section>', 'camera')
  const root = $('#comparison')
  if (back) element(root, 'button', '← Campus reconstruction').onclick = back
  element(root, 'h3', item.name)
  if (groups.length) {
    const status = roomEvidence(item)
    const note =
      status === 'Representative room'
        ? 'These views show the building. The simulated room uses a shared layout.'
        : 'Dimensions and furnishings are estimates. Simulated entry does not imply public access.'
    element(root, 'p', status + '. ' + note)
  }
  if (place) {
    const nav = element(root, 'nav')
    nav.setAttribute('aria-label', 'Map views')
    for (const [title, url] of comparisonLinks(place)) external(nav, title + ' ↗', url)
    element(
      root,
      'small',
      'Google imagery may predate construction. Street View opens the nearest available panorama.',
    )
  }
  for (const { subject, credit, photos, source } of groups) {
    const row = element(root, 'section')
    element(row, 'strong', subject)
    external(row, credit + ' ↗', source)
    const list = element(row, 'div')
    photos.forEach((url, i) => {
      external(list, 'View ' + (i + 1) + ' ↗', url).setAttribute(
        'aria-label',
        subject + ' · photo ' + (i + 1) + ' (opens in a new tab)',
      )
    })
  }
}
