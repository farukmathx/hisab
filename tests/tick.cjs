/* tick boxes for debts and fees */
const fs=require('fs');let c=fs.readFileSync(__dirname+'/s.cjs','utf8');
c=c.slice(0,c.indexOf("const tap=async"))+`
const st=()=>p.evaluate(()=>({n:H.M.txs.length,cash:H.M.st.cash.bal,bk:H.M.st.bkash.bal,left:Object.fromEntries(H.M.debts.map(d=>[d.id,d.left])),due:H.M.allDue().length})),W=()=>p.waitForTimeout(350),yes=async t=>{await p.locator('.ask button',{hasText:t}).first().click();await W()};
await p.evaluate(()=>{const m=H.M.mon,q=H.addMon(m,-1),T=H.M.today;H.store.put([['tx','L',{t:'lend',person:'করিম',amt:50000,acc:'cash',date:T}],['tx','B',{t:'borrow',person:'রহিম',amt:100000,acc:'cash',date:T}],['tx','B1',{t:'repay',debt:'B',amt:30000,acc:'cash',date:T}],['bat','b',{name:'Class 8',fee:150000}],...['রাকিব','সাকিব'].flatMap((n,k)=>[['stu','s'+k,{name:n}],['mem','m'+k,{stu:'s'+k,bat:'b',dueDay:10,join:q+'-01',fees:[{from:q,fee:150000}],spans:[{from:q,to:null}]}]])]);location.hash='debts'});await W();
const a=await st();A.equal(await p.locator('.tick[aria-checked=mixed]').count(),1);await sh(p,'k1');const ck=n=>p.locator('.bud',{hasText:n}).locator('.tick');
await ck('করিম').click();await W();await sh(p,'k2');A.equal((await st()).n,a.n,'nothing recorded before the answer');await p.locator('.ask button').last().click();await W();A.equal((await st()).n,a.n);
await ck('করিম').click();await W();await yes('বিকাশ');let b=await st();A.equal(b.left.L,0);A.equal(b.bk,a.bk+50000);A.equal(await ck('করিম').getAttribute('aria-checked'),'true');
await ck('রহিম').click();await W();await yes('ক্যাশ');b=await st();A.equal(b.left.B,0);A.equal(b.cash,a.cash-70000);await sh(p,'k3');
await ck('করিম').click();await W();await yes('টিক তুলে দিন');b=await st();A.equal(b.left.L,50000);A.equal(b.bk,a.bk);
await ck('করিম').click();await W();await yes('অন্য হলে');A.equal(await p.locator('.sheet .money-in input').first().inputValue(),'500');await p.evaluate(()=>H.close());
await p.evaluate(()=>{H.setU({tab:{tuition:'pay'}});location.hash='tuition'});await W();A.equal(await p.locator('.inv .tick').count(),2);await p.locator('.inv',{hasText:'রাকিব'}).locator('.tick').click();await W();await yes('ক্যাশ');A.equal((await st()).due,3);A.equal(await p.locator('.inv',{hasText:'রাকিব'}).locator('.tick').getAttribute('aria-checked'),'true');await sh(p,'k4');
await p.evaluate(()=>H.setU({tab:{tuition:'stu'}}));await W();await p.locator('.inv',{hasText:'সাকিব'}).locator('.tick').click();await W();await sh(p,'k5');await yes('ক্যাশ');b=await st();A.equal(b.due,1);A.equal(await p.evaluate(()=>new Set(H.M.txs.filter(x=>x.stu==='s1').map(x=>x.g)).size),1);
await p.evaluate(()=>H.go('student','s0'));await W();A.equal(await p.locator('.mt .tick').count(),2);await sh(p,'k6');await p.locator('.mt .tick[aria-checked=true]').click();await W();await yes('টিক তুলে দিন');A.equal((await st()).due,2);
await p.evaluate(()=>{H.setU({tab:{batch:'stu'}});H.go('batch','b')});await W();A.equal(await p.locator('.inv .tick').count(),2);await sh(p,'k7');A.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);A.equal((await st()).n&&await p.evaluate(()=>H.store.st.pending),0);
console.log('TICK OK',p.errs);await br.close();srv.close()})().catch(e=>{console.error('FAIL',e);process.exit(1)});`;
module._compile(c,__filename);
