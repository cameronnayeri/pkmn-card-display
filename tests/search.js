const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8797);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const errs=[];
const ctx=await b.newContext({acceptDownloads:true,viewport:{width:1440,height:900}});
const reqs=[];
await ctx.route('https://api.tcgdex.net/**',r=>{reqs.push(r.request().url());const items=[0,1,2].map(i=>({id:'sv3-'+(100+i),localId:String(100+i),name:'Charizard '+i,image:'https://assets.tcgdex.net/en/sv/sv3/'+(100+i)}));items.push({id:'x',name:'bad',image:'javascript:alert(1)'});r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(items)})});
await ctx.route('https://assets.tcgdex.net/**',r=>{const m=r.request().url().match(/\/(\d+)\/(low|high)\.webp$/);const i=m?(+m[1]-100):0;r.fulfill({status:200,contentType:'image/webp',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(`art/mock${i}_${m?m[2]:'low'}.webp`)})});
const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8797/');await pg.evaluate(()=>{try{localStorage.clear()}catch(e){}});await pg.reload();
await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});await pg.click('[data-cam=front]');await pg.click('#pt_cards');
await pg.locator('#artQ').scrollIntoViewIfNeeded();await pg.fill('#artQ','charizard');await pg.press('#artQ','Enter');await pg.waitForTimeout(1500);
console.log('results',await pg.locator('.results button').count(),reqs[0]);
await pg.click('[data-pick="0"]');await pg.waitForTimeout(1500);await pg.click('[data-pick="2"]');await pg.waitForTimeout(1500);
await pg.setInputFiles('#artIn',['art/card1.png']);await pg.waitForTimeout(2500);
console.log('slots filled',await pg.locator('.slot:not(.empty)').count(),'msg',await pg.locator('#artForm ~ p.note').first().textContent().catch(()=>''));
// a click only selects; Swap then a click swaps: slot0 <-> slot4
await pg.click('[data-slot="0"]');console.log('selected',await pg.evaluate(()=>window.__cf.sel()));await pg.click('#artSwap');await pg.click('[data-slot="4"]');await pg.click('#artDesel');await pg.waitForTimeout(800);
// drag swap: slot1 -> slot5
await pg.dragAndDrop('[data-slot="1"]','[data-slot="5"]');await pg.waitForTimeout(800);
console.log('order',await pg.evaluate(()=>JSON.stringify([...document.querySelectorAll('.slot')].map(x=>x.classList.contains('empty')?'-':(x.title.split(': ')[1]||'img')))));
await pg.click('#pt_look');await pg.locator('#colAdv summary').scrollIntoViewIfNeeded();if(!(await pg.evaluate(()=>document.getElementById('colAdv').open)))await pg.click('#colAdv summary');
await pg.click('[data-target=cp_front][data-col="#0086D6"]');await pg.waitForTimeout(800);
console.log('front color',await pg.evaluate(()=>window.__cf.P().cp));
await pg.screenshot({path:'search.png'});
await pg.click('#pt_cards');await pg.locator('#artForm').scrollIntoViewIfNeeded();await pg.screenshot({path:'search2.png'});
console.log('ERRS',errs);await b.close();srv.close()})();
