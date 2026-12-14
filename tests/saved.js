const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','docs','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8801);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const errs=[];
const pg=await (await b.newContext({acceptDownloads:true,viewport:{width:1440,height:900}})).newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8801/');await pg.evaluate(()=>{try{localStorage.clear();indexedDB.deleteDatabase('cardframe')}catch(e){}});await pg.reload();
await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
const P=()=>pg.evaluate(()=>{const p=window.__cf.P();return `${p.cols}x${p.rows} ${p.mech} ${p.colBody}`});
await pg.setInputFiles('#artIn',['art/card1.png','art/card2.png']);await pg.waitForTimeout(1500);
await pg.fill('#cols','4');await pg.waitForTimeout(500);await pg.click('[data-target=colBody][data-col="#161616"]');
await pg.fill('#saveName','Living room 4x2');await pg.click('#saveFrame');await pg.waitForTimeout(800);
await pg.click('.mech[data-mech=tilt]');await pg.fill('#saveName','Tilt base');await pg.click('#savePreset');await pg.waitForTimeout(800);
await pg.click('#setDef');await pg.waitForTimeout(300);
console.log('saved list',await pg.locator('.saved li').count(),await pg.locator('.saved li b').allTextContents());
// change things, then load the frame
await pg.click('#artClear');await pg.fill('#cols','2');await pg.click('.mech[data-mech=snap]');await pg.waitForTimeout(800);
console.log('before load',await P(),await pg.locator('.slot:not(.empty)').count());
await pg.click('.sv:has-text("Living room 4x2")');await pg.waitForTimeout(2500);
console.log('after load frame',await P(),'art',await pg.locator('.slot:not(.empty)').count());
await pg.click('#reset');await pg.waitForTimeout(1500);console.log('after reset (my default)',await P());
await pg.click('.sv:has-text("Tilt base")');await pg.waitForTimeout(1500);console.log('after preset',await P(),'art kept',await pg.locator('.slot:not(.empty)').count());
// export
const [dl]=await Promise.all([pg.waitForEvent('download',{timeout:60000}),pg.click('#expSaved')]);await dl.saveAs('saved_export.json');console.log('export',dl.suggestedFilename(),fs.statSync('saved_export.json').size);
// reload persists
await pg.reload();await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});await pg.waitForTimeout(1000);
console.log('after reload list',await pg.locator('.saved li').count());
// delete both, then import
for(let i=0;i<2;i++){await pg.click('.saved li >> nth=0 >> [data-del]');await pg.waitForTimeout(500)}
console.log('after delete',await pg.locator('.saved li').count());
await pg.setInputFiles('#impSaved','saved_export.json');await pg.waitForTimeout(1500);console.log('after import',await pg.locator('.saved li').count(),await pg.textContent('.sec:first-child .note'));console.log('idb',await pg.evaluate(()=>new Promise(r=>{const q=indexedDB.open('cardframe');q.onsuccess=()=>{const t=q.result.transaction('saved').objectStore('saved').getAll();t.onsuccess=()=>r(t.result.length)}})),'secs',await pg.evaluate(()=>[...document.querySelectorAll('.sec')].slice(0,2).map(x=>x.className+':'+x.querySelector('h2').textContent)));
await pg.screenshot({path:'saved_panel.png',clip:{x:1100,y:0,width:340,height:420}});
console.log('ERRS',errs);await b.close();srv.close()})();
