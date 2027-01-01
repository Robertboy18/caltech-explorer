import { dialog } from '../app/ui'
import { viewer } from './view'
import './style.css'

const dates = {
  1910: [
    'Pasadena Hall',
    'An orange grove reached the back steps of the first building on this campus. Look above the three west arches. The clock had yet to arrive.',
  ],
  1957: [
    'Throop Hall',
    'The clock went up in 1941. Across the lawn, a flagpole stood south of the main walk. Choose Plan to compare the former building with the pond.',
  ],
  2026: [
    'Throop Memorial Garden',
    'The 1971 earthquake damaged the hall. It came down in 1973. Look for its clock at Kellogg and Calder’s figures on the bridge between Church and Crellin.',
  ],
}

export function openHistory(host, data, ground, compact, initialYear, onSelect) {
  host.id = 'history'
  host.innerHTML = `
    <div class="era-years" role="group" aria-label="Year">
      ${Object.keys(dates)
        .map((year) => '<button data-year="' + year + '">' + year + '</button>')
        .join('')}
    </div>
    <div class="era-stage">
      <canvas tabindex="0" aria-label="Campus model. Drag or use the arrow keys to turn. Pinch or use plus and minus to zoom. Home resets the view."></canvas>
      <span class="site-outline" hidden></span>
      <button class="era-trees" type="button">Hide trees</button>
      <div class="era-legend">N ↑ &nbsp; · &nbsp; Dashed line shows the former hall</div>
      <output>Building model…</output>
      <div class="era-scale"><button data-zoom="-1" aria-label="Zoom out">−</button><button data-zoom="1" aria-label="Zoom in">+</button></div>
      <div class="era-hint">Drag to turn</div>
    </div>
    <div class="era-views" role="group" aria-label="View">
      <button data-preset="lawn">Lawn</button>
      <button data-preset="west">West</button>
      <button data-preset="arches">Steps</button>
      <button data-preset="east">East</button>
      <button data-preset="plan">Plan</button>
    </div>
    <div class="era-caption">
      <div aria-live="polite"><h3></h3><p></p></div>
      <nav aria-label="Visit in today's simulator">
        <a href="#throop-clock">Clock</a>
        <a href="#calder-arches">Arches</a>
        <a href="#throop-rocks">Garden</a>
      </nav>
      <details>
        <summary>Estimated reconstruction · Sources</summary>
        <p>The footprint is about 62 by 22 metres. Roof, stairs and window heights follow the elevation drawing and photographs. Planting, colours and old ground levels are estimates. This model shows the site of the hall only.</p>
        <a href="https://authors.library.caltech.edu/records/edd1h-nt173" target="_blank" rel="noreferrer">Caltech’s Throop Hall · 1981 ↗</a>
        <a href="https://fpdc.caltech.edu/maps-and-facts/campus-maps-slider" target="_blank" rel="noreferrer">Facilities aerials · 1957 and 2026 ↗</a>
        <a href="https://magazine.caltech.edu/esblog/memories-of-throop" target="_blank" rel="noreferrer">Memories of Throop · 2015 ↗</a>
      </details>
    </div>`
  const buttons = host.querySelectorAll('[data-year]')
  const stage = host.querySelector('.era-stage')
  const h = host.querySelector('h3'),
    p = host.querySelector('p')
  let model
  function switchYear(year) {
    const [title, description] = dates[year]
    h.textContent = title
    p.textContent = description
    for (const button of buttons)
      button.setAttribute('aria-pressed', String(Number(button.dataset.year) === year))
    try {
      model?.select(year)
    } catch (error) {
      unavailable(error)
    }
  }
  function unavailable(error) {
    console.warn('The model could not open', error)
    model?.release()
    model = null
    stage.classList.add('unavailable')
    stage.textContent =
      'The 3D view is unavailable. Choose a year to read about the site or follow a link to visit campus.'
    host.querySelector('.era-views').hidden = true
  }
  for (const button of buttons)
    button.onclick = () => {
      switchYear(Number(button.dataset.year))
      onSelect?.(Number(button.dataset.year))
      history.replaceState(history.state, '', '#throop-' + button.dataset.year)
    }
  for (const a of host.querySelectorAll('nav a')) a.onclick = () => dialog.close()
  try {
    model = viewer(host, data, ground, compact)
  } catch (error) {
    unavailable(error)
  }
  switchYear(initialYear)
  let current=initialYear, canEdit=true
  return (year, host) => {
    if(canEdit!==host) for(const button of buttons) button.disabled=!host
    canEdit=host
    if(current!==year) switchYear(year)
    current=year
  }
}
