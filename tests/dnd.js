const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8800);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const errs=[];
const ctx=await b.newContext({viewport:{width:1440,height:900}});
await ctx.route('https://api.tcgdex.net/**',r=>{const items=Array.from({length:24},(_,i)=>({id:'sv3-'+(100+i%3),localId:'1',name:'Meowth '+i,image:'https://assets.tcgdex.net/en/sv/sv3/'+(100+i%3)}));r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(items)})});
await ctx.route('https://assets.tcgdex.net/**',r=>{const m=r.request().url().match(/\/(\d+)\/(low|high)\.webp$/);r.fulfill({status:200,contentType:'image/webp',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(`art/mock${+m[1]-100}_${m[2]}.webp`)})});
const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8800/');await pg.evaluate(()=>{try{localStorage.clear()}catch(e){}});await pg.reload();
await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});await pg.click('[data-cam=front]');await pg.click('#pt_cards');await pg.waitForTimeout(800);
await pg.locator('#artQ').scrollIntoViewIfNeeded();await pg.fill('#artQ','meowth');await pg.press('#artQ','Enter');await pg.waitForTimeout(1500);
await pg.hover('[data-pick="5"]',{position:{x:30,y:12}});await pg.waitForTimeout(300);await pg.screenshot({path:'dnd_results.png',clip:{x:1080,y:0,width:360,height:900}});
const drag=async(sel,to)=>{const bx=await pg.locator(sel).boundingBox();const x0=bx.x+bx.width/2,y0=bx.y+Math.min(14,bx.height/2);await pg.mouse.move(x0,y0);await pg.mouse.down();await pg.mouse.move(x0+20,y0+10,{steps:4});await pg.mouse.move(to[0],to[1],{steps:12});await pg.waitForTimeout(100);const lab=await pg.textContent('#ghost span');await pg.mouse.up();await pg.waitForTimeout(1500);return lab};
const slotXY=async i=>pg.evaluate(i=>window.__cardXY(i),i);
console.log('drop result->card5 label',await drag('[data-pick="0"]',await slotXY(4)));
console.log('drop result->card1 label',await drag('[data-pick="1"]',await slotXY(0)));
console.log('drop result->empty space label',await drag('[data-pick="2"]',[60,700]));
const st=()=>pg.evaluate(()=>JSON.stringify({slots:[...document.querySelectorAll('.slot')].map(x=>x.classList.contains('empty')?'-':x.title.split(': ')[1]),park:[...document.querySelectorAll('.pk')].map(x=>x.title.split('.')[0])}));
console.log(await st());
// drag a card off the model into space -> parked
const from=await slotXY(4);await pg.mouse.move(from[0],from[1]);await pg.mouse.down();await pg.mouse.move(from[0]+15,from[1]+5,{steps:3});await pg.mouse.move(980,120,{steps:10});console.log('label',await pg.textContent('#ghost span'));await pg.mouse.up();await pg.waitForTimeout(1500);
console.log('after model->space',await st());
// drag parked card onto card 2 (occupied? no, empty) 
console.log('park->card2 label',await drag('.pk >> nth=0',await slotXY(1)));
console.log(await st());
// drag slot thumbnail (card1) onto card 2 in model -> swap
console.log('slot1->card2',await drag('[data-slot="0"]',await slotXY(1)));
console.log(await st());
await pg.screenshot({path:'dnd_view.png'});
// cancel: drag card off onto panel (not slot)
console.log('cancel label',await drag('[data-slot="1"]',[1200,850]));console.log(await st());
await pg.reload();await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});await pg.waitForTimeout(1000);console.log('after reload',await st());
console.log('ERRS',errs);await b.close();srv.close()})();
