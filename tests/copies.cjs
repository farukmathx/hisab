/* PDF, Excel and Word copies, and the monthly backup window */
const fs=require('fs');let c=fs.readFileSync(__dirname+'/s.cjs','utf8');
c=c.slice(0,c.indexOf("await p.evaluate(()=>H.save([['tx'"))+`
const dir='/home/claude/test/out/copies/';fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir);const get=async(f)=>{const [d]=await Promise.all([p.waitForEvent('download',{timeout:60000}),f()]);await d.saveAs(dir+d.suggestedFilename());return d.suggestedFilename()};
await p.evaluate(()=>{const s=H.sample(H.M.today);s.stu[Object.keys(s.stu)[0]].name='রাকিব হোসেন';s.set.prefs={...s.set.prefs,name:'Faruk Islam'};H.store.replaceAll(s);location.hash='backup'});await p.waitForTimeout(800);await sh(p,'c1',1);
for(const b of['PDF','Excel','Word'])console.log(await get(()=>p.locator('.copies button',{hasText:b}).click()));await p.waitForTimeout(500);
await p.locator('.copies select').selectOption('2026');console.log(await get(()=>p.locator('.copies button',{hasText:'Excel'}).click()));
console.log('due before',await p.evaluate(()=>H.backupDue(H.M)));
await p.evaluate(()=>H.store.put([['set','prefs',{...H.M.prefs,bk:H.addDays(H.M.today,-31)}]]));A(await p.evaluate(()=>H.backupDue(H.M)));
await p.evaluate(()=>H.open('bkup'));await p.waitForTimeout(300);await sh(p,'c2');const j=await get(()=>p.locator('.sheet .btn.pri').click());await p.waitForTimeout(400);A(await p.evaluate(()=>H.M.prefs.bk===H.M.today&&!H.backupDue(H.M)));const J=JSON.parse(fs.readFileSync(dir+j));A(J.app==='HISAB'&&Object.keys(J.data.tx).length>100);
fs.writeFileSync('/home/claude/test/out/copies.json',JSON.stringify(await p.evaluate(()=>({n:H.M.txs.length,bal:H.M.totalBal/100}))));
console.log('COPIES OK',p.errs);await br.close();srv.close()})().catch(e=>{console.error('FAIL',e);process.exit(1)});`;
module._compile(c,__filename);
