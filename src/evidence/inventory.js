// Offline review tooling. Nothing in the app imports this module.
import { broadSite } from '../world/broad/broadCafe'
import { placeBuilding } from '../world/kit/foundations'
import { catalog } from '../interiors/interiors'
import { directory } from '../map/directory'
import { waterEdges } from '../gameplay/water'
import { approaches } from '../wayfinding/approaches'
import { libraryFloors } from '../world/fairchild/fairchildPlan'
import { roomKey } from '../interiors/roomKey'
import { roomEvidence } from '../map/photoCatalog'
import { modelIndex, nearestFootprint, roomLabel } from './records'

const historicalExtras = new Set([355, 356, 357, 440, 685])
const thresholds = {
  '032-1': { from: '032', kind: 'elevator' },
  '040-1': { from: 'campus', kind: 'north door' },
  '040-2': { from: '040-1', kind: 'library stair' },
  '099-1': { from: 'campus', kind: 'east court door' },
  '051-1': { from: '051', kind: 'store doors' },
}
const geometry = (building) => JSON.stringify([building.p, building.holes])
const states = () => ({ verified: 0, estimated: 0, unverified: 0, excluded: 0 })

function exclusions(survey, rendered, records) {
  const campus = new Set(records.map((r) => r.building))
  const retained = new Set(rendered)
  const copies = new Map()
  const excluded = []
  survey.forEach((building, raw) => {
    if (campus.has(building)) return
    const row = { raw, status: 'excluded', originalReview: historicalExtras.has(raw) || !!building.code }
    if (row.originalReview) row.name = building.name || 'Unnumbered Hill outbuilding'
    if (retained.has(building)) {
      row.reason = 'context'
      copies.set(geometry(building), raw)
    } else if (building.code === '275') row.reason = 'landscaped'
    else if (building.code === '096C') {
      row.reason = 'merged'
      row.into = records.find((r) => r.code === building.code).raw
    } else {
      row.reason = 'duplicate'
      row.into = copies.get(geometry(building))
      if (row.into == null) throw Error('Unaccounted polygon ' + raw)
    }
    excluded.push(row)
  })
  return excluded
}

// Include courtyard walls. In this frame x points east and z points south.
// Each ring's winding determines which normal points away from the building.
function facesOf({ p, holes }) {
  const faces = []
  for (const [ring, points] of [p, ...holes].entries()) {
    const end = (i) => points[(i + 1) % points.length]
    const area = points.reduce((a, [x, z], i) => a + x * end(i)[1] - z * end(i)[0], 0)
    const sign = Math.sign(area) * (ring ? -1 : 1)
    for (const [edge, [x, z]] of points.entries()) {
      const [u, v] = end(edge)
      if (u === x && v === z) continue
      const angle = Math.atan2(sign * (v - z), sign * (u - x))
      const side = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(Math.round(angle * 4 / Math.PI) + 8) % 8]
      faces.push({ ring, edge, side, from: [x, z], to: [u, v] })
    }
  }
  return faces
}

function review(item, reviews, pending) {
  if (!pending.delete(item.id)) return item
  const { status, source, date, confidence, observation, artifact, revision, next } = reviews[item.id] ?? {}
  if (!Object.hasOwn(states(), status) || !['low', 'medium', 'high'].includes(confidence) ||
      ![source, observation, next].every((x) => typeof x === 'string' && x.trim()) ||
      (revision !== undefined && !(typeof revision === 'string' && revision.trim())) ||
      !/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date ||
      (status === 'verified' && !(typeof artifact === 'string' && artifact.trim())))
    throw Error('Invalid review for ' + item.id)
  return { ...item, status, source, date, confidence, observation, artifact, revision, next }
}

