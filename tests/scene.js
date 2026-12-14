const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8798);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const errs=[];
const pg=await (await b.newContext({acceptDownloads:true,viewport:{width:1440,height:900}})).newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8798/');await pg.evaluate(()=>{try{localStorage.clear()}catch(e){}});await pg.reload();
await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
await pg.click('#pt_cards');await pg.setInputFiles('#artIn',[1,2,3,4,5].map(i=>`art/card${i}.png`));await pg.waitForFunction(n=>new RegExp(n+' images added').test(document.getElementById('sayText').textContent),'5',{timeout:90000});await pg.click('#pt_look');
const shot=async n=>{await pg.waitForTimeout(1800);await pg.screenshot({path:`scene_${n}.png`,clip:{x:0,y:52,width:1080,height:720}})};
await pg.click('[data-seg=setting][data-v=wall]');await pg.click('[data-target=bg][data-col="#ECEAE6"]');await shot('wall_glossy');
await pg.click('[data-seg=finish][data-v=matte]');await pg.click('[data-target=bg][data-col="#B9C4BE"]');await shot('wall_matte');
await pg.click('[data-seg=setting][data-v=space]');await pg.click('[data-target=bg][data-col="#2F3B4C"]');await pg.click('[data-seg=finish][data-v=none]');await shot('space_none');
// collapse sections
await pg.click('#pt_frame');for(const k of ['Cards','Layout','Pieces'])await pg.click(`.sechead[data-sec="${k}"]`);
await pg.screenshot({path:'scene_panel.png',clip:{x:1080,y:0,width:360,height:900}});
await pg.reload();await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
console.log('collapsed after reload',await pg.locator('.sec.closed').count(),'setting',await pg.evaluate(()=>window.__cf.P().setting));
const [dl]=await Promise.all([pg.waitForEvent('download',{timeout:120000}),pg.click('#export')]);console.log('dl',dl.suggestedFilename());
console.log('ERRS',errs);await b.close();srv.close()})();
