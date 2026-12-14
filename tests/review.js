// Checks for the FABLE_REVIEW.md top five: D1, F1/S2, C1 to C3, L1/L3/L4/A1, S3/S1, plus the plate crash fix.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8812);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const errs=[];let bad=0;
const ok=(name,cond,extra='')=>{console.log(cond?'ok  ':'FAIL',name,extra===''?'':JSON.stringify(extra));if(!cond)bad++};
const ctx=await b.newContext({acceptDownloads:true,viewport:{width:1440,height:900}});
await ctx.route('https://api.tcgdex.net/**',r=>{const u=r.request().url();const m=u.match(/\/cards\/([^?]+)$/);const body=m?{id:m[1],rarity:'Common'}:[0,1,2].map(i=>({id:'sv3-'+(100+i),localId:'1',name:'Pika '+i,image:'https://assets.tcgdex.net/en/sv/sv3/'+(100+i)}));r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(body)})});
await ctx.route('https://assets.tcgdex.net/**',r=>{const m=r.request().url().match(/\/(\d+)\/(low|high)\.webp$/);r.fulfill({status:200,contentType:'image/webp',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(`art/mock${+m[1]-100}_${m[2]}.webp`)})});
const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8812/');await pg.evaluate(()=>{try{localStorage.clear();indexedDB.deleteDatabase('cardframe')}catch(e){}});await pg.reload();
await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});await pg.click('[data-cam=front]');await pg.waitForTimeout(500);
const cf=f=>pg.evaluate(f);const settle=()=>pg.waitForTimeout(700);const idle=()=>pg.waitForFunction(()=>document.getElementById('busy').hidden,null,{timeout:120000});
const art=()=>cf(()=>window.__cf.art()),bench=()=>cf(()=>window.__cf.bench());

