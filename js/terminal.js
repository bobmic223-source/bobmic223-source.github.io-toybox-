import { store, save, load } from './store.js';
import { run, repr, functions } from './lang.js';

const HELP = `print(planet)          show a variable
x = 5                  make your own
planet = "Saturn"      some variables control the site
vars                   list every variable from every tool
vars snake             just one tool: site, space, python, pc, typing, snake, 2048
pc_gpu = "5080"        change a part by a piece of its name
open space             go to a tool: space, python, pc, typing, snake, 2048, home
clear                  empty the screen
history                what you typed before

Maths, text, lists, one-line for and if all work:
for i in range(3): print(i, i ** 2)

Functions: ${Object.keys(functions).join(', ')}
Up and down arrows step through old commands. Tab completes names.`;

const clip = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
const groups = () => { const m = new Map(); for (const e of store.entries()) { const g = e[1].group; m.has(g) ? m.get(g).push(e) : m.set(g, [e]); } return [...m]; };

const COMMANDS = ['help', 'vars', 'open', 'clear', 'history'];

export function createTerminal(tools) {
  const el = document.createElement('div');
  el.className = 'term';
  el.innerHTML = `
    <div class="term-main">
      <div class="term-out" role="log" aria-label="Terminal output" tabindex="0"></div>
      <form class="term-in"><label for="termInput">&gt;&gt;&gt;</label>
      <input id="termInput" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="print(planet)" aria-label="Type a command"></form>
    </div>
    <div class="term-vars"><h2>Variables</h2><p>Underlined ones can be changed.</p><ul></ul></div>`;
  const out = el.querySelector('.term-out'), input = el.querySelector('input'), list = el.querySelector('ul');
  let hist = load('history', []), at = hist.length;

  const print = (text, cls = '') => {
    const p = document.createElement('div');
    p.className = cls; p.textContent = text.length > 20000 ? text.slice(0, 20000) + '…' : text;
    out.append(p);
    while (out.childElementCount > 500) out.firstChild.remove();
    out.scrollTop = out.scrollHeight;
  };

  const env = {
    has: store.has, get: store.get, set: (n, v) => store.assign(n, v), print,
    del: n => { if (!store.has(n)) throw new Error(`NameError: there's no variable called ${n}`); store.remove(n); },
    readonly: n => { const v = store.entries().find(([k]) => k === n)?.[1]; return !!v?.builtin; },
  };

  function exec(line) {
    print('>>> ' + line, 'cmd');
    const [cmd, arg = ''] = line.trim().split(/\s+/);
    try {
      if (/^(help|vars( \w+)?|clear|history)(\(\))?$/.test(line.trim())) {
        const c = cmd.replace('()', '');
        if (c === 'help') print(HELP);
        else if (c === 'clear') out.replaceChildren();
        else if (c === 'history') print(hist.join('\n'));
        else {
          const hits = groups().filter(([g]) => !arg || g === arg.toLowerCase());
          if (hits.length) print(hits.map(([g, vs]) => `${g}\n` + vs.map(([k, v]) => `  ${k.padEnd(14)} ${clip(repr(v.value), 34).padEnd(35)}${v.info}${v.set ? ' (change it)' : ''}`).join('\n')).join('\n\n'));
          else print(`No variables for "${arg}". Try: ${groups().map(([g]) => g).join(', ')}`, 'err');
        }
      } else if (cmd === 'open' && !/^open\s*[=(]/.test(line)) {
        const t = tools.find(t => t.id === arg.toLowerCase());
        if (t || arg === 'home') { location.hash = t ? `#/${t.id}` : '#/'; print(`Opened ${t ? t.name : 'the menu'}`); }
        else print(`There's no tool called "${arg}". Try: ${tools.map(t => t.id).join(', ')}, home`, 'err');
      } else run(line, env);
    } catch (e) { print(e.message, 'err'); }
  }

  el.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const line = input.value;
    if (!line.trim()) return;
    input.value = '';
    if (hist.at(-1) !== line) hist = [...hist, line].slice(-100);
    at = hist.length; save('history', hist);
    exec(line);
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      at = Math.max(0, Math.min(hist.length, at + (e.key === 'ArrowUp' ? -1 : 1)));
      input.value = hist[at] ?? '';
    } else if (e.key === 'Tab' && !e.shiftKey) {
      const m = input.value.match(/[A-Za-z_]\w*$/);
      if (!m) return;
      const hits = [...store.entries().map(([k]) => k), ...Object.keys(functions), 'print', ...COMMANDS].filter(k => k.startsWith(m[0]) && k !== m[0]);
      if (!hits.length) return;
      e.preventDefault();
      if (hits.length === 1) input.value = input.value.slice(0, m.index) + hits[0];
      else print(hits.join('  '), 'dim');
    }
  });

  let queued = false;
  const draw = () => {
    if (queued) return; queued = true;
    requestAnimationFrame(() => {
      queued = false;
      list.replaceChildren(...groups().flatMap(([g, vs]) => { const h = document.createElement('li'); h.className = 'grp'; h.textContent = g === 'pc' ? 'PC' : g; return [h, ...vs.map(([k, v]) => {
        const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span');
        b.type = 'button'; b.title = v.info + (v.set ? ' (you can change it)' : ''); n.textContent = k; s.textContent = repr(v.value).slice(0, 80);
        b.append(n, s); b.onclick = () => exec(`print(${k})`); if (v.set) n.className = 'rw'; li.append(b); return li;
      })]; }));
    });
  };
  store.subscribe(draw); draw();
  print('This terminal sees the whole site. Every game and tool shares its variables here.\nTry print(planet), then planet = "Saturn". Type help for more.', 'dim');
  return { el, focus: () => input.focus({ preventScroll: true }) };
}
