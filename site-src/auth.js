/* Own-website version only: email login, cloud sync and phone notifications through Supabase.
   Every request carries the signed-in person's token; row level security lets each person reach only their own rows. */
{
const { url, key } = window.HISAB_CONFIG, LS = H.store.LS, SK = 'hisab:session', here = location.origin + location.pathname;
let S = LS.get(SK), refreshing = null;
const keep = d => { S = d && d.access_token ? { at: d.access_token, rt: d.refresh_token, exp: Date.now() + (d.expires_in || 3600) * 1000, uid: (d.user || S && { id: S.uid } || {}).id, email: (d.user || S && { email: S.email } || {}).email } : null; S ? LS.set(SK, S) : LS.del(SK); return S; };
const call = async (path, o = {}) => {
  let r; try { r = await fetch(url + path, { ...o, headers: { apikey: key, 'Content-Type': 'application/json', ...o.headers } }); } catch { throw { code: 'unavailable', net: true }; }
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch { }
  if (!r.ok) throw { code: r.status >= 500 || r.status === 429 ? 'unavailable' : 'refused', status: r.status, ec: j && (j.error_code || j.code), msg: j && (j.msg || j.message) }; return j;
};
const token = async () => {
  if (!S) throw { code: 'revoked' }; if (Date.now() < S.exp - 60000) return S.at;
  /* one tab at a time renews the sign-in; two at once could make the server cancel both */
  const alone = f => navigator.locks ? navigator.locks.request('hisab-token', f) : f();
  refreshing = refreshing || alone(async () => {
    const latest = LS.get(SK); if (latest && latest.rt !== S.rt && Date.now() < latest.exp - 60000) { S = latest; return S.at; }        // another tab already renewed it
    try { return keep(await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: S.rt }) })).at; }
    catch (e) {
      /* signed out only when the server says this sign-in is over; any other failure is tried again later */
      if (e.code === 'refused' && /refresh_token|session_|user_not_found|user_banned|invalid_grant|validation_failed/.test(e.ec || '')) { keep(null); H.setU({}); throw e; }
      throw e.code === 'refused' ? { ...e, code: 'unavailable' } : e; }
  }).finally(() => refreshing = null);
  return refreshing;
};
const api = async (path, o = {}) => call(path, { ...o, headers: { ...o.headers, Authorization: 'Bearer ' + await token() } });
/* files live in the private folder named after the person */
const at = i => `/storage/v1/object/proofs/${S.uid}/${i}`;
const file = {
  put: async (i, blob) => { let r; try { r = await fetch(url + at(i), { method: 'POST', body: blob, headers: { apikey: key, Authorization: 'Bearer ' + await token(), 'Content-Type': blob.type, 'x-upsert': 'false' } }); } catch { throw { code: 'unavailable' }; } if (!r.ok) { const j = await r.json().catch(() => ({})); if (r.status === 409 || String(j.statusCode) === '409' || j.error === 'Duplicate') return; throw { code: 'refused', status: r.status, msg: j.message }; } },
  get: async i => { const r = await fetch(`${url}/storage/v1/object/authenticated/proofs/${S.uid}/${i}`, { headers: { apikey: key, Authorization: 'Bearer ' + await token() } }); if (!r.ok) throw { code: 'refused', status: r.status }; return r.blob(); },
  del: async i => { try { await api('/storage/v1/object/proofs', { method: 'DELETE', body: JSON.stringify({ prefixes: [`${S.uid}/${i}`] }) }); } catch (e) { if (e.code === 'unavailable') throw e; } },
};
const rpc = (fn, b) => api('/rest/v1/rpc/' + fn, { method: 'POST', body: JSON.stringify(b || {}) });

