// Checks for the second review round: F2 (checks that fix), E1 (names by position, wall map), M1 (phone layout),
// S4 (thumbnails) and the collection wall.
const {chromium,devices}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8813);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const errs=[];let bad=0;
const ok=(name,cond,extra='')=>{console.log(cond?'ok  ':'FAIL',name,extra===''?'':JSON.stringify(extra));if(!cond)bad++};
const pg=await (await b.newContext({acceptDownloads:true,viewport:{width:1440,height:900}})).newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8813/');await pg.evaluate(()=>{try{localStorage.clear();indexedDB.deleteDatabase('cardframe')}catch(e){}});await pg.reload();
await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
const cf=(f,a)=>pg.evaluate(f,a),idle=()=>pg.waitForFunction(()=>document.getElementById('busy').hidden,null,{timeout:120000});
// F2
await pg.click('.mech[data-mech=slide]');await idle();await pg.fill('#gapX','5');await idle();await pg.waitForTimeout(400);
ok('F2: failing setting gets a red dot and its message',await pg.locator('.row.fbad #gapX').count()===1&&await pg.locator('.fnote').count()>=1);
ok('F2: one fix clears both gap checks',(await pg.textContent('#flagFix'))==='Set gap across to 13 mm',await pg.textContent('#flagFix'));
await pg.click('#flagFix');await idle();await pg.waitForTimeout(400);
ok('F2: fix applied, checks pass, undo offered',await cf(()=>window.__cf.P().gapX)===13&&/All fit checks pass/.test(await pg.textContent('#flag'))&&await pg.locator('#sayUndo').isVisible());
await pg.click('#pt_print');await pg.fill('#tol','0.05');await idle();await pg.click('#pt_frame');await pg.click('#tabChecks');
ok('F2: warnings offer a fix in Checks',(await pg.locator('.checks .fixbtn').allTextContents()).includes('Set clearance to 0.15 mm'));
await pg.click('.checks .fixbtn');await idle();ok('F2: the fix opens the setting\'s tab',await cf(()=>[window.__cf.P().tol,window.__cf.ptab()].join())==='0.15,print');
await pg.click('#tab3d');
// E1
await cf(()=>{Object.assign(window.__cf.P(),{mech:'slide',cols:4,rows:3,frame:true,labels:true,edge:0,panelMode:'1x1'});window.__cf.set('cols',4)});
const names=await cf(async()=>(await window.__cf.full()).parts.map(p=>p.name));
ok('E1: pieces named by position and codes',names.includes('Backer 1×1, top left (T1 L1)')&&names.includes('Backer 1×1, middle')&&names.includes('Front 1×1, bottom right (B4 R3)'),names.slice(0,6));
ok('E1: no two parts share a name',new Set(names).size===names.length);
await pg.click('#tabParts');await pg.waitForTimeout(800);ok('E1: wall map in Parts',await pg.locator('#wallmap svg polygon').count()===17&&/T1/.test(await pg.textContent('#wallmap')),await pg.locator('#wallmap svg polygon').count());
await pg.click('#tab3d');const [dl]=await Promise.all([pg.waitForEvent('download',{timeout:180000}),pg.click('#export')]);await dl.saveAs('review2.zip');
const zipNames=require('child_process').execSync('python3 -c "import zipfile,sys;print(\'\\n\'.join(zipfile.ZipFile(sys.argv[1]).namelist()))" review2.zip').toString().split('\n');
ok('E1: zip has wall_map.svg and position-named files',zipNames.includes('wall_map.svg')&&zipNames.some(n=>/backer_1x1_top_left_t1_l1_x1\.stl/.test(n)),zipNames.filter(n=>/top_left|wall/.test(n)));
// S4 + collection
const save=async(name)=>{await pg.click('#openName');await pg.fill('#saveName',name);await pg.click(await pg.locator('#saveAsNew').count()?'#saveAsNew':'#saveFrame');await pg.waitForTimeout(900);await pg.keyboard.press('Escape')};
await save('Big');await cf(()=>{Object.assign(window.__cf.P(),{cols:2,rows:2,frame:false,colBody:'#161616'});window.__cf.set('cols',2)});await idle();await save('Small');
await pg.click('#openName');ok('S4: saved frames have thumbnails',await pg.locator('.saved img.svth').count()===2);await pg.keyboard.press('Escape');
await pg.click('#tabColl');await pg.waitForFunction(()=>/2 frames ·/.test(document.getElementById('collInfo').textContent),null,{timeout:60000});
const C=await cf(()=>window.__cf.coll());ok('collection: both frames built in 3D',C.items.length===2&&C.items.every(x=>x.shown&&x.w>100),C.items.map(x=>[x.name,Math.round(x.w),Math.round(x.h)]));
ok('collection: totals show size, weight and cost',/mm \(.* in\) · \d+ g of PLA · \$\d+\.\d\d/.test(C.info),C.info);
const [big,small]=['Big','Small'].map(n=>C.items.find(x=>x.name===n));const pb=C.L.pos[big.id];
const s1=await cf(([id,x,y])=>{const s=window.__cf.collSnap(id,x,y);return [s.x,s.y,s.gx&&s.gx.kind,s.gy&&s.gy.kind]},[small.id,pb.x+big.w+46,pb.y+4]);
ok('collection: snaps to one gap from a neighbour and to its edge',Math.abs(s1[0]-(pb.x+big.w+50))<0.01&&Math.abs(s1[1]-pb.y)<0.01&&s1[2]==='gap'&&s1[3]==='edge',s1);
const from=await cf(id=>window.__cf.collPt(id),small.id);await pg.mouse.move(from[0],from[1]);await pg.mouse.down();await pg.mouse.move(from[0]+90,from[1]+40,{steps:6});await pg.mouse.up();
const p2=await cf(id=>window.__cf.coll().L.pos[id],small.id);ok('collection: dragging moves a frame and keeps its place',p2.x!==C.L.pos[small.id].x,p2);
await pg.fill('#cW','2600');await pg.press('#cW','Enter');await pg.click('[data-cbg="#2F3B4C"]');ok('collection: wall size and color',(await cf(()=>window.__cf.coll().L)).wallW===2600&&(await cf(()=>window.__cf.coll().L)).bg==='#2F3B4C');
await pg.screenshot({path:'review2_collection.png'});
await pg.reload();await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});const L2=await cf(()=>window.__cf.coll().L);
ok('collection: layout kept after reload',L2.wallW===2600&&L2.pos[small.id]&&L2.pos[small.id].x===p2.x);
// M1
const ph=await (await b.newContext({...devices['iPhone 13']})).newPage();ph.on('pageerror',e=>errs.push('phone: '+e.message));
await ph.goto('http://localhost:8813/');await ph.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});await ph.waitForTimeout(800);
const m=await ph.evaluate(()=>{const r=id=>document.getElementById(id).getBoundingClientRect();return {top:r('top').height,view:r('view').height,tabsBottom:innerHeight-r('ptabwrap').bottom,sw:document.documentElement.scrollWidth,iw:innerWidth,nav:getComputedStyle(document.querySelector('#top nav')).display,sel:getComputedStyle(document.getElementById('viewSel')).display,dl:getComputedStyle(document.getElementById('exportBox')).display}});
ok('M1: one-row top bar with a view menu',m.top<60&&m.nav==='none'&&m.sel!=='none',m);ok('M1: model at least 200 px tall',m.view>=200,m.view);ok('M1: tabs pinned to the bottom, no sideways scroll',Math.abs(m.tabsBottom)<1&&m.sw<=m.iw,m);
await ph.tap('#pt_print');ok('M1: Download lives in Print',m.dl==='none'&&await ph.locator('#export2').isVisible());
await ph.selectOption('#viewSel','checks');ok('M1: view menu switches views',await ph.evaluate(()=>!document.getElementById('checksPane').hidden));
await ph.screenshot({path:'review2_phone.png'});
console.log(bad?`${bad} FAILED`:'all passed');console.log('ERRS',errs);await b.close();srv.close()})();
