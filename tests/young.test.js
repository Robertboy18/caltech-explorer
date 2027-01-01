import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { youngClinic } from '../src/world/other/wellness'

test('both long Young window bands sit on the clinic walls under the roof', () => {
  const boxes = []
  const batch = { box: (...args) => boxes.push(args), shape() {} }
  const clinic = data.buildings.find(b => b.code === '008')
  youngClinic(batch, { ...clinic, base: 0 }, () => 0)
  const [wall, roof] = boxes
  const windows = boxes.filter(box => box[3] === 23.4)
  expect(windows).toHaveLength(2)
  for (const [x, , z, width, , , , angle] of windows) {
    for (const u of [-width / 2, width / 2]) {
      const X = x + u * Math.cos(angle)
      const Z = z - u * Math.sin(angle)
      for (const box of [wall, roof]) {
        const [cx, , cz, w, , d, , t] = box
        const across = Math.abs((X-cx)*Math.cos(t) - (Z-cz)*Math.sin(t))
        const along = Math.abs((X-cx)*Math.sin(t) + (Z-cz)*Math.cos(t))
        expect(along).toBeLessThan(d / 2)
        if (box === wall) expect(across - w / 2).toBeCloseTo(.029, 3)
        else expect(across).toBeLessThan(w / 2)
      }
    }
  }
})
