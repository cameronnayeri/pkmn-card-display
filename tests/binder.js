// The Binder: favourite, owned and wanted cards. Local first and sync-ready (uids, updated, soft deletes, merge).
const {chromium,devices}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8814);
const NAMES=['Charizard ex','Pikachu','Mew','Umbreon VMAX','Gengar','Eevee'],RAR={0:'Double rare',1:'Common',2:'Illustration rare',3:'Secret rare',4:'Rare Holo',5:'Common'};
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const errs=[];let bad=0;
const ok=(name,cond,extra='')=>{console.log(cond?'ok  ':'FAIL',name,extra===''?'':JSON.stringify(extra));if(!cond)bad++};
const ctx=await b.newContext({acceptDownloads:true,viewport:{width:1440,height:900}});
await ctx.route('https://api.tcgdex.net/**',r=>{const u=r.request().url();const m=u.match(/\/cards\/(sv3-(\d+))$/);
 const body=m?{id:m[1],localId:String(+m[2]),name:NAMES[+m[2]-100],rarity:RAR[+m[2]-100],set:{id:'sv3',name:'Obsidian Flames'}}:NAMES.map((n,i)=>({id:'sv3-'+(100+i),localId:String(i),name:n,image:'https://assets.tcgdex.net/en/sv/sv3/'+(100+i)}));
 r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(body)})});
