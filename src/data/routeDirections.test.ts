/// <reference types="node" />
import assert from 'node:assert/strict'
import test from 'node:test'
import { findDirections, formatSeconds, generateWalkingInstructions } from './routeDirections'
import { findWrittenRoute, writtenConnections } from './writtenRoutes'
import type { WrittenConnection } from './writtenRoutes'
import { findRoute } from './schoolLocations'

// Synthetic approval exercises mechanics; real records remain pending.
// The original W-301 → W-302 → W-303 legacy proposals.
const legacyW = writtenConnections.filter(c => ['w-301-to-w-302', 'w-302-to-w-303'].includes(c.id))
const fixtures: readonly WrittenConnection[] = legacyW.map((c, i) => ({
  ...c, kind: 'hallway', direction: `Fixture instruction ${i + 1}`,
  connectivityReviewed: true, instructionReviewed: true,
}))

test('W-301 to W-303 is an ordered proposal, unavailable as approved navigation', () => {
  assert.deepEqual(findDirections('w-301', 'w-303'), { status: 'no-route' })
  const result = findDirections('w-301', 'w-303', { allowProposed: true })
  assert.ok(result.status === 'found' && result.verification === 'proposed')
  assert.deepEqual(result.connectionIds, ['w-301-to-w-302', 'w-302-to-w-303'])
  // Untraced legacy segments name the next room; W-302 is passed, not entered.
  assert.deepEqual(result.steps, ['Leave W-301, then walk to W-302, but do not go in.', 'Walk to W-303 and go in.'])
  assert.equal(result.totalSeconds, undefined)
  assert.ok(result.steps.every(step => !step.includes('Enter W-302')))
})

test('listed Level 2 adjacency gives Mill and Robotics Room proposed routes both ways', () => {
  for (const [from, to] of [['mill', 'robotics-room'], ['robotics-room', 'mill']]) {
    assert.deepEqual(findDirections(from, to), { status: 'no-route' })
    const result = findDirections(from, to, { allowProposed: true })
    assert.ok(result.status === 'found' && result.verification === 'proposed')
    assert.deepEqual(result.connectionIds, [`${from}-to-${to}`])
  }
  // Floor 2 is not joined to Level 3 without a reviewed stair record.
  assert.equal(findWrittenRoute('mill', 'w-301', { allowProposed: true }), null)
})

test('approved records route in travel order, not input order', () => {
  const result = findDirections('w-301', 'w-303', { connections: [...fixtures].reverse() })
  assert.ok(result.status === 'found' && result.verification === 'approved')
  assert.deepEqual(result.steps, ['Fixture instruction 1', 'Fixture instruction 2'])
  const route = findWrittenRoute('w-301', 'w-303', { connections: fixtures })!
  assert.deepEqual(route.path, ['w-301', 'w-302', 'w-303'])
  assert.equal(route.connections[0], fixtures[0])
})

test('removing either segment removes the route; no old fixed-pair fallback survives', () => {
  for (const removed of fixtures) {
    assert.deepEqual(findDirections('w-301', 'w-303', {
      connections: fixtures.filter(c => c.id !== removed.id),
    }), { status: 'no-route' })
  }
  assert.deepEqual(findDirections('w-301', 'w-302', { connections: [] }), { status: 'no-route' })
})

test('additional connection data supplies an alternative path without routing changes', () => {
  const alternative = { ...fixtures[0], id: 'fixture-alternative', to: 'w-303', direction: 'Alternative fixture' }
  const result = findDirections('w-301', 'w-303', { connections: [...fixtures, alternative] })
  assert.ok(result.status === 'found')
  assert.deepEqual(result.connectionIds, ['fixture-alternative'])
})

test('reverse travel requires separate directed records', () => {
  assert.equal(findDirections('w-303', 'w-301', { connections: fixtures, allowProposed: true }).status, 'no-route')
  const reverse = fixtures.map(c => ({ ...c, id: `${c.id}-reverse`, from: c.to, to: c.from }))
  assert.equal(findDirections('w-303', 'w-301', { connections: reverse }).status, 'found')
})

test('pending, invalid and duplicate records cannot become approved directions', () => {
  for (const bad of [
    { ...fixtures[0], connectivityReviewed: false },
    { ...fixtures[0], direction: '' },
    { ...fixtures[0], durationSeconds: -1 },
  ]) assert.equal(findDirections('w-301', 'w-303', { connections: [bad, fixtures[1]] }).status, 'no-route')
  assert.equal(findDirections('w-301', 'w-303', {
    connections: [fixtures[0], fixtures[0], fixtures[1]], allowProposed: true,
  }).status, 'no-route')
})

test('preview rejects missing instructions, invalid measurements and invented adjacency', () => {
  for (const bad of [
    { ...writtenConnections[0], direction: '' },
    { ...writtenConnections[0], durationSeconds: NaN },
    { ...writtenConnections[0], from: 'r-301', to: 'w-302' },
  ]) assert.notEqual(findDirections(bad.from, 'w-303', {
    connections: [bad, writtenConnections[1]], allowProposed: true,
  }).status, 'found')
})

