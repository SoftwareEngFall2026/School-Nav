/// <reference types="node" />
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { floorMapSections, schoolFloorMaps, schoolLocations, validateGraph } from './schoolLocations'

const confirmedIds = [
  'w-301', 'w-302', 'w-303', 'w-304', 'w-306', 'w-307', 'w-308', 'w-309',
  'r-301', 'r-302', 'r-303', 'r-304', 'r-305', 'r-306',
  'o-303', 'o-304', 'o-305', 'o-306', 'o-307', 'o-308', 'o-309', 'o-311', 'o-312', 'o-313',
  'o-319', 'o-343', 'o-344', 'o-345',
]

test('only visually confirmed Level 3 IDs receive bounded interior positions', () => {
  const mapped = schoolLocations.filter(l => l.mapReference?.position)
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
    assert.ok(white.mapReference!.positionDescription.includes('corrected to W by the user'))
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
  for (const id of ['o-319', 'o-343', 'o-344']) {
    const room = schoolLocations.find(l => l.id === id)!
    assert.equal(room.floor, 3)
    assert.equal(room.podId, 'orange')
    assert.equal(room.nodeNumber, undefined)
    assert.equal(room.category, undefined)
  }
  assert.equal(schoolLocations.filter(l => l.nodeNumber !== undefined).length, 82)
  assert.deepEqual(validateGraph().unknownNodeReferences, [])
})
