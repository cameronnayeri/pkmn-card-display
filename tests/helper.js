// Install helper: pencil holes line up with the top-row screws, the template only spans the holes, it splits between holes
// on wide walls, both versions download, and turning keyholes off shows a note instead.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path'),cp=require('child_process');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'));
const srv=http.createServer((q,s)=>{s.writeHead(200,{'Content-Type':'text/html'});s.end(html)}).listen(8816);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const errs=[];let bad=0;
const ok=(name,cond,extra='')=>{console.log(cond?'ok  ':'FAIL',name,extra===''?'':JSON.stringify(extra));if(!cond)bad++};
const pg=await (await b.newContext({acceptDownloads:true,viewport:{width:1440,height:900}})).newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8816/');await pg.evaluate(()=>{try{localStorage.clear()}catch(e){}});await pg.reload();
await pg.waitForFunction(()=>window.__cf&&window.__cf.model&&!window.__cf.model.error,null,{timeout:60000});
const set=async(k,v)=>{await pg.evaluate(([k,v])=>window.__cf.set(k,v),[k,v]);await pg.waitForTimeout(400);await pg.waitForFunction(()=>window.__cf.model&&!window.__cf.model.busy,null,{timeout:60000});await pg.waitForTimeout(1500)};
await set('keyholes',true);
const geo=await pg.evaluate(()=>{const M=window.__cf.model,p=M.p,d=M.d,E=p.edge||0,F=M.FR,fb=F?F.g+F.B:0;
 // where each top-row keyhole's screw ends up, measured from the wall's top-left corner, straight from the panels
 const xs=[];for(const q of M.pz.panels)if(q.T)for(let i=0;i<q.nc;i++)xs.push((q.c0+i+0.5)*d.px+E+fb);
 return {cols:p.cols,px:d.px,xs:xs.sort((a,b)=>a-b),drop:(p.rows*d.py+E+fb)-(p.rows*d.py-d.byT-22+8.5)}});
let h=await pg.evaluate(()=>window.__cf.helper());
ok('one pencil hole per top-row keyhole',h.xs.length===geo.cols&&h.xs.every((x,i)=>Math.abs(x-geo.xs[i])<0.01),{h:h.xs,geo:geo.xs});
ok('holes sit at the hung screw height below the top edge',Math.abs(h.drop-geo.drop)<0.01&&Math.abs(h.ht-h.hy-h.drop)<0.01,{drop:h.drop,geo:geo.drop});
ok('template spans only the holes, 15 mm past each end',Math.abs(h.len-(h.xs[h.xs.length-1]-h.xs[0]+30))<0.01,h.len);
ok('flat version is one 3 mm piece',!h.ledge&&h.parts.length===1&&Math.abs(h.parts[0][2][2]-3)<0.05,h.parts);
await pg.click('#pt_print');
ok('Print tab shows the drawing and button',await pg.evaluate(()=>!!document.querySelector('.helperdraw svg')&&!!document.getElementById('helperDl')));
let [dl]=await Promise.all([pg.waitForEvent('download',{timeout:120000}),pg.click('#helperDl')]);await dl.saveAs('helper_flat.zip');
await pg.click('[data-seg=helper][data-v=ledge]');await pg.waitForTimeout(300);
h=await pg.evaluate(()=>window.__cf.helper());ok('ledge version stands 23 mm tall',h.ledge&&Math.abs(h.parts[0][2][2]-23)<0.05,h.parts);
[dl]=await Promise.all([pg.waitForEvent('download',{timeout:120000}),pg.click('#helperDl')]);await dl.saveAs('helper_ledge.zip');
await set('cols',9);h=await pg.evaluate(()=>window.__cf.helper());
const fitL=await pg.evaluate(()=>{const p=window.__cf.P();return Math.max(p.bedX,p.bedY)-2*p.margin});
ok('wide wall splits between holes with keys',h.seams.length>=1&&h.parts.filter(x=>/piece/.test(x[0])).every(x=>Math.max(x[2][0],x[2][1])<=fitL)&&h.parts.some(x=>/key/i.test(x[0])&&x[1]===h.seams.length)&&h.seams.every(s=>h.hx.every(x=>Math.abs(x-s)>10)),{seams:h.seams,parts:h.parts});
[dl]=await Promise.all([pg.waitForEvent('download',{timeout:120000}),pg.click('#helperDl')]);await dl.saveAs('helper_split.zip');
const chk=cp.execSync(`python3 -c "
import zipfile,sys,trimesh,io
for f in sys.argv[1:]:
  z=zipfile.ZipFile(f);st=[n for n in z.namelist() if n.endswith('.stl')]
  for n in st:
    m=trimesh.load(io.BytesIO(z.read(n)),file_type='stl');print(f,n,m.is_watertight,len(m.split(only_watertight=False)))
  print(f,'README' ,'README.txt' in z.namelist(),'3mf',sum(n.endswith('.3mf') for n in z.namelist()))
" helper_flat.zip helper_ledge.zip helper_split.zip`).toString();console.log(chk);
ok('every piece is one watertight body',!/ False |\s(?!1\n)\d+\n/.test(chk.split('\n').filter(l=>/\.stl/.test(l)).join('\n')+'\n')&&chk.split('\n').filter(l=>/\.stl/.test(l)).every(l=>/ True 1$/.test(l)));
await set('keyholes',false);await pg.click('#pt_print').catch(()=>{});
ok('keyholes off shows a note',await pg.evaluate(()=>/Turn on keyhole/.test(document.getElementById('controls').textContent)&&!document.getElementById('helperDl')));
console.log(bad?`${bad} FAILED`:'all passed');console.log('ERRS',errs);await b.close();srv.close()})();