export function campusCoverage(raw, points, grid, reviews = {}) {
  const data = structuredClone(raw)
  const survey = data.buildings
  broadSite(data)
  for (const b of data.buildings) placeBuilding(b, grid.elevation)
  const visits = directory(points, data.buildings, waterEdges(data))
  const { records, summary } = modelIndex(survey, catalog(data.roomFootprints, visits))
  const excluded = exclusions(survey, data.buildings, records)
  const pending = new Set(Object.keys(reviews))
  const status = {
    footprints: { ...states(), excluded: excluded.length },
    faces: states(), entrances: states(), rooms: states(), links: states(), floors: states(),
  }
  const goals = new Map(records.map((record) => [record, new Map()]))
  for (const place of visits) {
    const candidates = records.filter((r) => r.code === place.code)
    if (!candidates.length) continue
    for (const goal of approaches(place)) {
      const record = nearestFootprint(candidates, ...goal.position, Infinity)
      goals.get(record).set(goal.position.join(','), goal)
    }
  }
  const footprints = records.map((record) => {
    const { raw, code, name, view, model, peak, note, building, spaces } = record
    const id = code + '/' + raw
    const item = (part, source, next, props) =>
      review({ id: id + '/' + part, status: 'unverified', confidence: 'low', date: null,
        source, next, ...props }, reviews, pending)
    const faces = facesOf(building).map((face) =>
      item('face/' + face.ring + '/' + face.edge, 'docs/exterior-ledger.md',
        'Compare this edge to a dated view. Check visibility first.', face))
    const entrances = [], rooms = [], links = [], floors = []
    for (const { position, name, entry } of goals.get(record).values()) {
      const key = position.join(',')
      const source = 'src/wayfinding/approaches.js'
      if (entry) entrances.push(item('entry/' + key, source, 'Check door, grade and alignment.',
        { position, name, status: 'estimated' }))
      links.push(item('route/' + key, source, 'Walk and ride to the target. Check final clearance.',
        { kind: entry ? 'approach' : 'viewpoint', name, from: 'campus', to: position }))
    }
    for (const room of record.rooms) {
      const key = roomKey(room)
      rooms.push(item('room/' + key, 'docs/interior-references.md',
        'Compare the entry and a reverse view.', { key, title: roomLabel(room), evidence: roomEvidence(room),
          status: key === '053' ? 'unverified' : 'estimated' }))
      if (key === '043') for (const floor of libraryFloors) {
        if (floor.key === key) continue
        floors.push(item('floor/' + floor.key, 'src/world/fairchild/fairchildPlan.js',
          'Does this level match its floor plan and a dated view?', { key: floor.key, title: floor.title }))
        links.push(item('link/' + floor.key, 'src/world/fairchild/fairchildPlan.js', 'Check both floor transfers.',
          { kind: 'library floor', from: key, to: floor.key, view: '#inside-' + floor.key, status: 'estimated' }))
      }
    }
    for (const { key, title, view, evidence } of spaces) {
      const source = code === '014' ? 'docs/bechtel-residence.md' :
        code === '032' ? 'docs/techhub.md' :
        code === '040' ? 'docs/dabney-library.md' :
        code === '046' ? 'docs/cast.md' :
        code === '054' ? 'docs/lloyd.md' :
        code === '099' ? 'docs/avery-library.md' : 'docs/hameetman-center.md'
      rooms.push(item('room/' + key, source, 'Compare at eye height. Record estimated parts.',
        { key, title, evidence, view, date: ['032','040','046','054','099'].includes(code) ? '2026-12-30' : '2026-12-26',
          status: key === '051-4' ? 'unverified' : 'estimated' }))
      const threshold = thresholds[key]
      links.push(threshold
        ? item('link/' + key, 'src/map/places.js', 'Walk both ways and compare the shared threshold.',
          { ...threshold, to: key, status: 'estimated' })
        : item('link/' + key, source, 'Seek a continuous walk or plan before connecting.',
          { from: code, to: key, kind: 'picker only', status: 'unverified' }))
    }
    const gaps = []
    if (!peak) gaps.push('roof sample')
    if (!entrances.length) gaps.push('entrance')
    if (!rooms.length) gaps.push('room')
    if (!links.some((link) => link.kind === 'approach')) gaps.push('entrance route')
    for (const [key, group] of Object.entries({ faces, entrances, rooms, links, floors }))
      for (const feature of group) status[key][feature.status]++
    const footprint = review({ id, raw, code, name, view, status: 'unverified', confidence: 'low', date: null,
      source: 'docs/exterior-ledger.md', next: 'Do the outline and height match a dated view or official map?',
      note, height: { model: Number(model), return: peak ? Number(peak) : null },
      faces, entrances, rooms, links, floors, gaps }, reviews, pending)
    status.footprints[footprint.status]++
    return footprint
  })
  if (pending.size) throw Error('Unknown review ID ' + [...pending].join(', '))
  return {
    summary: { ...summary, raw: survey.length, rendered: data.buildings.length,
      context: excluded.filter((r) => r.reason === 'context').length,
      originalReview: survey.filter((b, i) => b.code || b.cat || historicalExtras.has(i)).length,
      duplicates: excluded.filter((r) => r.reason === 'duplicate').length },
    status, footprints, excluded,
  }
}
