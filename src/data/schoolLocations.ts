import graphData from './schoolGraph.json'
import { level3HallwayLocations } from './level3Hallways'

// Placeholder walk times (seconds) used for any edge that has not been timed yet.
// Tune these freely; measured times from schoolGraph.json always take priority.
export const DOORWAY_SECONDS = 5
export const HALLWAY_SECONDS = 15
export const STAIRS_SECONDS = 20
export const OUTDOOR_SECONDS = 45
// TODO: no ramp default was specified; no edges are currently tagged as ramps.
export const RAMP_SECONDS = STAIRS_SECONDS

export interface SchoolBuilding {
  /** Stable kebab-case ID for search and routing references. */
  id: string
  displayName: string
  type: 'main' | 'separate'
}

export const schoolBuildings = [
  { id: 'main-school', displayName: 'Main School Building', type: 'main' },
  { id: 'art-building', displayName: 'Art Building', type: 'separate' },
] as const satisfies readonly SchoolBuilding[]

export type BuildingId = (typeof schoolBuildings)[number]['id']

// Floor-plan sections. Room identifications point here instead of copying URLs.
export const schoolFloorMaps = {
  'level-1': {
    floor: 1, displayName: 'Level 1',
    sourceUrl: 'https://drive.google.com/file/d/1IlFglT17CqxA5jYXM0midve29hfqrUzd/view',
  },
  'level-2': {
    floor: 2, displayName: 'Level 2',
    sourceUrl: 'https://drive.google.com/file/d/1NWXdgFLTNw6WbBkt9wP-h5hrIQmBGRb6/view',
  },
  'level-3': {
    floor: 3, displayName: 'Level 3',
    sourceUrl: '/maps/level-3-annotated.pdf',
    sourceFileName: 'Level 3 (11).pdf',
    // Annotation colours identify pods visually; White Pod keeps its identity.
    annotationColors: { white: 'blue', red: 'red', orange: 'orange', hallway: 'green', staircase: 'purple' },
    // Fixed white-background render of page 1, with the PDF rotation applied.
    // Full landscape page: no crop, stretch, or further rotation.
    imageUrl: '/maps/level-3-annotated.png',
    imageWidth: 3600, imageHeight: 2542,
    coordinateReference: 'Full image; top-left origin; x right, y down; normalized 0–1',
  },
} as const

export type FloorMapId = keyof typeof schoolFloorMaps

// Subjects share pods; a pod's colour does not identify a single subject.
// Room prefixes are included only where confirmed.
export const schoolPods = [
  { id: 'orange', displayName: 'Orange Pod', roomPrefix: 'O' },
  { id: 'white', displayName: 'White Pod', roomPrefix: 'W' },
  { id: 'red', displayName: 'Red Pod', roomPrefix: 'R' },
  { id: 'yellow', displayName: 'Yellow Pod' },
] as const

export type PodId = (typeof schoolPods)[number]['id']

export interface SchoolStaircase {
  id: string
  displayName: string
  buildingId: BuildingId
  shape?: 'circular'
  /** Confirmed served floors only; other floors remain unknown. */
  confirmedServedFloors: readonly number[]
  top?: { floor: number; podId: PodId }
}

// Physical staircase identities. Red served floors retain earlier user confirmation;
// other staircases are confirmed only on this map. No landing/entrance is inferred.
export const schoolStaircases = [
  {
    id: 'red-staircase',
    displayName: 'Red Staircase',
    buildingId: 'main-school',
    shape: 'circular',
    confirmedServedFloors: [3, 2, 1],
    top: { floor: 3, podId: 'red' }, // Red/Math Pod is at the top.
  },
  { id: 'orange-staircase', displayName: 'Orange Staircase', buildingId: 'main-school', shape: 'circular', confirmedServedFloors: [3] },
  { id: 'yellow-staircase', displayName: 'Yellow Staircase', buildingId: 'main-school', confirmedServedFloors: [3] },
] as const satisfies readonly SchoolStaircase[]

export type StaircaseId = (typeof schoolStaircases)[number]['id']

export type SchoolLocationCategory =
  | 'english'
  | 'health'
  | 'languages'
  | 'social-studies'
  | 'computer-science'
  | 'math'
  | 'science'
  | 'student-support'
  | 'learning-support'

export type SchoolLocationType =
  | 'area'
  | 'hallway'
  | 'doorway'
  | 'staircase'
  | 'staircase-landing'
  | 'classroom'
  | 'science-lab'
  | 'office'
  | 'entrance'
  | 'gym'
  | 'pool'
  | 'changing-room'
  | 'library'
  | 'playground'
  | 'outdoor'
  | 'theatre'
  | 'art-room'
  | 'cafeteria'
  | 'learning-commons'
  | 'room'

export interface SchoolLocation {
  /** Keep IDs stable even if a display name changes. Use kebab-case. */
  id: string
  /** Node number from schoolGraph.json; omit until its mapping is confirmed. */
  nodeNumber?: number
  /** Shared physical identity. Future staircase-landing records also need their own
   * stable location ID and floor; physical footprint markers are not landings.
   */
  staircaseId?: StaircaseId
  displayName: string
  type: SchoolLocationType
  buildingId: BuildingId
  /** Omit when the pod has not been confirmed or does not apply. */
  podId?: PodId
  /** Subject or service, independent of pod colour and physical room type. */
  category?: SchoolLocationCategory
  /** Internal intersections, doorways or landings; hidden from search results. */
  isWaypoint?: boolean
  /** Main school levels are 0–3; entry is on level 2. Omit when unknown. */
  floor?: number
  /** Add only confirmed room numbers, e.g. W-302; omit when unknown. */
  roomNumber?: string
  /** Links a room to the floor plan; this does not confirm doors or routes. */
  mapReference?: {
    mapId: FloorMapId
    positionDescription: string
    roomIdentityConfirmed: boolean
    /** Approximate room interior marker or annotated hallway waypoint.
     * Room interior markers never establish doorway access.
     * Relative to the map's fixed image: x / imageWidth, y / imageHeight.
     * Omit for conflicting labels or an unconfirmed physical room.
     */
    position?: { x: number; y: number }
  }
}

