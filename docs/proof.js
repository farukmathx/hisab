/* Proof: photos and files kept with an entry, or on their own.
   Files wait in the phone's own store (IndexedDB) until they are uploaded to the person's private folder. */
{
const { useState, useEffect, useRef } = React, { Sheet, Page, Card, Btn, IB, Item, Icon, Empty, Field, Text, DateIn, Select } = H, S = H.sheets, P = H.pages, LS = H.store.LS;
const MAX = 10 * 1048576, MIME = { pdf: 'application/pdf', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', xls: 'application/vnd.ms-excel', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', doc: 'application/msword', csv: 'text/csv', txt: 'text/plain', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif' };
const ext = n => (String(n).match(/\.([a-z0-9]+)$/i) || [])[1] || '', isImg = f => /^image\/(jpeg|png|webp)$/.test(f.m), on = () => !!(H.auth && H.auth.file && H.auth.ok() && !H.store.st.demo), uid = () => H.store.st.uid;
const safe = s => s.replace(/[^\p{L}\p{M}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim();
H.fileSize = b => b >= 1048576 ? H.dg((b / 1048576).toFixed(1)) + ' MB' : H.dg(Math.max(1, Math.round(b / 1024))) + ' KB';

/* ---- the phone's own store ---- */
let dbp; const idb = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open('hisab-files', 1); r.onupgradeneeded = () => r.result.createObjectStore('f', { keyPath: 'i' }); r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; no(r.error); }; }));
const run = async (mode, f) => { const d = await idb(); return new Promise((ok, no) => { const t = d.transaction('f', mode), q = f(t.objectStore('f')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); };
const load = i => run('readonly', s => s.get(i)), keep = r => run('readwrite', s => s.put(r)), drop = i => run('readwrite', s => s.delete(i)), every = () => run('readonly', s => s.getAll());
H.wipeFiles = () => new Promise(ok => { (dbp ? dbp.then(d => d.close()).catch(() => { }) : Promise.resolve()).then(() => { const r = indexedDB.deleteDatabase('hisab-files'); r.onsuccess = r.onerror = r.onblocked = ok; }); });

/* photos are made smaller, so a thousand of them still fit */
const shrink = async file => { try { const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 1800 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); const o = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .82)); return o && (o.size < file.size || !/jpe?g|png|webp/.test(file.type)) ? o : file; } catch { return file; } };
const take = async file => {
  const e = ext(file.name).toLowerCase(), m0 = MIME[e] || (Object.values(MIME).includes(file.type) ? file.type : ''); if (!m0) throw 'Only photos, PDF, Excel, Word, CSV and text files can be kept';
  const b = m0.startsWith('image/') ? await shrink(file) : file, m = m0.startsWith('image/') ? (Object.values(MIME).includes(b.type) ? b.type : m0) : m0; if (b.size > MAX) throw 'A file can be up to 10 MB';
  const n = m === 'image/jpeg' && !/^jpe?g$/.test(e) ? (file.name || 'photo').replace(/\.[^.]*$/, '') + '.jpg' : file.name || 'photo.jpg', f = { i: H.id() + H.id(), n: n.slice(0, 120), m, s: b.size };
  await keep({ i: f.i, uid: uid(), b: new Blob([await b.arrayBuffer()], { type: m }), up: 0, t: Date.now(), m }); return f;
};

/* ---- upload, once the entry holding the file is saved ---- */
const refs = () => { const s = new Set(), S = H.store.st.S; for (const k of ['tx', 'doc']) for (const id in S[k]) (S[k][id].files || []).forEach(f => s.add(f.i)); return s; };
let busy = false, again = 0; H.filesWaiting = 0;
const sync = async () => {
  if (busy || !on() || !H.store.st.ready) return; busy = true;
  try {
    const used = refs(), all = (await every()).filter(r => r.uid === uid()); let wait = all.filter(r => !r.up && used.has(r.i)); const was = H.filesWaiting; H.filesWaiting = wait.length;
    for (const r of all) if (!r.up && !used.has(r.i) && Date.now() - r.t > 864e5 && H.store.st.mode === 'cloud') await drop(r.i);
    const dk = `hisab:${uid()}:filedel`; for (const i of LS.get(dk) || []) { await H.auth.file.del(i); LS.set(dk, (LS.get(dk) || []).filter(x => x !== i)); }
    for (const r of wait) { await H.auth.file.put(r.i, r.b); await keep({ ...r, up: 1 }); H.filesWaiting--; again = 0; H.setU({}); }
    const old = all.filter(r => r.up).sort((a, b) => b.t - a.t).slice(150); for (const r of old) await drop(r.i);
    if (was !== H.filesWaiting) H.setU({});
  } catch (e) { if (on()) setTimeout(sync, Math.min(300000, 5000 * 2 ** again++)); }
  busy = false;
};
let t; const soon = () => { clearTimeout(t); t = setTimeout(sync, 700); }; H.store.sub(soon); addEventListener('online', soon); document.addEventListener('visibilitychange', () => { if (!document.hidden) soon(); });
/* the file itself: from this phone, else from the cloud */
const blobOf = async f => { let r = null; try { r = await load(f.i); } catch { } if (r) return r.b; const b = await H.auth.file.get(f.i), x = new Blob([b], { type: f.m }); keep({ i: f.i, uid: uid(), b: x, up: 1, t: Date.now(), m: f.m }).catch(() => { }); return x; };
H.fileBlob = blobOf; const urls = {}; const urlOf = async f => urls[f.i] || (urls[f.i] = URL.createObjectURL(await blobOf(f)));

