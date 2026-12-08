import { schoolLocations, unresolvedLocations, schoolFloorMaps } from './schoolLocations'
import { findWrittenRoute } from './writtenRoutes'
import type { WrittenConnection, WrittenRouteOptions } from './writtenRoutes'
import { level3ClassroomAccess } from './level3ClassroomAccess'
import { level3JunctionFeatures } from './level3Hallways'

export type Directions =
  | {
      status: 'found'
      source: 'connections'
      verification: 'approved' | 'proposed'
      connectionIds: string[]
      steps: string[]
      notes?: string[]
      /** Absent for written routes, which have no confirmed timings. */
      totalSeconds?: number
      /** True when any leg uses a placeholder time instead of a measured one. */
      usesEstimate: boolean
    }
  | { status: 'same-place' }
  /** One or both locations have no graph node yet, so no route can be generated. */
  | { status: 'not-mapped'; locationIds: string[] }
  /** Both locations are mapped, but no chain of connections joins them. */
  | { status: 'no-route' }
  | { status: 'unknown-location' }

/** Locations that exist in the imported graph and can therefore be routed. */
export const routableLocationIds = new Set(
  schoolLocations.filter(({ nodeNumber }) => nodeNumber !== undefined).map(({ id }) => id),
)

/** Formats seconds as "45s" or "1m 05s", matching PlannerRunner. */
export function formatSeconds(seconds: number) {
  const rounded = Math.round(seconds)
  if (rounded < 60) return `${rounded}s`
  return `${Math.floor(rounded / 60)}m ${String(rounded % 60).padStart(2, '0')}s`
}

/** Name a location the way a walker sees it: room number first. */
function placeName(id: string | undefined) {
  const location = schoolLocations.find(l => l.id === id)
  if (!location) return 'the room'
  if (location.roomNumber) return location.roomNumber
  return location.type === 'area' ? `the ${location.displayName} area` : `the ${location.displayName}`
}

/** Rooms visible at a hallway junction, or a named feature where none open.
 * Route endpoints are excluded so a step never points back at the start. */
function junctionLandmark(junctionId: string | undefined, exclude: ReadonlySet<string>) {
  if (!junctionId) return undefined
  const rooms = level3ClassroomAccess
    .filter(([roomId, hallwayId]) => hallwayId === junctionId && !exclude.has(roomId))
    .map(([roomId]) => schoolLocations.find(l => l.id === roomId)?.roomNumber)
    .filter((n): n is string => !!n)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  if (rooms.length) return rooms.slice(0, 2).join(' and ')
  return level3JunctionFeatures[junctionId]
}

const notes = {
  roomAccess: 'Which way each door faces is not recorded yet. When you step out of a room, check the room numbers nearby to make sure you are heading toward the ones named in the next step.',
  missingGeometry: 'Part of this route has no traced hallway yet, so for that part the directions name the room to head for instead of each turn.',
}

/** Presentation only: consumes an already selected route, never searches or changes it.
 * Room access is conceptual. Only traced hallway polylines supply turn geometry;
 * junction landmarks come from the rooms that open onto each junction.
 */
