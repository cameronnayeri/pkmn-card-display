import sys, zipfile, io, numpy as np, trimesh
from shapely.ops import unary_union, linemerge
from shapely.geometry import Point, MultiLineString, LineString, Polygon, MultiPolygon
H=0.2; ALLOW=0.12   # per-layer step-out that counts as supported (about 50 degrees)
def polys(g):
    if g.is_empty: return []
    return list(g.geoms) if hasattr(g,'geoms') else [g]
def scan(name,m):
    bodies=m.split(only_watertight=False); 
    print(f'== {name}: {len(bodies)} bodies, lowest z per body {[round(b.bounds[0][2],3) for b in bodies]}')
    zs=np.arange(H/2+0.013,m.bounds[1][2]-0.02,H)
    secs=m.section_multiplane(plane_origin=[0,0,0],plane_normal=[0,0,1],heights=list(zs))
    prev=None; issues=[]
    for z,sec in zip(zs,secs):
        cur=unary_union(sec.polygons_full) if sec is not None else Polygon()
        if prev is not None and not cur.is_empty:
            uns=cur.difference(prev.buffer(ALLOW))
            for c in polys(uns.buffer(-0.06).buffer(0.06)):
                if c.area<0.08: continue
                contact=c.boundary.intersection(prev.buffer(ALLOW+0.08))
                lines=[g for g in polys(contact) if isinstance(g,(LineString,MultiLineString)) and g.length>0.15]
                merged=linemerge(lines) if lines else None
                n=0 if not lines else (len(merged.geoms) if hasattr(merged,'geoms') else 1)
                lo,hi=0.0,60.0   # reach = largest r with part of c still farther than r from support
                for _ in range(14):
                    mid=(lo+hi)/2
                    if c.difference(prev.buffer(mid)).area>1e-4: lo=mid
                    else: hi=mid
                d=lo
                b=c.bounds
                f=sum(g.length for g in lines)/max(c.boundary.length,1e-9)
                kind='FLOATING' if n==0 else ('bridge' if (n>=2 or f>=0.5) else 'cantilever')
                issues.append((kind,z,d,c.area,b))
        prev=cur
    # report: group by kind, worst first
    for kind in ['FLOATING','cantilever','bridge']:
        rows=sorted([r for r in issues if r[0]==kind],key=lambda r:-r[2])
        if not rows: print(f'  {kind}: none'); continue
        print(f'  {kind}: {len(rows)} layer-regions; worst:')
        for k,z,d,a,b in rows[:6]:
            reach = f'reach {d:.2f} mm' if k!='bridge' else f'span ~{2*d:.1f} mm'
            print(f'     z={z:5.2f}  {reach:16s} area {a:6.2f}  x {b[0]:6.1f}-{b[2]:6.1f}  y {b[1]:6.1f}-{b[3]:6.1f}')
for zp in sys.argv[1:]:
    z=zipfile.ZipFile(zp)
    for n in z.namelist():
        if n.startswith('parts/') and n.endswith('.stl'):
            scan(zp.split('/')[-1].replace('.zip','')+'/'+n[6:].rsplit('_x',1)[0], trimesh.load(io.BytesIO(z.read(n)),file_type='stl'))