// Floors are unknown for every node without a `floor` field.
// Level 0 is accessible only at specific places; do not infer stair connections.
export const schoolLocations: readonly SchoolLocation[] = [
  ...level3HallwayLocations,

  {
    id: 'red-staircase', staircaseId: 'red-staircase', displayName: 'Red Staircase', type: 'staircase', buildingId: 'main-school', floor: 3,
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Purple staircase footprint on Level 3 (11).pdf; physical position only. Landing and hallway entrance need review; no stair travel connection is established.',
      roomIdentityConfirmed: true,
      position: { x: 0.4472, y: 0.4327 },
    },
  },
  {
    id: 'orange-staircase', staircaseId: 'orange-staircase', displayName: 'Orange Staircase', type: 'staircase', buildingId: 'main-school', floor: 3,
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Purple staircase footprint on Level 3 (11).pdf; physical position only. Landing and hallway entrance need review; no stair travel connection is established.',
      roomIdentityConfirmed: true,
      position: { x: 0.5056, y: 0.4996 },
    },
  },
  {
    id: 'yellow-staircase', staircaseId: 'yellow-staircase', displayName: 'Yellow Staircase', type: 'staircase', buildingId: 'main-school', floor: 3,
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Purple staircase footprint on Level 3 (11).pdf; physical position only. Landing and hallway entrance need review; no stair travel connection is established.',
      roomIdentityConfirmed: true,
      position: { x: 0.4458, y: 0.5665 },
    },
  },

  // Hallway connectors
  { id: 'red-hall-top', nodeNumber: 1, displayName: 'Top Red Hallway', type: 'hallway', buildingId: 'main-school', isWaypoint: true },
  { id: 'red-hall-middle', nodeNumber: 2, displayName: 'Middle Red Hallway', type: 'hallway', buildingId: 'main-school', isWaypoint: true },
  { id: 'red-hall-bottom', nodeNumber: 3, displayName: 'Bottom Red Hallway', type: 'hallway', buildingId: 'main-school', isWaypoint: true },
  { id: 'yellow-hall-top', nodeNumber: 4, displayName: 'Top Yellow Hallway', type: 'hallway', buildingId: 'main-school', isWaypoint: true },
  { id: 'yellow-hall-middle', nodeNumber: 5, displayName: 'Middle Yellow Hallway', type: 'hallway', buildingId: 'main-school', isWaypoint: true },
  { id: 'yellow-hall-bottom', nodeNumber: 6, displayName: 'Bottom Yellow Hallway', type: 'hallway', buildingId: 'main-school', isWaypoint: true },
  { id: 'blue-hall-top', nodeNumber: 7, displayName: 'Top Blue Hallway', type: 'hallway', buildingId: 'main-school', isWaypoint: true },
  { id: 'blue-hall-middle', nodeNumber: 8, displayName: 'Middle Blue Hallway', type: 'hallway', buildingId: 'main-school', isWaypoint: true },
  { id: 'blue-hall-bottom', nodeNumber: 9, displayName: 'Bottom Blue Hallway', type: 'hallway', buildingId: 'main-school', isWaypoint: true },
  { id: 'green-hall-top', nodeNumber: 10, displayName: 'Top Green Hallway', type: 'hallway', buildingId: 'main-school', isWaypoint: true },
  { id: 'green-hall-middle', nodeNumber: 11, displayName: 'Middle Green Hallway', type: 'hallway', buildingId: 'main-school', isWaypoint: true },
  { id: 'green-hall-bottom', nodeNumber: 12, displayName: 'Bottom Green Hallway', type: 'hallway', buildingId: 'main-school', isWaypoint: true },
  { id: 'o-hall-bottom', nodeNumber: 14, displayName: 'Bottom O Hallway', type: 'hallway', buildingId: 'main-school', isWaypoint: true },
  { id: 'o-hall-top', nodeNumber: 15, displayName: 'Top O Hallway', type: 'hallway', buildingId: 'main-school', isWaypoint: true },
  // TODO: also MS Reception, which is hidden from search while it is a waypoint.
  { id: 'teal-hall-middle', nodeNumber: 22, displayName: 'MS Reception / Middle Teal', type: 'hallway', buildingId: 'main-school', isWaypoint: true },
  { id: 'teal-hall-top', nodeNumber: 75, displayName: 'Top Teal Hallway', type: 'hallway', buildingId: 'main-school', isWaypoint: true },
  // Named hallways that are not in the waypoint list, so they stay searchable
  { id: 'high-street', nodeNumber: 77, displayName: 'High Street', type: 'hallway', buildingId: 'main-school' },
  { id: 'hs-locker-hallway', nodeNumber: 82, displayName: 'Main HS Locker Hallway', type: 'hallway', buildingId: 'main-school' },

  // Entrances
  { id: 'main-entrance', nodeNumber: 25, displayName: 'Main Entrance', type: 'entrance', buildingId: 'main-school' },
  { id: 'loudon-entrance', nodeNumber: 26, displayName: 'Loudon Entrance', type: 'entrance', buildingId: 'main-school' },

  // Confirmed level-3 White Pod rooms. W-305 has not been confirmed.
  {
    id: 'w-301', nodeNumber: 47, displayName: 'W-301', type: 'classroom',
    buildingId: 'main-school', floor: 3, roomNumber: 'W-301', podId: 'white', category: 'science',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Upper-right science room; identified from the prominent blue annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.4069, y: 0.4414 },
    },
  },
  {
    id: 'w-302', nodeNumber: 48, displayName: 'W-302', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'W-302', podId: 'white', category: 'science',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Right-hand science room; identified from the prominent blue annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.4250, y: 0.5012 },
    },
  },
  {
    id: 'w-303', nodeNumber: 49, displayName: 'W-303', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'W-303', podId: 'white', category: 'science',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Lower-right science room; identified from the prominent blue annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.4056, y: 0.5547 },
    },
  },
  {
    id: 'w-304', nodeNumber: 50, displayName: 'Computer Science Room', type: 'classroom',
    buildingId: 'main-school', floor: 3, roomNumber: 'W-304', podId: 'white', category: 'computer-science',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Rectangular room right of Learning Commons; identified from the prominent blue annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.4125, y: 0.6235 },
    },
  },
  {
    id: 'w-306', nodeNumber: 51, displayName: 'W-306', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'W-306', podId: 'white', category: 'science',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Central lower science room; identified from the prominent blue W annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.3736, y: 0.5429 },
    },
  },
  {
    id: 'w-307', nodeNumber: 52, displayName: 'W-307', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'W-307', podId: 'white', category: 'science',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Southwest science room below W-307A; the revised blue W-307 label replaces the architectural faculty-room text.',
      roomIdentityConfirmed: true,
      position: { x: 0.3500, y: 0.5665 },
    },
  },
  {
    id: 'w-308', nodeNumber: 53, displayName: 'W-308', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'W-308', podId: 'white', category: 'science',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Left-hand science room; identified from the prominent blue W annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.3333, y: 0.5055 },
    },
  },
  {
    id: 'w-309', nodeNumber: 54, displayName: 'W-309', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'W-309', podId: 'white', category: 'science',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Upper-left science room; identified from the prominent blue W annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.3514, y: 0.4544 },
    },
  },
  {
    id: 'w-307a', displayName: 'W-307A', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'W-307A', podId: 'white', category: 'science',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Small southwest science room above W-307, west of W-306; identified from the prominent blue W-307A annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.3431, y: 0.5350 },
    },
  },
  // Middle School student support rooms (user-confirmed): the outer row of five
  // rooms north of the green science-ring corridor, outside the science pod.
  // Numbered west to east (doors L7/D001–D005), continuing W-301→W-309 clockwise;
  // the two larger west rooms are the SLD rooms. No legacy graph nodes.
  {
    id: 'w-310', displayName: 'Middle School SLD', type: 'room', buildingId: 'main-school', floor: 3, roomNumber: 'W-310', podId: 'white', category: 'learning-support',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Room 1 of 5 (west to east, door L7/D001) in the outer row north of the green science-ring corridor; outside the science pod.',
      roomIdentityConfirmed: true,
      position: { x: 0.3589, y: 0.3863 },
    },
  },
  {
    id: 'w-311', displayName: 'Middle School SLD', type: 'room', buildingId: 'main-school', floor: 3, roomNumber: 'W-311', podId: 'white', category: 'learning-support',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Room 2 of 5 (west to east, door L7/D002) in the outer row north of the green science-ring corridor; outside the science pod.',
      roomIdentityConfirmed: true,
      position: { x: 0.3739, y: 0.3863 },
    },
  },
  {
    id: 'w-312', displayName: 'High School Tech Office', type: 'office', buildingId: 'main-school', floor: 3, roomNumber: 'W-312', podId: 'white',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Room 3 of 5 (west to east, door L7/D003) in the outer row north of the green science-ring corridor; outside the science pod.',
      roomIdentityConfirmed: true,
      position: { x: 0.3883, y: 0.3863 },
    },
  },
  {
    id: 'w-313', displayName: 'Middle School Counselor (Mr. Hosier)', type: 'office', buildingId: 'main-school', floor: 3, roomNumber: 'W-313', podId: 'white', category: 'student-support',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Room 4 of 5 (west to east, door L7/D004) in the outer row north of the green science-ring corridor; outside the science pod.',
      roomIdentityConfirmed: true,
      position: { x: 0.4006, y: 0.3863 },
    },
  },
  {
    id: 'w-314', displayName: 'Head of Middle School Student Services', type: 'office', buildingId: 'main-school', floor: 3, roomNumber: 'W-314', podId: 'white', category: 'student-support',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Room 5 of 5 (west to east, door L7/D005) in the outer row north of the green science-ring corridor; outside the science pod.',
      roomIdentityConfirmed: true,
      position: { x: 0.4128, y: 0.3863 },
    },
  },

  // Level-3 Orange Pod: different subjects occupy different sides of the pod.
  // Some room positions are now annotated; doorway and hallway connections remain unknown.
  {
    id: 'o-320', displayName: 'O-320', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-320', podId: 'orange', category: 'english',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Inner room east of O-345; prominent orange label on Level 3 (11).pdf.',
      roomIdentityConfirmed: true,
      position: { x: 0.6306, y: 0.5389 },
    },
  },
  {
    id: 'o-321', displayName: 'O-321', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-321', podId: 'orange', category: 'english',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Inner room east of O-329; prominent orange label on Level 3 (11).pdf.',
      roomIdentityConfirmed: true,
      position: { x: 0.6306, y: 0.5744 },
    },
  },
  {
    id: 'o-322', displayName: 'O-322', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-322', podId: 'orange', category: 'english',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'East perimeter room below O-319; prominent orange label on Level 3 (11).pdf.',
      roomIdentityConfirmed: true,
      position: { x: 0.6750, y: 0.5429 },
    },
  },
  {
    id: 'o-323', displayName: 'O-323', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-323', podId: 'orange', category: 'english',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'East perimeter room below O-322; prominent orange label on Level 3 (11).pdf.',
      roomIdentityConfirmed: true,
      position: { x: 0.6750, y: 0.5862 },
    },
  },
  // User: O-324 is an English department room (the other is O-327), closest to O-327.
  {
    id: 'o-324', displayName: 'English Department Room', type: 'room', buildingId: 'main-school', floor: 3, roomNumber: 'O-324', podId: 'orange', category: 'english',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Small room (door L2/D045) in the strip between the south green corridor and O-328/O-327, nearest O-327; matched to the user description. Representative interior only.',
      roomIdentityConfirmed: true,
      position: { x: 0.6278, y: 0.6243 },
    },
  },
  // User: O-325/A is the SLD testing room, just outside the High School SLD pod.
  {
    id: 'o-325', displayName: 'SLD Testing Room', type: 'room', buildingId: 'main-school', floor: 3, roomNumber: 'O-325A', podId: 'orange', category: 'learning-support',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Room (door L2/D050) immediately north of the SLD/O-330 outline, between it and the south green corridor; matched to the user description. Representative interior only.',
      roomIdentityConfirmed: true,
      position: { x: 0.6019, y: 0.6243 },
    },
  },
  {
    id: 'o-326', displayName: 'O-326', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-326', podId: 'orange', category: 'english',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Southeast corner room; identified from the prominent orange annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.6667, y: 0.6554 },
    },
  },
  {
    id: 'o-327', displayName: 'English Department Room', type: 'room', buildingId: 'main-school', floor: 3, roomNumber: 'O-327', podId: 'orange', category: 'english',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Narrow south perimeter room between O-326 and O-328; identified from the prominent orange annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.6439, y: 0.6554 },
    },
  },
  {
    id: 'o-328', displayName: 'O-328', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-328', podId: 'orange', category: 'english',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'South perimeter room immediately west of O-327; identified from the prominent orange annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.6208, y: 0.6554 },
    },
  },
  {
    id: 'o-329', displayName: 'O-329', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-329', podId: 'orange', category: 'health',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Southwest inner room below O-345; revised O-329 annotation replaces the previous O-343 label; identified from the prominent orange annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.6014, y: 0.5822 },
    },
  },
  {
    id: 'o-345', displayName: 'O-345', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-345', podId: 'orange', category: 'health',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'West inner room immediately south of the central cross-corridor; identified from the large bold annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.5944, y: 0.5429 },
    },
  },
  // User: right across the hallway from O-325A.
  {
    id: 'o-348', displayName: 'O-348', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-348', podId: 'orange', category: 'health',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Small room (door L2/D055) at the southwest corner of the inner Orange block, below O-343 and west of O-329, across the south corridor from O-325A; matched to the user description. Representative interior only.',
      roomIdentityConfirmed: true,
      position: { x: 0.5861, y: 0.5921 },
    },
  },
  {
    id: 'o-303', displayName: 'O-303', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-303', podId: 'orange', category: 'languages',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Third room down the west side of the inner Orange Pod corridor; identified from the large bold annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.5944, y: 0.4878 },
    },
  },
  {
    id: 'o-304', displayName: 'O-304', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-304', podId: 'orange', category: 'languages',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Middle room on the west side of the inner Orange Pod corridor; identified from the large bold annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.5944, y: 0.4563 },
    },
  },
  {
    id: 'o-305', displayName: 'O-305', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-305', podId: 'orange', category: 'languages',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'West perimeter room below the northwest corner; identified from the large bold annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.5542, y: 0.4091 },
    },
  },
  {
    id: 'o-306', displayName: 'O-306', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-306', podId: 'orange', category: 'languages',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Northwest corner of the orange rectangular wing; the user confirmed that orange-wing labels retain the O prefix.',
      roomIdentityConfirmed: true,
      position: { x: 0.5500, y: 0.3619 },
    },
  },
  {
    id: 'o-307', displayName: 'O-307', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-307', podId: 'orange', category: 'languages',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'North perimeter room immediately east of O-306; the user confirmed that orange-wing labels retain the O prefix.',
      roomIdentityConfirmed: true,
      position: { x: 0.5736, y: 0.3619 },
    },
  },
  {
    id: 'o-308', displayName: 'O-308', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-308', podId: 'orange', category: 'languages',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'North perimeter room between O-307 and O-311; the user confirmed that orange-wing labels retain the O prefix.',
      roomIdentityConfirmed: true,
      position: { x: 0.5958, y: 0.3659 },
    },
  },
  {
    id: 'o-309', displayName: 'O-309', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-309', podId: 'orange', category: 'languages',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Inner west-side room immediately north of O-304; the user confirmed that orange-wing labels retain the O prefix.',
      roomIdentityConfirmed: true,
      position: { x: 0.5958, y: 0.4268 },
    },
  },
  {
    id: 'o-311', displayName: 'O-311', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-311', podId: 'orange', category: 'social-studies',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'North perimeter room between the O-308 and O-312 labels; identified from the large bold annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.6211, y: 0.3659 },
    },
  },
  {
    id: 'o-312', displayName: 'Social Studies Department Room', type: 'room', buildingId: 'main-school', floor: 3, roomNumber: 'O-312', podId: 'orange', category: 'social-studies',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Narrow north perimeter room immediately west of O-313; identified from the large bold annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.6439, y: 0.3659 },
    },
  },
  {
    id: 'o-313', displayName: 'O-313', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-313', podId: 'orange', category: 'social-studies',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Northeast corner room; identified from the large bold annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.6681, y: 0.3698 },
    },
  },
  // User: the other Social Studies department room, next to O-311, O-312 and O-313.
  {
    id: 'o-314', displayName: 'Social Studies Department Room', type: 'room', buildingId: 'main-school', floor: 3, roomNumber: 'O-314', podId: 'orange', category: 'social-studies',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Small room (door L2/D033) in the strip between O-311/O-312 and the north green corridor, beside O-313; matched to the user description. Representative interior only.',
      roomIdentityConfirmed: true,
      position: { x: 0.6278, y: 0.3922 },
    },
  },
  {
    id: 'o-315', displayName: 'O-315', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-315', podId: 'orange', category: 'social-studies',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Northeast perimeter room below O-313; prominent orange label on Level 3 (11).pdf.',
      roomIdentityConfirmed: true,
      position: { x: 0.6750, y: 0.4288 },
    },
  },
  {
    id: 'o-316', displayName: 'O-316', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-316', podId: 'orange', category: 'social-studies',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'East perimeter room immediately below O-315; prominent orange label on Level 3 (11).pdf.',
      roomIdentityConfirmed: true,
      position: { x: 0.6750, y: 0.4721 },
    },
  },
  {
    id: 'o-317', displayName: 'O-317', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-317', podId: 'orange', category: 'social-studies',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'North inner room east of O-304; prominent orange label on Level 3 (11).pdf.',
      roomIdentityConfirmed: true,
      position: { x: 0.6306, y: 0.4485 },
    },
  },
  {
    id: 'o-318', displayName: 'O-318', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'O-318', podId: 'orange', category: 'social-studies',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Inner room east of O-303; prominent orange label on Level 3 (11).pdf.',
      roomIdentityConfirmed: true,
      position: { x: 0.6306, y: 0.4878 },
    },
  },

  // Newly annotated IDs; subject, room use and graph nodes remain unknown.
  {
    id: 'o-319', displayName: 'O-319', type: 'room', buildingId: 'main-school', floor: 3, roomNumber: 'O-319', podId: 'orange',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Small east perimeter room beside the central cross-corridor; identified from the large bold annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.6750, y: 0.5075 },
    },
  },
  {
    // User: Mrs. Jackson's (High School Counselor) office, right across from OSA.
    id: 'o-343', displayName: 'High School Counselor (Mrs. Jackson)', type: 'office', buildingId: 'main-school', floor: 3, roomNumber: 'O-343', podId: 'orange', category: 'student-support',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Small office (door L2/D064) immediately west of O-329, directly across the west Orange corridor from OSA; matched to the user description. Representative interior only.',
      roomIdentityConfirmed: true,
      position: { x: 0.5861, y: 0.5685 },
    },
  },
  {
    id: 'o-344', displayName: 'O-344', type: 'room', buildingId: 'main-school', floor: 3, roomNumber: 'O-344', podId: 'orange',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Small west-side room beside the central lockers area; identified from the large bold annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.5625, y: 0.5311 },
    },
  },

  // Level-3 Red Pod math classrooms.
  {
    id: 'r-301', displayName: 'R-301', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'R-301', podId: 'red', category: 'math',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Upper-left Red Pod room; identified from the large bold annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.4431, y: 0.3875 },
    },
  },
  {
    id: 'r-302', displayName: 'R-302', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'R-302', podId: 'red', category: 'math',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Top Red Pod room; identified from the large bold annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.4722, y: 0.3698 },
    },
  },
  {
    id: 'r-303', displayName: 'R-303', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'R-303', podId: 'red', category: 'math',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Upper-right Red Pod room; identified from the large bold annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.5042, y: 0.3895 },
    },
  },
  {
    id: 'r-304', displayName: 'R-304', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'R-304', podId: 'red', category: 'math',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Narrow east Red Pod room between R-303 and R-305; identified from the large bold annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.5056, y: 0.4190 },
    },
  },
  {
    id: 'r-305', displayName: 'R-305', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'R-305', podId: 'red', category: 'math',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Lower-right Red Pod room; identified from the large bold annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.5042, y: 0.4465 },
    },
  },
  {
    id: 'r-306', displayName: 'R-306', type: 'classroom', buildingId: 'main-school', floor: 3, roomNumber: 'R-306', podId: 'red', category: 'math',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Bottom Red Pod room; identified from the large bold annotation on page 1.',
      roomIdentityConfirmed: true,
      position: { x: 0.4708, y: 0.4721 },
    },
  },
  // Area-level destination only; individual Yellow Pod classrooms are out of scope.
  {
    id: 'middle-school-languages', displayName: 'Middle School Languages', type: 'area', buildingId: 'main-school', floor: 3, podId: 'yellow', category: 'languages',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'User confirmed the Middle School Language rooms surround the Yellow staircase: the MS Language 1–6 hexagons and Languages minilab. Representative interior only; individual rooms are not separate destinations.',
      roomIdentityConfirmed: true,
      position: { x: 0.4736, y: 0.5980 },
    },
  },

  // Other classrooms and labs
  { id: 'grade-1', nodeNumber: 67, displayName: 'Grade 1', type: 'classroom', buildingId: 'main-school' },
  { id: 'grade-2', nodeNumber: 68, displayName: 'Grade 2', type: 'classroom', buildingId: 'main-school' },
  { id: 'k1-k2', nodeNumber: 69, displayName: 'K1 and K2', type: 'classroom', buildingId: 'main-school' },
  { id: 'grade-5-6-science', nodeNumber: 56, displayName: 'Grade 5 & 6 Science', type: 'science-lab', buildingId: 'main-school' },
  { id: 'grade-7-8-science', nodeNumber: 57, displayName: 'Grade 7 & 8 Science', type: 'science-lab', buildingId: 'main-school' },
  { id: 'robotics-room', nodeNumber: 58, displayName: 'Robotics Room', type: 'room', buildingId: 'main-school', floor: 2 },
  // TODO: confirm what the Mill is; typed as a generic room.
  { id: 'mill', nodeNumber: 55, displayName: 'Mill', type: 'room', buildingId: 'main-school', floor: 2 },

  // Department corners and common spaces
  {
    id: 'learning-commons', nodeNumber: 13, displayName: 'Learning Commons', type: 'learning-commons', buildingId: 'main-school', floor: 3, podId: 'white',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Open area below the south green science corridor, west of W-304; identified from the blue "Learning Commons" annotation. Representative interior only; not an entrance.',
      roomIdentityConfirmed: true,
      position: { x: 0.3667, y: 0.6255 },
    },
  },
  { id: 'hs-print-room', nodeNumber: 16, displayName: 'HS Print Room', type: 'room', buildingId: 'main-school' },
  {
    id: 'osa-corner', nodeNumber: 17, displayName: 'Office for Student Advising (OSA)', type: 'area', buildingId: 'main-school', floor: 3, podId: 'orange', roomNumber: 'O-336',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'OSA/O-336 is one large annotated area on the west side of Orange Pod. Representative interior only; orange boundary is not an entrance and internal rooms are not separate destinations.',
      roomIdentityConfirmed: true,
      position: { x: 0.5472, y: 0.6019 },
    },
  },
  { id: 'english-corner', nodeNumber: 18, displayName: 'English Corner', type: 'room', buildingId: 'main-school' },
  { id: 'social-studies-corner', nodeNumber: 19, displayName: 'Social Studies Corner', type: 'room', buildingId: 'main-school' },
  { id: 'languages-corner', nodeNumber: 20, displayName: 'Languages Corner', type: 'room', buildingId: 'main-school' },
  {
    id: 'sld-pod', nodeNumber: 80, displayName: 'Learning Support (SLD)', type: 'area', buildingId: 'main-school', floor: 3, podId: 'orange', category: 'learning-support', roomNumber: 'O-330',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'SLD/O-330 is one large annotated area on the south side of Orange Pod. Representative interior only; orange boundary is not an entrance and internal rooms are not separate destinations.',
      roomIdentityConfirmed: true,
      position: { x: 0.5833, y: 0.6491 },
    },
  },
  { id: 'senior-snack-basket', nodeNumber: 76, displayName: 'Senior Snack Basket', type: 'room', buildingId: 'main-school' },
  { id: 'bookstore', nodeNumber: 79, displayName: 'Bookstore', type: 'room', buildingId: 'main-school', floor: 0 },
  { id: 'cafeteria', nodeNumber: 28, displayName: 'Commons / Cafeteria', type: 'cafeteria', buildingId: 'main-school', floor: 1 },
  { id: 'theatre-annex', nodeNumber: 23, displayName: 'Theatre Annex', type: 'theatre', buildingId: 'main-school' },
  { id: 'theatre-foyer', nodeNumber: 24, displayName: 'Theatre Foyer (Black Chairs)', type: 'theatre', buildingId: 'main-school' },
  // TODO: unclear whether this is a room or a stretch of the red hallway.
  { id: 'boardroom-red', nodeNumber: 64, displayName: 'Boardroom Red', type: 'room', buildingId: 'main-school' },

  // Libraries
  { id: 'mellon-library', nodeNumber: 73, displayName: "Mellon Library (Mr. Reed's Desk)", type: 'library', buildingId: 'main-school', floor: 2 },
  { id: 'ls-library', nodeNumber: 59, displayName: 'LS Library', type: 'library', buildingId: 'main-school' },
  { id: 'boardroom-library', nodeNumber: 63, displayName: 'Boardroom Library', type: 'library', buildingId: 'main-school' },

  // Offices
  // User: on Level 3 beside the Orange staircase (Bottom O to Top O); nearest pod is Red/Math.
  {
    id: 'high-school-office', displayName: 'High School Office', type: 'office', buildingId: 'main-school', floor: 3, podId: 'red',
    mapReference: {
      mapId: 'level-3',
      positionDescription: 'Block immediately east of the Orange staircase between R-305 and O-305 (labelled "HS Maths" on the 2010 drawing), matched to the user description. Representative interior only; exact office boundary needs confirmation.',
      roomIdentityConfirmed: true,
      position: { x: 0.5389, y: 0.4819 },
    },
  },
  { id: 'nurses-office', nodeNumber: 21, displayName: "Nurse's Office", type: 'office', buildingId: 'main-school' },
  { id: 'ls-reception', nodeNumber: 27, displayName: 'LS Reception', type: 'office', buildingId: 'main-school' },
  { id: 'joe-harris-office', nodeNumber: 60, displayName: "Joe Harris's Office", type: 'office', buildingId: 'main-school' },
  { id: 'athletics-office', nodeNumber: 61, displayName: 'Athletics Office (Pranay & Erickson)', type: 'office', buildingId: 'main-school' },
  { id: 'admissions-office', nodeNumber: 65, displayName: 'Admissions Office', type: 'office', buildingId: 'main-school' },
  { id: 'transport-office', nodeNumber: 66, displayName: 'Transport Office', type: 'office', buildingId: 'main-school' },
  { id: 'hr-office', nodeNumber: 70, displayName: 'HR', type: 'office', buildingId: 'main-school' },
  { id: 'advancement-office', nodeNumber: 71, displayName: 'Advancement', type: 'office', buildingId: 'main-school' },
  { id: 'dr-moore-office', nodeNumber: 72, displayName: "Dr. Moore's Office", type: 'office', buildingId: 'main-school' },
  { id: 'aquatics-office', nodeNumber: 74, displayName: 'Aquatics Office', type: 'office', buildingId: 'main-school' },
  { id: 'test-office', nodeNumber: 81, displayName: 'Test Office', type: 'office', buildingId: 'main-school' },

  // Gyms, pool and changing rooms
  { id: 'farmer-gym', nodeNumber: 30, displayName: 'Farmer Gym', type: 'gym', buildingId: 'main-school', floor: 1 },
  { id: 'blue-gym', nodeNumber: 31, displayName: 'Blue Gym', type: 'gym', buildingId: 'main-school', floor: 0 },
  { id: 'main-gym', nodeNumber: 33, displayName: 'Main Gym', type: 'gym', buildingId: 'main-school' },
  { id: 'ls-gym', nodeNumber: 36, displayName: 'LS Gym (MPR1)', type: 'gym', buildingId: 'main-school' },
  { id: 'choir-room', nodeNumber: 34, displayName: 'MPR2 Choir Room', type: 'room', buildingId: 'main-school' },
  { id: 'dance-room', nodeNumber: 32, displayName: 'Dance Room (MPR3)', type: 'room', buildingId: 'main-school' },
  { id: 'gym-foyer', nodeNumber: 35, displayName: 'Gym Foyer', type: 'room', buildingId: 'main-school' },
  { id: 'swimming-pool', nodeNumber: 29, displayName: 'Swimming Pool', type: 'pool', buildingId: 'main-school' },
  { id: 'changing-rooms-basketball', nodeNumber: 45, displayName: 'Changing Rooms (Basketball)', type: 'changing-room', buildingId: 'main-school' },
  { id: 'changing-rooms-swim', nodeNumber: 46, displayName: 'Changing Rooms (Swim)', type: 'changing-room', buildingId: 'main-school' },
  // TODO: confirm what "Jenny" refers to; typed as a generic room.
  { id: 'jenny', nodeNumber: 62, displayName: 'Jenny', type: 'room', buildingId: 'main-school' },

  // Art building (TODO: confirm whether Art 0-3 are floor numbers)
  { id: 'art-0', nodeNumber: 37, displayName: 'Art 0', type: 'art-room', buildingId: 'art-building' },
  { id: 'art-1', nodeNumber: 38, displayName: 'Art 1', type: 'art-room', buildingId: 'art-building' },
  { id: 'art-2', nodeNumber: 39, displayName: 'Art 2', type: 'art-room', buildingId: 'art-building' },
  { id: 'art-3', nodeNumber: 40, displayName: 'Art 3', type: 'art-room', buildingId: 'art-building' },

  // Outdoor spaces
  // TODO: confirm building for all outdoor spaces below.
  { id: 'correen-hester-courtyard', nodeNumber: 41, displayName: 'Correen Hester Courtyard', type: 'outdoor', buildingId: 'main-school' },
  { id: 'matt-horvats-house', nodeNumber: 42, displayName: "Matt Horvat's House", type: 'outdoor', buildingId: 'main-school' },
  { id: 'ls-playground', nodeNumber: 43, displayName: 'LS Playground', type: 'playground', buildingId: 'main-school' },
  { id: 'waverly-playground', nodeNumber: 44, displayName: 'Waverly Playground (Eagle)', type: 'playground', buildingId: 'main-school', floor: 1 },
  { id: 'ls-mini-playground', nodeNumber: 78, displayName: 'LS Mini Playground (Marlborough)', type: 'playground', buildingId: 'main-school' },
]