export function generateWalkingInstructions(connections: readonly WrittenConnection[]) {
  const steps: string[] = []
  const notesUsed = new Set<string>()
  const missingGeometry = () => notesUsed.add(notes.missingGeometry)
  const last = connections.length - 1
  const endpoints = new Set([connections[0]?.from, connections.at(-1)?.to].filter((id): id is string => !!id))
  const landmark = (junctionId?: string) => junctionLandmark(junctionId, endpoints)
  // Set right after "Leave <room>" so the first hallway run can add a heading.
  let leftRoom: string | undefined

  for (let index = 0; index < connections.length;) {
    const connection = connections[index]
    if (connection.instructionReviewed && connection.direction) {
      steps.push(connection.direction)
      leftRoom = undefined
      index++
      continue
    }
    if (connection.assumedAccess) {
      const room = schoolLocations.find(l => l.id === connection.assumedAccess!.roomId)
      const name = placeName(room?.id)
      // A room in the middle of a route is a checkpoint at its door, not a stop.
      if (connection.from === room?.id) {
        steps.push(index === 0 ? `Leave ${name} and enter the hallway.` : `From ${name}, continue along the hallway.`)
        leftRoom = index === 0 ? name : undefined
      } else {
        steps.push(index === last
          ? `Continue along the hallway to ${name} and go in.`
          : `Continue along the hallway to ${name}; do not go in.`)
        leftRoom = undefined
      }
      notesUsed.add(notes.roomAccess)
      index++
      continue
    }
    if (connection.kind !== 'hallway' || !connection.mapPath) {
      if (connection.kind === 'hallway') {
        steps.push('Continue along the hallway.')
        missingGeometry()
      } else if (connection.kind === undefined) {
        // Unreviewed adjacency without a traced path: name the next room only.
        const to = placeName(connection.to)
        const lead = index === 0 ? `Leave ${placeName(connection.from)}, then walk` : 'Walk'
        steps.push(index === last ? `${lead} to ${to} and go in.` : `${lead} to ${to}, but do not go in.`)
        missingGeometry()
      } else {
        steps.push(connection.direction ?? 'Directions for this section are not available.')
      }
      leftRoom = undefined
      index++
      continue
    }

    const mapId = connection.mapPath.mapId
    const map = schoolFloorMaps[mapId]
    if (!('imageWidth' in map)) {
      steps.push('Continue along the hallway.')
      missingGeometry()
      leftRoom = undefined
      index++
      continue
    }
    const points: { x: number; y: number; landmark?: string; insideLandmark?: boolean; junction?: string }[] = []
    const runStart = index
    let lastConnection: WrittenConnection | undefined
    while (index < connections.length) {
      const leg = connections[index]
      if (leg.kind !== 'hallway' || !leg.mapPath || leg.instructionReviewed
        || leg.mapPath.mapId !== mapId || (lastConnection && lastConnection.to !== leg.from)) break
      const pixels = leg.mapPath.points.map(p => ({ x: p.x * map.imageWidth, y: p.y * map.imageHeight }))
      const previousEnd = lastConnection?.mapPath?.points.at(-1)
      if (previousEnd && Math.hypot(previousEnd.x * map.imageWidth - pixels[0].x,
        previousEnd.y * map.imageHeight - pixels[0].y) > 2) {
        missingGeometry()
        break // Do not calculate a turn across a discontinuity.
      }
      for (let i = 0; i < pixels.length; i++) {
        const p = pixels[i]
        const end = pixels.length - 1
        // A drawn bend right beside a junction is part of that junction's turn.
        const near = (q: { x: number; y: number }) => Math.hypot(q.x - p.x, q.y - p.y) <= 40
        const junction = i === 0 ? leg.from : i === end ? leg.to
          : near(pixels[0]) ? leg.from : near(pixels[end]) ? leg.to : undefined
        const previous = points.at(-1)
        // Ignore short drawing jogs, including the 5px offset at Orange entry.
        if (previous && Math.hypot(previous.x - p.x, previous.y - p.y) < 10) {
          previous.junction ??= junction
          continue
        }
        points.push({ ...p, junction, insideLandmark: !!leg.landmarkInstruction && i > 0 && i < pixels.length - 1 })
      }
      if (leg.landmarkInstruction) {
        points[points.length - 1].landmark = leg.landmarkInstruction
        points[points.length - 1].insideLandmark = false
      }
      lastConnection = leg
      index++
    }

    // Heading: the first junction ahead on this run that has a recognisable landmark.
    const heading = connections.slice(runStart, index).map(leg => landmark(leg.to)).find(Boolean)
    if (heading && leftRoom) {
      steps[steps.length - 1] = `Leave ${leftRoom} and follow the hallway toward ${heading}.`
    } else {
      steps.push(heading ? `Follow the hallway toward ${heading}.` : 'Continue along the hallway.')
    }
    leftRoom = undefined
    if (points.length < 2) missingGeometry()
    for (let i = 0; i < points.length; i++) {
      const current = points[i]
      if (current.landmark) steps.push(current.landmark)
      if (i === 0 || i === points.length - 1 || current.insideLandmark) continue
      const before = points[i - 1]
      const after = points[i + 1]
      const ax = current.x - before.x, ay = current.y - before.y
      const bx = after.x - current.x, by = after.y - current.y
      // Screen coordinates: y increases down, so positive cross product is right.
      const angle = Math.atan2(ax * by - ay * bx, ax * bx + ay * by) * 180 / Math.PI
      const magnitude = Math.abs(angle)
      if (magnitude < 30) continue
      let place = landmark(current.junction)
      // Don't repeat a feature that this point's landmark instruction just named.
      const justNamed = !!place && !!current.landmark?.includes(place)
      if (justNamed) place = undefined
      if (magnitude >= 150) {
        steps.push(place ? `When you reach ${place}, make a U-turn and follow the hallway back.`
          : justNamed ? 'Then make a U-turn and follow the hallway back.' : 'Make a U-turn and follow the hallway back.')
        continue
      }
      const turn = `turn ${magnitude >= 110 ? 'sharply ' : ''}${angle > 0 ? 'right' : 'left'}`
      steps.push(place ? `When you reach ${place}, ${turn}.`
        : justNamed ? `Then ${turn}.` : `At the next corner, ${turn}.`)
    }
  }
  return { steps, notes: [...notesUsed] }
}

/** Calculate directions from validated, ordered, directed connection records. */
export function findDirections(fromId: string, toId: string, options: WrittenRouteOptions = {}): Directions {
  const knownIds = new Set([...schoolLocations, ...unresolvedLocations].map(({ id }) => id))
  if (!knownIds.has(fromId) || !knownIds.has(toId)) return { status: 'unknown-location' }
  if (fromId === toId) return { status: 'same-place' }

  const route = findWrittenRoute(fromId, toId, options)
  if (route) {
    const timed = route.verification === 'approved'
      && route.connections.every(({ durationSeconds }) => durationSeconds !== undefined)
    const walking = generateWalkingInstructions(route.connections)
    return {
      status: 'found', source: 'connections', verification: route.verification,
      connectionIds: route.connections.map(({ id }) => id),
      steps: walking.steps,
      ...(walking.notes.length ? { notes: walking.notes } : {}),
      ...(timed ? { totalSeconds: route.connections.reduce((sum, c) => sum + c.durationSeconds!, 0) } : {}),
      usesEstimate: false,
    }
  }
  const unmapped = [fromId, toId].filter((id) => !routableLocationIds.has(id))
  return unmapped.length ? { status: 'not-mapped', locationIds: unmapped } : { status: 'no-route' }
}
