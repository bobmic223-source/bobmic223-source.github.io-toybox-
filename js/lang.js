// A tiny Python-flavoured language for the terminal. No eval: it is parsed and walked here.
export class LangError extends Error {}
const fail = m => { throw new LangError(m); };
const TOKEN = /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|([A-Za-z_]\w*)|(\*\*=|\/\/=|\*\*|\/\/|[-+*/%<>=!]=|[-+*/%<>=()[\]{},:.;]))/y;
const KEYWORDS = new Set(['and', 'or', 'not', 'in', 'if', 'else', 'for', 'del', 'True', 'False', 'None']);
const TOO_BIG = ['def', 'class', 'while', 'import', 'from', 'try', 'with', 'return', 'lambda'];
const MAX = 1e5;

function lex(src) {
  const out = []; TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < src.length) {
    const at = TOKEN.lastIndex;
    if (/^\s*(#|$)/.test(src.slice(at))) break;
    const m = TOKEN.exec(src);
    if (!m) fail(`SyntaxError: didn't understand ${src.slice(at).trim().slice(0, 12)}`);
    if (m[1]) out.push({ t: 'num', v: +m[1] });
    else if (m[2]) out.push({ t: 'str', v: m[2].slice(1, -1).replace(/\\(.)/g, (_, c) => ({ n: '\n', t: '\t' })[c] ?? c) });
    else if (m[3]) {
      if (TOO_BIG.includes(m[3])) fail(`"${m[3]}" is too much for this little terminal. Open the Python lab for full Python: open python`);
      out.push({ t: KEYWORDS.has(m[3]) ? 'kw' : 'id', v: m[3] });
    } else out.push({ t: 'op', v: m[4] });
  }
  return out;
}

// Parser: precedence climbing, produces nested arrays.
const BIN = { or: 1, and: 2, in: 4, 'not in': 4, '==': 4, '!=': 4, '<': 4, '>': 4, '<=': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6, '//': 6, '%': 6, '**': 8 };
function parser(toks) {
  let i = 0;
  const peek = (v, k = 0) => toks[i + k] && toks[i + k].t !== 'str' && toks[i + k].t !== 'num' && toks[i + k].v === v;
  const take = v => peek(v) && !!++i;
  const need = v => take(v) || fail(`SyntaxError: expected ${v}` + (toks[i] ? ` before ${toks[i].v}` : ' at the end'));
  const list = end => { const a = []; while (!take(end)) { a.push(expr()); if (!take(',')) { need(end); break; } } return a; };
  function atom() {
    const k = toks[i++] || fail('SyntaxError: the line stops too early');
    if (k.t === 'num' || k.t === 'str') return ['lit', k.v];
    if (k.t === 'id') return ['name', k.v];
    if (k.t === 'kw' && k.v in { True: 1, False: 1, None: 1 }) return ['lit', { True: true, False: false, None: null }[k.v]];
    if (k.v === '(') { const e = expr(); need(')'); return e; }
    if (k.v === '[') return ['list', list(']')];
    if (k.v === '{') {
      const p = [];
      while (!take('}')) { const a = expr(); need(':'); p.push([a, expr()]); if (!take(',')) { need('}'); break; } }
      return ['dict', p];
    }
    fail(`SyntaxError: didn't expect ${k.v}`);
  }
  function postfix() {
    let e = atom();
    for (;;) {
      if (take('(')) e = ['call', e, list(')')];
      else if (take('[')) { const a = peek(':') ? null : expr(); if (take(':')) { const b = peek(']') ? null : expr(); need(']'); e = ['slice', e, a, b]; } else { need(']'); e = ['index', e, a]; } }
      else if (take('.')) e = ['attr', e, toks[i++]?.v ?? fail('SyntaxError: expected a name after the dot')];
      else return e;
    }
  }
  function unary() {
    if (take('-')) return ['neg', expr(7)];
    if (take('+')) return expr(7);
    if (take('not')) return ['not', expr(3)];
    return postfix();
  }
  function expr(min = 0) {
    let l = unary();
    for (;;) {
      const two = peek('not') && peek('in', 1);
      const op = two ? 'not in' : toks[i]?.t === 'op' || toks[i]?.t === 'kw' ? toks[i].v : null;
      const p = BIN[op];
      if (!p || p < min) return l;
      i += two ? 2 : 1;
      l = ['bin', op, l, expr(op === '**' ? 7 : p + 1)];
    }
  }
  function statement() {
    if (take('for')) {
      const name = toks[i]?.t === 'id' ? toks[i++].v : fail('SyntaxError: expected a name after for');
      need('in'); const it = expr(); need(':'); return ['for', name, it, statements()];
    }
    if (take('if')) { const c = expr(); need(':'); return ['if', c, statements()]; }
    if (take('del')) return ['del', toks[i++]?.v];
    const l = expr();
    const op = toks[i]?.t === 'op' && /^(\*\*|\/\/|[-+*/%])?=$/.test(toks[i].v) ? toks[i++].v : null;
    if (!op) return ['expr', l];
    if (l[0] !== 'name' && l[0] !== 'index') fail('SyntaxError: you can only assign to a variable');
    const r = expr();
    return ['set', l, op === '=' ? r : ['bin', op.slice(0, -1), l, r]];
  }
  function statements() {
    const a = [];
    while (i < toks.length) { if (take(';')) continue; a.push(statement()); if (i < toks.length) need(';'); }
    return a;
  }
  return statements();
}

const isDict = v => v && typeof v === 'object' && !Array.isArray(v);
export const typeName = v => v === null || v === undefined ? 'NoneType' : typeof v === 'boolean' ? 'bool' : typeof v === 'number' ? (Number.isInteger(v) ? 'int' : 'float') : typeof v === 'string' ? 'str' : Array.isArray(v) ? 'list' : typeof v === 'function' ? 'function' : 'dict';
export function repr(v, depth = 0) {
  if (v === null || v === undefined) return 'None';
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (typeof v === 'number') return Number.isFinite(v) ? String(+v.toPrecision(15)) : v > 0 ? 'inf' : v < 0 ? '-inf' : 'nan';
  if (typeof v === 'string') return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
  if (typeof v === 'function') return '<function>';
  if (depth > 4) return '...';
  if (Array.isArray(v)) return `[${v.map(x => repr(x, depth + 1)).join(', ')}]`;
  return `{${Object.entries(v).map(([k, x]) => `${repr(k)}: ${repr(x, depth + 1)}`).join(', ')}}`;
}
export const str = v => typeof v === 'string' ? v : repr(v);
const truthy = v => Array.isArray(v) ? v.length > 0 : isDict(v) ? Object.keys(v).length > 0 : !!v;
const isNum = v => typeof v === 'number' || typeof v === 'boolean';
const same = (a, b) => isNum(a) && isNum(b) ? +a === +b : typeof a === 'object' && a && b ? typeName(a) === typeName(b) && repr(a) === repr(b) : (a ?? null) === (b ?? null);
const iter = v => typeof v === 'string' ? [...v] : Array.isArray(v) ? v : isDict(v) ? Object.keys(v) : fail(`TypeError: can't loop over ${typeName(v)}`);
const has = (c, x) => typeof c === 'string' ? (typeof x === 'string' ? c.includes(x) : fail('TypeError: only text can be inside text')) : iter(c).some(y => same(x, y));
const cap = (n) => n > MAX ? fail(`That would be over ${MAX} items, which is too big for this terminal`) : n;

function binary(op, a, b) {
  if (op === '==') return same(a, b);
  if (op === '!=') return !same(a, b);
  if (op === 'in') return has(b, a);
  if (op === 'not in') return !has(b, a);
  const bad = () => fail(`TypeError: can't use ${op} between ${typeName(a)} and ${typeName(b)}` + (op === '+' && (typeof a === 'string' || typeof b === 'string') ? '. Try str() or a comma in print()' : ''));
  if ('<>='.includes(op[0])) {
    if (!(isNum(a) && isNum(b)) && !(typeof a === 'string' && typeof b === 'string')) bad();
    return op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b;
  }
  if (op === '+' && typeof a === 'string' && typeof b === 'string') return cap(a.length + b.length) && a + b || '';
  if (op === '+' && Array.isArray(a) && Array.isArray(b)) { cap(a.length + b.length); return [...a, ...b]; }
  if (op === '*') {
    const [s, n] = isNum(b) ? [a, b] : [b, a];
    if (isNum(n) && !isNum(s) && Number.isInteger(+n)) {
      if (typeof s === 'string') { cap(s.length * n); return s.repeat(Math.max(0, n)); }
      if (Array.isArray(s)) { cap(s.length * n); return Array.from({ length: Math.max(0, n) }, () => s).flat(); }
    }
  }
  if (!isNum(a) || !isNum(b)) bad();
  a = +a; b = +b;
  if ('/%'.includes(op[0]) && b === 0) fail('ZeroDivisionError: you can\'t divide by zero');
  switch (op) {
    case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return a / b;
    case '//': return Math.floor(a / b); case '%': return a - b * Math.floor(a / b); case '**': return a ** b;
  }
}

const flat = a => a.length === 1 && Array.isArray(a[0]) ? a[0] : a;
const numbers = a => flat(a).every(isNum) ? flat(a).map(Number) : fail('TypeError: that needs numbers');
const nonEmpty = a => a.length ? a : fail('ValueError: the list is empty');
const toNum = (v, whole) => { const n = typeof v === 'string' && !v.trim() ? NaN : typeof v === 'string' || isNum(v) ? Number(v) : NaN; return Number.isNaN(n) || (whole && typeof v === 'string' && !Number.isInteger(n)) ? fail(`ValueError: can't turn ${repr(v)} into a number`) : whole ? Math.trunc(n) : n; };
export const functions = {
  len: v => iter(v).length, str, int: v => toNum(v, true), float: v => toNum(v), bool: truthy, type: typeName, repr,
  list: v => v === undefined ? [] : [...iter(v)],
  abs: v => Math.abs(numbers([v])[0]), round: (v, d = 0) => +Number(v).toFixed(Math.min(20, Math.max(0, d))),
  sum: (...a) => numbers(a).reduce((x, y) => x + y, 0),
  min: (...a) => Math.min(...nonEmpty(numbers(a))), max: (...a) => Math.max(...nonEmpty(numbers(a))),
  sqrt: v => Math.sqrt(numbers([v])[0]),
  sorted: v => [...iter(v)].sort((a, b) => binary('<', a, b) ? -1 : binary('>', a, b) ? 1 : 0),
  range: (a, b, s = 1) => { if (b === undefined) [a, b] = [0, a]; if (![a, b, s].every(Number.isInteger) || !s) fail('TypeError: range() needs whole numbers'); const n = Math.max(0, Math.ceil((b - a) / s)); cap(n); return Array.from({ length: n }, (_, i) => a + i * s); },
  random: () => Math.random(),
  randint: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
};
const methods = {
  str: { upper: s => s.toUpperCase(), lower: s => s.toLowerCase(), strip: s => s.trim(), title: s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()), split: (s, d) => d ? s.split(d) : s.trim().split(/\s+/), replace: (s, a, b) => s.replaceAll(a, b), join: (s, a) => iter(a).map(str).join(s), startswith: (s, a) => s.startsWith(a), endswith: (s, a) => s.endsWith(a), count: (s, a) => s.split(a).length - 1 },
  dict: { keys: d => Object.keys(d), values: d => Object.values(d), items: d => Object.entries(d), get: (d, k, f = null) => Object.hasOwn(d, k) ? d[k] : f },
  list: { count: (l, x) => l.filter(y => same(x, y)).length, append: (l, x) => { cap(l.length + 1); l.push(x); return null; }, pop: l => nonEmpty(l).pop(), index: (l, x) => { const i = l.findIndex(y => same(x, y)); return i < 0 ? fail(`ValueError: ${repr(x)} isn't in the list`) : i; } },
};
const slot = (o, k) => {
  if (isDict(o)) return Object.hasOwn(o, k) ? k : fail(`KeyError: ${repr(k)}`);
  if (typeof o !== 'string' && !Array.isArray(o)) fail(`TypeError: ${typeName(o)} can't be indexed`);
  if (!Number.isInteger(k)) fail('TypeError: positions must be whole numbers');
  const i = k < 0 ? k + o.length : k;
  return i in Object(o) ? i : fail('IndexError: that position is past the end');
};

