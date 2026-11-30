/// <reference types="node" />
import assert from 'node:assert/strict'
import test from 'node:test'
import { level3ClassroomAccess, level3ClassroomConnections } from './level3ClassroomAccess'
import { schoolLocations } from './schoolLocations'
import { findWrittenRoute, resolveRoomId, validateWrittenConnections, writtenConnections } from './writtenRoutes'
import { findDirections } from './routeDirections'

const preview = { allowProposed: true }

test('every positioned Level 3 destination has explicit conceptual hallway access', () => {
  const mapped = schoolLocations.filter(l => l.floor === 3 && !l.isWaypoint && l.type !== 'staircase'
    && l.mapReference?.roomIdentityConfirmed && l.mapReference.position)
  assert.deepEqual(level3ClassroomAccess.map(([id]) => id).sort(), mapped.map(l => l.id).sort())
  assert.equal(level3ClassroomConnections.length, mapped.length * 2)
  assert.equal(level3ClassroomConnections.length, 110)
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
  for (const [from, to, via] of [
    ['high-school-office', 'r-305', 'l3-stair-east'], ['middle-school-languages', 'w-302', 'l3-science-east'],
    ['o-343', 'osa-corner', 'l3-orange-sw'],
    ['o-314', 'w-301', 'l3-orange-ne'], ['o-324', 'o-327', 'l3-orange-se'], ['o-325', 'sld-pod', 'l3-orange-sw'],
    ['o-348', 'o-325', 'l3-orange-sw'],
    ['w-310', 'r-301', 'l3-science-nw'], ['w-314', 'o-326', 'l3-science-ne'],
  ] as const) {
    assert.ok(findWrittenRoute(from, to, preview)?.path.includes(via), `${from} -> ${to}`)
    assert.ok(findWrittenRoute(to, from, preview)?.path.includes(via), `${to} -> ${from}`)
  }
  const office = findDirections('high-school-office', 'o-326', preview)
  assert.ok(office.status === 'found')
  assert.match(office.steps[0], /Leave High School Office/)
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
  for (const id of ['mellon-library', 'cafeteria', 'bookstore', 'robotics-room']) {
    assert.equal(findWrittenRoute(id, 'o-326', preview), null)
  }
  const connection = level3ClassroomConnections[0]
  for (const bad of [
    { ...connection, to: 'o-326' },
    { ...connection, kind: 'stairs' as const },
    { ...connection, assumedAccess: { ...connection.assumedAccess!, roomId: 'robotics-room' } },
    { ...connection, assumedAccess: { ...connection.assumedAccess!, hallwayId: 'w-302' } },
  ]) {
    assert.equal(validateWrittenConnections([bad])[0].status, 'invalid')
    assert.equal(findWrittenRoute(bad.from, bad.to, { ...preview, connections: [bad] }), null)
  }
})

test('W-310–W-314 are the outer north row, outside the science pod, numbered west to east', () => {
  const rooms = ['w-310', 'w-311', 'w-312', 'w-313', 'w-314'].map(id => schoolLocations.find(l => l.id === id)!)
  const corridorY = schoolLocations.find(l => l.id === 'l3-science-nw')!.mapReference!.position!.y
  const xs = rooms.map(r => r.mapReference!.position!.x)
  assert.deepEqual(xs, [...xs].sort((a, b) => a - b))
  for (const room of rooms) {
    assert.equal(room.podId, 'white')
    assert.ok(room.mapReference!.position!.y < corridorY)
  }
  assert.deepEqual(rooms.map(r => r.category), ['learning-support', 'learning-support', undefined, 'student-support', 'student-support'])
  assert.match(rooms[3].displayName, /Hosier/)
  // Never routed through the science pod interior: W-310 to W-314 stays on the outer corridor.
  const route = findWrittenRoute('w-310', 'w-314', preview)!
  assert.deepEqual(route.path, ['w-310', 'l3-science-nw', 'l3-science-ne', 'w-314'])
})

test('a room passed through mid-route is a checkpoint, not a destination to enter', () => {
  const directions = findDirections('w-313', 'w-302', preview)
  assert.ok(directions.status === 'found')
  assert.equal(directions.steps[0], 'Leave W-313 and enter the hallway.')
  const middle = directions.steps.slice(1, -1).join(' ')
  assert.ok(!/enter the room/.test(middle), middle)
  assert.ok(!/^Leave /.test(directions.steps.slice(1).join('\n')))
})

test('department rooms, the SLD testing room and O-348 keep their roles and placements', () => {
  const room = (id: string) => schoolLocations.find(l => l.id === id)!
  for (const id of ['o-312', 'o-314']) assert.equal(room(id).displayName, 'Social Studies Department Room')
  for (const id of ['o-324', 'o-327']) assert.equal(room(id).displayName, 'English Department Room')
  assert.equal(room('o-325').roomNumber, 'O-325A')
  assert.equal(room('o-325').category, 'learning-support')
  assert.equal(resolveRoomId('o-325a'), 'o-325')
  // O-324 shares O-327's corridor junction; O-325A shares SLD's.
  const junction = (id: string) => level3ClassroomAccess.find(([r]) => r === id)![1]
  assert.equal(junction('o-324'), junction('o-327'))
  assert.equal(junction('o-325'), junction('sld-pod'))
  assert.equal(junction('o-348'), junction('o-325'))
  // O-348 sits below O-343 in the same west column, across the corridor from O-325A.
  assert.ok(room('o-348').mapReference!.position!.y > room('o-343').mapReference!.position!.y)
  assert.ok(room('o-348').mapReference!.position!.y < room('o-325').mapReference!.position!.y)
})
