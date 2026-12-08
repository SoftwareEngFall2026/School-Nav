import type { SchoolLocation } from './schoolLocations'
import type { WrittenConnection } from './writtenRoutes'

// Traced from the prominent green annotations on Level 3 (9).pdf, page 1.
// User confirms green lines are hallways and red/orange overlaps are pod entries.
// Coordinates are approximate drawing positions, not surveyed distances or doors.
const point = (x: number, y: number) => ({ x: x / 3600, y: y / 2542 })

export const level3HallwayLocations: readonly SchoolLocation[] = [
  { id: 'l3-science-nw', displayName: 'Science corridor northwest bend', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Science corridor northwest bend.', roomIdentityConfirmed: true, position: point(1225, 1030) } },
  { id: 'l3-science-ne', displayName: 'Science corridor northeast bend', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Science corridor northeast bend.', roomIdentityConfirmed: true, position: point(1513, 1030) } },
  { id: 'l3-science-red-entry', displayName: 'Science / Red Pod entrance junction', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Science / Red Pod entrance junction.', roomIdentityConfirmed: true, position: point(1597, 1174) } },
  { id: 'l3-science-east', displayName: 'Science corridor east junction', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Science corridor east junction.', roomIdentityConfirmed: true, position: point(1650, 1275) } },
  { id: 'l3-science-se', displayName: 'Science corridor southeast bend', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Science corridor southeast bend.', roomIdentityConfirmed: true, position: point(1513, 1514) } },
  { id: 'l3-science-sw', displayName: 'Science corridor southwest bend', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Science corridor southwest bend.', roomIdentityConfirmed: true, position: point(1236, 1514) } },
  { id: 'l3-science-west', displayName: 'Science corridor west bend', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Science corridor west bend.', roomIdentityConfirmed: true, position: point(1104, 1275) } },
  { id: 'l3-red-west', displayName: 'Red Pod west hallway junction', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Red Pod west hallway junction.', roomIdentityConfirmed: true, position: point(1680, 1100) } },
  { id: 'l3-red-east', displayName: 'Red Pod east hallway junction', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Red Pod east hallway junction.', roomIdentityConfirmed: true, position: point(1726, 1110) } },
  { id: 'l3-red-south-entry', displayName: 'Red Pod south entrance', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Red Pod south entrance.', roomIdentityConfirmed: true, position: point(1780, 1215) } },
  { id: 'l3-stair-west', displayName: 'Hallway west of Orange staircase', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Hallway west of Orange staircase.', roomIdentityConfirmed: true, position: point(1778, 1275) } },
  { id: 'l3-stair-east', displayName: 'Hallway east of Orange staircase', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Hallway east of Orange staircase.', roomIdentityConfirmed: true, position: point(1870, 1302) } },
  { id: 'l3-orange-entry', displayName: 'Orange Pod west entrance', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Orange Pod west entrance.', roomIdentityConfirmed: true, position: point(1998, 1302) } },
  { id: 'l3-orange-west', displayName: 'Orange Pod west cross-corridor junction', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Orange Pod west cross-corridor junction.', roomIdentityConfirmed: true, position: point(2071, 1297) } },
  { id: 'l3-orange-nw', displayName: 'Orange Pod northwest corridor bend', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Orange Pod northwest corridor bend.', roomIdentityConfirmed: true, position: point(2071, 1028) } },
  { id: 'l3-orange-ne', displayName: 'Orange Pod northeast corridor bend', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Orange Pod northeast corridor bend.', roomIdentityConfirmed: true, position: point(2353, 1028) } },
  { id: 'l3-orange-east', displayName: 'Orange Pod east cross-corridor junction', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Orange Pod east cross-corridor junction.', roomIdentityConfirmed: true, position: point(2356, 1297) } },
  { id: 'l3-orange-se', displayName: 'Orange Pod southeast corridor bend', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Orange Pod southeast corridor bend.', roomIdentityConfirmed: true, position: point(2360, 1559) } },
  { id: 'l3-orange-sw', displayName: 'Orange Pod southwest corridor bend', type: 'hallway', buildingId: 'main-school', floor: 3, isWaypoint: true,
    mapReference: { mapId: 'level-3', positionDescription: 'Green hallway annotation: Orange Pod southwest corridor bend.', roomIdentityConfirmed: true, position: point(2071, 1559) } },
]

// Each row stores both directed records explicitly; reversal is not inferred by routing.
// The inner/outer Red paths and upper/lower staircase bypasses remain separate.
const segments: {
  id: string; from: string; to: string; bends: { x: number; y: number }[]
  landmarkInstructions?: readonly [string, string]
}[] = [
  { id: 'l3-hall-01', from: 'l3-science-nw', to: 'l3-science-ne', bends: [] },
  { id: 'l3-hall-02', from: 'l3-science-ne', to: 'l3-science-red-entry', bends: [] },
  { id: 'l3-hall-03', from: 'l3-science-red-entry', to: 'l3-science-east', bends: [] },
  { id: 'l3-hall-04', from: 'l3-science-east', to: 'l3-science-se', bends: [] },
  { id: 'l3-hall-05', from: 'l3-science-se', to: 'l3-science-sw', bends: [] },
  { id: 'l3-hall-06', from: 'l3-science-sw', to: 'l3-science-west', bends: [point(1105, 1290)] },
  { id: 'l3-hall-07', from: 'l3-science-west', to: 'l3-science-nw', bends: [point(1103, 1260)] },
  { id: 'l3-hall-08', from: 'l3-science-red-entry', to: 'l3-red-west', bends: [point(1640, 1135)] },
  { id: 'l3-hall-09', from: 'l3-red-west', to: 'l3-red-east', bends: [] },
  { id: 'l3-hall-10', from: 'l3-red-west', to: 'l3-red-east', bends: [point(1660, 1060), point(1660, 1045), point(1683, 1016), point(1707, 1012), point(1750, 1018), point(1765, 1045), point(1763, 1073)] },
  { id: 'l3-hall-11', from: 'l3-red-east', to: 'l3-red-south-entry', bends: [] },
  { id: 'l3-hall-12', from: 'l3-red-south-entry', to: 'l3-stair-west', bends: [] },
  { id: 'l3-hall-13', from: 'l3-science-east', to: 'l3-stair-west', bends: [] },
  { id: 'l3-hall-14', from: 'l3-red-south-entry', to: 'l3-stair-east', bends: [point(1788, 1220), point(1830, 1215), point(1855, 1225)], landmarkInstructions: ['Follow the hallway around the Orange staircase.', 'Follow the hallway around the Orange staircase.'] },
  { id: 'l3-hall-15', from: 'l3-stair-west', to: 'l3-stair-east', bends: [point(1797, 1323), point(1837, 1325), point(1855, 1302)], landmarkInstructions: ['Follow the hallway around the Orange staircase.', 'Follow the hallway around the Orange staircase.'] },
  { id: 'l3-hall-16', from: 'l3-stair-east', to: 'l3-orange-entry', bends: [] },
  { id: 'l3-hall-17', from: 'l3-orange-entry', to: 'l3-orange-west', bends: [point(2071, 1302)], landmarkInstructions: ['Enter Orange Pod.', 'Leave Orange Pod.'] },
  { id: 'l3-hall-18', from: 'l3-orange-west', to: 'l3-orange-nw', bends: [] },
  { id: 'l3-hall-19', from: 'l3-orange-nw', to: 'l3-orange-ne', bends: [] },
  { id: 'l3-hall-20', from: 'l3-orange-ne', to: 'l3-orange-east', bends: [] },
  { id: 'l3-hall-21', from: 'l3-orange-east', to: 'l3-orange-se', bends: [] },
  { id: 'l3-hall-22', from: 'l3-orange-se', to: 'l3-orange-sw', bends: [] },
  { id: 'l3-hall-23', from: 'l3-orange-sw', to: 'l3-orange-west', bends: [] },
  { id: 'l3-hall-24', from: 'l3-orange-west', to: 'l3-orange-east', bends: [] },
]

const byId = new Map(level3HallwayLocations.map(location => [location.id, location]))
export const level3HallwayConnections: readonly WrittenConnection[] = segments.flatMap(segment => {
  const from = byId.get(segment.from)!
  const to = byId.get(segment.to)!
  const points = [from.mapReference!.position!, ...segment.bends, to.mapReference!.position!]
  return [
    { id: `${segment.id}-forward`, from, to, points },
    { id: `${segment.id}-reverse`, from: to, to: from, points: [...points].reverse() },
  ].map((leg, index) => ({
    id: leg.id, from: leg.from.id, to: leg.to.id, kind: 'hallway' as const,
    direction: `Proposed: follow the marked hallway from ${leg.from.displayName} to ${leg.to.displayName}.`,
    mapPath: { mapId: 'level-3' as const, points: leg.points },
    landmarkInstruction: segment.landmarkInstructions?.[index],
    sourceReference: 'Level 3 (9).pdf, page 1: green hallway annotations and user explanation of pod entrances.',
    connectivityReviewed: false, instructionReviewed: false,
    reviewNote: 'Map-derived hallway continuity; permitted travel and wording await review. No classroom doors, stair descent, distances or timings are inferred.',
  }))
})

// Walking-direction landmarks for junctions where no numbered room opens.
// Junctions with rooms are described by those room numbers instead.
export const level3JunctionFeatures: Readonly<Record<string, string>> = {
  'l3-science-red-entry': 'the Red Pod entrance',
  'l3-stair-west': 'the Orange staircase',
  'l3-stair-east': 'the High School Office',
  'l3-orange-entry': 'the Orange Pod entrance',
}
