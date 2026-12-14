// Saved frames (S1): the open wall is a named frame with Saved / Edited, Save updates it, Save as new copies it.
// Also: loading can be undone (S2), card art survives a reload from the image store (S3), export and import carry the images.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8801);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const errs=[];let bad=0;
const ok=(name,cond,extra='')=>{console.log(cond?'ok  ':'FAIL',name,extra);if(!cond)bad++};
const pg=await (await b.newContext({acceptDownloads:true,viewport:{width:1440,height:900}})).newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8801/');await pg.evaluate(()=>{try{localStorage.clear();indexedDB.deleteDatabase('cardframe')}catch(e){}});await pg.reload();
await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
const P=()=>pg.evaluate(()=>{const p=window.__cf.P();return `${p.cols}x${p.rows} ${p.mech} ${p.colBody}`});
const state=()=>pg.textContent('#openState'),title=()=>pg.textContent('#openTitle');
const settle=()=>pg.waitForTimeout(600);
const menu=async()=>{if(await pg.locator('#savedMenu').isHidden())await pg.click('#openName');await pg.waitForTimeout(150)};
const filled=()=>pg.evaluate(()=>window.__cf.art().filter(Boolean).length);
ok('starts untitled',(await title())==='Untitled wall'&&(await state())==='Not saved');
await pg.click('#pt_cards');await pg.setInputFiles('#artIn',['art/card1.png','art/card2.png']);await pg.waitForFunction(n=>new RegExp(n+' images added').test(document.getElementById('sayText').textContent),'2',{timeout:90000});
await pg.click('#pt_frame');await pg.fill('#cols','4');await pg.click('#pt_look');await pg.click('[data-target=colBody][data-col="#161616"]');await settle();
await menu();await pg.fill('#saveName','Living room');await pg.click('#saveFrame');await pg.waitForTimeout(800);
ok('saved and named',(await title())==='Living room'&&(await state())==='Saved',await state());
await pg.click('#pt_frame');await pg.fill('#cols','3');await settle();
ok('edited after a change',(await state())==='Edited');
await pg.keyboard.press('Escape');await pg.click('#tab3d');await pg.keyboard.press('Control+s');await pg.waitForFunction(()=>document.getElementById('openState').textContent==='Saved',null,{timeout:8000}).catch(()=>{});
ok('Ctrl+S saves over the open frame',(await state())==='Saved');
await menu();ok('still one frame',(await pg.locator('.saved li').count())===1);
await pg.click('#saveAsNew');await pg.waitForTimeout(800);
ok('save as new makes a copy',(await title())==='Living room copy'&&(await pg.locator('.saved li').count())===2,await title());
await pg.click('#pt_frame');await pg.click('.mech[data-mech=tilt]');await menu();await pg.fill('#saveName','Tilt base');await pg.click('#savePreset');await pg.waitForTimeout(800);
ok('preset saved',(await pg.locator('.saved li').count())===3);
// change things, then load the first frame; undo goes back
await pg.keyboard.press('Escape');await pg.click('#pt_cards');await pg.click('#artClear');await pg.click('#pt_frame');await pg.fill('#cols','2');await pg.click('.mech[data-mech=snap]');await settle();
const before=await P();ok('cleared before load',(await filled())===0,before);
await menu();await pg.click('.sv:has-text("Living room") >> nth=-1');await pg.waitForTimeout(2000);
ok('load restores settings and art',(await P())==='3x2 slide #161616'&&(await filled())===2,await P());
ok('load says it with undo',(await pg.textContent('#sayText')).startsWith('Loaded')&&await pg.locator('#sayUndo').isVisible());
await pg.click('#sayUndo');await pg.waitForTimeout(1500);
ok('undo the load',(await P())===before&&(await filled())===0,await P());
await pg.keyboard.press('Control+Shift+z');await pg.waitForTimeout(1500);ok('redo the load',(await filled())===2);
// reload: art comes back from the image store, the open frame and its state persist
const ls=await pg.evaluate(()=>localStorage.getItem('cardframe.art'));ok('working state stores image ids, not images',ls.length<600&&!/data:image/.test(ls),ls.length+' chars');
await pg.reload();await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});await pg.waitForTimeout(1500);
ok('art back after reload',(await filled())===2);ok('open frame after reload',(await title())==='Living room',(await title())+' '+(await state()));
// export carries the images
await menu();const [dl]=await Promise.all([pg.waitForEvent('download',{timeout:60000}),pg.click('#expSaved')]);await dl.saveAs('saved_export.json');
const js=JSON.parse(fs.readFileSync('saved_export.json','utf8'));ok('export has images',js.v===2&&Object.keys(js.images).length===2&&js.saved.length===3,Object.keys(js.images).length+' images');
// delete with undo from the status line
await pg.click('.saved li >> nth=0 >> [data-del]');await pg.waitForTimeout(500);ok('deleted',(await pg.locator('.saved li').count())===2);
await pg.click('#sayUndo');await pg.waitForTimeout(800);await menu();ok('delete undone',(await pg.locator('.saved li').count())===3);
for(let i=0;i<3;i++){await menu();await pg.click('.saved li >> nth=0 >> [data-del]');await pg.waitForTimeout(400)}
await menu();ok('all deleted',(await pg.locator('.saved li').count())===0);
// import into a fresh browser profile, so the images must come from the file
const pg2=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();pg2.on('pageerror',e=>errs.push(e.message));
await pg2.goto('http://localhost:8801/');await pg2.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
await pg2.click('#openName');await pg2.setInputFiles('#impSaved','saved_export.json');await pg2.waitForFunction(()=>/Imported|not a card/.test(document.getElementById('sayText').textContent),null,{timeout:20000}).catch(()=>{});await pg2.waitForTimeout(300);
ok('import',(await pg2.locator('.saved li').count())===3,(await pg2.textContent('#sayText'))+' '+(await pg2.locator('.saved li').count()));
await pg2.click('.sv:has-text("Living room copy")');await pg2.waitForTimeout(2000);
ok('imported frame has its art',(await pg2.evaluate(()=>window.__cf.art().filter(Boolean).length))===2);
await pg2.click('#openName');await pg2.waitForTimeout(200);await pg2.screenshot({path:'saved_menu.png',clip:{x:0,y:0,width:700,height:520}});
console.log(bad?`${bad} FAILED`:'all passed');console.log('ERRS',errs);await b.close();srv.close()})();
