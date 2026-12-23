/* staying signed in: a passing refusal keeps the person in, a real one signs out, two tabs renew once */
const fs=require('fs');let c=fs.readFileSync(__dirname+'/s.cjs','utf8');
c=c.slice(0,c.indexOf("const tap=async"))+`
const old=q=>q.evaluate(()=>{const s=JSON.parse(localStorage['hisab:session']);s.exp=1;localStorage['hisab:session']=JSON.stringify(s)}),R='**/auth/v1/token?grant_type=refresh_token';let n=0,mode='403';
await p.c.route(R,async r=>{n++;await new Promise(o=>setTimeout(o,400));if(mode==='403')return r.fulfill({status:403,body:'<html>blocked</html>'});if(mode==='gone')return r.fulfill({status:400,contentType:'application/json',body:JSON.stringify({error_code:'refresh_token_not_found',msg:'x'})});const s=await p.evaluate(()=>JSON.parse(localStorage['hisab:session']));r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({access_token:s.at,refresh_token:'new'+Math.random(),expires_in:3600,user:{id:s.uid,email:s.email}})})});
await old(p);await p.reload();await p.waitForTimeout(1800);A(n>0);A.equal(await p.locator('.login').count(),0,'stays in after a passing refusal');
mode='ok';n=0;const p3=await p.c.newPage();await p3.goto('http://localhost:8124/');await p3.waitForTimeout(1500);n=0;await old(p);await Promise.all([p.reload(),p3.reload()]);await p.waitForTimeout(2500);A.equal(n,1,'renewed once for two tabs, got '+n);A.equal(await p.locator('.login').count()+await p3.locator('.login').count(),0);await p3.close();
mode='gone';await old(p);await p.reload();await p.locator('.login').waitFor({timeout:5000});
console.log('SESSION OK');await br.close();srv.close()})().catch(e=>{console.error('FAIL',e);process.exit(1)});`;
module._compile(c,__filename);
