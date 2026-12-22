/* HISAB accounting engine. Pure functions only: no DOM, no storage.
   All money is stored as whole poisha (1 taka = 100), so sums never drift.

   Record kinds (every one is a map id -> record):
     acc  accounts          {id,name,icon,open,arch}
     cat  categories        {id,type:'inc'|'exp',name,icon,parent,arch,ne,ff}   ne = non-essential, ff = fast food
     tx   money movements   {id,t,amt,acc,date,pm,desc,note,c,u, ...}
            t:'inc' income    cat,src        t:'exp' expense  cat (parent), sub
            t:'tui' tuition   mem,stu,bat,mon   -> this one record IS the payment and the income entry
            t:'trf' transfer  to             t:'adj' balance correction (amt is signed)
            t:'sav' savings   dir:'in'|'out', goal, sub, stay (true = set aside inside the same account)
            t:'borrow'|'lend' person,due,pre (pre = happened before HISAB, account not touched)
            t:'repay'|'back'  debt
     bat  batches           {id,name,code,cls,subj,type,sched,start,fee,loc,desc,arch}
     stu  students          {id,name,cls,school,subj,guard,phone,note,arch}
     mem  memberships       {id,stu,bat,dueDay,fees:[{from,fee}],spans:[{from,to}]}
     inv  invoice override  id = mem-month, {fee,note}     every other invoice comes from the fee history
     bud  budgets           id = month without dash, or 'def', {tot,cats:{}}
     goal savings goals     {id,name,target,date,open,arch}
     rec  recurring         {id,type,amt,cat,sub,acc,desc,freq,next,on}
     doc  files on their own {id,title,date,note,files}     good  good deeds without money {id,title,date,note}
     set  settings          'prefs', 'dismiss' */
