const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8806);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const errs=[];
const pg=await (await b.newContext({acceptDownloads:true,viewport:{width:1440,height:900}})).newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8806/');await pg.evaluate(()=>{try{localStorage.clear()}catch(e){}});await pg.reload();
await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
for(const [mech,edge] of [['slide',0],['hinge',8],['tilt',0]]){
 await pg.evaluate(([m,e])=>{const P=window.__cf.P();Object.assign(P,{mech:m,cols:3,rows:2,frame:true,labels:true,edge:e});window.__cf.set('cols',3)},[mech,edge]);
 await pg.waitForFunction(()=>!document.getElementById('busy')||document.getElementById('busy').hidden,null,{timeout:120000});await pg.waitForTimeout(500);
 const r=await pg.evaluate(async()=>{const M=await window.__cf.full();return {err:M.error,parts:M.parts.map(p=>`${p.count}x ${p.name}`),fit:null}});
 console.log('##',mech,'edge',edge,JSON.stringify(r));
 console.log(' fit',JSON.stringify(await pg.evaluate(e=>window.__cf.frameFit(e),edge)));
 if(mech==='slide'){const [dl]=await Promise.all([pg.waitForEvent('download',{timeout:180000}),pg.click('#export')]);await dl.saveAs('labels_slide.zip')}
 if(mech==='hinge'){const [dl]=await Promise.all([pg.waitForEvent('download',{timeout:180000}),pg.click('#export')]);await dl.saveAs('labels_hinge.zip')}
}
console.log('steps',(await pg.textContent('#steps')).slice(0,600));
console.log('ERRS',errs);await b.close();srv.close()})();