test('unknown IDs are checked before same-place and unmapped classifications', () => {
  for (const pair of [['unknown', 'unknown'], ['unknown', 'w-301'], ['', 'w-301']]) {
    assert.deepEqual(findDirections(pair[0], pair[1]), { status: 'unknown-location' })
  }
  assert.equal(findRoute('unknown', 'unknown'), null)
  assert.deepEqual(findDirections('w-301', 'w-301'), { status: 'same-place' })
  assert.deepEqual(findDirections('library', 'w-301'), { status: 'not-mapped', locationIds: ['library'] })
  assert.equal(findDirections('correen-hester-courtyard', 'w-301').status, 'no-route')
})

test('unfinished or unknown floor transitions are excluded even from preview', () => {
  for (const kind of [undefined, 'hallway', 'stairs'] as const) {
    assert.notEqual(findDirections('w-301', 'mellon-library', {
      connections: [{ ...writtenConnections[0], to: 'mellon-library', kind }], allowProposed: true,
    }).status, 'found')
  }
  assert.equal(findDirections('w-301', 'mellon-library', {
    connections: [{ ...fixtures[0], to: 'mellon-library' }],
  }).status, 'no-route')
  assert.equal(findDirections('w-301', 'main-entrance', {
    connections: [{ ...fixtures[0], to: 'main-entrance' }],
  }).status, 'no-route')
  assert.equal(findDirections('w-301', 'mellon-library', {
    connections: [{ ...fixtures[0], to: 'mellon-library', kind: 'stairs', direction: 'Fixture: descend to floor 2.' }],
  }).status, 'found')
})

test('reviewed data can extend to a known destination without a legacy numeric node', () => {
  const extra = { ...fixtures[1], id: 'fixture-extra', from: 'w-303', to: 'w-310' }
  assert.equal(findDirections('w-301', 'w-310', { connections: [...fixtures, extra] }).status, 'found')
})

test('preview prefers a longer approved path over an eligible pending shortcut', () => {
  const approved = [
    { ...fixtures[0], id: 'fixture-detour-a', to: 'w-304' },
    { ...fixtures[0], id: 'fixture-detour-b', from: 'w-304' },
    fixtures[1],
  ]
  const result = findDirections('w-301', 'w-303', {
    connections: [...approved, writtenConnections[0]], allowProposed: true,
  })
  assert.ok(result.status === 'found' && result.verification === 'approved')
  assert.deepEqual(result.connectionIds, approved.map(c => c.id))
})

test('only complete supplied durations are displayed, never the internal search cost', () => {
  const timed = fixtures.map(c => ({ ...c, durationSeconds: 7 }))
  const result = findDirections('w-301', 'w-303', { connections: timed })
  assert.ok(result.status === 'found')
  assert.equal(result.totalSeconds, 14)
  const partial = findDirections('w-301', 'w-303', { connections: [timed[0], fixtures[1]] })
  assert.ok(partial.status === 'found')
  assert.equal(partial.totalSeconds, undefined)
  assert.equal(formatSeconds(65), '1m 05s')
})

test('legacy graph routing retains its classroom path and placeholder weights', () => {
  const route = findRoute('w-301', 'w-303')!
  assert.deepEqual(route.path, ['w-301', 'w-302', 'w-303'])
  assert.equal(route.totalSeconds, 10)
})


// Geometry fixtures use full-image pixels, then normalize exactly as the map does.
function hallway(points: [number, number][], overrides: Partial<WrittenConnection> = {}): WrittenConnection {
  return { id: 'geometry', from: 'a', to: 'b', kind: 'hallway',
    mapPath: { mapId: 'level-3', points: points.map(([x, y]) => ({ x: x / 3600, y: y / 2542 })) },
    ...overrides }
}

test('screen-coordinate turns use pixel aspect ratio and reverse left/right correctly', () => {
  const points: [number, number][] = [[100, 100], [300, 100], [300, 300]]
  assert.deepEqual(generateWalkingInstructions([hallway(points)]).steps, [
    'Continue along the hallway.', 'At the next corner, turn right.',
  ])
  assert.deepEqual(generateWalkingInstructions([hallway([...points].reverse())]).steps, [
    'Continue along the hallway.', 'At the next corner, turn left.',
  ])
  // 26.6 degrees in pixels, although normalized coordinates would exceed 30.
  assert.deepEqual(generateWalkingInstructions([hallway([[100, 100], [200, 100], [300, 150]])]).steps,
    ['Continue along the hallway.'])
})

test('straight hallway segments and tiny drawing jogs become one instruction', () => {
  const result = generateWalkingInstructions([
    hallway([[100, 100], [200, 100]], { from: 'a', to: 'b' }),
    hallway([[200, 100], [200, 105], [300, 105]], { from: 'b', to: 'c' }),
    hallway([[300, 105], [400, 105]], { from: 'c', to: 'd' }),
  ])
  assert.deepEqual(result.steps, ['Continue along the hallway.'])
  assert.deepEqual(result.notes, [])
})

