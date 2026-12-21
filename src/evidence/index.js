import { $, modal, dialog, icon } from '../ui'
import { roomKey } from '../roomKey'
import { modelIndex, matchRecords, filters } from './records'
import { surveyMap } from './map'
import './style.css'

function add(node, tag, label) {
  const el = document.createElement(tag)
  el.textContent = label
  node.appendChild(el)
  return el
}

export function reconstruction(data, rooms, enter, initial) {
  const { records, summary } = modelIndex(data.survey, rooms)
  let query = '',
    filter = 'all',
    list = records
  function catalog(active) {
    modal(
      'Campus reconstruction',
      `
      <div id="evidence">
        <aside>
          <canvas aria-label="Campus building footprints. The same buildings are listed by name." id="coverage-map"></canvas>
          <div class="model-key"><span>Exteriors</span><span>Interiors</span></div>
        </aside>
        <section>
          <div class="coverage-totals">
           <div><b>${summary.buildings}</b>Footprints</div>
           <div><b>${summary.returns}</b>Roof samples</div>
           <div><b>${summary.rooms}</b>Interiors</div>
          </div>
          <button id="coverage-toggle" aria-expanded="false" aria-controls="coverage-map">Show map</button>
          <div id="coverage-search">
            <input type="search" aria-label="Search campus models" placeholder="Building, room or map number" id="coverage-query">
            <div><select id="coverage-filter" aria-label="Filter campus models"></select><output for="coverage-query coverage-filter" id="coverage-matches"></output></div>
          </div>
          <section id="coverage-results" aria-label="Campus footprints"></section>
          <section id="coverage-detail" hidden></section>
          <details id="coverage-about"><summary>How to read the survey</summary>
            <p>The model has ${summary.codes} campus numbers. One number can cover several buildings. The interior count covers individually modeled rooms. Simulated entry does not imply public access.</p>
            <p>Both heights start at the modeled base. The survey uses the most common laser return over the footprint. Trees, equipment, separate roofs and later construction can move that number. Model heights exclude some added roof details.</p>
          </details>
        </section>
      </div>`,
      'pin',
    )
    const input = $('#coverage-query'),
      results = $('#coverage-results'),
      detail = $('#coverage-detail')
    const search = $('#coverage-search'),
      dropdown = $('#coverage-filter'),
      count = $('#coverage-matches')
    const toggle = $('#coverage-toggle')
    const panel = $('#evidence')
    const about = $('#coverage-about')
    const paint = surveyMap($('#coverage-map'), data, records, select)
    const mapOpen = (value) => {
      panel.classList.toggle('map-open', value)
      toggle.setAttribute('aria-expanded', String(value))
      toggle.textContent = value ? 'Hide map' : 'Show map'
    }
    toggle.onclick = () => mapOpen(!panel.classList.contains('map-open'))
    for (const [value, [label]] of Object.entries(filters)) dropdown.add(new Option(label, value))
    input.value = query
    dropdown.value = filter

    function render() {
      query = input.value
      filter = dropdown.value
      list = matchRecords(records, query, filter)
      results.replaceChildren()
      count.value = list.length + ' / ' + summary.buildings
      if (!list.length) add(results, 'p', 'No matching footprints. Try a different name or filter.')
      for (const row of list) {
        const button = document.createElement('button')
        button.className = 'evidence-record'
        button.dataset.id = row.raw
        add(button, 'span', row.code)
        const text = add(button, 'div', row.name)
        const info = ['Footprint ' + row.raw, row.peak ? 'Roof sample' : 'Estimated height']
        if (row.rooms.length) info.push(row.rooms.length === 1 ? 'Interior' : 'Interiors')
        add(text, 'small', info.join(' · '))
        add(button, 'span', '›')
        button.onclick = () => select(row)
        results.append(button)
      }
      results.scrollTop = 0
      paint(list)
    }

    function select(row) {
      paint(list, row)
      mapOpen(false)
      about.open = false
      search.hidden = results.hidden = true
      detail.hidden = false
      detail.replaceChildren()
      const back = add(detail, 'button', '← Buildings')
      back.id = 'coverage-back'
      back.onclick = () => {
        search.hidden = results.hidden = false
        detail.hidden = true
        paint(list)
        dialog.scrollTop = 0
        const hit = results.querySelector('[data-id="' + row.raw + '"]')
        hit?.focus({ preventScroll: true })
        hit?.scrollIntoView({ block: 'nearest' })
      }
      const heading = add(detail, 'h3', row.name)
      add(heading, 'small', 'Map ' + row.code + ' · Footprint ' + row.raw)
      add(detail, 'p', row.note)
      const stats = add(detail, 'dl', '')
      for (const [label, value] of [
        ['Model height', row.model + ' m'],
        ['USGS roof sample', row.peak ? row.peak + ' m' : 'Unavailable'],
      ]) {
        add(stats, 'dt', label)
        add(stats, 'dd', value)
      }
      const visit = add(detail, 'button', 'View exterior')
      visit.id = 'view-footprint'
      visit.prepend(iconNode('fly'))
      visit.onclick = () => {
        dialog.close()
        if (location.hash === row.view) window.dispatchEvent(new HashChangeEvent('hashchange'))
        else location.hash = row.view
      }
      for (const room of row.rooms) {
        const group = add(detail, 'section', '')
        const key = roomKey(room)
        add(group, 'b', key === '051' ? 'Red Door Café' : key === 'ramo' ? room.name : room.type)
        add(group, 'small', 'Estimated dimensions')
        const join = add(group, 'button', 'Enter')
        join.onclick = () => enter(room)
      }
      back.focus({ preventScroll: true })
      dialog.scrollTop = 0
    }
    input.oninput = render
    dropdown.onchange = render
    render()
    if (active) select(active)
    else if (matchMedia('(pointer:fine)').matches) input.focus()
  }
  catalog(records.find((r) => initial === r.code || initial === r.code + '-' + r.raw))
}

function iconNode(name) {
  const node = document.createElement('span')
  node.innerHTML = icon(name)
  return node.firstChild
}
