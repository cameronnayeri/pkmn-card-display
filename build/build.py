# Builds the single-file app from app/index.html (the source, which loads app/lib/*).
# Writes index.html at the repo root (a complete page, works on GitHub Pages or opened from disk)
# and build/artifact.html (the same page without the document shell, for publishing as a Claude artifact).
import base64, subprocess, sys, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
ESBUILD=os.path.join('..','node_modules','.bin','esbuild')
s=open('../app/index.html').read().split('\n')
i0=next(i for i,l in enumerate(s) if l.startswith('<script type="importmap">'))
assert s[i0+1]=='<script type="module">'
i1=next(i for i in range(i0+2,len(s)) if s[i]=='</script>')
body='\n'.join(s[i0+2:i1])
for a,b in [("import * as THREE from 'three';","import * as THREE from '../app/lib/three.module.min.js';"),
            ("import {OrbitControls} from 'three/addons/OrbitControls.js';","import {OrbitControls} from '../app/lib/OrbitControls.js';"),
            ("import Module from './lib/manifold.js';","import Module from '../app/lib/manifold.js';\nimport WASM_B64 from './wasm_b64.js';"),
            ("Module().then(","Module({wasmBinary:Uint8Array.from(atob(WASM_B64),c=>c.charCodeAt(0))}).then(")]:
    assert body.count(a)==1,a; body=body.replace(a,b)
open('app.js','w').write(body)
open('wasm_b64.js','w').write('export default "'+base64.b64encode(open('../app/lib/manifold.wasm','rb').read()).decode()+'";')
subprocess.run([ESBUILD,'app.js','--bundle','--format=esm','--minify-syntax','--minify-whitespace','--target=es2022','--external:node:module','--alias:three=../app/lib/three.module.min.js','--outfile=bundle.js','--log-level=error'],check=True)
b=open('bundle.js').read()
for bad in ('</script','<!--','<script'): assert bad not in b,bad
watch=open('watchdog.html').read()
out='\n'.join(s[:i0])+'\n'+watch+'\n<script type="module">\n'+b+'\n</script>\n'+'\n'.join(s[i1+1:])
open('artifact.html','w').write(out)
open('../index.html','w').write('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Card frame builder</title></head><body>'+out+'</body></html>')
print('built index.html and build/artifact.html',len(out))