globalThis.H = globalThis.H || {};
if (!H.tr) { H.tr = H.tv = s => s; H.dg = String; globalThis.say = (s, ...v) => s.reduce((a, b, i) => a + (i ? v[i - 1] ?? '' : '') + b, ''); }
{
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const mk = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1, 12); };
const monOf = d => d.slice(0, 7);
const addMon = (m, n) => { const [y, k] = m.split('-').map(Number); const d = new Date(y, k - 1 + n, 1, 12); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
const dim = m => { const [y, k] = m.split('-').map(Number); return new Date(y, k, 0).getDate(); };
const monStart = m => m + '-01', monEnd = m => m + '-' + pad(dim(m));
const clampDay = (m, d) => m + '-' + pad(Math.min(Math.max(1, d), dim(m)));
const addDays = (s, n) => { const d = mk(s); d.setDate(d.getDate() + n); return iso(d); };
const days = (a, b) => Math.round((mk(b) - mk(a)) / 864e5);
const monsBetween = (a, b) => { const o = []; for (let m = a; m <= b && o.length < 600; m = addMon(m, 1)) o.push(m); return o; };
const KINDS = ['acc', 'cat', 'tx', 'bat', 'stu', 'mem', 'inv', 'bud', 'goal', 'rec', 'set', 'att', 'doc', 'good'];
const empty = () => Object.fromEntries(KINDS.map(k => [k, {}]));

/* ---------- defaults (kept in code; only changes are saved) ---------- */
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const ACC = [['cash', 'Cash', 'cash'], ['bkash', 'bKash', 'phone'], ['nagad', 'Nagad', 'phone'], ['rocket', 'Rocket', 'phone'], ['bank', 'Bank Account', 'bank']]
  .map(([id, name, icon], i) => ({ id, name, icon, open: 0, n: i }));
const INC = [['salary', 'School Salary', 'school'], ['tuition', 'Private Tuition', 'cap'], ['coaching', 'Coaching Income', 'users'], ['bonus', 'Festival Bonus', 'gift'], ['extra', 'Extra Teaching Income', 'edu'], ['otherinc', 'Other Income', 'wallet']];
const EXP = [
  ['food', 'Food & Dining', 'food', 'Burger*!:burger|Pizza*!:pizza|Pasta*!|Sandwich*!|Shawarma*!|French Fries*!|Fast Food*!:burger|Naan Roti:bread|Paratha:bread|Halim|Chicken Chap|Biryani|Rice & Meals|Snacks|Tea:coffee|Coffee:coffee|Juice*|Soft Drinks*:tea|Restaurant*|Food Delivery*|Other Food'],
  ['home', 'Family & Home', 'home', 'Money Sent to Family:send|House Rent:rent|Electricity Bill:bolt|Gas Bill:flame|Water Bill:water|Internet Bill:wifi|Mobile Recharge:phone|Household Essentials|Family Shopping|Home Maintenance:hammer|Other Household Expenses'],
  ['transport', 'Transportation', 'bus', 'Rickshaw:bike|CNG:car|Bus:bus|Train:train|Ride Sharing:car|Fuel:fuel|Other Transport'],
  ['clothing', 'Clothing & Shopping', 'shirt', 'Shirt:shirt|T-shirt:shirt|Pants|Shoes:shoe|Sandals:shoe|Watch*:watch|Accessories*|Perfume*|Clothing Shopping|Other Personal Shopping*'],
  ['care', 'Personal Care', 'care', 'Haircut:scissors|Skincare|Grooming|Toiletries|Personal Hygiene|Other Personal Care'],
  ['edu', 'Education & Teaching', 'edu', 'Photocopy / Photostat:copy|Printing:print|Student Worksheets:file|Books:book|Stationery:pen|Pens:pen|Papers:file|Teaching Materials|Online Courses|Educational Subscriptions|Exam Materials|Other Education Expenses'],
  ['health', 'Health & Fitness', 'health', 'Doctor Consultation|Medicine:med|Medical Tests|Hospital|Gym Membership:gym|Fitness Equipment:gym|Nutrition|Other Health Expenses'],
  ['fun', 'Entertainment & Lifestyle', 'fun', 'Movies*|Outing*|Friends Treat*|Travel*:plane|Games*:game|Digital Subscriptions*:tv|Personal Entertainment*'],
  ['fin', 'Financial Expenses', 'fin', 'Loan Repayment|Debt Payment|Bank Charges|Financial Fees|Other Financial Expenses'],
  ['save', 'Savings & Investments', 'pig', 'Emergency Fund|Personal Savings|Bank Savings|DPS|FDR|Investment|Other Savings'],
  ['social', 'Gifts & Social', 'gift', 'Gifts|Donations:heart|Social Events|Weddings|Family Occasions'],
  ['charity', 'Charity', 'heart', 'Sadaqah:heart|Helping People:hands|Mosque / Madrasa:book|Zakat:fin|Orphans & the Poor:users|Feeding Others:food|Fitra:gift|Other Charity'],
  ['misc', 'Other Expenses', 'other', 'Miscellaneous|Unexpected Expenses:warn|Other']];
const CAT = [];
INC.forEach(([id, name, icon], i) => CAT.push({ id, type: 'inc', name, icon, n: i }));
EXP.forEach(([id, name, icon, subs], i) => {
  CAT.push({ id, type: 'exp', name, icon, n: i });
  subs.split('|').forEach((s, j) => {
    const [a, ic] = s.split(':'), nm = a.replace(/[*!]/g, '');
    const o = { id: id + '-' + slug(nm), type: 'exp', name: nm, icon: ic || icon, parent: id, n: j };
    if (a.includes('*')) o.ne = true; if (a.includes('!')) o.ff = true; CAT.push(o);
  });
});
const PM = ['Cash', 'bKash', 'Nagad', 'Rocket', 'Bank Transfer', 'Other'];
const PM_OF = { cash: 'Cash', bkash: 'bKash', nagad: 'Nagad', rocket: 'Rocket', bank: 'Bank Transfer' };
const PREFS = { name: '', cur: '৳', dateFmt: 'D MMM YYYY', theme: 'dark', lang: 'bn', pushHour: 20, defAcc: 'cash', dueDay: 10, saveGoal: 0, nudge: true, rcpt: true,
  nt: { budget: true, tuition: true, recurring: true, report: true, goal: true, debt: true, daily: true, backup: true } };

/* ---------- small rules ---------- */
const feeAt = (mem, mon) => { let f = mem.fees[0]; for (const x of mem.fees) if (x.from <= mon) f = x; return f ? f.fee : 0; };
const setFee = (fees, from, fee) => [...fees.filter(f => f.from !== from), { from, fee }].sort((a, b) => a.from < b.from ? -1 : 1)
  .filter((f, i, a) => !i || a[i - 1].fee !== f.fee);
const inSpan = (mem, mon) => mem.spans.some(s => s.from <= mon && (!s.to || mon <= s.to));
const isOpen = mem => mem.spans.some(s => !s.to);
const closeSpans = (mem, last, why) => ({ ...mem, by: why, spans: mem.spans.map(s => s.to ? s : { ...s, to: last }).filter(s => s.from <= s.to) });
const openSpan = (mem, from) => {
  const prev = mem.spans.find(s => s.to && s.to >= addMon(from, -1));
  const spans = prev ? mem.spans.map(s => s === prev ? { from: s.from, to: null } : s) : [...mem.spans, { from, to: null }];
  const { by, ...r } = mem; return { ...r, spans };
};
/* the dates a recurring entry falls on, from r.next to `to` */
const occurrences = (r, to) => {
  const o = []; let d = r.next; const day = r.day || +r.next.slice(8);
  while (d && d <= to && o.length < 400) { o.push(d); d = nextDate(d, r.freq, day); }
  return o;
};
const nextDate = (d, freq, day) => freq === 'daily' ? addDays(d, 1) : freq === 'weekly' ? addDays(d, 7)
  : clampDay(addMon(monOf(d), freq === 'yearly' ? 12 : 1), day || +d.slice(8));

/* effect of one movement on account balances: [[account, +/- amount], ...] */
const effect = x => {
  switch (x.t) {
    case 'inc': case 'tui': case 'back': return [[x.acc, x.amt]];
    case 'exp': case 'repay': return [[x.acc, -x.amt]];
    case 'adj': return [[x.acc, x.amt]];
    case 'trf': return [[x.acc, -x.amt], [x.to, x.amt]];
    case 'sav': return x.stay ? [] : [[x.acc, x.dir === 'out' ? x.amt : -x.amt]];
    case 'borrow': return x.pre ? [] : [[x.acc, x.amt]];
    case 'lend': return x.pre ? [] : [[x.acc, -x.amt]];
  }
  return [];
};

/* ---------- the model: everything the screens read ---------- */
function model(S, today) {
  const M = { S, today, mon: monOf(today) };
  const over = (defs, saved) => { const o = {}; defs.forEach(d => o[d.id] = d); for (const k in saved) o[k] = { ...o[k], ...saved[k] }; return o; };
  M.prefs = { ...PREFS, ...S.set.prefs, nt: { ...PREFS.nt, ...(S.set.prefs || {}).nt } };
  M.dismiss = (S.set.dismiss || {}).keys || {};
  M.cat = over(CAT, S.cat); M.acc = over(ACC, S.acc);
  const byN = (a, b) => (a.n ?? 999) - (b.n ?? 999) || (a.name || '').localeCompare(b.name || '');
  M.cats = Object.values(M.cat).sort(byN); M.accs = Object.values(M.acc).sort(byN);
  M.parents = (type, arch) => M.cats.filter(c => c.type === type && !c.parent && (arch || !c.arch));
  M.subs = (p, arch) => M.cats.filter(c => c.parent === p && (arch || !c.arch));
  M.catName = id => (M.cat[id] || {}).name || 'Uncategorised';
  M.bats = Object.values(S.bat).sort(byN); M.stus = Object.values(S.stu).sort((a, b) => a.name.localeCompare(b.name));
  M.mems = Object.values(S.mem).filter(m => S.stu[m.stu] && S.bat[m.bat]);
  M.txs = Object.values(S.tx).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.c || 0) - (a.c || 0));

  /* accounts */
  const st = {}; M.accs.forEach(a => st[a.id] = { open: a.open || 0, in: 0, out: 0, bal: a.open || 0 });
  M.setAside = 0; M.savedTotal = 0; const goal = {}, debt = {}, pay = {};
  for (const x of M.txs) {
    for (const [a, v] of effect(x)) { const q = st[a] || (st[a] = { open: 0, in: 0, out: 0, bal: 0 }); q.bal += v; v > 0 ? q.in += v : q.out -= v; }
    if (x.t === 'sav') { const v = x.dir === 'out' ? -x.amt : x.amt; M.savedTotal += v; if (x.stay) M.setAside += v; const g = x.goal || ''; goal[g] = (goal[g] || 0) + v; }
    if (x.t === 'repay' || x.t === 'back') debt[x.debt] = (debt[x.debt] || 0) + x.amt;
    if (x.t === 'tui') { const k = x.mem + '|' + x.mon; (pay[k] || (pay[k] = [])).push(x); }
  }
  M.st = st; M.totalBal = Object.values(st).reduce((s, a) => s + a.bal, 0);
  M.available = M.totalBal - M.setAside;
  M.goals = Object.values(S.goal).sort(byN).map(g => ({ ...g, saved: (g.open || 0) + (goal[g.id] || 0) }));
  M.goals.forEach(g => {
    M.savedTotal += g.open || 0; g.left = Math.max(0, g.target - g.saved); g.pct = g.target ? Math.min(1, Math.max(0, g.saved / g.target)) : 0;
    if (g.date && g.left) { g.days = Math.max(0, days(today, g.date)); g.perDay = g.days ? Math.ceil(g.left / g.days / 100) * 100 : g.left; const ms = Math.max(1, g.days / 30.4375); g.perMon = Math.ceil(g.left / ms / 100) * 100; }
  });
  M.looseSaved = goal[''] || 0;
  M.debts = M.txs.filter(x => x.t === 'borrow' || x.t === 'lend').map(x => {
    const paid = debt[x.id] || 0, left = Math.max(0, x.amt - paid);
    return { ...x, paid, left, status: !left ? 'Settled' : x.due && x.due < today ? 'Overdue' : paid ? 'Partly paid' : 'Open' };
  });
  M.debt = Object.fromEntries(M.debts.map(d => [d.id, d]));

  /* totals for a date range */
  const memo = {};
  M.sum = (from, to) => memo[from + to] || (memo[from + to] = total(from, to));
  const total = (from, to) => {
    const r = { inc: 0, exp: 0, tui: 0, savIn: 0, savOut: 0, sav: 0, ne: 0, ff: 0, rec: 0, incBy: {}, expBy: {}, subBy: {}, n: 0, borrow: 0, lend: 0, repay: 0, back: 0 };
    for (const x of M.txs) {
      if (x.date > to) continue; if (x.date < from) break;
      r.n++;
      if (x.t === 'inc' || x.t === 'tui') { const c = x.t === 'tui' ? 'tuition' : x.cat; r.inc += x.amt; r.incBy[c] = (r.incBy[c] || 0) + x.amt; if (x.t === 'tui') r.tui += x.amt; }
      else if (x.t === 'exp') {
        const s = M.cat[x.sub], p = x.cat; r.exp += x.amt; r.expBy[p] = (r.expBy[p] || 0) + x.amt;
        const k = x.sub || p; r.subBy[k] = (r.subBy[k] || 0) + x.amt;
        if ((s || M.cat[p] || {}).ne) r.ne += x.amt; if ((s || {}).ff) r.ff += x.amt; if (x.rec) r.rec += x.amt;
      }
      else if (x.t === 'sav') x.dir === 'out' ? r.savOut += x.amt : r.savIn += x.amt;
      else if (x.t in r) r[x.t] += x.amt;
    }
    r.sav = r.savIn - r.savOut; r.left = r.inc - r.exp - r.sav; r.net = r.inc - r.exp; r.rate = r.inc > 0 ? r.sav / r.inc : null;
    return r;
  };
  M.month = m => M.sum(monStart(m), monEnd(m));
  M.firstMon = M.txs.length ? monOf(M.txs[M.txs.length - 1].date) : M.mon;

  /* tuition */
  const invMemo = {};
  M.invoice = (mem, mon) => {
    const k = mem.id + '|' + mon; if (k in invMemo) return invMemo[k];
    const pays = pay[k] || [], active = inSpan(mem, mon), ov = S.inv[mem.id + '-' + mon];
    if (!active && !pays.length) return invMemo[k] = null;
    const paid = pays.reduce((s, p) => s + p.amt, 0), fee = ov ? ov.fee : active ? feeAt(mem, mon) : paid;
    const due = Math.max(0, fee - paid), dueDate = clampDay(mon, mem.dueDay || 10);
    const status = !due ? 'Paid' : today > dueDate ? 'Overdue' : paid ? 'Partially Paid' : 'Unpaid';
    return invMemo[k] = { mem, stu: S.stu[mem.stu], bat: S.bat[mem.bat], mon, fee, paid, due, dueDate, status, partial: paid > 0 && due > 0, adj: !!ov, pays, last: pays.length ? pays.reduce((a, p) => p.date > a ? p.date : a, '') : '' };
  };
  M.invs = (mon, bat) => M.mems.filter(m => !bat || m.bat === bat).map(m => M.invoice(m, mon)).filter(Boolean);
  M.memMonths = (mem, upTo) => {
    const s = new Set(); const end = upTo || M.mon;
    mem.spans.forEach(p => monsBetween(p.from, p.to && p.to < end ? p.to : end).forEach(m => s.add(m)));
    M.txs.forEach(x => { if (x.t === 'tui' && x.mem === mem.id) s.add(x.mon); });
    return [...s].sort();
  };
  M.memInvs = (mem, upTo) => M.memMonths(mem, upTo).map(m => M.invoice(mem, m)).filter(Boolean);
  M.roll = list => {
    const r = { exp: 0, rec: 0, due: 0, over: 0, n: list.length, paid: 0, unpaid: 0, partial: 0, overdue: 0 };
    list.forEach(i => { r.exp += i.fee; r.rec += i.paid; r.due += i.due; if (i.status === 'Overdue') { r.over += i.due; r.overdue++; } if (!i.due) r.paid++; else if (i.paid) r.partial++; else r.unpaid++; });
    r.rate = r.exp ? (r.exp - r.due) / r.exp : null; return r;
  };
  let dueCache; M.allDue = () => dueCache || (dueCache = M.mems.flatMap(m => M.memInvs(m)).filter(i => i.due > 0 && i.mon <= M.mon));
  M.activeMems = bat => M.mems.filter(m => (!bat || m.bat === bat) && isOpen(m));

  /* budgets */
  M.budget = mon => S.bud[mon.replace('-', '')] || S.bud.def || null;
  M.budgetRows = mon => {
    const b = M.budget(mon), s = M.month(mon); if (!b) return { rows: [], tot: null };
    const row = (id, amt, spent) => ({ id, amt, spent, left: amt - spent, pct: amt ? spent / amt : 0, lvl: level(amt ? spent / amt : 0) });
    return { rows: Object.entries(b.cats || {}).filter(e => e[1] > 0).map(([id, a]) => row(id, a, s.expBy[id] || 0)).sort((x, y) => y.pct - x.pct), tot: b.tot ? row('tot', b.tot, s.exp) : null };
  };

  /* recurring entries waiting for review */
  M.dueRec = Object.values(S.rec).filter(r => r.on !== false).flatMap(r => occurrences(r, today).map(d => ({ r, date: d, id: 'r' + r.id + d.replace(/-/g, '') }))).filter(o => !S.tx[o.id]).sort((a, b) => a.date < b.date ? -1 : 1);

  /* month against the month before; a running month is compared up to the same day */
  M.compare = mon => {
    const now = mon === M.mon, pm = addMon(mon, -1), d = now ? Math.min(+today.slice(8), dim(pm)) : dim(pm);
    return { cur: now ? M.sum(monStart(mon), today) : M.month(mon), prev: M.sum(monStart(pm), clampDay(pm, d)), full: M.month(pm), day: now ? +today.slice(8) : 0, pm };
  };
  M.daily = (from, to) => { const o = {}; for (const x of M.txs) if (x.t === 'exp' && x.date >= from && x.date <= to) o[x.date] = (o[x.date] || 0) + x.amt; const l = []; for (let d = from; d <= to; d = addDays(d, 1)) l.push({ d, v: o[d] || 0 }); return l; };
  /* month-end forecast: what is spent + everyday pace for the days left + recurring expenses still due this month */
  M.forecast = mon => {
    if (mon !== M.mon) return null; const s = M.month(mon), day = +today.slice(8), left = dim(mon) - day; let fixed = 0;
    for (const x of M.txs) if (x.t === 'exp' && x.date.startsWith(mon) && (x.rec || x.cat === 'home' || x.cat === 'fin') && x.sub !== 'home-householdessentials') fixed += x.amt;
    const paceX = (s.exp - fixed) / day, bills = Object.values(S.rec).filter(r => r.on !== false && r.type === 'exp').reduce((a, r) => a + occurrences(r, monEnd(mon)).filter(d => d.startsWith(mon) && !S.tx['r' + r.id + d.replace(/-/g, '')]).length * r.amt, 0), wh = v => Math.round(v / 100) * 100;
    const end = wh(s.exp + paceX * left + bills), b = M.budget(mon), lim = b && b.tot || 0; return s.exp ? { end, pace: wh(paceX), bills, lim, top: Math.max(end, lim, 1), safe: left && lim ? Math.max(0, Math.floor((lim - s.exp - bills) / left / 100) * 100) : 0 } : null;
  };
  M.insights = mon => insights(M, mon);
  M.health = mon => health(M, mon);
  M.notes = () => notes(M);
  return M;
}
const level = p => p >= 1 ? 3 : p >= .9 ? 2 : p >= .8 ? 1 : 0;

