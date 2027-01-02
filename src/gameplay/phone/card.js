// The room card for a text, or for a request to text.

/**
 * @param {{kind:'text'|'invite', from:number}} ring  the newest thing the phone has to say
 * @param {{name(id:number):string, screen:{with:number|null}, phone:{open(id:number):void},
 *   open():void, dismiss():void}} c  `open` shows the panel's Phone tab
 */
export function phoneCard({ kind, from }, { name, screen, phone, open, dismiss }) {
  const press = () => {
    // A request is answered on the list, so no conversation is left over it.
    screen.with = kind === 'text' ? from : null
    if (kind === 'text') phone.open(from)
    dismiss()
    open()
  }
  return {
    key: `phone-${kind}-${from}`,
    title: kind === 'text' ? `${name(from)} sent you a text` : `${name(from)} wants to text you`,
    lines: [],
    buttons: [
      { label: 'Open phone', primary: true, press },
      { label: '×', name: 'Dismiss', small: true, press: dismiss },
    ],
  }
}
