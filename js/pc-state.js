// The current PC build, shared by the builder page and the terminal.
import { store, save, load } from './store.js';
import { SLOTS, PARTS, PRESETS, partOf, check } from './pc-data.js';

export const build = load('pc', null) ?? { ...PRESETS['Good at 1440p'] };
for (const s of Object.keys(build)) if (!PARTS[s] || !partOf(s, build[s])) delete build[s];
const name = s => build[s] ? partOf(s, build[s]).name : null;

export function publish(keep = true) {
  const r = check(build);
  if (keep) save('pc', build);
  for (const [s] of SLOTS) store.put('pc_' + s, name(s));
  store.put('pc_total', r.total); store.put('pc_watts', r.watts);
  store.put('pc_problems', r.problems.map(p => p.text));
  store.put('pc_ok', !r.missing.length && !r.problems.length);
  store.put('pc_parts', Object.fromEntries(SLOTS.filter(([s]) => build[s]).map(([s]) => [s, name(s)])));
  return r;
}
export function replaceBuild(next) { for (const s of Object.keys(build)) delete build[s]; Object.assign(build, next); }

/** Set a part from the terminal by any piece of its name, e.g. "5080". None removes it. */
export function setPart(slot, v) {
  if (v === null) delete build[slot];
  else {
    const q = String(v).toLowerCase().trim(), all = PARTS[slot];
    const hits = all.filter(p => p.name.toLowerCase() === q || p.id === q), near = hits.length ? hits : all.filter(p => p.name.toLowerCase().includes(q));
    if (!q || near.length !== 1) throw new Error(`${near.length > 1 && q ? `More than one part matches "${v}"` : `No part matches "${v}"`}. Choose from:\n${(q && near.length ? near : all).map(p => '  ' + p.name).join('\n')}`);
    build[slot] = near[0].id;
  }
  publish(); return name(slot);
}