/* ---------- insights: each one is computed from records, none without data ---------- */
function insights(M, mon) {
  const { cur, prev, day } = M.compare(mon), o = [], $ = H.money, mn = H.monShort, by = day ? say` by day ${day}` : '';
  const add = (tone, w, text) => o.push({ tone, w, text });
  if (!cur.n && !M.invs(mon).length) return o;
  const { rows, tot } = M.budgetRows(mon);
  if (tot && tot.lvl) add(tot.lvl > 1 ? 'bad' : 'warn', 100, tot.pct >= 1 ? say`You are ${$(tot.spent - tot.amt)} over your monthly spending limit of ${$(tot.amt)}.` : say`${H.pct(tot.pct)} of your monthly spending limit is used. ${$(tot.left)} is left.`);
  rows.filter(r => r.lvl).forEach(r => add(r.lvl > 1 ? 'bad' : 'warn', 80 + r.pct, r.pct >= 1 ? say`${M.catName(r.id)} is ${$(r.spent - r.amt)} over its budget.` : say`${M.catName(r.id)} has used ${H.pct(r.pct)} of its budget.`));
  if (cur.exp > cur.inc && cur.inc > 0) add('bad', 90, say`You have spent ${$(cur.exp - cur.inc)} more than you received this month.`);
  if (prev.exp) Object.keys({ ...cur.expBy, ...prev.expBy }).forEach(c => {
    const a = cur.expBy[c] || 0, b = prev.expBy[c] || 0, d = a - b;
    if (b && Math.abs(d) >= 20000 && Math.abs(d) / b >= .2) add(d > 0 ? 'warn' : 'good', 50 + Math.min(20, Math.abs(d) / 1e5), say`${M.catName(c)} is ${d > 0 ? 'up' : 'down'} ${H.pct(Math.abs(d) / b)}: ${$(a)} against ${$(b)} in ${mn(addMon(mon, -1))}${by}.`);
  });
  if (cur.ff) {
    const past = [1, 2, 3].map(i => addMon(mon, -i)).filter(m => m >= M.firstMon).map(m => M.month(m).ff), avg = past.length ? past.reduce((a, b) => a + b, 0) / past.length : 0;
    if (avg && cur.ff > avg * 1.5) add('warn', 60, say`Fast food is unusually high: ${$(cur.ff)} against an average of ${$(Math.round(avg))} a month.`);
    else add('info', 20, say`You spent ${$(cur.ff)} on fast food this month.`);
  }
  if (cur.ne) add(cur.exp && cur.ne / cur.exp > .2 ? 'warn' : 'info', 35, say`Non-essential spending is ${$(cur.ne)}, ${H.pct(cur.ne / cur.exp)} of everything you spent. Halving it would keep ${$(Math.round(cur.ne / 200) * 100)}.`);
  if (prev.sav > 0 && cur.sav < prev.sav) add('warn', 45, say`You saved ${$(cur.sav)}, less than the ${$(prev.sav)} saved in ${mn(addMon(mon, -1))}${by}.`);
  else if (cur.sav > prev.sav && prev.n) add('good', 30, say`You saved ${$(cur.sav)}, more than ${mn(addMon(mon, -1))}${by}.`);
  const r = M.roll(M.invs(mon)); if (r.due) add(r.over ? 'warn' : 'info', 55, say`${$(r.due)} in tuition fees has not been collected for ${mn(mon)}${r.overdue ? say`; ${r.overdue} ${r.overdue === 1 ? 'fee is' : 'fees are'} overdue` : ''}.`);
  return o.sort((a, b) => b.w - a.w);
}

