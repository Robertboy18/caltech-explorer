import { $, modal, dialog } from '../app/ui'
import { hide } from '../gameplay/hide/index.js'

const students = [
  ['Mind if I sit here?', 'Go ahead. The seats along the window get the best light.'],
  ['What are you working on?', 'A problem set. We finally got the last two answers to agree.'],
  ['What do you usually get?', 'I like the half sandwich with a side salad.'],
  ['Is there anywhere quiet to read?', 'I’d try the lounge past the store. There’s a book exchange nearby, too.'],
]
const staff = [
  ['Where do I pick up my order?', 'Around the corner, at the main counter. Watch for your number.'],
  ['What comes with the combo?', 'Half of one of the four marked sandwiches and a side salad of your choice.'],
]
function speak(id) {
  const cashier = id === 'barista'
  const lines = cashier ? staff : [students[id % students.length],students[(id+1) % students.length]]
  modal(cashier ? 'Barista' : 'Student at Red Door',
    '<p role="status">' + (cashier ? 'Hi! What can I help with?' : 'Hey, how’s it going?') + '</p>' +
      lines.map(([question]) => '<button>'+question+'</button>').join(''), 'chat')
  dialog.querySelectorAll(':scope > button').forEach((el,i) => {
    el.onclick = () => { dialog.querySelector('p').textContent = lines[i][1] }
  })
}

export function cafePrompts(rooms, social) {
  const row = document.createElement('div')
  row.id = 'cafePeople'
  row.innerHTML = '<button id="cafeTalk" class="glass" aria-keyshortcuts="T">Talk</button>' +
    '<button id="cafeNearby" class="glass" aria-keyshortcuts="N">Nearby</button>'
  row.hidden = true
  $('#hud').append(row)
  const talk = $('#cafeTalk'), people = $('#cafeNearby')
  const target = () => !hide.restricted() && rooms.inCafe ? rooms.cafeSpeaker() : undefined
  talk.onclick = () => {
    const id = target()
    if (id !== undefined) speak(id)
  }
  people.onclick = () => {
    if (rooms.inCafe && !hide.restricted() && social()?.hasCompany()) social().open('Nearby')
  }
  return {
    key(code) {
      if (row.hidden) return
      if (code === 'KeyT' && !talk.hidden) talk.click()
      if (code === 'KeyN' && !people.hidden) people.click()
    },
    update(enabled) {
      if (!rooms.inCafe || !enabled || hide.restricted()) {
        if (!row.hidden) row.hidden = true
        return
      }
      const id = target()
      talk.hidden = id === undefined
      const caption = id === 'barista' ? 'Ask barista' : 'Talk'
      if (talk.textContent !== caption) talk.textContent = caption
      people.hidden = !social()?.hasCompany()
      row.hidden = talk.hidden && people.hidden
    },
  }
}
