/* tapping an item shows its amounts; a wrong one is deleted there */
const fs=require('fs');let c=fs.readFileSync(__dirname+'/s.cjs','utf8');
c=c.slice(0,c.indexOf("const tap=async"))+`
await p.evaluate(()=>{const t=(i,a,c)=>['tx',i,{t:'exp',amt:a,cat:'transport',sub:'transport-rickshaw',acc:'cash',date:H.M.today,c}];const n=Date.now();H.store.put([t('a',3000,n-9e6),t('b',3000,n-8.9e6),t('c',8000,n-1e6)]);H.store.put([['set','habits',{items:[{sub:'food-tea',price:1000,limit:4},{sub:'transport-rickshaw',limit:0}]}]]);location.hash='habits'});await p.waitForTimeout(400);
await p.locator('.hab .im',{hasText:'রিকশা'}).click();await p.waitForTimeout(250);A.equal(await p.locator('.sheet input').count(),0,'asks nothing');A.equal(await p.locator('.hl>div').count(),3);await sh(p,'j1');
for(let i=0;i<2;i++){await p.locator('.hl>div',{hasText:'৳৩০'}).first().getByText('মুছুন').click();await p.waitForTimeout(150);if(!i)await sh(p,'j2');await p.locator('.ask .danger').click();await p.waitForTimeout(400)}
A.deepEqual(await p.evaluate(()=>H.M.txs.map(x=>x.amt)),[8000]);await sh(p,'j3');await p.getByText('নতুন খরচ লিখুন').click();await p.waitForTimeout(250);A.equal(await p.locator('.sheet .money-in input').first().inputValue(),'');A.equal(await p.locator('.sheet .chips:not(.days) .chip[aria-pressed=true]').innerText(),'রিকশা');await p.evaluate(()=>H.close());await p.waitForTimeout(200);A.equal(await p.locator('.hab .hv').nth(1).innerText(),'৳৮০');
await p.locator('.hab .im',{hasText:'চা'}).first().click();await p.waitForTimeout(200);await p.getByText('তালিকা থেকে বাদ দিন').click();await p.waitForTimeout(300);A.equal(await p.locator('.hab').count(),1);await p.evaluate(()=>H.open('habit'));await p.waitForTimeout(200);A.equal(await p.locator('.sheet input').count(),0);
console.log('HDAY OK',p.errs);await br.close();srv.close()})().catch(e=>{console.error('FAIL',e);process.exit(1)});`;
module._compile(c,__filename);
