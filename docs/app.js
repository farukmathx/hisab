/* App shell: picks the page, draws navigation, sheets, dialogs and the storage banner. */
{
const { Icon, Btn, Link } = H, U = H.U; let memo = {};
const getModel = () => { const s = H.store.st, S = s.demo || s.S, t = H.iso(new Date()), v = H.store.ver(); if (memo.v !== v || memo.t !== t) { const p = { ...H.PREFS, ...S.set.prefs }; H.cur = p.cur; H.setLang(p.lang); H.dateFmt = p.dateFmt; memo = { v, t, M: H.model(S, t) }; } return H.M = memo.M; };
class Guard extends React.Component { constructor(p) { super(p); this.state = {}; } static getDerivedStateFromError(e) { return { e }; } componentDidCatch(e) { console.error(e); } componentDidUpdate(p) { if (p.k !== this.props.k && this.state.e) this.setState({ e: null }); } render() { return this.state.e ? html`<div class="page"><${H.Empty} icon="warn" title="This page could not be shown" text="Your records are safe. Go back home and try again."><${Btn} kind="pri" onClick=${() => { this.setState({ e: null }); H.go('home'); }}>Home<//><//></div>` : this.props.children; } }
const Nav = ({ M }) => {
  const r = U.route, top = { home: 'home', transactions: 'transactions', tuition: 'tuition', batch: 'tuition', student: 'tuition' }[r] || 'more', B = ([i, n, k]) => html`<button type="button" key=${k} aria-current=${top === k ? 'page' : null} onClick=${() => H.go(k)}><${Icon} n=${i} s=${22} /><span>${H.tr(n)}</span></button>`;
  return html`<nav class="tabs" aria-label="Main">${B(['home', 'Home', 'home'])}${B(['list', 'Entries', 'transactions'])}<button type="button" class="plus" aria-label="Add" onClick=${() => H.open('add')}><${Icon} n="plus" s=${26} /></button>${B(['cap', 'Tuition', 'tuition'])}${B(['more', 'More', 'more'])}</nav>
  <aside class="side"><div class="logo"><i aria-hidden="true">হি</i>HISAB<small>Know Your Money. Control Your Future.</small></div><${Btn} kind="pri wide" icon="plus" onClick=${() => H.open('add')}>Add<//><nav aria-label="Sections">${H.NAV.map(([i, n, k]) => html`<button type="button" key=${k} aria-current=${r === k || (k === 'tuition' && top === k) ? 'page' : null} onClick=${() => H.go(k)}><${Icon} n=${i} />${H.tr(n)}</button>`)}</nav></aside>`;
};
const Banner = () => {
  const s = H.store.st;
  if (s.demo) return html`<div class="ban"><span><b>Sample data.</b> Invented figures, nothing here is saved.</span><${Btn} kind="sm" onClick=${() => { H.store.demo(false); H.go('home'); }}>Close and start mine<//></div>`;
  if (s.orphan) return html`<div class="ban"><span>${s.orphan} records were saved on this device before the cloud was reached.</span><${Btn} kind="sm" onClick=${() => H.store.adopt(true)}>Add them<//><${Btn} kind="sm" onClick=${() => H.store.adopt(false)}>Discard<//></div>`;
  if (s.err) return html`<div class="ban bad"><span>${s.err}</span><${Link} onClick=${() => H.go('backup')}>Backup<//></div>`;
  if (s.mode === 'offline') return html`<div class="ban"><span>Cloud not reached. ${s.pending ? say`${s.pending} ${s.pending === 1 ? 'entry is' : 'entries are'} kept on this device and will upload later.` : 'You can keep adding entries; they upload later.'}</span></div>`;
  if (s.mode === 'local') return html`<div class="ban"><span>Records are saved in this browser only.</span><${Link} onClick=${() => H.go('backup')}>Details<//></div>`;
  return null;
};
const App = () => {
  React.useSyncExternalStore(H.store.sub, H.store.ver); React.useSyncExternalStore(H.subU, H.verU);
  const s = H.store.st, M = getModel(), P = H.pages[U.route] || H.pages.home, home = P === H.pages.home;
  const th = M.prefs.theme; useEffect(() => { const d = document.documentElement; th === 'auto' ? delete d.dataset.skin : d.dataset.skin = th; }, [th]);
  useEffect(() => { document.body.style.overflow = U.sheets.length || U.ask ? 'hidden' : ''; });
  useEffect(() => { if (s.ready && (!H.auth || H.auth.ok())) H.nudgeStart(); });
  if (H.auth && !H.auth.ok()) return html`<${H.auth.Login} />${U.toast ? html`<div class="toast" role="status"><span>${U.toast.text}</span></div>` : null}`;
  if (!s.ready) return html`<div class="boot"><b>HISAB</b><p>${s.mode === 'slow' ? 'Your records are taking longer than usual to arrive. Check your internet connection; this page keeps trying.' : 'Opening your records'}</p></div>`;
  return html`<${Nav} M=${M} /><main class=${home ? 'is-home' : ''}><${Banner} /><${Guard} k=${location.hash}><${P} key=${U.route + U.arg} M=${M} arg=${U.arg} /><//></main>
    ${U.sheets.map(x => { const S = H.sheets[x.k]; return S ? html`<${Guard} key=${x.n} k=${x.n}><${S} M=${M} ...${x.p} /><//>` : null; })}
    ${U.ask ? html`<${H.Ask} a=${U.ask} />` : null}
    ${U.toast ? html`<div class=${"toast" + (U.sheets.length ? " hi" : "")} role="status"><span>${U.toast.text}</span>${U.toast.undo ? html`<button type="button" onClick=${() => { const f = U.toast.undo; H.setU({ toast: null }); f(); }}>Undo</button>` : null}</div>` : null}`;
};
const boot = d => {
  d = d || {}; H.route(); if (d.mon) U.mon = d.mon; if (d.demo) H.store.st.demo = H.sample(H.iso(new Date()));
  if (d.sheet && H.sheets[d.sheet.k] && d.draft) { H.restore = d.draft; H.setU({ sheets: [{ k: d.sheet.k, p: d.sheet.p, n: 'r' }] }); }
  ReactDOM.createRoot(document.getElementById('app')).render(html`<${App} />`); H.auth ? H.auth.ready.then(() => { H.setU({}); if (H.auth.ok()) H.store.start(); }) : H.store.start(); H.initFiles();
};
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => { const s = U.sheets[U.sheets.length - 1]; return { mon: U.mon, demo: !!H.store.st.demo, ...(s && H.draft ? { sheet: { k: s.k, p: JSON.parse(JSON.stringify(s.p)) }, draft: H.draft } : {}) }; });
hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data);
setInterval(() => { if (memo.t && memo.t !== H.iso(new Date())) H.setU({}); }, 60000);
}