/* ---------- health checks: plain pass / fail rules, no hidden score ---------- */
function health(M, mon) {
  const s = M.month(mon), b = M.budgetRows(mon), t = M.roll(M.invs(mon)), $ = H.money, c = [];
  const add = (name, rule, ok, got) => c.push({ name, rule, ok, got });
  add('Lived within income', 'Expenses are not more than income', s.inc || s.exp ? s.exp <= s.inc : null, say`${$(s.exp)} spent, ${$(s.inc)} received`);
  add('Saved something', 'At least 10% of income is saved', s.inc ? s.sav / s.inc >= .1 : null, s.inc ? say`${H.pct(s.sav / s.inc)} saved` : 'No income recorded');
  add('Kept to the budget', 'Spending is within the monthly limit, or within every category budget if no limit is set', b.tot ? b.tot.pct <= 1 : b.rows.length ? b.rows.every(r => r.pct <= 1) : null, b.tot ? say`${H.pct(b.tot.pct)} of the limit used` : b.rows.length ? say`${b.rows.filter(r => r.pct > 1).length} categories over` : 'No budget set');
  add('Non-essentials under control', 'Non-essential spending is at most 20% of expenses', s.exp ? s.ne / s.exp <= .2 : null, s.exp ? say`${H.pct(s.ne / s.exp)} of expenses` : 'No expenses recorded');
  add('Fees collected', 'At least 80% of the month’s tuition fees are collected', t.exp ? t.rate >= .8 : null, t.exp ? say`${H.pct(t.rate)} collected` : 'No fees for this month');
  const k = c.filter(x => x.ok !== null), pass = k.filter(x => x.ok).length;
  return { checks: c, pass, of: k.length, label: !k.length ? 'Not enough data' : pass === k.length ? 'Healthy' : pass / k.length >= .6 ? 'Mostly healthy' : pass / k.length >= .4 ? 'Needs attention' : 'Under strain' };
}

