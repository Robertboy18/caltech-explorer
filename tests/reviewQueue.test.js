import { expect, test } from 'vitest'
import {
  draftDetails,
  screenQueue,
  reviewImage,
  reviewLimits,
  changeReview,
  sizeOf,
} from '../src/app/reviewQueue'

const view = {
  x: 124,
  z: 32,
  note: '  The west door is missing a handle.  ',
  where: 'West side, June 2026',
  place: 'Red Door',
  clock: '1:14 pm',
  link: 'http://localhost:4199/?secret=unrelated#room=051,patio,12,0,-1,0',
  photos: 4,
  screenshot: true,
  unwanted: 'discard this',
}

test('review drafts keep one simulator pose, strip the address and omit share-sheet data', () => {
  const draft = draftDetails(view)
  expect(draft).toEqual({
    x: 124,
    z: 32,
    hash: '#room=051,patio,12,0,-1,0',
    clock: view.clock,
    place: view.place,
    note: view.note.trim(),
    where: view.where,
  })
  const outside = draftDetails({
    ...view,
    link: 'https://example.org/?room=private#at=0,0,0,0,1.8,0',
  })
  expect(outside.hash).toBe('#at=0,0,0,0,1.8,0')
  expect(() => draftDetails({ ...view, link: 'https://example.org/#private' })).toThrow(/view/i)
  expect(() => draftDetails({ ...view, note: '  ' })).toThrow(/describe/i)
})

test('draft admission is bounded by count, combined size and duplicate reports', () => {
  const d = { ...draftDetails(view), shot: { size: 256 }, status: 'pending' }
  expect(() => screenQueue([d], { ...d, created: 17840000 })).toThrow(/already/i)
  expect(() =>
    screenQueue([d], { ...d, note: 'west', photo: { size: reviewLimits.bytes } }),
  ).toThrow(/storage/i)
  expect(() => screenQueue(Array(reviewLimits.count).fill(d), { ...d, note: 'other' })).toThrow(
    /full/i,
  )
  expect(() => screenQueue([d], { ...d, hash: '#at=1,2,0,0,1,1' })).not.toThrow()
})

test('old JPEGs and byte copies share the limit and reopen without changing any bytes', async () => {
  const original = new Blob(['shot'], { type: 'image/jpeg' })
  const bytes = new Uint8Array([255, 216, 255, 217]).buffer
  const stored = { ...draftDetails(view), shot: original, photo: bytes }
  expect(sizeOf(stored)).toBe(8)
  expect(sizeOf({ shot: bytes })).toBe(4)
  expect(reviewImage(original)).toBe(original)
  const photo = reviewImage(bytes)
  expect(photo.type).toBe('image/jpeg')
  expect(await photo.arrayBuffer()).toEqual(bytes)
  const next = { note: 'Another', shot: { size: reviewLimits.bytes - 8 } }
  expect(() => screenQueue([stored], next)).not.toThrow()
  expect(() => screenQueue([stored], { ...next, photo: new ArrayBuffer(1) })).toThrow(/storage/i)
})

test('review requires a pending item, never approves stale or deleted items, and allows reopening', () => {
  const draft = { ...draftDetails(view), id: 1, status: 'pending' }
  const accepted = changeReview(draft, 'approve')
  expect(accepted.status).toBe('approved')
  expect(draft.status).toBe('pending')
  expect(() => changeReview(accepted, 'approve')).toThrow(/changed/i)
  expect(() => changeReview(undefined, 'approve')).toThrow(/changed/i)
  expect(() => changeReview(draft, 'send')).toThrow()
  expect(changeReview(accepted, 'reopen').status).toBe('pending')
  expect(changeReview(accepted, 'remove')).toBeNull()
})
