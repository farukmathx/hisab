/* Every add / edit sheet. H.sheets[name] is opened with H.open(name, props). */
H.sheets = {};
{
const { Sheet, Field, Text, MoneyIn, Select, DateIn, Seg, Toggle, Item, Icon, Btn, Kv, useForm } = H, S = H.sheets;
const show = p => p == null || p === '' ? '' : String(p / 100);
const accOpts = (M, keep) => M.accs.filter(a => !a.arch || a.id === keep).map(a => [a.id, `${a.name} · ${H.money((M.st[a.id] || {}).bal || 0)}`]);
const pmFor = (M, a) => H.PM_OF[a] || 'Other';
const lastAcc = M => { const x = M.txs.reduce((a, b) => ['exp', 'inc', 'tui'].includes(b.t) && (!a || (b.c || 0) > (a.c || 0)) ? b : a, null); const a = M.prefs.defAcc; return M.acc[a] && !M.acc[a].arch ? a : x ? x.acc : 'cash'; };
Object.assign(H, { pmFor, lastAcc });
const need = (v, what = 'an amount') => { const p = H.parse(v); return !(p > 0) ? say`Enter ${what} above zero` : ''; };
const MAXD = () => H.addDays(H.iso(new Date()), 366);

/* ---- which categories to offer first: used often and lately, then sensible defaults ---- */
const quick = M => {
  const n = {}, cut = H.addDays(M.today, -60);
  for (const x of M.txs) { if (x.date < cut) break; if (x.t === 'exp' && M.cat[x.sub] && !M.cat[x.sub].arch) n[x.sub] = (n[x.sub] || 0) + 1 + (x.date > H.addDays(M.today, -7) ? 1 : 0); }
  const top = Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 8);
  ['transport-rickshaw', 'food-tea', 'food-burger', 'food-naanroti', 'edu-photocopyphotostat', 'home-mobilerecharge', 'transport-bus', 'food-snacks'].forEach(i => top.length < 8 && !top.includes(i) && M.cat[i] && !M.cat[i].arch && top.push(i));
  return top;
};
/* a new category name, written right where it is needed */
const NewName = ({ M, type = 'exp', name = '', group, onDone, onClose }) => {
  const [n, setN] = useState(name), [g, setG] = useState(group || 'misc'), [err, setErr] = useState(''), inc = type === 'inc';
  const add = () => {
    const v = n.trim().slice(0, 40); if (!v) return setErr('Write the name');
    const same = M.cats.find(c => c.type === type && (inc ? !c.parent : c.parent) && [c.name, H.tr(c.name)].some(x => x.toLowerCase() === v.toLowerCase()) && (inc || !(M.cat[c.parent] || {}).arch));
    if (same && same.id === 'tuition') return setErr('This name is already used here');
    if (same) { if (same.arch) H.store.put([['cat', same.id, { ...same, arch: false }]]); return onDone(same.parent || same.id, same.parent ? same.id : ''); }
    const id = H.id(); H.store.put([['cat', id, { name: v, type, icon: inc ? 'wallet' : (M.cat[g] || {}).icon || 'star', ...(inc ? {} : { parent: g }), ne: false, ff: false }]]); H.toast(say`${v} added to the list`); inc ? onDone(id, '') : onDone(g, id);
  };
  return html`<div class="note newn"><${Field} label="New name"><${Text} autoFocus=${true} maxLength="40" value=${n} onChange=${v => { setN(v); setErr(''); }} placeholder=${H.tr(inc ? 'Book sales' : 'Shoe repair')} onKeyDown=${e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} /><//>
    ${inc ? null : html`<${Field} label="Which group?"><${Select} value=${g} onChange=${setG} opts=${M.parents('exp').filter(p => p.id !== 'save').map(p => [p.id, p.name])} /><//>`}
    ${err ? html`<p class="err" role="alert">${err}</p>` : null}<div class="btns"><${Btn} kind="pri" onClick=${add}>Add<//><${Btn} onClick=${onClose}>Cancel<//></div></div>`;
};
const CatPick = ({ M, onPick, onClose }) => {
  const [nw, setNw] = useState(false), [q, setQ] = useState(''), [op, setOp] = useState(''), k = q.trim().toLowerCase();
  const hit = k ? M.cats.filter(c => c.type === 'exp' && !c.arch && c.parent && !(M.cat[c.parent] || {}).arch && (c.name.toLowerCase().includes(k) || H.tr(c.name).includes(k) || M.catName(c.parent).toLowerCase().includes(k))) : null;
  const chip = c => html`<button type="button" class="chip" key=${c.id} onClick=${() => onPick(c.parent || c.id, c.parent ? c.id : '')}>${c.name}</button>`;
  return html`<div class="cpick"><div class="srch"><${Icon} n="search" s=${18} /><input type="search" placeholder="Search categories" value=${q} onChange=${e => setQ(e.target.value)} aria-label="Search categories" /><button type="button" class="link" onClick=${onClose}>Back</button></div>
    ${nw ? html`<${NewName} M=${M} name=${q.trim()} group=${op} onDone=${onPick} onClose=${() => setNw(false)} />` : html`<${Btn} kind="wide" icon="plus" onClick=${() => setNw(true)}>${q.trim() ? say`Add “${q.trim()}” as a new name` : H.tr('Write a new name')}<//>`}
    ${hit ? html`<div class="chips">${hit.map(chip)}${!hit.length ? html`<p class="mut">Nothing matches. Use the button above to add it.</p>` : null}</div>` : M.parents('exp').map(p => html`<div key=${p.id}><button type="button" class="item" aria-expanded=${op === p.id} onClick=${() => setOp(op === p.id ? '' : p.id)}><${H.Ico} n=${p.icon} /><span class="im"><b>${p.name}</b></span><${Icon} n=${op === p.id ? 'minus' : 'plus'} s=${18} /></button>${op === p.id ? html`<div class="chips in">${M.subs(p.id).map(chip)}${chip({ ...p, name: 'General ' + p.name })}</div>` : null}</div>`)}</div>`;
};

/* ---- income / expense / transfer ---- */
S.tx = ({ M, id, dup, t: t0, cat, sub: s0, acc, date: d0 }) => {
  const src = M.S.tx[id || dup], isNew = !id;
  const [f, up] = useForm(() => src ? { ...src, amt: show(src.amt), date: dup ? M.today : src.date } : { t: t0 || 'exp', amt: '', cat: cat || (t0 === 'inc' ? 'salary' : ''), sub: s0 || '', acc: acc || lastAcc(M), to: '', date: d0 || M.today });
  const [pick, setPick] = useState(false), [nn, setNn] = useState(false), [more, setMore] = useState(!!(src && src.desc)), [err, setErr] = useState(''), [stay, setStay] = useState(false), [files, setFiles] = useState(id && src.files || []), named = (p, s) => { up({ cat: p, sub: s }); setNn(false); setErr(''); };
  const c = M.cat[f.sub] || M.cat[f.cat], tab = f.t;
  const swap = t => { up({ t, cat: t === 'inc' ? 'salary' : '', sub: '' }); setNn(false); setErr(''); };
  const save = again => {
    const amt = H.parse(f.amt), e = need(f.amt) || (tab !== 'trf' && !f.cat ? 'Choose a category' : '') || (tab === 'trf' && !f.to ? 'Choose the account the money goes to' : '') || (tab === 'trf' && f.to === f.acc ? 'Choose two different accounts' : '') || (!f.date || f.date > MAXD() ? 'Choose a valid date' : '');
    if (e) return setErr(e);
    const base = { ...(id ? src : {}), t: tab, amt, acc: f.acc, date: f.date, desc: (f.desc || '').trim(), note: (f.note || '').trim(), pm: f.pm || pmFor(M, f.acc), files };
    let x = tab === 'trf' ? { ...base, to: f.to } : tab === 'inc' ? { ...base, cat: f.cat, src: (f.src || '').trim() } : { ...base, cat: f.cat, sub: f.sub };
    let msg = say`${H.money(amt)} ${tab === 'inc' ? 'income' : tab === 'trf' ? 'transfer' : c.name} saved`;
    if (tab === 'exp' && f.cat === 'save') { x = { t: 'sav', dir: 'in', amt, acc: f.acc, date: f.date, sub: f.sub, desc: base.desc, note: base.note, pm: base.pm, files, goal: '', ...(src && id ? { c: src.c } : {}), ...(stay ? { stay: true } : {}) }; msg = say`${H.money(amt)} added to savings`; }
    H.save([['tx', id || H.id(), x]], msg);
    if (again) { up({ amt: '', desc: '', note: '' }); setFiles([]); setErr(''); setMore(false); } else H.close();
  };
  if (pick) return html`<${Sheet} title="Category"><${CatPick} M=${M} onClose=${() => setPick(false)} onPick=${(p, s) => { up({ cat: p, sub: s }); setPick(false); setErr(''); }} /><//>`;
  const q = quick(M); if (f.sub && M.cat[f.sub] && !q.includes(f.sub)) q.unshift(f.sub);
  return html`<${Sheet} title=${id ? 'Edit entry' : 'Add entry'} onSave=${() => save()} extra=${isNew && tab === 'exp' ? html`<${Btn} onClick=${() => save(true)}>Save, add another<//>` : null}>
    ${isNew ? html`<${Seg} label="Type" value=${tab} onChange=${swap} opts=${[['exp', 'Expense'], ['inc', 'Income'], ['trf', 'Transfer']]} />` : null}
    <${MoneyIn} big auto=${true} aria-label="Amount" value=${f.amt} onChange=${v => up('amt', v)} />
    ${tab === 'exp' ? html`<div class="chips" role="group" aria-label="Category">${q.slice(0, 9).map(i => html`<button type="button" class="chip" key=${i} aria-pressed=${f.sub === i} onClick=${() => { up({ sub: i, cat: M.cat[i].parent }); setErr(''); }}><span class="ci" style=${{ color: H.hue(M.cat[i].icon) }}><${Icon} n=${M.cat[i].icon} s=${17} /></span>${M.cat[i].name}</button>`)}${f.cat && !f.sub ? html`<button type="button" class="chip" aria-pressed="true">${M.catName(f.cat)}</button>` : null}<button type="button" class="chip all" onClick=${() => setPick(true)}>All categories</button>${nn ? null : html`<button type="button" class="chip all new" onClick=${() => setNn(true)}><${Icon} n="plus" s=${17} />${H.tr('Write a new name')}</button>`}</div>${nn ? html`<${NewName} M=${M} group=${f.cat !== 'save' && f.cat} onDone=${named} onClose=${() => setNn(false)} />` : null}` : null}
    ${tab === 'exp' && f.cat === 'save' ? html`<div class="note"><p>This is recorded as savings, not as an expense. It leaves your spending money but still belongs to you.</p><${Toggle} on=${stay} onChange=${setStay} label="Keep it in the same account" sub="Only set it aside; the account balance stays the same" /></div>` : null}
    ${tab === 'inc' ? html`<div class="two"><${Field} label="Category"><${Select} value=${f.cat} onChange=${v => up('cat', v)} opts=${M.parents('inc').filter(c => c.id !== 'tuition' || f.cat === 'tuition').map(c => [c.id, c.name])} /><//><${Field} label="Source name"><${Text} value=${f.src} onChange=${v => up('src', v)} placeholder="School or person" /><//></div>${nn ? html`<${NewName} M=${M} type="inc" onDone=${named} onClose=${() => setNn(false)} />` : html`<button type="button" class="chip all new" onClick=${() => setNn(true)}><${Icon} n="plus" s=${17} />${H.tr('Write a new name')}</button>`}${isNew ? html`<p class="mut">Batch and student fees are recorded with <button type="button" class="link" onClick=${() => { H.close(); H.open('pay'); }}>Record tuition payment</button>, so they reach income once only.</p>` : null}` : null}
    <div class="two"><${Field} label=${tab === 'trf' ? 'From account' : tab === 'inc' ? 'Received in' : 'Paid from'}><${Select} value=${f.acc} onChange=${v => up({ acc: v, pm: '' })} opts=${accOpts(M, f.acc)} /><//>
    ${tab === 'trf' ? html`<${Field} label="To account"><${Select} none="Choose" value=${f.to} onChange=${v => up('to', v)} opts=${accOpts(M, f.to).filter(o => o[0] !== f.acc)} /><//>` : null}
    <${Field} label="Date"><${DateIn} value=${f.date} max=${MAXD()} onChange=${v => up('date', v)} /><//></div><${H.DayChips} value=${f.date} onChange=${v => up('date', v)} />
    <${Field} label="Notes"><${Text} area=${true} value=${f.note} onChange=${v => up('note', v)} placeholder=${H.tr(f.cat === 'charity' ? 'Whom, where' : 'Who was with you, where, what for')} /><//>
    ${more ? html`<div class="two">${tab !== 'trf' ? html`<${Field} label="Payment method"><${Select} value=${f.pm || pmFor(M, f.acc)} onChange=${v => up('pm', v)} opts=${H.PM} /><//>` : null}<${Field} label="Description"><${Text} value=${f.desc} onChange=${v => up('desc', v)} /><//></div>` : html`<button type="button" class="link" onClick=${() => setMore(true)}>Add description or method</button>`}
    <${H.FilePick} value=${files} onChange=${setFiles} />
    ${err ? html`<p class="err" role="alert">${err}</p>` : null}<//>`;
};

/* ---- one entry, with its actions ---- */
/* the note of one entry, read and written without opening the whole form; a split payment shares its note */
const NoteBox = ({ M, x }) => {
  const [v, setV] = useState(null), save = () => { const n = v.trim(); H.save((x.g ? M.txs.filter(y => y.g === x.g) : [x]).map(y => ['tx', y.id, { ...y, note: n }]), n ? 'Note saved' : 'Note removed'); setV(null); };
  if (v == null) return html`<button type="button" class="note nbox" onClick=${() => setV(x.note || '')}><span><b>${H.tr('Notes')}</b><${Icon} n=${x.note ? 'edit' : 'plus'} s=${17} /></span>${x.note ? html`<p>${x.note}</p>` : html`<p class="mut">${H.tr('Tap to write a note')}</p>`}</button>`;
  return html`<div class="note newn"><${Field} label="Notes"><${Text} area=${true} autoFocus=${true} value=${v} onChange=${setV} placeholder=${H.tr('Who was with you, where, what for')} /><//><div class="btns"><${Btn} kind="pri" onClick=${save}>Save<//><${Btn} onClick=${() => setV(null)}>Cancel<//></div></div>`;
};
S.txview = ({ M, id }) => {
  const x = M.S.tx[id]; if (!x) return null; const i = H.txInfo(M, x), isDebt = x.t === 'borrow' || x.t === 'lend';
  const kids = isDebt ? M.txs.filter(y => y.debt === id) : [];
  const edit = () => { H.close(); H.open(x.t === 'tui' ? 'pay' : x.t === 'sav' ? 'sav' : isDebt ? 'debt' : x.t === 'repay' || x.t === 'back' ? 'repay' : 'tx', { id }); };
  const del = () => H.ask({ title: 'Delete this entry?', text: x.t === 'tui' ? say`The payment is removed from ${i.title}’s record, from income and from the account balance.` : kids.length ? say`Its ${kids.length} repayment ${kids.length === 1 ? 'entry is' : 'entries are'} deleted with it, and account balances are put back.` : 'Balances and totals are put back as if it had not happened.', acts: [{ label: 'Delete', bad: true, fn: () => { H.close(); H.save([['tx', id, null], ...kids.map(k => ['tx', k.id, null])], 'Entry deleted'); } }] });
  const an = a => (M.acc[a] || {}).name;
  return html`<${Sheet} title=${i.type} foot=${html`<${Btn} kind="danger" icon="trash" onClick=${del}>Delete<//>${['exp', 'inc', 'trf'].includes(x.t) ? html`<${Btn} icon="copy" onClick=${() => { H.close(); H.open('tx', { dup: id, t: x.t }); }}>Duplicate<//>` : null}${x.t !== 'adj' ? html`<${Btn} kind="pri" icon="edit" onClick=${edit}>Edit<//>` : null}`}>
    <div class="fig"><b class=${i.tone}>${H.money(x.amt)}</b><span>${i.title}</span></div>
    <${Kv} rows=${[['Date', H.date(x.date)], x.cat && x.t !== 'tui' && ['Category', M.catName(x.cat)], x.sub && ['Subcategory', M.catName(x.sub)], x.t === 'tui' && ['Batch', (M.S.bat[x.bat] || {}).name], x.t === 'tui' && ['Billing month', H.monLong(x.mon)], x.to ? ['From', an(x.acc)] : !x.pre && ['Account', an(x.acc)], x.to && ['To', an(x.to)], x.pm && x.t !== 'trf' && ['Payment method', x.pm], x.due && ['Due date', H.date(x.due)], x.rec && ['Posted from', 'Recurring entry'], x.desc && ['Description', x.desc]]} />
    <${NoteBox} M=${M} x=${x} />
    <${H.EntryProof} M=${M} x=${x} />
    ${x.t === 'tui' ? html`<${Btn} kind="wide" icon="file" onClick=${() => { H.close(); H.open('receipt', { id }); }}>Receipt<//><${Btn} kind="wide" icon="user" onClick=${() => { H.close(); H.go('student', x.stu); }}>Open student<//>` : null}<//>`;
};

/* ---- tuition payment: one record = the payment + the income entry ---- */
S.pay = ({ M, id, mem: m0, mon: k0 }) => {
  const src = M.S.tx[id];
  const [f, up] = useForm(() => { const m = M.S.mem[src ? src.mem : m0]; const i = m && !src && k0 ? M.invoice(m, k0) : null;
    return { bat: m ? m.bat : '', mem: m ? m.id : '', mon: src ? src.mon : k0 || '', amt: src ? show(src.amt) : i && i.due ? show(i.due) : '', date: src ? src.date : M.today, acc: src ? src.acc : lastAcc(M), pm: src ? src.pm : '', note: src ? src.note : '' }; });
  const [files, setFiles] = useState(src && src.files || []), [err, setErr] = useState(''), bats = M.bats.filter(b => M.mems.some(m => m.bat === b.id) && (!b.arch || b.id === f.bat));
  const mem = M.S.mem[f.mem], paidX = src && src.mem === f.mem && src.mon === f.mon ? src.amt : 0;
  const inv = mem && f.mon ? M.invoice(mem, f.mon) : null;
  const canPay = inv ? Math.max(0, inv.fee - (inv.paid - paidX)) : 0;
  /* money for several months at once goes to this month first, then the oldest due */
  const tot = mem ? M.memInvs(mem).reduce((a, i) => a + i.due, 0) + (paidX && f.mon <= M.mon ? paidX : 0) : 0, amtN = H.parse(f.amt || '0') || 0;
  const plan = !id && inv && amtN > canPay ? (() => { let r = amtN; const l = []; const take = (mon, d) => { const a = Math.min(r, d); if (a > 0) { l.push([mon, a]); r -= a; } }; take(f.mon, canPay); M.memInvs(mem).filter(i => i.due && i.mon !== f.mon).forEach(i => take(i.mon, i.due)); return { l, over: r }; })() : null;
  const autoNote = () => { const left = Math.max(0, tot - (f.mon > M.mon && !plan ? 0 : amtN)), t = say`${H.date(f.date)}: gave ${H.money(amtN)}, ${left ? say`${H.money(left)} still due` : H.tr('nothing due')}.`; up('note', [(f.note || '').trim(), t].filter(Boolean).join('\n')); };
  const pickMem = v => { const m = M.S.mem[v]; if (!m) return up({ mem: '', mon: '', amt: '' }); const u = M.memInvs(m).find(i => i.due > 0); const mon = u ? u.mon : M.mon; const i = M.invoice(m, mon); up({ mem: v, bat: m.bat, mon, amt: i && i.due ? show(i.due) : '' }); setErr(''); };
  const mons = mem ? [...new Set([...M.memMonths(mem), ...[0, 1, 2, 3].map(n => H.addMon(M.mon, n)).filter(m => H.inSpan(mem, m)), f.mon])].filter(Boolean).sort().reverse() : [];
  const save = () => {
    const amt = H.parse(f.amt), e = !mem ? 'Choose a batch and a student' : !f.mon ? 'Choose the billing month' : need(f.amt) || (!inv ? 'This student was not in the batch that month' : amt > canPay && !(plan && !plan.over) ? plan && plan.over && tot ? say`${H.money(tot)} is due in all. For an advance, choose the coming month.` : say`Only ${H.money(canPay)} is due for ${H.monLong(f.mon)}. Record the rest under another month.` : !f.date ? 'Choose the payment date' : '');
    if (e) return setErr(e);
    const g = plan ? H.id() : null, nid = id || H.id(), go = () => { H.save((plan ? plan.l : [[f.mon, amt]]).map(([mon, amt], n) => ['tx', n ? H.id() : nid, { ...(src || {}), ...(g ? { g } : {}), t: 'tui', amt, mem: mem.id, stu: mem.stu, bat: mem.bat, mon, date: f.date, acc: f.acc, pm: f.pm || pmFor(M, f.acc), note: (f.note || '').trim(), files }]), say`${H.money(amt)} from ${M.S.stu[mem.stu].name} saved`); H.close(); if (!id && M.prefs.rcpt) H.open('receipt', { id: nid }); };
    const same = !id && inv.pays.find(p => p.amt === amt && p.date === f.date);
    same ? H.ask({ title: 'Record it again?', text: say`${H.money(amt)} from ${M.S.stu[mem.stu].name} for ${H.monLong(f.mon)} is already recorded on this date.`, acts: [{ label: 'Yes, it is a second payment', fn: go }] }) : go();
  };
  if (!bats.length) return html`<${Sheet} title="Record tuition payment"><${H.Empty} icon="cap" title="No students yet" text="Create a batch and add students first. Their monthly fees will then appear here."><${Btn} kind="pri" onClick=${() => { H.close(); H.go('tuition'); }}>Go to Tuition<//><//><//>`;
  const list = M.mems.filter(m => m.bat === f.bat && (H.isOpen(m) || m.id === f.mem || M.memInvs(m).some(i => i.due))).map(m => { const i = M.invoice(m, M.mon); return [m.id, M.S.stu[m.stu].name + (i ? i.due ? say` · ${H.money(i.due)} due` : ' · paid' : ' · left')]; }).sort((a, b) => a[1].localeCompare(b[1]));
  return html`<${Sheet} title=${id ? 'Edit tuition payment' : 'Record tuition payment'} onSave=${save} saveLabel="Save payment">
    <div class="two"><${Field} label="Batch"><${Select} none="Choose batch" value=${f.bat} onChange=${v => up({ bat: v, mem: '', mon: '', amt: '' })} opts=${bats.map(b => [b.id, b.name])} /><//><${Field} label="Student"><${Select} none="Choose student" value=${f.mem} onChange=${pickMem} opts=${list} disabled=${!f.bat} /><//></div>
    ${mem ? html`<${Field} label="Billing month"><${Select} value=${f.mon} onChange=${v => { const i = M.invoice(mem, v); up({ mon: v, amt: i && i.due ? show(i.due) : '' }); setErr(''); }} opts=${mons.map(m => { const i = M.invoice(mem, m); return [m, H.monLong(m) + (i ? i.due ? say` · ${H.money(i.due)} due` : ' · paid' : '')]; })} /><//>` : null}
    ${inv ? html`<${H.Stats} rows=${[['Monthly fee', H.money(inv.fee)], ['Already paid', H.money(inv.paid - paidX)], ['Due now', H.money(canPay), canPay ? 'warn' : 'good'], tot > canPay && ['Due in all months', H.money(tot), 'bad']]} />` : null}
    <${MoneyIn} big aria-label="Amount received" value=${f.amt} onChange=${v => { up('amt', v); setErr(''); }} />
    ${plan && !plan.over ? html`<div class="note"><b>${H.tr('It will be shared between these months')}</b>${plan.l.map(([m, a]) => html`<p class="ncap" key=${m}><span>${H.monLong(m)}</span><span>${H.money(a)}</span></p>`)}</div>` : null}
    <div class="two"><${Field} label="Received in"><${Select} value=${f.acc} onChange=${v => up({ acc: v, pm: '' })} opts=${accOpts(M, f.acc)} /><//><${Field} label="Payment method"><${Select} value=${f.pm || pmFor(M, f.acc)} onChange=${v => up('pm', v)} opts=${H.PM} /><//><${Field} label="Payment date"><${DateIn} value=${f.date} max=${MAXD()} onChange=${v => up('date', v)} /><//></div><${H.DayChips} value=${f.date} onChange=${v => up('date', v)} />
    <${Field} label="Notes" hint="Seen only when you open the student, and in the student’s PDF"><${Text} area=${true} value=${f.note} onChange=${v => up('note', v)} /><//>${mem && amtN ? html`<${Btn} kind="sm" icon="pen" onClick=${autoNote}>Write the note for me<//>` : null}
    <${H.FilePick} value=${files} onChange=${setFiles} />
    ${err ? html`<p class="err" role="alert">${err}</p>` : null}<//>`;
};

/* ---- batches, students, memberships ---- */
const TYPES = ['Group batch', 'Special batch', 'Home tuition', 'Online'];
S.batch = ({ M, id }) => {
  const b = M.S.bat[id]; const [f, up] = useForm(() => b ? { ...b, fee: show(b.fee) } : { name: '', cls: '', subj: 'Mathematics', type: TYPES[0], start: M.today, fee: '' }); const [err, setErr] = useState('');
  const save = () => { const n = f.name.trim(), fee = H.parse(f.fee || '0'); if (!n) return setErr('Give the batch a name'); if (M.bats.some(x => x.id !== id && !x.arch && x.name.toLowerCase() === n.toLowerCase())) return setErr('Another active batch already has this name'); if (isNaN(fee)) return setErr('Enter the monthly fee as a number');
    const k = id || H.id(); H.save([['bat', k, { ...f, name: n, fee }]], id ? 'Batch saved' : 'Batch created'); H.close(); if (!id) H.go('batch', k); };
  return html`<${Sheet} title=${id ? 'Edit batch' : 'New batch'} onSave=${save}><div class="two">
    <${Field} label="Batch name" wide=${true}><${Text} value=${f.name} onChange=${v => up('name', v)} placeholder="Class 8 Mathematics Batch" /><//>
    <${Field} label="Default monthly fee" hint=${id ? 'Used for new students. Current students keep their own fee.' : null}><${MoneyIn} value=${f.fee} onChange=${v => up('fee', v)} /><//>
    <${Field} label="Class"><${Text} value=${f.cls} onChange=${v => up('cls', v)} placeholder="8" /><//><${Field} label="Subject"><${Text} value=${f.subj} onChange=${v => up('subj', v)} /><//>
    <${Field} label="Type"><${Select} value=${f.type} onChange=${v => up('type', v)} opts=${TYPES} /><//><${Field} label="Starting date"><${DateIn} value=${f.start} onChange=${v => up('start', v)} /><//>
    <${Field} label="Schedule"><${Text} value=${f.sched} onChange=${v => up('sched', v)} placeholder="Sat, Mon, Wed 4 pm" /><//><${Field} label="Location"><${Text} value=${f.loc} onChange=${v => up('loc', v)} /><//><${Field} label="Batch code (optional)"><${Text} value=${f.code} onChange=${v => up('code', v)} /><//>
    <${Field} label="Description" wide=${true}><${Text} area=${true} value=${f.desc} onChange=${v => up('desc', v)} /><//></div>${err ? html`<p class="err" role="alert">${err}</p>` : null}<//>`;
};
const memFields = (M, f, up) => html`<div class="two"><${Field} label="Monthly fee"><${MoneyIn} value=${f.fee} onChange=${v => up('fee', v)} /><//><${Field} label="Joining date" hint="Fees start from this month"><${DateIn} value=${f.join} onChange=${v => up('join', v)} /><//><${Field} label="Fee due on day" hint="Of every month"><${Select} value=${f.dueDay} onChange=${v => up('dueDay', v)} opts=${Array.from({ length: 31 }, (_, i) => String(i + 1))} /><//></div>`;
const newMem = (f, stu, bat) => { const from = H.monOf(f.join); return { stu, bat, dueDay: +f.dueDay, join: f.join, fees: [{ from, fee: H.parse(f.fee || '0') }], spans: [{ from, to: null }] }; };
S.student = ({ M, id, bat }) => {
  const s = M.S.stu[id], b0 = M.S.bat[bat]; const blank = b => ({ name: '', school: '', guard: '', phone: '', note: '', cls: (M.S.bat[b] || {}).cls || '', subj: (M.S.bat[b] || {}).subj || '', bat: b || '', fee: show((M.S.bat[b] || {}).fee), join: M.today, dueDay: String(M.prefs.dueDay) });
  const [f, up] = useForm(() => s ? { ...s } : blank(bat || '')), [how, setHow] = useState('new'), [pick, setPick] = useState(''), [err, setErr] = useState('');
  const others = bat ? M.stus.filter(x => !x.arch && !M.mems.some(m => m.stu === x.id && m.bat === bat)) : [];
  const setBat = v => { const b = M.S.bat[v] || {}; up({ bat: v, fee: show(b.fee), cls: f.cls || b.cls || '', subj: f.subj || b.subj || '' }); };
  const save = again => {
    const n = f.name.trim();
    if (id) { if (!n) return setErr('Enter the student’s name'); H.save([['stu', id, { ...f, name: n }]], 'Student saved'); return H.close(); }
    if (how === 'new' && !n) return setErr('Enter the student’s name'); if (how === 'old' && !pick) return setErr('Choose a student'); if (!f.bat) return setErr('Choose a batch'); if (isNaN(H.parse(f.fee || '0'))) return setErr('Enter the monthly fee as a number'); if (!f.join) return setErr('Choose the joining date');
    const go = () => {
      const k = how === 'old' ? pick : H.id(), ch = [];
      if (how === 'new') ch.push(['stu', k, { name: n, cls: f.cls, subj: f.subj, school: f.school, guard: f.guard, phone: f.phone, wa: f.wa || '', note: f.note }]);
      ch.push(['mem', H.id(), newMem(f, k, f.bat)]); H.save(ch, say`${how === 'old' ? M.S.stu[pick].name : n} added`);
      if (again) { up({ ...blank(f.bat), fee: f.fee, join: f.join, dueDay: f.dueDay }); setPick(''); setErr(''); } else H.close();
    };
    const twin = how === 'new' && M.stus.find(x => x.name.toLowerCase() === n.toLowerCase());
    twin ? H.ask({ title: 'Is this the same student?', text: say`${twin.name}${twin.cls ? ' (Class ' + twin.cls + ')' : ''} is already in HISAB. If it is the same person, choose “Existing student” so both batches stay on one profile.`, acts: [{ label: 'No, a different student', fn: go }] }) : go();
  };
  return html`<${Sheet} title=${id ? 'Edit student' : 'Add student'} onSave=${() => save()} extra=${!id ? html`<${Btn} onClick=${() => save(true)}>Save, add another<//>` : null}>
    ${!id && others.length ? html`<${Seg} label="Student" value=${how} onChange=${v => { setHow(v); setErr(''); }} opts=${[['new', 'New student'], ['old', 'Existing student']]} />` : null}
    ${how === 'old' ? html`<${Field} label="Student"><${Select} none="Choose student" value=${pick} onChange=${setPick} opts=${others.map(x => [x.id, x.name + (x.cls ? ' · Class ' + x.cls : '')])} /><//>` : html`<${Field} label="Student name"><${Text} value=${f.name} onChange=${v => up('name', v)} autoFocus=${!id} /><//>`}
    ${!id ? html`${!b0 ? html`<${Field} label="Batch"><${Select} none="Choose batch" value=${f.bat} onChange=${setBat} opts=${M.bats.filter(b => !b.arch).map(b => [b.id, b.name])} /><//>` : null}${memFields(M, f, up)}` : null}
    ${how === 'new' ? html`<div class="two"><${Field} label="Class"><${Text} value=${f.cls} onChange=${v => up('cls', v)} /><//><${Field} label="Subject"><${Text} value=${f.subj} onChange=${v => up('subj', v)} /><//><${Field} label="School (optional)"><${Text} value=${f.school} onChange=${v => up('school', v)} /><//><${Field} label="Guardian (optional)"><${Text} value=${f.guard} onChange=${v => up('guard', v)} /><//><${Field} label="Mobile number for SMS"><${Text} value=${f.phone} onChange=${v => up('phone', v)} inputMode="tel" /><//><${Field} label="WhatsApp number" hint="Leave empty if it is the same"><${Text} value=${f.wa} onChange=${v => up('wa', v)} inputMode="tel" /><//><${Field} label="Notes" wide=${true}><${Text} area=${true} value=${f.note} onChange=${v => up('note', v)} /><//></div>` : null}
    ${err ? html`<p class="err" role="alert">${err}</p>` : null}<//>`;
};
/* the whole batch on one screen: names and fees */
const blankRows = n => Array.from({ length: n }, () => ({ k: H.id(), name: '', fee: '' }));
S.roster = ({ M, bat }) => {
  const b = M.S.bat[bat], [name, setName] = useState(b.name), [fee, setFee] = useState(b.fee ? show(b.fee) : ''), [from, setFrom] = useState(M.mon), [jn, setJn] = useState(M.today), [err, setErr] = useState('');
  const [R, setR] = useState(() => { const old = M.mems.filter(m => m.bat === bat && H.isOpen(m)).map(m => ({ k: m.id, m, name: M.S.stu[m.stu].name, fee: show(H.feeAt(m, M.mon)) })).sort((x, y) => x.name.localeCompare(y.name)); return [...old, ...blankRows(Math.max(10 - old.length, 3))]; });
  const set = (k, p) => setR(R.map(r => r.k === k ? { ...r, ...p } : r));
  const save = () => {
    const n = name.trim(), bf = H.parse(fee || '0'), ch = []; if (!n) return setErr('Give the batch a name'); if (isNaN(bf)) return setErr('Enter the monthly fee as a number');
    if (M.bats.some(x => x.id !== bat && !x.arch && x.name.toLowerCase() === n.toLowerCase())) return setErr('Another active batch already has this name');
    if (R.some(r => (r.name.trim() || r.m) && isNaN(H.parse(r.fee || '0')))) return setErr('Enter the monthly fee as a number');
    const lost = R.find(r => r.m && !r.name.trim() && M.txs.some(x => x.t === 'tui' && x.mem === r.m.id)); if (lost) return setErr(say`${M.S.stu[lost.m.stu].name} has paid fees, so the name cannot be cleared. Archive the student instead.`);
    if (n !== b.name || bf !== (b.fee || 0)) ch.push(['bat', bat, { ...b, name: n, fee: bf }]);
    const put = same => {
      for (const r of R) {
        const t = r.name.trim(), f = r.fee === '' ? bf : H.parse(r.fee);
        if (r.m) {
          const s = M.S.stu[r.m.stu];
          if (!t) { ch.push(['mem', r.m.id, null]); if (!M.mems.some(m => m.stu === s.id && m.id !== r.m.id)) ch.push(['stu', s.id, null]); continue; }
          if (t !== s.name) ch.push(['stu', s.id, { ...s, name: t }]);
          if (f !== H.feeAt(r.m, M.mon)) ch.push(['mem', r.m.id, { ...r.m, fees: H.setFee(r.m.fees, r.m.fees[0].from > M.mon ? r.m.fees[0].from : M.mon, f) }]);
        } else if (t) {
          const old = same && twin(t), k = old ? old.id : H.id(); if (!old) ch.push(['stu', k, { name: t, cls: b.cls || '', subj: b.subj || '' }]);
          ch.push(['mem', H.id(), { stu: k, bat, dueDay: +M.prefs.dueDay, join: jn || M.today, fees: [{ from, fee: f }], spans: [{ from, to: null }] }]);
        }
      }
      if (ch.length) H.save(ch, 'List saved'); H.close();
    };
    const twin = t => M.stus.find(x => !x.arch && x.name.toLowerCase() === t.toLowerCase() && !M.mems.some(m => m.stu === x.id && m.bat === bat)), tw = R.filter(r => !r.m && r.name.trim() && twin(r.name.trim())).map(r => r.name.trim());
    tw.length ? H.ask({ title: 'Is this the same student?', text: say`Already in another batch: ${tw.join(', ')}.`, acts: [{ label: 'Yes, the same student', fn: () => put(true) }, { label: 'No, a different student', quiet: true, fn: () => put(false) }] }) : put(false);
  };
  return html`<${Sheet} title="Names and fees" onSave=${save} extra=${html`<${Btn} icon="plus" onClick=${() => setR([...R, ...blankRows(10)])}>10 more rows<//>`}><div class="two"><${Field} label="Batch name"><${Text} value=${name} onChange=${setName} /><//><${Field} label="Fee for everyone"><${MoneyIn} value=${fee} onChange=${setFee} /><//><${Field} label="New names joined on" hint="Change one student’s date from their page"><${DateIn} value=${jn} onChange=${setJn} /><//><${Field} label="First month to charge new names"><${H.MonIn} value=${from} onChange=${setFrom} from=${H.addMon(M.mon, -6)} to=${H.addMon(M.mon, 1)} /><//></div>
    <p class="mut">Write one name on each line. Leave the fee empty if it is the same for everyone. Empty lines are not saved.</p>
    <div class="rost">${R.map((r, i) => html`<div key=${r.k}><b>${H.dg(i + 1)}</b><${Text} aria-label="Student name" value=${r.name} onChange=${v => set(r.k, { name: v })} placeholder="Student name" /><${MoneyIn} aria-label="Monthly fee" value=${r.fee} onChange=${v => set(r.k, { fee: v })} placeholder=${fee || '0'} /></div>`)}</div>${err ? html`<p class="err" role="alert">${err}</p>` : null}<//>`;
};
H.starter = M => H.save(['Batch 1', 'Batch 2', 'Batch 3', 'Home tuition'].map(n => ['bat', H.id(), { name: H.tr(n), cls: '', subj: 'Mathematics', type: n === 'Home tuition' ? 'Home tuition' : 'Group batch', start: M.today, fee: 0 }]), 'Ready. Open a batch and write the names.');
S.joinbatch = ({ M, stu }) => {
  const free = M.bats.filter(b => !b.arch && !M.mems.some(m => m.stu === stu && m.bat === b.id));
  const [f, up] = useForm(() => ({ bat: '', fee: '', join: M.today, dueDay: String(M.prefs.dueDay) })), [err, setErr] = useState('');
  if (!free.length) return html`<${Sheet} title="Add to a batch"><${H.Empty} icon="users" title="No other active batch" text="This student is already linked to every active batch." /><//>`;
  return html`<${Sheet} title="Add to a batch" onSave=${() => { if (!f.bat) return setErr('Choose a batch'); if (isNaN(H.parse(f.fee || '0')) || !f.join) return setErr('Check the fee and the joining date'); H.save([['mem', H.id(), newMem(f, stu, f.bat)]], 'Added to the batch'); H.close(); }}>
    <${Field} label="Batch"><${Select} none="Choose batch" value=${f.bat} onChange=${v => up({ bat: v, fee: show((M.S.bat[v] || {}).fee) })} opts=${free.map(b => [b.id, b.name])} /><//>${memFields(M, f, up)}<p class="mut">This batch gets its own fee record. Payments are never mixed with the student’s other batches.</p>${err ? html`<p class="err">${err}</p>` : null}<//>`;
};
S.member = ({ M, id }) => {
  const m = M.S.mem[id], open = H.isOpen(m), last = m.fees[m.fees.length - 1];
  const [f, up] = useForm(() => ({ fee: show(H.feeAt(m, M.mon)), from: M.mon, join: m.join, dueDay: String(m.dueDay || 10) })), [err, setErr] = useState('');
  const save = () => { const fee = H.parse(f.fee || '0'); if (isNaN(fee)) return setErr('Enter the fee as a number'); if (!f.join) return setErr('Choose the joining date'); H.save([['mem', id, { ...m, join: f.join, dueDay: +f.dueDay, fees: fee === H.feeAt(m, f.from) ? m.fees : H.setFee(m.fees, f.from, fee) }]], 'Fee settings saved'); H.close(); };
  const leave = () => H.ask({ title: 'Remove from this batch?', text: 'All past fees and payments stay on record. Which is the last month to charge?', acts: [{ label: H.monLong(M.mon), fn: () => end(M.mon) }, { label: H.monLong(H.addMon(M.mon, -1)), quiet: true, fn: () => end(H.addMon(M.mon, -1)) }] });
  const end = mon => { H.close(); H.save([['mem', id, H.closeSpans(m, mon, 'left')]], 'Removed from the batch'); };
  return html`<${Sheet} title=${`${M.S.stu[m.stu].name} · ${M.S.bat[m.bat].name}`} onSave=${save} foot=${open ? html`<${Btn} kind="danger" onClick=${leave}>Leave batch<//>` : html`<${Btn} onClick=${() => { H.save([['mem', id, H.openSpan(m, M.mon)]], 'Back in the batch'); H.close(); }}>Rejoin from ${H.monTiny(M.mon)}<//>`}>
    <div class="two"><${Field} label="Monthly fee"><${MoneyIn} value=${f.fee} onChange=${v => up('fee', v)} /><//><${Field} label="New fee starts from" hint="Earlier months keep their old fee"><${H.MonIn} value=${f.from} onChange=${v => up('from', v)} from=${m.spans[0] ? m.spans[0].from : M.mon} to=${H.addMon(M.mon, 6)} /><//><${Field} label="Fee due on day"><${Select} value=${f.dueDay} onChange=${v => up('dueDay', v)} opts=${Array.from({ length: 31 }, (_, i) => String(i + 1))} /><//><${Field} label="Joined the batch on" hint="Only a record. The month fees start from does not change."><${DateIn} value=${f.join} onChange=${v => up('join', v)} /><//></div>
    <h3>Fee history</h3><${Kv} rows=${m.fees.map(x => [say`From ${H.monLong(x.from)}`, H.money(x.fee)])} />${err ? html`<p class="err">${err}</p>` : null}<//>`;
};
S.invoice = ({ M, mem, mon }) => {
  const m = M.S.mem[mem], i = m && M.invoice(m, mon); const [adj, setAdj] = useState(false), [f, up] = useForm(() => ({ fee: show(i && i.fee), note: (M.S.inv[mem + '-' + mon] || {}).note || '' })), [err, setErr] = useState('');
  const k = mem + '-' + mon, ov = M.S.inv[k];
  if (!i) return null;
  const saveAdj = () => { const fee = H.parse(f.fee || '0'); if (isNaN(fee)) return setErr('Enter the fee as a number'); H.save([['inv', k, { fee, note: f.note }]], 'Fee for this month changed'); setAdj(false); };
  return html`<${Sheet} title=${say`${H.monLong(mon)} fee`} onSave=${adj ? saveAdj : null} foot=${!adj ? html`<${Btn} onClick=${() => setAdj(true)}>Change this month’s fee<//>${i.due ? html`<${Btn} kind="pri" onClick=${() => { H.close(); H.open('pay', { mem, mon }); }}>Record payment<//>` : null}` : html`${ov ? html`<${Btn} onClick=${() => { H.save([['inv', k, null]], 'Back to the regular fee'); H.close(); }}>Use regular fee<//>` : null}`}>
    <div class="fig"><b class=${i.due ? 'warn' : 'good'}>${H.money(i.due)}</b><span>still due from ${i.stu.name}</span></div>
    <${Kv} rows=${[['Batch', i.bat.name], ['Fee', H.money(i.fee) + (i.adj ? ' (changed for this month)' : '')], ['Paid', H.money(i.paid)], ['Status', html`<${H.Tag} s=${i.status} />`], ['Due date', H.date(i.dueDate)], ov && ov.note && ['Reason', ov.note]]} />
    ${adj ? html`<div class="note"><p>For a discount, a half month or a waived fee. Only ${H.monLong(mon)} changes.</p><div class="two"><${Field} label="Fee for this month"><${MoneyIn} value=${f.fee} onChange=${v => up('fee', v)} /><//><${Field} label="Reason"><${Text} value=${f.note} onChange=${v => up('note', v)} /><//></div>${err ? html`<p class="err">${err}</p>` : null}</div>` : null}
    ${i.pays.length ? html`<h3>Payments</h3><${H.PayRows} M=${M} list=${i.pays} />` : null}<div class="btns"><${Btn} icon="send" onClick=${() => { H.close(); H.open('msg', { id: i.stu.id }); }}>Send a message<//><${Btn} icon="user" onClick=${() => { H.close(); H.go('student', i.stu.id); }}>Open student<//></div><//>`;
};

/* ---- savings ---- */
S.sav = ({ M, id, goal, dir, amt: amt0 }) => {
  const x = M.S.tx[id]; const [f, up] = useForm(() => x ? { ...x, amt: show(x.amt) } : { amt: amt0 || '', dir: dir || 'in', goal: goal || '', acc: lastAcc(M), date: M.today, stay: false }), [files, setFiles] = useState(x && x.files || []), [err, setErr] = useState('');
  const save = () => { const amt = H.parse(f.amt), e = need(f.amt); if (e) return setErr(e); const have = (f.goal ? (M.goals.find(g => g.id === f.goal) || {}).saved : M.looseSaved) || 0;
    if (f.dir === 'out' && amt > have + (x && x.dir === 'out' && (x.goal || '') === (f.goal || '') ? x.amt : 0)) return setErr(say`Only ${H.money(have)} is saved here`);
    H.save([['tx', id || H.id(), { ...(x || {}), t: 'sav', dir: f.dir, amt, goal: f.goal, acc: f.acc, date: f.date, stay: !!f.stay, note: f.note || '', files }]], f.dir === 'out' ? say`${H.money(amt)} taken from savings` : say`${H.money(amt)} saved`); H.close(); };
  return html`<${Sheet} title=${id ? 'Edit savings entry' : f.dir === 'out' ? 'Take from savings' : 'Add to savings'} onSave=${save}><${Seg} label="Direction" value=${f.dir} onChange=${v => up('dir', v)} opts=${[['in', 'Save'], ['out', 'Take out']]} /><${MoneyIn} big auto=${true} aria-label="Amount" value=${f.amt} onChange=${v => up('amt', v)} />
    <div class="two"><${Field} label="Goal"><${Select} value=${f.goal || ''} onChange=${v => up('goal', v)} opts=${[['', 'General savings'], ...M.goals.filter(g => !g.arch || g.id === f.goal).map(g => [g.id, g.name])]} /><//><${Field} label=${f.stay ? 'Set aside in' : f.dir === 'out' ? 'Goes back to' : 'Comes from'}><${Select} value=${f.acc} onChange=${v => up('acc', v)} opts=${accOpts(M, f.acc)} /><//><${Field} label="Date"><${DateIn} value=${f.date} onChange=${v => up('date', v)} /><//><${Field} label="Notes"><${Text} value=${f.note} onChange=${v => up('note', v)} placeholder="DPS, FDR, cash box" /><//></div><${H.DayChips} value=${f.date} onChange=${v => up('date', v)} />
    <${Toggle} on=${f.stay} onChange=${v => up('stay', v)} label="The money stays in this account" sub="It is only set aside: the balance is unchanged, but it no longer counts as available to spend" /><${H.FilePick} value=${files} onChange=${setFiles} />${err ? html`<p class="err" role="alert">${err}</p>` : null}<//>`;
};
S.goal = ({ M, id, name, target }) => {
  const g = M.S.goal[id]; const [f, up] = useForm(() => g ? { ...g, target: show(g.target), open: show(g.open) } : { name: name || '', target: show(target), open: '', date: '' }), [err, setErr] = useState('');
  const used = id && M.txs.some(x => x.goal === id);
  const save = () => { const t = H.parse(f.target), o = H.parse(f.open || '0'); if (!f.name.trim()) return setErr('Name the goal'); if (!(t > 0)) return setErr('Enter the target amount'); if (isNaN(o)) return setErr('Check the amount already saved'); H.save([['goal', id || H.id(), { ...f, name: f.name.trim(), target: t, open: o }]], 'Goal saved'); H.close(); };
  return html`<${Sheet} title=${id ? 'Edit goal' : 'New savings goal'} onSave=${save} foot=${id ? html`<${Btn} kind="danger" onClick=${() => { H.save([['goal', id, used || g.open ? { ...g, arch: !g.arch } : null]], g.arch ? 'Goal restored' : used || g.open ? 'Goal archived' : 'Goal deleted'); H.close(); }}>${g.arch ? 'Restore' : used || g.open ? 'Archive' : 'Delete'}<//>` : null}><div class="two"><${Field} label="Goal name" wide=${true}><${Text} value=${f.name} onChange=${v => up('name', v)} placeholder="Emergency fund" /><//><${Field} label="Target amount"><${MoneyIn} value=${f.target} onChange=${v => up('target', v)} /><//><${Field} label="Target date"><${DateIn} value=${f.date} onChange=${v => up('date', v)} /><//><${Field} label="Already saved before HISAB" hint="Not taken from any account"><${MoneyIn} value=${f.open} onChange=${v => up('open', v)} /><//></div>${err ? html`<p class="err" role="alert">${err}</p>` : null}<//>`;
};

/* ---- debts ---- */
S.debt = ({ M, id, t }) => {
  const x = M.S.tx[id]; const [f, up] = useForm(() => x ? { ...x, amt: show(x.amt) } : { t: t || 'borrow', person: '', amt: '', acc: lastAcc(M), date: M.today, due: '', pre: false }), [files, setFiles] = useState(x && x.files || []), [err, setErr] = useState(''), paid = id ? M.debt[id].paid : 0;
  const save = () => { const amt = H.parse(f.amt), e = need(f.amt) || (!f.person.trim() ? 'Enter the person’s name' : '') || (amt < paid ? say`${H.money(paid)} has already been repaid` : ''); if (e) return setErr(e); H.save([['tx', id || H.id(), { ...(x || {}), t: f.t, person: f.person.trim(), amt, acc: f.acc, date: f.date, due: f.due, pre: !!f.pre, note: f.note || '', files }]], 'Record saved'); H.close(); };
  return html`<${Sheet} title=${id ? 'Edit debt' : f.t === 'borrow' ? 'Money I borrowed' : 'Money I lent'} onSave=${save}>${!id ? html`<${Seg} label="Type" value=${f.t} onChange=${v => up('t', v)} opts=${[['borrow', 'I borrowed'], ['lend', 'I lent']]} />` : null}<${MoneyIn} big auto=${true} aria-label="Amount" value=${f.amt} onChange=${v => up('amt', v)} />
    <div class="two"><${Field} label="Person"><${Text} value=${f.person} onChange=${v => up('person', v)} /><//><${Field} label=${f.t === 'borrow' ? 'Received in' : 'Given from'}><${Select} value=${f.acc} onChange=${v => up('acc', v)} opts=${accOpts(M, f.acc)} disabled=${f.pre} /><//><${Field} label="Date"><${DateIn} value=${f.date} onChange=${v => up('date', v)} /><//><${Field} label="Due date"><${DateIn} value=${f.due} onChange=${v => up('due', v)} /><//><${Field} label="Notes" wide=${true}><${Text} value=${f.note} onChange=${v => up('note', v)} /><//></div><${H.DayChips} value=${f.date} onChange=${v => up('date', v)} />
    <${Toggle} on=${f.pre} onChange=${v => up('pre', v)} label="This happened before I started HISAB" sub="Records the debt without changing an account balance" /><${H.FilePick} value=${files} onChange=${setFiles} hint="A photo of the handwritten note or the bKash screenshot" />${err ? html`<p class="err" role="alert">${err}</p>` : null}<//>`;
};
S.repay = ({ M, id, debt }) => {
  const x = M.S.tx[id], d = M.debt[x ? x.debt : debt], left = d.left + (x ? x.amt : 0); const [f, up] = useForm(() => x ? { ...x, amt: show(x.amt) } : { amt: show(left), acc: lastAcc(M), date: M.today }), [files, setFiles] = useState(x && x.files || []), [err, setErr] = useState('');
  return html`<${Sheet} title=${d.t === 'borrow' ? say`Repay ${d.person}` : say`${d.person} paid back`} onSave=${() => { const amt = H.parse(f.amt), e = need(f.amt) || (amt > left ? say`Only ${H.money(left)} is left` : ''); if (e) return setErr(e); H.save([['tx', id || H.id(), { ...(x || {}), t: d.t === 'borrow' ? 'repay' : 'back', debt: d.id, amt, acc: f.acc, date: f.date, note: f.note || '', files }]], 'Repayment saved'); H.close(); }}>
    <${MoneyIn} big auto=${true} aria-label="Amount" value=${f.amt} onChange=${v => up('amt', v)} /><p class="mut">${H.money(left)} of ${H.money(d.amt)} is left.</p><div class="two"><${Field} label=${d.t === 'borrow' ? 'Paid from' : 'Received in'}><${Select} value=${f.acc} onChange=${v => up('acc', v)} opts=${accOpts(M, f.acc)} /><//><${Field} label="Date"><${DateIn} value=${f.date} onChange=${v => up('date', v)} /><//><${Field} label="Notes" wide=${true}><${Text} value=${f.note} onChange=${v => up('note', v)} /><//></div><${H.DayChips} value=${f.date} onChange=${v => up('date', v)} /><${H.FilePick} value=${files} onChange=${setFiles} />${err ? html`<p class="err" role="alert">${err}</p>` : null}<//>`;
};

/* ---- recurring ---- */
S.rec = ({ M, id, type, cat }) => {
  const r = M.S.rec[id]; const [f, up] = useForm(() => r ? { ...r, amt: show(r.amt) } : { type: type || 'exp', amt: '', cat: cat || (type === 'inc' ? 'salary' : ''), sub: '', acc: lastAcc(M), freq: 'monthly', next: M.today, desc: '' }), [pick, setPick] = useState(false), [err, setErr] = useState('');
  if (pick) return html`<${Sheet} title="Category"><${CatPick} M=${M} onClose=${() => setPick(false)} onPick=${(p, s) => { up({ cat: p, sub: s }); setPick(false); }} /><//>`;
  const save = () => { const amt = H.parse(f.amt), e = need(f.amt) || (!f.cat ? 'Choose a category' : '') || (!f.next ? 'Choose the next date' : ''); if (e) return setErr(e); H.save([['rec', id || H.id(), { ...f, amt, day: +f.next.slice(8), on: f.on !== false }]], 'Recurring entry saved'); H.close(); };
  return html`<${Sheet} title=${id ? 'Edit recurring entry' : 'New recurring entry'} onSave=${save} foot=${id ? html`<${Btn} kind="danger" onClick=${() => H.ask({ title: 'Delete this recurring entry?', text: 'Entries already posted stay in your records.', acts: [{ label: 'Delete', bad: true, fn: () => { H.close(); H.save([['rec', id, null]], 'Recurring entry deleted'); } }] })}>Delete<//>` : null}>
    ${!id ? html`<${Seg} label="Type" value=${f.type} onChange=${v => up({ type: v, cat: v === 'inc' ? 'salary' : '', sub: '' })} opts=${[['exp', 'Expense'], ['inc', 'Income']]} />` : null}<${MoneyIn} big auto=${true} aria-label="Amount" value=${f.amt} onChange=${v => up('amt', v)} />
    <div class="two"><${Field} label="Category">${f.type === 'inc' ? html`<${Select} value=${f.cat} onChange=${v => up('cat', v)} opts=${M.parents('inc').filter(c => c.id !== 'tuition').map(c => [c.id, c.name])} />` : html`<button type="button" class="fake" onClick=${() => setPick(true)}>${f.cat ? M.catName(f.sub || f.cat) : 'Choose category'}<${Icon} n="right" s=${18} /></button>`}<//><${Field} label="Description"><${Text} value=${f.desc} onChange=${v => up('desc', v)} /><//><${Field} label="Repeats"><${Select} value=${f.freq} onChange=${v => up('freq', v)} opts=${[['daily', 'Every day'], ['weekly', 'Every week'], ['monthly', 'Every month'], ['yearly', 'Every year']]} /><//><${Field} label="Next date"><${DateIn} value=${f.next} onChange=${v => up('next', v)} /><//><${Field} label="Account"><${Select} value=${f.acc} onChange=${v => up('acc', v)} opts=${accOpts(M, f.acc)} /><//></div>
    ${id ? html`<${Toggle} on=${f.on !== false} onChange=${v => up('on', v)} label="Active" />` : null}<p class="mut">Nothing is posted by itself. On the date, HISAB asks you to post or skip it.</p>${err ? html`<p class="err" role="alert">${err}</p>` : null}<//>`;
};

/* ---- accounts, categories, budget ---- */
const ICONS = ['cash', 'phone', 'bank', 'wallet', 'pig', 'home', 'food', 'coffee', 'burger', 'bread', 'bus', 'bike', 'car', 'train', 'plane', 'shirt', 'bag', 'care', 'scissors', 'edu', 'book', 'pen', 'file', 'copy', 'print', 'cap', 'school', 'health', 'med', 'gym', 'fun', 'tv', 'game', 'gift', 'heart', 'family', 'baby', 'users', 'rent', 'bolt', 'water', 'flame', 'wifi', 'fin', 'brief', 'hammer', 'send', 'star', 'shield', 'other'];
const IconPick = ({ value, onChange }) => html`<div class="icons" role="group" aria-label="Icon">${ICONS.map(i => html`<button type="button" key=${i} aria-label=${i} aria-pressed=${value === i} onClick=${() => onChange(i)}><${Icon} n=${i} /></button>`)}</div>`;
S.acc = ({ M, id }) => {
  const a = M.acc[id]; const [f, up] = useForm(() => a ? { ...a, open: a.open < 0 ? '-' + show(-a.open) : show(a.open) } : { name: '', icon: 'wallet', open: '' }), [err, setErr] = useState(''), s = M.st[id];
  const save = () => { const neg = /^-/.test(String(f.open).trim()), o = H.parse(String(f.open || '0').replace(/^\s*-/, '')); if (!f.name.trim()) return setErr('Name the account'); if (isNaN(o)) return setErr('Enter the opening balance as a number'); H.save([['acc', id || H.id(), { ...f, name: f.name.trim(), open: neg ? -o : o }]], 'Account saved'); H.close(); };
  return html`<${Sheet} title=${id ? a.name : 'New account'} onSave=${save} foot=${id ? html`<${Btn} onClick=${() => { if (!a.arch && s.bal) return H.toast('Move the balance out before archiving'); H.save([['acc', id, { ...M.acc[id], arch: !a.arch }]], a.arch ? 'Account restored' : 'Account archived'); H.close(); }}>${a.arch ? 'Restore' : 'Archive'}<//>` : null}>
    ${id ? html`<${H.Stats} rows=${[['Balance now', H.money(s.bal)], ['Money in', H.money(s.in)], ['Money out', H.money(s.out)]]} /><div class="btns"><${Btn} icon="edit" onClick=${() => { H.close(); H.open('adj', { id }); }}>Correct balance<//><${Btn} icon="list" onClick=${() => { H.setU({ filter: { acc: id, all: true } }); H.go('transactions'); }}>See entries<//></div>` : null}
    <div class="two"><${Field} label="Account name"><${Text} value=${f.name} onChange=${v => up('name', v)} /><//><${Field} label="Opening balance" hint="What it held when you started HISAB"><${MoneyIn} value=${f.open} onChange=${v => up('open', v)} /><//></div><h3>Icon</h3><${IconPick} value=${f.icon} onChange=${v => up('icon', v)} />${err ? html`<p class="err" role="alert">${err}</p>` : null}<//>`;
};
S.adj = ({ M, id }) => {
  const bal = M.st[id].bal, [f, up] = useForm(() => ({ v: '', note: '' })), [err, setErr] = useState(''), n = H.parse(f.v), d = isNaN(n) ? 0 : n - bal;
  return html`<${Sheet} title=${say`Correct ${M.acc[id].name} balance`} onSave=${() => { if (isNaN(n)) return setErr('Enter the amount you actually have'); if (!d) return setErr('The balance already matches'); H.save([['tx', H.id(), { t: 'adj', amt: d, acc: id, date: M.today, note: f.note.trim() }]], 'Balance corrected'); H.close(); }}><p class="mut">HISAB shows ${H.money(bal)}. Count the money you actually have and enter it.</p><${MoneyIn} big auto=${true} aria-label="Actual balance" value=${f.v} onChange=${v => up('v', v)} />${d ? html`<p>A correction of <b>${(d > 0 ? '+' : '') + H.money(d)}</b> will be recorded. It is not counted as income or expense.</p>` : null}<${Field} label="Reason (optional)"><${Text} value=${f.note} onChange=${v => up('note', v)} /><//>${err ? html`<p class="err" role="alert">${err}</p>` : null}<//>`;
};
S.cat = ({ M, id, type, parent }) => {
  const c = M.cat[id], sub = c ? c.parent : parent, ty = c ? c.type : type; const [f, up] = useForm(() => c ? { ...c } : { name: '', icon: sub ? (M.cat[sub] || {}).icon : 'star', type: ty, ...(sub ? { parent: sub } : {}) }), [err, setErr] = useState('');
  const save = () => { const n = f.name.trim(); if (!n) return setErr('Name the category'); if (M.cats.some(x => x.id !== id && x.type === ty && (x.parent || '') === (sub || '') && x.name.toLowerCase() === n.toLowerCase())) return setErr('This name is already used here'); H.save([['cat', id || H.id(), { ...f, name: n, ne: !!f.ne, ff: !!f.ff }]], 'Category saved'); H.close(); };
  return html`<${Sheet} title=${id ? 'Edit category' : sub ? 'New subcategory' : 'New category'} onSave=${save} foot=${id && id !== 'tuition' && id !== 'save' ? html`<${Btn} onClick=${() => { H.save([['cat', id, { ...c, arch: !c.arch }]], c.arch ? 'Category restored' : 'Category archived'); H.close(); }}>${c.arch ? 'Restore' : 'Archive'}<//>` : null}>${sub ? html`<p class="mut">In ${M.catName(sub)}</p>` : null}<${Field} label="Name"><${Text} value=${f.name} onChange=${v => up('name', v)} /><//>
    ${ty === 'exp' ? html`<${Toggle} on=${f.ne} onChange=${v => up('ne', v)} label="Non-essential" sub="Counted in “Where does my money go?”" />${sub ? html`<${Toggle} on=${f.ff} onChange=${v => up('ff', v)} label="Fast food" sub="Included in the fast food total" />` : null}` : null}<h3>Icon</h3><${IconPick} value=${f.icon} onChange=${v => up('icon', v)} />${err ? html`<p class="err" role="alert">${err}</p>` : null}<//>`;
};
S.budget = ({ M, mon }) => {
  const def = mon === 'def', k = def ? 'def' : mon.replace('-', ''), b = M.S.bud[k] || M.S.bud.def || { cats: {} };
  const [f, up] = useForm(() => ({ tot: show(b.tot || ''), ...Object.fromEntries(Object.entries(b.cats || {}).map(([c, v]) => ['c_' + c, show(v)])) })), [err, setErr] = useState(''), ps = M.parents('exp').filter(p => p.id !== 'save'), sum = ps.reduce((s, p) => s + (H.parse(f['c_' + p.id]) || 0), 0);
  const save = () => { const cats = {}; let bad = isNaN(H.parse(f.tot || '0')); ps.forEach(p => { const v = f['c_' + p.id]; if (!v) return; const n = H.parse(v); if (isNaN(n)) bad = true; else if (n) cats[p.id] = n; }); if (bad) return setErr('Use numbers only'); H.save([['bud', k, { tot: H.parse(f.tot || '0'), cats }]], 'Budget saved'); H.close(); };
  return html`<${Sheet} title=${def ? 'Default budget' : say`${H.monLong(mon)} budget`} onSave=${save} foot=${!def && M.S.bud[k] && M.S.bud.def ? html`<${Btn} onClick=${() => { H.save([['bud', k, null]], 'Using the default budget'); H.close(); }}>Use default<//>` : null}><${Field} label="Spending limit for the whole month"><${MoneyIn} value=${f.tot} onChange=${v => up('tot', v)} /><//><div class="budin">${ps.map(p => html`<label key=${p.id}><${H.Ico} n=${p.icon} /><span>${p.name}</span><${MoneyIn} value=${f['c_' + p.id]} onChange=${v => up('c_' + p.id, v)} /></label>`)}</div><p class="mut">Category budgets add up to ${H.money(sum)}. Leave a category empty to go without a budget.</p>${err ? html`<p class="err" role="alert">${err}</p>` : null}<//>`;
};
/* ---- daily items: [{sub, limit}] kept in settings; older ones may still carry an unused price ---- */
H.HABITS = ['food-tea', 'transport-rickshaw', 'food-snacks', 'food-naanroti'].map(sub => ({ sub, limit: 0 }));
/* items that still carry a price came from the first version, whose limits nobody chose: those limits are dropped */
H.habits = M => ((M.S.set.habits || {}).items || H.HABITS).filter(h => M.cat[h.sub] && !M.cat[h.sub].arch).map(h => ({ sub: h.sub, limit: 'price' in h ? 0 : h.limit || 0 }));
S.habit = ({ M, sub }) => {
  const list = H.habits(M), h = list.find(x => x.sub === sub); const [f, up] = useForm(() => h ? { sub: h.sub, limit: String(h.limit || '') } : { sub: '', limit: '' }), [pick, setPick] = useState(false), [err, setErr] = useState('');
  if (pick) return html`<${Sheet} title="Category"><${CatPick} M=${M} onClose=${() => setPick(false)} onPick=${(p, s) => { up('sub', s || p); setPick(false); }} /><//>`;
  const put = l => { H.save([['set', 'habits', { items: l }]], 'Habit saved'); H.close(); };
  return html`<${Sheet} title=${h ? M.catName(sub) : 'New daily item'} onSave=${() => { const l = +H.toLatin(f.limit || '0'); if (!f.sub) return setErr('Choose a category'); if (!(l >= 0)) return setErr('Use numbers only'); if (!h && list.some(x => x.sub === f.sub)) return setErr('This item is already in the list'); const n = { sub: f.sub, limit: Math.round(l) }; put(h ? list.map(x => x.sub === sub ? n : x) : [...list, n]); }} foot=${h ? html`<${Btn} kind="danger" onClick=${() => put(list.filter(x => x.sub !== sub))}>Remove<//>` : null}>
    ${!h ? html`<${Field} label="Category"><button type="button" class="fake" onClick=${() => setPick(true)}>${f.sub ? M.catName(f.sub) : 'Choose category'}<${Icon} n="right" s=${18} /></button><//>` : null}${h ? html`<${Field} label="Limit for a day (only if you want one)" hint="Leave empty for no limit"><${Text} inputMode="numeric" value=${f.limit} onChange=${v => up('limit', v)} /><//>` : null}<p class="mut">You write the amount yourself each time.</p>${err ? html`<p class="err" role="alert">${err}</p>` : null}<//>`;
};
S.add = ({ M }) => html`<${Sheet} title="Add"><div class="addg">${[['up', 'Expense', () => H.open('tx', { t: 'exp' })], ['down', 'Income', () => H.open('tx', { t: 'inc' })], ['cap', 'Tuition payment', () => H.open('pay')], ['swap', 'Transfer', () => H.open('tx', { t: 'trf' })], ['pig', 'Savings', () => H.open('sav')], ['hands', 'Borrowed or lent', () => H.open('debt')]].map(([i, n, f]) => html`<button type="button" key=${n} onClick=${() => { H.close(); f(); }}><${H.Ico} n=${i} s=${24} />${H.tr(n)}</button>`)}</div><//>`;
H.show = show; H.accOpts = accOpts;
}
