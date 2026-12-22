/* HISAB storage.
   Cloud: the artifact database, under data/users/<viewer id>, which only that person can read.
   Records are grouped into documents ("shards"): {i: {recordId: [record]}}. The one-item array makes a merge
   replace the record whole. Every change is one merge of just the changed records, so two devices don't overwrite
   each other. A change is shown at once, kept in an outbox on the device, and removed when the cloud confirms it. */
{
const LS = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }, del: k => { try { localStorage.removeItem(k); } catch { } } };
const hash = (s, n) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % n; };
const shard = (kind, id, v) => kind === 'tx' ? `tx-${v.date.slice(0, 7)}-${+v.date.slice(8) < 16 ? 'a' : 'b'}` : kind === 'att' ? 'att-' + v.date.slice(0, 7) : ['stu', 'mem', 'inv'].includes(kind) ? `${kind}-${hash(id, 4)}` : kind;
const kindOf = s => s.split('-')[0];

const st = { base: {}, out: new Map(), S: H.empty(), ready: false, mode: 'loading', uid: null, demo: null, pending: 0, err: '', orphan: 0 };
const subs = new Set(); let ver = 0, col = null, busy = false, retry = 0;
const emit = () => { ver++; subs.forEach(f => f()); };
const key = k => `hisab:${st.uid || 'local'}:${k}`;

function rebuild() {
  const S = H.empty(), put = (s, id, w) => { const k = kindOf(s); if (!S[k]) return; const v = Array.isArray(w) ? w[0] : null, o = S[k][id]; if (v && (!o || (v.u || 0) >= (o.u || 0))) S[k][id] = v; };
  const docs = {}; for (const s in st.base) docs[s] = { ...st.base[s] };
  for (const [k, op] of st.out) { const [s, id] = k.split('|'); (docs[s] || (docs[s] = {}))[id] = op; }
  for (const s in docs) for (const id in docs[s]) put(s, id, docs[s][id]);
  st.S = S; st.pending = st.out.size;
}
let mt; const saveMirror = () => { clearTimeout(mt); mt = setTimeout(() => LS.set(key('mirror'), st.base), 800); };
const saveOut = () => LS.set(key('outbox'), [...st.out]);
function loadLocal() { st.base = LS.get(key('mirror')) || {}; st.out = new Map(LS.get(key('outbox')) || []); }

/* changes: [[kind, id, record|null], ...]. Returns the changes that undo them. */
function put(changes) {
  const undo = [], now = Date.now(), S = st.demo || st.S;
  for (const [k, id, v0] of changes) {
    const old = S[k][id] || null; undo.unshift([k, id, old]);
    const v = v0 ? { ...v0, id, u: now, ...(k === 'tx' ? { c: v0.c || now } : {}) } : null;
    if (st.demo) { if (v) S[k][id] = v; else delete S[k][id]; continue; }
    if (v) st.out.set(`${shard(k, id, v)}|${id}`, [v]);
    if (old && (!v || shard(k, id, old) !== shard(k, id, v))) st.out.set(`${shard(k, id, old)}|${id}`, null);
  }
  if (st.demo) st.demo = { ...st.demo }; else { rebuild(); if (!saveOut() && st.mode !== 'cloud') st.err = 'This browser is not letting HISAB save. Use a normal (not private) window.'; flush(); }
  emit(); return undo;
}

async function flush() {
  if (busy || !col || !st.out.size) return; busy = true;
  try {
    while (st.out.size) {
      const s = st.out.keys().next().value.split('|')[0], ops = [...st.out].filter(([k]) => k.split('|')[0] === s), i = {};
      ops.forEach(([k, v]) => i[k.split('|')[1]] = v);
      const ref = col.doc(s);
      try { await ref.update({ i }); }
      catch (e) {
        if (e && e.code !== 'invalid_argument') throw e;
        const cur = await ref.get(); if (cur.exists) throw e;          // a real refusal, never overwrite
        const fresh = Object.fromEntries(Object.entries(i).filter(x => x[1]));
        await ref.set({ i: fresh });
      }
      const b = st.base[s] = { ...st.base[s] };
      ops.forEach(([k, v]) => { const id = k.split('|')[1]; if (v) b[id] = v; else delete b[id]; if (st.out.get(k) === v) st.out.delete(k); });
      saveOut(); saveMirror(); retry = 0; st.err = '';
    }
  } catch (e) {
    const c = e && e.code;
    st.err = c === 'quota_exceeded' ? 'Cloud storage is full. New entries are kept on this device only.' : c === 'invalid_argument' ? 'The cloud refused a change. It is kept on this device; make a backup from Settings.' : '';
    if (c !== 'quota_exceeded' && c !== 'invalid_argument') setTimeout(flush, Math.min(60000, 2000 * 2 ** retry++));
  }
  busy = false; rebuild(); emit();
}