// L1: four tabs, keys 1 to 4
ok('opens on Frame',await cf(()=>window.__cf.ptab())==='frame');
await pg.click('#tab3d');await pg.keyboard.press('2');ok('key 2 opens Cards',await cf(()=>window.__cf.ptab())==='cards');
// fill a 3x2 wall with six named cards
await pg.setInputFiles('#artIn',[1,2,3,4,5,1].map(i=>`art/card${i}.png`));await pg.waitForFunction(()=>/6 images added/.test(document.getElementById('sayText').textContent),null,{timeout:60000});
await cf(()=>{});ok('six cards on the wall',(await art()).filter(Boolean).length===6);
await pg.waitForFunction(()=>!window.__cf.art().includes('img'),null,{timeout:20000});const ids0=await art();
// C1: a click only selects
await pg.click('[data-slot="0"]');await pg.click('[data-slot="4"]');await settle();
ok('click selects, never swaps',JSON.stringify(await art())===JSON.stringify(ids0)&&await cf(()=>window.__cf.sel())===4);
ok('inspector shows the position',/Row 2, column 2/.test(await pg.textContent('.insph b')));
// C2: new art goes to the selected card, the replaced card goes to the bench, selection moves to the next empty card
await pg.click('#artDel');await settle();ok('To bench empties the card',(await art())[4]===null&&(await bench()).length===1);
ok('selection stays on the now-empty card',await cf(()=>window.__cf.sel())===4);
await pg.fill('#artQ','pika');await pg.press('#artQ','Enter');await pg.waitForTimeout(1200);await pg.click('[data-pick="1"]');await pg.waitForTimeout(1500);
ok('search result fills the selected card',(await art())[4]==='Pika 1',await art());
ok('status names the position',/row 2, column 2/.test(await pg.textContent('#sayText')),await pg.textContent('#sayText'));
await pg.click('[data-slot="1"]');await pg.click('[data-pick="2"]');await pg.waitForTimeout(1500);
ok('picking onto a full card benches the old one',(await art())[1]==='Pika 2'&&(await bench()).length===2,await bench());
// L3: the bench is a row of its own, under the 3D view
const vb=await pg.locator('#vbench').boundingBox(),cv=await pg.locator('#view canvas').boundingBox();
ok('bench row sits below the view',vb&&cv&&vb.y>=cv.y+cv.height-1,{bench:vb&&vb.y,viewBottom:cv.y+cv.height});
// a file dropped on a model card lands on that card
ok('wall full: selection clears',await cf(()=>window.__cf.sel())===-1);
const xy=await cf(()=>window.__cardXY(5));
await pg.evaluate(async([x,y])=>{const r=await fetch(document.querySelector('[data-slot="0"]').style.backgroundImage.slice(5,-2));const f=new File([await r.blob()],'drop.jpg',{type:'image/jpeg'});const dt=new DataTransfer();dt.items.add(f);document.getElementById('view').dispatchEvent(new DragEvent('drop',{dataTransfer:dt,clientX:x,clientY:y,bubbles:true,cancelable:true}))},xy);
await pg.waitForTimeout(1500);ok('file dropped on the bottom-right card lands there',/added to row 2, column 3/.test(await pg.textContent('#sayText')),await pg.textContent('#sayText'));
// C3: cards keep row and column when the grid changes; sliding back within one change restores them
await cf(()=>window.__cf.commit());const before=await art();
await pg.click('#pt_frame');const sl=pg.locator('#cols_r');
const b0=(await bench()).length;await sl.focus();
const quick=await cf(()=>{const r=document.getElementById('cols_r'),fire=v=>{r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}))};fire(2);const mid=[window.__cf.art(),window.__cf.bench().length];fire(3);return [mid,window.__cf.art()]});
const a2=quick[0][0];ok('3 to 2 across keeps rows and columns',a2[0]===before[0]&&a2[1]===before[1]&&a2[2]===before[3]&&a2[3]===before[4],a2);
ok('the right column goes to the bench',quick[0][1]===b0+2,[b0,quick[0][1]]);
ok('back to 3 in the same change restores every card',JSON.stringify(quick[1])===JSON.stringify(before));
await pg.keyboard.press('ArrowLeft');await idle();await settle();
await pg.click('#tab3d');await pg.keyboard.press('Control+z');await idle();await settle();
ok('undo brings the column back',JSON.stringify(await art())===JSON.stringify(before)&&await cf(()=>window.__cf.P().cols)===3);
// F1: undo and redo for a slider, clear bench, reset
await pg.fill('#gapX','20');await settle();await pg.keyboard.press('Escape');await pg.click('#tab3d');
await pg.keyboard.press('Control+z');await settle();ok('undo a setting',await cf(()=>window.__cf.P().gapX)===13);
await pg.keyboard.press('Control+y');await settle();ok('redo a setting',await cf(()=>window.__cf.P().gapX)===20);
const nb=(await bench()).length;await pg.click('#benchClear');await settle();ok('clear bench',(await bench()).length===0);
await pg.click('#sayUndo');await settle();ok('Undo in the status line brings the bench back',(await bench()).length===nb);
await pg.click('#openName');await pg.click('#reset');await idle();await settle();ok('reset',await cf(()=>window.__cf.P().gapX)===13);
await pg.click('#sayUndo');await idle();await settle();ok('reset undone',await cf(()=>window.__cf.P().gapX)===20);
// A1: focus stays on the control after the panel redraws
await pg.focus('#keyholes');await pg.keyboard.press('Space');await settle();
ok('focus kept after a checkbox',await cf(()=>document.activeElement.id)==='keyholes');
await pg.focus('.mech[data-mech=snap]');await pg.keyboard.press('Enter');await idle();
ok('focus kept after a mechanism',await cf(()=>document.activeElement.dataset.mech)==='snap');
await pg.click('.mech[data-mech=slide]');await idle();
// L4: outside Cards, a drag on a card orbits; in Cards it moves the card
await pg.click('[data-cam=front]');await pg.waitForTimeout(800);
const drag=async(from,to)=>{await pg.mouse.move(from[0],from[1]);await pg.mouse.down();await pg.mouse.move(from[0]+15,from[1]+5,{steps:3});await pg.mouse.move(to[0],to[1],{steps:10});const g=await pg.locator('#ghost').isVisible();await pg.mouse.up();await pg.waitForTimeout(1200);return g};
const camPos=()=>cf(()=>{const m=window.__cardXY(0);return m.map(Math.round).join(',')});
let p0=await camPos(),c0=await cf(()=>window.__cardXY(0));const g1=await drag(c0,[c0[0]+200,c0[1]+40]);
ok('Frame tab: dragging a card orbits',!g1&&(await camPos())!==p0&&JSON.stringify(await art())===JSON.stringify(before));
await pg.click('[data-cam=front]');await pg.waitForTimeout(800);await pg.click('#pt_cards');
c0=await cf(()=>window.__cardXY(0));const c4=await cf(()=>window.__cardXY(4));const g2=await drag(c0,c4);
const a3=await art();ok('Cards tab: dragging a card moves it',g2&&a3[4]===before[0]&&a3[0]===before[4],a3);
const c2=await cf(()=>window.__cardXY(2));await pg.mouse.click(c2[0],c2[1]);await settle();
ok('Cards tab: clicking a model card selects it',await cf(()=>window.__cf.sel())===2);
await pg.mouse.move(c0[0],c0[1]);await pg.waitForTimeout(200);ok('hover shows a grab cursor',await cf(()=>document.querySelector('#view canvas').style.cursor)==='grab');
await pg.screenshot({path:'review_cards.png'});
// D1: the preview builds without labels; the labelled build is made for downloads
await pg.click('#pt_frame');
const t=await cf(()=>{const P=window.__cf.P();Object.assign(P,{cols:12,rows:12,frame:true,labels:true,mech:'slide'});const a=performance.now();window.__cf.set('cols',12);const pv=performance.now()-a;return {pv:Math.round(pv),preview:window.__cf.model.preview,parts:window.__cf.model.parts.length}});
const f=await cf(async()=>{const a=performance.now();const F=await window.__cf.full();return {ms:Math.round(performance.now()-a),parts:F.parts.length,named:F.parts.some(p=>/strip T\d/.test(p.name)),plates:F.plates.length,pvPlates:window.__cf.model.plates.length}});
ok('12 × 12 framed wall: preview is a fraction of the labelled build',t.preview&&t.pv*2<f.ms,{preview_ms:t.pv,labelled_ms:f.ms});
ok('labelled build has the engraved parts and the same plate count',f.parts>t.parts&&f.named&&f.plates===f.pvPlates,{parts:[t.parts,f.parts],plates:f.plates});
const tc=await cf(()=>{const a=performance.now();document.querySelector('[data-col]');return 0});
await idle();await pg.click('#pt_look');const pops0=await cf(()=>window.__cf.pops());await pg.click('[data-target=colBody][data-col="#161616"]');await pg.click('[data-target=bg][data-col="#2B2D31"]');await pg.selectOption('#light','warm');await settle();
ok('color, backdrop and lighting change in place',await cf(()=>window.__cf.pops())===pops0&&await pg.locator('#busy').isHidden(),{rebuilds:(await cf(()=>window.__cf.pops()))-pops0});
// bug: a part too big for the bed left an empty plate and crashed the plate view
const pk=await cf(()=>window.__cf.pack([{name:'Holder body (one per card)',kind:'body',size:[300,90,5],count:2},{name:'Backer 1×1 A',kind:'backer',size:[80,100,8],count:1},{name:'Backer 1×1 B',kind:'backer',size:[80,100,8],count:2},{name:'Bowtie key, snug 0.15',kind:'key',size:[15,8,1.6],count:3}]));
ok('a part too big for the bed leaves no empty plate',pk.length===2&&pk.every(x=>x.n>0),pk);
ok('plate titles list contents',pk[0].title==='3 × backer 1×1 (A, B)'&&pk[1].title==='3 keys',pk.map(x=>x.title));
await pg.click('#tab3d');
// S3: 40 cards survive a reload
await cf(()=>{const P=window.__cf.P();Object.assign(P,{cols:8,rows:5});window.__cf.set('cols',8)});await idle();await pg.click('#pt_cards');await pg.click('#artClear');
await pg.evaluate(async()=>{const dt=new DataTransfer();for(let i=0;i<40;i++){const c=document.createElement('canvas');c.width=600;c.height=830;const x=c.getContext('2d'),im=x.createImageData(600,830);for(let k=0;k<im.data.length;k++)im.data[k]=Math.random()*255;x.putImageData(im,0,0);const bl=await new Promise(r=>c.toBlob(r,'image/png'));dt.items.add(new File([bl],`n${i}.png`,{type:'image/png'}))}
 document.getElementById('view').dispatchEvent(new DragEvent('drop',{dataTransfer:dt,clientX:5,clientY:5,bubbles:true,cancelable:true}))});
await pg.waitForFunction(()=>/40 images added/.test(document.getElementById('sayText').textContent),null,{timeout:240000}).catch(()=>{});await pg.waitForTimeout(1500);
const sizes=await cf(()=>({ls:Object.keys(localStorage).reduce((a,k)=>a+localStorage.getItem(k).length,0)}));
await pg.reload();await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});await pg.waitForTimeout(3000);
ok('40 noisy card images are all there after a reload',(await art()).filter(Boolean).length===40,{after:(await art()).filter(Boolean).length,localStorageChars:sizes.ls});
await pg.screenshot({path:'review_40.png'});
// phone: tabs and no sideways scroll
const ph=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true})).newPage();ph.on('pageerror',e=>errs.push('phone: '+e.message));
await ph.goto('http://localhost:8812/');await ph.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});await ph.waitForTimeout(1000);
ok('phone: no sideways scroll',await ph.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await ph.screenshot({path:'review_phone.png'});
console.log(bad?`${bad} FAILED`:'all passed');console.log('ERRS',errs);await b.close();srv.close()})();