// Each section derives its room links from the catalogue: no duplicate rooms.
// A known floor alone does not identify a room's position on a drawing.
export const floorMapSections = Object.entries(schoolFloorMaps).map(([mapId, map]) => ({
  id: mapId as FloorMapId,
  ...map,
  identifiedLocations: schoolLocations.filter((location) =>
    location.floor === map.floor && location.mapReference?.mapId === mapId
    && location.mapReference.roomIdentityConfirmed),
}))

// Locations with known levels but unconfirmed graph nodes stay here until
// their mappings are confirmed. Do not infer connections from their levels.
export const unresolvedLocations = [
  { id: 'library', displayName: 'Library', floor: 2 },
  { id: 'school-center', displayName: 'School Center', floor: 1 },
  { id: 'high-school', displayName: 'High School', floor: 3 },
  { id: 'high-school-science', displayName: 'High School Science', floor: 3 },
  { id: 'middle-school-science', displayName: 'Middle School Science', floor: 2 },
  { id: 'waverley-entrance', displayName: 'Waverley Entrance', floor: 2 },
  { id: 'aquatic-fitness-center', displayName: 'Aquatic & Fitness Center', floor: 0 },
] as const

// ---------------------------------------------------------------------------
// Edges
// ---------------------------------------------------------------------------

