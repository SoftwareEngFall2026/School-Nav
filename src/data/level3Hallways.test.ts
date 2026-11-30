/// <reference types="node" />
import assert from 'node:assert/strict'
import test from 'node:test'
import { level3HallwayConnections as connections, level3HallwayLocations as locations } from './level3Hallways'
import { findWrittenRoute, validateWrittenConnections } from './writtenRoutes'
import { schoolEdges, schoolLocations, schoolFloorMaps } from './schoolLocations'
import { findDirections } from './routeDirections'

const preview = { allowProposed: true, connections }

test('Level 3 hallway records are valid pending proposals with distinct IDs and no invented measurements', () => {
  assert.equal(locations.length, 19)
  assert.equal(connections.length, 48)
  assert.equal(new Set(connections.map(c => c.id)).size, connections.length)
  assert.equal(new Set(schoolLocations.map(l => l.id)).size, schoolLocations.length)
  assert.equal(schoolEdges.length, 187)
  assert.equal(schoolLocations.filter(l => l.nodeNumber !== undefined).length, 82)
  assert.equal(schoolFloorMaps['level-3'].annotationColors.hallway, 'green')
  for (const location of locations) {
    assert.ok(schoolLocations.includes(location))
    assert.equal(location.floor, 3)
    assert.equal(location.isWaypoint, true)
    assert.equal(location.nodeNumber, undefined)
    assert.equal(location.roomNumber, undefined)
  }
  for (const result of validateWrittenConnections(connections)) {
    assert.equal(result.status, 'pending', JSON.stringify(result.errors))
    assert.deepEqual(result.errors, [])
    assert.equal(result.connection.distanceMeters, undefined)
    assert.equal(result.connection.durationSeconds, undefined)
    assert.equal(result.connection.kind, 'hallway')
  }
})

test('green pod overlaps connect science, Red and Orange hallways in proposed preview only', () => {
  const route = findWrittenRoute('l3-science-west', 'l3-orange-se', preview)!
  assert.equal(route.verification, 'proposed')
  assert.deepEqual(findWrittenRoute('l3-science-west', 'l3-orange-se', { allowProposed: true })?.path, route.path)
  assert.ok(route.path.includes('l3-science-east'))
  assert.ok(route.path.includes('l3-orange-entry'))
  assert.ok(route.path.includes('l3-orange-west'))
  assert.ok(findWrittenRoute('l3-red-west', 'l3-orange-ne', preview))
  assert.ok(findWrittenRoute('l3-orange-se', 'l3-science-west', preview))
  assert.equal(findWrittenRoute('l3-science-west', 'l3-orange-se'), null)
  const directions = findDirections('l3-science-west', 'l3-orange-se', preview)
  assert.ok(directions.status === 'found' && directions.verification === 'proposed')
  assert.equal(directions.totalSeconds, undefined)
})

test('loops preserve alternate passages, but removing the Orange entrance isolates that pod', () => {
  const withoutTop = connections.filter(c => !['l3-science-nw', 'l3-science-ne'].includes(c.from)
    && !['l3-science-nw', 'l3-science-ne'].includes(c.to))
  const route = findWrittenRoute('l3-science-west', 'l3-orange-ne', { ...preview, connections: withoutTop })!
  assert.ok(route.path.includes('l3-science-sw'))
  const isolated = connections.filter(c => c.from !== 'l3-orange-entry' && c.to !== 'l3-orange-entry')
  assert.equal(findWrittenRoute('l3-science-west', 'l3-orange-ne', { ...preview, connections: isolated }), null)
  for (const c of connections) {
    const reverse = connections.find(r => r.from === c.to && r.to === c.from
      && JSON.stringify(r.mapPath?.points) === JSON.stringify([...c.mapPath!.points].reverse()))
    assert.ok(reverse)
  }
})

test('traced hallways do not invent classroom door access or inter-floor routes', () => {
  for (const id of ['w-307a', 'w-301', 'r-301', 'o-326', 'o-329', 'mellon-library']) {
    assert.equal(findWrittenRoute(id, 'l3-orange-entry', preview), null)
  }
  assert.ok(connections.every(c => c.kind !== 'stairs'))
})

test('map provenance cannot authorize invalid geometry, classroom shortcuts or another floor', () => {
  const c = connections[0]
  const bad = [
    { ...c, mapPath: { ...c.mapPath!, points: [] } },
    { ...c, mapPath: { ...c.mapPath!, points: [{ x: NaN, y: 0 }, c.mapPath!.points[1]] } },
    { ...c, mapPath: { ...c.mapPath!, points: [{ x: 2, y: 0 }, c.mapPath!.points[1]] } },
    { ...c, mapPath: { ...c.mapPath!, points: [...c.mapPath!.points].reverse() } },
    { ...c, mapPath: { ...c.mapPath!, mapId: 'level-2' as const } },
    { ...c, from: 'w-301' },
  ]
  for (const record of bad) {
    assert.equal(validateWrittenConnections([record])[0].status, 'invalid')
    assert.equal(findWrittenRoute(record.from, record.to, { allowProposed: true, connections: [record] }), null)
  }
})
