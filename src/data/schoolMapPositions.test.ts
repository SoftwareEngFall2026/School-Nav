/// <reference types="node" />
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { floorMapSections, schoolFloorMaps, schoolLocations, schoolStaircases, validateGraph } from './schoolLocations'
import type { SchoolLocation } from './schoolLocations'
import { findWrittenRoute, resolveRoomId, validateWrittenConnections, writtenConnections } from './writtenRoutes'
import { level3ClassroomConnections } from './level3ClassroomAccess'

const confirmedIds = [
  'w-301', 'w-302', 'w-303', 'w-304', 'w-306', 'w-307', 'w-307a', 'w-308', 'w-309',
  'w-310', 'w-311', 'w-312', 'w-313', 'w-314',
  'r-301', 'r-302', 'r-303', 'r-304', 'r-305', 'r-306',
  'o-303', 'o-304', 'o-305', 'o-306', 'o-307', 'o-308', 'o-309', 'o-311', 'o-312', 'o-313', 'o-314', 'o-324', 'o-325', 'o-348',
  'o-315', 'o-316', 'o-317', 'o-318', 'o-320', 'o-321', 'o-322', 'o-323',
  'o-343', 'osa-corner', 'sld-pod', 'learning-commons', 'high-school-office', 'middle-school-languages', 'red-staircase', 'orange-staircase', 'yellow-staircase',
  'o-319', 'o-326', 'o-327', 'o-328', 'o-329', 'o-344', 'o-345',
]

test('only visually confirmed Level 3 IDs receive bounded interior positions', () => {
  const mapped = schoolLocations.filter(l => !l.isWaypoint && l.mapReference?.position)
  assert.deepEqual(mapped.map(l => l.id).sort(), [...confirmedIds].sort())
  for (const location of mapped) {
    const reference = location.mapReference!
    assert.equal(location.floor, 3)
    assert.equal(reference.mapId, 'level-3')
    assert.equal(reference.roomIdentityConfirmed, true)
    for (const coordinate of Object.values(reference.position!)) {
      assert.ok(Number.isFinite(coordinate) && coordinate >= 0 && coordinate <= 1)
    }
  }
  assert.equal(new Set(schoolLocations.map(l => l.id)).size, schoolLocations.length)
  const roomNumbers = schoolLocations.flatMap(l => l.roomNumber ? [l.roomNumber] : [])
  assert.equal(new Set(roomNumbers).size, roomNumbers.length)
})

test('user-corrected science W rooms and orange O rooms have separate confirmed positions', () => {
  const section = floorMapSections.find(s => s.id === 'level-3')!
  for (const number of [306, 307, 308, 309]) {
    const orange = schoolLocations.find(l => l.id === `o-${number}`)!
    const white = schoolLocations.find(l => l.id === `w-${number}`)!
    for (const room of [orange, white]) {
      assert.equal(room.mapReference?.roomIdentityConfirmed, true)
      assert.ok(section.identifiedLocations.includes(room))
    }
    assert.equal(orange.podId, 'orange')
    assert.equal(white.podId, 'white')
    assert.notDeepEqual(orange.mapReference!.position, white.mapReference!.position)
    assert.ok(white.mapReference!.positionDescription.includes('blue'))
    assert.ok(white.mapReference!.position!.x < orange.mapReference!.position!.x)
  }
})

test('retained PNG matches the declared full-page coordinate reference', () => {
  const map = schoolFloorMaps['level-3']
  const png = readFileSync(`public${map.imageUrl}`)
  assert.equal(png.subarray(1, 4).toString(), 'PNG')
  assert.equal(png.readUInt32BE(16), map.imageWidth)
  assert.equal(png.readUInt32BE(20), map.imageHeight)
})

test('new annotated rooms have no invented graph nodes or subjects', () => {
  for (const id of ['o-319', 'o-344']) {
    const room = schoolLocations.find(l => l.id === id)!
    assert.equal(room.floor, 3)
    assert.equal(room.podId, 'orange')
    assert.equal(room.nodeNumber, undefined)
    assert.equal(room.category, undefined)
  }
  assert.equal(schoolLocations.filter(l => l.nodeNumber !== undefined).length, 82)
  assert.deepEqual(validateGraph().unknownNodeReferences, [])
})


test('revised labels separate W-307A from W-307; O-343 is the counselor office across from OSA', () => {
  const room = (id: string) => schoolLocations.find(l => l.id === id)!
  assert.deepEqual(room('w-307a').mapReference?.position, { x: 0.3431, y: 0.5350 })
  assert.deepEqual(room('w-307').mapReference?.position, { x: 0.3500, y: 0.5665 })
  assert.equal(room('w-307a').nodeNumber, undefined)
  assert.equal(room('w-307').nodeNumber, 52)
  assert.deepEqual(room('o-329').mapReference?.position, { x: 0.6014, y: 0.5822 })
  const counselor = room('o-343')
  assert.equal(counselor.roomNumber, 'O-343')
  assert.equal(resolveRoomId('O-343'), 'o-343')
  assert.equal(counselor.nodeNumber, undefined)
  assert.equal(counselor.category, 'student-support')
  assert.notDeepEqual(counselor.mapReference?.position, room('o-329').mapReference?.position)
  // West of the corridor is OSA; O-343 sits just east of it, beside O-329.
  assert.ok(counselor.mapReference!.position!.x > room('osa-corner').mapReference!.position!.x)
  assert.ok(counselor.mapReference!.position!.x < room('o-329').mapReference!.position!.x)
  assert.ok(floorMapSections.find(s => s.id === 'level-3')!.identifiedLocations.includes(counselor))
  for (const id of ['o-326', 'o-327', 'o-328', 'o-329']) {
    assert.equal(room(id).nodeNumber, undefined)
  }
})

