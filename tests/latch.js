// Snap-on with the A5 bridge-beam latch (SNAP_A5_HANDOFF.md): default mechanism, panel builds, overlap by lift matches the
// tested coupon, and the Fit tests zip holds the three latch pairs.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path'),cp=require('child_process');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8815);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const errs=[];let bad=0;
const ok=(name,cond,extra='')=>{console.log(cond?'ok  ':'FAIL',name,extra===''?'':JSON.stringify(extra));if(!cond)bad++};
const pg=await (await b.newContext({acceptDownloads:true,viewport:{width:1440,height:900}})).newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8815/');await pg.evaluate(()=>{try{localStorage.clear()}catch(e){}});await pg.reload();
await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
const P=await pg.evaluate(()=>window.__cf.P());ok('snap-on is the default, catch 0.50',P.mech==='snap'&&P.snapCatch===0.5);
await pg.click('.mech[data-mech=slide]');await pg.waitForTimeout(1500);await pg.click('.mech[data-mech=snap]');await pg.waitForTimeout(2500);
const M=await pg.evaluate(()=>({err:window.__cf.model.error,bad:window.__cf.model.checks.filter(c=>c[0]==='err').length,parts:window.__cf.model.parts.map(p=>p.name)}));
ok('snap panel builds with no red checks',!M.err&&M.bad===0&&M.parts.includes('Front 1×1'),M);
const want={0:0,0.3:0,0.6:1.27,1:2.3,1.5:2.6,2:2.6,2.5:2.1,3:0.25,3.6:0};const got=(await pg.evaluate(()=>window.__cf.snapTest()))['0.50'];
ok('coupon overlap by lift matches the tested numbers',Object.entries(want).every(([z,v])=>Math.abs(got[z]-v)<=Math.max(0.05,v*0.05)),got);
const pan=await pg.evaluate(()=>window.__cf.interfere());ok('a 1x1 panel has four latches, about double the coupon',Math.abs(pan['lift1.5']-2*got['1.5'])<0.05&&pan.lift0===0,pan);
await pg.click('#pt_print');ok('Snap catch field: 0.3 to 0.7',await pg.evaluate(()=>{const r=document.getElementById('snapCatch_r');return r&&r.min==='0.3'&&r.max==='0.7'}));
const [dl]=await Promise.all([pg.waitForEvent('download',{timeout:120000}),pg.click('#fitTest')]);await dl.saveAs('latch_fit.zip');
const names=cp.execSync('python3 -c "import zipfile,sys;print(\'\\n\'.join(zipfile.ZipFile(sys.argv[1]).namelist()))" latch_fit.zip').toString().split('\n');
ok('Fit tests zip holds latch pairs 40, 50 and 60',['40','50','60'].every(n=>names.some(x=>x.includes(`latch_test_backer_${n}`))&&names.some(x=>x.includes(`latch_test_front_${n}`)))&&!names.some(x=>/snap_test/.test(x)),names.filter(x=>/latch/.test(x)));
await pg.click('#pt_frame');await pg.evaluate(()=>{Object.assign(window.__cf.P(),{cardW:50,cardH:70});window.__cf.set('cardW',50)});
const n=await pg.evaluate(()=>window.__cf.model.checks.find(c=>c[0]==='err'&&/snap-on latch/.test(c[1])));ok('narrow cards get a red check with a fix',n&&n[2]&&n[2].id==='gapX',n);
console.log(bad?`${bad} FAILED`:'all passed');console.log('ERRS',errs);await b.close();srv.close()})();
