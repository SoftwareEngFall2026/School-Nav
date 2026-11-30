# School Nav: connection-driven navigation

## Run and check

- `npm run dev` starts the development UI.
- `npm test` runs the TypeScript data/routing tests in memory with Node's test runner.
- `npm run build` type-checks and produces the production app.
- `npm run lint` checks the source.

## Test the first proposed journey

In development, enable **Show proposed routes**, then type W-301 as the start
and W-303 as the destination (or select them through Other → White Pod).
The calculated path uses the existing JSON adjacencies 47–48 and 48–49.
It displays the instructions from the two directed records in `writtenRoutes.ts`,
not a fixed-pair override. The result is explicitly **NOT verified**.
W-302 is a checkpoint, not an instruction to enter that classroom.

Both real records remain pending. Normal navigation currently has no approved
connections and reports unavailable; production has no proposed-route checkbox.
The older raw graph remains available for analysis, but its 187 imported edges
are not automatically treated as supported navigation.

## Level 3 annotated hallway network

`level3Hallways.ts` traces the green hallway lines from **Level 3 (9).pdf**
using the existing 3600 × 2542 image coordinates. It supplies 19 internal
waypoints and 24 passages, each stored as two directed pending connections.
Green overlaps with red/orange outlines identify pod entrances. The legacy
numbered graph and existing classroom markers remain separate and unchanged.

`writtenConnections` includes these proposals. For a data-level preview:

```ts
findWrittenRoute('l3-science-west', 'l3-orange-se', { allowProposed: true })
```

The result follows hallway junctions and retains each segment's normalized
`mapPath` polyline for future map drawing. Validation checks the map, floor,
waypoint endpoints and bounded geometry. Default navigation excludes pending
connections. Internal waypoints are hidden from destination menus; the UI does
not yet draw these paths or offer hallway endpoints as destinations.

`level3ClassroomAccess.ts` associates all 55 positioned Level 3 destinations
(the original 32 rooms, W-310–W-314, O-314, O-315–O-318, O-320–O-325A, O-343, O-348,
OSA/O-336, SLD/O-330,
the Learning Commons, the High School Office and Middle School Languages) with
appropriate hallway junctions, using the user's
assumption that their doors open onto the green hallways. Later additions use
the same nearest-corridor rule, mirroring the west-side Orange Pod assignments. Each association supplies separate exit and entry
connections. These are conceptual links: no exact doorway position or straight
walking line from the room marker is asserted. Rooms without confirmed map
positions remain unconnected.

For example, in development enable **Show proposed routes**, select or type
**W-307A → O-326**, and get directions. The same route is available through:

```ts
findWrittenRoute('w-307a', 'o-326', { allowProposed: true })
```

Access records retain explicit `assumedAccess` provenance and stay proposed,
along with the hallway records; default approved navigation is unchanged.
Stair-level transitions and final instruction wording remain outside this
conceptual model. Distances and times remain absent; route selection currently
counts segments, not physical metres.

## Other proposed connections

Mill ↔ Robotics Room uses listed graph adjacency (nodes 55–58); both are
confirmed on Level 2, so it is a proposed same-floor route in each direction.
Other listed legacy room-to-room pairs on Level 3 (W-303–W-304, W-306–W-309,
OSA–SLD, Learning Commons–W rooms) are deliberately not added: every endpoint
is already reachable through the hallway network, and fewer-hop legacy shortcuts
would replace turn-by-turn hallway directions with unverified text segments.

## Walking instructions

`routeDirections.ts` formats the route returned by `findWrittenRoute`; it does
not change the search, connections or route order. Consecutive unreviewed
hallway polylines are joined and normalized coordinates are converted back to
image pixels before calculating turns. With the image Y-axis pointing down,
a positive signed angle is a right turn. Changes below 30 degrees and drawing
jogs under 10 pixels are suppressed; 110-degree changes are sharp turns and
150-degree reversals are U-turns. Reviewed instructions are reused verbatim.

Only route-specific landmark metadata supplies landmark wording. The traced
Orange staircase bypasses use one instruction to follow the hallway around
the staircase instead of announcing each small bend. Orange entrance wording
is directional. Room-center positions never determine turns or doorway sides.
The route remains proposed, and the UI displays notes about assumed room
access or missing walking geometry. Exact initial headings and final doorway
approaches still need checking. Improve remaining routes by adding traced
hallway geometry where absent and reviewing access and directional wording.

