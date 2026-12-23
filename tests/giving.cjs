/* charity page: money given, good deeds, sync, backup, files */
const fs=require('fs');let c=fs.readFileSync(__dirname+'/s.cjs','utf8');
c=c.slice(0,c.indexOf("const tap=async"))+`
const dir='/home/claude/test/out/';await p.evaluate(()=>{const o=document.querySelector('.menu .mg');});A(await p.locator('.menu',{hasText:'দান ও সদকা'}).count(),'on home');await sh(p,'g0');await p.locator('.menu button',{hasText:'দান ও সদকা'}).click();await p.waitForTimeout(300);await sh(p,'g1',1);
const give=async(n,v,note)=>{await p.locator('.card .item',{hasText:n}).first().click();await p.waitForTimeout(200);A.equal(await p.locator('.sheet .chips:not(.days) .chip[aria-pressed=true]').innerText(),n);await p.locator('.sheet .money-in input').first().fill(String(v));await p.locator('.sheet textarea').fill(note);if(v===100)await sh(p,'g2');await p.locator('.sheet .sf .pri').click();await p.waitForTimeout(350)};
await give('মসজিদ ও মাদ্রাসা',100,'জুমার দিন');await give('মানুষকে সাহায্য',500,'করিম চাচার ওষুধ');A(/৬০০/.test(await p.locator('.hero').innerText()));
await p.getByText('ভালো কাজ লিখুন').click();await p.waitForTimeout(200);await p.locator('.sheet .sf .pri').click();A(await p.locator('.sheet .err').count());await p.locator('.sheet .chip',{hasText:'রক্ত দিয়েছি'}).click();await p.locator('.sheet textarea').fill('সদর হাসপাতাল');await sh(p,'g3');await p.locator('.sheet .sf .pri').click();await p.waitForTimeout(500);await p.waitForTimeout(5000);await sh(p,'g4',1);
A.deepEqual(await p.evaluate(()=>[H.M.month(H.M.mon).exp,H.M.month(H.M.mon).ne,H.store.st.pending,Object.keys(H.M.S.good).length]),[60000,0,0,1]);A.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
A.equal(await p.evaluate(()=>{const b=JSON.parse(JSON.stringify(H.store.backup()));H.store.checkBackup(b);return Object.keys(b.data.good).length}),1);A(await p.evaluate(()=>H.inEnglish(()=>H.allSheets(H.M,'',true)).some(s=>s.title==='Good deeds'&&s.rows.length===1)));
await p.reload();await p.waitForTimeout(1200);A.equal(await p.locator('.item',{hasText:'রক্ত দিয়েছি'}).count(),1,'kept');await p.locator('.item',{hasText:'রক্ত দিয়েছি'}).click();await p.waitForTimeout(150);await p.locator('.sheet .danger').click();await p.waitForTimeout(400);A.equal(await p.evaluate(()=>Object.keys(H.M.S.good).length),0);
await p.evaluate(()=>H.setLang('en'));await p.waitForTimeout(200);
console.log('GIVING OK',p.errs);await br.close();srv.close()})().catch(e=>{console.error('FAIL',e);process.exit(1)});`;
module._compile(c,__filename);