/* ---- small pictures and the picker ---- */
const Thumb = ({ f, onClick, onX }) => { const [u, setU] = useState(urls[f.i] || ''), [bad, setBad] = useState(false), r = useRef();
  useEffect(() => { if (!isImg(f) || u) return; let live = true; const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); urlOf(f).then(x => live && setU(x), () => live && setBad(true)); } }, { rootMargin: '200px' }); io.observe(r.current); return () => { live = false; io.disconnect(); }; }, [f.i]);
  return html`<span class="th" ref=${r}><button type="button" onClick=${onClick} aria-label=${f.n}>${isImg(f) ? u ? html`<img src=${u} alt="" />` : html`<${Icon} n=${bad ? 'cloud' : 'camera'} />` : html`<${Icon} n="file" /><small>${(ext(f.n) || 'file').toUpperCase()}</small>`}</button>${onX ? html`<button type="button" class="thx" aria-label=${H.tr('Remove')} onClick=${onX}><${Icon} n="x" s=${15} /></button>` : null}</span>`; };
H.Thumbs = ({ files, title, onX, recs }) => files && files.length ? html`<div class="ths">${files.map((f, n) => html`<${Thumb} key=${f.i} f=${f} onClick=${() => H.open('fileview', { files, n, title, recs })} onX=${onX && (() => onX(f))} />`)}</div>` : null;
H.FilePick = ({ value = [], onChange, label = 'Proof (photo or file)', hint }) => {
  const cam = useRef(), any = useRef(), [w, setW] = useState(false), cur = useRef(value); cur.current = value; if (!on()) return null;
  const got = async e => { const l = [...e.target.files]; e.target.value = ''; if (!l.length) return; setW(true); const out = []; for (const x of l.slice(0, 10)) try { out.push(await take(x)); } catch (er) { H.toast(typeof er === 'string' ? er : 'The file could not be kept on this phone'); } setW(false); if (out.length) onChange([...cur.current, ...out]); };
  return html`<div class="fpick"><span class="fl">${H.tr(label)}</span><${H.Thumbs} files=${value} onX=${f => onChange(value.filter(x => x.i !== f.i))} />
    <div class="btns"><${Btn} icon="camera" disabled=${w} onClick=${() => cam.current.click()}>Take a photo<//><${Btn} icon="clip" disabled=${w} onClick=${() => any.current.click()}>Choose a file<//></div>${hint ? html`<p class="mut">${hint}</p>` : null}
    <input ref=${cam} type="file" class="fcam" accept="image/*" capture="environment" hidden onChange=${got} /><input ref=${any} type="file" class="fany" accept="image/*,.pdf,.xlsx,.xls,.docx,.doc,.csv,.txt" multiple hidden onChange=${got} /></div>`; };

