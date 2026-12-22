/* a phone with the old version open gets the new one by itself; an open form is left alone until closed. usage: old build in $OLD, new build in $NEW */
const {chromium}=require('/opt/npm-tools/node_modules/playwright'),http=require('http'),fs=require('fs'),A=require('assert');
let dir=process.env.OLD;const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0],f=dir+(u==='/'?'/index.html':u);if(u.startsWith('/sb')){r.writeHead(200,{'content-type':'application/json'});return r.end('[]')}if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'cache-control':'max-age=600','content-type':f.endsWith('.js')?'text/javascript':f.endsWith('html')?'text/html':'application/octet-stream'});r.end(fs.readFileSync(f))}).listen(8124);
(async()=>{const b=await chromium.launch(),c=await b.newContext(),p=await c.newPage();const V=()=>p.evaluate(()=>caches.keys().then(k=>k.join()));
await p.goto('http://localhost:8124/');await p.waitForTimeout(2500);console.log('open');const v1=await V(),has=()=>p.evaluate(()=>window.TESTMARK||'');A.equal(await has(),'');
dir=process.env.NEW;await p.reload();await p.waitForTimeout(6000);console.log('updated');A.notEqual(await V(),v1);A.equal(await has(),'new','old page replaced by itself');
// next update, this time with a form open
const n2='/tmp/site3';fs.rmSync(n2,{recursive:true,force:true});fs.cpSync(process.env.NEW,n2,{recursive:true});fs.appendFileSync(n2+'/app.js','\nwindow.TESTMARK="newer";');fs.writeFileSync(n2+'/sw.js',fs.readFileSync(n2+'/sw.js','utf8').replace(/hisab-[0-9a-f]{10}/,'hisab-aaaaaaaaaa'));dir=n2;
await p.evaluate(()=>{H.U.sheets=[{k:'tx'}];return navigator.serviceWorker.getRegistration().then(r=>r.update())});await p.waitForTimeout(5000);A.equal(await has(),'new','form not disturbed');await p.evaluate(()=>{H.U.sheets=[]});await p.waitForTimeout(3500);A.equal(await has(),'newer');
let n=0;p.on('framenavigated',()=>n++);await p.waitForTimeout(4000);A.equal(n,0,'no reload loop');await c.setOffline(true);await p.reload();await p.waitForSelector('.login');
console.log('UPDATE OK');await b.close();srv.close()})().catch(e=>{console.error('FAIL',e);process.exit(1)});
