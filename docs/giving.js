/* Charity: money given (ordinary expenses in the charity category) and good deeds that cost nothing. */
{
const { useState } = React, { Page, Card, Btn, Item, Icon, Sheet, Field, Text, DateIn, TxDays } = H, P = H.pages, S = H.sheets, $ = H.money;
/* meaning in our own words, with the reference to look up: [Bangla, source, English, source] */
const SAY = [
  ['যারা আল্লাহর পথে খরচ করে, তাদের দান একটি বীজের মতো, যা থেকে সাতটি শীষ হয় আর প্রতিটি শীষে থাকে একশ দানা।', 'সূরা আল-বাকারা ২:২৬১', 'Giving in the way of Allah is like a grain that grows seven ears, with a hundred grains in each.', 'Qur’an 2:261'],
  ['যারা রাতে ও দিনে, গোপনে ও প্রকাশ্যে দান করে, তাদের পুরস্কার তাদের রবের কাছে।', 'সূরা আল-বাকারা ২:২৭৪', 'Those who give by night and day, secretly and openly, have their reward with their Lord.', 'Qur’an 2:274'],
  ['প্রকাশ্যে দান করা ভালো। আর গোপনে অভাবীকে দেওয়া আরও ভালো।', 'সূরা আল-বাকারা ২:২৭১', 'Giving openly is good. Giving to the needy in secret is better.', 'Qur’an 2:271'],
  ['দান করে কষ্ট দেওয়ার চেয়ে সুন্দর কথা আর ক্ষমা উত্তম।', 'সূরা আল-বাকারা ২:২৬৩', 'A kind word and forgiveness are better than charity followed by hurt.', 'Qur’an 2:263'],
  ['যা ভালোবাসেন তা থেকে খরচ না করা পর্যন্ত পূর্ণ নেকি পাওয়া যায় না।', 'সূরা আলে ইমরান ৩:৯২', 'Full goodness is not reached until you give from what you love.', 'Qur’an 3:92'],
  ['আপনি যা কিছু খরচ করেন, আল্লাহ তার বদলা দেন। তিনিই সেরা রিজিকদাতা।', 'সূরা সাবা ৩৪:৩৯', 'Whatever you give, Allah replaces it. He is the best of providers.', 'Qur’an 34:39'],
  ['দান করলে সম্পদ কমে না।', 'সহিহ মুসলিম ২৫৮৮', 'Charity does not reduce wealth.', 'Sahih Muslim 2588'],
  ['প্রতিটি ভালো কাজই সদকা।', 'সহিহ বুখারি ৬০২১', 'Every good deed is charity.', 'Sahih al-Bukhari 6021'],
  ['বান্দা যতক্ষণ তার ভাইকে সাহায্য করে, আল্লাহ ততক্ষণ তাকে সাহায্য করেন।', 'সহিহ মুসলিম ২৬৯৯', 'Allah helps a person as long as that person helps their brother.', 'Sahih Muslim 2699'],
  ['আল্লাহর কাছে সবচেয়ে প্রিয় আমল সেটাই, যা নিয়মিত করা হয়, পরিমাণে কম হলেও।', 'সহিহ বুখারি ৬৪৬৪', 'The deeds Allah loves most are the regular ones, even if small.', 'Sahih al-Bukhari 6464'],
];
const gave = x => x.t === 'exp' && (x.cat === 'charity' || x.sub === 'social-donations');
P.charity = ({ M }) => {
  const L = M.txs.filter(gave), sum = l => l.reduce((a, x) => a + x.amt, 0), mon = M.today.slice(0, 7), yr = M.today.slice(0, 4), [all, setAll] = useState(false);
  const q = SAY[Math.floor(H.mk(M.today).getTime() / 864e5) % SAY.length], [t, src] = H.dict ? q : q.slice(2), by = id => sum(L.filter(x => x.sub === id && x.date.startsWith(yr)));
  const good = Object.values(M.S.good).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.c || 0) - (a.c || 0)), add = sub => H.open('tx', { t: 'exp', cat: 'charity', sub });
  return html`<${Page} title="Charity"><section class="hero slim"><div class="avail"><span>Given this month</span><b>${$(sum(L.filter(x => x.date.startsWith(mon))))}</b><small>${say`This year ${$(sum(L.filter(x => x.date.startsWith(yr))))} · in all ${$(sum(L))}`}</small></div></section>
    <div class="ayah"><p>${t}</p><small>${src} · ${H.tr('meaning')}</small></div>
    <${Card} title="Give and write it down">${M.subs('charity').map(c => { const v = by(c.id); return html`<${Item} key=${c.id} icon=${c.icon} title=${c.name} sub=${v ? say`This year ${$(v)}` : null} onClick=${() => add(c.id)} right=${html`<${Icon} n="plus" s=${20} />`} />`; })}<//>
    <${Card} title="Help without money"><p class="mut">Gave blood, taught someone free, visited the sick. Good deeds count without spending too.</p><${Btn} kind="wide" icon="plus" onClick=${() => H.open('good')}>Write a good deed<//>
      ${(all ? good : good.slice(0, 5)).map(g => html`<${Item} key=${g.id} icon="heart" title=${g.title} sub=${H.date(g.date)} note=${g.note} onClick=${() => H.open('good', { id: g.id })} />`)}${!all && good.length > 5 ? html`<${Btn} kind="wide" onClick=${() => setAll(true)}>Show more<//>` : null}<//>
    ${L.length ? html`<${Card} title="What I gave"><${TxDays} M=${M} list=${L} step=${30} /><//>` : null}<//>`;
};
S.good = ({ M, id }) => {
  const g = M.S.good[id], [t, setT] = useState(g ? g.title : ''), [d, setD] = useState(g ? g.date : M.today), [n, setN] = useState(g ? g.note : ''), [err, setErr] = useState('');
  const save = () => { if (!t.trim()) return setErr('Write what you did'); if (!d) return setErr('Choose a valid date'); H.save([['good', id || H.id(), { ...(g || {}), title: t.trim().slice(0, 120), date: d, note: (n || '').trim() }]], 'Record saved'); H.close(); };
  return html`<${Sheet} title=${id ? 'Edit' : 'Write a good deed'} onSave=${save} foot=${id ? html`<${Btn} kind="danger" onClick=${() => { H.close(); H.save([['good', id, null]], 'Entry deleted'); }}>Delete<//>` : null}>
    <${Field} label="What did you do?"><${Text} value=${t} onChange=${v => { setT(v); setErr(''); }} placeholder=${H.tr('Gave blood')} /><//><div class="chips">${['Gave blood', 'Taught someone free', 'Visited the sick', 'Helped with someone’s work', 'Gave advice or time'].map(x => html`<button type="button" class="chip" key=${x} aria-pressed=${t === H.tr(x)} onClick=${() => { setT(H.tr(x)); setErr(''); }}>${H.tr(x)}</button>`)}</div>
    <div class="two"><${Field} label="Date"><${DateIn} value=${d} onChange=${setD} /><//></div><${Field} label="Notes"><${Text} area=${true} value=${n} onChange=${setN} placeholder=${H.tr('Whom, where')} /><//>${err ? html`<p class="err" role="alert">${err}</p>` : null}<//>`;
};
}
