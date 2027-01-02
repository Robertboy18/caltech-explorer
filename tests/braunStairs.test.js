import { expect, test } from 'vitest'
import { move } from '../src/gameplay/geo'
import { court, gymPlan } from '../src/world/braun/braunCourt'
import { restoreSeat } from '../src/gameplay/seating'

// The seven treads drawn in braunGym.js, written out again so a change to
// either the walking heights or the model shows up here.
const pitch = 0.529,
  lowest = 0.424 - 0.168,
  rise = 0.221
const rows = [0, 1, 2, 3, 4, 5, 6]
const aisles = [court.center - 3.755, court.center + 3.755]
const tread = (row) => court.front + pitch * (row + 0.5)
const height = (row) => lowest + rise * row

function walk(p, dx, dz, blocked, visit = () => {}) {
  const steps = Math.ceil(Math.hypot(dx, dz) / 0.05)
  for (let i = 0; i < steps; i++) {
    move(p, dx / steps, dz / steps, blocked)
    visit(p)
  }
}

test('both spectator stairs climb seven treads and return to the court', () => {
  const { blocked, floor } = gymPlan()
  for (const z of aisles) {
    const p = { x: court.front - 0.6, z }
    const heights = [floor(p.x, p.z)]
    const visit = () => {
      const y = floor(p.x, p.z)
      if (y !== heights.at(-1)) heights.push(y)
    }
    walk(p, 6, 0, blocked, visit)
    expect(heights).toHaveLength(8)
    expect(heights[0]).toBe(0)
    for (const row of rows) expect(heights[row + 1]).toBeCloseTo(height(row))
    // The wall clearance stops the visitor on the last tread.
    expect(p.x).toBeGreaterThan(court.front + 6 * pitch)
    expect(p.x).toBeLessThanOrEqual(court.halfWidth - 0.32)
    walk(p, -6, 0, blocked)
    expect(p.x).toBeLessThan(court.front - 0.23)
    expect(floor(p.x, p.z)).toBe(0)
  }
})

test('walking height follows each tread and stays level elsewhere', () => {
  const { floor, spawn } = gymPlan()
  for (const z of aisles) {
    for (const row of rows) {
      for (const dx of [-0.26, 0, 0.26])
        expect(floor(tread(row) + dx, z)).toBeCloseTo(height(row))
    }
    expect(floor(court.front - 0.01, z)).toBe(0)
    expect(floor(court.halfWidth, z)).toBeCloseTo(height(6))
    expect(floor(-tread(3), z)).toBe(0)
  }
  expect(floor(spawn.x, spawn.z)).toBe(0)
  expect(floor(0, court.center)).toBe(0)
  // The outer ends of the stands have no stairs.
  for (const s of [-1, 1]) expect(floor(tread(3), court.center + s * 11.265)).toBe(0)
})

test('the stairs do not open the banks, wall, rack or side doors', () => {
  const { blocked, floor } = gymPlan()
  for (const z of aisles)
    for (const row of rows)
      for (const s of [-1, 1]) {
        const p = { x: tread(row), z }
        expect(blocked(p.x, p.z)).toBe(false)
        walk(p, 0, s * 2, blocked)
        expect(Math.abs(p.z - z)).toBeLessThan(0.25)
        expect(floor(p.x, p.z)).toBeCloseTo(height(row))
      }
  for (const bank of court.banks)
    for (const row of rows)
      for (const dz of [-3.2, -1.6, 0, 1.6, 3.2])
        expect(blocked(tread(row), bank + dz)).toBe(true)
  for (const z of aisles) expect(blocked(court.halfWidth - 0.3, z)).toBe(true)
  expect(blocked(court.rack.x, court.rack.z)).toBe(true)
  for (const s of [-1, 1]) {
    const z = court.center + s * court.sideDoor
    expect(blocked(13.9, z)).toBe(false)
    expect(blocked(court.halfWidth - 0.3, z)).toBe(true)
  }
})

test('the first 33 seats keep their points and order', () => {
  const { seats } = gymPlan().seating
  const original = court.banks.flatMap((bank) =>
    Array.from({ length: 11 }, (_, i) => {
      const z = bank + 0.548 * (i - 5)
      return {
        x: court.front + 0.152,
        z,
        y: 1.231,
        yaw: Math.atan2(-court.front, z - court.center),
        pitch: 0.034,
      }
    }),
  )
  expect(seats.slice(0, 33)).toEqual(original)
  // Six upper rows, on both sides of both aisles.
  expect(seats).toHaveLength(33 + 24)
  for (const { z } of seats.slice(33))
    for (const aisle of aisles) expect(Math.abs(z - aisle)).toBeGreaterThan(0.485)
})

