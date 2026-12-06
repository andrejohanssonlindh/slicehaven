import { type CompiledMap, type MapRule, type MapSpec, compileMap } from '../../core/world3d/mapgen';
import { BEHAVIOURS } from '../behaviours';
import { PERSON_KINDS } from '../people';
import { THINGS } from '../things';

/**
 * Every map in the game is a JSON file here (`<name>.json`, its `name` the same), found without a list to edit; and
 * every map rule is a file in `rules/` (one rule each, its `id` what maps call it). `tests/maps.test.ts` checks every
 * map compiles with no problems (arena: the gladiator ring). (A vitest run that misses a brand-new file has a stale glob: edit this file once.) Rules include `farmstead` (C1). Battles: `field` (B8c).
 */
const mapFiles = import.meta.glob<{ default: MapSpec }>('./*.json', { eager: true });
const ruleFiles = import.meta.glob<{ default: MapRule }>('./rules/*.ts', { eager: true });

export const MAPS: Record<string, MapSpec> = Object.fromEntries(
  Object.entries(mapFiles).map(([path, m]) => {
    const file = path.replace(/^\.\/|\.json$/g, '');
    if (m.default.name !== file) throw new Error(`the map in ${file}.json is called ${m.default.name}: the two must match`);
    return [file, m.default];
  }),
);

export const MAP_RULES: Record<string, MapRule> = {};
for (const m of Object.values(ruleFiles)) {
  if (MAP_RULES[m.default.id]) throw new Error(`two map rules are called ${m.default.id}`);
  MAP_RULES[m.default.id] = m.default;
}

/** Compile a map against everything the game has: the kinds of thing and person, the rules, the behaviours. */
export const compile = (spec: MapSpec): CompiledMap => compileMap(spec, THINGS, { persons: PERSON_KINDS, rules: MAP_RULES, behaviours: BEHAVIOURS });

const compiled = new Map<string, CompiledMap>();

/** The compiled map (cached): ground, layout, hero start, the people, and any problems. */
export function mapNamed(name: string): CompiledMap {
  let c = compiled.get(name);
  if (!c) {
    const spec = MAPS[name];
    if (!spec) throw new Error(`no map called ${name}`);
    compiled.set(name, (c = compile(spec)));
  }
  return c;
}
