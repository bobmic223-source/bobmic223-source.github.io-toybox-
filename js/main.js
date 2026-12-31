import { store, load } from './store.js';
import { findBody, SYSTEMS } from './space-data.js';
import { createTerminal } from './terminal.js';
import { ART } from './art.js';

const TOOLS = [
  { id: 'space', name: 'Space navigator', line: 'Fly to real planets and star systems', file: './space.js' },
  { id: 'python', name: 'Python lab', line: 'Learn it in 14 lessons, or just run code', file: './python.js' },
  { id: 'pc', name: 'PC builder', line: 'Pick parts, check they fit, see it in 3D', file: './pc.js' },
  { id: 'typing', name: 'Typing test', line: 'Words or code, against the clock', file: './typing.js' },
  { id: 'terminal', name: 'Terminal', line: 'See and change every variable on the site' },
  { id: 'snake', name: 'Snake', line: 'Eat, grow, don’t bite yourself', file: './snake.js' },
  { id: '2048', name: '2048', line: 'Slide the tiles, double the numbers', file: './g2048.js' },
];
const $ = s => document.querySelector(s);
const main = $('#main'), dock = $('#dock'), termBtn = $('#termBtn');

// ---- shared variables ----
store.define('page', 'home', 'the page you are on', v => {
  const t = TOOLS.find(t => t.id === v);
  if (!t && v !== 'home') throw new Error(`page must be one of: home, ${TOOLS.map(t => t.id).join(', ')}`);
  location.hash = t ? `#/${t.id}` : '#/';
});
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
store.define('lessons_done', load('lessons', []).length, 'Python lessons passed');
store.define('pc_total', null, 'PC build price, US$');
store.define('pc_watts', null, 'PC build power draw');
store.define('pc_ok', null, 'does the PC build fit together');
store.define('pc_parts', {}, 'parts in your PC build');
store.define('wpm', null, 'last typing speed');
store.define('accuracy', null, 'last typing accuracy, %');
store.define('best_wpm', load('bestWpm', null), 'your best typing speed');
store.define('snake_score', 0, 'Snake score');
store.define('snake_best', load('snakeBest', 0), 'Snake record');
store.define('snake_speed', 8, 'Snake moves per second, 2 to 30', v => {
  if (typeof v !== 'number' || v < 2 || v > 30) throw new Error('snake_speed must be a number from 2 to 30');
  return v;
});
store.define('score_2048', load('g2048', {}).score ?? 0, '2048 score');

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

const home = () => {
  main.innerHTML = `
    <div class="intro"><h1>Pick something to play with</h1><p>Seven games and tools. Free, no account, and nothing you do here leaves your browser.</p></div>
    <div class="tiles">${TOOLS.map(t => `<a class="tile t-${t.id}" href="#/${t.id}">${ART[t.id]}<span><b>${t.name}</b>${t.line}</span></a>`).join('')}</div>
    <footer>Press <kbd>\`</kbd> anywhere to open the terminal. Built with Pyodide and three.js.</footer>`;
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
  document.title = tool ? `${tool.name} | Toybox` : 'Toybox games and tools';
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
  main.innerHTML = `<p class="loading">Opening ${tool.name}</p>`;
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