/* ---- one entry's proof, on its own sheet ---- */
/* a payment shared between months is one act, so its proof belongs to every part */
const mates = (M, x) => x.g ? M.txs.filter(y => y.g === x.g) : [x];
H.EntryProof = ({ M, x }) => { if (!on()) return null; const l = x.files || [];
  return html`<div class="fpick">${l.length ? html`<h3>Proof</h3><${H.Thumbs} files=${l} title=${H.txInfo(M, x).title} recs="1" />` : null}<${H.FilePick} label=${l.length ? 'Add more' : 'Proof (photo or file)'} onChange=${f => H.save(mates(M, x).map(y => ['tx', y.id, { ...y, files: [...(y.files || []), ...f] }]), 'Proof saved')} />${l.length ? html`<${Btn} kind="wide" icon="print" onClick=${async () => { H.toast('Preparing PDF'); try { await H.saveFile(safe(`proof ${H.txInfo(M, x).title} ${x.date}`) + '.pdf', await H.proofPdf(M, x)); } catch { H.toast('The photo could not be loaded. Check the internet.'); } }}>Proof as PDF<//>` : null}</div>`; };
const forget = f => { const M = H.M, ch = []; for (const k of ['tx', 'doc']) for (const r of Object.values(M.S[k])) if ((r.files || []).some(x => x.i === f.i)) ch.push([k, r.id, { ...r, files: r.files.filter(x => x.i !== f.i) }]); H.store.put(ch); drop(f.i).catch(() => { }); const dk = `hisab:${uid()}:filedel`; LS.set(dk, [...(LS.get(dk) || []), f.i]); soon(); };
S.fileview = ({ files, n: n0, title, recs }) => {
  const [n, setN] = useState(n0 || 0), f = files[n], [u, setU] = useState(''), [bad, setBad] = useState(false); useEffect(() => { let live = true; setU(''); setBad(false); urlOf(f).then(x => live && setU(x), () => live && setBad(true)); return () => { live = false; }; }, [f.i]);
  const share = async () => { try { const b = await blobOf(f); await navigator.share({ files: [new File([b], f.n, { type: f.m })] }); } catch (e) { if (e && e.name !== 'AbortError') H.toast('Sharing did not work. Save the file and send it.'); } }, can = typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File(['x'], isImg(f) ? 'a.jpg' : f.n, { type: f.m })] });
  return html`<${Sheet} title=${title || 'Proof'}><div class="fv">${bad ? html`<p class="err">${H.tr('The file could not be loaded. Check the internet and open it again.')}</p>` : !u ? html`<p class="mut">${H.tr('Loading')}</p>` : isImg(f) ? html`<a href=${u} target="_blank" rel="noopener"><img src=${u} alt=${f.n} /></a>` : html`<div class="fdoc"><${Icon} n="file" s=${54} /><b>${f.n}</b></div>`}</div>
    <p class="cap"><span>${f.n}</span><span>${H.fileSize(f.s)}</span></p>${files.length > 1 ? html`<div class="dpick"><${IB} icon="left" label="Previous" disabled=${!n} onClick=${() => setN(n - 1)} /><span>${H.dg(n + 1)} / ${H.dg(files.length)}</span><${IB} icon="right" label="Next" disabled=${n === files.length - 1} onClick=${() => setN(n + 1)} /></div>` : null}
    ${u ? html`<div class="btns">${can ? html`<${Btn} kind="pri" icon="send" onClick=${share}>Send<//>` : null}<${Btn} icon="download" onClick=${async () => H.saveFile(safe(f.n), await blobOf(f))}>Save to phone<//></div>` : null}
    ${recs ? html`<${Btn} kind="danger" icon="trash" onClick=${() => H.ask({ title: 'Delete this proof?', text: 'The file is deleted for good and cannot be brought back. The entry itself stays.', acts: [{ label: 'Delete', bad: true, fn: () => { H.close(); forget(f); H.toast('File deleted'); } }] })}>Delete this file<//>` : null}<//>`;
};