## Revised Level 3 locations and staircases

The current reference is **Level 3 (11).pdf**, with the same 3600 × 2542
coordinate system. O-315–O-318 and O-320–O-323 now have orange-label map
positions. Their existing IDs and categories are preserved; each now has an
explicit, proposed access assignment in `level3ClassroomAccess.ts`.

**OSA/O-336** reuses `osa-corner` (legacy node 17) and **SLD/O-330** reuses
`sld-pod` (legacy node 80). Each is one `area` with a representative position
and a room-number alias. Internal rooms are not separate destinations. The
repository has no boundary-polygon model, so the full outlines remain in the
reference image/PDF. The representative points and outlines are not entrances;
each area has one conceptual access link to the nearest Orange corridor junction.
The Learning Commons has a representative position from its blue label.
Named offices, areas and the Learning Commons may receive access without a
room number; classrooms still need one.

Per the user, the **High School Office** is on Level 3 beside the Orange
staircase (Bottom O → Top O) with Red/Math as its nearest pod. It is placed in
the block east of that staircase (labelled "HS Maths" on the 2010 drawing) and
joins the hallway east of the staircase; the exact office boundary still needs
confirmation. **Middle School Languages** is one area for the MS Language
rooms around the Yellow staircase, joined at the science corridor's east
junction. **O-343** is Mrs. Jackson's (High School Counselor) office: the small
room beside O-329, directly across the west Orange corridor from OSA, sharing
OSA's corridor junction.

**W-310–W-314** are the Middle School student support rooms: the outer row of
five rooms north of the green science-ring corridor (outside the science pod,
doors L7/D001–D005), numbered west to east. W-310 and W-311 are the Middle
School SLD rooms, W-312 is the High School Tech Office, W-313 is Mr. Hosier's
(Middle School Counselor) office and W-314 is the Head of Middle School Student
Services' office. They join the top corridor at its nearest bend.

Small rooms in the strips between the Orange corridor and its perimeter rows:
**O-314** (Social Studies department room, beside O-311/O-312/O-313; O-312 is
the other), **O-324** (English department room nearest O-327, which is the
other) and **O-325A** (SLD testing room, just outside the SLD/O-330 outline).
**O-348** is the small room below O-343, directly across the south corridor
from O-325A. Every numbered Level 3 room now has a position and hallway access.

Purple outlines identify the **Red**, **Orange** and **Yellow** staircases.
Their physical footprint markers are `staircase` locations, separate from
hallway junctions. Entrances/landings remain under review; there are no new
stair access or cross-floor connections. Green/Blue staircase identities are
not established by purple outlines on this revision. Legacy hallway names and
node numbers are not treated as staircase landing evidence.

`schoolStaircases` provides shared identities; future `staircase-landing`
locations carry `staircaseId`, their own stable ID and their own floor. Red's
earlier confirmed served floors `[3, 2, 1]` are retained; Orange and Yellow are
confirmed here only on Level 3. Connection validation checks identified stair
travel against matching identities and confirmed served floors. The existing
routing model already handles reviewed `stairs` transitions, so no second
routing system is needed.

For Level 2, provide staircase identities, floor-specific landing positions,
which floors they actually serve, and hallway access paths. Level 3 landing
entrances also need confirmation before either floor can be joined. Add
separate directed stair records only after connectivity and wording are
reviewed. No real Level 2 landings or transition records have been created.

## Review and expand

Confirm the actual corridor sequence, door access, passage types and forward
wording in a walkthrough before setting review flags. The old Level 3 plan is a
2010 draft and does not establish current room-door identities.
Add reviewed directed connection records to `writtenConnections` using existing
location IDs. `validateWrittenConnections` checks them before the shared Dijkstra
search combines them. No per-journey routing code is needed. Reverse instructions
need separate records. Unknown floors and incomplete transitions are excluded;
verified floor changes require an explicit stair/ramp connection. Missing times
stay absent and search costs are never shown as walking durations.

The original Vite template reference follows.

---

# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
