const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8803);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const errs=[];
const ctx=await b.newContext({viewport:{width:1440,height:900}});
const RAR={'sv3-100':{rarity:'Special illustration rare',variants:{holo:true,normal:false}},'sv3-101':{rarity:'Rare Holo',variants:{holo:true,normal:false}},'sv3-102':{rarity:'Common',variants:{normal:true,reverse:true}}};
await ctx.route('https://api.tcgdex.net/**',r=>{const u=r.request().url();const m=u.match(/\/cards\/([^?]+)$/);const body=m?{id:m[1],...RAR[decodeURIComponent(m[1])]}:[0,1,2].map(i=>({id:'sv3-'+(100+i),localId:String(i),name:['Mew ex','Charizard','Meowth'][i],image:'https://assets.tcgdex.net/en/sv/sv3/'+(100+i)}));r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(body)})});
await ctx.route('https://assets.tcgdex.net/**',r=>{const m=r.request().url().match(/\/(\d+)\/(low|high)\.webp$/);r.fulfill({status:200,contentType:'image/webp',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(`art/mock${+m[1]-100}_${m[2]}.webp`)})});
const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8803/');await pg.evaluate(()=>{try{localStorage.clear()}catch(e){}});await pg.reload();
await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
await pg.evaluate(()=>{const P=window.__cf.P();P.cols=3;P.rows=1;window.__cf.set('rows',1)});await pg.waitForTimeout(1500);
await pg.click('#pt_cards');await pg.locator('#artQ').scrollIntoViewIfNeeded();await pg.fill('#artQ','x');await pg.press('#artQ','Enter');await pg.waitForTimeout(1200);
for(const i of [0,1,2]){await pg.click(`[data-pick="${i}"]`,{position:{x:20,y:10}});await pg.waitForTimeout(1500)}
console.log('slots',await pg.evaluate(()=>[...document.querySelectorAll('.slot')].map(x=>x.title)));
console.log('holo off by default',await pg.evaluate(()=>window.__cf.P().holoOn));await pg.click('#pt_look');await pg.locator('#holoOn').scrollIntoViewIfNeeded();await pg.click('#holoOn');await pg.waitForTimeout(800);console.log('holo on',await pg.evaluate(()=>window.__cf.P().holoOn));
for(const cam of ['front','angle','side']){await pg.click(`[data-cam=${cam}]`);await pg.waitForTimeout(1500);await pg.screenshot({path:`holo_${cam}.png`,clip:{x:0,y:52,width:1100,height:740}})}
await pg.click('#pt_cards');await pg.locator('[data-slot="2"]').scrollIntoViewIfNeeded();await pg.click('[data-slot="2"]');await pg.selectOption('#cardCover','window');await pg.waitForTimeout(800);console.log('toggled',await pg.locator('[data-slot="2"]').getAttribute('title'));
await pg.reload();await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});await pg.waitForTimeout(1000);
console.log('after reload',await pg.evaluate(()=>[...document.querySelectorAll('.slot')].map(x=>x.title)));
console.log('ERRS',errs);await b.close();srv.close()})();
