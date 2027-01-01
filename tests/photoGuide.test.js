import { expect, test } from 'vitest'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { auditoriumEave } from '../src/world/kit/campus'
import {
  hasInterior,
  photoCount,
  photoGroups,
  photoKey,
  photoSubjects,
  roomEvidence,
} from '../src/map/photoCatalog'
import images from '../src/map/interiorPhotos.json'
import { namedRoom } from '../src/interiors/campusRooms'
import { roomList } from '../src/interiors/interiors'
import { broadSite } from '../src/world/broad/broadCafe'
import campus from '../public/data/campus.json'

test('each photo has a distinct HTTPS link, credit, subject and source', () => {
  const seen = new Set()
  for (const gallery of Object.values(images)) {
    expect(gallery.length).toBeGreaterThan(0)
    for (const { photos, source, subject, credit } of gallery) {
      expect(new URL(source).protocol).toBe('https:')
      expect(subject.trim()).toBeTruthy()
      expect(credit.trim()).toBeTruthy()
      expect(photos.length).toBeGreaterThan(0)
      for (const link of photos) {
        expect(new URL(link).protocol).toBe('https:')
        expect(seen.has(link), link).toBe(false)
        seen.add(link)
      }
    }
  }
})

test('every placed gallery resolves once and each new room cites its references', () => {
  const data = structuredClone(campus)
  broadSite(data)
  const list = [...roomList(data.buildings), { code: '077', name: 'Ramo Auditorium' }]
  list.push({ code: '061', variant: 'einstein' })
  expect(list.filter(photoCount).map(photoKey).sort()).toEqual(
    Object.keys(images)
      .filter((x) => x !== 'unplaced')
      .sort(),
  )
  expect(photoKey({ code: '077', name: 'Ramo Auditorium' })).toBe('ramo')
  expect(photoKey({ code: '077', name: 'Baxter Hall' })).toBe('077')
  expect(photoCount({ code: '127', name: 'Tolman-Bacher House' })).toBe(0)
  expect(roomEvidence({ code: '052' })).toMatch(/Historic/)
  expect(roomEvidence({ code: '077', name: 'Baxter Hall' })).toMatch(/photographs/)
  // Page's hall is the one room built without photos, for its two doors.
  const photographed = list.filter((item) => item.code !== '053')
  const rooms = photographed.filter((item) => namedRoom(photoKey(item)))
  expect(rooms).toHaveLength(39)
  expect(namedRoom(photoKey({ code: '077', name: 'Ramo Auditorium' }))).toBeUndefined()
  expect(namedRoom(photoKey({ code: '127', name: 'Tolman-Bacher House' }))).toBeUndefined()
  expect(photographed.filter(hasInterior)).toEqual(list.filter(photoCount))
  expect(roomEvidence({ code: '053' })).toMatch(/Illustrative/)
  for (const room of rooms) {
    expect(photoCount(room), room.name).toBeGreaterThan(0)
    expect(roomEvidence(room)).toMatch(/photographs/)
  }
})

test('photos of nearby spaces never count toward a room or its search terms', () => {
  const club = { code: '061' }
  expect(photoCount(club)).toBe(1)
  expect(photoSubjects(club)).toContain('dining room')
  expect(photoSubjects(club)).not.toMatch(/library|Rathskeller/)
  expect(photoGroups(club, true).reduce((n, g) => n + g.count, 0)).toBe(14)
  expect(photoCount({ code: '093' })).toBe(5)
  expect(photoCount({ code: '053' })).toBe(0)
  expect(hasInterior({ code: 'unplaced' })).toBe(false)
})

test('all 64 Beckman skylights transmit light inside a continuous rim with solid webs', () => {
  const eave = new Mesh(auditoriumEave(), new MeshBasicMaterial({ side: DoubleSide }))
  const ray = new Raycaster()
  ray.ray.direction.set(0, -1, 0)
  for (let i = 0; i < 64; i++) {
    const a = (i * Math.PI) / 32
    const point = new Vector3(Math.cos(a), 0, -Math.sin(a))
    const clear = (r) => {
      ray.ray.origin.copy(point).multiplyScalar(r).setY(2)
      return ray.intersectObject(eave).length === 0
    }
    expect(clear(24.38)).toBe(true)
    expect(clear(25.09)).toBe(false)
    expect(clear(23.29)).toBe(false)
    const web = a + Math.PI/64
    point.set(Math.cos(web),0,-Math.sin(web))
    expect(clear(24.38)).toBe(false)
  }
  eave.geometry.dispose()
  eave.material.dispose()
})