/* ---------- in-app reminders ---------- */
function notes(M) {
  const o = [], n = M.prefs.nt, m = M.mon, $ = H.money, add = (key, tone, text, go) => o.push({ key, tone, text, go });
  if (n.recurring && M.dueRec.length) add('rec' + M.dueRec[M.dueRec.length - 1].id, 'warn', say`${M.dueRec.length} recurring ${M.dueRec.length === 1 ? 'entry is' : 'entries are'} waiting for your review.`, 'recurring');
  if (n.tuition) { const d = M.allDue().filter(i => i.status === 'Overdue'); if (d.length) add('tui' + m + d.length, 'bad', say`${d.length} tuition ${d.length === 1 ? 'fee is' : 'fees are'} overdue: ${$(d.reduce((s, i) => s + i.due, 0))} in total.`, 'unpaid'); }
  if (n.budget) { const { rows, tot } = M.budgetRows(m); [...(tot ? [tot] : []), ...rows].filter(r => r.lvl).forEach(r => { const nm = r.id === 'tot' ? 'Your monthly limit' : M.catName(r.id) + ' budget'; add('bud' + m + r.id + r.lvl, r.lvl > 1 ? 'bad' : 'warn', r.pct >= 1 ? say`${nm} is exceeded by ${$(r.spent - r.amt)}.` : say`${nm} is ${H.pct(r.pct)} used.`, 'budget'); }); }
  if (n.debt) M.debts.filter(d => d.left && d.due && days(M.today, d.due) <= 3).forEach(d => add('debt' + d.id + d.due, d.due < M.today ? 'bad' : 'warn', d.t === 'borrow' ? say`${$(d.left)} to pay back to ${d.person} by ${H.date(d.due)}.` : say`${d.person} should return ${$(d.left)} by ${H.date(d.due)}.`, 'debts'));
  const pm = addMon(m, -1); if (n.report && +M.today.slice(8) <= 10 && M.month(pm).n) add('rep' + pm, 'info', say`Your ${H.monLong(pm)} report is ready.`, 'health');
  if (n.goal) M.goals.filter(g => !g.arch && g.target).forEach(g => { const q = [1, .75, .5, .25].find(x => g.pct >= x); if (q) add('goal' + g.id + q, 'good', q === 1 ? say`${g.name} has reached its target.` : say`${g.name} is past ${q * 100}% of its target.`, 'savings'); });
  return o.map(x => ({ ...x, off: !!M.dismiss[x.key] }));
}

