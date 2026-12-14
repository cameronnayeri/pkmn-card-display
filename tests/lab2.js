const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8807);
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext()).newPage();
await pg.goto('http://localhost:8807/');await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
for(const lab of [false,true]){await pg.evaluate(l=>{Object.assign(window.__cf.P(),{mech:'slide',frame:true,labels:l,edge:0})},lab);
 console.log('labels',lab,JSON.stringify(await pg.evaluate(()=>window.__cf.frameFit(0).top)))}
await b.close();srv.close()})();
