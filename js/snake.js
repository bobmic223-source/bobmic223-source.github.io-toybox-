import { store, save } from './store.js';
import { directions } from './swipe.js';
const N = 20, D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export function mount(root) {
  root.innerHTML = `<div class="game"><div class="game-top"><h1>Snake</h1><p><span>Score</span><b id="snS">0</b></p><p><span>Best</span><b id="snB"></b></p></div>
    <div class="board"><canvas width="800" height="800" role="img" aria-label="Snake board"></canvas><div class="over"><p role="status"></p><button type="button" class="go">Play</button></div></div>
    <p class="tip">Arrow keys, WASD or swipe. Space pauses. Too slow? Type <code>snake_speed = 20</code> in the terminal.</p></div>`;
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), over = root.querySelector('.over'), msg = over.querySelector('p'), btn = over.querySelector('button'), C = 40;
  let body, dir, queue, food, state = 'idle', timer = 0;
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const score = n => { store.put('snake_score', n); root.querySelector('#snS').textContent = n; if (n > store.get('snake_best')) { store.put('snake_best', n); save('snakeBest', n); } root.querySelector('#snB').textContent = store.get('snake_best'); };
  const drop = () => { const free = []; for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (!body.some(b => same(b, [x, y]))) free.push([x, y]); food = free[Math.random() * free.length | 0]; };
  function reset() { body = [[8, 10], [7, 10], [6, 10], [5, 10]]; dir = 'right'; queue = []; drop(); score(0); }
  const mid = p => [p[0] * C + C / 2, p[1] * C + C / 2];
  function draw() {
    store.put('snake_body', body.map(b => [...b])); store.put('snake_dir', dir); store.put('snake_food', food ? [...food] : null); store.put('snake_state', state);
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) { g.fillStyle = (x + y) % 2 ? '#eceee6' : '#e5e8dd'; g.fillRect(x * C, y * C, C, C); }
    if (food) { const [x, y] = mid(food); g.fillStyle = '#c02a1f'; g.beginPath(); g.arc(x, y + 2, 14, 0, 7); g.fill(); g.strokeStyle = '#5a3210'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + 5, y - 19); g.stroke(); }
    g.lineCap = g.lineJoin = 'round'; for (const [w, c] of [[32, '#2f6b3a'], [8, '#5e9a68']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); body.forEach((b, i) => g[i ? 'lineTo' : 'moveTo'](...mid(b))); g.stroke(); }
    const [x, y] = mid(body[0]), [dx, dy] = D[dir]; g.fillStyle = '#2f6b3a'; g.beginPath(); g.arc(x, y, 19, 0, 7); g.fill();
    for (const s of [-1, 1]) { const ex = x + dx * 6 - dy * 9 * s, ey = y + dy * 6 + dx * 9 * s; g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, ey, 6, 0, 7); g.fill(); g.fillStyle = '#12240a'; g.beginPath(); g.arc(ex + dx * 2, ey + dy * 2, 3, 0, 7); g.fill(); }
  }
  const show = (t, b) => { store.put('snake_state', state); msg.textContent = t; btn.textContent = b; over.hidden = false; };
  function step() {
    if (state !== 'play') return;
    dir = queue.shift() ?? dir; const h = [body[0][0] + D[dir][0], body[0][1] + D[dir][1]], eat = food && same(h, food);
    if (h[0] < 0 || h[1] < 0 || h[0] >= N || h[1] >= N || body.slice(0, eat ? undefined : -1).some(b => same(b, h))) { state = 'dead'; show(`You scored ${store.get('snake_score')}.`, 'Play again'); btn.focus({ preventScroll: true }); return; }
    body.unshift(h); if (eat) { score(store.get('snake_score') + 1); drop(); if (!food) { state = 'dead'; draw(); show('You filled the board. That’s a win.', 'Play again'); return; } } else body.pop();
    draw(); timer = setTimeout(step, 1000 / store.get('snake_speed'));
  }
  const play = () => { if (state !== 'pause') reset(); state = 'play'; over.hidden = true; btn.blur(); clearTimeout(timer); draw(); timer = setTimeout(step, 1000 / store.get('snake_speed')); };
  const pause = () => { if (state === 'play') { state = 'pause'; clearTimeout(timer); show('Paused', 'Carry on'); } };
  btn.onclick = play;
  const off = directions(cv.parentElement, d => { if (state === 'idle') play(); if (state !== 'play') return; const l = queue.at(-1) ?? dir; if (d !== l && D[d][0] !== -D[l][0] && queue.length < 3) queue.push(d); });
  const key = e => { if (e.key === ' ' && !e.target.closest('input,textarea,button,a')) { e.preventDefault(); state === 'play' ? pause() : play(); } };
  addEventListener('keydown', key); addEventListener('blur', pause); document.addEventListener('visibilitychange', pause);
  reset(); draw(); show('Ready?', 'Play');
  return { unmount() { clearTimeout(timer); state = 'gone'; off(); removeEventListener('keydown', key); removeEventListener('blur', pause); document.removeEventListener('visibilitychange', pause); } };
}
