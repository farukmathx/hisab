/* Attendance, the receipt picture, and reminding everyone who owes. */
{
const { useState, useEffect, useMemo } = React, { Sheet, Page, Card, Btn, IB, Item, Icon, Empty, Select, Stats, DateIn, Toggle } = H, S = H.sheets, P = H.pages, $ = p => H.money(p);

/* ---------- attendance: one record per batch per day, {m: {membership: p|a|l}} ---------- */
const all = M => Object.values(M.S.att || {});
/* counts for one membership, in one month or in all of them; late counts as present */
H.attOf = (M, mem, mon) => { const r = { n: 0, p: 0, l: 0, a: 0, days: [] }; for (const x of all(M)) { const v = x.m && x.m[mem]; if (!v || mon && x.date.slice(0, 7) !== mon) continue; r.n++; v === 'a' ? r.a++ : r.p++; if (v === 'l') r.l++; r.days.push([x.date, v]); } r.days.sort((a, b) => a[0] < b[0] ? -1 : 1); r.rate = r.n ? r.p / r.n : null; return r; };
H.attDays = (M, bat, mon) => all(M).filter(x => x.bat === bat && (!mon || x.date.slice(0, 7) === mon)).sort((a, b) => a.date < b.date ? 1 : -1);
const NEXT = { p: 'a', a: 'l', l: 'p' }, NAME = { p: 'Present', a: 'Absent', l: 'Late' };
H.Attend = ({ M, bat }) => {
  const [day, setDay] = useState(M.today), key = bat + '_' + day, rec = (M.S.att || {})[key], [m, setM] = useState({}), [dirty, setDirty] = useState(false), mon = day.slice(0, 7);
  useEffect(() => { setM(rec ? { ...rec.m } : {}); setDirty(false); }, [key, rec && rec.u]);
  const L = M.mems.filter(x => x.bat === bat && (rec && rec.m[x.id] || H.inSpan(x, mon) || H.isOpen(x)) && (rec && rec.m[x.id] || !x.join || x.join <= day)).map(x => ({ x, s: M.S.stu[x.stu] })).filter(r => r.s).sort((a, b) => a.s.name.localeCompare(b.s.name)), of = id => m[id] || 'p', gone = L.filter(r => of(r.x.id) === 'a');
  const go = d => { const f = () => setDay(d); dirty ? H.ask({ title: 'Leave without saving?', text: 'The attendance you marked for this day is not saved.', acts: [{ label: 'Leave', bad: true, fn: f }] }) : f(); };
  const save = () => { H.save([['att', key, { bat, date: day, m: Object.fromEntries(L.map(r => [r.x.id, of(r.x.id)])) }]], 'Attendance saved'); };
  const days = H.attDays(M, bat, mon), rows = L.map(r => ({ ...r, t: H.attOf(M, r.x.id, mon) }));
  if (!L.length && !days.length) return html`<${Empty} icon="users" title="No students in this batch on that day" text="Check the date and each student’s joining date.">${day !== M.today ? html`<${Btn} onClick=${() => setDay(M.today)}>Today<//>` : null}<//>`;
  return html`<div class="dpick"><${IB} icon="left" label="Day before" onClick=${() => go(H.addDays(day, -1))} /><${DateIn} aria-label=${H.tr('Class date')} value=${day} max=${M.today} onChange=${v => v && v <= M.today && go(v)} /><${IB} icon="right" label="Day after" disabled=${day >= M.today} onClick=${() => go(H.addDays(day, 1))} /></div>
    <${Card} title=${H.date(day)} right=${html`<span class=${rec && !dirty ? 'good' : 'mut'}>${H.tr(rec && !dirty ? 'Marked and saved' : 'Not saved yet')}</span>`}>
      <p class="mut">Everyone starts as present. Tap a name to change it: absent, then late.</p>
      <div class="att">${L.map(({ x, s }) => { const v = of(x.id); return html`<button type="button" key=${x.id} class=${'at-' + v} aria-label=${`${s.name}: ${H.tr(NAME[v])}`} onClick=${() => { setM({ ...m, [x.id]: NEXT[v] }); setDirty(true); }}><b>${s.name}</b><span>${H.tr(NAME[v])}</span></button>`; })}</div>
      <p class="cap"><span>${say`${L.length - gone.length} present, ${gone.length} absent`}</span></p>
      <${Btn} kind="pri wide" icon="check" onClick=${save} disabled=${!!rec && !dirty}>Save attendance<//>
      ${rec && !dirty ? html`<${Btn} kind="wide" icon="trash" onClick=${() => H.save([['att', key, null]], 'Attendance for this day removed')}>There was no class that day<//>` : null}<//>
    ${rec && !dirty && gone.length ? html`<${Card} title="Tell the guardians of the absent">${gone.map(({ x, s }) => html`<${Item} key=${x.id} icon="user" title=${s.name} onClick=${() => H.open('msg', { id: s.id, k: 'absent', day })} right=${html`<${Icon} n="send" s=${18} />`} />`)}<//>` : null}
    ${days.length ? html`<${Card} title=${say`${H.monLong(mon)} attendance`}><p class="mut">${say`${days.length} ${days.length === 1 ? 'class' : 'classes'} marked`}</p>${rows.filter(r => r.t.n).map(({ x, s, t }) => html`<${Item} key=${x.id} title=${s.name} sub=${[say`${t.a} absent`, t.l && say`${t.l} late`].filter(Boolean).join(' · ')} val=${say`${t.p} of ${t.n}`} vsub=${H.pct(t.rate)} tone=${t.rate < .6 ? 'bad' : t.rate < .8 ? 'warn' : 'good'} onClick=${() => H.go('student', s.id)} />`)}<div class="chips">${days.map(d => html`<button type="button" class="chip" key=${d.date} aria-pressed=${d.date === day} onClick=${() => go(d.date)}>${H.date(d.date).replace(/\s\S+$/, '')}</button>`)}</div><//>` : null}`;
};
H.StudentAtt = ({ M, ms }) => { const L = ms.map(m => ({ m, t: H.attOf(M, m.id) })).filter(x => x.t.n); if (!L.length) return null;
  return html`<${Card} title="Attendance">${L.map(({ m, t }) => { const c = H.attOf(M, m.id, M.mon); return html`<div key=${m.id}>${ms.length > 1 ? html`<p class="cap2">${M.S.bat[m.bat].name}</p>` : null}<${Stats} rows=${[['This month', c.n ? say`${c.p} of ${c.n}` : '–'], ['In all', say`${t.p} of ${t.n}`], ['Rate', H.pct(t.rate), t.rate < .6 ? 'bad' : t.rate < .8 ? 'warn' : 'good']]} /><div class="adots">${t.days.slice(-30).map(([d, v]) => html`<i key=${d} class=${'at-' + v} title=${`${H.date(d)}: ${H.tr(NAME[v])}`}>${H.dg(+d.slice(8))}</i>`)}</div></div>`; })}<p class="mut">Last 30 classes. Green came, red absent, yellow late.</p><//>`; };

/* ---------- the receipt: a picture for WhatsApp ---------- */
const BN = { 'Payment receipt': 'টাকা পাওয়ার রসিদ', 'Receipt no.': 'রসিদ নং', Date: 'তারিখ', Student: 'ছাত্র', Batch: 'ব্যাচ', 'Paid for': 'যে মাসের ফি', 'Amount received': 'পেয়েছি', Method: 'মাধ্যম', 'Still due': 'এখনো বাকি', 'Nothing due': 'কিছু বাকি নেই', 'Thank you.': 'ধন্যবাদ।', Teacher: 'শিক্ষক' };
H.receiptOf = (M, id) => { const x = M.S.tx[id]; if (!x || x.t !== 'tui') return null; const D = H.studentRecord(M, x.stu), p = D.pays.find(q => q.l.some(y => y.id === id)); return p && { s: D.s, p, bat: [...new Set(p.l.map(y => M.S.bat[y.bat].name))].join(', '), no: p.date.slice(2).replace(/-/g, '') + '-' + String(p.id).slice(-4).toUpperCase() }; };
H.receiptPng = async (M, id, lang) => {
  const R = H.receiptOf(M, id), F = '"Noto Sans Bengali","Hind Siliguri",sans-serif'; try { await Promise.all(['400 24px ' + F, '600 24px ' + F].map(f => document.fonts.load(f, 'Aa৳অ১'))); } catch { }
  const dict = H.dict; H.dict = lang === 'bn' ? H.BN : null;
  try {
    const T = k => lang === 'bn' ? BN[k] : k, mons = [...R.p.l].sort((a, b) => a.mon < b.mon ? -1 : 1), W = 1080, HH = 1010 + mons.length * 56 + (mons.length > 1 ? 10 : 0), cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W; cv.height = HH;
    const put = (t, x, y, s, o = {}) => { let z = s, v = String(t); g.font = `${o.w || 400} ${z}px ${F}`; while (o.max && z > 24 && g.measureText(v).width > o.max) g.font = `${o.w || 400} ${--z}px ${F}`; while (o.max && v.length > 1 && g.measureText(v).width > o.max) v = v.slice(0, -2) + '…'; g.fillStyle = o.c || '#14201b'; g.textAlign = o.a || 'left'; g.fillText(v, x, y); };
    g.fillStyle = '#e8efeb'; g.fillRect(0, 0, W, HH); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(40, 40, W - 80, HH - 80, 36); g.fill(); g.save(); g.clip(); const gr = g.createLinearGradient(0, 40, W, 290); gr.addColorStop(0, '#0b7f63'); gr.addColorStop(1, '#0f6f9c'); g.fillStyle = gr; g.fillRect(40, 40, W - 80, 240); g.restore();
    put(T('Payment receipt'), 100, 145, 50, { w: 600, c: '#fff' }); put(M.prefs.name || 'HISAB', 100, 215, 34, { c: '#e3f5ee', max: 560 }); put(T('Receipt no.'), W - 100, 135, 26, { c: '#d5ece4', a: 'right' }); put(R.no, W - 100, 178, 32, { w: 600, c: '#fff', a: 'right' }); put(H.date(R.p.date), W - 100, 226, 30, { c: '#e3f5ee', a: 'right' });
    let y = 372; put(T('Amount received'), W / 2, y, 32, { c: '#5b6862', a: 'center' }); y += 98; put($(R.p.amt), W / 2, y, 96, { w: 600, c: '#0c7f55', a: 'center' }); y += 74;
    const row = (k, v, o = {}) => { g.fillStyle = '#e4e8e5'; g.fillRect(100, y - 46, W - 200, 2); put(k, 100, y, 31, { c: '#5b6862' }); put(v, W - 100, y, 33, { w: 600, a: 'right', max: 590, ...o }); y += 72; };
    row(T('Student'), R.s.name); row(T('Batch'), R.bat); row(T('Method'), H.tr(R.p.pm || '–')); g.fillStyle = '#e4e8e5'; g.fillRect(100, y - 46, W - 200, 2); put(T('Paid for'), 100, y, 31, { c: '#5b6862' });
    mons.forEach(x => { put(H.monLong(x.mon) + (mons.length > 1 ? `: ${$(x.amt)}` : ''), W - 100, y, 33, { w: 600, a: 'right' }); y += 56; }); y += 26;
    g.fillStyle = R.p.left ? '#fdf0ee' : '#e9f6ef'; g.beginPath(); g.roundRect(100, y - 40, W - 200, 104, 20); g.fill(); put(R.p.left ? T('Still due') : T('Nothing due'), 136, y + 24, 34, { w: 600, c: R.p.left ? '#b8303d' : '#0c7f55' }); if (R.p.left) put($(R.p.left), W - 136, y + 24, 40, { w: 600, c: '#b8303d', a: 'right' });
    put(T('Thank you.'), 100, HH - 88, 30, { c: '#5b6862' }); return await new Promise(ok => cv.toBlob(ok, 'image/png'));
  } finally { H.dict = dict; }
};
S.receipt = ({ M, id }) => {
  const R = H.receiptOf(M, id), lang = M.prefs.rlang || 'en', [img, setImg] = useState(null); const nm = R ? `${R.s.name} receipt ${R.p.date}`.replace(/[^\p{L}\p{M}\p{N} ._-]/gu, ' ') + '.png' : '';
  const sig = R && [R.p.amt, R.p.left, R.p.date, R.s.name, M.prefs.name, lang].join('|');
  useEffect(() => { let u, on = true; if (R) H.receiptPng(M, id, lang).then(b => { if (on) { u = URL.createObjectURL(b); setImg({ b, u }); } }); return () => { on = false; if (u) URL.revokeObjectURL(u); }; }, [sig]);
  if (!R) return null; const can = img && typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([img.b], 'a.png', { type: 'image/png' })] });
  return html`<${Sheet} title="Receipt" foot=${html`<${Btn} onClick=${H.close}>Done<//>`}>
    <div class="seg" role="group" aria-label=${H.tr('Language of the receipt')}>${[['en', 'English'], ['bn', 'বাংলা']].map(([k, n]) => html`<button type="button" key=${k} aria-selected=${lang === k} onClick=${() => H.store.put([['set', 'prefs', { ...M.prefs, rlang: k }]])}>${n}</button>`)}</div>
    <div class="rimg">${img ? html`<img src=${img.u} alt=${say`Receipt for ${R.s.name}, ${$(R.p.amt)}`} />` : null}</div>
    ${can ? html`<${Btn} kind="pri wide" icon="send" onClick=${async () => { try { await navigator.share({ files: [new File([img.b], nm, { type: 'image/png' })] }); } catch (e) { if (e.name !== 'AbortError') H.toast('Sharing did not work. Save the picture and send it.'); } }}>Send the picture<//>` : null}
    <div class="btns"><${Btn} icon="download" disabled=${!img} onClick=${() => H.saveFile(nm, img.b)}>Save picture<//><${Btn} icon="pen" onClick=${() => { H.close(); H.open('msg', { id: R.s.id, k: 'paid' }); }}>Send as text<//></div>
    <p class="mut">Your private note is not on the receipt.</p><//>`;
};

