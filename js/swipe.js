/** Calls cb('up'|'down'|'left'|'right') for arrow keys, WASD and swipes. Returns a cleanup function. */
export function directions(el, cb) {
  const K = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
  const key = e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,select')) return; const d = K[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (d) { e.preventDefault(); cb(d); } };
  let at = null; const down = e => { at = [e.clientX, e.clientY]; }, up = e => { if (!at) return; const x = e.clientX - at[0], y = e.clientY - at[1]; at = null; if (Math.max(Math.abs(x), Math.abs(y)) > 24) cb(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up'); };
  el.style.touchAction = 'none'; addEventListener('keydown', key); el.addEventListener('pointerdown', down); addEventListener('pointerup', up);
  return () => { removeEventListener('keydown', key); removeEventListener('pointerup', up); };
}
