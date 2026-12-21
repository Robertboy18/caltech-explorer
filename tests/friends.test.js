import { afterEach, expect, test, vi } from 'vitest'
import { friendship } from '../src/friends'
import { chat, friendLines, student } from '../src/students'

afterEach(() => vi.unstubAllGlobals())

function befriend(id) {
  const state = friendship(id)
  state.discuss('coffee')
  state.discuss('pond')
  state.set(true)
  return state
}

test('a friend has a line of their own for each subject and a different hello on the next visit', () => {
  const catchUps = Array.from({ length: 8 }, (_, id) => friendLines(id, 0, false).line)
  expect(new Set(catchUps).size).toBe(8)
  for (const line of catchUps) expect(line).toMatch(/\S/)
  // Students who share a subject share its story.
  expect(friendLines(8, 0, false).line).toBe(catchUps[0])
  // Every other visit falls back to the day's usual small talk.
  expect(friendLines(0, 1, false).line).toBeUndefined()
  expect(friendLines(0, 0, false).welcome).not.toBe(friendLines(0, 1, false).welcome)
  const walking = friendLines(0, 0, true).welcome
  expect(walking).toBe(friendLines(5, 3, true).welcome)
  expect(walking).not.toBe(friendLines(0, 0, false).welcome)
})

test('only a friend is greeted as one in the conversation', () => {
  vi.stubGlobal('document', { querySelector: () => ({}), querySelectorAll: () => [] })
  const talk = (person) => {
    let html
    chat(person, (_, body) => {
      html = body
    })
    return html
  }
  const stranger = student(50)
  expect(talk(stranger)).toContain('Hey, I’m ' + stranger.name)
  const friend = student(51)
  befriend(51)
  const first = talk(friend)
  const { welcome, line } = friendLines(51, 0, false)
  expect(first).toContain(welcome)
  expect(first).toContain(line)
  expect(first).not.toContain('Hey, I’m')
  expect(talk(friend)).toContain(friendLines(51, 1, false).welcome)
  friendship(51).set(false)
})
