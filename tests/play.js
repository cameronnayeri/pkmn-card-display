const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','app');const types={'.js':'text/javascript','.html':'text/html','.wasm':'application/wasm'};
const srv=http.createServer((q,s)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';const f=path.join(root,u);fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return}let body=d;if(u==='/index.html')body='<!doctype html><html><head><meta charset=utf8></head><body>'+d+'</body></html>';s.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});s.end(body)})}).listen(8776);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
for(const rm of ['no-preference','reduce']){
 const ctx=await b.newContext({viewport:{width:1300,height:900},reducedMotion:rm});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('http://localhost:8776/');await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
 for(const mech of ['slide','hinge']){
  await pg.evaluate(m=>{document.querySelector(`.mech[data-mech="${m}"]`).click()},mech);await pg.waitForTimeout(800);
  await pg.click('#play');const vals=[];
  for(let i=0;i<6;i++){await pg.waitForTimeout(400);vals.push(await pg.evaluate(()=>[+(+document.getElementById('demo').value).toFixed(2),document.getElementById('demoLbl').textContent]))}
  await pg.click('#play');
  console.log(rm,mech,JSON.stringify(vals));
 }
 console.log('errs',JSON.stringify(errs));await ctx.close();
}
await b.close();srv.close();})();
