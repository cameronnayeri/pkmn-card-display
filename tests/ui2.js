const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','docs','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8794);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const errs=[];
for(const [name,vp,scale] of [['desk',{width:1440,height:900},1],['phone',{width:390,height:844},2]]){
 const pg=await (await b.newContext({acceptDownloads:true,viewport:vp,deviceScaleFactor:scale})).newPage();pg.on('pageerror',e=>errs.push(name+': '+e.message));
 await pg.goto('http://localhost:8794/');await pg.evaluate(()=>{try{localStorage.clear()}catch(e){}});await pg.reload();
 await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});await pg.waitForTimeout(1500);
 await pg.screenshot({path:`ui2_${name}.png`,fullPage:name==='phone'});
 if(name==='desk'){
  console.log('page scroll h',await pg.evaluate(()=>[document.documentElement.scrollHeight,innerHeight]));
  await pg.hover('#tabPlates');await pg.screenshot({path:'ui2_hover.png',clip:{x:0,y:0,width:1080,height:60}});
  for(const t of ['tabPlates','tabParts','tabChecks']){await pg.click('#'+t);await pg.waitForTimeout(400);await pg.screenshot({path:`ui2_${t}.png`})}
  await pg.click('#tab3d');
  // edit a value via text and slider
  await pg.fill('#cols','4');await pg.waitForTimeout(1500);console.log('cols now',await pg.evaluate(()=>window.__cf.P().cols),await pg.textContent('#figPieces'));
  await pg.click('.mech[data-mech=tilt]');await pg.waitForTimeout(2500);console.log('mech',await pg.evaluate(()=>window.__cf.P().mech),await pg.textContent('#mechLine'));
  await pg.click('#frame');await pg.waitForTimeout(2500);await pg.screenshot({path:'ui2_frame.png'});
  const [dl]=await Promise.all([pg.waitForEvent('download',{timeout:120000}),pg.click('#export')]);console.log('dl',dl.suggestedFilename(),await pg.textContent('#exportStatus'));
  console.log('flag',await pg.textContent('#flag'));
 }
}
console.log('ERRS',errs);await b.close();srv.close()})();
