const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8804);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const errs=[];
const ctx=await b.newContext({viewport:{width:1440,height:900}});
const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/fonts|TUNNEL/.test(m.text()))errs.push(m.text().slice(0,300))});
await pg.goto('http://localhost:8804/');await pg.evaluate(()=>{try{localStorage.clear()}catch(e){}});await pg.reload();
await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
await pg.evaluate(()=>{const P=window.__cf.P();P.cols=3;P.rows=3;P.finish='none';window.__cf.set('rows',3)});await pg.waitForTimeout(1500);
const files=Array.from({length:9},(_,i)=>`art/card${(i%5)+1}.png`);await pg.click('#pt_cards');await pg.setInputFiles('#artIn',files);await pg.waitForFunction(n=>new RegExp(n+' images added').test(document.getElementById('sayText').textContent),'9',{timeout:90000});
await pg.click('#pt_look');await pg.locator('#holoOn').scrollIntoViewIfNeeded();await pg.click('#holoOn');await pg.waitForTimeout(500);await pg.click('#pt_cards');
const pats=['mirror','sheen','starlight','cosmos','cracked','swirl','etched','rainbow','gold'];
for(let i=0;i<9;i++){await pg.locator(`[data-slot="${i}"]`).scrollIntoViewIfNeeded();await pg.click(`[data-slot="${i}"]`);await pg.waitForTimeout(200);await pg.selectOption('#cardCover','full');await pg.waitForTimeout(300);await pg.selectOption('#cardPattern',pats[i]);await pg.waitForTimeout(300);if(await pg.locator(`[data-slot="${i}"][aria-pressed=true]`).count())await pg.click(`[data-slot="${i}"]`)}
console.log(await pg.evaluate(()=>[...document.querySelectorAll('.slot')].map(x=>x.title.replace(/^Card \d+: ?/,''))));
await pg.click('[data-cam=front]');await pg.waitForTimeout(1500);await pg.screenshot({path:'holo2_front.png',clip:{x:0,y:52,width:1100,height:740}});
await pg.click('[data-cam=angle]');await pg.waitForTimeout(1500);await pg.screenshot({path:'holo2_angle.png',clip:{x:0,y:52,width:1100,height:740}});
console.log('ERRS',errs);await b.close();srv.close()})();