export type SchoolEdgeKind = 'hallway' | 'doorway' | 'stairs' | 'outdoor' | 'ramp'

export interface SchoolEdge {
  from: string
  to: string
  /** Routing weight: measured time when available, otherwise a placeholder. */
  walkSeconds: number
  /** false = placeholder estimate */
  measured: boolean
  kind: SchoolEdgeKind
  floorChange?: number
  /** false if stairs-only */
  accessible: boolean
  assignedTo?: string
  /** false = timed edge that is missing from the node sheet's connection lists. */
  inConnectionList: boolean
  notes?: string[]
}

interface RawSchoolGraph {
  nodes: { id: number; name: string; connections: number[] }[]
  edges: {
    from: number
    to: number
    timeSeconds: number | null
    measured: boolean
    inConnectionList: boolean
    notes?: string[]
  }[]
  timingAssignments: { person: string; area: string; nodes: number[]; note?: string }[]
}

const rawGraph: RawSchoolGraph = graphData

export const placeholderSeconds: Record<SchoolEdgeKind, number> = {
  doorway: DOORWAY_SECONDS,
  hallway: HALLWAY_SECONDS,
  stairs: STAIRS_SECONDS,
  outdoor: OUTDOOR_SECONDS,
  ramp: RAMP_SECONDS,
}

