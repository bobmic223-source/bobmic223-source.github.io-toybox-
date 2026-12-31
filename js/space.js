import * as T from '../vendor/three.js';
import { SYSTEMS, bodiesOf } from './space-data.js';
import { store, calm } from './store.js';

// ---- procedural surfaces ----
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const smooth = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = smooth(x - X), v = smooth(y - Y), w = smooth(z - Z);
  const e = k => mix(mix(hash(X, Y, Z + k), hash(X + 1, Y, Z + k), u), mix(hash(X, Y + 1, Z + k), hash(X + 1, Y + 1, Z + k), u), v);
  return mix(e(0), e(1), w);
}
const fbm = (x, y, z, n) => { let s = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); t += a; a *= .5; x *= 2.1; y *= 2.1; z *= 2.1; } return s / t; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const ramp = (c, t) => { t = Math.max(0, Math.min(.999, t)) * 2; const i = t | 0, f = t - i; return c[i].map((v, k) => mix(v, c[i + 1][k], f)); };
const cache = new Map();
function surface(b) {
  if (cache.has(b.id)) return cache.get(b.id);
  const W = 256, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), img = g.createImageData(W, H), c = b.colors.map(rgb);
  let seed = 7; for (const ch of b.id) seed = (seed * 31 + ch.charCodeAt(0)) % 997;
  for (let j = 0, p = 0; j < H; j++) {
    const lat = (j / (H - 1) - .5) * Math.PI, y = Math.sin(lat), r = Math.cos(lat);
    for (let i = 0; i < W; i++, p += 4) {
      const lon = i / W * Math.PI * 2, x = Math.cos(lon) * r, z = Math.sin(lon) * r;
      let q;
      if (b.kind === 'gas') { const w = fbm(x * 3 + seed, y * 9, z * 3, 4); q = ramp(c, .5 + .42 * Math.sin(y * 17 + w * 3.4 + seed) + (w - .5) * .5); }
      else if (b.kind === 'cloud') q = ramp(c, fbm(x * 1.6 + seed, y * 5, z * 1.6, 4) * 1.1);
      else if (b.kind === 'earth') {
        const h = fbm(x * 1.9 + seed, y * 1.9, z * 1.9, 6), cl = fbm(x * 3 + 40, y * 6, z * 3, 5);
        q = h < .52 ? ramp([c[0], c[0], [60, 140, 190]], h / .52) : ramp([c[1], c[1], c[2]], (h - .52) * 5);
        if (Math.abs(y) > .9 - (h - .5) * .3) q = [240, 246, 250];
        const k = Math.max(0, Math.min(1, (cl - .52) * 6)); q = q.map(v => mix(v, 250, k));
      } else {
        const h = fbm(x * 2.6 + seed, y * 2.6, z * 2.6, 6), cr = Math.abs(noise(x * 7 + seed, y * 7, z * 7) - .5);
        q = ramp(c, (h - .5) * 2.1 + .5 - (cr < .05 ? .16 : 0));
        if (b.caps && Math.abs(y) > .93 - (h - .5) * .2) q = [244, 238, 232];
      }
      if (b.spot) { const d = Math.hypot((i - 80) / 17, (j - 82) / 8); if (d < 1) q = q.map((v, k) => mix(rgb(b.spot)[k], v, d ** 4)); }
      img.data[p] = q[0]; img.data[p + 1] = q[1]; img.data[p + 2] = q[2]; img.data[p + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; cache.set(b.id, t); return t;
}
let glowTex;
const glow = (color, size) => {
  if (!glowTex) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,255,255,.55)'); r.addColorStop(.55, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); glowTex = new T.CanvasTexture(cv); }
  const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(size); return s;
};
const radius = re => .55 * re ** .42;
const period = d => d < 1 ? `${(d * 24).toFixed(1)} hours` : d < 900 ? `${+d.toFixed(2)} days` : `${Math.round(d / 365.25).toLocaleString('en')} years`;

export function mount(root, path) {
  root.innerHTML = `<div class="space">
    <div class="sky"><canvas aria-label="3D view. Drag to turn, scroll or pinch to zoom, click a world to visit it."></canvas><div class="labels"></div>
      <div class="sky-tools"><button id="spPause" type="button">Pause</button><label for="spWarp">Speed <input id="spWarp" type="range" min="0" max="20" step="0.5"></label></div></div>
    <aside class="sky-info" aria-live="polite"></aside></div>`;
  const canvas = root.querySelector('canvas'), labels = root.querySelector('.labels'), info = root.querySelector('aside'), sky = root.querySelector('.sky');
  const pauseBtn = root.querySelector('#spPause'), warpIn = root.querySelector('#spWarp');
  const go = (...p) => { location.hash = '#/space' + p.map(x => '/' + x).join(''); };

  let renderer = null, system = null, body = null;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true }); } catch { labels.innerHTML = '<p class="nogl">Your browser can’t show 3D here, but you can still explore with the list.</p>'; }
  const scene = new T.Scene(); scene.background = new T.Color('#160b21');
  const cam = new T.PerspectiveCamera(50, 1, .02, 2000);
  const ctl = new T.OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.enablePan = false;
  { // backdrop
    const n = 2500, a = new Float32Array(n * 3), col = new Float32Array(n * 3), v = new T.Vector3();
    for (let i = 0; i < n; i++) { v.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).setLength(700 + Math.random() * 200); v.toArray(a, i * 3); const b = .35 + Math.random() * .65; col.set([b, b * .92, b * (.8 + Math.random() * .2)], i * 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    scene.add(new T.Points(g, new T.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true })));
  }
  scene.add(new T.AmbientLight('#b9a8d8', .35));

  let world = new T.Group(), items = [], pivots = [], binary = null; scene.add(world);
  const clearWorld = () => {
    world.traverse(o => { o.geometry?.dispose(); if (o.material) o.material.dispose(); });
    scene.remove(world); world = new T.Group(); scene.add(world); items = []; pivots = []; binary = null; labels.querySelectorAll('button').forEach(b => b.remove());
  };
  const addItem = (obj, r, name, id, onClick, extra = {}) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.onclick = onClick; b.tabIndex = -1; labels.append(b);
    const it = { obj, r, id, label: b, onClick, ...extra }; items.push(it); obj.userData.item = it; return it;
  };
  const circle = (r, op) => {
    const pts = new Float32Array(192 * 3); for (let i = 0; i < 192; i++) { const a = i / 192 * Math.PI * 2; pts[i * 3] = Math.cos(a) * r; pts[i * 3 + 2] = Math.sin(a) * r; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pts, 3));
    return new T.LineLoop(g, new T.LineBasicMaterial({ color: '#cdb4e8', transparent: true, opacity: op }));
  };
  const makeBody = b => {
    const r = Math.max(.12, radius(b.re)), g = new T.Group();
    const m = new T.Mesh(new T.SphereGeometry(r, 48, 32), new T.MeshStandardMaterial({ map: surface(b), roughness: 1 })); g.add(m);
    if (b.ring) { const [c, a, z] = b.ring, ring = new T.Mesh(new T.RingGeometry(r * a, r * z, 96, 1), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide, transparent: true, opacity: .75 })); ring.rotation.x = -Math.PI / 2 + .1; g.add(ring);
      if (b.id === 'saturn') { const gap = new T.Mesh(new T.RingGeometry(r * 1.88, r * 1.96, 96), new T.MeshBasicMaterial({ color: '#2a1a2c', side: T.DoubleSide })); gap.rotation.x = ring.rotation.x; gap.position.y = .004; const gap2 = gap.clone(); gap2.position.y = -.004; g.add(gap, gap2); g.rotation.z = .42; } }
    return { g, m, r };
  };
  const orbit = (parent, dist, b, moon) => {
    const pivot = new T.Group(); pivot.rotation.y = (b.day * 7.3 + b.re * 3) % 6.28; parent.add(circle(dist, moon ? .18 : .3), pivot);
    const { g, m, r } = makeBody(b); g.position.x = dist; pivot.add(g);
    pivots.push({ pivot, m, g, w: moon ? 1.1 / b.day ** .4 : .9 / b.day ** .33 });
    addItem(g, r, b.name, b.id, () => go(system.id, b.id), { mesh: m, moon });
    return r;
  };
  let extent = 30;
  function buildMap() {
    clearWorld();
    for (const s of SYSTEMS) {
      const d = s.ly ? 9 * Math.log10(1 + s.ly) : 0, ra = s.ra * Math.PI / 180, de = s.dec * Math.PI / 180, g = new T.Group();
      g.position.set(Math.cos(de) * Math.cos(ra) * d, Math.sin(de) * d, -Math.cos(de) * Math.sin(ra) * d);
      s.stars.forEach((st, i) => { const m = new T.Mesh(new T.SphereGeometry(st.size * .2, 24, 16), new T.MeshBasicMaterial({ color: st.color })); m.position.x = i * .9; g.add(m); const h = glow(st.color, st.size * 2); h.position.x = i * .9; g.add(h); });
      const hit = new T.Mesh(new T.SphereGeometry(1.3, 12, 8), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); g.add(hit);
      world.add(g); addItem(g, .9, s.name, s.id, () => go(s.id), { mesh: hit });
      if (d) { const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0, ...g.position.toArray()]), 3)); world.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#cdb4e8', transparent: true, opacity: .16 }))); }
    }
    extent = 30;
  }
  function buildSystem() {
    clearWorld();
    const light = new T.PointLight('#fff4e4', 3.2, 0, 0); world.add(light);
    binary = new T.Group(); world.add(binary); let sr = 0;
    system.stars.forEach((st, i, all) => {
      const r = st.size * .62, m = new T.Mesh(new T.SphereGeometry(r, 48, 32), new T.MeshBasicMaterial({ color: st.color })), x = all.length > 1 ? (i ? 2.6 : -1.1) : 0;
      m.position.x = x; const h = glow(st.color, r * 5.5); h.position.x = x; binary.add(m, h); sr = Math.max(sr, Math.abs(x) + r);
    });
    let d = sr + 1.4;
    for (const b of system.planets) {
      const r = Math.max(.12, radius(b.re)), moons = b.moons ?? [], start = b.ring && b.id === 'saturn' ? r * 2.5 : r * 1.35, room = moons.length ? start + moons.length * .55 + .3 : b.ring ? r * b.ring[2] : r;
      d += room + .5; orbit(world, d, b);
      const holder = pivots.at(-1).g; let md = start + .25;
      for (const mo of moons) { orbit(holder, md, mo, true); md += .55; }
      d += room + .5;
    }
    extent = d;
  }

  // ---- camera flights ----
  let fly = null, last = new T.Vector3(); const tmp = new T.Vector3(), tmp2 = new T.Vector3();
  const focusPos = out => { const it = body && items.find(i => i.id === body.id); return it ? it.obj.getWorldPosition(out) : out.set(0, 0, 0); };
  function flyTo(dist, dir) {
    focusPos(tmp); dir ??= cam.position.clone().sub(ctl.target); if (dir.lengthSq() < 1e-6) dir.set(0, .5, 1); dir.normalize();
    ctl.minDistance = .1; ctl.maxDistance = 900;
    fly = { t: calm ? 1 : 0, p: cam.position.clone(), q: ctl.target.clone(), dir, dist };
  }
  const fit = r => r / Math.tan(cam.fov / 2 * Math.PI / 180) / Math.min(1, cam.aspect);

  // ---- side panel ----
  const row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  function panel() {
    const crumbs = [`<a href="#/space">Star map</a>`]; if (system) crumbs.push(`<a href="#/space/${system.id}">${system.name}</a>`); if (body) crumbs.push(`<span>${body.name}</span>`);
    let h = `<nav class="crumbs" aria-label="Where you are">${crumbs.join('<i>/</i>')}</nav>`;
    if (!system) h += `<h1>Space navigator</h1><p>Pick a star system. Directions are real; distances are squeezed so that everything fits.</p><ul class="picks">${SYSTEMS.map(s => `<li><a href="#/space/${s.id}"><i style="background:${s.stars[0].color}"></i><b>${s.name}</b><span>${s.ly ? s.ly.toLocaleString('en') + ' light years' : 'You are here'}</span></a></li>`).join('')}</ul>`;
    else if (!body) h += `<h1>${system.name}</h1><p>${system.fact}</p><dl>${row('Distance', system.ly ? `${system.ly.toLocaleString('en')} light years` : 'You are here')}${row('Stars', system.stars.length)}${row('Worlds shown', bodiesOf(system).length)}</dl><ul class="picks">${system.planets.map(p => `<li><a href="#/space/${system.id}/${p.id}"><i style="background:${p.colors[1]}"></i><b>${p.name}</b><span>${p.moons ? p.moons.map(m => m.name).join(', ') : ''}</span></a></li>`).join('')}</ul>`;
    else {
      const parent = system.planets.find(p => p.moons?.includes(body)), sibs = parent ? parent.moons : system.planets, i = sibs.indexOf(body), n = sibs[(i + 1) % sibs.length], pv = sibs[(i - 1 + sibs.length) % sibs.length];
      h += `<h1>${body.name}</h1><p>${body.fact}</p><dl>${row('Radius', `${body.est ? 'about ' : ''}${Math.round(body.re * 6371 / (body.est ? 1000 : 10)) * (body.est ? 1000 : 10) >= 1000 ? (Math.round(body.re * 6371 / (body.est ? 1000 : 10)) * (body.est ? 1000 : 10)).toLocaleString('en') : Math.round(body.re * 6371)} km`)}${row('Compared to Earth', `${body.est ? 'about ' : ''}${body.re}×`)}${row(parent ? `Time to orbit ${parent.name}` : 'Length of year', period(body.day))}</dl>${body.est ? '<p class="note">Its size hasn’t been measured, only estimated from its mass.</p>' : ''}`;
      if (sibs.length > 1) h += `<div class="pair"><a class="btn" href="#/space/${system.id}/${pv.id}">${pv.name}</a><a class="btn" href="#/space/${system.id}/${n.id}">${n.name}</a></div>`;
      if (body.moons) h += `<h2>Moons</h2><ul class="picks">${body.moons.map(p => `<li><a href="#/space/${system.id}/${p.id}"><i style="background:${p.colors[1]}"></i><b>${p.name}</b></a></li>`).join('')}</ul>`;
      if (parent) h += `<p><a href="#/space/${system.id}/${parent.id}">Back to ${parent.name}</a></p>`;
    }
    info.innerHTML = h + `<p class="note">Sizes and orbits are squeezed to fit the screen. Surfaces are drawn by code, not photos.</p>`; info.scrollTop = 0;
  }

  const details = () => { store.put('planets', system ? system.planets.map(p => p.name) : []); store.put('radius_km', body ? Math.round(body.re * 6371) : null); store.put('year_days', body ? body.day : null); store.put('moons', body?.moons?.map(m => m.name) ?? []); };
  let first = true;
  function route([sid, bid] = []) {
    const s = SYSTEMS.find(x => x.id === sid) ?? null, b = s && bodiesOf(s).find(x => x.id === bid) || null, changed = first || s !== system;
    system = s; body = b;
    if (changed) { s ? buildSystem() : buildMap(); }
    store.put('star_system', s?.name ?? null); store.put('planet', b?.name ?? null); store.put('distance_ly', s ? s.ly : null); details();
    resize(); scene.updateMatrixWorld(true);
    const it = b && items.find(i => i.id === b.id);
    const wide = s ? new T.Vector3(.1, .55, 1) : new T.Vector3(-.5, .45, 1);
    if (changed) { const d = wide.clone().normalize(); const start = s ? fit(extent * 1.9) : fit(extent * 2.2); ctl.target.set(0, 0, 0); cam.position.copy(d.multiplyScalar(start)); }
    if (it) {
      // Approach from the sunlit side, slightly off-axis.
      const pos = focusPos(new T.Vector3()), sun = pos.clone().multiplyScalar(-1).normalize(), side = new T.Vector3(-sun.z, 0, sun.x);
      flyTo(fit(it.r * (b.ring ? b.ring[2] : 1.15) * 1.55), sun.multiplyScalar(1).addScaledVector(side, .75).add(new T.Vector3(0, .4, 0)));
    } else flyTo(s ? fit(extent * .92) : fit(33), wide);
    first = false; panel();
  }

  // ---- input ----
  let down = null; const ray = new T.Raycaster(), mouse = new T.Vector2();
  const pick = e => { const q = canvas.getBoundingClientRect(); mouse.set((e.clientX - q.left) / q.width * 2 - 1, -(e.clientY - q.top) / q.height * 2 + 1); ray.setFromCamera(mouse, cam); const hit = ray.intersectObjects(items.map(i => i.mesh), false)[0]; return hit && items.find(i => i.mesh === hit.object); };
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) pick(e)?.onClick(); down = null; });
  canvas.addEventListener('pointermove', e => { if (!e.buttons) canvas.style.cursor = pick(e) ? 'pointer' : 'grab'; });
  const syncWarp = () => { warpIn.value = store.get('warp'); pauseBtn.textContent = store.get('space_paused') ? 'Play' : 'Pause'; };
  pauseBtn.onclick = () => { store.put('space_paused', !store.get('space_paused')); };
  warpIn.oninput = () => { store.put('space_paused', false); store.assign('warp', +warpIn.value); };
  const unsub = store.subscribe(syncWarp); syncWarp();

  let W = 0, H = 0;
  function resize() {
    const w = sky.clientWidth, h = sky.clientHeight; if (!w || !h || (w === W && h === H)) return;
    W = w; H = h; cam.aspect = w / h; cam.updateProjectionMatrix(); renderer?.setPixelRatio(Math.min(2, devicePixelRatio)); renderer?.setSize(w, h, false);
  }
  const ro = new ResizeObserver(resize); ro.observe(sky);

  function placeLabels() {
    const taken = [];
    const order = [...items].sort((a, b) => (b.id === body?.id) - (a.id === body?.id) || !!a.moon - !!b.moon);
    for (const it of order) {
      it.obj.getWorldPosition(tmp); const dist = tmp.distanceTo(cam.position); tmp2.copy(tmp).project(cam);
      const px = it.r / dist / Math.tan(cam.fov / 2 * Math.PI / 180) * H / 2, x = (tmp2.x + 1) / 2 * W, y = (1 - tmp2.y) / 2 * H + px + 4, w = it.label.textContent.length * 8 + 16;
      const show = tmp2.z < 1 && x > 0 && x < W && y > 0 && y < H - 24 && (!it.moon || px > 3) && !(it.id === body?.id && px > H * .1) && !taken.some(q => Math.abs(q[0] - x) < (q[2] + w) / 2 && Math.abs(q[1] - y) < 24);
      it.label.style.display = show ? '' : 'none'; if (show) { taken.push([x, y, w]); it.label.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translateX(-50%)`; }
    }
  }
  let raf = 0, before = performance.now();
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - before) / 1000); before = now;
    focusPos(last);
    if (!store.get('space_paused') && system) { const k = dt * store.get('warp') * (body ? .25 : 1); for (const p of pivots) { p.pivot.rotation.y += p.w * k * .5; p.m.rotation.y += dt * .12; } if (binary && system.stars.length > 1) binary.rotation.y += k * .4; }
    scene.updateMatrixWorld(true); focusPos(tmp);
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / 1.5); const e = fly.t < .5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2;
      ctl.target.lerpVectors(fly.q, tmp, e); cam.position.lerpVectors(fly.p, tmp2.copy(tmp).addScaledVector(fly.dir, fly.dist), e);
      if (fly.t >= 1) { const it = body && items.find(i => i.id === body.id); ctl.minDistance = it ? it.r * 1.4 : 2; ctl.maxDistance = system ? fit(extent * 2.5) : 120; fly = null; }
      cam.lookAt(ctl.target);
    } else { tmp2.copy(tmp).sub(last); cam.position.add(tmp2); ctl.target.add(tmp2); ctl.update(); }
    cam.updateMatrixWorld(); renderer?.render(scene, cam); if (renderer) placeLabels();
  }
  canvas.addEventListener('pointerdown', () => { fly &&= null; });
  canvas.addEventListener('wheel', () => { fly &&= null; }, { passive: true });
  route(path); raf = requestAnimationFrame(frame);
  return { route, unmount() { cancelAnimationFrame(raf); ro.disconnect(); unsub(); clearWorld(); cache.forEach(t => t.dispose()); cache.clear(); glowTex?.dispose(); glowTex = null; ctl.dispose(); renderer?.dispose(); store.put('planet', null); store.put('star_system', null); store.put('distance_ly', null); system = body = null; details(); } };
}
