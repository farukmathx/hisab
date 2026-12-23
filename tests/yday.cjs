/* writing an entry for a day that was missed */
const fs=require('fs');let c=fs.readFileSync(__dirname+'/s.cjs','utf8');
c=c.slice(0,c.indexOf("const tap=async"))+`
const Y=await p.evaluate(()=>H.addDays(H.M.today,-1)),last=()=>p.evaluate(()=>{const x=H.M.txs.slice().sort((a,b)=>b.c-a.c)[0];return[x.t,x.date,x.amt,x.sub||'']}),yes=()=>p.locator('.sheet .days .chip').nth(1).click(),amt=v=>p.locator('.sheet .money-in input').first().fill(String(v)),save=async()=>{await p.locator('.sheet .sf .pri').click();await p.waitForTimeout(350)};
await p.evaluate(()=>H.open('tx',{t:'exp',cat:'food'}));await p.waitForTimeout(250);A.equal(await p.locator('.sheet .days .chip[aria-pressed=true]').innerText(),'আজ');await amt(200);await yes();await sh(p,'y1');await save();A.deepEqual(await last(),['exp',Y,20000,'']);
await p.evaluate(()=>{location.hash='habits'});await p.waitForTimeout(300);await p.locator('main .days .chip').nth(1).click();await p.waitForTimeout(150);await sh(p,'y2');await p.locator('.plusb').nth(1).click();await p.waitForTimeout(250);A.equal(await p.locator('.sheet .days .chip[aria-pressed=true]').innerText(),'গতকাল');await amt(40);await save();A.deepEqual(await last(),['exp',Y,4000,'transport-rickshaw']);A.equal(await p.locator('.hab .hv').nth(1).innerText(),'৳৪০');
await p.locator('.hab .im').nth(1).click();await p.waitForTimeout(200);A.equal(await p.locator('.hl>div').count(),1);await sh(p,'y3');await p.evaluate(()=>H.close());await p.locator('main .days .chip').first().click();await p.waitForTimeout(150);A.equal(await p.locator('.hab .hv').nth(1).innerText(),'৳০');
for(const k of['debt','sav']){await p.evaluate(k=>H.open(k,k==='debt'?{t:'lend'}:{}),k);await p.waitForTimeout(200);A.equal(await p.locator('.sheet .days').count(),1);await yes();if(k==='debt')await p.locator('.sheet .two input').first().fill('Karim');await amt(50);await save();A.equal((await last())[1],Y,k)}
A.equal(await p.evaluate(()=>H.store.st.pending),0);A.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
console.log('YDAY OK',p.errs);await br.close();srv.close()})().catch(e=>{console.error('FAIL',e);process.exit(1)});`;
module._compile(c,__filename);
