/* One student's record and one batch's record as PDFs, payment notes, and messages by WhatsApp or SMS. */
{
const { useState } = React, { Sheet, Field, Text, Select, Btn, Item, Icon } = H, S = H.sheets, $ = p => H.money(p);
const inBangla = f => { const d = H.dict; H.dict = H.BN; try { return f(); } finally { H.dict = d; } };
const cols = s => s.split('|').map(x => { const [n, t] = x.split(':'); return { n, t }; });
const last = (l, n) => l[l.length - 1 - (n || 0)];

/* payments made in one go for several months are kept together by g */
H.payGroups = (M, list) => { const m = new Map(); [...list].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.c || 0) - (b.c || 0) || (a.mon < b.mon ? -1 : 1)).forEach(x => { const k = x.g || x.id; m.has(k) ? m.get(k).push(x) : m.set(k, [x]); }); return [...m.values()].map(l => ({ id: l[0].id, date: l[0].date, amt: l.reduce((a, x) => a + x.amt, 0), l, pm: l[0].pm, note: [...new Set(l.map(x => x.note).filter(Boolean))].join('\n') })); };
const record = (M, id) => { const ms = M.mems.filter(m => m.stu === id), inv = ms.flatMap(m => M.memInvs(m)).sort((a, b) => a.mon < b.mon ? -1 : a.mon > b.mon ? 1 : 0), pays = H.payGroups(M, M.txs.filter(x => x.t === 'tui' && x.stu === id)); let sum = 0;
  /* after each payment: every fee up to that month, less everything paid so far */
  pays.forEach(p => { sum += p.amt; const upto = p.l.reduce((a, x) => x.mon > a ? x.mon : a, H.monOf(p.date)); p.left = Math.max(0, inv.reduce((a, i) => a + (i.mon <= upto ? i.fee : 0), 0) - sum); }); return { s: M.S.stu[id], ms, inv, pays, fee: inv.reduce((a, i) => a + i.fee, 0), paid: pays.reduce((a, p) => a + p.amt, 0), due: inv.reduce((a, i) => a + i.due, 0) }; };

