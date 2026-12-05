# 3D world: authoring maps and rooms (how to add things without tuning code)

*2026-10-28. Decision from the director: there will be a lot of maps, some large, so a map or a room must be cheap to make. Nothing is placed by hand-tuned coordinates unless it has to be.*

## The plan, and where this sits
What to build next is [the plan](../todo.md). This page is **authoring**: making every map and room data, not tuning.

Two systems, both pure (`core/`), tested, deterministic:

1. **Rooms are furnished by rules** (`core/world3d/roomplan.ts`; the kinds of room in `content/things/kinds/rooms.ts`, furnished by `content/furnish.ts`).
2. **Maps are written as intent and compiled** (`core/world3d/mapgen.ts`, content in `content/maps/`).

## Adding a kind of room
A kind of room is a kind of thing (2026-10-31), an entry in `content/things/kinds/rooms.ts`: a list of lines in priority order, each a piece (a kind of furniture) and a rule. No coordinates. A map names it in a house's `room`; a name nobody defined is reported and the house gets a `home`.

```ts
room('bakery', 'room', 'A bakery: an oven, a kneading trough, loaves on the shelves.', [
  { piece: 'oven', rule: corner('backRight'), fire: true },
  { piece: 'kneadtrough', rule: corner('backLeft') },
  { piece: 'shelf', variant: 'loaves', rule: back(0.35), lift: 22 },
  { piece: 'counter', variant: 'bread', rule: center(0, 0.6) },
  { piece: 'basket', rule: free },
]),
```
A kind can inherit its parent's recipe and change it: `{ id: 'fisher', is: 'home', room: { without: ['sacks'], plus: [nets, hungNet] } }` is a home without the sacks, with nets. The kinds today: `home`, `fisher`, `taproom` (an inn's common room; the building is `inn`), `bakery`, `herbalist`, `fishmonger`, `general`, `weaver`, `smithy`, and the rooms of bigger buildings, `guestroom`, `landing`, `attic`, `upstairs`, `horsestall`, `aisle`.
- **Rules**: `back(x)` and `front(x)` along a wall, `side('left'|'right', z)`, `corner(...)`, `center(dx, dz)`, `around` another piece (by id, optionally a `side`), `free` (anywhere there is room). A piece whose rule fails falls back to `free`; the fire never does.
- **Pieces** are kinds of furniture (`content/things/kinds/furniture.ts`): `floor` stands and blocks feet, `flat` lies on the floor (rug, straw), `hung` is on the back wall at a `lift`. The smithy's forge, anvil, quench tub, workbench, coal bin and tool rack are pieces like the rest.
- **Sizes come from the model's footprint**, so a new piece needs only an entry (`floor(F, 'look')`) and its model file in `content/things/models/`. A piece whose model differs by line (`counter`, `shelf`) takes the line's `variant` and seed.
- **The solver** (`planRoom`) keeps the door clear, never overlaps two pieces, and refuses any spot that would leave the door unable to reach 92 % of the free floor (with a wider walker than the real one, because the nav grid is coarse). Low-priority pieces drop out of a room that is too small; the first four lines and the fire never do (tested). The footprints go straight into the nav grid, so furniture blocks feet.
- Tests (`tests/furnish.test.ts`) run every kind of room in four house sizes, found by themselves.

