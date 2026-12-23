/* Tick boxes: a tick means the money has been handed over in full. Ticking asks which account and records it; unticking removes that record. */
{
const { Icon } = H, $ = H.money;
H.Tick = ({ on, part, label, onClick }) => html`<button type="button" class="tick" role="checkbox" aria-checked=${on ? 'true' : part ? 'mixed' : 'false'} aria-label=${label} onClick=${onClick}><i>${on ? html`<${Icon} n="check" s=${20} />` : part ? html`<b></b>` : null}</i></button>`;
/* the account used last comes first, then cash and the mobile ones; two are enough, the rest is in the form */
const accs = M => [...new Set([H.lastAcc(M), 'cash', 'bkash', ...M.accs.map(a => a.id)])].filter(a => M.acc[a] && !M.acc[a].arch).slice(0, 2);
const ask = (M, title, text, rec, form) => H.ask({ title, text: H.tr(text), acts: [...accs(M).map(a => ({ label: say`Yes, ${H.tr(M.acc[a].name)}`, fn: () => rec(a) })), { label: H.tr('Another amount or date'), quiet: true, fn: form }] });
const undo = (title, l) => H.ask({ title, text: l.length > 1 ? say`${l.length} records, ${$(l.reduce((a, x) => a + x.amt, 0))} in all, will be deleted and show as due again.` : say`The record of ${$(l[0].amt)} will be deleted and show as due again.`, acts: [{ label: H.tr('Take off the tick'), bad: true, fn: () => H.save(l.map(x => ['tx', x.id, null]), 'Tick removed') }] });

H.DebtTick = ({ M, d }) => html`<${H.Tick} on=${!d.left} part=${d.paid > 0} label=${say`${d.person}: money returned`} onClick=${() => {
  if (!d.left) { const l = M.txs.filter(x => x.debt === d.id && (x.t === 'repay' || x.t === 'back')); return l.length && undo(say`${d.person}: take off the tick?`, l); }
  const mine = d.t === 'borrow';
  ask(M, mine ? say`Paid ${$(d.left)} back to ${d.person}?` : say`Got ${$(d.left)} back from ${d.person}?`, mine ? 'Where did you pay it from? It is written with today’s date.' : 'Where did you receive it? It is written with today’s date.',
    acc => H.save([['tx', H.id(), { t: mine ? 'repay' : 'back', debt: d.id, amt: d.left, acc, date: M.today, note: '' }]], 'Ticked and saved'), () => H.open('repay', { debt: d.id }));
}} />`;

/* i is one month's fee, or several months of one student; several are recorded as one payment shared between months */
const take = (M, l, form) => {
  const tot = l.reduce((a, i) => a + i.due, 0), s = l[0].stu, one = l.length === 1;
  ask(M, one ? say`${s.name}: ${H.monLong(l[0].mon)}, received ${$(tot)}?` : say`${s.name}: received ${$(tot)} for ${l.length} months?`, 'Where did you receive it? It is written with today’s date.',
    acc => { const g = one ? null : H.id(); H.save(l.map(i => ['tx', H.id(), { t: 'tui', ...(g ? { g } : {}), amt: i.due, mem: i.mem.id, stu: i.mem.stu, bat: i.mem.bat, mon: i.mon, date: M.today, acc, pm: H.pmFor(M, acc), note: '' }]), 'Ticked and saved'); }, form);
};
H.FeeTick = ({ M, i }) => html`<${H.Tick} on=${!i.due} part=${i.paid > 0} label=${say`${i.stu.name}: ${H.monLong(i.mon)} fee received`} onClick=${() => {
  if (i.due) return take(M, [i], () => H.open('pay', { mem: i.mem.id, mon: i.mon }));
  i.pays.length ? undo(say`${i.stu.name}, ${H.monLong(i.mon)}: take off the tick?`, i.pays) : H.open('invoice', { mem: i.mem.id, mon: i.mon });
}} />`;
H.StuTick = ({ M, id, due }) => html`<${H.Tick} on=${!due.length} label=${say`${M.S.stu[id].name}: all fees received`} onClick=${() => due.length ? take(M, due, () => H.open('pay', { mem: due[0].mem.id, mon: due[0].mon })) : H.go('student', id)} />`;
}