H.studentRecord = record;
H.stamp = () => { const d = new Date(), h = d.getHours(); return `${H.date(H.iso(d))}, ${h % 12 || 12}:${H.pad(d.getMinutes())} ${h < 12 ? 'AM' : 'PM'}`; };
/* the student's sheet: figures, every payment with its note, then every month */
H.studentPdf = async (M, id) => H.pdfFile(await (async () => {
  const D = record(M, id), F = '"Noto Sans Bengali","Hind Siliguri",sans-serif', W = 1240, HH = 1754, P = 84, IN = W - P * 2; try { await Promise.all(['400 24px ' + F, '600 24px ' + F].map(f => document.fonts.load(f, 'Aa৳অ১'))); } catch { }
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), pages = []; cv.width = W; cv.height = HH; let y = 0;
  const E = f => H.inEnglish(f), font = (w, s) => g.font = `${w} ${s}px ${F}`, put = (t, x, yy, o = {}) => { font(o.w || 400, o.s || 22); g.fillStyle = o.c || '#14201b'; g.textAlign = o.r ? 'right' : 'left'; let s = String(t); if (o.max) while (s.length > 1 && g.measureText(s).width > o.max) s = s.slice(0, -2) + '…'; g.fillText(s, x, yy); }, line = (yy, c, h = 1) => { g.fillStyle = c; g.fillRect(P, yy, IN, h); };
  const wrap = (t, w, s) => { font(400, s); const out = []; for (const para of t.split('\n')) { let cur = ''; for (const word of para.split(' ')) { const n = cur ? cur + ' ' + word : word; if (g.measureText(n).width > w && cur) { out.push(cur); cur = word; } else cur = n; } out.push(cur); } return out; };
  const start = () => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, HH); g.fillStyle = '#0e3b2c'; g.fillRect(0, 0, W, 14); g.textBaseline = 'alphabetic'; y = 90; };
  const done = async () => { line(HH - 96, '#c9d2cd'); put('Generated on ' + E(H.stamp), P, HH - 58, { s: 19, c: '#5b6862' }); put('Page ' + (pages.length + 1), W - P, HH - 58, { s: 19, c: '#5b6862', r: 1 }); pages.push(await H.pdfPage(cv)); };
  const room = async (h, head) => { if (y + h > HH - 120) { await done(); start(); if (head) head(); } };
  const cols1 = [[0, 'No.'], [60, 'Paid on'], [235, 'For'], [640, 'Method'], [880, 'Amount', 1], [IN, 'Left after', 1]], cols2 = [[0, 'Month'], [230, 'Batch'], [690, 'Fee', 1], [820, 'Paid', 1], [950, 'Due', 1], [IN, 'Status', 1]], header = c => () => { c.forEach(([x, t, r]) => put(t, P + x, y, { s: 19, w: 600, c: '#5b6862', r })); line(y + 12, '#14201b', 2); y += 46; };
  start(); const who = M.prefs.name;
  put('Tuition payment record', P, y, { s: 24, w: 600, c: '#0c7f55' }); if (who) put(who, W - P, y, { s: 24, w: 600, r: 1 }); y += 62; put(D.s.name, P, y, { s: 46, w: 600, max: IN }); y += 42;
  for (const m of D.ms) { put(E(() => [M.S.bat[m.bat].name, 'joined ' + H.date(m.join), H.isOpen(m) ? `${$(H.feeAt(m, M.mon))} a month` : 'left the batch'].join('   ·   ')), P, y, { s: 22, c: '#3c4a44', max: IN }); y += 34; }
  y += 16; const bw = (IN - 48) / 4; [['Total fees', $(D.fee)], ['Total paid', $(D.paid), '#0c7f55'], ['Still due', $(D.due), D.due ? '#b8303d' : '#0c7f55'], ['Times paid', String(D.pays.length)]].forEach(([t, , c], i) => { const x = P + i * (bw + 16); g.fillStyle = '#eef5f1'; g.beginPath(); g.roundRect(x, y, bw, 104, 14); g.fill(); put(t, x + 18, y + 36, { s: 19, c: '#5b6862' }); put(E(() => [$(D.fee), $(D.paid), $(D.due), String(D.pays.length)][i]), x + 18, y + 80, { s: 32, w: 600, c, max: bw - 30 }); }); y += 168;
  put('Payments', P, y, { s: 28, w: 600 }); y += 44; if (!D.pays.length) { put('No payment yet.', P, y); y += 40; } else { header(cols1)();
    for (let n = 0; n < D.pays.length; n++) { const p = D.pays[n], nt = p.note ? wrap(p.note, IN - 150, 21) : []; await room(44 + Math.min(nt.length, 30) * 30, header(cols1)); put(n + 1 + '.', P, y); put(E(() => H.date(p.date)), P + 60, y); put(E(() => [...new Set(p.l.map(x => x.mon))].map(m => H.monLong(m)).join(', ')), P + 235, y, { max: 385 }); put(p.pm || '', P + 640, y, { max: 120 }); put(E(() => $(p.amt)), P + 880, y, { r: 1, w: 600 }); put(E(() => $(p.left)), P + IN, y, { r: 1, c: p.left ? '#b8303d' : '#14201b' }); y += 32; for (let k = 0; k < nt.length; k++) { await room(30); if (!k) put('Note:', P + 60, y, { s: 21, w: 600, c: '#0c7f55' }); put(nt[k], P + 130, y, { s: 21, c: '#3c4a44' }); y += 30; } line(y - 12, '#e4e8e5'); y += 18; } }
  y += 30; await room(150); put('Month by month', P, y, { s: 28, w: 600 }); y += 44; header(cols2)();
  for (const i of D.inv) { await room(40, header(cols2)); const st = E(() => i.status === 'Partially Paid' || i.partial ? 'Part paid' : i.status); put(E(() => H.monLong(i.mon)), P, y); put(i.bat.name, P + 230, y, { max: 350 }); put(E(() => $(i.fee)), P + 690, y, { r: 1 }); put(E(() => $(i.paid)), P + 820, y, { r: 1 }); put(E(() => $(i.due)), P + 950, y, { r: 1, c: i.due ? '#b8303d' : '#14201b' }); put(st, P + IN, y, { r: 1 }); line(y + 13, '#e4e8e5'); y += 40; }
  await room(40); [['Total', 0], [E(() => $(D.fee)), 690, 1], [E(() => $(D.inv.reduce((a, i) => a + i.paid, 0))), 820, 1], [E(() => $(D.due)), 950, 1]].forEach(([t, x, r]) => put(t, P + x, y, { w: 600, r })); y += 60;
  const A = D.ms.flatMap(m => [...new Set(H.attOf(M, m.id).days.map(d => d[0].slice(0, 7)))].map(k => ({ k, b: M.S.bat[m.bat].name, t: H.attOf(M, m.id, k) }))).sort((a, b) => a.k < b.k ? -1 : 1), cols3 = [[0, 'Month'], [230, 'Batch'], [690, 'Classes', 1], [820, 'Present', 1], [950, 'Late', 1], [IN, 'Absent', 1]];
  if (A.length) { await room(150); put('Attendance', P, y, { s: 28, w: 600 }); y += 44; header(cols3)(); for (const a of A) { await room(40, header(cols3)); put(E(() => H.monLong(a.k)), P, y); put(a.b, P + 230, y, { max: 350 }); [[a.t.n, 690], [a.t.p, 820], [a.t.l, 950], [a.t.a, IN]].forEach(([v, x]) => put(v, P + x, y, { r: 1 })); line(y + 13, '#e4e8e5'); y += 40; } }
  await done(); return pages;
})());
const fileName = s => s.replace(/[^\p{L}\p{M}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim();
H.StudentFiles = ({ M, id }) => { const nm = () => fileName(`${M.S.stu[id].name} payments ${M.today}`) + '.pdf', can = typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File(['x'], 'a.pdf', { type: 'application/pdf' })] });
  return html`<div class="btns"><${Btn} icon="print" onClick=${async () => { H.toast('Preparing PDF'); await H.saveFile(nm(), await H.studentPdf(M, id)); }}>Payment record PDF<//>${can ? html`<${Btn} icon="send" onClick=${async () => { try { const f = new File([await H.studentPdf(M, id)], nm(), { type: 'application/pdf' }); await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') H.toast('Sharing did not work. Save the PDF and attach it.'); } }}>Share PDF<//>` : null}</div>`; };

/* ---------- one batch: a month, or everything since it began ---------- */
H.batchSets = (M, bat, mon) => {
  const b = M.S.bat[bat], ms = M.mems.filter(m => m.bat === bat), byN = (a, c) => a.stu.name.localeCompare(c.stu.name), dates = i => H.payGroups(M, i.pays).map(p => H.date(p.date) + (i.pays.length > 1 ? ` (${H.num(p.amt)})` : '')).join(', '), st = i => i.partial ? 'Part paid' : i.status;
  const row = (i, n) => [String(n + 1), i.stu.name, i.fee, i.paid, dates(i) || '–', i.due, st(i)], T = l => { const t = M.roll(l); return ['', 'Total', t.exp, t.rec, `${t.paid} of ${t.n} paid in full`, t.due, '']; }, C = 'No.|Student|Fee:m|Paid:m|Paid on|Due:m|Status';
  const att = m => { const n = H.attDays(M, bat, m).length, l = ms.map(x => ({ stu: M.S.stu[x.stu], t: H.attOf(M, x.id, m) })).filter(x => x.t.n).sort(byN); return n ? [{ title: 'Attendance, ' + H.monLong(m), sub: `${b.name}, ${n} ${n === 1 ? 'class' : 'classes'}`, cols: cols('No.|Student|Classes|Present|Late|Absent|Rate:p'), rows: l.map((x, i) => [String(i + 1), x.stu.name, String(x.t.n), String(x.t.p), String(x.t.l), String(x.t.a), x.t.rate]) }] : []; };
  if (mon) { const l = M.invs(mon, bat).sort(byN); return [{ title: b.name, sub: H.monLong(mon), cols: cols(C), rows: l.map(row), total: T(l) }, ...att(mon)]; }
  const all = ms.flatMap(m => M.memInvs(m)), mons = [...new Set(all.map(i => i.mon))].sort(), from = mons[0] || M.mon, sub = `${b.name}, ${H.monLong(from)} to ${H.monLong(last(mons) || M.mon)}`, tot = l => { const t = M.roll(l); return [t.exp, t.rec, t.due]; };
  return [{ title: 'Month by month', sub, cols: cols('Month|Students|Fees:m|Received:m|Due:m|Collected:p'), rows: mons.map(m => { const l = all.filter(i => i.mon === m), t = M.roll(l); return [H.monLong(m), String(l.length), t.exp, t.rec, t.due, t.rate]; }), total: ['Total', '', ...tot(all), M.roll(all).rate] },
    { title: 'Student totals', sub, cols: cols('No.|Student|Joined|Now|Fees:m|Paid:m|Due:m'), rows: ms.map(m => ({ m, stu: M.S.stu[m.stu] })).sort(byN).map(({ m, stu }, n) => [String(n + 1), stu.name, H.date(m.join), H.isOpen(m) ? 'In the batch' : 'Left', ...tot(M.memInvs(m))]), total: ['', 'Total', '', '', ...tot(all)] },
    ...mons.flatMap(m => { const l = all.filter(i => i.mon === m).sort(byN); return [{ title: H.monLong(m), sub: b.name, cols: cols(C), rows: l.map(row), total: T(l) }, ...att(m)]; })];
};
H.exportBatch = async (M, bat, mon, f) => {
  const s = H.inEnglish(() => H.batchSets(M, bat, mon)), b = M.S.bat[bat]; if (!s[0].rows.length) return H.toast(mon ? 'No fees in that month' : 'Nothing to report yet');
  const name = fileName(`${b.name} ${mon ? H.inEnglish(() => H.monLong(mon)) : 'full record'} ${M.today}`);
  if (f === 'xlsx') return H.saveFile(name + '.xlsx', H.xlsx(s)); H.toast('Preparing PDF'); H.saveFile(name + '.pdf', await H.pdf(s));
};
H.BatchFiles = ({ M, bat }) => { const mons = [...new Set(M.mems.filter(m => m.bat === bat).flatMap(m => M.memMonths(m)))].sort().reverse(), [k, setK] = useState(mons.includes(H.U.mon) ? H.U.mon : mons[0] || '');
  return html`<${H.Card} title="Batch record as PDF"><${Select} aria-label="Period" value=${k} onChange=${setK} opts=${[...mons.map(m => [m, H.monLong(m)]), ['', H.tr('Everything since the batch began')]]} /><p class="mut">${k ? 'Who paid, on which date and how much, in that month.' : 'Every month, every student and every payment date.'}</p><div class="btns"><${Btn} kind="pri" icon="print" onClick=${() => H.exportBatch(M, bat, k, 'pdf')}>PDF<//><${Btn} icon="chart" onClick=${() => H.exportBatch(M, bat, k, 'xlsx')}>Excel<//></div><//>`; };

/* ---------- payments with their notes, seen only on the student and the month ---------- */
H.PayRows = ({ M, list, batch }) => H.payGroups(M, list).reverse().map(p => html`<div class="payn" key=${p.id}>${p.l.map(x => html`<${Item} key=${x.id} title=${say`${H.monLong(x.mon)} fee`} sub=${[H.date(x.date), batch && M.S.bat[x.bat].name, x.pm].filter(Boolean).join(' · ')} val=${'+' + H.num(x.amt)} tone="good" onClick=${() => { if (H.U.sheets.length) H.close(); H.open('txview', { id: x.id }); }} />`)}${p.l.length > 1 ? html`<p class="cap"><span>${say`${$(p.amt)} given together`}</span></p>` : null}${p.note ? html`<p class="pnote"><${Icon} n="pen" s=${15} /><span>${p.note}</span></p>` : null}</div>`);

/* ---------- messages ---------- */
/* {…} are filled in from the student's record */
const TPL = [
  ['due', 'ফি বাকি', 'প্রিয় {নাম},\nতোমার টিউশন ফি বাকি আছে:\n{তালিকা}\nমোট বাকি {বাকি}। সুবিধামতো দিয়ে দিও। ধন্যবাদ।\n{আমি}'],
  ['month', 'মাস পূর্ণ', 'প্রিয় {নাম},\nতোমার {মাস} মাস পূর্ণ হয়েছে। এ মাসের ফি {ফি}। আগেরসহ মোট বাকি {বাকি}। সময়মতো দিয়ে দিও। ধন্যবাদ।\n{আমি}'],
  ['part', 'কিছু দিয়েছে', 'প্রিয় {নাম},\nতুমি {শেষ তারিখ} তারিখে {শেষ টাকা} দিয়েছ। এখনো {বাকি} বাকি আছে। বাকিটা সুবিধামতো দিয়ে দিও। ধন্যবাদ।\n{আমি}'],
  ['guard', 'অভিভাবককে', 'সম্মানিত অভিভাবক,\n{নাম}-এর টিউশন ফি বাকি আছে:\n{তালিকা}\nমোট বাকি {বাকি}। সুবিধামতো পরিশোধ করার অনুরোধ রইল। ধন্যবাদ।\n{আমি}'],
  ['paid', 'টাকা পেয়েছি', 'প্রিয় {নাম},\n{শেষ তারিখ} তারিখে তোমার {শেষ টাকা} পেয়েছি। এখন মোট বাকি {বাকি}। ধন্যবাদ।\n{আমি}'],
  ['absent', 'আসেনি', 'সম্মানিত অভিভাবক,\n{নাম} {তারিখ} তারিখের ক্লাসে আসেনি। কোনো সমস্যা থাকলে জানাবেন। ধন্যবাদ।\n{আমি}'],
  ['own', 'নিজের লেখা', 'প্রিয় {নাম},\n\n{আমি}'],
], WORDS = ['নাম', 'বাকি', 'তালিকা', 'মাস', 'ফি', 'শেষ টাকা', 'শেষ তারিখ', 'ব্যাচ', 'হাজিরা', 'তারিখ', 'আমি'];
H.MSGS = TPL; H.msgText = (M, k) => (M.prefs.msgs || {})[k] ?? TPL.find(t => t[0] === k)[2];
H.waLink = (n, t) => `https://wa.me/${n}?text=${encodeURIComponent(t)}`; H.smsLink = (n, t) => `sms:+${n}${/iP(hone|ad|od)/.test(navigator.userAgent) ? '&' : '?'}body=${encodeURIComponent(t)}`;
/* when a fee reminder was last opened for this student */
H.asked = (M, id, via) => { const s = M.S.stu[id], l = (s.asked || []).filter(a => !(a[0] === M.today && a[1] === via)); H.store.put([['stu', id, { ...s, asked: [...l, [M.today, via]].slice(-12) }]]); };
H.fillMsg = (M, id, t, day) => inBangla(() => { const D = record(M, id), due = D.inv.filter(i => i.due && i.mon <= M.mon), p = last(D.pays), cur = D.inv.filter(i => i.mon === M.mon), many = D.ms.length > 1, v = { 'নাম': D.s.name, 'বাকি': $(due.reduce((a, i) => a + i.due, 0)), 'তালিকা': due.map(i => `• ${many ? i.bat.name + ', ' : ''}${H.monLong(i.mon)}: ${$(i.due)}`).join('\n'), 'মাস': H.monLong(M.mon), 'ফি': $(cur.reduce((a, i) => a + i.fee, 0)), 'শেষ টাকা': p ? $(p.amt) : '', 'শেষ তারিখ': p ? H.date(p.date) : '', 'ব্যাচ': D.ms.filter(H.isOpen).map(m => M.S.bat[m.bat].name).join(', '), 'আমি': M.prefs.name || '', 'তারিখ': H.date(day || M.today), 'হাজিরা': (a => a.n ? say`${a.n} দিনের মধ্যে ${a.p} দিন` : '')(D.ms.map(m => H.attOf(M, m.id, M.mon)).reduce((a, x) => ({ n: a.n + x.n, p: a.p + x.p }), { n: 0, p: 0 })) }; return t.replace(/\{([^}]+)\}/g, (a, k) => k in v ? v[k] : a).replace(/\n{3,}/g, '\n\n').trim(); });
/* 01712-345678, ০১৭…, +880… all become 8801712345678 */
H.phone = s => { let d = String(s || '').replace(/[০-৯]/g, c => '০১২৩৪৫৬৭৮৯'.indexOf(c)); const plus = /^\s*(\+|00)/.test(d); d = d.replace(/\D/g, '').replace(/^00/, ''); if (/^01[3-9]\d{8}$/.test(d)) return '88' + d; if (/^1[3-9]\d{8}$/.test(d)) return '880' + d; if (/^8801[3-9]\d{8}$/.test(d)) return d; return plus && d.length >= 8 && d.length <= 15 && !d.startsWith('880') ? d : ''; };
S.msg = ({ M, id, k: k0, day }) => {
  const s = M.S.stu[id], mine = M.prefs.msgs || {}, tpl = k => mine[k] ?? TPL.find(t => t[0] === k)[2], D = record(M, id), hasPay = D.pays.length > 0, list = TPL.filter(t => t[0] === 'absent' ? k0 === 'absent' : hasPay || !['part', 'paid'].includes(t[0]));
  const [k, setK] = useState(k0 || (D.due ? 'due' : hasPay ? 'paid' : 'own')), [text, setText] = useState(() => H.fillMsg(M, id, tpl(k0 || (D.due ? 'due' : hasPay ? 'paid' : 'own')), day)), [ed, setEd] = useState(null), [wa, setWa] = useState(s.wa || s.phone || ''), [sm, setSm] = useState(s.phone || s.wa || ''), [err, setErr] = useState('');
  const pick = v => { setK(v); setEd(null); setText(H.fillMsg(M, id, tpl(v), day)); }, w = H.phone(wa), p = H.phone(sm), parts = text.length <= 70 ? 1 : Math.ceil(text.length / 67), body = encodeURIComponent(text);
  const keep = via => { const n = { ...s, wa: wa.trim(), phone: sm.trim() }, ask = !['paid', 'absent', 'own'].includes(k); if (ask) n.asked = [...(s.asked || []).filter(a => !(a[0] === M.today && a[1] === via)), [M.today, via]].slice(-12); if (ask || n.wa !== (s.wa || '') || n.phone !== (s.phone || '')) H.store.put([['stu', id, n]]); };
  const send = (ok, via) => e => { if (!ok || !text.trim()) { e.preventDefault(); return setErr(!ok ? 'Write a correct mobile number first, like 01712345678' : 'Write the message first'); } setErr(''); keep(via); };
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent);
  return html`<${Sheet} title=${say`Message to ${s.name}`}>
    <div class="chips">${list.map(([key, n]) => html`<button type="button" class="chip" key=${key} aria-pressed=${k === key} onClick=${() => pick(key)}>${n}</button>`)}</div>
    ${ed == null ? html`<textarea class="mtext" rows="8" aria-label=${H.tr('Message')} value=${text} onChange=${e => setText(e.target.value)}></textarea><p class="cap"><span>${say`${parts} SMS long`}</span><button type="button" class="link" onClick=${() => setEd(tpl(k))}>${H.tr('Change this for everyone')}</button></p>`
      : html`<div class="note"><b>${H.tr('Your own wording')}</b><p>${H.tr('Tap a word below to put it in. HISAB fills it in for each student.')}</p><textarea class="mtext" rows="7" id="mted" value=${ed} onChange=${e => setEd(e.target.value)}></textarea><div class="chips">${WORDS.map(x => html`<button type="button" class="chip" key=${x} onClick=${() => { const t = document.getElementById('mted'), a = t ? t.selectionStart : ed.length; setEd(ed.slice(0, a) + `{${x}}` + ed.slice(a)); }}>${x}</button>`)}</div><div class="btns"><${Btn} kind="pri sm" onClick=${() => { H.save([['set', 'prefs', { ...M.prefs, msgs: { ...mine, [k]: ed } }]], 'Wording saved'); setText(H.fillMsg(M, id, ed, day)); setEd(null); }}>Save<//><${Btn} kind="sm" onClick=${() => setEd(null)}>Cancel<//>${mine[k] != null ? html`<${Btn} kind="sm" onClick=${() => { const n = { ...mine }; delete n[k]; H.save([['set', 'prefs', { ...M.prefs, msgs: n }]], 'Back to the first wording'); setText(H.fillMsg(M, id, TPL.find(t => t[0] === k)[2], day)); setEd(null); }}>First wording<//>` : null}</div></div>`}
    <div class="two"><${Field} label="WhatsApp number"><${Text} inputMode="tel" value=${wa} onChange=${setWa} placeholder="01712345678" /><//><${Field} label="SMS number"><${Text} inputMode="tel" value=${sm} onChange=${setSm} placeholder="01712345678" /><//></div>
    ${err ? html`<p class="err" role="alert">${err}</p>` : null}
    <div class="sendb"><a class="btn wab" href=${w ? `https://wa.me/${w}?text=${body}` : '#'} target=${w ? '_blank' : null} rel="noopener" onClick=${send(w, 'WhatsApp')}><${Icon} n="send" s=${18} />${H.tr('Send on WhatsApp')}</a><a class="btn" href=${p ? `sms:+${p}${ios ? '&' : '?'}body=${body}` : '#'} onClick=${send(p, 'SMS')}><${Icon} n="phone" s=${18} />${H.tr('Send by SMS (offline)')}</a></div>
    <p class="mut">The app opens with the number and message ready. Press Send there. SMS works without internet and uses your SIM’s balance.</p><${Btn} kind="wide" icon="copy" onClick=${() => H.copy(text)}>Copy message<//><//>`;
};
}
