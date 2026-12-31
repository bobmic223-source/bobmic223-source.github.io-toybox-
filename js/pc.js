import * as T from '../vendor/three.js';
import { store, save, load, calm } from './store.js';
import { SLOTS, PARTS, PRESETS, partOf, check } from './pc-data.js';

export function mount(root) {
  let build = load('pc', null) ?? { ...PRESETS['Good at 1440p'] }, apart = false;
  for (const [s] of SLOTS) if (build[s] && !partOf(s, build[s])) delete build[s];
  root.innerHTML = `<div class="pc"><section class="pc-view"><canvas aria-label="3D preview of your PC. Drag to turn it."></canvas>
      <div class="pc-tools"><button type="button" id="pcApart" aria-pressed="false">Take it apart</button><button type="button" id="pcTurn">Reset view</button></div><p class="pc-hover" aria-hidden="true"></p></section>
    <section class="pc-list"><h1>PC builder</h1><div class="opts"><div role="group" aria-label="Ready-made builds">${Object.keys(PRESETS).map(k => `<button type="button" data-preset="${k}">${k}</button>`).join('')}<button type="button" data-preset="">Clear</button></div></div>
      <div class="pc-sum" role="status"></div><div class="pc-parts"></div>
      <p class="note">Prices are launch or typical US prices, not live ones, and memory and storage move a lot. Check today’s at <a href="https://pcpartpicker.com/list/" target="_blank" rel="noopener">PCPartPicker</a> before you buy.</p></section></div>`;
  const $ = s => root.querySelector(s), canvas = $('canvas'), view = $('.pc-view');
  $('.pc-parts').innerHTML = SLOTS.map(([s, n]) => `<div class="part" data-slot="${s}"><label for="pc-${s}">${n}</label><select id="pc-${s}"><option value="">Choose one</option>${PARTS[s].map(p => `<option value="${p.id}">${p.name}${p.price ? `, $${p.price}` : ''}</option>`).join('')}</select><a target="_blank" rel="noopener">Look it up</a><p></p></div>`).join('');

  // ---- 3D ----
  let renderer = null; try { renderer = new T.WebGLRenderer({ canvas, antialias: true }); } catch { view.insertAdjacentHTML('beforeend', '<p class="nogl">Your browser can’t show the 3D preview, but the parts list still works.</p>'); }
  const scene = new T.Scene(); scene.background = new T.Color('#ff5a36'); const cam = new T.PerspectiveCamera(35, 1, .1, 100), ctl = new T.OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.enablePan = false; ctl.minDistance = 5; ctl.maxDistance = 24; ctl.maxPolarAngle = 1.75;
  scene.add(new T.HemisphereLight('#fff', '#ffb199', 2.2)); const sun = new T.DirectionalLight('#fff', 2.4); sun.position.set(4, 7, 9); scene.add(sun);
  let rig = new T.Group(), movers = [], fans = [], hot = []; scene.add(rig);
  const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .55, metalness: .1, ...o });
  const box = (g, c, w, h, d, x, y, z, o) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), c.isMaterial ? c : mat(c, o)); m.position.set(x, y, z); g.add(m); return m; };
  const cyl = (g, c, r, h, x, y, z, axis = 'z') => { const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 32), mat(c)); if (axis === 'z') m.rotation.x = Math.PI / 2; if (axis === 'x') m.rotation.z = Math.PI / 2; m.position.set(x, y, z); g.add(m); return m; };
  // A fan facing +z, then turned to face the given axis.
  const fan = (g, s, x, y, z, axis, color = '#ffc93c') => {
    const f = new T.Group(), sp = new T.Group(), ring = new T.Mesh(new T.TorusGeometry(s * .46, s * .04, 8, 40), mat('#2b0d1a')); f.add(ring, sp);
    for (const a of [0, 1, 2, 3]) box(f, '#2b0d1a', s * .16, s * .16, .2, (a & 1 ? 1 : -1) * s * .42, (a & 2 ? 1 : -1) * s * .42, 0);
    for (let i = 0; i < 7; i++) { const p = new T.Group(); p.rotation.z = i / 7 * Math.PI * 2; const b = box(p, color, s * .3, s * .15, .025, s * .26, 0, 0); b.rotation.x = .5; sp.add(p); }
    const hub = cyl(f, '#fff', s * .11, .14, 0, 0, 0); hub.userData.keep = 1;
    if (axis === 'x') f.rotation.y = Math.PI / 2; if (axis === 'y') f.rotation.x = Math.PI / 2; f.position.set(x, y, z); g.add(f); fans.push(sp);
  };
  function make() {
    rig.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); scene.remove(rig); rig = new T.Group(); scene.add(rig); movers = []; fans = []; hot = [];
    const p = Object.fromEntries(SLOTS.map(([s]) => [s, build[s] && partOf(s, build[s])])), [W, H, D] = (p.case ?? PARTS.case[2]).dim, back = -D / 2 + .22, L = -W / 2, top = H / 2;
    const group = (slot, x, y, z) => { const g = new T.Group(); rig.add(g); movers.push({ g, to: new T.Vector3(x, y, z) }); hot.push([g, slot]); return g; };
    const [bw, bh] = { ATX: [2.44, 3.05], mATX: [2.44, 2.44], ITX: [1.7, 1.7] }[p.board?.form ?? 'ATX'], bx = L + .1 + bw / 2, by = top - .38 - bh / 2, bz = back + .06, bt = by + bh / 2, bl = bx - bw / 2, cx = bl + .95, cy = bt - .82;
    if (p.case) {
      const g = group('case', 0, 0, -1.4), c = mat('#fff6f0', { roughness: .4 }); box(g, c, W, H, .06, 0, 0, -D / 2); box(g, c, W, .07, D, 0, top, 0); box(g, c, W, .07, D, 0, -top, 0); box(g, c, .06, H, D, L, 0, 0);
      for (const y of [-1, 1]) box(g, c, .06, .28, D, W / 2, y * (top - .14), 0); for (const z of [-1, 1]) box(g, c, .06, H, .12, W / 2, 0, z * (D / 2 - .06));
      for (const x of [-1, 1]) for (const z of [-1, 1]) box(g, '#2b0d1a', .4, .14, .25, x * (W / 2 - .4), -top - .1, z * (D / 2 - .25));
      if (H > 3.5) { box(g, c, W - .1, .05, D - .12, 0, -top + 1.05, 0); box(g, c, W - .1, 1, .05, 0, -top + .54, D / 2 - .06); }
      const n = Math.floor((H - .4) / 1.25); for (let i = 0; i < n; i++) fan(g, 1.2, W / 2 - .2, top - .85 - i * 1.25, 0, 'x'); if (H > 3.5) fan(g, 1.1, L + .16, top - 1.1, .25, 'x');
      const gl = group('case', 0, 0, 2.6); const pane = box(gl, mat('#dff3ff', { transparent: true, opacity: .13, roughness: .05, depthWrite: false }), W - .1, H - .1, .03, 0, 0, D / 2 + .01); pane.renderOrder = 5; hot.pop();
    }
    if (p.board) { const g = group('board', 0, 0, -.5); box(g, '#4b1a5a', bw, bh, .06, bx, by, bz); box(g, '#d9cfe0', .32, 1.15, .42, bl + .18, bt - .62, bz + .22); box(g, '#d9cfe0', 1, .22, .2, cx, bt - .16, bz + .12); box(g, '#efe6f2', .5, .5, .06, cx, cy, bz + .05);
      for (let i = 0; i < p.board.slots; i++) box(g, '#2b0d1a', .05, 1.3, .06, cx + .62 + i * .11, cy, bz + .05); const lanes = p.board.form === 'ATX' ? 3 : p.board.form === 'mATX' ? 2 : 1; for (let i = 0; i < lanes; i++) box(g, '#2b0d1a', .9, .06, .08, bl + .75, bt - 1.6 - i * .6 + (p.board.form === 'ITX' ? .04 : 0), bz + .06); if (p.board.form !== 'ITX') box(g, '#d9cfe0', .5, .5, .1, bx + bw / 2 - .4, by - bh / 2 + .5, bz + .07); }
    if (p.cpu) { const g = group('cpu', 0, 0, .7); box(g, p.cpu.name.startsWith('AMD') ? '#c9ccd2' : '#dfe3e8', .4, .4, .05, cx, cy, bz + .1, { metalness: .6, roughness: .3 }); box(g, '#ffc93c', .14, .05, .01, cx, cy, bz + .13); }
    if (p.ram) { const g = group('ram', .5, .7, 1); for (let i = 0; i < p.ram.sticks; i++) { const x = cx + .62 + (p.board?.slots === 4 ? i * 2 + 1 : i) * .11; box(g, '#7fd3d8', .06, 1.3, .34, x, cy, bz + .24); box(g, '#fff', .065, 1.3, .06, x, cy, bz + .43); } }
    if (p.ssd) { const g = group('ssd', .6, 0, 1); box(g, '#1f5fbf', .8, .22, .05, bl + .95, bt - (p.board?.form === 'ITX' ? 1.42 : 1.42), bz + .1); box(g, '#fff', .3, .12, .01, bl + .95, bt - 1.42, bz + .13); }
    if (p.cooler) {
      const c = p.cooler, g = group('cooler', 0, .3, 1.9), z = bz + .13, fin = '#efe3dc';
      if (c.type === 'low') { for (let i = 0; i < 9; i++) box(g, fin, .9, .02, .28, cx, cy - .4 + i * .1, z + .17); fan(g, .92, cx, cy, z + .4, 'z'); }
      else if (c.type === 'aio') { const r = c.rad / 100, n = c.rad / 120, rx = W / 2 - r / 2 - .25, ry = top - .14; cyl(g, '#fff', .34, .3, cx, cy, z + .16); cyl(g, '#ffc93c', .2, .02, cx, cy, z + .32); box(g, '#2b0d1a', r + .15, .2, 1.18, rx, ry, .05); for (let i = 0; i < n; i++) fan(g, 1.15, rx - r / 2 + .6 + i * 1.2, ry - .22, .05, 'y');
        for (const k of [0, 1]) { const curve = new T.CatmullRomCurve3([new T.Vector3(cx + .25, cy + k * .18, z + .2), new T.Vector3(cx + .75, cy + .1 + k * .18, z + .55), new T.Vector3(rx + r / 2 - .1, ry - .75, .25 + k * .22), new T.Vector3(rx + r / 2 + .02, ry - .1, .15 + k * .22)]); g.add(new T.Mesh(new T.TubeGeometry(curve, 30, .055, 10), mat('#2b0d1a'))); } }
      else { const h = c.mm / 100 - .1, dual = c.type === 'dual', s = dual ? 1.35 : 1.2, xs = dual ? [-.36, .36] : [0]; cyl(g, '#c9753d', .2, .1, cx, cy, z + .04); for (const dx of xs) { for (let i = 0; i < 16; i++) box(g, fin, .42, s - .1, .02, cx + dx, cy, z + .3 + i * (h - .38) / 15); for (const dy of [-.3, 0, .3]) cyl(g, '#c9753d', .035, h - .05, cx + dx, cy + dy, z + h / 2); } fan(g, s, cx + (dual ? 0 : .32), cy, z + h * .56, 'x'); }
    }
    if (p.gpu?.mm) { const g = group('gpu', .3, -.4, 1.5), l = p.gpu.mm / 100, big = p.gpu.watts > 220, t = big ? .5 : .4, y = bt - 1.6 - t / 2 + .04 + (p.board?.form === 'ITX' ? .04 : 0), x = bl + l / 2, z = bz + .68; box(g, '#ffc93c', l, t, 1.15, x, y, z); box(g, '#5b1220', l * .86, .06, 1.16, x + .05, y + t * .2, z); box(g, '#c9ccd2', .04, t + .06, 1.2, bl - .02, y, z); box(g, '#5b1220', l, .03, 1.1, x, y + t / 2 + .015, z);
      const n = l > 2.7 ? 3 : 2, s = Math.min(1.02, l / n * .95); for (let i = 0; i < n; i++) fan(g, s, bl + l / n * (i + .5), y - t / 2, z, 'y', '#fff'); }
    if (p.psu) { const itx = H < 3.5, g = group('psu', -.4, -1, 1.1); if (itx) { box(g, '#2b0d1a', 1.25, .64, 1.0, W / 2 - 1.1, -top + .4, .2); box(g, '#ffc93c', .7, .2, .01, W / 2 - 1.1, -top + .4, .71); } else { box(g, '#2b0d1a', 1.5, .86, 1.5, L + .85, -top + .5, 0); box(g, '#ffc93c', .8, .24, .01, L + .85, -top + .5, .76); } }
    if (!movers.length) box(rig, new T.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: .25 }), 4.6, 4.7, 2.2, 0, 0, 0);
    amount = -1;
  }
  let amount = -1, W2 = 0, H2 = 0;
  const home = () => { const f = Math.max(1, 1.15 / cam.aspect); cam.position.set(3.4 * f, 2 * f, 10.4 * f); ctl.target.set(0, 0, 0); ctl.update(); };
  const resize = () => { const w = view.clientWidth, h = view.clientHeight; if (!w || !h || (w === W2 && h === H2)) return; const first = !W2; W2 = w; H2 = h; cam.aspect = w / h; cam.updateProjectionMatrix(); renderer?.setPixelRatio(Math.min(2, devicePixelRatio)); renderer?.setSize(w, h, false); if (first) home(); };
  let raf = 0, before = performance.now(), cur = 0;
  const frame = now => { raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - before) / 1000); before = now; cur = calm ? +apart : cur + (apart - cur) * Math.min(1, dt * 5); if (Math.abs(cur - amount) > .0005) { amount = cur; for (const m of movers) m.g.position.copy(m.to).multiplyScalar(cur); } if (!calm) for (const f of fans) f.rotation.z += dt * 5; ctl.update(); renderer?.render(scene, cam); };
  const ray = new T.Raycaster(), mouse = new T.Vector2(), slotAt = e => { const q = canvas.getBoundingClientRect(); mouse.set((e.clientX - q.left) / q.width * 2 - 1, -(e.clientY - q.top) / q.height * 2 + 1); ray.setFromCamera(mouse, cam); for (const h of ray.intersectObjects(hot.map(x => x[0]), true)) { let o = h.object; while (o && !hot.some(x => x[0] === o)) o = o.parent; const s = hot.find(x => x[0] === o)?.[1]; if (s) return s; } };
  canvas.addEventListener('pointermove', e => { if (e.buttons) return; const s = slotAt(e); $('.pc-hover').textContent = s ? partOf(s, build[s]).name : ''; });
  let press = null; canvas.addEventListener('pointerdown', e => { press = [e.clientX, e.clientY]; }); canvas.addEventListener('pointerup', e => { if (press && Math.hypot(e.clientX - press[0], e.clientY - press[1]) < 5) { const s = slotAt(e); if (s) { $('.pc-hover').textContent = partOf(s, build[s]).name; $(`#pc-${s}`).focus(); } } press = null; });

  function update() {
    const r = check(build), full = !r.missing.length; save('pc', build);
    for (const [s] of SLOTS) {
      const el = $(`[data-slot="${s}"]`), p = build[s] && partOf(s, build[s]), bad = r.problems.filter(x => x.slot === s); el.querySelector('select').value = build[s] ?? ''; el.classList.toggle('bad', !!bad.length);
      el.querySelector('p').textContent = bad.length ? bad.map(x => x.text).join(' ') : p?.note ?? ''; const a = el.querySelector('a'); a.hidden = !p || p.id === 'none'; if (p) a.href = `https://pcpartpicker.com/search/?q=${encodeURIComponent(p.name.replace(/[(,].*/, ''))}`; a.setAttribute('aria-label', `Look up ${p?.name} on PCPartPicker`);
    }
    $('.pc-sum').innerHTML = `<div><b>$${r.total.toLocaleString('en')}</b><span>rough total</span></div><div><b>${r.watts} W</b><span>at full load</span></div><p class="${r.problems.length ? 'bad' : ''}">${r.problems.length ? `${r.problems.length} problem${r.problems.length > 1 ? 's' : ''} to fix` : full ? 'Everything fits together' : `Still to pick: ${r.missing.join(', ').toLowerCase().replace('cpu', 'CPU')}`}</p>`;
    store.put('pc_total', r.total); store.put('pc_watts', r.watts); store.put('pc_ok', full && !r.problems.length); store.put('pc_parts', Object.fromEntries(SLOTS.filter(([s]) => build[s]).map(([s]) => [s, partOf(s, build[s]).name]))); make();
  }
  $('.pc-parts').addEventListener('change', e => { const s = e.target.closest('.part').dataset.slot; if (e.target.value) build[s] = e.target.value; else delete build[s]; update(); });
  root.querySelectorAll('[data-preset]').forEach(b => b.onclick = () => { build = { ...PRESETS[b.dataset.preset] }; update(); });
  $('#pcApart').onclick = e => { apart = !apart; e.target.setAttribute('aria-pressed', apart); e.target.textContent = apart ? 'Put it together' : 'Take it apart'; }; $('#pcTurn').onclick = home;
  const ro = new ResizeObserver(resize); ro.observe(view); resize(); update(); raf = requestAnimationFrame(frame);
  return { unmount() { cancelAnimationFrame(raf); ro.disconnect(); rig.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); ctl.dispose(); renderer?.dispose(); } };
}
