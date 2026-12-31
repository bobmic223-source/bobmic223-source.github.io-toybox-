import { store, save, load } from './store.js';
import { directions } from './swipe.js';
export function mount(root) {
  root.innerHTML = `<div class="game"><div class="game-top"><h1>2048</h1><p><span>Score</span><b id="gS"></b></p><p><span>Best</span><b id="gB"></b></p></div>
    <div class="board b2048"><div class="cells">${'<i></i>'.repeat(16)}</div><div class="tiles2"></div><div class="over" hidden><p role="status"></p><button type="button" class="go">New game</button></div></div>
    <div class="pair"><button type="button" id="gU">Undo</button><button type="button" id="gN">New game</button></div><p class="tip">Arrow keys, WASD or swipe. Matching tiles join up.</p></div>`;
  const $ = s => root.querySelector(s), layer = $('.tiles2'), over = $('.over');
  let id = 0, tiles, score, best = load('best2048', 0), won, prev = null; // tiles: {id,v,r,c}
  const at = (r, c) => tiles.find(t => t.r === r && t.c === c);
  const spawn = () => { const f = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!at(r, c)) f.push([r, c]); if (f.length) { const [r, c] = f[Math.random() * f.length | 0]; tiles.push({ id: ++id, v: Math.random() < .9 ? 2 : 4, r, c }); } };
  const stuck = () => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const t = at(r, c); if (!t || at(r + 1, c)?.v === t.v || at(r, c + 1)?.v === t.v) return false; } return true; };
  function draw() {
    const els = new Map([...layer.children].map(e => [+e.dataset.id, e]));
    for (const t of tiles) { let e = els.get(t.id); if (!e) { e = document.createElement('b'); e.dataset.id = t.id; e.innerHTML = '<span></span>'; layer.append(e); } els.delete(t.id); e.style.transform = `translate(${t.c * 100}%,${t.r * 100}%)`; e.dataset.v = Math.min(t.v, 4096); e.firstChild.textContent = t.v; }
    els.forEach(e => e.remove()); best = Math.max(best, score); $('#gS').textContent = score; $('#gB').textContent = best; $('#gU').disabled = !prev; store.put('score_2048', score); store.put('best_2048', best); store.put('biggest_tile', Math.max(...tiles.map(t => t.v))); store.put('board_2048', [0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => at(r, c)?.v ?? 0)));
    save('g2048', { tiles, score, won }); save('best2048', best);
  }
  const end = m => { over.querySelector('p').textContent = m; over.hidden = false; };
  function fresh() { tiles = []; score = 0; won = false; prev = null; spawn(); spawn(); over.hidden = true; draw(); }
  function move(d) {
    if (!over.hidden) return; const old = { tiles: tiles.map(t => ({ ...t })), score, won }; let moved = false;
    const vert = d === 'up' || d === 'down', back = d === 'down' || d === 'right';
    for (let l = 0; l < 4; l++) {
      const line = tiles.filter(t => (vert ? t.c : t.r) === l).sort((a, b) => ((vert ? a.r - b.r : a.c - b.c)) * (back ? -1 : 1)); let p = 0, last = null;
      for (const t of line) {
        if (last && last.v === t.v) { last.v *= 2; score += last.v; tiles.splice(tiles.indexOf(t), 1); last = null; moved = true; continue; }
        const q = back ? 3 - p : p; if ((vert ? t.r : t.c) !== q) { moved = true; vert ? t.r = q : t.c = q; } p++; last = t;
      }
    }
    if (!moved) return; prev = old; spawn(); if (!won && tiles.some(t => t.v >= 2048)) { won = true; $('.tip').textContent = 'You made 2048! Keep going for 4096.'; } draw(); if (stuck()) end(`No moves left. You scored ${score}.`);
  }
  const s = load('g2048', null); if (s?.tiles?.length) { ({ tiles, score, won } = s); id = Math.max(...tiles.map(t => t.id)); draw(); if (stuck()) end(`No moves left. You scored ${score}.`); } else fresh();
  $('#gN').onclick = over.querySelector('button').onclick = fresh; $('#gU').onclick = () => { if (prev) { ({ tiles, score, won } = prev); prev = null; over.hidden = true; draw(); } };
  return { unmount: directions($('.board'), move) };
}