async function start() {
  const c = window.claude;
  const last = LS.get('hisab:uid');
  if (last) { st.uid = last; loadLocal(); if (Object.keys(st.base).length || st.out.size) { rebuild(); st.ready = true; st.mode = 'connecting'; emit(); } }
  const slow = setTimeout(() => { if (st.mode === 'loading') { st.mode = 'slow'; emit(); } }, 10000);
  let db = null, uid = null;
  if (H.remote) { db = H.remote.db; uid = H.remote.uid; }
  else if (c && c.use) try { const [d, u] = await Promise.all([c.use('db'), c.use('user')]); db = d; uid = u && await u.id(); } catch { }
  if (!db || !uid) {
    clearTimeout(slow); if (!last) loadLocal(); rebuild(); st.ready = true; st.mode = last ? 'offline' : 'local'; emit(); return;
  }
  if (st.uid !== uid) { st.uid = uid; loadLocal(); LS.set('hisab:uid', uid); }
  st.orphan = (LS.get('hisab:local:outbox') || []).length;
  col = db.collection('data/users/' + uid);
  const lost = setTimeout(() => { if (st.mode !== 'cloud') { st.mode = st.ready ? 'offline' : 'slow'; emit(); } }, 12000);
  col.onSnapshot(q => {
    if (q.metadata.fromCache && (q.empty || Object.keys(st.base).length)) return;     // an unconfirmed copy never replaces what we hold
    clearTimeout(slow); if (!q.metadata.fromCache) { clearTimeout(lost); st.mode = 'cloud'; }
    const b = {}; q.docs.forEach(d => { const v = d.data(); if (v && v.i) b[d.id] = { ...v.i }; });
    st.base = b; rebuild(); st.ready = true; saveMirror(); emit(); flush();
  }, () => { clearTimeout(lost); clearTimeout(slow); st.mode = 'offline'; st.ready = true; rebuild(); emit(); });
  addEventListener('online', flush); addEventListener('visibilitychange', () => { if (!document.hidden) flush(); });
}

/* backup: plain JSON of every record */
const backup = () => ({ app: 'HISAB', version: 1, savedAt: new Date().toISOString(), note: 'Amounts are in poisha (1 taka = 100).', data: st.demo || st.S });
function checkBackup(j) {
  if (!j || j.app !== 'HISAB' || !j.data) return null; const o = H.empty();
  for (const k of H.KINDS) for (const [id, v] of Object.entries(j.data[k] || {})) {
    if (!/^[\w-]+$/.test(id) || !v || typeof v !== 'object') return null;
    if (k === 'tx' && (!/^\d{4}-\d\d-\d\d$/.test(v.date) || !Number.isInteger(v.amt))) return null;
    if (k === 'att' && !(/^\d{4}-\d\d-\d\d$/.test(v.date) && v.m && typeof v.m === 'object')) return null;
    if (k === 'mem' && !(Array.isArray(v.fees) && Array.isArray(v.spans))) return null;
    o[k][id] = v;
  }
  return o;
}
function replaceAll(D) {
  const ch = []; const S = st.demo || st.S;
  for (const k of H.KINDS) { for (const id in S[k]) if (!D[k][id]) ch.push([k, id, null]); for (const id in D[k]) ch.push([k, id, D[k][id]]); }
  return put(ch);
}
function adopt(yes) {
  const L = LS.get('hisab:local:outbox') || [];
  if (yes) put(L.filter(x => x[1]).map(([k, v]) => [kindOf(k), k.split('|')[1], v[0]]));
  LS.del('hisab:local:outbox'); st.orphan = 0; emit();
}
H.store = { st, put, start, flush, backup, checkBackup, replaceAll, adopt, LS, shard,
  sub: f => (subs.add(f), () => subs.delete(f)), ver: () => ver,
  demo: on => { st.demo = on ? H.sample(H.iso(new Date())) : null; emit(); } };
}
