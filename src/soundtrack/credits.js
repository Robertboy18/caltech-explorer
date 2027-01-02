import { modal } from '../app/ui'
import { recordings } from './tracks'

const licences = {
  CC0: 'https://creativecommons.org/publicdomain/zero/1.0/',
  'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/',
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
}
const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`

// Every value here comes from the catalogue in this repository.
const entry = (t) => t.studio ? `<li><b>${t.title}</b> · Caltech World<br><small>Original AI-assisted score</small></li>` :
  `<li><b>${link(t.source, t.title)}</b> by ${t.artist} · ${link(licences[t.license], t.license)}` +
  (t.credit ? `<br><small>${t.credit}</small>` : '') +
  (t.changes ? `<br><small>Changed: ${t.changes}.</small>` : '') +
  '</li>'

export function musicCredits(withGames = false) {
  modal(
    'Music credits',
    (withGames ? '<p>' + link('./listen/games/', 'Game music · listen and review credits') + '</p>' : '') +
    '<p class="hint">Volume matched to the game; loops trimmed to repeat cleanly. Thank you to the composers.</p>' +
      `<ul id="musicCreditsList">${recordings.map(entry).join('')}</ul>`,
    'music',
  )
}
