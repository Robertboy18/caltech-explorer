import { expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { leaveKey, shiftHeld } from '../src/app/keys'

const field = (selector) => ({ matches: (query) => query.split(', ').includes(selector) })
const body = field('body')
const press = (code, more) => leaveKey({ code, target: body, ...more })

test('every game key still works alone or with Shift', () => {
  const codes = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyI', 'KeyT', 'KeyV', 'KeyM', 'KeyL', 'KeyH',
    'KeyP', 'KeyC', 'Space', 'Escape', 'Digit1', 'Digit2', 'Digit3', 'ShiftLeft', 'ShiftRight', 'ArrowUp',
    'ArrowLeft']
  for (const code of codes) {
    expect(press(code), code).toBe(false)
    expect(press(code, { shiftKey: true }), code).toBe(false)
  }
})

test('browser and system shortcuts are left alone', () => {
  for (const modifier of ['metaKey', 'ctrlKey', 'altKey'])
    for (const code of ['KeyP', 'KeyH', 'KeyM', 'Digit1', 'KeyI', 'KeyW'])
      expect(press(code, { [modifier]: true }), modifier + code).toBe(true)
})

test('a slider or a menu keeps only the keys that move it', () => {
  for (const selector of ['input[type="range"]', 'select']) {
    const target = field(selector)
    for (const code of ['ArrowLeft', 'ArrowUp', 'Home', 'PageDown'])
      expect(press(code, { target }), selector + code).toBe(true)
    for (const code of ['KeyW', 'Space', 'Escape', 'Digit2'])
      expect(press(code, { target }), selector + code).toBe(false)
  }
})

test('typing in a text field does not drive, but Escape still works', () => {
  for (const selector of ['textarea', 'input:not([type="range"]):not([type="checkbox"])']) {
    expect(press('KeyW', { target: field(selector) })).toBe(true)
    expect(press('Escape', { target: field(selector) })).toBe(false)
  }
})

test('either Shift key goes faster, also during a game', () => {
  expect(shiftHeld({ ShiftLeft: true })).toBe(true)
  expect(shiftHeld({ ShiftRight: true })).toBe(true)
  expect(shiftHeld({ ShiftLeft: false, KeyW: true })).toBe(false)
  const main = readFileSync('src/main.js', 'utf8')
  // Every speed check asks for either key.
  expect(main).not.toMatch(/keys\.Shift/)
  const [, allowed] = main.match(/games\.frozen \|\| !\/(.+?)\/\.test\(e\.code\)/)
  expect(new RegExp(allowed).test('ShiftRight')).toBe(true)
  expect(new RegExp(allowed).test('ShiftLeft')).toBe(true)
})