## Rooms upstairs and bigger buildings
A map house can be `plan: 'inn' | 'shop' | 'stable'` (own size, storeys, stairs); `room` is still the ground floor's kind. A building's other rooms have a role (`guest`, `landing`, `attic`, `upstairs`, `stall`, `aisle`), and the kind of building says which kind of room each role is (`rooms`, inherited from the `building` family: a stall is a `horsestall`). A new role is a line there and a line in `house.ts` where the rooms are made. A piece with `vary: true` takes a seed from its room (each stall's horse differs). See the handover, session 29.

## Adding a map
A map is a JSON file, `content/maps/<name>.json` (its `name` the same). It is found by itself: no list to edit. Look at `hamlet.json`: houses by intent, the rest by rules. JSON has no comments, so a map says what it is in `about`.

```json
"houses": [
  { "id": "inn", "room": "taproom", "plan": "inn", "roof": "tile", "torch": true, "at": { "road": 0, "t": 0.5, "side": "north" } },
  { "id": "cottage", "size": "small", "roof": "sod", "at": { "x": 12, "z": -30, "rot": 0.1 } }
],
"rules": [
  { "rule": "torches", "road": 0, "every": 14, "side": "south" },
  { "rule": "street", "id": "east", "road": 0, "from": 400, "to": 1100, "every": 20, "cycle": [{ "size": "small" }, { "room": "taproom", "max": 1 }] },
  { "rule": "scatter", "kind": "tree", "count": 70, "area": { "ring": [0, 0, 40, 64] } }
],
"doorMud": true,
"hero": { "house": "inn" }
```
- **Houses** go along a road (`road` index, `m` metres from its start or `t` a share 0 to 1, a compass `side`, optional `gap`) and face it, or at an exact `x, z, rot`. Sizes `small`/`medium`/`large` (or `{width, depth}`), roofs thatch/shingle/tile/sod, a `room` kind, a `plan` (kind of building), `torch` for a torch by the door.
- **Rules** (`"rule": "<name>"`) place things by intent, in the order written. Each is one file in `content/maps/rules/` (`MapRule` in `core/world3d/mapgen.ts`: its name, the keys it takes, its phase, and `expand`). A new rule is a new file. There are five:
  - `street`: houses along a road every so many metres, on one or both sides; listed (`houses`, ids kept) or by turns from `cycle` (a look with `max` is used only that often).
  - `torches`: a torch post (or any `kind`) every so many metres along one side of a road.
  - `scatter`: a number of a kind in an `area` (`circle`, `rect`, `ring`, `all`), at seeded spots clear of houses, roads, water and each other (each thing's `keepClear`). It reports `only room for N of M`.
  - `oval`: a wall round an ellipse (`at`, `rx`, `rz`, a `kind` of run, `palisade` by default, pieces about `every` m), with `gaps` (`{ "at": degrees, "width": m }`, 0 east, 90 south) for gates, a `posts` kind either side of each gap, and `floor: true` to tread the inside bare (it adds mud patches through `ctx.mud`; the ground reads them). Tested in `tests/oval-rule.test.ts`.
  - `farmstead`: a farm round a yard (`id`, `at`: [x, z], `opens`: degrees toward the open side, 0 east, 90 south, `yard` m, default 14): the farmhouse `<id>` at the back (a home, or `room`), `<id>-barn` and `<id>-shed` facing in from the sides (`mirror` swaps them), the yard trodden bare, `well: true` for a well. Plants scattered later keep off trodden ground. Checked by `tests/maps.test.ts`; seen in `e2e/spike3d-rooms.e2e.ts`.
- **Wild** woods (`wild`) are made chunk by chunk; `area` keeps them to a district.
- **Compile** (`compileMap`, or `compile` in `content/maps`, which brings every library) returns the ground, the layout, the hero start, the people and **`problems`**: a house in the lake or on a road or touching another, a thing off the map, a door the hero cannot reach, an id used twice, a person nobody can be, **a key nothing reads (a typo)**, a rule nobody wrote. `tests/maps.test.ts` requires **no problems for every map**, so a new file is checked the moment it is saved.
- **Maps today**: `hamlet`, `spike`, `wilds`, and `arena` (a 30 by 15 m oval of packed earth in a palisade, a gate east and west, pillars that stop the eye, a knee-high wall stub, barrels, crates and a woodpile; no people, for trying fights; kinds `pillar` and `lowwall`).
- **See it**: `/spike3d/?map=hamlet`. Problems also go to the browser console. `?world=N` overrides the size.
- Deterministic: same spec, same world (the seed is in the spec).

## The map maker and notes
`/mapmaker/` shows a map from above and edits what is placed by hand ([map maker](map-maker.md)). A map can carry **notes** (`"notes": [{ "id": "n1", "at": [x, z], "text": "…", "r": 6, "by": "director" }]`, `done: true` when dealt with): the director's are requests about that spot, Claude answers with its own (`"by": "claude"`) and ticks theirs off. **Before changing a map, read its notes; after, look at it:** `npm run map:shot -- <name>` saves `e2e/out/map-<name>.png` and prints the notes and problems (`--draft-file x.json` for a map pasted in the chat but not yet saved). Write map files as `mapToJson` does (one entry a line).

## What is not done
Houses and placed things stream by chunk ([scale](world3d-scale.md)). Still missing, each on [the plan](../todo.md): fields and pasture (C2, C3). (The farmstead rule, C1, is built; the map maker, C5, has its first slice.) Not on the plan yet: a `fence` and `path` along a line, hills in the ground (a map has only a lake and roads).
