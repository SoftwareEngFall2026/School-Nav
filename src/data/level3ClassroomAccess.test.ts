/// <reference types="node" />
import assert from 'node:assert/strict'
import test from 'node:test'
import { level3ClassroomAccess, level3ClassroomConnections } from './level3ClassroomAccess'
import { schoolLocations } from './schoolLocations'
import { findWrittenRoute, validateWrittenConnections, writtenConnections } from './writtenRoutes'
import { findDirections } from './routeDirections'

const preview = { allowProposed: true }

test('every positioned Level 3 destination has explicit conceptual hallway access', () => {
  const mapped = schoolLocations.filter(l => l.floor === 3 && !l.isWaypoint && l.type !== 'staircase'
    && l.mapReference?.roomIdentityConfirmed && l.mapReference.position)
  assert.deepEqual(level3ClassroomAccess.map(([id]) => id).sort(), mapped.map(l => l.id).sort())
  assert.equal(level3ClassroomConnections.length, mapped.length * 2)
  assert.equal(level3ClassroomConnections.length, 86)
  assert.equal(new Set(writtenConnections.map(c => c.id)).size, writtenConnections.length)
  for (const result of validateWrittenConnections(level3ClassroomConnections)) {
    assert.equal(result.status, 'pending', JSON.stringify(result.errors))
    assert.deepEqual(result.errors, [])
    assert.equal(result.connection.mapPath, undefined)
    assert.equal(result.connection.durationSeconds, undefined)
    assert.equal(result.connection.distanceMeters, undefined)
  }
})

test('east Orange Pod rooms, OSA, SLD and Learning Commons join the proposed network', () => {
  for (const [from, to, via] of [
    ['o-317', 'w-307a', 'l3-orange-entry'], ['osa-corner', 'r-301', 'l3-orange-sw'],
    ['learning-commons', 'o-323', 'l3-science-sw'], ['sld-pod', 'learning-commons', 'l3-orange-entry'],
  ] as const) {
    const route = findWrittenRoute(from, to, preview)!
    assert.ok(route, `${from} -> ${to}`)
    assert.equal(route.verification, 'proposed')
    assert.ok(route.path.includes(via))
    assert.equal(findWrittenRoute(from, to), null)
  }
  const directions = findDirections('learning-commons', 'w-301', preview)
  assert.ok(directions.status === 'found')
  assert.match(directions.steps[0], /Leave Learning Commons/)
  const osa = findDirections('osa-corner', 'o-326', preview)
  assert.ok(osa.status === 'found')
  assert.match(osa.steps[0], /Leave O-336/)
})

test('all previously supported classroom pairs retain conceptual routes in both directions', () => {
  for (const [from] of level3ClassroomAccess) {
    for (const [to] of level3ClassroomAccess) {
      if (from === to) continue
      const route = findWrittenRoute(from, to, preview)
      assert.ok(route, `${from} -> ${to}`)
      assert.equal(route.verification, 'proposed')
      assert.equal(route.path[0], from)
      assert.equal(route.path.at(-1), to)
    }
  }
})

test('cross-pod journeys use the hallway network and appear as proposed directions', () => {
  const route = findWrittenRoute('w-307a', 'o-326', preview)!
  assert.ok(route.path.includes('l3-orange-entry'))
  assert.equal(route.connections[0].id, 'w-307a-to-hallway')
  assert.equal(route.connections.at(-1)!.id, 'hallway-to-o-326')
  const directions = findDirections('w-307a', 'o-326', preview)
  assert.ok(directions.status === 'found' && directions.verification === 'proposed')
  assert.match(directions.steps[0], /Leave W-307A/)
  assert.match(directions.steps.at(-1)!, /O-326.*enter the room/)
  assert.equal(directions.totalSeconds, undefined)
  assert.equal(findWrittenRoute('w-307a', 'o-326'), null)
  assert.equal(findWrittenRoute('w-307a', 'o-326', {
    ...preview, connections: writtenConnections.filter(c => c.id !== 'w-307a-to-hallway'),
  }), null)
})

test('unpositioned rooms and other floors remain outside the conceptual access model', () => {
  for (const id of ['o-343', 'o-324', 'w-310', 'mellon-library']) {
    assert.equal(findWrittenRoute(id, 'o-326', preview), null)
  }
  const connection = level3ClassroomConnections[0]
  for (const bad of [
    { ...connection, to: 'o-326' },
    { ...connection, kind: 'stairs' as const },
    { ...connection, assumedAccess: { ...connection.assumedAccess!, roomId: 'o-343' } },
    { ...connection, assumedAccess: { ...connection.assumedAccess!, hallwayId: 'w-302' } },
  ]) {
    assert.equal(validateWrittenConnections([bad])[0].status, 'invalid')
    assert.equal(findWrittenRoute(bad.from, bad.to, { ...preview, connections: [bad] }), null)
  }
})