// Confirmed destinations can exist before a legacy graph node is identified.
const graphLocations = schoolLocations.filter(
  (location): location is SchoolLocation & { nodeNumber: number } => location.nodeNumber !== undefined,
)
const locationsByNumber = new Map(graphLocations.map((location) => [location.nodeNumber, location]))
const locationsById = new Map(schoolLocations.map((location) => [location.id, location]))

function locationIdFor(nodeNumber: number) {
  return locationsByNumber.get(nodeNumber)?.id ?? `unknown-node-${nodeNumber}`
}

// Imported graph edges have no confirmed stair or ramp mappings yet.
// Known staircase metadata alone does not identify their graph connections.
function edgeKindFor(fromNumber: number, toNumber: number): SchoolEdgeKind {
  const a = locationsByNumber.get(fromNumber)
  const b = locationsByNumber.get(toNumber)
  if (!a || !b) return 'doorway'
  const isOutside = (location: SchoolLocation) =>
    location.type === 'outdoor' || location.type === 'playground'
  if (a.buildingId !== b.buildingId || isOutside(a) || isOutside(b)) return 'outdoor'
  if (a.type === 'hallway' && b.type === 'hallway') return 'hallway'
  return 'doorway'
}

/** Returns the one person whose list has both endpoints; undefined for nobody or several people. */
function assigneeFor(fromNumber: number, toNumber: number) {
  const people = rawGraph.timingAssignments.filter(
    ({ nodes }) => nodes.includes(fromNumber) && nodes.includes(toNumber),
  )
  return people.length === 1 ? people[0].person : undefined
}

