// Two directory numbers each refer to a pair of different destinations.
// Keep the model, the photo guide and the room search on the same key.
export function roomKey({ code, visit, name = visit?.name ?? '', variant }) {
  if (code === '061' && variant === 'einstein') return variant
  if (code === '077' && /^Ramo/i.test(name)) return 'ramo'
  if (code === '127' && /Tolman/i.test(name)) return
  return code
}
