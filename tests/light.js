const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8809);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const errs=[];
const pg=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8809/');await pg.evaluate(()=>{try{localStorage.clear()}catch(e){}});await pg.reload();
await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
await pg.click('#pt_cards');await pg.setInputFiles('#artIn',[1,2,3,4,5,1].map(i=>`art/card${i}.png`));await pg.waitForFunction(n=>new RegExp(n+' images added').test(document.getElementById('sayText').textContent),'6',{timeout:90000});await pg.click('#pt_look');
await pg.locator('#light').scrollIntoViewIfNeeded();await pg.click('[data-seg=setting][data-v=wall]');await pg.click('[data-target=bg][data-col="#ECEAE6"]');await pg.waitForTimeout(1000);
for(const l of ['studio','gallery','daylight','warm','picture','flat']){await pg.selectOption('#light',l);await pg.waitForTimeout(1800);await pg.screenshot({path:`light_${l}.png`,clip:{x:0,y:52,width:1100,height:720}})}
console.log('ERRS',errs);await b.close();srv.close()})();