await ctx.route('https://assets.tcgdex.net/**',r=>{const m=r.request().url().match(/\/(\d+)\/(low|high)\.webp$/);r.fulfill({status:200,contentType:'image/webp',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(`art/mock${(+m[1]-100)%3}_${m[2]}.webp`)})});
const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8814/');await pg.evaluate(()=>{try{localStorage.clear();indexedDB.deleteDatabase('cardframe')}catch(e){}});await pg.reload();
await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
const cat=()=>pg.evaluate(()=>window.__cf.cat()),one=async n=>(await cat()).find(c=>c.name===n),wait=ms=>pg.waitForTimeout(ms);
await pg.click('#tabBinder');ok('binder opens full width with the panel hidden',await pg.evaluate(()=>getComputedStyle(document.getElementById('panel')).display==='none'&&!document.getElementById('binder').hidden));
ok('empty state invites adding',await pg.locator('.bempty #bstart').isVisible());await pg.screenshot({path:'binder_empty.png'});
await pg.click('#bstart');await pg.fill('#bsQ','x');await pg.press('#bsQ','Enter');await wait(800);ok('search shows results with quick buttons',await pg.locator('.bresc').count()===6);
await pg.click('[data-bres="0"] [data-bra=fav]');await pg.click('[data-bres="0"] [data-bra=own]');await pg.click('[data-bres="1"] [data-bra=own]');await pg.click('[data-bres="2"] [data-bra=want]');await pg.click('[data-bres="3"] [data-bra=want]');await pg.click('[data-bres="4"] [data-bra=fav]');await wait(1200);
let c=await cat();ok('one click adds to a list, no duplicates',c.length===5&&(await one('Charizard ex')).lists.fav&&(await one('Charizard ex')).lists.own,c.map(x=>x.name));
ok('details fill in set, number and rarity',(await one('Mew')).rarity==='Illustration rare'&&(await one('Mew')).set==='sv3'&&(await one('Mew')).number==='102',await one('Mew'));
ok('uids are random, records are timestamped',c.every(x=>/^[0-9a-f-]{36}$/.test(x.uid)&&x.updated>0));
await pg.click('#baddX');await wait(300);
const counts=await pg.evaluate(()=>Object.fromEntries([...document.querySelectorAll('[data-bfil]')].map(b=>[b.dataset.bfil,b.querySelector('.bn').textContent])));
ok('list counts',counts.all==='5'&&counts.fav==='2'&&counts.own==='2'&&counts.want==='2'&&counts.unframed==='2',counts);
await pg.screenshot({path:'binder_grid.png'});
// got it
const mew=(await one('Mew')).uid;await pg.hover(`[data-buid="${mew}"] .bart`);await pg.click(`[data-buid="${mew}"] [data-bgot]`);await wait(500);
ok('Got it moves a wanted card to Owned',(await one('Mew')).lists.own&&!(await one('Mew')).lists.want&&/Got Mew! 1 left/.test(await pg.textContent('#sayText')),await pg.textContent('#sayText'));
await pg.click('#sayUndo');await wait(500);ok('binder undo',(await one('Mew')).lists.want&&!(await one('Mew')).lists.own);
// keyboard
const pika=(await one('Pikachu')).uid;await pg.focus(`[data-buid="${pika}"]`);await pg.keyboard.press('f');await wait(400);ok('F toggles favorite on the focused card',(await one('Pikachu')).lists.fav);
await pg.keyboard.press('Control+z');await wait(400);ok('Ctrl+Z undoes it in the binder',!(await one('Pikachu')).lists.fav);
// filter and search
await pg.click('[data-bfil=want]');await wait(200);ok('Wanted list',await pg.locator('.bmain [data-buid]').count()===2);
await pg.click('[data-bfil=all]');await pg.fill('#bq','obsidian');await wait(400);ok('filter by set name',await pg.locator('.bmain [data-buid]').count()===5);await pg.fill('#bq','umbre');await wait(400);ok('filter by name',await pg.locator('.bmain [data-buid]').count()===1);await pg.fill('#bq','');await wait(300);
// details drawer
const ch=(await one('Charizard ex')).uid;await pg.click(`[data-buid="${ch}"] .bname`);await wait(400);ok('details drawer opens',await pg.locator('#bdet').isVisible());
await pg.click('[data-bqty="1"]');await pg.click('[data-bqty="1"]');await pg.selectOption('#bdCond','Near mint');await pg.selectOption('#bdProt','Toploader');await pg.fill('#bdPaid','$12.50');await pg.press('#bdPaid','Tab');await pg.fill('#bdTags','grail, trade');await pg.press('#bdTags','Tab');await pg.fill('#bdNotes','Pulled at the shop');await pg.press('#bdNotes','Tab');await wait(500);
const full=(await pg.evaluate(()=>window.__cf.catAll())).find(x=>x.name==='Charizard ex');
ok('details save: copies, condition, kept in, paid, tags, notes',full.qty===3&&full.condition==='Near mint'&&full.protection==='Toploader'&&full.paid===12.5&&full.tags.join()==='grail,trade'&&full.notes==='Pulled at the shop',full);
await pg.screenshot({path:'binder_detail.png'});
await pg.keyboard.press('Escape');await pg.keyboard.press('ArrowRight');
// put on the wall
await pg.click(`[data-buid="${ch}"] .bname`);await wait(300);await pg.click('#bdWall');await wait(1500);
ok('Put on the wall places the card in the builder',(await pg.evaluate(()=>window.__cf.art()))[0]==='Charizard ex',await pg.textContent('#sayText'));
ok('the drawer shows where it sits',/This wall, row 1, column 1/.test(await pg.textContent('#bdet')));await pg.keyboard.press('Escape');
await wait(200);const counts2=await pg.evaluate(()=>document.querySelector('[data-bfil=unframed] .bn').textContent);ok('Not on a wall drops it',counts2==='1',counts2);
// pages view
await pg.click('[data-bview=pages]');await wait(400);ok('binder pages: 9-pocket pages in a spread',await pg.locator('.bpage').count()===2&&await pg.locator('.pocket').count()===18);await pg.screenshot({path:'binder_pages.png'});await pg.click('[data-bview=grid]');
// bulk
const ids=(await cat()).slice(0,3).map(x=>x.uid);await pg.click(`[data-buid="${ids[0]}"] .bname`,{modifiers:['Shift']});await pg.click(`[data-buid="${ids[1]}"] .bname`);await pg.click(`[data-buid="${ids[2]}"] .bname`);await wait(200);
ok('shift-click selects, then clicks add to the selection',(await pg.evaluate(()=>window.__cf.bind().sel.length))===3);
await pg.fill('#bbTag','box 1');await pg.click('[data-bbulk=tag]');await wait(500);ok('bulk tag',(await pg.evaluate(()=>window.__cf.catAll())).filter(x=>x.tags.includes('box 1')).length===3);
await pg.click('[data-bbulk=del]');await wait(500);ok('bulk remove is a soft delete',(await cat()).length===2&&(await pg.evaluate(()=>window.__cf.catAll())).filter(x=>x.deleted).length===3);
await pg.click('#sayUndo');await wait(600);ok('remove undone',(await cat()).length===5);
// export, then merge into a second browser profile
await pg.click('.bmore summary');const [dj]=await Promise.all([pg.waitForEvent('download'),pg.click('#bexpJ')]);await dj.saveAs('binder.json');
await pg.click('.bmore summary');const [dc]=await Promise.all([pg.waitForEvent('download'),pg.click('#bexpC')]);await dc.saveAs('binder.csv');
const csv=fs.readFileSync('binder.csv','utf8');ok('CSV has a header and a row per card',csv.split('\r\n').length===6&&/Name,Set,Set name,Number/.test(csv)&&/Charizard ex/.test(csv));
// builder picker
await pg.click('#tab3d');await pg.click('#pt_cards');await wait(300);ok('Cards tab shows owned cards from the binder',await pg.locator('[data-bpick]').count()>=1);
// reload keeps everything
await pg.reload();await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});await wait(1500);ok('binder survives a reload',(await cat()).length===5&&(await one('Charizard ex')).qty===3);
const p2=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();p2.on('pageerror',e=>errs.push('p2: '+e.message));await p2.goto('http://localhost:8814/');await p2.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});await p2.click('#tabBinder');
const js=JSON.parse(fs.readFileSync('binder.json','utf8'));js.cards[0].name='Renamed elsewhere';js.cards[0].updated=Date.now()+1000;fs.writeFileSync('binder2.json',JSON.stringify(js));
await p2.setInputFiles('#bimp','binder.json');await p2.waitForTimeout(1500);ok('import into a fresh browser',(await p2.evaluate(()=>window.__cf.cat())).length===5,await p2.textContent('#sayText'));
await p2.setInputFiles('#bimp','binder2.json');await p2.waitForTimeout(1500);ok('merge keeps the newer version',(await p2.evaluate(()=>window.__cf.cat())).some(x=>x.name==='Renamed elsewhere')&&/Imported 1 card/.test(await p2.textContent('#sayText')),await p2.textContent('#sayText'));
// phone
const ph=await (await b.newContext({...devices['iPhone 13']})).newPage();ph.on('pageerror',e=>errs.push('phone: '+e.message));await ph.goto('http://localhost:8814/');await ph.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
await ph.selectOption('#viewSel','binder');await ph.waitForTimeout(500);ok('phone: binder fills the screen, no sideways scroll',await ph.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.getElementById('binder').getBoundingClientRect().height>500));await ph.screenshot({path:'binder_phone.png'});
console.log(bad?`${bad} FAILED`:'all passed');console.log('ERRS',errs);await b.close();srv.close()})();