/* the same small interface the storage layer uses inside Claude */
const remote = uid => {
  const cache = {}; let last = '', tell = null, busy = false;
  const merge = (id, i) => { const c = cache[id] = { ...cache[id] }; for (const k in i) i[k] ? c[k] = i[k] : delete c[k]; };
  const pull = async () => { if (busy || document.hidden && last) return; busy = true; try { const rows = await api('/rest/v1/shards?select=id,data,updated_at&order=updated_at.asc&limit=1000' + (last ? '&updated_at=gt.' + encodeURIComponent(last) : '')); if (!Array.isArray(rows)) throw { code: 'unavailable' }; rows.forEach(r => { cache[r.id] = r.data; last = r.updated_at; }); const first = !tell.did; tell.did = true; if (rows.length || first) tell({ metadata: { fromCache: false }, empty: !Object.keys(cache).length, docs: Object.entries(cache).map(([id, d]) => ({ id, exists: true, data: () => ({ i: d }) })) }); } catch (e) { if (e.code === 'unavailable') setTimeout(pull, 15000); } busy = false; };
  return { uid, db: { collection: () => ({ doc: id => ({ update: async ({ i }) => { await rpc('merge_shard', { p_id: id, p_items: i }); merge(id, i); }, get: async () => ({ exists: true }), set: async ({ i }) => { await rpc('merge_shard', { p_id: id, p_items: i }); merge(id, i); } }),
    onSnapshot: f => { tell = f; pull(); setInterval(pull, 60000); addEventListener('visibilitychange', () => { if (!document.hidden) pull(); }); addEventListener('online', pull); } }) } };
};

/* phone notifications. The app works out the coming days' reminders and stores them as text;
   the server only sends the day's text at the chosen hour. */
const b64 = s => { const p = atob((s + '==='.slice((s.length + 3) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(p, c => c.charCodeAt(0)); };
const push = {
  can: () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
  on: async () => { if (!push.can() || Notification.permission !== 'granted') return false; const r = await navigator.serviceWorker.getRegistration(); return !!(r && await r.pushManager.getSubscription()); },
  enable: async () => {
    if (!push.can()) return H.toast('This browser cannot receive notifications. Open HISAB in Chrome.');
    if (await Notification.requestPermission() !== 'granted') return H.toast('Notifications are blocked for this site. Allow them in Chrome’s site settings.');
    try { const r = await navigator.serviceWorker.ready, pk = await rpc('push_key'); if (!pk) throw 0; const s = (await r.pushManager.getSubscription()) || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(pk) }), j = s.toJSON();
      await rpc('save_push', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth }); plan(true); H.toast('Notifications are on'); return true; } catch (e) { console.error(e); H.toast('Notifications could not be turned on. Check the internet and try again.'); }
  },
  disable: async () => { const r = await navigator.serviceWorker.getRegistration(), s = r && await r.pushManager.getSubscription(); if (s) { try { await api('/rest/v1/push_subs?endpoint=eq.' + encodeURIComponent(s.endpoint), { method: 'DELETE' }); } catch { } await s.unsubscribe(); } H.toast('Notifications are off'); },
  test: async () => { try { await api('/functions/v1/remind', { method: 'POST', body: JSON.stringify({ test: true, title: 'HISAB', body: H.tr('Notifications are on') }) }); H.toast('Test sent. It should arrive within a minute.'); } catch { H.toast('That did not work. Try again.'); } },
};
let pt, lastPlan = ''; const plan = now => { clearTimeout(pt); pt = setTimeout(async () => {
  const st = H.store.st; if (!S || st.demo || !st.ready || !(await push.on())) return; const base = H.M; if (!base) return;
  const daysOut = {}; for (let n = 0; n < 14; n++) { const d = H.addDays(base.today, n), l = H.model(st.S, d).notes().filter(x => !x.off && !x.key.startsWith('goal')).slice(0, 4).map(x => x.text), w = base.prefs.nudge && H.nudgeLine(d); if (w) l.push(w); if (l.length) daysOut[d] = l.join('\n'); }
  const p = { p_hour: +base.prefs.pushHour, p_days: daysOut, p_last: base.txs.length ? base.txs.reduce((a, x) => Math.max(a, x.c || 0), 0) : 0, p_nudge: base.prefs.nt.daily ? H.tr('You have not recorded anything today. Add it in a few seconds.') : '' }, k = JSON.stringify(p);
  if (k !== lastPlan) try { await rpc('save_plan', p); lastPlan = k; } catch { }
}, now ? 300 : 6000); };
H.store.sub(() => plan());

