// Runs CPython (Pyodide) off the main thread, so a runaway loop can be stopped by ending the worker.
import { loadPyodide } from '../vendor/pyodide/pyodide.mjs';
let py, answer = null, canAsk = false;
const send = (type, data) => postMessage({ type, data });

const SETUP = `
import sys, json, builtins, traceback, io
def _simple(v, d=0):
    if v is None or isinstance(v, (bool, str)): return True
    if isinstance(v, int): return abs(v) < 2**53
    if isinstance(v, float): return v == v and abs(v) != float("inf")
    if d > 3: return False
    if isinstance(v, (list, tuple)): return len(v) < 200 and all(_simple(x, d+1) for x in v)
    if isinstance(v, dict): return len(v) < 200 and all(isinstance(k, (str, int)) and _simple(x, d+1) for k, x in v.items())
    return False
class _Tee(io.TextIOBase):
    def __init__(self, kind): self.kind, self.log = kind, []
    def writable(self): return True
    def write(self, s):
        self.log.append(s); _emit(self.kind, s); return len(s)
def _input(prompt=""):
    sys.stdout.write(str(prompt))
    if _queue is not None:
        if not _queue: raise EOFError("input() needs another answer")
        line = _queue.pop(0)
    else:
        from pyodide.ffi import run_sync
        line = run_sync(_ask())
    _emit("in", line + "\\n")
    return line
async def _run(src, check, queue):
    global _queue
    _queue = None if queue is None else list(queue)
    out, err = _Tee("out"), _Tee("err")
    old = sys.stdout, sys.stderr
    sys.stdout, sys.stderr = out, err
    builtins.input = _input
    ns = {"__name__": "__main__"}
    ok, verdict = True, None
    try:
        exec(compile(src, "main.py", "exec"), ns)
    except SystemExit: pass
    except BaseException as e:
        ok = False
        tb = e.__traceback__
        while tb and tb.tb_frame.f_code.co_filename != "main.py": tb = tb.tb_next
        err.write("".join(traceback.format_exception(type(e), e, tb)))
    if ok and check:
        sys.stdout = io.StringIO()
        t = dict(ns); t.update(out="".join(out.log), src=src, ns=ns)
        try: exec(check, t)
        except AssertionError as e: verdict = str(e) or "Not quite yet."
        except Exception as e: verdict = f"Not quite yet: {type(e).__name__}: {e}"
        else: verdict = ""
    sys.stdout, sys.stderr = old
    keep = {k: v for k, v in ns.items() if not k.startswith("_") and _simple(v)}
    return json.dumps({"ok": ok, "verdict": verdict, "vars": dict(list(keep.items())[:20])})
`;
const ready = (async () => {
  py = await loadPyodide({ indexURL: new URL('../vendor/pyodide/', import.meta.url).href });
  py.globals.set('_emit', send);
  py.globals.set('_ask', () => new Promise(r => { answer = r; send('ask'); }));
  await py.runPythonAsync(SETUP);
  canAsk = await py.runPythonAsync('from pyodide.ffi import can_run_sync\ncan_run_sync()');
  send('ready', { version: py.runPython('sys.version.split()[0]'), canAsk });
})().catch(e => send('fatal', String(e.message ?? e)));

onmessage = async ({ data: m }) => {
  if (m.type === 'answer') { answer?.(m.line); answer = null; return; }
  await ready; if (!py) return;
  try {
    py.globals.set('_src', m.code); py.globals.set('_check', m.check ?? ''); py.globals.set('_q', m.queue ? py.toPy(m.queue) : null);
    const r = await py.runPythonAsync(`await _run(_src, _check, ${m.queue ? '_q' : 'None'})`);
    send('done', JSON.parse(r));
  } catch (e) { send('err', String(e.message ?? e)); send('done', { ok: false, verdict: null, vars: {} }); }
};
