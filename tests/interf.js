const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','app');const types={'.js':'text/javascript','.html':'text/html','.wasm':'application/wasm'};
const srv=http.createServer((q,s)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';const f=path.join(root,u);fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return}let body=d;if(u==='/index.html')body='<!doctype html><html><head><meta charset=utf8></head><body>'+d+'</body></html>';s.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});s.end(body)})}).listen(8773);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const pg=await (await b.newContext({viewport:{width:1300,height:900}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!m.text().includes('TUNNEL'))errs.push(m.text())});
await pg.goto('http://localhost:8773/');await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
for(const mech of ['slide','hinge','tilt']){
 await pg.evaluate(m=>{const P=window.__cf.P();Object.assign(P,{mech:m,cols:3,rows:2,panelMode:'1x1'});window.__cf.set('cols',3)},mech);
 const r=await pg.evaluate(()=>{const M=window.__cf.model;return {err:M.error,parts:M.parts?.map(p=>`${p.count}x ${p.name} ${p.size.map(v=>v.toFixed(1)).join('x')} ${p.orient||''}`),checks:M.checks.map(c=>c[0]+': '+c[1].slice(0,110))}});
 console.log('##',mech,JSON.stringify(r,null,1));
 const t0=Date.now();console.log(' interference', JSON.stringify(await pg.evaluate(()=>window.__cf.interfere())),(Date.now()-t0)+'ms');
}
console.log('ERRS',JSON.stringify(errs));await b.close();srv.close();})();