const msg = e => e.net ? 'No internet connection. Try again.' : e.status === 429 ? 'Too many tries. Wait a few minutes.' : { invalid_credentials: 'Wrong email or password', email_not_confirmed: 'Open the link in your email first, then sign in', user_already_exists: 'This email already has an account. Sign in instead.', weak_password: 'Use at least 8 characters' }[e.ec] || 'That did not work. Try again.';
const go = () => { H.remote = remote(S.uid); H.store.start(); H.setU({}); };
/* asks the phone not to throw away the sign-in and unsent entries when it runs low on space */
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
let recover = false;
const Login = () => {
  const [mode, setMode] = useState(recover ? 'new' : 'in'), [em, setEm] = useState(''), [pw, setPw] = useState(''), [err, setErr] = useState(''), [ok, setOk] = useState(''), [busy, setBusy] = useState(false), sw = m => { setMode(m); setErr(''); setOk(''); };
  const submit = async e => {
    e.preventDefault(); const email = em.trim().toLowerCase(); if (mode !== 'new' && !/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter your email'); if (mode !== 'forgot' && pw.length < 8) return setErr('Use at least 8 characters'); setBusy(true); setErr('');
    try {
      if (mode === 'in') { keep(await call('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password: pw }) })); go(); return; }
      if (mode === 'up') { const d = await call('/auth/v1/signup?redirect_to=' + encodeURIComponent(here), { method: 'POST', body: JSON.stringify({ email, password: pw }) }); if (d && d.access_token) { keep(d); go(); return; } if (d && d.identities && !d.identities.length) { setErr('This email already has an account. Sign in instead.'); } else setOk('Check your email. Open the link we sent to finish.'); }
      if (mode === 'forgot') { await call('/auth/v1/recover?redirect_to=' + encodeURIComponent(here), { method: 'POST', body: JSON.stringify({ email }) }); setOk('Check your email. Open the link we sent to finish.'); }
      if (mode === 'new') { await api('/auth/v1/user', { method: 'PUT', body: JSON.stringify({ password: pw }) }); recover = false; H.toast('Password changed'); go(); return; }
    } catch (x) { setErr(msg(x)); } setBusy(false);
  };
  const T = { in: 'Sign in', up: 'Create account', forgot: 'Send reset link', new: 'Save new password' };
  return html`<main class="login"><div class="lbox"><div class="logo"><i aria-hidden="true">হি</i>HISAB</div><h1>${T[mode] === 'Send reset link' ? 'Forgot password' : T[mode]}</h1><p class="mut">Your income, expenses and tuition fees in one place.</p><form onSubmit=${submit}>
    ${mode !== 'new' ? html`<${H.Field} label="Email"><input id="email" type="email" name="email" autoComplete="username" inputMode="email" value=${em} onChange=${e => setEm(e.target.value)} /><//>` : null}
    ${mode !== 'forgot' ? html`<${H.Field} label=${mode === 'new' ? 'New password' : 'Password'} hint=${mode === 'in' ? null : 'At least 8 characters'}><input id="pw" type="password" name="password" autoComplete=${mode === 'in' ? 'current-password' : 'new-password'} value=${pw} onChange=${e => setPw(e.target.value)} /><//>` : null}
    ${err ? html`<p class="err" role="alert">${err}</p>` : null}${ok ? html`<p class="good" role="status">${ok}</p>` : null}<button class="btn pri wide" type="submit" disabled=${busy}>${T[mode]}</button></form>
    ${mode !== 'new' ? html`<div class="lsw"><button type="button" class="link" onClick=${() => sw(mode === 'in' ? 'up' : 'in')}>${mode === 'in' ? 'I am new here' : 'I already have an account'}</button>${mode === 'in' ? html`<button type="button" class="link" onClick=${() => sw('forgot')}>Forgot password</button>` : null}</div>` : null}
    <button type="button" class="link lg-b" onClick=${() => { H.setLang(H.lang === 'bn' ? 'en' : 'bn'); H.setU({}); }}>${H.lang === 'bn' ? 'Use English' : 'বাংলায় দেখুন'}</button></div></main>`;
};
const leave = async () => { try { await push.disable(); await api('/auth/v1/logout', { method: 'POST' }); } catch { } const u = S && S.uid; keep(null); LS.del('hisab:uid'); LS.del(`hisab:${u}:mirror`); LS.del(`hisab:${u}:outbox`); await H.wipeFiles(); location.hash = ''; location.reload(); };
const Account = () => { const n = H.store.st.pending + H.filesWaiting; return html`<${H.Card} title="Email"><p>${say`Signed in as ${S.email || ''}`}</p><${H.Btn} icon="logout" onClick=${() => H.ask({ title: H.tr('Sign out?'), text: H.tr('Your records stay in your account. They are removed from this device.') + (n ? ' ' + say`${n} entries have not been uploaded yet and would be lost.` : ''), acts: [{ label: H.tr('Sign out'), bad: true, fn: leave }] })}>Sign out<//><//>`; };
const PushCard = ({ M, set }) => { const [on, setOn] = useState(null); useEffect(() => { push.on().then(setOn); }, []);
  return html`<${H.Card} title="Notifications on this phone"><${H.Toggle} on=${on} label="Send to this phone" sub="Sent once a day, even when HISAB is closed" onChange=${async v => { if (v) setOn(!!await push.enable()); else { await push.disable(); setOn(false); } }} />${on ? html`<${H.Field} label="Time"><${H.Select} value=${M.prefs.pushHour} onChange=${v => set({ pushHour: +v })} opts=${Array.from({ length: 17 }, (_, i) => i + 7).map(h => [h, H.dg(h % 12 || 12) + (h < 12 ? ' AM' : ' PM')])} /><//><${H.Toggle} on=${M.prefs.nt.daily} label="If I recorded nothing today" onChange=${v => set({ nt: { ...M.prefs.nt, daily: v } })} /><${H.Btn} icon="bell" onClick=${push.test}>Send a test<//>` : null}<//>`; };

/* links from confirmation and password emails arrive in the address */
const q = new URLSearchParams(location.hash.slice(1)); if (q.get('access_token')) { keep({ access_token: q.get('access_token'), refresh_token: q.get('refresh_token'), expires_in: +q.get('expires_in') }); recover = q.get('type') === 'recovery'; history.replaceState(null, '', here); }
H.auth = { file, ok: () => !!S && !recover, Login, Account, PushCard, ready: (async () => { if (S && !S.uid) try { const u = await api('/auth/v1/user'); S.uid = u.id; S.email = u.email; LS.set(SK, S); } catch { keep(null); } if (S && !recover) H.remote = remote(S.uid); })() };
/* updates: looked for on every opening and return; the page reloads itself, but never over an open form */
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker; let last = Date.now(), due = false;
  const swap = () => { if (H.U.sheets.some(s => s.k !== 'nudge') || H.U.ask) return setTimeout(swap, 1000); location.reload(); };
  sw.addEventListener('message', e => { if (e.data !== 'hisab-new') return; e.ports[0] && e.ports[0].postMessage(1); if (!due) { due = true; swap(); } });
  sw.register('sw.js', { updateViaCache: 'none' }).then(r => { const look = () => { if (!document.hidden && Date.now() - last > 60000) { last = Date.now(); r.update().catch(() => { }); } }; document.addEventListener('visibilitychange', look); setInterval(look, 600000); }).catch(() => { });
}
}
