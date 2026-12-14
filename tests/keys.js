const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8792);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const pg=await (await b.newContext({acceptDownloads:true,viewport:{width:1440,height:1000}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8792/');await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
await pg.click('#pt_print');
for(const kf of ['both','snug','tight','custom']){await pg.selectOption('#keyFit',kf);await pg.waitForTimeout(2500);
 console.log(kf,JSON.stringify(await pg.evaluate(()=>({parts:window.__cf.model.parts.filter(p=>p.kind==='key').map(p=>p.count+'x '+p.name+' '+p.size.map(v=>v.toFixed(2)).join('x')),plates:window.__cf.model.plates.map(p=>p.kind+':'+p.items.length),hw:document.getElementById('hardware').textContent.slice(-50),custom:!!document.getElementById('keyAdj')}))))}
await pg.selectOption('#keyFit','both');await pg.waitForTimeout(2500);
const [dl]=await Promise.all([pg.waitForEvent('download',{timeout:120000}),pg.click('#export')]);await dl.saveAs('keys_both.zip');
await pg.click('#pt_print');await pg.evaluate(()=>document.getElementById('keyFit').scrollIntoView({block:'center'}));await pg.screenshot({path:'keys_ui.png',clip:{x:0,y:250,width:420,height:500}});
console.log('ERRS',errs);await b.close();srv.close()})();