export const schoolEdges: readonly SchoolEdge[] = rawGraph.edges.map((edge) => {
  const kind = edgeKindFor(edge.from, edge.to)
  const measured = edge.measured && edge.timeSeconds !== null
  return {
    from: locationIdFor(edge.from),
    to: locationIdFor(edge.to),
    walkSeconds: measured ? edge.timeSeconds! : placeholderSeconds[kind],
    measured,
    kind,
    accessible: kind !== 'stairs',
    assignedTo: assigneeFor(edge.from, edge.to),
    inConnectionList: edge.inConnectionList,
    ...(edge.notes ? { notes: edge.notes } : {}),
  }
})

// ---------------------------------------------------------------------------
// Routing
// ---------------------------------------------------------------------------

export interface RouteOptions {
  accessibleOnly?: boolean
  /** Ignore timed edges that are not in the node sheet's connection lists. */
  listedEdgesOnly?: boolean
}

export interface Route {
  path: string[]
  edges: SchoolEdge[]
  totalSeconds: number
  usesUnmeasuredEdge: boolean
}

function buildAdjacency(options: RouteOptions = {}) {
  const adjacency = new Map<string, { to: string; edge: SchoolEdge }[]>()
  for (const edge of schoolEdges) {
    if (options.accessibleOnly && !edge.accessible) continue
    if (options.listedEdgesOnly && !edge.inConnectionList) continue
    if (!adjacency.has(edge.from)) adjacency.set(edge.from, [])
    if (!adjacency.has(edge.to)) adjacency.set(edge.to, [])
    adjacency.get(edge.from)!.push({ to: edge.to, edge })
    adjacency.get(edge.to)!.push({ to: edge.from, edge })
  }
  return adjacency
}

