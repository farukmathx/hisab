const {chromium}=require('/opt/npm-tools/node_modules/playwright'),http=require('http'),fs=require('fs'),path=require('path'),A=require('assert');
const D='/home/claude/hisab',srv=http.createServer((q,r)=>{const f=path.join(D,q.url==='/'?'index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f.endsWith('js')?'text/javascript':'text/html'});r.end(f.endsWith('core.js')?fs.readFileSync(f,'utf8').replace("lang: 'bn'","lang: 'en'"):fs.readFileSync(f))}).listen(8123);
const DB={},saved=[];let down=false;const merge=(a,b)=>{for(const k in b){if(b[k]===null)delete a[k];else if(typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object')merge(a[k],b[k]);else a[k]=b[k]}return a};
const mock=()=>{const subs=[];const snap=async()=>{const d=await __all();const q={metadata:{fromCache:false},empty:!Object.keys(d).length,docs:Object.entries(d).map(([id,v])=>({id,exists:true,data:()=>Object.freeze(v)}))};subs.forEach(f=>f(q))};
 const db={collection:p=>({doc:id=>({update:async x=>{const e=await __w('update',id,x);if(e)throw{code:e};snap()},set:async x=>{const e=await __w('set',id,x);if(e)throw{code:e};snap()},get:async()=>{const d=await __all();return{exists:id in d,data:()=>d[id]}}}),onSnapshot:f=>{subs.push(f);snap();return()=>{}}})};
 window.claude={use:async n=>n==='db'?db:n==='user'?{id:async()=>'u_test'}:n==='downloads'?{save:async({filename,data})=>{const b=data instanceof Blob?new Uint8Array(await data.arrayBuffer()):new TextEncoder().encode(data);let s='';for(const c of b)s+=String.fromCharCode(c);await __save(filename,btoa(s));return{status:'saved'}}}:null}};
(async()=>{const br=await chromium.launch(),cx=await br.newContext({reducedMotion:'reduce',viewport:{width:390,height:844},deviceScaleFactor:1.5});
await cx.exposeFunction('__all',()=>JSON.parse(JSON.stringify(DB)));await cx.exposeFunction('__w',(o,id,x)=>{if(down)return'unavailable';if(o==='update'){if(!DB[id])return'invalid_argument';merge(DB[id],x)}else DB[id]=x});await cx.exposeFunction('__save',(n,b)=>{fs.writeFileSync('/home/claude/test/out/'+n,Buffer.from(b,'base64'));saved.push(n)});
await cx.addInitScript(mock);const p=await cx.newPage(),errs=[];p.setDefaultTimeout(5000);await p.addInitScript(()=>{addEventListener('DOMContentLoaded',()=>{H.nudgeStart=()=>{}})});p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>m.type()==='error'&&!/ERR_|Failed to load/.test(m.text())&&errs.push(m.text().slice(0,400)));
const go=async h=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(120)},shot=(n,full)=>p.screenshot({path:`/home/claude/test/out/${n}.png`,fullPage:!!full}),btn=(n,x)=>p.getByRole('button',{name:n,exact:x!==false}).first().click(),S=()=>p.evaluate(()=>{const M=H.M,s=M.month(M.mon);return{inc:s.inc,exp:s.exp,tui:s.tui,av:M.available,n:M.txs.length,pend:H.store.st.pending,due:M.allDue().reduce((a,i)=>a+i.due,0),mode:H.store.st.mode}});
const sheet=()=>p.locator('.sheet').last(),save=async()=>{await sheet().locator('button[type=submit]').click();await p.waitForTimeout(80)},fld=l=>sheet().getByLabel(l,{exact:false}).first();
DB.set={i:{prefs:[{lang:'en',theme:'dark'}]}};await p.goto('http://localhost:8123/');await p.waitForSelector('.hero');await shot('empty',true);
// salary
await p.evaluate(()=>H.open('tx',{t:'inc'}));await fld('Amount').fill('18,500');await fld('Received in').selectOption('bank');await save();A.equal((await S()).inc,1850000);
// batches
for(const[n,f]of[['Class 8 Mathematics Batch','1500'],['Special Mathematics Batch','1000']]){await go('tuition');await p.locator('.top .btn').click();await fld('Batch name').fill(n);await fld('Default monthly fee').fill(f);await fld('Class').fill('8');await save();await p.waitForTimeout(150);
 if(n[0]==='C'){await btn('Add a student');for(const[s,fee]of[['Student A','1500'],['Student B','3000'],['ছাত্র গ','1200']]){await fld('Student name').fill(s);await fld('Monthly fee').fill(fee);if(s==='ছাত্র গ')await save();else await btn('Save, add another');await p.waitForTimeout(60)}}
 else{await btn('Add a student');await btn('Existing student',false).catch(()=>{});await p.getByRole('tab',{name:'Existing student'}).click();const o=await sheet().locator('select').first().locator('option').allTextContents();A(o.some(x=>/Student A/.test(x)),o.join());await sheet().locator('select').first().selectOption({label:o.find(x=>/Student A/.test(x))});await save()}}
let s=await S();A.equal(s.due,150000+300000+120000+100000);A.equal(s.inc,1850000,'unpaid fee is not income');await shot('batch');
// partial payments of B
const pay=async(bat,stu,amt)=>{await p.evaluate(()=>H.open('pay'));await p.waitForTimeout(60);const pick=async(i,re)=>{const l=sheet().locator('select').nth(i),o=await l.locator('option').allTextContents();await l.selectOption({label:o.find(x=>re.test(x))})};await pick(0,bat);await pick(1,stu);await fld('Amount received').fill(amt);await save()};
for(let i=0;i<3;i++){await pay(/Class 8/,/Student B/,'1000');if(await p.locator('.ask').count())await btn('Yes, it is a second payment');await p.waitForTimeout(80)}
A.equal(await p.evaluate(()=>{const m=H.M.mems.find(m=>H.M.S.stu[m.stu].name==='Student B');return H.M.invoice(m,H.M.mon).status}),'Paid');
await pay(/Special/,/Student A/,'1000');s=await S();A.equal(s.tui,400000);A.equal(s.inc,2250000);A.equal(s.due,270000);
// overpay refused
await pay(/Class 8/,/Student A/,'9000');A(await sheet().locator('.err').count());await shot('pay');await btn('Close');await p.waitForTimeout(100);
// fast expense
await p.locator('.tabs .plus').click();await btn('Expense');A.equal(await p.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Amount');await fld('Amount').fill('20');await sheet().getByRole('button',{name:'Tea',exact:true}).click();await shot('expense');await save();A.equal((await S()).exp,2000);
// category picker, custom category
await go('cats');await p.locator('.top .btn').click();await fld('Name').fill('Mosque');await save();
for(const[q,n,a]of[['rick','Rickshaw','60'],['photo','Photocopy / Photostat','150']]){await p.evaluate(()=>H.open('tx',{t:'exp'}));await fld('Amount').fill(a);await btn('All categories');await sheet().locator('input[type=search]').fill(q);await sheet().getByRole('button',{name:n,exact:true}).click();await save()}
A.equal((await S()).exp,23000);
// transfer
const before=(await S());await p.evaluate(()=>H.open('tx',{t:'trf'}));await fld('Amount').fill('2000');await fld('From account').selectOption('cash');await fld('To account').selectOption('bkash');await save();s=await S();A.equal(s.av,before.av);A.equal(s.inc,before.inc);A.equal(s.exp,before.exp);
// budget
await p.evaluate(()=>H.open('budget',{mon:H.M.mon}));await fld('Spending limit').fill('250');await save();await go('budget');await shot('budget');A(/92%/.test(await p.locator('main').innerText()));
// savings through expense form
await p.evaluate(()=>H.open('tx',{t:'exp'}));await fld('Amount').fill('500');await btn('All categories');await sheet().locator('input[type=search]').fill('DPS');await btn('DPS');await save();s=await S();A.equal(s.exp,23000,'savings not an expense');
// debt + goal + recurring + adj
await p.evaluate(()=>H.open('debt'));await fld('Amount').fill('5000');await fld('Person').fill('Karim');await save();A.equal((await S()).inc,2250000);await go('debts');await btn('Repay');await fld('Amount').fill('2000');await save();
await p.evaluate(()=>H.open('goal'));await fld('Goal name').fill('Laptop');await fld('Target amount').fill('55000');await fld('Target date').fill('2027-12-31');await save();await go('savings');await shot('savings',true);
await p.evaluate(()=>H.open('rec'));await fld('Amount').fill('800');await btn('Choose category',false).catch(async()=>{await sheet().locator('.fake').click()});await p.waitForTimeout(50);await sheet().locator('input[type=search]').fill('internet');await btn('Internet Bill');await save();await go('recurring');await btn('Post');await p.waitForTimeout(100);A(!(await p.getByText('Waiting for your review').count()));
await p.evaluate(()=>H.open('adj',{id:'cash'}));await fld('Actual balance').fill('100');await save();A.equal(await p.evaluate(()=>H.M.st.cash.bal),10000);
// edit + delete + undo
const n0=(await S()).n;await go('transactions');await p.locator('.day .item',{hasText:'Tea'}).first().click();await btn('Edit');await fld('Amount').fill('30');await save();A.equal((await S()).exp,24000+80000);await p.locator('.day .item',{hasText:'Tea'}).first().click();await btn('Delete');await p.locator('.ask .danger').click();await p.waitForTimeout(80);A.equal((await S()).n,n0-1);await btn('Undo');await p.waitForTimeout(80);A.equal((await S()).n,n0);
// Android back closes sheet
await p.waitForTimeout(100);await p.evaluate(()=>H.open('tx',{t:'exp'}));await p.waitForTimeout(80);await p.goBack();await p.waitForTimeout(100);A.equal(await p.locator('.sheet').count(),0);A.equal(await p.evaluate(()=>location.hash),'#transactions');
// offline then reload keeps
await p.waitForTimeout(200);down=true;await p.evaluate(()=>H.open('tx',{t:'exp'}));await fld('Amount').fill('77');await sheet().locator('.chip').first().click();await save();s=await S();A(s.pend>0);await p.reload();await p.waitForSelector('.top,.hero');await p.waitForTimeout(300);A.deepEqual({...(await S()),pend:0},{...s,pend:0},'reload keeps offline entry');down=false;await p.evaluate(()=>H.store.flush());await p.waitForTimeout(400);A.equal((await S()).pend,0);
await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForSelector('.top,.hero');await p.waitForTimeout(400);A.deepEqual(await S(),{...s,pend:0,mode:'cloud'},'cloud alone restores all');
// backup restore
await go('backup');await btn('Save backup');await p.waitForTimeout(200);const bk=saved.find(x=>/json$/.test(x));const full=await S();await btn('Delete everything');await p.locator('.ask .danger').click();await p.waitForTimeout(300);A.equal((await S()).n,0);await p.locator('input[type=file]').setInputFiles('/home/claude/test/out/'+bk);await btn('Replace');await p.waitForTimeout(400);A.deepEqual(await S(),full);
await btn('Excel file');await btn('CSV of entries');await p.waitForTimeout(200);
await go('student-'+await p.evaluate(()=>H.M.stus.find(s=>s.name==='Student A').id));await shot('student',true);
console.log('WORKFLOWS OK',errs);
// demo: every page at 360 and desktop, overflow check
await p.evaluate(()=>H.store.demo(true));const ids=await p.evaluate(()=>[Object.keys(H.M.S.bat)[0],Object.keys(H.M.S.stu)[0]]);
const pages=['home','transactions','tuition','more','income','expenses','accounts','budget','savings','debts','recurring','where','stats','habits','health','reports','alerts','find','prefs','cats','backup','batch-'+ids[0],'student-'+ids[0].replace(/.*/,ids[1]),...(await p.evaluate(()=>Object.keys(H.REPORTS))).map(x=>'reports-'+x)];
for(const w of[360,1280]){await p.setViewportSize({width:w,height:w>1000?800:780});for(const h of pages){await go(h);const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);const bad=await p.getByText('This page could not be shown').count();if(o>0||bad)console.log('ISSUE',w,h,o,bad);if(w===360&&!h.startsWith('reports-'))await shot('d_'+h.split('-')[0],true)}}
await p.waitForTimeout(3300);await go('home');await shot('desk');await go('tuition');await p.getByRole('tab',{name:'Fees'}).click();await p.setViewportSize({width:390,height:844});await shot('d_fees',true);await go('reports-students');for(const f of['PDF','Excel','CSV'])await btn(f);await p.waitForTimeout(1500);await shot('d_repstu',true);await go('health');await btn('Save as PDF');await p.waitForTimeout(800);
await p.evaluate(()=>{document.documentElement.dataset.theme='dark'});await go('home');await shot('dark',true);
console.log('files',saved,'errors',errs);await br.close();srv.close()})().catch(e=>{console.error('FAIL',e);process.exit(1)});
