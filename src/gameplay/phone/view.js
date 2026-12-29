// The phone tab of the room panel: who you can text, and the conversation.
import { el } from '../../matchPlay/cardDom.js'
import './phone.css'

const button = (doc, text, press, style) =>
  el(doc, 'button', { type: 'button', text, onclick: press, ...(style && { class: style }) })
const line = (doc, text, style) => el(doc, 'p', { text, ...(style && { class: style }) })
const muted = 'The host has muted you, so you cannot text.'

// What each row says and offers, from where the two of you stand.
function choices(ctx, person) {
  const { phone } = ctx
  const view = phone.state()
  const contact = view.contacts.find((c) => c.id === person.id)
  if (view.blocked.includes(person.id))
    return { note: 'Blocked', buttons: [['Unblock', () => phone.unblock(person.id)]] }
  const block = ['Block', () => phone.block(person.id)]
  if (view.off) return { note: person.away ? 'Away' : '', buttons: [block] }
  if (contact?.state === 'ok') {
    const waiting = phone.unread(person.id)
    const open = () => {
      ctx.screen.with = person.id
      phone.open(person.id)
      ctx.repaint()
    }
    return {
      note: person.away ? 'Away' : 'Contact',
      buttons: [
        [waiting ? `Message · ${waiting}` : 'Message', open],
        ['Remove', () => phone.remove(person.id)],
        block,
      ],
    }
  }
  if (contact?.state === 'asked')
    return {
      note: 'wants to text you',
      buttons: [
        ['Accept', () => phone.accept(person.id)],
        ['Decline', () => phone.remove(person.id)],
        block,
      ],
    }
  if (contact) return { note: 'Request sent', buttons: [['Cancel', () => phone.remove(person.id)], block] }
  if (ctx.quiet) return { note: person.away ? 'Away' : '', buttons: [block] }
  // The room cannot put a request in front of someone who is away.
  return {
    note: person.away ? 'Away' : '',
    buttons: [['Add', () => phone.invite(person.id), person.away], block],
  }
}

function people(doc, root, ctx) {
  const view = ctx.phone.state()
  root.append(
    line(
      doc,
      view.off
        ? 'The host has turned phones off.'
        : ctx.quiet
          ? muted
          : 'Private texts with people in this room. Nothing is saved.',
      'room-intro',
    ),
  )
  if (!ctx.others.length) root.append(line(doc, 'Nobody else is here yet.'))
  for (const person of ctx.others) {
    const { note, buttons } = choices(ctx, person)
    root.append(
      el(
        doc,
        'div',
        { class: 'room-player phone-person' },
        el(doc, 'div', {}, el(doc, 'strong', { text: person.name }), el(doc, 'small', { text: note })),
        ...buttons.map(([label, press, disabled]) => {
          const made = button(doc, label, press)
          made.setAttribute('data-key', `${label}-${person.id}`)
          if (disabled) made.setAttribute('disabled', '')
          return made
        }),
      ),
    )
  }
  if (ctx.isHost)
    root.append(
      button(doc, view.off ? 'Turn phones on' : 'Turn phones off for everyone', () => ctx.phone.toggle(view.off)),
    )
}

function conversation(doc, root, ctx, person) {
  // On screen is read.
  ctx.phone.open(person.id)
  const back = () => {
    ctx.screen.with = null
    ctx.phone.close()
    ctx.repaint()
  }
  const log = el(doc, 'div', { class: 'phone-log', role: 'log', 'aria-label': `Texts with ${person.name}` })
  for (const { mine, text } of ctx.phone.messages(person.id))
    log.append(line(doc, text, mine ? 'phone-mine' : 'phone-theirs'))
  if (!ctx.phone.messages(person.id).length) log.append(line(doc, 'Say hello.'))
  const field = el(doc, 'input', {
    'aria-label': 'Text message',
    placeholder: 'Text message',
    maxlength: '100',
    autocomplete: 'off',
  })
  field.value = ctx.phone.draft(person.id)
  field.oninput = () => {
    ctx.phone.write(person.id, field.value)
    ctx.screen.refused = null
  }
  const send = el(doc, 'button', { type: 'submit', class: 'room-action', text: 'Send' })
  if (person.away || ctx.quiet) send.setAttribute('disabled', '')
  const form = el(doc, 'form', {}, field, send)
  form.onsubmit = (event) => {
    event.preventDefault()
    if (person.away || ctx.quiet || !field.value.trim()) return
    ctx.phone.write(person.id, field.value)
    if (ctx.phone.text(person.id, field.value) === 'refused') {
      ctx.screen.refused = person.id
      ctx.repaint()
    }
  }
  root.append(button(doc, '← All people', back), el(doc, 'h3', { text: person.name }), log, form)
  if (person.away) root.append(line(doc, `${person.name} is away. You can send when they are back.`))
  if (ctx.quiet) root.append(line(doc, muted))
  if (ctx.screen.refused === person.id)
    root.append(line(doc, 'Leave out links, email addresses, long numbers and the < and > signs.', 'room-feedback'))
  log.scrollTop = log.scrollHeight
}

/**
 * @param {HTMLElement} root  the panel's body
 * @param {{phone:object, others:{id:number,name:string,away:boolean}[], isHost:boolean,
 *   screen:{with?:number|null, refused?:number|null}, repaint():void}} ctx
 */
export function phoneTab(root, ctx) {
  const doc = root.ownerDocument
  const view = ctx.phone.state()
  const person = ctx.others.find((p) => p.id === ctx.screen.with)
  const talking = person && !view.off && view.contacts.some((c) => c.id === person.id && c.state === 'ok')
  if (talking) return conversation(doc, root, ctx, person)
  // Nothing is on screen to be read now.
  ctx.screen.with = null
  ctx.phone.close()
  people(doc, root, ctx)
}