/** Dijkstra on walkSeconds. Returns null when no route exists. */
export function findRoute(fromId: string, toId: string, options: RouteOptions = {}): Route | null {
  if (!locationsById.has(fromId) || !locationsById.has(toId)) return null
  const adjacency = buildAdjacency(options)
  const result = findConnectionPath(fromId, toId,
    [...adjacency.values()].flatMap((neighbors) => neighbors.map(({ edge, to }) => ({
      from: edge.from === to ? edge.to : edge.from, to, edge,
    }))), (leg) => leg.edge.walkSeconds)
  if (!result) return null
  const edges = result.connections.map(({ edge }) => edge)
  return {
    path: result.path, edges, totalSeconds: result.cost,
    usesUnmeasuredEdge: edges.some((edge) => !edge.measured),
  }
}

/** Shared Dijkstra search. Directed records retain their identity and order.
 * Default cost counts connections; it is not a duration or measurement.
 */
export function findConnectionPath<T extends { from: string; to: string }>(
  fromId: string,
  toId: string,
  connections: readonly T[],
  costOf: (connection: T) => number = () => 1,
): { path: string[]; connections: T[]; cost: number } | null {
  const adjacency = new Map<string, T[]>()
  for (const connection of connections) {
    const neighbors = adjacency.get(connection.from) ?? []
    neighbors.push(connection)
    adjacency.set(connection.from, neighbors)
  }
  const distance = new Map<string, number>([[fromId, 0]])
  const previous = new Map<string, T>()
  const visited = new Set<string>()

  while (true) {
    let current: string | undefined
    for (const [id, seconds] of distance) {
      if (!visited.has(id) && (current === undefined || seconds < distance.get(current)!)) current = id
    }
    if (current === undefined) return null
    if (current === toId) break
    visited.add(current)

    for (const connection of adjacency.get(current) ?? []) {
      const to = connection.to
      const seconds = distance.get(current)! + costOf(connection)
      if (seconds < (distance.get(to) ?? Infinity)) {
        distance.set(to, seconds)
        previous.set(to, connection)
      }
    }
  }

  const path = [toId]
  const edges: T[] = []
  for (let step = previous.get(toId); step; step = previous.get(step.from)) {
    path.unshift(step.from)
    edges.unshift(step)
  }
  return {
    path,
    connections: edges,
    cost: distance.get(toId)!,
  }
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

export interface GraphValidationReport {
  /** Confirmed destinations awaiting a mapping to the imported graph. */
  locationsWithoutGraphNodes: string[]
  unknownNodeReferences: string[]
  selfLoops: string[]
  nodesWithoutConnections: string[]
  unreachableFromMainEntrance: string[]
  /** Same check, ignoring timed edges missing from the connection lists. */
  unreachableUsingListedEdgesOnly: string[]
}

const MAIN_ENTRANCE_ID = 'main-entrance'

function unreachableFrom(startId: string, options: RouteOptions) {
  const adjacency = buildAdjacency(options)
  const seen = new Set([startId])
  const stack = [startId]
  while (stack.length) {
    for (const { to } of adjacency.get(stack.pop()!) ?? []) {
      if (!seen.has(to)) {
        seen.add(to)
        stack.push(to)
      }
    }
  }
  return graphLocations.filter(({ id }) => !seen.has(id)).map(({ id }) => id)
}

export function validateGraph(): GraphValidationReport {
  const unknownNodeReferences = [
    ...rawGraph.nodes
      .filter(({ id }) => !locationsByNumber.has(id))
      .map(({ id, name }) => `JSON node ${id} (${name}) has no SchoolLocation`),
    ...schoolEdges
      .flatMap((edge) => [edge.from, edge.to].filter((id) => !locationsById.has(id)).map((id) => `${edge.from} <-> ${edge.to}: ${id}`)),
  ]
  const selfLoops = schoolEdges.filter((edge) => edge.from === edge.to).map((edge) => edge.from)
  const connected = new Set(schoolEdges.flatMap((edge) => [edge.from, edge.to]))

  return {
    locationsWithoutGraphNodes: schoolLocations.filter(({ nodeNumber }) => nodeNumber === undefined).map(({ id }) => id),
    unknownNodeReferences,
    selfLoops,
    nodesWithoutConnections: graphLocations.filter(({ id }) => !connected.has(id)).map(({ id }) => id),
    unreachableFromMainEntrance: unreachableFrom(MAIN_ENTRANCE_ID, {}),
    unreachableUsingListedEdgesOnly: unreachableFrom(MAIN_ENTRANCE_ID, { listedEdgesOnly: true }),
  }
}

if (import.meta.env?.DEV) {
  console.info('School graph validation', validateGraph())
}
