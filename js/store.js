// Shared variables. Every game and tool publishes here; the terminal reads and writes them.
const vars = new Map();
const listeners = new Set();
let group = 'site';
const notify = () => listeners.forEach(f => f());

export const store = {
  /** Variables defined after this call belong to the named tool. */
  group(name) { group = name; },
  /** Declare a variable. `set` (optional) makes it writable from the terminal. */
  define(name, value, info, set) { vars.set(name, { value, info, set, group, builtin: true }); },
  has: name => vars.has(name),
  get: name => vars.get(name)?.value,
  entries: () => [...vars],
  /** Used by the tools themselves. */
  put(name, value) {
    const v = vars.get(name);
    if (v) { if (v.value === value) return; v.value = value; }
    else vars.set(name, { value, info: 'yours', group: 'yours' });
    notify();
  },
  /** Used by the terminal: respects read-only variables and runs setters. */
  assign(name, value) {
    const v = vars.get(name);
    if (v?.builtin) {
      if (!v.set) throw new Error(`${name} is read-only: it's measured by the site`);
      const r = v.set(value);
      if (r !== undefined) v.value = r;
      notify();
    } else this.put(name, value);
  },
  remove(name) { if (vars.get(name)?.builtin) throw new Error(`${name} is built in and can't be deleted`); vars.delete(name); notify(); },
  /** Replace the set of variables left behind by the last Python run. */
  putPython(obj) {
    for (const [k, v] of vars) if (v.info === 'from Python') vars.delete(k);
    for (const [k, value] of Object.entries(obj)) if (!vars.get(k)?.builtin) vars.set(k, { value, info: 'from Python', group: 'your Python code' });
    notify();
  },
  subscribe(f) { listeners.add(f); return () => listeners.delete(f); },
};

export const save = (k, v) => { try { localStorage.setItem('toybox.' + k, JSON.stringify(v)); } catch { /* private mode */ } };
export const load = (k, d) => { try { return JSON.parse(localStorage.getItem('toybox.' + k)) ?? d; } catch { return d; } };
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
