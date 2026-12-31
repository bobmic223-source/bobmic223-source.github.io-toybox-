import { store, load, save, calm } from './store.js';
import { findBody, SYSTEMS } from './space-data.js';
import { LESSONS } from './lessons.js';
import { SLOTS } from './pc-data.js';
import { publish, setPart } from './pc-state.js';
import { createTerminal } from './terminal.js';

const TOOLS = [
  { id: 'space', name: 'Space map', line: 'A 3D map of nine real star systems. Click a star to go there, then click its planets and moons.', file: './space.js' },
  { id: 'python', name: 'Python', line: 'Fourteen short lessons that check your code, or an empty editor if you just want to run something. Standard library only.', file: './python.js' },
  { id: 'pc', name: 'PC builder', line: 'Choose parts and it tells you what won’t fit: wrong socket, card too long, not enough power. Prices are rough, not live.', file: './pc.js' },
  { id: 'typing', name: 'Typing test', line: '15 seconds to 2 minutes, on common English words or lines of Python.', file: './typing.js' },
  { id: 'terminal', name: 'Terminal', line: 'Prints and changes the variables behind everything else here. Try print(planet).' },
  { id: 'snake', name: 'Snake', line: 'The usual rules. Change snake_speed in the terminal if it’s too slow.', file: './snake.js' },
  { id: '2048', name: '2048', line: 'The usual rules, with one undo.', file: './g2048.js' },
];
const $ = s => document.querySelector(s);
const main = $('#main'), dock = $('#dock'), termBtn = $('#termBtn');

// ---- shared variables ----
const bool = (n, v) => { if (typeof v !== 'boolean') throw new Error(`${n} must be True or False`); return v; };
store.define('page', 'home', 'the page you are on', v => {
  const t = TOOLS.find(t => t.id === v);
  if (!t && v !== 'home') throw new Error(`page must be one of: home, ${TOOLS.map(t => t.id).join(', ')}`);
  location.hash = t ? `#/${t.id}` : '#/';
});
store.group('space');
store.define('planet', null, 'planet or moon in view', v => {
  const hit = findBody(String(v));
  if (!hit) throw new Error(`I don't know a planet called ${v}. Try "Saturn", "Titan" or "TRAPPIST-1 e"`);
  location.hash = `#/space/${hit.system.id}/${hit.body.id}`; return hit.body.name;
});
store.define('star_system', null, 'star system in view', v => {
  const s = SYSTEMS.find(s => [s.id, s.name.toLowerCase()].includes(String(v).toLowerCase()));
  if (!s) throw new Error(`Star systems: ${SYSTEMS.map(s => s.name).join(', ')}`);
  location.hash = `#/space/${s.id}`; return s.name;
});
store.define('distance_ly', null, 'light years to that system');
store.define('warp', 1, 'orbit speed, 0 to 20', v => {
  if (typeof v !== 'number' || v < 0 || v > 20) throw new Error('warp must be a number from 0 to 20');
  return v;
});
store.define('space_paused', calm, 'are the orbits frozen', v => bool('space_paused', v));
store.define('planets', [], 'worlds in this star system');
store.define('radius_km', null, 'radius of the planet in view');
store.define('year_days', null, 'how long its orbit takes');
store.define('moons', [], 'moons of the planet in view');

store.group('python');
store.define('lesson', null, 'open lesson, None in the free runner', v => {
  const l = v === null ? { id: 'run' } : LESSONS.find((l, i) => l.id === v || i + 1 === v);
  if (!l) throw new Error(`Lessons: 1 to ${LESSONS.length}, or ${LESSONS.map(l => l.id).join(', ')}`);
  location.hash = `#/python/${l.id}`; return v === null ? null : l.id;
});
store.define('lessons_done', load('lessons', []).length, 'Python lessons passed');
store.define('python_code', load('code.free', ''), 'the code in the editor', v => {
  if (typeof v !== 'string') throw new Error('python_code must be text, like "print(1)"');
  if (store.get('page') !== 'python') { save('code.free', v); location.hash = '#/python/run'; }
  return v;
});
store.define('python_output', '', 'what your last run printed');

store.group('pc');
for (const [slot, label] of SLOTS) store.define('pc_' + slot, null, label.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase()), v => setPart(slot, v));
store.define('pc_total', 0, 'price, US$');
store.define('pc_watts', 0, 'power draw at full load');
store.define('pc_ok', false, 'does it all fit together');
store.define('pc_problems', [], 'what is wrong with the build');
store.define('pc_parts', {}, 'every part together');
publish(false);

store.group('typing');
store.define('typing_mode', load('typeMode', 'words'), '"words" or "code"', v => {
  if (v !== 'words' && v !== 'code') throw new Error('typing_mode must be "words" or "code"');
  save('typeMode', v); return v;
});
store.define('typing_secs', load('typeSecs', 30), 'length of the test, 5 to 300', v => {
  if (!Number.isInteger(v) || v < 5 || v > 300) throw new Error('typing_secs must be a whole number from 5 to 300');
  save('typeSecs', v); return v;
});
store.define('typing_text', '', 'the text to type');
store.define('typed', '', 'what you have typed so far');
store.define('wpm', null, 'last typing speed');
store.define('accuracy', null, 'last accuracy, %');
store.define('best_wpm', load('bestWpm', null), 'your best speed');