/* ---------- formatting (Bangladesh grouping: 1,00,000) ---------- */
const nf0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }), nf2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = p => { const a = Math.abs(p); return H.dg((a % 100 ? nf2 : nf0).format(a / 100)); };
const MS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), ML = 'January February March April May June July August September October November December'.split(' ');
Object.assign(H, {
  pad, iso, mk, monOf, addMon, dim, monStart, monEnd, clampDay, addDays, days, monsBetween, KINDS, empty, CAT, ACC, PM, PM_OF, PREFS,
  feeAt, setFee, inSpan, isOpen, closeSpans, openSpan, occurrences, nextDate, effect, model, level,
  cur: '৳', dateFmt: 'D MMM YYYY',
  num, money: p => (p < 0 ? '−' : '') + H.cur + num(p),
  pct: x => x == null ? '–' : H.dg(Math.abs(x) < .1 && x ? Math.round(x * 1000) / 10 : Math.round(x * 100)) + '%',
  parse: s => { const v = String(s ?? '').replace(/[০-৯]/g, c => '০১২৩৪৫৬৭৮৯'.indexOf(c)).replace(/[,\s৳]/g, ''); return /^\d*\.?\d{0,2}$/.test(v) && v !== '' && v !== '.' ? Math.round(parseFloat(v) * 100) : NaN; },
  monShort: m => H.tr(MS[+m.slice(5) - 1]) + (m.slice(0, 4) !== String(new Date().getFullYear()) ? ' ' + H.dg(m.slice(0, 4)) : ''),
  monLong: m => H.tr(ML[+m.slice(5) - 1]) + ' ' + H.dg(m.slice(0, 4)), monTiny: m => H.tr(MS[+m.slice(5) - 1]),
  date: s => { if (!s) return '–'; const [y, m, d] = s.split('-'); return H.dg(H.dateFmt === 'DD/MM/YYYY' ? `${d}/${m}/${y}` : H.dateFmt === 'YYYY-MM-DD' ? s : `${+d} ${H.tr(MS[m - 1])} ${y}`); },
  toLatin: s => String(s).replace(/[০-৯]/g, c => '০১২৩৪৫৬৭৮৯'.indexOf(c)),
  id: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
});
}
