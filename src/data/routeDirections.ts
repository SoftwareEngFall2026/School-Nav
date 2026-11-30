import { schoolLocations, unresolvedLocations, schoolFloorMaps } from './schoolLocations'
import { findWrittenRoute } from './writtenRoutes'
import type { WrittenConnection, WrittenRouteOptions } from './writtenRoutes'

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

/** Presentation only: consumes an already selected route, never searches or changes it.
 * Room access is conceptual. Only traced hallway polylines supply turn geometry.
 */
export function generateWalkingInstructions(connections: readonly WrittenConnection[]) {
  const steps: string[] = []
  const notes = new Set<string>()
  const missingGeometry = () => notes.add('Some hallway walking-path coordinates are missing, so exact turns cannot be given for those sections.')
  for (let index = 0; index < connections.length;) {
    const connection = connections[index]
    if (connection.instructionReviewed && connection.direction) {
      steps.push(connection.direction)
      index++
      continue
    }
    if (connection.assumedAccess) {
      const room = schoolLocations.find(l => l.id === connection.assumedAccess!.roomId)
      const name = room?.roomNumber ?? room?.displayName ?? 'the room'
      // A room in the middle of a route is a checkpoint at its door, not a stop.
      if (connection.from === room?.id) {
        steps.push(index === 0 ? `Leave ${name} and enter the hallway.` : `From ${name}, continue along the hallway.`)
      } else {
        steps.push(index === connections.length - 1
          ? `Continue along the hallway to ${name} and enter the room.`
          : `Continue along the hallway to ${name}; do not enter.`)
      }
      notes.add('Room access is assumed. The starting direction in the hallway and the final approach to the doorway still need checking.')
      index++
      continue
    }
    if (connection.kind !== 'hallway' || !connection.mapPath) {
      if (connection.kind === 'hallway') {
        steps.push('Continue along the hallway.')
        missingGeometry()
      } else {
        if (connection.kind === undefined) missingGeometry()
        steps.push(connection.direction ?? 'Directions for this section are not available.')
      }
      index++
      continue
    }

    const mapId = connection.mapPath.mapId
    const map = schoolFloorMaps[mapId]
    if (!('imageWidth' in map)) {
      steps.push('Continue along the hallway.')
      missingGeometry()
      index++
      continue
    }
    const points: { x: number; y: number; landmark?: string; insideLandmark?: boolean }[] = []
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
        const previous = points.at(-1)
        // Ignore short drawing jogs, including the 5px offset at Orange entry.
        if (previous && Math.hypot(previous.x - p.x, previous.y - p.y) < 10) continue
        points.push({ ...p, insideLandmark: !!leg.landmarkInstruction && i > 0 && i < pixels.length - 1 })
      }
      if (leg.landmarkInstruction) {
        points[points.length - 1].landmark = leg.landmarkInstruction
        points[points.length - 1].insideLandmark = false
      }
      lastConnection = leg
      index++
    }
    steps.push('Continue along the hallway.')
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
      if (magnitude >= 150) steps.push('Make a U-turn and follow the hallway back.')
      else steps.push(`Turn ${magnitude >= 110 ? 'sharply ' : ''}${angle > 0 ? 'right' : 'left'} and continue along the hallway.`)
    }
  }
  return { steps, notes: [...notes] }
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