/* ---- a file on its own ---- */
S.doc = ({ M, id }) => {
  const d = M.S.doc[id], [n, setN] = useState(d ? d.title : ''), [dt, setDt] = useState(d ? d.date : M.today), [nt, setNt] = useState(d ? d.note : ''), [fs, setFs] = useState(d ? d.files || [] : []), [err, setErr] = useState('');
  const save = () => { if (!fs.length) return setErr('Add a photo or a file first'); if (!dt) return setErr('Choose a valid date'); H.save([['doc', id || H.id(), { title: n.trim() || fs[0].n.replace(/\.[^.]*$/, ''), date: dt, note: (nt || '').trim(), files: fs }]], 'File kept'); H.close(); };
  return html`<${Sheet} title=${id ? 'Edit' : 'Keep a file'} onSave=${save} foot=${id ? html`<${Btn} kind="danger" onClick=${() => H.ask({ title: 'Delete this and its files?', text: 'The files are deleted for good and cannot be brought back.', acts: [{ label: 'Delete', bad: true, fn: () => { H.close(); (d.files || []).forEach(forget); H.store.put([['doc', id, null]]); H.toast('File deleted'); } }] })}>Delete<//>` : null}>
    <${H.FilePick} value=${fs} onChange=${v => { setFs(v); setErr(''); }} label="Photo or file" /><${Field} label="What is it?"><${Text} value=${n} onChange=${setN} placeholder=${H.tr('Money given to Karim')} /><//><div class="two"><${Field} label="Date"><${DateIn} value=${dt} onChange=${setDt} /><//></div><${Field} label="Notes"><${Text} area=${true} value=${nt} onChange=${setNt} /><//>${err ? html`<p class="err" role="alert">${err}</p>` : null}<//>`;
};
/* every file in one place */
H.proofs = M => { const seen = new Set(), L = []; for (const x of M.txs) { if (!(x.files || []).length || x.g && seen.has(x.g)) continue; if (x.g) seen.add(x.g); const i = H.txInfo(M, x), a = mates(M, x).reduce((s, y) => s + y.amt, 0); L.push({ k: 'tx', id: x.id, x, date: x.date, title: i.title, sub: i.type, amt: a, files: x.files, note: x.note || '' }); } for (const d of Object.values(M.S.doc)) if ((d.files || []).length) L.push({ k: 'doc', id: d.id, date: d.date, title: d.title, sub: H.tr('File on its own'), files: d.files, note: d.note || '' }); return L.sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0); };
P.files = ({ M }) => {
  const [q, setQ] = useState(''), [n, setN] = useState(30), k = q.trim().toLowerCase(), all = H.proofs(M), L = all.filter(r => !k || [r.title, r.sub, r.note, r.amt ? r.amt / 100 : '', H.date(r.date), r.date, ...r.files.map(f => f.n)].join(' ').toLowerCase().includes(k));
  if (!on()) return html`<${Page} title="Proof and files"><${Empty} icon="clip" title="Files need your own HISAB account" text="Open HISAB on your website and sign in to keep photos and files." /><//>`;
  return html`<${Page} title="Proof and files" sub=${all.length ? say`${all.reduce((a, r) => a + r.files.length, 0)} files` : ''}><${Btn} kind="pri wide" icon="plus" onClick=${() => H.open('doc')}>Keep a file<//>
    ${H.filesWaiting ? html`<p class="warn">${say`${H.filesWaiting} waiting to upload. They go up when there is internet.`}</p>` : null}
    ${!all.length ? html`<${Empty} icon="clip" title="No proof kept yet" text="Add a photo while saving an expense, a fee or a loan. bKash screenshots and handwritten notes both work." />` : html`<div class="srch"><${Icon} n="search" s=${18} /><input type="search" placeholder="Name, amount or date" aria-label="Search files" value=${q} onChange=${e => setQ(e.target.value)} /></div>
    ${L.slice(0, n).map(r => html`<${Card} key=${r.k + r.id}><${Item} title=${r.title} sub=${[H.date(r.date), r.sub].join(' · ')} val=${r.amt ? H.money(r.amt) : null} onClick=${() => H.open(r.k === 'tx' ? 'txview' : 'doc', { id: r.id })} /><${H.Thumbs} files=${r.files} title=${r.title} recs="1" />${r.note && r.k === 'doc' ? html`<p class="mut">${r.note}</p>` : null}<//>`)}${!L.length ? html`<p class="mut">Nothing matches.</p>` : null}${L.length > n ? html`<${Btn} kind="wide" onClick=${() => setN(n + 30)}>Show more<//>` : null}`}<//>`;
};

