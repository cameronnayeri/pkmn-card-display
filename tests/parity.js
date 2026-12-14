// Exports print files for a fixed set of walls and saves each zip, so two builds can be compared with tools/parity.py.
// usage: node parity.js <page.html> <outdir>
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const page=process.argv[2]||path.join(__dirname,'..','index.html'),out=process.argv[3]||'parity_out';fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(page);
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8820);
const CASES=[
 ['slide_4x3_frame_labels',{mech:'slide',cols:4,rows:3,frame:true,labels:true,edge:0}],
 ['hinge_3x2_edge8_frame_labels',{mech:'hinge',cols:3,rows:2,frame:true,labels:true,edge:8}],
 ['tilt_3x2_frame_labels',{mech:'tilt',cols:3,rows:2,frame:true,labels:true,edge:0}],
 ['snap_3x2_plain',{mech:'snap',cols:3,rows:2,frame:false,labels:true,edge:0}],
 ['slide_6x4_edge5_frame_labels_auto',{mech:'slide',cols:6,rows:4,frame:true,labels:true,edge:5,panelMode:'auto'}],
 ['snap_5x3_custom_frame_nolabels',{mech:'snap',cols:5,rows:3,frame:true,labels:false,edge:0,panelMode:'custom',pc:2,pr:2}],
];
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const errs=[];
const pg=await (await b.newContext({acceptDownloads:true,viewport:{width:1440,height:900}})).newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8820/');await pg.evaluate(()=>{try{localStorage.clear()}catch(e){}});await pg.reload();
await pg.waitForFunction(()=>window.__cf&&window.__cf.model,null,{timeout:60000});
for(const [name,o] of CASES){
 await pg.evaluate(o=>{const P=window.__cf.P();Object.assign(P,o);window.__cf.set('cols',o.cols)},o);
 await pg.waitForFunction(()=>document.getElementById('busy').hidden,null,{timeout:120000});await pg.waitForTimeout(300);
 const [dl]=await Promise.all([pg.waitForEvent('download',{timeout:240000}),pg.click('#export')]);await dl.saveAs(path.join(out,name+'.zip'));console.log('saved',name,dl.suggestedFilename());
}
console.log('ERRS',errs);await b.close();srv.close()})();
