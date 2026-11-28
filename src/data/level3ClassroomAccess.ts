import { schoolLocations } from './schoolLocations'
import type { WrittenConnection } from './writtenRoutes'

// Conceptual access authorized by the user: mapped rooms open onto the green
// hallways. These are room-to-corridor associations, not surveyed door points.
// Explicit assignments avoid a global nearest-neighbour rule crossing pods.
export const level3ClassroomAccess = [
  ['w-301', 'l3-science-ne'], ['w-302', 'l3-science-east'],
  ['w-303', 'l3-science-se'], ['w-304', 'l3-science-se'],
  ['w-306', 'l3-science-sw'], ['w-307', 'l3-science-sw'],
  ['w-307a', 'l3-science-sw'], ['w-308', 'l3-science-west'],
  ['w-309', 'l3-science-nw'],
  ['r-301', 'l3-red-west'], ['r-302', 'l3-red-west'],
  ['r-303', 'l3-red-east'], ['r-304', 'l3-red-east'],
  ['r-305', 'l3-red-south-entry'], ['r-306', 'l3-red-south-entry'],
  ['o-303', 'l3-orange-west'], ['o-304', 'l3-orange-west'],
  ['o-305', 'l3-orange-nw'], ['o-306', 'l3-orange-nw'],
  ['o-307', 'l3-orange-nw'], ['o-308', 'l3-orange-nw'],
  ['o-309', 'l3-orange-nw'], ['o-311', 'l3-orange-ne'],
  ['o-312', 'l3-orange-ne'], ['o-313', 'l3-orange-ne'],
  ['o-319', 'l3-orange-east'], ['o-326', 'l3-orange-se'],
  ['o-327', 'l3-orange-se'], ['o-328', 'l3-orange-sw'],
  ['o-329', 'l3-orange-sw'], ['o-344', 'l3-orange-west'],
  ['o-345', 'l3-orange-west'],
] as const

export const level3ClassroomConnections: readonly WrittenConnection[] = level3ClassroomAccess.flatMap(([roomId, hallwayId]) => {
  const room = schoolLocations.find(l => l.id === roomId)!
  const hallway = schoolLocations.find(l => l.id === hallwayId)!
  const shared = {
    kind: 'doorway' as const,
    assumedAccess: { roomId, hallwayId, basis: 'user-authorized' as const },
    sourceReference: 'User instruction: assume classroom doors open onto the green hallways in Level 3 (9).pdf.',
    reviewNote: 'Conceptual room access; assigned corridor junction is approximate, not an exact door coordinate. No distance or duration supplied.',
    connectivityReviewed: false, instructionReviewed: false,
  }
  return [
    { ...shared, id: `${roomId}-to-hallway`, from: roomId, to: hallwayId,
      direction: `Leave ${room.roomNumber} and join the hallway toward ${hallway.displayName}.` },
    { ...shared, id: `hallway-to-${roomId}`, from: hallwayId, to: roomId,
      direction: `From ${hallway.displayName}, follow the hallway to ${room.roomNumber} and enter the room.` },
  ]
})
