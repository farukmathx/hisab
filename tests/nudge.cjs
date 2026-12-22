/* the savings window: opens each time, new message, closes, records, can be turned off */
process.env.NUDGE='1';const fs=require('fs');let c=fs.readFileSync(__dirname+'/s.cjs','utf8');
c=c.slice(0,c.indexOf("await p.evaluate(()=>H.save([['tx'"))+`
const N=p.locator('.nudge'),head=()=>p.textContent('.nudge h2');await N.waitFor();await p.waitForTimeout(400);await sh(p,'n1');const seen=new Set([await head()]);
await p.locator('.nudge .ib:not(.qb)').click();await p.waitForTimeout(150);A.equal(await N.count(),0);
for(let i=0;i<4;i++){await p.reload();await N.waitFor();seen.add(await head());}A.equal(seen.size,5,'new each time');
await p.goBack();await p.waitForTimeout(200);A.equal(await N.count(),0,'Back closes it');A(await p.locator('.hero').count());
await p.evaluate(()=>H.save([['goal','g1',{name:'ল্যাপটপ',target:5000000,open:1200000}]],''));await p.reload();await N.waitFor();await p.waitForTimeout(400);await sh(p,'n2');
A(await p.evaluate(()=>{const n=document.querySelector('.nudge');return n.scrollHeight<=n.clientHeight&&document.documentElement.scrollWidth<=innerWidth}));
await p.locator('.nam button').nth(1).click();await p.waitForTimeout(200);await sh(p,'n3');await p.locator('.sheet .sf .pri').click();await p.waitForTimeout(400);A.deepEqual(await p.evaluate(()=>Object.values(H.store.st.S.tx).map(x=>[x.t,x.amt,x.goal])),[['sav',5000,'g1']]);
await p.evaluate(()=>{const o=[];for(let i=0;i<14;i++)o.push(H.nudgeLine(H.addDays('2026-12-22',i)));window.o=o});A.deepEqual(await p.evaluate(()=>o.map((x,i)=>x?i:-1).filter(i=>i>=0)),[2,5,9,12]);A(await p.evaluate(()=>new Set(o.filter(Boolean)).size===4));
await p.evaluate(()=>{const e=H.NUDGES.filter(m=>m.length!==5||!H.ICONS[m[0]]);if(e.length)throw Error(JSON.stringify(e));H.store.put([['set','prefs',{...H.M.prefs,nudge:false}]])});await p.waitForTimeout(300);await p.reload();await p.waitForSelector('.hero');await p.waitForTimeout(1500);A.equal(await N.count(),0,'off stays off');
console.log('NUDGE OK',p.errs);await br.close();srv.close()})().catch(e=>{console.error('FAIL',e);process.exit(1)});`;
module._compile(c,__filename);
