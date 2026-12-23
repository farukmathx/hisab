/* Shared building blocks: navigation, sheets, inputs, rows and charts. */
const { useState, useEffect, useRef, useMemo, useLayoutEffect } = React;
{
const U = H.U = { mon: H.monOf(H.iso(new Date())), sheets: [], ask: null, toast: null, route: 'home', arg: '', filter: {}, tab: {} };
const subs = new Set(); let v = 0;
H.setU = p => { Object.assign(U, p); v++; subs.forEach(f => f()); };
H.subU = f => (subs.add(f), () => subs.delete(f)); H.verU = () => v;
H.go = (r, arg) => { const h = '#' + r + (arg ? '-' + arg : ''); if (location.hash === h) route(); else location.hash = h; };
const route = () => { const [r, ...a] = location.hash.slice(1).split('-'); H.setU({ route: r || 'home', arg: a.join('-'), sheets: [], ask: null }); scrollTo(0, 0); };
H.route = route; addEventListener('hashchange', route);
H.back = () => history.length > 1 ? history.back() : H.go('home');
/* the phone's Back button closes an open sheet instead of leaving the page */
const inSheet = () => { try { return !!(history.state && history.state.sheet); } catch { return false; } };
addEventListener('popstate', () => { if (U.sheets.length > 1 && !inSheet() && U.sheets[U.sheets.length - 1].k === 'help') { try { history.pushState({ sheet: 1 }, ''); } catch { } H.setU({ sheets: U.sheets.slice(0, -1) }); return; } if (U.sheets.length && !inSheet()) { H.draft = null; H.setU({ sheets: [], ask: null }); } });
const tidy = () => setTimeout(() => { if (!U.sheets.length && inSheet()) history.back(); }, 30);
H.open = (k, props) => (inSheet() || (() => { try { history.pushState({ sheet: 1 }, ''); } catch { } })(), 0) || H.setU({ sheets: [...U.sheets, { k, p: props || {}, n: H.id() }] });
H.close = () => { if ((U.sheets[U.sheets.length - 1] || {}).k !== 'help') H.draft = null; H.setU({ sheets: U.sheets.slice(0, -1) }); tidy(); };
H.ask = a => H.setU({ ask: a });
let tt; H.toast = (text, undo) => { clearTimeout(tt); H.setU({ toast: { text, undo } }); tt = setTimeout(() => H.setU({ toast: null }), undo ? 7000 : 3200); };
H.save = (changes, text, silent) => { const undo = H.store.put(changes); if (text) H.toast(text, silent ? null : () => { H.store.put(undo); H.toast('Undone'); }); };

/* form state that survives a page update while a sheet is open */
H.useForm = init => {
  const [f, set] = useState(() => { const d = H.restore; H.restore = null; return d || (typeof init === 'function' ? init() : init); });
  H.draft = f; const up = (k, x) => set(o => ({ ...o, ...(typeof k === 'object' ? k : { [k]: x }) })); return [f, up];
};

const Icon = H.Icon = ({ n, s = 20 }) => React.createElement('svg', { width: s, height: s, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, className: 'ic', dangerouslySetInnerHTML: { __html: H.ICONS[n] || H.ICONS.other } });
/* every icon has its own colour, the same everywhere in the app */
const HUE = { food: '#f58a3c', bread: '#e8a23a', burger: '#f2703d', pizza: '#ef6a4a', coffee: '#c98a4b', tea: '#3fb6a8', home: '#2bb58a', rent: '#e0a030', send: '#3f9df0', bolt: '#f0b429', flame: '#f0693f', water: '#38a9e8', wifi: '#5b8def', phone: '#e0558f', hammer: '#a08a6a', bus: '#4a90f0', bike: '#25b0a0', car: '#5a7ff0', train: '#7a6ff0', fuel: '#e05a5a', plane: '#38a9e8', shirt: '#e667a8', shoe: '#b98556', watch: '#8a94a8', bag: '#e667a8', care: '#b57af0', scissors: '#b57af0', edu: '#6b7cf5', book: '#6b7cf5', copy: '#6f9be0', print: '#7d8fb0', file: '#6f9be0', pen: '#5a9be8', health: '#ef5b6e', med: '#ef5b6e', gym: '#f07a45', fun: '#d765d9', tv: '#9a6ff0', game: '#8f6cf2', gift: '#f0608a', heart: '#ef5b7e', fin: '#8794ab', pig: '#22b8cf', other: '#8794ab', warn: '#f0a030', school: '#35b37e', cap: '#7c83f7', users: '#4f9cf0', wallet: '#2bb58a', cash: '#35b37e', bank: '#4f83f0', target: '#f0733f', repeat: '#d06ad8', hands: '#ef7a5a', chart: '#4a90f0', pie: '#f0608a', pulse: '#ef5b6e', gear: '#8794ab', tags: '#e0a030', cloud: '#38a9e8', down: '#2eb67d', up: '#ef6461', swap: '#5b8def', list: '#5b8def', search: '#8794ab', bell: '#f0a030', user: '#7c83f7', trend: '#2eb67d', habit: '#22b8a6', shield: '#2bb58a', flag: '#6cb545', calc: '#7c83f7', star: '#f0b429', cal: '#4f9cf0', brief: '#a0784f', family: '#2bb58a', baby: '#f08aa8', edit: '#8794ab' };
H.hue = n => HUE[n] || '#8794ab';
const ACCH = { cash: '#1f9d6b', bkash: '#d6246e', nagad: '#e8622c', rocket: '#8a3fa8', bank: '#2f6fe0' };
H.accHue = a => ACCH[a.id] || H.hue(a.icon);
H.Ico = ({ n, s = 20, c }) => html`<span class="ico" style=${{ '--c': c || H.hue(n) }}><${Icon} n=${n} s=${s} /></span>`;
H.Donut = ({ rows, total, label }) => { let a = 0; const R = 54, C = 2 * Math.PI * R, g = rows.length > 1 ? 2.5 : 0; return html`<div class="donut"><svg viewBox="0 0 140 140" role="img" aria-label=${label}><circle cx="70" cy="70" r="54" fill="none" stroke="var(--soft)" strokeWidth="20" />${rows.map(r => { const l = r.v / total * C, el = html`<circle key=${r.id} cx="70" cy="70" r="54" fill="none" stroke=${r.c} strokeWidth="20" strokeDasharray=${Math.max(.5, l - g) + ' ' + C} strokeDashoffset=${-a} transform="rotate(-90 70 70)" />`; a += l; return el; })}</svg><div><b>${H.money(total)}</b><span>${label}</span></div></div>`; };
H.Btn = ({ icon, kind = '', children, ...p }) => html`<button type="button" class="btn ${kind}" ...${p}>${icon && html`<${Icon} n=${icon} s=${18} />`}${children}</button>`;
H.IB = ({ icon, label, dot, ...p }) => html`<button type="button" class="ib" aria-label=${H.tr(label)} title=${H.tr(label)} ...${p}><${Icon} n=${icon} />${dot ? html`<i class="dot" />` : null}</button>`;
H.Field = ({ label, hint, err, children, wide }) => html`<label class="field ${wide && 'wide'}"><span>${label}</span>${children}${err ? html`<em class="err">${err}</em>` : hint ? html`<em>${hint}</em>` : null}</label>`;
H.Text = ({ value, onChange, area, ...p }) => area ? html`<textarea rows="2" value=${value || ''} onChange=${e => onChange(e.target.value)} ...${p}></textarea>` : html`<input type="text" value=${value ?? ''} onChange=${e => onChange(e.target.value)} ...${p} />`;
H.MoneyIn = ({ value, onChange, big, auto, ...p }) => { const r = useRef(); useEffect(() => { if (auto && r.current) r.current.focus({ preventScroll: true }); }, []);
  return html`<div class="money-in ${big && 'big'}"><b>${H.cur}</b><input ref=${r} type="text" inputMode="decimal" autoComplete="off" placeholder="0" value=${value ?? ''} onChange=${e => onChange(e.target.value)} ...${p} /></div>`; };
H.Select = ({ value, onChange, opts, none, ...p }) => html`<div class="sel"><select value=${value ?? ''} onChange=${e => onChange(e.target.value)} ...${p}>${none != null ? html`<option value="">${none}</option>` : null}${opts.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return html`<option key=${a} value=${a}>${b}</option>`; })}</select><${Icon} n="cdown" s=${18} /></div>`;
/* one tap for the days most often forgotten */
H.DayChips = ({ value, onChange }) => html`<div class="chips days" role="group" aria-label=${H.tr('Date')}>${[['Today', 0], ['Yesterday', -1], ['Day before yesterday', -2]].map(([n, k]) => { const d = H.addDays(H.iso(new Date()), k); return html`<button type="button" class="chip" key=${n} aria-pressed=${value === d} onClick=${() => onChange(d)}>${H.tr(n)}</button>`; })}</div>`;
/* a phone writes its own date box in the phone's own order, often month first; so the date is written here, day first, over the real box */
H.DateIn = ({ value, onChange, ...p }) => html`<span class="dt"><span class=${value ? '' : 'no'}>${value ? H.dg(value.split('-').reverse().join('/')) : H.tr('Day/Month/Year')}</span><${H.Icon} n="calendar" s=${18} /><input class="dti" type="date" value=${value || ''} onChange=${e => onChange(e.target.value)} onClick=${e => { try { e.target.showPicker(); } catch { } }} ...${p} /></span>`;
H.MonIn = ({ value, onChange, from, to }) => { const o = H.monsBetween(from, to).reverse().map(m => [m, H.monLong(m)]); if (value && !o.some(x => x[0] === value)) o.push([value, H.monLong(value)]); return html`<${H.Select} value=${value} onChange=${onChange} opts=${o} />`; };
H.Seg = ({ value, onChange, opts, label }) => html`<div class="seg" role="tablist" aria-label=${label}>${opts.map(([a, b]) => html`<button type="button" role="tab" key=${a} aria-selected=${value === a} onClick=${() => onChange(a)}>${H.tr(b)}</button>`)}</div>`;
H.Toggle = ({ on, onChange, label, sub }) => html`<label class="toggle"><span>${label}${sub ? html`<small>${sub}</small>` : null}</span><input type="checkbox" role="switch" checked=${!!on} onChange=${e => onChange(e.target.checked)} /><i /></label>`;
H.Bar = ({ p, tone = '' }) => html`<div class="bar ${tone}"><i style=${{ width: Math.min(100, Math.max(0, (p || 0) * 100)) + '%' }} /></div>`;
H.lvlTone = l => ['', 'warn', 'warn', 'bad'][l];
H.Empty = ({ icon, title, text, children }) => html`<div class="empty"><${Icon} n=${icon} s=${28} /><b>${title}</b>${text ? html`<p>${text}</p>` : null}${children}</div>`;
H.Tag = ({ s }) => html`<span class="tag ${({ Paid: 'good', Settled: 'good', Overdue: 'bad', 'Partially Paid': 'warn', 'Partly paid': 'warn' })[s] || ''}">${H.tr(s)}</span>`;
H.MonthPick = ({ value, onChange, max }) => html`<div class="mpick"><${H.IB} icon="left" label="Previous month" onClick=${() => onChange(H.addMon(value, -1))} /><label><b>${H.monLong(value)}</b><input type="month" aria-label="Choose month" value=${value} onChange=${e => /^\d{4}-\d\d$/.test(e.target.value) && onChange(e.target.value)} /></label><${H.IB} icon="right" label="Next month" disabled=${max && value >= max} onClick=${() => onChange(H.addMon(value, 1))} /></div>`;
H.Page = ({ title, sub, right, root, children }) => html`<header class="top">${root ? null : html`<${H.IB} icon="left" label="Back" onClick=${H.back} />`}<div class="tt"><h1>${title}</h1>${sub ? html`<p>${sub}</p>` : null}</div>${right}<${H.HelpBtn} k=${U.route} /></header><div class="page">${children}</div>`;
H.Card = ({ title, right, children, cls = '' }) => html`<section class="card ${cls}">${title ? html`<div class="ch"><h2>${title}</h2>${right}</div>` : null}${children}</section>`;
H.Link = ({ onClick, children }) => html`<button type="button" class="link" onClick=${onClick}>${children}</button>`;
H.Kv = ({ rows }) => html`<dl class="kv">${rows.filter(Boolean).map(([k, v, t]) => html`<div key=${k}><dt>${H.tr(k)}</dt><dd class=${t || ''}>${v}</dd></div>`)}</dl>`;
H.Stats = ({ rows }) => html`<div class=${"stats" + (rows.filter(Boolean).length === 4 ? " four" : "")}>${rows.filter(Boolean).map(([k, v, t]) => html`<div key=${k}><span>${H.tr(k)}</span><b class=${t || ''}>${v}</b></div>`)}</div>`;
H.Item = ({ note, icon, hue, title, sub, val, vsub, tone = '', onClick, right, dim }) => { const B = onClick ? 'button' : 'div';
  return React.createElement(B, { className: 'item' + (dim ? ' dim' : ''), onClick, ...(onClick ? { type: 'button' } : {}) }, icon ? html`<${H.Ico} n=${icon} c=${hue} />` : null,
    html`<span class="im"><b>${title}</b>${sub ? html`<small>${sub}</small>` : null}${note ? html`<small class="inote">${note}</small>` : null}</span>`, val != null || vsub ? html`<span class="iv"><b class=${tone}>${val}</b>${vsub ? html`<small>${vsub}</small>` : null}</span>` : null, right); };
H.Sheet = ({ title, onSave, saveLabel = 'Save', extra, busy, children, foot }) => {
  const [hk] = useState(() => H.helpKey((U.sheets[U.sheets.length - 1] || {}).k)), r = useRef(); useEffect(() => { const k = e => { if (e.key === 'Escape' && !U.ask) { e.stopImmediatePropagation(); H.close(); } }; addEventListener('keydown', k); const old = document.activeElement; if (r.current && !r.current.contains(document.activeElement)) r.current.focus({ preventScroll: true }); return () => { removeEventListener('keydown', k); old && old.focus && old.focus({ preventScroll: true }); }; }, []);
  return html`<div class="scrim" onMouseDown=${e => e.target === e.currentTarget && H.close()}><form class="sheet" role="dialog" aria-modal="true" aria-label=${title} tabIndex="-1" ref=${r} onSubmit=${e => { e.preventDefault(); onSave && onSave(); }}>
    <div class="sh"><h2>${H.tr(title)}</h2><${H.HelpBtn} k=${hk} /><${H.IB} icon="x" label="Close" onClick=${H.close} /></div><div class="sb">${children}</div>
    ${onSave || foot ? html`<div class="sf">${foot}${extra}${onSave ? html`<button class="btn pri" type="submit" disabled=${busy}>${H.tr(saveLabel)}</button>` : null}</div>` : null}</form></div>`;
};
H.Ask = ({ a }) => html`<div class="scrim mid" onMouseDown=${e => e.target === e.currentTarget && H.ask(null)}><div class="ask" role="alertdialog" aria-modal="true" aria-label=${a.title}><h2>${a.title}</h2><p>${a.text}</p><div>${a.acts.map((b, i) => html`<button type="button" key=${i} autoFocus=${i === a.acts.length - 1 && !b.bad} class="btn ${b.bad ? 'danger' : b.quiet ? '' : 'pri'}" onClick=${() => { H.ask(null); b.fn && b.fn(); }}>${b.label}</button>`)}<button type="button" class="btn" onClick=${() => H.ask(null)}>Cancel</button></div></div></div>`;

/* how any movement reads in a list */
H.txInfo = (M, x) => {
  const an = i => (M.acc[i] || {}).name || 'Account', c = M.cat[x.sub] || M.cat[x.cat] || {};
  switch (x.t) {
    case 'exp': return { title: x.desc || c.name || 'Expense', sub: [x.desc && c.name, an(x.acc)], icon: c.icon || 'other', v: '−' + H.num(x.amt), tone: '', type: 'Expense' };
    case 'inc': return { title: x.src || c.name || 'Income', sub: [x.src && c.name, an(x.acc)], icon: c.icon || 'wallet', v: '+' + H.num(x.amt), tone: 'good', type: 'Income' };
    case 'tui': return { title: (M.S.stu[x.stu] || {}).name || 'Student', sub: [(M.S.bat[x.bat] || {}).name, H.monShort(x.mon) + ' fee', an(x.acc)], icon: 'cap', v: '+' + H.num(x.amt), tone: 'good', type: 'Tuition payment' };
    case 'trf': return { title: say`${an(x.acc)} to ${an(x.to)}`, sub: ['Transfer', x.desc], icon: 'swap', v: H.num(x.amt), tone: 'mut', type: 'Transfer' };
    case 'sav': { const g = M.S.goal[x.goal]; return { title: g ? g.name : (M.cat[x.sub] || {}).name || 'General savings', sub: [x.dir === 'out' ? 'Taken from savings' : 'Saved', x.stay ? 'kept in ' + an(x.acc) : an(x.acc)], icon: 'pig', v: H.num(x.amt), tone: 'mut', type: x.dir === 'out' ? 'Savings withdrawal' : 'Savings' }; }
    case 'adj': return { title: 'Balance correction', sub: [an(x.acc), x.note], icon: 'edit', v: (x.amt < 0 ? '−' : '+') + H.num(x.amt), tone: 'mut', type: 'Balance correction' };
    case 'borrow': return { title: say`Borrowed from ${x.person}`, sub: [x.pre ? 'Before HISAB' : an(x.acc)], icon: 'hands', v: H.num(x.amt), tone: 'mut', type: 'Borrowed' };
    case 'lend': return { title: say`Lent to ${x.person}`, sub: [x.pre ? 'Before HISAB' : an(x.acc)], icon: 'hands', v: H.num(x.amt), tone: 'mut', type: 'Lent' };
    default: { const d = M.S.tx[x.debt] || {}; return { title: x.t === 'repay' ? say`Repaid ${d.person || ''}` : say`${d.person || ''} paid back`, sub: [an(x.acc)], icon: 'hands', v: H.num(x.amt), tone: 'mut', type: x.t === 'repay' ? 'Debt repayment' : 'Money received back' }; }
  }
};
/* a fee payment's note is private to the student's page, so lists leave it out */
H.TxRow = ({ M, x, date }) => { const i = H.txInfo(M, x); return html`<${H.Item} note=${!['tui', 'adj'].includes(x.t) && x.note} icon=${i.icon} title=${i.title} sub=${[date && H.date(x.date), ...i.sub, (x.files || []).length && H.tr('has proof')].filter(Boolean).join(' · ')} val=${i.v} tone=${i.tone} onClick=${() => H.open('txview', { id: x.id })} />`; };
H.TxDays = ({ M, list, step = 60 }) => {
  const [n, setN] = useState(step), g = []; list.slice(0, n).forEach(x => { const l = g[g.length - 1]; l && l.d === x.date ? l.x.push(x) : g.push({ d: x.date, x: [x] }); });
  const T = M.today, nm = d => d === T ? 'Today' : d === H.addDays(T, -1) ? 'Yesterday' : H.mk(d).toLocaleDateString(H.dict ? 'bn-BD' : 'en-GB', { weekday: 'long' });
  return html`<div>${g.map(q => { const e = q.x.reduce((s, x) => s + (x.t === 'exp' ? x.amt : 0), 0); return html`<div class="day" key=${q.d}><div class="dh"><span><b>${nm(q.d)}</b> ${H.date(q.d)}</span>${e ? html`<span>${H.money(e)} spent</span>` : null}</div>${q.x.map(x => html`<${H.TxRow} key=${x.id} M=${M} x=${x} />`)}</div>`; })}${list.length > n ? html`<${H.Btn} kind="wide" onClick=${() => setN(n + 100)}>Show more (${list.length - n})<//>` : null}</div>`;
};

/* charts: plain HTML bars, each value readable without hovering */
H.HBars = ({ rows, total, onPick, tone = '' }) => { const mx = Math.max(1, ...rows.map(r => r.v)); return html`<div class="hbars">${rows.map(r => React.createElement(onPick ? 'button' : 'div', { key: r.id, className: 'hb', ...(onPick ? { type: 'button', onClick: () => onPick(r) } : {}) }, html`<span>${r.name}</span>`, html`<b>${H.money(r.v)}</b>`, html`<i class="trk"><i class=${r.c ? '' : r.tone || tone} style=${{ width: r.v / mx * 100 + '%', ...(r.c ? { background: r.c } : {}) }} /></i>`, html`<small>${r.note ?? (total ? H.pct(r.v / total) : '')}</small>`))}</div>`; };
H.Cols = ({ data, series, sel, onSel }) => {
  const mx = Math.max(1, ...data.flatMap(d => series.map(s => d[s.k]))), i = sel ?? data.length - 1, d = data[i] || data[0];
  return html`<div class="cols"><div class="lg">${series.map(s => html`<span key=${s.k}><i class=${s.tone} />${H.tr(s.name)} <b>${H.money(d[s.k])}</b></span>`)}</div><div class="cg">${data.map((x, j) => html`<button type="button" key=${x.id} aria-pressed=${j === i} aria-label=${x.name + ': ' + series.map(s => s.name + ' ' + H.money(x[s.k])).join(', ')} onClick=${() => onSel && onSel(j)}><span>${series.map(s => html`<i key=${s.k} class=${s.tone} style=${{ height: Math.max(x[s.k] > 0 ? 2 : 0, x[s.k] / mx * 100) + '%' }} />`)}</span><em>${x.name}</em></button>`)}</div></div>`;
};
H.subName = (M, k) => { const c = M.cat[k]; return c ? c.name : 'Uncategorised'; };
H.copy = async (t, ok) => { try { await navigator.clipboard.writeText(t); H.toast(ok || 'Copied'); } catch { H.toast('Copying is blocked in this view'); } };
}
