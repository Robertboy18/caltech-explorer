import { expect, test } from 'vitest'
import { tintOlive } from '../src/world/grounds/oliveLight'
import { leafGeometry } from '../src/world/grounds/grove'

test('offline olive light is seamless on card diagonals and stays bounded', () => {
  const model = leafGeometry(3,()=>.43,false,'olive')
  const colors = model.attributes.color.array
  const first = colors.slice()
  expect(tintOlive(model)).toBe(true)
  let dark = 0, bright = 0
  for (let j=0;j<colors.length;j+=18) {
    for (const [i,k] of [[0,9],[6,12]])
      expect(colors.slice(j+i,j+i+3)).toEqual(colors.slice(j+k,j+k+3))
    for(let i=j;i<j+18;i++) {
      const ratio=colors[i]/first[i]
      expect(ratio).toBeGreaterThan(.5)
      expect(ratio).toBeLessThan(1.38)
      if (ratio < .95) dark++
      if (ratio > 1.05) bright++
    }
  }
  expect(Math.min(dark,bright)).toBeGreaterThan(50)
  expect(tintOlive(leafGeometry(0,()=>.5))).toBe(false)
})