/* ---------- everyone who owes, one tap each ---------- */
H.owing = (M, bat) => { const o = {}; M.allDue().filter(i => i.mon <= M.mon && (!bat || i.bat.id === bat)).forEach(i => { const r = o[i.stu.id] || (o[i.stu.id] = { s: i.stu, due: 0, l: [] }); r.due += i.due; r.l.push(i); }); return Object.values(o).sort((a, b) => b.due - a.due || a.s.name.localeCompare(b.s.name)); };
P.remind = ({ M, arg }) => {
  const [bat, setBat] = useState(arg || ''), [k, setK] = useState(M.prefs.rmk || 'due'), L = H.owing(M, bat), lastOf = s => (s.asked || []).slice(-1)[0], done = L.filter(r => (lastOf(r.s) || [])[0] === M.today).length;
  return html`<${Page} title="Remind about fees" sub=${L.length ? say`${L.length} owe ${$(L.reduce((a, r) => a + r.due, 0))}` : ''}>
    ${M.bats.length > 1 ? html`<div class="tools"><${Select} aria-label="Batch" none="All batches" value=${bat} onChange=${setBat} opts=${M.bats.filter(b => !b.arch || b.id === bat).map(b => [b.id, b.name])} /></div>` : null}
    ${!L.length ? html`<${Empty} icon="check" title="Nobody owes a fee" />` : html`<div class="chips scroll">${H.MSGS.filter(t => ['due', 'month', 'guard'].includes(t[0])).map(([x, n]) => html`<button type="button" class="chip" key=${x} aria-pressed=${k === x} onClick=${() => { setK(x); H.store.put([['set', 'prefs', { ...M.prefs, rmk: x }]]); }}>${n}</button>`)}</div>
    <div class="note"><p>${H.fillMsg(M, L[0].s.id, H.msgText(M, k)).split('\n').map((t, i) => html`<span key=${i}>${t}<br /></span>`)}</p><p class="mut">${say`This is how ${L[0].s.name} will see it. The names and amounts change by themselves.`}</p></div>
    <p class="cap"><span>${say`${done} of ${L.length} opened today`}</span></p>
    <${Card}>${L.map(r => { const a = lastOf(r.s), text = H.fillMsg(M, r.s.id, H.msgText(M, k)), w = H.phone(r.s.wa || r.s.phone), p = H.phone(r.s.phone || r.s.wa); return html`<div class="rm" key=${r.s.id}><button type="button" class="rmn" onClick=${() => H.go('student', r.s.id)}><b>${r.s.name}</b><small>${[...new Set(r.l.map(i => H.monShort(i.mon)))].join(', ')}</small></button><b class="bad">${$(r.due)}</b>
      <div class="btns">${w ? html`<a class="btn sm wab" href=${H.waLink(w, text)} target="_blank" rel="noopener" onClick=${() => H.asked(M, r.s.id, 'WhatsApp')}><${Icon} n="send" s=${16} />WhatsApp</a>` : null}${p ? html`<a class="btn sm" href=${H.smsLink(p, text)} onClick=${() => H.asked(M, r.s.id, 'SMS')}><${Icon} n="phone" s=${16} />SMS</a>` : null}${!w && !p ? html`<${Btn} kind="sm" icon="plus" onClick=${() => H.open('msg', { id: r.s.id, k })}>Add number<//>` : html`<${Btn} kind="sm" icon="edit" onClick=${() => H.open('msg', { id: r.s.id, k })}>Change<//>`}</div>
      <small class=${a && a[0] === M.today ? 'good' : 'mut'}>${a ? say`Last opened ${H.date(a[0])}, ${a[1]}` : H.tr('Not reminded yet')}</small></div>`; })}<//>
    <p class="mut">Each button opens WhatsApp or SMS with everything written. Press Send there, then come back for the next one.</p>`}<//>`;
};
}
