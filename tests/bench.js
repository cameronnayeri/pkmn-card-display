const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8808);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const errs=[];
const ctx=await b.newContext({viewport:{width:1440,height:900}});
await ctx.route('https://api.tcgdex.net/**',r=>{const u=r.request().url();const m=u.match(/\/cards\/([^?]+)$/);const body=m?{id:m[1],rarity:'Common'}:[0,1,2].map(i=>({id:'sv3-'+(100+i),localId:'1',name:'Pika '+i,image:'https://assets.tcgdex.net/en/sv/sv3/'+(100+i)}));r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(body)})});
await ctx.route('https://assets.tcgdex.net/**',r=>{const m=r.request().url().match(/\/(\d+)\/(low|high)\.webp$/);r.fulfill({status:200,contentType:'image/webp',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(`art/mock${+m[1]-100}_${m[2]}.webp`)})});
const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8808/');await pg.evaluate(()=>{try{localStorage.clear();indexedDB.deleteDatabase('cardframe')}catch(e){}});await pg.reload();
await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});await pg.click('[data-cam=front]');
// 3x2 = 6 slots; upload 7 -> one to bench
await pg.setInputFiles('#artIn',[1,2,3,4,5,1,2].map(i=>`art/card${i}.png`));await pg.waitForTimeout(3000);
const st=()=>pg.evaluate(()=>({frame:[...document.querySelectorAll('.slot')].filter(x=>!x.classList.contains('empty')).length,bench:document.querySelectorAll('#controls .bench .bc').length,vbench:document.querySelectorAll('#vbench .bc').length,slotW:document.querySelector('.slot')?.getBoundingClientRect().width|0}));
console.log('after 7 uploads',JSON.stringify(await st()));
// replace card 1 with a search result dropped on the model -> displaced goes to bench
await pg.locator('#artQ').scrollIntoViewIfNeeded();await pg.fill('#artQ','pika');await pg.press('#artQ','Enter');await pg.waitForTimeout(1200);
const drag=async(sel,to)=>{const bx=await pg.locator(sel).first().boundingBox();const x0=bx.x+bx.width/2,y0=bx.y+Math.min(12,bx.height/2);await pg.mouse.move(x0,y0);await pg.mouse.down();await pg.mouse.move(x0+20,y0+10,{steps:4});await pg.mouse.move(to[0],to[1],{steps:12});await pg.waitForTimeout(150);const lab=await pg.textContent('#ghost span');await pg.mouse.up();await pg.waitForTimeout(1800);return lab};
console.log('result->card1',await drag('[data-pick="0"]',await pg.evaluate(()=>window.__cardXY(0))),JSON.stringify(await st()));
// drag a card off the model onto the preview bench strip
const c2=await pg.evaluate(()=>window.__cardXY(1));const vb=await pg.locator('#vbench').boundingBox();
await pg.mouse.move(c2[0],c2[1]);await pg.mouse.down();await pg.mouse.move(c2[0]+15,c2[1]+5,{steps:3});await pg.mouse.move(vb.x+vb.width/2,vb.y+vb.height/2,{steps:10});console.log('label',await pg.textContent('#ghost span'));await pg.mouse.up();await pg.waitForTimeout(1800);
console.log('after model->bench',JSON.stringify(await st()));
// drag from the preview bench onto card 2 on the model
console.log('vbench->card2',await drag('#vbench .bc',await pg.evaluate(()=>window.__cardXY(1))),JSON.stringify(await st()));
// panel: select slot 3 then click a panel bench card -> placed, displaced to bench
await pg.locator('[data-slot="2"]').scrollIntoViewIfNeeded();await pg.click('[data-slot="2"]');await pg.click('#controls .bench .bc >> nth=0');await pg.waitForTimeout(1500);console.log('click-place',JSON.stringify(await st()));
await pg.click('[data-slot="0"]');await pg.click('#artDel');await pg.waitForTimeout(1000);console.log('to bench',JSON.stringify(await st()));
await pg.screenshot({path:'bench_view.png'});await pg.locator('#controls .bench').scrollIntoViewIfNeeded();await pg.screenshot({path:'bench_panel.png',clip:{x:1100,y:0,width:340,height:900}});
await pg.reload();await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});await pg.waitForTimeout(1200);console.log('after reload',JSON.stringify(await st()));
console.log('ERRS',errs);await b.close();srv.close()})();
