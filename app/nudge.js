/* The savings window shown when HISAB is opened: a new message each time, the person's own progress and quick amounts. */
{
const { useEffect, useRef } = React, { Icon, IB, Btn, Bar } = H, LS = H.store.LS, KEY = 'hisab:nudge';
/* [icon, Bangla heading, Bangla text, English heading, English text] */
const L = H.NUDGES = `
coffee|দিনে মাত্র ২০ টাকা|দিনে ২০ টাকা রাখলে এক বছরে হয় ৭,৩০০ টাকা। আজকের ২০ টাকা দিয়ে শুরু হোক।|Only 20 taka a day|Put away 20 taka a day and a year makes 7,300. Start with today’s 20.
star|আগে নিজেকে দিন|মাসের সব বিল দেওয়ার আগে নিজের জন্য একটু সরিয়ে রাখুন। যা থাকবে, খরচ হোক সেটা থেকে।|Pay yourself first|Set a little aside for yourself before the bills. Spend from what remains.
shield|ঝড়ের আগে ছাতা|অসুখ বা টিউশন ছাড়া একটা মাস হঠাৎ আসে। তখন এই জমানো টাকাই ছাতা হবে।|An umbrella before the rain|Illness or a month without tuition comes unannounced. Savings are the umbrella.
cap|ক্লাসের মতোই|একদিনে কেউ গণিত শেখে না, রোজ একটু করে শেখে। সঞ্চয়ও ঠিক তাই।|Just like class|Nobody learns maths in a day. Saving works the same way, a little at a time.
target|একটা নাম দিন|“কিছু টাকা জমাব” ভুলে যাওয়া সহজ। “ল্যাপটপের জন্য জমাচ্ছি” ভোলা কঠিন।|Give it a name|“I will save something” is easy to forget. “Saving for a laptop” is not.
pig|ছোট টাকাও টাকা|৫০ টাকা ছোট লাগে? রোজ রাখলে বছরে ১৮,২৫০ টাকা।|Small money is money|Does 50 taka look small? Kept daily, it is 18,250 in a year.
heart|পরিবারের জন্য|আজ সরিয়ে রাখা টাকাটা একদিন পরিবারের কারও মুখে হাসি আনবে।|For the family|What you set aside today will one day make someone at home smile.
star|আজকের আপনি, আগামীর বন্ধু|আগামী বছরের আপনি আজকের আপনাকে ধন্যবাদ দেবে। শুধু একটু রেখে দিন।|A friend to your future self|Next year’s you will thank today’s you. Just keep a little.
wallet|ফি পেলেন? একটু সরান|টিউশন ফি হাতে এলেই দশ ভাগের এক ভাগ আলাদা করুন। পরে করব ভাবলে আর হয় না।|Got a fee? Move some|When a tuition fee arrives, set a tenth apart straight away. Later rarely comes.
flame|ধারাটা ভাঙবেন না|কত রাখলেন তার চেয়ে বড় কথা নিয়মিত রাখলেন কি না। আজ ১০ টাকা হলেও রাখুন।|Keep the chain going|Being regular matters more than the amount. Even 10 taka counts today.
burger|আজ একটা কম|আজ বাইরের একটা নাস্তা কম হলে সেই টাকাটা কোথায় যাবে? সোজা সঞ্চয়ে।|One less today|If you skip one snack out today, send that money straight to savings.
gift|নিজেকে একটা উপহার|সবচেয়ে ভালো উপহার নিশ্চিন্ত একটা রাত। সঞ্চয় সেটা এনে দেয়।|A gift to yourself|The best gift is a night without worry. Savings bring it.
book|যোগের সহজ অঙ্ক|১০০ + ১০০ + ১০০… রোজ একবার লিখলে বছর শেষে উত্তর ৩৬,৫০০।|A simple sum|100 + 100 + 100… written once a day, the answer after a year is 36,500.
home|ইট একটা একটা করে|বাড়ি এক দিনে হয় না, ইট একটা একটা করে বসে। আজ একটা ইট রাখুন।|Brick by brick|A house is not built in a day. Lay one brick today.
plane|স্বপ্নের টিকিট|যেখানে যেতে চান, তার ভাড়াটা আজ থেকেই একটু একটু করে জমুক।|Ticket to a dream|Let the fare to the place you dream of start growing today.
shield|ধার না করে চলা|জরুরি সময়ে কারও কাছে হাত না পাতার শক্তিটা আসে সঞ্চয় থেকে।|No need to borrow|The strength to manage without borrowing comes from savings.
star|শুরুটাই কঠিন|প্রথম টাকাটা রাখা সবচেয়ে কঠিন। তারপর জমতে দেখলে নিজেরই ভালো লাগে।|Starting is the hard part|The first taka is the hardest. After that, watching it grow is a pleasure.
bus|হেঁটে জমান|কাছের পথটা আজ হেঁটে গেলে রিকশা ভাড়াটা সঞ্চয়ে দিন। শরীরও ভালো, পকেটও ভালো।|Walk and save|Walk the short trip today and save the fare. Good for you and your pocket.
target|লক্ষ্য দেখা যাচ্ছে|একবারে পুরোটা ভাববেন না। শুধু আজকের অংশটুকু ভাবুন।|The goal is in sight|Do not think of the whole amount. Think only of today’s part.
gift|ঈদের আগে নিশ্চিন্ত|ঈদের খরচ প্রতি বছর আসে। এখন থেকে মাসে ৫০০ রাখলে বছরে ৬,০০০ তৈরি।|Easy before Eid|Eid comes every year. At 500 a month, 6,000 is ready in a year.
pen|লিখলে জমে|যে টাকা লেখা হয় সে টাকা হারায় না। আজকের সঞ্চয়টাও লিখে ফেলুন।|Written money stays|Money that is written down does not get lost. Write today’s saving too.
heart|তুলনা নয়|কে কত জমাল তা নয়, গত মাসের আপনার চেয়ে একটু এগোলেই হলো।|No comparing|Never mind what others save. Do a little better than last month’s you.
coffee|এক কাপ চায়ের দাম|রোজ এক কাপ চায়ের দাম ১০ টাকা রাখলে বছরে ৩,৬৫০ টাকা। চা-ও চলুক, সঞ্চয়ও চলুক।|The price of one tea|Ten taka a day, the price of a tea, is 3,650 a year. Keep the tea and the savings.
bolt|এখনই, ১০ সেকেন্ডে|সঞ্চয় লিখতে ১০ সেকেন্ড লাগে। নিচের একটা অঙ্ক চাপুন, হয়ে গেল।|Now, in 10 seconds|It takes 10 seconds to record. Tap an amount below and it is done.
edu|নিজের জন্য শেখা|একটা কোর্স, একটা বই, একটা পরীক্ষার ফি। সঞ্চয় থাকলে শেখা আটকায় না।|Learning for yourself|A course, a book, an exam fee. With savings, learning does not stop.
star|আপনি পারেন|একটা ক্লাসভর্তি ছাত্র সামলান যিনি, মাসে কয়েকটা টাকা আলাদা রাখা তাঁর কাছে কিছুই না।|You can do this|You manage a whole classroom. Setting aside a little each month is nothing.
bag|২৪ ঘণ্টার নিয়ম|কিছু কিনতে ইচ্ছে হলে এক দিন অপেক্ষা করুন। ইচ্ছে চলে গেলে টাকাটা সঞ্চয়ে দিন।|The 24-hour rule|Want to buy something? Wait a day. If the wish passes, save the money.
water|ফোঁটা ফোঁটায় কলসি|কলসি ভরে ফোঁটায় ফোঁটায়। আজকের ফোঁটাটা যেন বাদ না যায়।|Drop by drop|A pitcher fills drop by drop. Do not miss today’s drop.
wallet|খুচরাও কাজে লাগে|দিন শেষে পকেটের খুচরাগুলো আলাদা রাখুন। মাস শেষে গুনে অবাক হবেন।|Loose change counts|Keep the day’s loose change apart. The month-end count will surprise you.
shield|চাকরির বাইরের ভরসা|বেতন আসে মাসে একবার, কিন্তু সঞ্চয় পাশে থাকে প্রতিদিন।|Support beyond salary|Salary comes once a month. Savings stand beside you every day.
flame|আজ কাল নয়|“কাল থেকে শুরু করব” বললে কালও কাল থাকে। আজ একটু হোক।|Today, not tomorrow|“From tomorrow” stays tomorrow. Let it be a little today.
heart|না পারলেও সমস্যা নেই|এ সপ্তাহে টানাটানি? ঠিক আছে। আবার যেদিন পারবেন, সেদিন থেকেই শুরু।|It is all right if you cannot|A tight week? That is fine. Start again on the day you can.
target|অর্ধেক পথ সহজ|লক্ষ্যের অর্ধেক পার হলে বাকিটা তাড়াতাড়ি মনে হয়। আজ একটু কাছে যান।|Half way feels easy|Past half way, the rest seems quick. Move a little closer today.
book|গড়ের অঙ্ক|দিনে গড়ে ৩০ টাকা কম খরচ হলে বছরে ১০,৯৫০ টাকা হাতে থাকে।|A sum on averages|Spend 30 taka less a day on average and 10,950 stays with you in a year.
home|ভাড়ার চাপ কমুক|এক মাসের ভাড়া আগে থেকে জমা থাকলে পুরো মাসটাই হালকা লাগে।|Less rent pressure|With one month’s rent already saved, the whole month feels lighter.
gift|ছোট জয়, বড় আনন্দ|প্রতিবার রাখা মানে নিজের কাছে দেওয়া একটা কথা রাখা।|Small wins|Each time you save, you keep a promise to yourself.
`.trim().split('\n').map(l => l.split('|'));

/* every message is seen once, in a mixed order, before any comes back */
const next = () => { let s = LS.get(KEY); if (!s || !Array.isArray(s.o) || !s.o.length || s.n !== L.length) { const last = s && s.last, o = L.map((_, i) => i); for (let i = o.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [o[i], o[j]] = [o[j], o[i]]; } if (o[0] === last) o.push(o.shift()); s = { n: L.length, o }; } const i = s.o.shift(); s.last = i; LS.set(KEY, s); return i; };
const words = i => { const m = L[i % L.length], b = H.lang === 'bn'; return { icon: m[0], head: m[b ? 1 : 3], text: m[b ? 2 : 4] }; };

H.sheets.nudge = ({ M, i }) => {
  const m = words(i), r = useRef(), s = M.month(M.mon), aim = M.prefs.saveGoal, g = M.goals.filter(x => !x.arch && x.target && x.left).sort((a, b) => b.pct - a.pct)[0], days = new Set(M.txs.filter(x => x.t === 'sav' && x.dir !== 'out' && H.monOf(x.date) === M.mon).map(x => x.date)).size;
  useEffect(() => { r.current.focus({ preventScroll: true }); const k = e => e.key === 'Escape' && H.close(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const go = amt => { H.close(); H.open('sav', { goal: g ? g.id : '', amt }); };
  return html`<div class="scrim mid" onMouseDown=${e => e.target === e.currentTarget && H.close()}><div class="nudge" role="dialog" aria-modal="true" aria-label=${m.head} tabIndex="-1" ref=${r}>
    <div class="ntop"><${IB} icon="x" label="Close" onClick=${H.close} /><${H.HelpBtn} k="nudge" /><span class="nic"><${Icon} n=${m.icon} s=${34} /></span><h2>${m.head}</h2><p>${m.text}</p></div>
    <div class="nbot">${g ? html`<div><p class="ncap"><b>${g.name}</b><span>${H.pct(g.pct)}</span></p><${Bar} p=${g.pct} tone="good" /><p class="cap"><span>${say`${H.money(g.saved)} of ${H.money(g.target)}`}</span><span>${say`${H.money(g.left)} to go`}</span></p></div>`
      : aim ? html`<div><p class="ncap"><b>${H.tr('This month')}</b><span>${say`${H.money(s.sav)} of your ${H.money(aim)} goal`}</span></p><${Bar} p=${Math.max(0, s.sav) / aim} tone="good" /></div>` : null}
      <p class="mut">${days ? say`You saved on ${days} ${days === 1 ? 'day' : 'days'} this month, ${H.money(s.sav)} in all.` : H.tr('Nothing saved yet this month. Today can be the first.')}</p>
      <div class="nam">${[20, 50, 100, 500].map(a => html`<button type="button" key=${a} onClick=${() => go(String(a))}>${H.money(a * 100)}</button>`)}</div>
      <${Btn} kind="pri wide" icon="pig" onClick=${() => go('')}>Save another amount<//>${!M.goals.length ? html`<${Btn} kind="wide" icon="target" onClick=${() => { H.close(); H.open('goal'); }}>Choose something to save for<//>` : null}</div></div></div>`;
};

/* shown on every opening, and on coming back after ten minutes away; never over unfinished work */
let hid = 0, shown = false;
const show = () => { const st = H.store.st, M = H.M; if (!st.ready || st.demo || !M || H.U.sheets.length || H.U.ask || document.hidden || H.auth && !H.auth.ok()) return false; if (H.backupDue(M) && Date.now() - (LS.get('hisab:bklater') || 0) > 3 * 864e5) { H.open('bkup'); return true; } if (!M.prefs.nudge) return false; H.open('nudge', { i: next() }); return true; };
H.nudgeStart = () => { if (!shown) { shown = true; setTimeout(show, 700); } };
document.addEventListener('visibilitychange', () => { if (document.hidden) hid = Date.now(); else if (shown && hid && Date.now() - hid > 600000) setTimeout(show, 500); });
/* one line for the phone notification, on Sundays and Thursdays */
H.nudgeLine = d => { const n = Math.round(Date.parse(d + 'T00:00:00Z') / 864e5), w = (n + 4) % 7; return w === 0 || w === 4 ? words(Math.floor(n / 7) * 2 + (w ? 1 : 0)).text : ''; };
}
