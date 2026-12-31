import { menu, describeItem, itemCode, ticketLimit } from '../shared/contracts/marketMenu'
import './marketMenu.css'

const categories = [...new Set(menu.map(item => item.category))]
const node = (tag, text, style) => {
  const element = document.createElement(tag)
  if (text) element.textContent = text
  if (style) element.className = style
  return element
}
function button(label, action, style) {
  const el = node('button', label, style)
  el.type = 'button'
  el.onclick = action
  return el
}

// Each open register owns its draft. Nothing is sent until confirmation.
export function openMenu(root, full, place) {
  const basket = []
  let active = 'Breakfast', lastItem
  const list = node('div', '', 'marketList')
  const footer = node('footer')
  const status = node('small')
  status.setAttribute('role','status')
  root.append(list, status, footer)
  function reset() {
    list.replaceChildren()
    list.scrollTop = 0
    status.textContent = ''
    footer.replaceChildren()
  }
  function submit(order) {
    if (!place(order)) status.textContent = 'Register unavailable. Close the menu and try again at the counter.'
  }
  function add(code) {
    basket.push(code)
    if (basket.length === ticketLimit) return review()
    browse()
    status.textContent = 'Added ' + describeItem(code)
  }
  function browse() {
    reset()
    if (!basket.length) {
      const quick = node('div','','marketGrid')
      const espresso = button('Espresso', () => submit(false))
      espresso.id = 'espresso'
      const pair = button('Espresso and butter croissant', () => submit(true))
      pair.id = 'withPastry'
      quick.append(espresso, pair)
      list.append(node('h3','Order now'), quick)
    }
    if (!full) {
      list.append(node('p','This room supports the two quick orders.'))
      return
    }
    const nav = node('nav')
    nav.setAttribute('aria-label','Menu categories')
    const items = node('div','','marketGrid')
    function filter(category) {
      active = category
      for (const el of nav.children) el.setAttribute('aria-pressed', String(el.textContent === active))
      items.replaceChildren()
      for (const item of menu.filter(i => i.category === active)) {
        const entry = button(item.name, () => {
          lastItem = item.id
          if (item.options.length) customize(item)
          else add(item.id)
        })
        entry.dataset.item = item.id
        entry.disabled = basket.length >= ticketLimit
        items.append(entry)
      }
    }
    for (const category of categories) nav.append(button(category, () => {
      filter(category)
      list.scrollTop = nav.offsetTop
    }))
    list.append(node('h3','Menu'), nav, items)
    filter(active)
    const order = button('Review order · ' + basket.length, review, 'primary')
    order.disabled = !basket.length
    footer.append(node('span','Pickup at the main counter'),order)
    const previous = lastItem && items.querySelector('[data-item="'+lastItem+'"]')
    if (previous && !previous.disabled) {
      previous.focus({preventScroll:true})
      previous.scrollIntoView({block:'nearest'})
    } else if (basket.length) order.focus()
  }
  function customize(item, index) {
    reset()
    const editing = index !== undefined
    const digits = editing ? basket[index].split(':')[1] : ''
    list.append(node('h3',item.name))
    const controls = item.options.map(({name, choices}, i) => {
      const label = node('label',name)
      const check = choices[0] === 'No'
      const control = node(check ? 'input' : 'select')
      control.setAttribute('aria-label',name)
      if (check) {
        control.type = 'checkbox'
        control.checked = digits[i] === '1'
      } else {
        choices.forEach((text,v) => control.add(new Option(text,String(v))))
        control.value = digits[i] || '0'
      }
      label.append(control)
      list.append(label)
      return () => check ? Number(control.checked) : Number(control.value)
    })
    footer.append(button('Back', editing ? review : browse),
      button(editing ? 'Save changes' : 'Add to order', () => {
        const code = itemCode(item,controls.map(value=>value()))
        if (!editing) return add(code)
        basket[index] = code
        review()
      },'primary'))
    list.querySelector('select,input').focus()
  }
  function review() {
    reset()
    list.append(node('h3','Your order'))
    basket.forEach((code, i) => {
      const item = menu.find(entry => entry.id === code.split(':')[0])
      const row = node('div','','marketLine')
      row.append(node('span',describeItem(code)))
      function control(label, click) {
        const el = button(label, click)
        el.setAttribute('aria-label',label+' '+item.name)
        row.append(el)
      }
      if (item.options.length) control('Edit', () => customize(item,i))
      control('Remove', () => {
        basket.splice(i,1)
        if (basket.length) review()
        else browse()
      })
      list.append(row)
    })
    if (basket.length === ticketLimit) status.textContent = 'Up to eight items per order.'
    footer.append(button('Menu', browse),button('Place order', () => submit(basket), 'primary'))
    // Editing a line must not make a second Enter submit the entire order.
    footer.firstChild.focus()
  }
  browse()
}
