const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','app');const types={'.js':'text/javascript','.html':'text/html','.wasm':'application/wasm'};
const srv=http.createServer((q,s)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';const f=path.join(root,u);fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end();return}let body=d;if(u==='/index.html')body='<!doctype html><html><head><meta charset=utf8></head><body>'+d+'</body></html>';s.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});s.end(body)})}).listen(8774);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader']});const pg=await (await b.newContext()).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8774/');await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
for(const [st,hl] of [[7.5,false],[15,false],[30,false],[15,true],[30,true],[45,true]]){
 const r=await pg.evaluate(([st,hl])=>{window.__sweepStep=st;window.__sweepHull=hl;const P=window.__cf.P();Object.assign(P,{mech:'hinge',cols:1,rows:1});const t=performance.now();window.__cf.set('cols',1);return {ms:Math.round(performance.now()-t),degen:window.__cf.degen(),intf:window.__cf.interfere()}},[st,hl]);
 console.log(st,hl,JSON.stringify(r));
}
console.log(JSON.stringify(errs));await b.close();srv.close();})();
