const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','app');const types={'.js':'text/javascript','.html':'text/html','.wasm':'application/wasm'};
const srv=http.createServer((q,s)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';const f=path.join(root,u);fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return}let body=d;if(u==='/index.html')body='<!doctype html><html><head><meta charset=utf8></head><body>'+d+'</body></html>';s.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});s.end(body)})}).listen(8779);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const pg=await (await b.newContext({viewport:{width:1440,height:1000},acceptDownloads:true})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8779/');await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
for(const mech of ['slide','snap','hinge','tilt']){
 await pg.evaluate(m=>{const P=window.__cf.P();Object.assign(P,{mech:m,cols:3,rows:2,panelMode:'1x1',frame:true,edge:10,fW:14,fP:3});window.__cf.set('cols',3)},mech);
 const r=await pg.evaluate(()=>{const M=window.__cf.model;return {err:M.error,parts:M.parts?.map(p=>`${p.count}x ${p.name} ${p.size.map(v=>v.toFixed(1)).join('x')}`),size:document.getElementById('figSize').textContent,checks:M.checks.filter(c=>c[0]!=='ok'||c[1].startsWith('Outer')||c[1].startsWith('Top-row')).map(c=>c[0]+': '+c[1].slice(0,140))}});
 console.log('##',mech,JSON.stringify(r,null,1));
 console.log(' fit',JSON.stringify(await pg.evaluate(()=>window.__cf.frameFit(10))));
 console.log(' degen',JSON.stringify(await pg.evaluate(()=>window.__cf.degen&&window.__cf.degen())).slice(0,300));
 await pg.click('text=Angle');await pg.waitForTimeout(2500);await pg.screenshot({path:`band_${mech}.png`,clip:{x:426,y:184,width:956,height:620}});
 if(mech!=='snap'){const [dl]=await Promise.all([pg.waitForEvent('download',{timeout:120000}),pg.click('#export')]);await dl.saveAs(`band_${mech}.zip`)}
}
console.log('ERRS',errs);await b.close();srv.close()})();