test('south Orange Pod markers stay in their distinct annotated rooms', () => {
  // Full-page pixel bounds visually checked against Level 3 (8).pdf.
  for (const [id, left, right] of [
    ['o-326', 2345, 2470], ['o-327', 2295, 2340], ['o-328', 2195, 2290],
  ] as const) {
    const position = schoolLocations.find(l => l.id === id)!.mapReference!.position!
    assert.ok(position.x * 3600 > left && position.x * 3600 < right)
    assert.ok(position.y * 2542 > 1620 && position.y * 2542 < 1700)
  }
})

test('revised map source and blue science annotations retain White Pod identity', () => {
  const map = schoolFloorMaps['level-3']
  assert.equal(map.sourceFileName, 'Level 3 (11).pdf')
  assert.equal(map.annotationColors.white, 'blue')
  assert.equal(readFileSync(`public${map.sourceUrl}`).subarray(0, 5).toString(), '%PDF-')
  for (const id of ['w-307', 'w-307a', 'w-308', 'w-309']) {
    assert.equal(schoolLocations.find(l => l.id === id)!.podId, 'white')
  }
})


test('large areas reuse graph identities and expose one room code each without internal destinations', () => {
  for (const [id, number, code] of [['osa-corner', 17, 'O-336'], ['sld-pod', 80, 'O-330']] as const) {
    const location = schoolLocations.find(l => l.id === id)!
    assert.equal(location.nodeNumber, number)
    assert.equal(location.type, 'area')
    assert.equal(location.roomNumber, code)
    assert.equal(resolveRoomId(code), id)
    assert.equal(schoolLocations.filter(l => l.roomNumber === code).length, 1)
    assert.match(location.mapReference!.positionDescription, /boundary is not an entrance/)
    // One representative access link each; internal rooms stay non-destinations.
    assert.deepEqual(level3ClassroomConnections.filter(c => c.from === id || c.to === id).map(c => c.id).sort(),
      [`${id}-to-hallway`, `hallway-to-${id}`].sort())
  }
})

test('purple footprints use staircase identities without inventing landings or travel edges', () => {
  assert.deepEqual(schoolStaircases.map(s => s.id).sort(), ['orange-staircase', 'red-staircase', 'yellow-staircase'])
  for (const staircase of schoolStaircases) {
    const marker = schoolLocations.find(l => l.id === staircase.id)!
    assert.equal(marker.type, 'staircase')
    assert.equal(marker.staircaseId, staircase.id)
    assert.equal(marker.floor, 3)
    assert.equal(marker.nodeNumber, undefined)
    assert.match(marker.mapReference!.positionDescription, /entrance need review/)
    assert.ok(!writtenConnections.some(c => c.from === marker.id || c.to === marker.id))
    assert.equal(findWrittenRoute('w-307a', marker.id, { allowProposed: true }), null)
    assert.equal(findWrittenRoute(marker.id, 'mellon-library', { allowProposed: true }), null)
  }
  assert.deepEqual(schoolStaircases.find(s => s.id === 'red-staircase')!.confirmedServedFloors, [3, 2, 1])
  for (const id of ['orange-staircase', 'yellow-staircase']) {
    assert.deepEqual(schoolStaircases.find(s => s.id === id)!.confirmedServedFloors, [3])
  }
  assert.equal(schoolLocations.filter(l => l.type === 'staircase-landing').length, 0)
})

test('future stair landings reuse the existing connection model with identity and floor validation', () => {
  // Synthetic fixtures only: no Level 2 landing is added to the real catalogue.
  const landing = (id: string, floor: number): SchoolLocation => ({
    id, floor, staircaseId: 'red-staircase', type: 'staircase-landing',
    displayName: id, buildingId: 'main-school', isWaypoint: true,
  })
  const upper = landing('fixture-red-3', 3), lower = landing('fixture-red-2', 2)
  const connection = { id: 'fixture-descent', from: upper.id, to: lower.id, kind: 'stairs' as const,
    direction: 'Fixture: descend to Level 2.', connectivityReviewed: true, instructionReviewed: true }
  assert.equal(validateWrittenConnections([connection], [upper, lower])[0].status, 'ready')
  for (const bad of [
    { ...lower, staircaseId: 'orange-staircase' as const },
    { ...lower, floor: 0 }, { ...lower, floor: undefined },
    { ...lower, staircaseId: undefined }, { ...lower, type: 'staircase' as const },
  ]) assert.equal(validateWrittenConnections([connection], [upper, bad])[0].status, 'invalid')
  const pending = validateWrittenConnections([{ ...connection, connectivityReviewed: false }], [upper, lower])[0]
  assert.equal(pending.status, 'pending')
  assert.equal(findWrittenRoute('w-307a', 'mellon-library', { allowProposed: true }), null)
})