store.group('snake');
store.define('snake_score', 0, 'score');
store.define('snake_best', load('snakeBest', 0), 'record');
store.define('snake_speed', 8, 'moves per second, 2 to 30', v => {
  if (typeof v !== 'number' || v < 2 || v > 30) throw new Error('snake_speed must be a number from 2 to 30');
  return v;
});
store.define('snake_state', 'idle', 'idle, play, pause or dead');
store.define('snake_dir', 'right', 'which way it is heading');
store.define('snake_body', [], 'every square it covers, head first');
store.define('snake_food', null, 'where the apple is');

store.group('2048');
const g = load('g2048', {});
store.define('score_2048', g.score ?? 0, 'score');
store.define('best_2048', load('best2048', 0), 'record');
store.define('biggest_tile', Math.max(0, ...(g.tiles ?? []).map(t => t.v)), 'your highest tile');
store.define('board_2048', [], 'the board, row by row');

// ---- terminal: one instance that moves between the dock and its own page ----
const term = createTerminal(TOOLS);
const setDock = open => {
  if (current?.id === 'terminal') { term.focus(); return; }
  dock.hidden = !open; document.body.classList.toggle('docked', open);
  termBtn.setAttribute('aria-expanded', open);
  if (open) { dock.append(term.el); term.focus(); }
};
termBtn.onclick = () => setDock(dock.hidden);
addEventListener('keydown', e => {
  if (e.key === '`' && (e.ctrlKey || !e.target.closest('input,textarea,select'))) { e.preventDefault(); setDock(dock.hidden); }
  if (e.key === 'Escape' && !dock.hidden && dock.contains(document.activeElement)) { setDock(false); termBtn.focus(); }
});

$('#nav').innerHTML = TOOLS.filter(t => t.id !== 'terminal').map(t => `<a href="#/${t.id}">${t.name}</a>`).join('');

// What you've done so far, shown under each entry on the menu.
const mine = {
  python: () => store.get('lessons_done') && `${store.get('lessons_done')} of ${LESSONS.length} lessons done`,
  pc: () => load('pc', null) && store.get('pc_total') && `Your build: $${store.get('pc_total').toLocaleString('en')}`,
  typing: () => store.get('best_wpm') && `Your best: ${store.get('best_wpm')} words a minute`,
  snake: () => store.get('snake_best') && `Your best: ${store.get('snake_best')}`,
  2048: () => store.get('best_2048') && `Your best: ${store.get('best_2048')}`,
};
const home = () => {
  main.innerHTML = `<div class="home"><h1>Games and tools</h1><p>They all run in your browser. Scores and code are saved on this device only.</p>
    <ul>${TOOLS.map(t => { const m = mine[t.id]?.(); return `<li><img src="img/${t.id}.jpg" width="400" height="250" alt=""><div><h2><a href="#/${t.id}">${t.name}</a></h2><p>${t.line}</p>${m ? `<p class="mine">${m}</p>` : ''}</div></li>`; }).join('')}</ul>
    <footer>Press <kbd>\`</kbd> on any page to open the terminal. Python is <a href="https://pyodide.org">Pyodide</a>; the 3D uses <a href="https://threejs.org">three.js</a>.</footer></div>`;
};

// ---- router ----
let current = null, ticket = 0;
async function route() {
  const [id = '', ...rest] = location.hash.replace(/^#\/?/, '').split('/').map(s => { try { return decodeURIComponent(s); } catch { return s; } });
  const tool = TOOLS.find(t => t.id === id);
  if (tool && current?.id === id) { current.route?.(rest); return; }
  const mine = ++ticket;
  current?.unmount?.(); current = null;
  main.dataset.tool = tool?.id ?? 'home';
  document.title = tool ? `${tool.name} | Toybox` : 'Toybox';
  store.put('page', tool?.id ?? 'home');
  document.querySelectorAll('#nav a').forEach(a => a.hash === `#/${id}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const on = $('#nav [aria-current]'); if (on) $('#nav').scrollLeft = on.offsetLeft - $('#nav').offsetLeft - 20;
  scrollTo(0, 0);
  if (!tool) return home();
  if (id === 'terminal') {
    setDock(false);
    main.innerHTML = '<div class="term-page"><h1>Terminal</h1></div>';
    main.firstChild.append(term.el); current = { id }; term.focus(); return;
  }
  main.innerHTML = `<p class="loading">Loading</p>`;
  try {
    const mod = await import(tool.file);
    if (mine !== ticket) return;
    main.replaceChildren();
    current = { id, ...mod.mount(main, rest) };
  } catch (e) {
    console.error(e);
    if (mine === ticket) main.innerHTML = `<p class="loading">${tool.name} didn’t load. Check your connection and refresh the page.</p>`;
  }
}
addEventListener('hashchange', route);
route();
