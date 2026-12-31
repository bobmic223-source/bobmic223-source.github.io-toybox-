import { store, save, load, esc } from './store.js';
const WORDS = 'the of and to in is you that it he was for on are with as his they be at one have this from or had by hot but some what there we can out other were all your when up use word how said an each she which do their time if will way about many then them would write like so these her long make thing see him two has look more day could go come did my sound no most number who over know water than call first people may down side been now find any new work part take get place made live where after back little only round man year came show every good me give our under name very through just form much great think say help low line before turn cause same mean differ move right boy old too does tell sentence set three want air well also play small end put home read hand port large spell add even land here must big high such follow act why ask men change went light kind off need house picture try us again animal point mother world near build self earth father'.split(' ');
const CODE = ['for i in range(10):', 'print(f"Hello, {name}!")', 'if x > 0 and y < 5:', 'def area(w, h): return w * h', 'items.append(value)', 'total += price * count', 'while not done:', 'import random', 'data = {"key": [1, 2, 3]}', 'except ValueError as e:', 'return sorted(nums)', 'class Player(Sprite):', 'self.health = max(0, hp - 1)', 'with open("log.txt") as f:', 'x, y = y, x', 'evens = [n for n in nums if n % 2 == 0]', 'assert len(words) != 0', 'score = int(input("Score? "))'];

export function mount(root) {
  let mode = load('typeMode', 'words'), secs = load('typeSecs', 30), text = '', left = 0, timer = null, started = 0, keys = 0, hits = 0, over = false;
  root.innerHTML = `<div class="typing"><h1>Typing test</h1>
    <div class="opts"><div role="group" aria-label="What to type">${['words', 'code'].map(m => `<button type="button" data-mode="${m}">${m === 'words' ? 'Words' : 'Python code'}</button>`).join('')}</div>
    <div role="group" aria-label="Time">${[15, 30, 60, 120].map(s => `<button type="button" data-secs="${s}">${s} s</button>`).join('')}</div></div>
    <div class="figures"><div><b id="tTime"></b><span>seconds</span></div><div><b id="tWpm">0</b><span>words a minute</span></div><div><b id="tAcc">100</b><span>% accurate</span></div><div><b id="tBest"></b><span>best</span></div></div>
    <label class="paper" for="tIn"><div class="lines"></div><input id="tIn" aria-label="Type the words shown" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
    <p class="tip" role="status"></p><button type="button" id="tAgain" class="go">New text</button></div>`;
  const $ = s => root.querySelector(s), inp = $('#tIn'), lines = $('.lines'), tip = $('.tip');
  const correct = () => { let n = 0; for (let i = 0; i < inp.value.length; i++) if (inp.value[i] === text[i]) n++; return n; };
  const wpm = s => s > 0 ? Math.round(correct() / 5 / (s / 60)) : 0;
  const best = () => $('#tBest').textContent = store.get('best_wpm') ?? '–';
  let spans = [];
  function draw() {
    const v = inp.value; store.put('typed', v);
    spans.forEach((s, i) => { const c = i < v.length ? (v[i] === text[i] ? 'ok' : 'bad') : i === v.length ? 'now' : ''; if (s.className !== c) s.className = c; });
    const cur = spans[Math.min(v.length, spans.length - 1)]; const lh = parseFloat(getComputedStyle(lines).lineHeight);
    lines.style.transform = `translateY(${-Math.max(0, Math.round(cur.offsetTop / lh) - 1) * lh}px)`;
  }
  function reset(focus = true) {
    clearInterval(timer); timer = null; started = keys = hits = 0; over = false; inp.value = ''; inp.readOnly = false;
    const src = mode === 'words' ? WORDS : CODE, n = mode === 'words' ? secs * 4 + 40 : secs + 10, a = []; let prev;
    while (a.length < n) { const w = src[Math.random() * src.length | 0]; if (w !== prev) a.push(prev = w); }
    text = a.join(' '); store.put('typing_text', text);
    lines.innerHTML = text.split(/(?<= )/).map(w => `<span class="w">${[...w].map(c => `<i>${esc(c)}</i>`).join('')}</span>`).join(''); spans = [...lines.querySelectorAll('i')];
    root.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode)); root.querySelectorAll('[data-secs]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.secs === secs));
    $('#tTime').textContent = secs; $('#tWpm').textContent = 0; $('#tAcc').textContent = 100; tip.textContent = 'The clock starts on your first key.'; $('#tAgain').textContent = 'New text'; best(); draw(); if (focus) inp.focus({ preventScroll: true });
  }
  function finish() {
    clearInterval(timer); timer = null; over = true; inp.readOnly = true; const w = wpm(secs), acc = keys ? Math.round(hits / keys * 100) : 0, old = store.get('best_wpm') ?? 0;
    $('#tTime').textContent = 0; $('#tWpm').textContent = w; $('#tAcc').textContent = acc; store.put('wpm', w); store.put('accuracy', acc);
    const pb = w > old && acc >= 80; if (pb) { store.put('best_wpm', w); save('bestWpm', w); } best();
    tip.textContent = pb ? `New best: ${w} words a minute.` : w > old ? `${w} words a minute, but it takes 80% accuracy to count as a best.` : `${w} words a minute at ${acc}% accuracy.`; $('#tAgain').textContent = 'Go again'; $('#tAgain').focus({ preventScroll: true });
  }
  let len = 0;
  inp.addEventListener('beforeinput', e => { if (/paste|drop/i.test(e.inputType)) e.preventDefault(); len = inp.value.length; });
  inp.addEventListener('input', () => {
    if (over) return; const v = inp.value;
    if (!timer) { started = performance.now(); timer = setInterval(() => { const s = (performance.now() - started) / 1000; if (s >= secs) return finish(); $('#tTime').textContent = Math.ceil(secs - s); if (s > 1) $('#tWpm').textContent = wpm(s); $('#tAcc').textContent = keys ? Math.round(hits / keys * 100) : 100; }, 200); tip.textContent = 'Backspace fixes mistakes.'; }
    for (let i = len; i < v.length; i++) { keys++; if (v[i] === text[i]) hits++; } draw();
  });
  const end = () => inp.setSelectionRange(inp.value.length, inp.value.length); inp.addEventListener('focus', end); inp.addEventListener('click', end); inp.addEventListener('keydown', e => { if (/^(Arrow|Home|End)/.test(e.key)) e.preventDefault(); });
  root.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; store.assign('typing_mode', mode); reset(); });
  root.querySelectorAll('[data-secs]').forEach(b => b.onclick = () => { secs = +b.dataset.secs; store.assign('typing_secs', secs); reset(); });
  $('#tAgain').onclick = () => reset(); const ro = new ResizeObserver(draw); reset();
  const unsub = store.subscribe(() => { const m = store.get('typing_mode'), s = store.get('typing_secs'); if (m !== mode || s !== secs) { mode = m; secs = s; reset(false); } });  ro.observe($('.paper'));
  return { unmount() { unsub(); clearInterval(timer); ro.disconnect(); } };
}
