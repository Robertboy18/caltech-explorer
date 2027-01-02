import { buildingSpaces } from './buildingSpaces'
import { $, dialog, modal } from '../app/ui'

export function spacePicker(code, building, active, label, travel) {
  const button = document.createElement('button')
  button.id = 'spacePicker'
  button.type = 'button'
  button.textContent = label
  button.setAttribute('aria-haspopup', 'dialog')
  button.title = 'Explore rooms in ' + building
  button.onclick = () => {
    modal('', '<div id="spaceList"></div>')
    dialog.querySelector('h2').textContent = building
    const list = $('#spaceList')
    buildingSpaces[code].forEach((title, index) => {
      const option = document.createElement('button')
      option.disabled = index === active
      option.textContent = title
      if (option.disabled) option.setAttribute('aria-current', 'location')
      option.onclick = () => {
        dialog.close()
        travel(index)
      }
      list.append(option)
    })
    const note = document.createElement('p')
    note.textContent = code === '014' ? 'Representative rooms and suites. Layouts are approximate.' :
      'Choose a space to visit. Layouts are approximate.'
    list.after(note)
  }
  return button
}
