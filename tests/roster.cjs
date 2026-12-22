/* the ready batches and the names-and-fees screen, on the website build */
const fs=require('fs');let c=fs.readFileSync(__dirname+'/s.cjs','utf8');const i=c.indexOf("const p2=await mk()");
c=c.slice(0,i)+`
await p.evaluate(()=>{location.hash='tuition'});await p.getByText('তৈরি ব্যাচ নিন').click();await p.waitForTimeout(200);await sh(p,'r1');
await p.locator('button.bt').first().click();await p.getByText('নাম ও ফি লিখুন').click();await p.waitForTimeout(200);
const N=p.locator('.rost input'),F=p.locator('.sheet .two input');await F.nth(0).fill('Class 8 Batch');await F.nth(1).fill('1500');await N.nth(0).fill('রাকিব');await N.nth(2).fill('Sadia');await N.nth(3).fill('1200');await sh(p,'r2');
A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.locator('.sheet button',{hasText:'সেভ'}).or(p.locator('.sheet button',{hasText:'জমা'})).first().click();await p.waitForTimeout(500);await sh(p,'r3');
const st=()=>p.evaluate(()=>({b:Object.values(H.store.st.S.bat).length,s:H.M.stus.map(x=>x.name).sort(),e:H.M.roll(H.M.invs(H.M.mon)).exp,pend:H.store.st.pending}));
let r=await st();A.deepEqual(r,{b:4,s:['Sadia','রাকিব'],e:270000,pend:0});
const id=await p.evaluate(()=>H.M.bats.find(b=>b.fee).id),open=()=>p.evaluate(b=>H.open('roster',{bat:b}),id),save=()=>p.locator('.sheet button',{hasText:'সেভ'}).or(p.locator('.sheet button',{hasText:'জমা'})).first().click();
await open();await p.waitForTimeout(150);await N.nth(0).fill('Sadia Islam');await N.nth(1).fill('1300');await N.nth(2).fill('');await save();await p.waitForTimeout(300);r=await st();A.deepEqual([r.s,r.e],[['Sadia Islam'],130000]);
await p.evaluate(()=>{const m=H.M.mems[0];H.save([['tx',H.id(),{t:'tui',mem:m.id,stu:m.stu,bat:m.bat,mon:H.M.mon,amt:50000,acc:'cash',date:H.M.today}]],'x')});await open();await p.waitForTimeout(150);await N.nth(0).fill('');await save();await p.waitForTimeout(150);A(/ফি দিয়েছে/.test(await p.textContent('.sheet .err')));await p.evaluate(()=>H.close());
const b2=await p.evaluate(()=>H.M.bats.find(b=>!b.fee).id);await p.evaluate(b=>H.open('roster',{bat:b}),b2);await p.waitForTimeout(150);await N.nth(0).fill('sadia islam');await save();await p.getByText('হ্যাঁ, একই ছাত্র').click();await p.waitForTimeout(300);A.deepEqual(await p.evaluate(()=>[H.M.stus.length,H.M.mems.length]),[1,2]);

await p.evaluate(()=>{const b=H.M.bats.filter(b=>!b.fee)[1].id;window.b3=b;H.open('roster',{bat:b})});await p.waitForTimeout(150);await p.locator('.sheet select').first().selectOption(await p.evaluate(()=>H.addMon(H.M.mon,1)));await N.nth(0).fill('Next One');await N.nth(1).fill('900');await save();await p.waitForTimeout(300);
await p.evaluate(()=>H.open('roster',{bat:b3}));await p.waitForTimeout(150);await N.nth(1).fill('950');await save();await p.waitForTimeout(300);
A.deepEqual(await p.evaluate(()=>[H.M.roll(H.M.invs(H.M.mon,b3)).exp,H.M.roll(H.M.invs(H.addMon(H.M.mon,1),b3)).exp]),[0,95000]);
console.log('ROSTER OK',p.errs);await br.close();srv.close()})().catch(e=>{console.error('FAIL',e);process.exit(1)});`;
module._compile(c,__filename);
