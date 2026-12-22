/* Invented sample data for looking around. It lives in memory only and is never saved. */
H.sample = today => {
  const S = H.empty(), M0 = H.monOf(today), mon = n => H.addMon(M0, n), on = (n, d) => H.clampDay(mon(n), d); let k = 0, seed = 7; const id = p => p + (++k).toString(36), rnd = n => (seed = (seed * 9301 + 49297) % 233280) / 233280 * n | 0;
  const tx = x => { if (x.date <= today) { const i = id('x'); S.tx[i] = { id: i, c: k, u: 1, ...x, amt: x.amt * 100, pm: H.PM_OF[x.acc] || 'Other' }; return i; } };
  [['cash', 4200], ['bkash', 6500], ['nagad', 1200], ['bank', 18000]].forEach(([a, v]) => S.acc[a] = { id: a, open: v * 100 });
  const B = [['Class 8 Mathematics Batch', '8', 1500, 'Sat, Mon, Wed 4 pm'], ['Class 9 Mathematics Batch', '9', 1800, 'Sun, Tue, Thu 5 pm'], ['Special Mathematics Batch', '8', 1000, 'Fri 9 am'], ['Individual Home Tuition', '10', 3000, 'Mon, Thu 7 pm']].map(([name, cls, fee, sched], i) => { const b = id('b'); S.bat[b] = { id: b, name, cls, subj: 'Mathematics', type: i > 2 ? 'Home tuition' : 'Group batch', sched, fee: fee * 100, start: on(-3, 1) }; return b; });
  const N = 'Arif Hasan|Nusrat Jahan|Tanvir Ahmed|Sadia Islam|Rakib Hossain|Mim Akter|Sabbir Rahman|Farhana Yasmin|Imran Kabir|Tasnim Sultana'.split('|').map((name, i) => { const s = id('s'); S.stu[s] = { id: s, name, cls: i < 5 ? '8' : i < 9 ? '9' : '10', subj: 'Mathematics', guard: 'Guardian', phone: '01555-00' + (1000 + i) }; return s; });
  const join = (s, b, n, fee) => { const m = id('m'); S.mem[m] = { id: m, stu: N[s], bat: B[b], dueDay: 10, join: on(n, 1), fees: [{ from: mon(n), fee: fee * 100 }], spans: [{ from: mon(n), to: null }] }; return S.mem[m]; };
  const ms = [[0, 0, 1500], [1, 0, 1500], [2, 0, 1200], [3, 0, 1500], [4, 0, 1500], [5, 1, 1800], [6, 1, 1800], [7, 1, 1500], [8, 1, 1800], [0, 2, 1000], [2, 2, 1000], [9, 3, 3000]].map(([s, b, f]) => join(s, b, -3, f));
  for (let n = -3; n <= 0; n++) {
    tx({ t: 'inc', cat: 'salary', src: 'School', amt: 18500, acc: 'bank', date: on(n, 3) });
    ms.forEach((m, i) => { const fee = m.fees[0].fee / 100, p = { t: 'tui', mem: m.id, stu: m.stu, bat: m.bat, mon: mon(n), acc: i % 3 ? 'cash' : 'bkash' }; if (n === 0 && [3, 7].includes(i)) return; if (n === 0 && i === 11) { tx({ ...p, amt: 1000, date: on(n, 5) }); tx({ ...p, amt: 1000, date: on(n, 14) }); return; } tx({ ...p, amt: fee, date: on(n, 4 + (i * 5) % 9) }); });
    const e = (cat, sub, amt, d, acc = 'cash', desc) => tx({ t: 'exp', cat, sub: cat + '-' + sub, amt, acc, date: on(n, d), desc });
    e('home', 'houserent', 7000, 5, 'bank'); e('home', 'moneysenttofamily', 6000, 6, 'bkash'); e('home', 'internetbill', 800, 8, 'bkash'); e('home', 'electricitybill', 900 + rnd(400), 12); e('home', 'mobilerecharge', 199, 9, 'bkash'); e('edu', 'photocopyphotostat', 350 + rnd(300), 7); e('edu', 'stationery', 180, 16); e('care', 'haircut', 120, 11); e('health', 'medicine', 300 + rnd(400), 13); e('clothing', n % 2 ? 'shirt' : 'shoes', 1200 + rnd(900), 18); e('fun', 'friendstreat', 500 + rnd(400), 19); if (n === -1) e('misc', 'unexpectedexpenses', 1500, 20);
    for (let d = 1; d <= 30; d++) { if (d % 2) e('transport', 'rickshaw', 40 + rnd(5) * 10, d); if (d % 3 !== 1) e('food', 'tea', 10 + rnd(3) * 10, d); if (d % 4 === 0) e('food', 'naanroti', 60, d); if (d % (n === 0 ? 4 : 7) === 0) e('food', n ? 'burger' : 'pizza', 220 + rnd(20) * 10, d); if (d % 5 === 0) e('food', 'ricemeals', 150 + rnd(8) * 10, d); }
    tx({ t: 'trf', amt: 4000, acc: 'cash', to: 'bkash', date: on(n, 15) });
  }
  S.goal.g1 = { id: 'g1', name: 'Emergency fund', target: 6000000, date: H.addDays(today, 240), open: 500000 }; S.goal.g2 = { id: 'g2', name: 'Laptop', target: 5500000, date: H.addDays(today, 400), open: 0 };
  for (let n = -3; n <= 0; n++) { tx({ t: 'sav', dir: 'in', goal: 'g1', amt: 3000 - n * 500, acc: 'bank', date: on(n, 10) }); tx({ t: 'sav', dir: 'in', goal: 'g2', amt: 1500, acc: 'bank', date: on(n, 10) }); }
  S.bud.def = { id: 'def', tot: 2800000, cats: { food: 400000, transport: 150000, clothing: 200000, fun: 100000, home: 1700000 } };
  const l = tx({ t: 'lend', person: 'Colleague', amt: 2000, acc: 'cash', date: on(-1, 9), due: H.addDays(today, 2) }); if (l) tx({ t: 'back', debt: l, amt: 500, acc: 'cash', date: on(-1, 25) });
  S.rec.r1 = { id: 'r1', type: 'exp', amt: 80000, cat: 'home', sub: 'home-internetbill', acc: 'bkash', desc: 'Home internet', freq: 'monthly', day: 8, next: on(1, 8), on: true }; S.rec.r2 = { id: 'r2', type: 'inc', amt: 1850000, cat: 'salary', acc: 'bank', desc: 'School', freq: 'monthly', day: 3, next: on(1, 3), on: true };
  S.set.prefs = { name: '', saveGoal: 500000 };
  return S;
};
