import { expect, test } from 'vitest'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { auditoriumEave } from '../src/campus'
import { photoCount, photoKey, roomEvidence } from '../src/photoCatalog'
import images from '../src/interiorPhotos.json'
import { namedRoom } from '../src/campusRooms'
import { roomList } from '../src/interiors'
import { broadSite } from '../src/broadCafe'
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
  const rooms = list.filter((item) => namedRoom(photoKey(item)))
  expect(rooms).toHaveLength(36)
  expect(namedRoom(photoKey({ code: '077', name: 'Ramo Auditorium' }))).toBeUndefined()
  expect(namedRoom(photoKey({ code: '127', name: 'Tolman-Bacher House' }))).toBeUndefined()
  expect(list.filter(photoCount).filter(item=>roomEvidence(item)==='Representative room')).toEqual([])
  for (const room of rooms) {
    expect(photoCount(room), room.name).toBeGreaterThan(0)
    expect(roomEvidence(room)).toMatch(/photographs/)
  }
})

test('the 48 skylights in the Beckman eave transmit light and retain a continuous rim', () => {
  const eave = new Mesh(auditoriumEave(), new MeshBasicMaterial({ side: DoubleSide }))
  const ray = new Raycaster()
  ray.ray.direction.set(0, -1, 0)
  for (let i = 0; i < 48; i++) {
    const a = ((i + 0.5) * Math.PI) / 24
    const point = new Vector3(Math.cos(a), 0, -Math.sin(a))
    const clear = (r) => {
      ray.ray.origin.copy(point).multiplyScalar(r).setY(2)
      return ray.intersectObject(eave).length === 0
    }
    expect(clear(23.36)).toBe(true)
    expect(clear(24.07)).toBe(false)
    expect(clear(22.28)).toBe(false)
  }
  eave.geometry.dispose()
  eave.material.dispose()
})
