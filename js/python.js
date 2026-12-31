import { store, save, load, esc } from './store.js';
import { LESSONS, EXAMPLES } from './lessons.js';

const TOK = /(#.*)|((?:\b[fFrRbBuU]{1,2})?(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))|\b(and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield|True|False|None)\b|\b(\d[\w.]*)\b|\b([A-Za-z_]\w*)(?=\()/g;
const highlight = s => { let o = '', i = 0; for (const m of s.matchAll(TOK)) { o += esc(s.slice(i, m.index)) + `<span class="${['c', 's', 'k', 'n', 'f'][m.slice(1).findIndex(x => x !== undefined)]}">${esc(m[0])}</span>`; i = m.index + m[0].length; } return o + esc(s.slice(i)) + '\n'; };

let done = new Set(load('lessons', []));

export function mount(root, path) {
  root.innerHTML = `<div class="py">
    <aside class="py-side"><h1>Python lab</h1>
      <a class="btn py-free" href="#/python/run">Just run Python</a>
      <p class="progress"></p><ol></ol></aside>
    <section class="py-lesson"></section>
    <section class="py-work">
      <div class="py-bar"><button id="pyRun" class="go" type="button">Run</button><button id="pyStop" type="button" hidden>Stop</button><button id="pyReset" type="button">Reset</button><span class="py-extra"></span><span class="py-status" role="status">Loading Python (about 13 MB the first time)</span></div>
      <div class="editor"><pre aria-hidden="true"></pre><textarea id="pyCode" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Python code. Tab indents; press Escape then Tab to leave."></textarea></div>
      <div class="verdict" role="status" hidden></div>
      <div class="py-out" role="log" aria-label="Output" tabindex="0"></div>
      <form class="py-ask" hidden><label for="pyAsk">Your answer</label><input id="pyAsk" autocomplete="off"><button type="submit">Enter</button></form>
    </section></div>`;
  const $ = s => root.querySelector(s);
  const ta = $('textarea'), hl = $('.editor pre'), out = $('.py-out'), status = $('.py-status'), verdict = $('.verdict'), ask = $('.py-ask'), runB = $('#pyRun'), stopB = $('#pyStop'), lessonEl = $('.py-lesson');
  let lesson = null, worker = null, ready = null, running = false, printed = 0, log = '';

  const paint = () => { store.put('python_code', ta.value); hl.innerHTML = highlight(ta.value); hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft; };
  const slotName = () => 'code.' + (lesson?.id ?? 'free');
  const setCode = c => { ta.value = c.replace(/\r/g, ''); paint(); };
  ta.addEventListener('input', () => { paint(); save(slotName(), ta.value); });
  ta.addEventListener('scroll', () => { hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft; });
  let escaped = false;
  const insert = t => { if (!document.execCommand('insertText', false, t)) { ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); } };
  ta.addEventListener('keydown', e => {
    if (e.key === 'Escape') { escaped = true; return; }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); return; }
    const a = ta.selectionStart, b = ta.selectionEnd, from = ta.value.lastIndexOf('\n', a - 1) + 1, line = ta.value.slice(from, a);
    if (e.key === 'Tab' && !escaped) {
      e.preventDefault();
      if (a !== b || e.shiftKey) {
        const block = ta.value.slice(from, b), next = block.split('\n').map(l => e.shiftKey ? l.replace(/^ {1,4}/, '') : '    ' + l).join('\n');
        ta.setSelectionRange(from, b); next ? insert(next) : document.execCommand('delete'); if (a !== b) ta.setSelectionRange(from, from + next.length);
      } else insert(' '.repeat(4 - line.length % 4));
    } else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); insert('\n' + line.match(/^ */)[0] + (/:\s*(#.*)?$/.test(line) ? '    ' : '')); }
    else if (e.key === 'Backspace' && a === b && line && /^ +$/.test(line) && line.length % 4 === 0) { e.preventDefault(); ta.setSelectionRange(a - 4, a); document.execCommand('delete'); }
    if (e.key !== 'Shift') escaped = false;
  });

  const write = (kind, text) => {
    if (printed > 200000) return; printed += text.length;
    let s = out.lastElementChild; if (!s || s.className !== kind) { s = document.createElement('span'); s.className = kind; out.append(s); }
    s.append(text); if (printed > 200000) out.append('\n(Too much output, so the rest is hidden.)');
    out.scrollTop = out.scrollHeight;
    if (kind !== 'dim') { log = (log + text).slice(0, 5000); store.put('python_output', log); }
  };
  const setRunning = r => { running = r; stopB.hidden = !r; runB.disabled = r || !ready; if (!r) ask.hidden = true; };
  function boot() {
    ready = null; setRunning(false);
    worker = new Worker(new URL('./pyworker.js', import.meta.url), { type: 'module' });
    worker.onerror = e => { status.textContent = 'Python didn’t load. Refresh to try again.'; console.error(e.message); };
    worker.onmessage = ({ data: { type, data } }) => {
      if (type === 'ready') { ready = data; status.textContent = `Python ${data.version} ready`; setRunning(false); }
      else if (type === 'fatal') { status.textContent = 'Python didn’t load. Refresh to try again.'; console.error(data); }
      else if (type === 'ask') { ask.hidden = false; $('#pyAsk').value = ''; $('#pyAsk').focus(); }
      else if (type === 'done') finish(data);
      else write(type, data);
    };
  }
  // pyodide passes (kind, text) through send(type, data), so output arrives as its own message type.
  function run() {
    if (running || !ready) return;
    out.replaceChildren(); printed = 0; log = ''; store.put('python_output', ''); verdict.hidden = true;
    let queue = null;
    if (!ready.canAsk && /\binput\s*\(/.test(ta.value)) {
      const a = prompt('This browser can’t pause Python for input(). Type all the answers now, separated by commas:', lesson?.answers?.join(',') ?? ''); if (a === null) return;
      queue = a.split(',').map(s => s.trim());
    }
    status.textContent = 'Running'; setRunning(true);
    worker.postMessage({ type: 'run', code: ta.value, check: lesson?.check, queue });
  }
  function finish(r) {
    setRunning(false); status.textContent = r.ok ? 'Finished' : 'Stopped by an error'; store.putPython(r.vars);
    if (r.ok && !printed) write('dim', 'It ran, but printed nothing. Use print() to see values.');
    if (!lesson) return;
    if (r.verdict === '') {
      done.add(lesson.id); save('lessons', [...done]); store.put('lessons_done', done.size); side();
      const n = LESSONS[LESSONS.indexOf(lesson) + 1];
      verdict.className = 'verdict pass'; verdict.innerHTML = `<b>That’s right.</b> ${n ? `<a class="btn" href="#/python/${n.id}">Next: ${n.title}</a>` : 'You finished the course. Now build something of your own in the free runner.'}`; verdict.hidden = false;
    } else { verdict.className = 'verdict'; verdict.textContent = r.verdict ?? 'There’s an error below. The last line says what went wrong.'; verdict.hidden = false; }
  }
  runB.onclick = run;
  stopB.onclick = () => { worker.terminate(); write('err', '\nStopped.'); boot(); status.textContent = 'Stopped. Restarting Python'; };
  ask.addEventListener('submit', e => { e.preventDefault(); ask.hidden = true; worker.postMessage({ type: 'answer', line: $('#pyAsk').value }); });
  $('#pyReset').onclick = () => { ta.focus(); ta.select(); const c = lesson ? lesson.start : EXAMPLES['Start fresh']; c ? insert(c) : document.execCommand('delete'); paint(); };

  const side = () => {
    $('.progress').textContent = `${done.size} of ${LESSONS.length} lessons done`;
    $('.py-side ol').innerHTML = LESSONS.map(l => `<li><a href="#/python/${l.id}" ${l === lesson ? 'aria-current="page"' : ''} class="${done.has(l.id) ? 'done' : ''}">${l.title}${done.has(l.id) ? '<span class="sr"> (done)</span>' : ''}</a></li>`).join('');
    $('.py-free').toggleAttribute('aria-current', !lesson);
  };
  function route([id] = []) {
    if (running) { worker.terminate(); boot(); status.textContent = 'Restarting Python'; }
    lesson = id === 'run' ? null : LESSONS.find(l => l.id === id) ?? LESSONS.find(l => !done.has(l.id)) ?? LESSONS[0];
    store.put('lesson', lesson?.id ?? null); side(); out.replaceChildren(); verdict.hidden = true; printed = 0;
    $('.py').classList.toggle('free', !lesson);
    if (lesson) {
      lessonEl.innerHTML = `<h2>${lesson.title}</h2><p>${lesson.text}</p><pre class="eg">${highlight(lesson.eg).trimEnd()}</pre><h3>Your turn</h3><p>${lesson.task}</p><button id="pySolve" type="button">Show the answer</button>`;
      $('#pySolve').onclick = () => { ta.focus(); ta.select(); insert(lesson.solve + '\n'); paint(); };
      $('.py-extra').innerHTML = '';
    } else {
      lessonEl.innerHTML = '';
      $('.py-extra').innerHTML = `<label class="sr" for="pyEg">Load an example</label><select id="pyEg"><option value="">Examples</option>${Object.keys(EXAMPLES).map(k => `<option>${k}</option>`).join('')}</select>`;
      $('#pyEg').onchange = e => { if (EXAMPLES[e.target.value]) { ta.focus(); ta.select(); insert(EXAMPLES[e.target.value]); paint(); } e.target.value = ''; };
    }
    setCode(load(slotName(), lesson ? lesson.start : EXAMPLES['Start fresh']));
  }
  boot(); route(path);
  const unsub = store.subscribe(() => { const c = store.get('python_code'); if (c !== ta.value) { setCode(c); save(slotName(), c); } });
  return { route, unmount() { unsub(); store.put('lesson', null); worker.terminate(); } };
}