test('sharp changes and U-turns remain explicit actions', () => {
  assert.match(generateWalkingInstructions([hallway([[100, 100], [300, 100], [200, 250]])]).steps[1], /sharply right/)
  assert.match(generateWalkingInstructions([hallway([[100, 100], [300, 100], [100, 110]])]).steps[1], /U-turn/)
})

test('missing or discontinuous walking paths never acquire guessed turns', () => {
  const missing = generateWalkingInstructions([hallway([], { mapPath: undefined })])
  assert.deepEqual(missing.steps, ['Continue along the hallway.'])
  assert.match(missing.notes[0], /no traced hallway/)
  const gap = generateWalkingInstructions([
    hallway([[100, 100], [200, 100]], { from: 'a', to: 'b' }),
    hallway([[400, 400], [400, 500]], { from: 'b', to: 'c' }),
  ])
  assert.ok(!gap.steps.some(step => /Turn/.test(step)))
  assert.equal(gap.notes.length, 1)
})

test('reviewed instructions are reused, even when automatic geometry would suggest a turn', () => {
  const result = generateWalkingInstructions([hallway([[100, 100], [300, 100], [300, 300]], {
    instructionReviewed: true, direction: 'Use the reviewed passage beside reception.',
  })])
  assert.deepEqual(result.steps, ['Use the reviewed passage beside reception.'])
})

test('natural W-307A to O-326 instructions preserve the selected route and supported landmarks', () => {
  const options = { allowProposed: true }
  const route = findWrittenRoute('w-307a', 'o-326', options)!
  const before = structuredClone(route)
  const result = findDirections('w-307a', 'o-326', options)
  assert.ok(result.status === 'found' && result.verification === 'proposed')
  assert.deepEqual(result.connectionIds, route.connections.map(c => c.id))
  assert.deepEqual(route, before)
  assert.deepEqual(result.steps, [
    'Leave W-307A and follow the hallway toward W-303 and W-304.',
    'When you reach W-303 and W-304, turn left.',
    'When you reach W-302, turn right.',
    'When you reach the Orange staircase, turn right.',
    'Follow the hallway around the Orange staircase.',
    'Enter Orange Pod.',
    'When you reach O-303 and O-304, turn right.',
    'When you reach O-325A and O-328, turn left.',
    'Continue along the hallway to O-326 and go in.',
  ])
  assert.ok(!result.steps.some(s => /bend|junction|l3-|southwest|southeast/.test(s)))
  assert.match(result.notes![0], /door faces/)
  assert.ok(!result.steps.some(s => /Red staircase|Learning Commons/.test(s)))
  assert.ok(result.steps.length < route.connections.reduce((count, c) => count + (c.mapPath?.points.length ?? 1), 0))
})

test('reverse journeys recompute turns and reverse pod entrance wording', () => {
  const forward = findDirections('w-307a', 'o-326', { allowProposed: true })
  const reverse = findDirections('o-326', 'w-307a', { allowProposed: true })
  assert.ok(forward.status === 'found' && reverse.status === 'found')
  assert.equal(reverse.steps[0], 'Leave O-326 and follow the hallway toward O-316 and O-317.')
  assert.ok(reverse.steps.includes('Leave Orange Pod.'))
  assert.ok(!reverse.steps.includes('Enter Orange Pod.'))
  assert.notDeepEqual(reverse.steps, [...forward.steps].reverse())
  assert.equal(reverse.verification, 'proposed')
})

test('room access coordinates never determine an initial turn or a doorway side', () => {
  const sameHall = findDirections('o-326', 'o-327', { allowProposed: true })
  assert.ok(sameHall.status === 'found')
  assert.deepEqual(sameHall.steps, [
    'Leave O-326 and enter the hallway.',
    'Continue along the hallway to O-327 and go in.',
  ])
  const scienceOnly = findDirections('w-307a', 'w-303', { allowProposed: true })
  assert.ok(scienceOnly.status === 'found')
  assert.ok(!scienceOnly.steps.some(s => /staircase|Orange Pod/.test(s)))
})

test('turns and headings name rooms at the junction, never the start or destination', () => {
  const result = findDirections('w-303', 'w-306', { allowProposed: true })
  assert.ok(result.status === 'found')
  // W-306 shares the far junction but is the destination, so other rooms there are named.
  assert.equal(result.steps[0], 'Leave W-303 and follow the hallway toward W-307 and W-307A.')
  const junctionFree = findDirections('high-school-office', 'w-310', { allowProposed: true })
  assert.ok(junctionFree.status === 'found')
  assert.match(junctionFree.steps[0], /^Leave the High School Office and follow the hallway toward the Orange staircase\.$/)
  // The staircase is not named twice in a row.
  assert.ok(!junctionFree.steps.some(s => /When you reach the Orange staircase/.test(s)))
  assert.ok(junctionFree.steps.includes('Then turn left.'))
})

test('synthetic hallways without known junctions keep generic turn wording', () => {
  const steps = generateWalkingInstructions([hallway([[100, 100], [300, 100], [300, 300]])]).steps
  assert.deepEqual(steps, ['Continue along the hallway.', 'At the next corner, turn right.'])
})
