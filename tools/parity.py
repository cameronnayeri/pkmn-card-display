# Compares the print geometry in two folders of exported zips (from tests/parity.js).
# File names may differ; the geometry must not. Checks: the multiset of STL contents,
# and each plate's 3MF meshes with object names removed.
import sys, zipfile, hashlib, io, re, os
def load(path):
    z=zipfile.ZipFile(path); stls=[]; plates=[]; names=[i.filename for i in z.infolist()]
    for info in z.infolist():
        n=info.filename; d=z.open(info).read()
        if n.endswith('.stl'): stls.append(hashlib.sha1(d).hexdigest())
        elif n.endswith('.3mf'):
            m=zipfile.ZipFile(io.BytesIO(d)).read('3D/3dmodel.model').decode()
            m=re.sub(r' name="[^"]*"','',m); plates.append(hashlib.sha1(m.encode()).hexdigest())
    return sorted(stls),sorted(plates),names
a,b=sys.argv[1],sys.argv[2]; bad=0
for f in sorted(os.listdir(a)):
    if not f.endswith('.zip'): continue
    sa,pa,na=load(os.path.join(a,f)); sb,pb,nb=load(os.path.join(b,f))
    ok_s=sa==sb; ok_p=pa==pb
    print(f, 'STL', 'same' if ok_s else f'DIFF ({len(sa)} vs {len(sb)})', '| plates', 'same' if ok_p else f'DIFF ({len(pa)} vs {len(pb)})', '| entries', len(na), len(nb), 'unique names', len(set(nb)))
    bad+= (not ok_s) + (not ok_p)
sys.exit(1 if bad else 0)
