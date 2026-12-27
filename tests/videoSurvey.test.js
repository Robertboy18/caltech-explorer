import {expect, test} from 'vitest'
import {sampleTimes, videoSource} from '../scripts/video-survey.mjs'

test('sample the whole walk at named timestamps without probing unfinished tracks', () => {
  expect(sampleTimes(120,4)).toEqual([15,45,75,105])
  expect(sampleTimes(0,4)).toEqual([])
  expect(sampleTimes(600,0)).toEqual([])
  expect(videoSource('abcdefghijk - Tour.f401.mp4')).toBeUndefined()
  expect(videoSource('abcdefghijk - Tour.mp4.part')).toBeUndefined()
  expect(videoSource('abcdefghijk - Tour.mp4')).toBe('abcdefghijk')
  expect(videoSource('Tour.mov')).toBe('Tour')
})