/* ---- copies ---- */
H.FilesCopy = ({ M }) => { const L = on() ? H.proofs(M) : [], ys = [...new Set(L.map(r => r.date.slice(0, 4)))], [yr, setYr] = useState(''), [w, setW] = useState(''); if (!L.length) return null; const R = L.filter(r => !yr || r.date.startsWith(yr)), fs = R.flatMap(r => r.files.map(f => ({ f, r }))), size = fs.reduce((a, x) => a + x.f.s, 0);
  const go = async () => { const out = [], names = new Set(); let miss = 0; for (let i = 0; i < fs.length; i++) { setW(say`${i + 1} of ${fs.length}`); const { f, r } = fs[i]; try { const e = ext(f.n) || 'jpg', b0 = safe(`${r.date} ${r.title}${r.amt ? ' ' + r.amt / 100 : ''}`).slice(0, 90); let n = `${b0}.${e}`, c = 2; while (names.has(n)) n = `${b0} (${c++}).${e}`; names.add(n); out.push([n, new Uint8Array(await (await blobOf(f)).arrayBuffer())]); } catch { miss++; } } setW(''); if (out.length) await H.saveFile(`HISAB files ${yr || 'all'} ${M.today}.zip`, H.zip(out, 'application/zip')); if (miss) H.toast(say`${miss} files could not be loaded. Check the internet and try again.`); };
  return html`<${Card} title="Photos and files"><p class="mut">The backup file does not hold photos. Save them here as one ZIP and keep it in Google Drive.</p>${ys.length > 1 ? html`<${Select} aria-label="Period" value=${yr} onChange=${setYr} opts=${[['', 'Everything'], ...ys.map(y => [y, say`Year ${y}`])]} />` : null}<p class="cap"><span>${say`${fs.length} files`}</span><span>${H.fileSize(size)}</span></p>${size > 3e8 ? html`<p class="warn">${H.tr('That is a lot for a phone. Choose one year.')}</p>` : null}<${Btn} icon="download" disabled=${!!w} onClick=${go}>${w || 'Save all files (ZIP)'}<//><//>`; };
H.proofPdf = async (M, x) => {
  const F = '"Noto Sans Bengali","Hind Siliguri",sans-serif', W = 1240, HH = 1754, X = 84, cv = document.createElement('canvas'), g = cv.getContext('2d'), pages = []; cv.width = W; cv.height = HH; try { await Promise.all(['400 24px ' + F, '600 24px ' + F].map(f => document.fonts.load(f, 'Aa৳অ১'))); } catch { }
  const put = (t, a, y, s, w = 400, c = '#14201b', al = 'left', max) => { g.font = `${w} ${s}px ${F}`; g.fillStyle = c; g.textAlign = al; let v = String(t); if (max) while (v.length > 1 && g.measureText(v).width > max) v = v.slice(0, -2) + '…'; g.fillText(v, a, y); }, start = () => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, HH); g.fillStyle = '#0e3b2c'; g.fillRect(0, 0, W, 14); }, done = async () => { put('Generated on ' + H.inEnglish(H.stamp), X, HH - 44, 19, 400, '#5b6862'); put('Page ' + (pages.length + 1), W - X, HH - 44, 19, 400, '#5b6862', 'right'); pages.push(await H.pdfPage(cv)); };
  const ms = mates(M, x), amt = ms.reduce((a, y) => a + y.amt, 0), acc = a => (M.acc[a] || {}).name, rows = H.inEnglish(() => { const i = H.txInfo(M, x); return [['Date', H.date(x.date)], ['Type', i.type], ['Name', i.title], ['Amount', H.money(amt)], x.t === 'tui' && ['For', ms.map(y => H.monLong(y.mon)).sort().join(', ')], !x.pre && acc(x.acc) && ['Account', acc(x.acc) + (x.to ? ' to ' + acc(x.to) : '')], x.pm && ['Method', x.pm], x.desc && x.desc !== i.title && ['Description', x.desc], x.note && ['Note', x.note.replace(/\n/g, ' ')], x.due && ['Return by', H.date(x.due)], x.c && ['First recorded', new Date(x.c).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })]].filter(Boolean); });
  start(); let y = 90; put('Proof of entry', X, y, 38, 600); put(M.prefs.name || 'HISAB', W - X, y, 26, 600, '#0e3b2c', 'right'); y += 62; for (const [k, v] of rows) { put(k, X, y, 23, 400, '#5b6862'); put(v, X + 220, y, 24, 600, '#14201b', 'left', W - X * 2 - 220); y += 40; } y += 6;
  const imgs = x.files.filter(isImg), rest = x.files.filter(f => !isImg(f)); if (rest.length) { put('Other files kept with this entry: ' + rest.map(f => f.n).join(', '), X, y, 21, 400, '#5b6862', 'left', W - X * 2); y += 34; }
  for (let i = 0; i < imgs.length; i++) { if (i) { await done(); start(); y = 60; } const b = await createImageBitmap(await blobOf(imgs[i])), mw = W - X * 2, mh = HH - 100 - y, k = Math.min(mw / b.width, mh / b.height, 2), w = b.width * k, h = b.height * k; g.drawImage(b, (W - w) / 2, y, w, h); g.strokeStyle = '#c9d2cd'; g.strokeRect((W - w) / 2, y, w, h); }
  await done(); return H.pdfFile(pages);
};
}