test('each tread offers the seat beside it and leaves the visitor in the aisle', () => {
  const { seating, blocked } = gymPlan()
  for (const z of aisles)
    for (const row of rows)
      for (const s of [-1, 1]) {
        const p = Object.freeze({ x: tread(row), z: z + s * 0.2 })
        expect(blocked(p.x, p.z)).toBe(false)
        const [title, sit] = seating.action(p)
        expect(title).toBe('Sit down')
        sit()
        const { seat } = seating
        expect(seat.x).toBeCloseTo(court.front + 0.152 + pitch * row)
        expect(seat.y).toBeCloseTo(1.231 + rise * row)
        expect(Math.sign(seat.z - z)).toBe(s)
        expect(Math.hypot(seat.x - p.x, seat.z - p.z)).toBeLessThan(0.965)
        // Looking along the seat's yaw leads towards midcourt.
        const away = Math.hypot(seat.x, seat.z - court.center)
        const facing =
          (-seat.x * Math.sin(seat.yaw) + (seat.z - court.center) * Math.cos(seat.yaw)) / away
        expect(facing).toBeGreaterThan(0.99)
        const [prompt, stand] = seating.action(p)
        expect(prompt).toBe('Stand up')
        stand()
        expect(seating.seat).toBeUndefined()
        expect(blocked(p.x, p.z)).toBe(false)
      }
})

test('upper seats need their own tread, including when restoring a seat', () => {
  const { seating } = gymPlan()
  const upper = seating.seats.slice(33)
  for (const z of aisles) {
    for (const row of rows.slice(1)) {
      const seat = seating.action({ x: tread(row), z })[2]
      expect(upper).toContain(seat)
      expect(seat.y).toBeCloseTo(1.231 + rise * row)
    }
    expect(seating.action({ x: court.front - 0.3, z })).toBeUndefined()
    expect(seating.action({ x: 0, z })).toBeUndefined()
  }
  // Nobody at the foot of the stands is offered an upper row.
  for (let z = court.center - 11; z <= court.center + 11; z += 0.1)
    expect(upper).not.toContain(seating.action({ x: court.front - 0.24, z })?.[2])

  const seat = seating.action({ x: tread(4), z: aisles[0] })[2]
  for (const here of [
    { x: tread(3), z: aisles[0] },
    { x: tread(4), z: aisles[1] },
    { x: 0, z: court.center },
  ]) {
    restoreSeat(seating, here, seat)
    expect(seating.seat).toBeUndefined()
  }
  restoreSeat(seating, { x: tread(4), z: aisles[0] }, seat)
  expect(seating.seat).toBe(seat)
})

test('the court keeps eye level at the middle of each tread and eases each rise',()=>{
  const { eyeHeight }=gymPlan()
  expect(eyeHeight(0,court.center)).toBe(1.76)
  for (const z of aisles) {
    for (const i of rows) expect(eyeHeight(tread(i),z)).toBeCloseTo(1.76+height(i),4)
    for(let x=court.front-.5;x<court.halfWidth-.32;x+=.05) {
      const change=eyeHeight(x+.05,z)-eyeHeight(x,z)
      expect(change).toBeGreaterThanOrEqual(-1e-6)
      expect(change).toBeLessThan(.03)
    }
  }
})

test('the rows block a low sight line but leave every spectator name visible from midcourt',()=>{
  const {seating,blocksLabel}=gymPlan()
  expect(blocksLabel(tread(1),court.center,.45)).toBe(true)
  expect(blocksLabel(court.halfWidth+.3,court.center,4)).toBe(true)
  expect(blocksLabel(-court.halfWidth+.1,court.center,4)).toBe(true)
  for (const chair of seating.seats.slice(33)){
    for(let i=0;i<100;i++){
      const t=i/100
      expect(blocksLabel(chair.x*t,court.center+(chair.z-court.center)*t,
        1.76+(chair.y+.59-1.76)*t)).toBe(false)
    }
  }
})