/** env: {get(name), has(name), set(name,value), del(name), print(text), fn: extra functions} */
export function run(src, env) {
  let steps = 0;
  const fns = { ...functions, ...env.fn, print: (...a) => { env.print(a.map(str).join(' ')); return null; } };
  const ev = n => {
    if (++steps > 2e5) fail('Stopped: that was taking too long');
    switch (n[0]) {
      case 'lit': return n[1];
      case 'list': return n[1].map(ev);
      case 'dict': return Object.fromEntries(n[1].map(([k, v]) => [str(ev(k)), ev(v)]));
      case 'name':
        if (env.has(n[1])) return env.get(n[1]) ?? null;
        if (Object.hasOwn(fns, n[1])) return fns[n[1]];
        fail(`NameError: there's no variable called ${n[1]}. Type vars to see them all`);
      case 'neg': return -numbers([ev(n[1])])[0];
      case 'not': return !truthy(ev(n[1]));
      case 'index': { const o = ev(n[1]); return o[slot(o, ev(n[2]))]; }
      case 'slice': { const o = ev(n[1]), [a, b] = [n[2], n[3]].map(x => x ? ev(x) : undefined); if (typeof o !== 'string' && !Array.isArray(o)) fail(`TypeError: ${typeName(o)} can't be sliced`); if (![a, b].every(x => x === undefined || Number.isInteger(x))) fail('TypeError: positions must be whole numbers'); return o.slice(a ?? 0, b); }
      case 'attr': return method(ev(n[1]), n[2]);
      case 'call': { const f = ev(n[1]); if (typeof f !== 'function') fail(`TypeError: ${typeName(f)} isn't a function`); return f(...n[2].map(ev)) ?? null; }
      case 'bin': {
        const l = ev(n[2]);
        if (n[1] === 'and') return truthy(l) ? ev(n[3]) : l;
        if (n[1] === 'or') return truthy(l) ? l : ev(n[3]);
        return binary(n[1], l, ev(n[3]));
      }
    }
  };
  const method = (o, name) => { const m = methods[typeName(o)]; return m && Object.hasOwn(m, name) ? (...a) => m[name](o, ...a) : fail(`AttributeError: ${typeName(o)} has no .${name}()`); };
  const exec = (s, top) => {
    switch (s[0]) {
      case 'expr': { const v = ev(s[1]); if (top && v !== null) env.print(repr(v)); break; }
      case 'set':
        if (s[1][0] === 'index') {
          const base = s[1][1];
          if (base[0] === 'name' && env.readonly?.(base[1])) fail(`${base[1]} is read-only: it's measured by the site`);
          const o = ev(base), k = ev(s[1][2]);
          if (typeof o === 'string') fail("TypeError: text can't be changed in place");
          o[isDict(o) ? str(k) : slot(o, k)] = ev(s[2]);
        } else env.set(s[1][1], ev(s[2]));
        break;
      case 'if': if (truthy(ev(s[1]))) s[2].forEach(x => exec(x, top)); break;
      case 'for': for (const v of [...iter(ev(s[2]))]) { env.set(s[1], v); s[3].forEach(x => exec(x, top)); } break;
      case 'del': env.del(s[1]);
    }
  };
  parser(lex(src)).forEach(s => exec(s, true));
}
