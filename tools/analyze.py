import sys, zipfile, io, trimesh, numpy as np
from trimesh.graph import connected_components
def analyze(name, m, thresh=45):
    # faces facing down more steeply than `thresh` degrees from vertical... i.e. overhang angle > thresh
    n=m.face_normals; c=m.triangles_center
    lim=-np.cos(np.radians(90-thresh))   # nz below this = overhang steeper than thresh
    down=(n[:,2]<lim)&(c[:,2]>0.05)
    idx=np.where(down)[0]
    if len(idx)==0: print(f'{name}: no overhangs'); return
    adj=m.face_adjacency; mask=np.isin(adj[:,0],idx)&np.isin(adj[:,1],idx)
    comps=connected_components(adj[mask],nodes=idx,min_len=1)
    rows=[]
    for comp in comps:
        comp=np.array(comp); a=m.area_faces[comp].sum()
        if a<0.05: continue
        v=m.triangles[comp].reshape(-1,3); lo,hi=v.min(0),v.max(0)
        ang=np.degrees(np.arccos(np.clip(-n[comp,2],-1,1)))  # 0 = flat ceiling
        rows.append((a,lo,hi,ang.min(),ang.max()))
    rows.sort(key=lambda r:-r[0])
    print(f'{name}: {len(rows)} downward regions')
    for a,lo,hi,a0,a1 in rows[:40]:
        ext=hi-lo
        print(f'  area {a:7.1f} mm2  z {lo[2]:5.2f}-{hi[2]:5.2f}  x {lo[0]:6.1f}-{hi[0]:6.1f}  y {lo[1]:6.1f}-{hi[1]:6.1f}  span {min(ext[0],ext[1]):5.1f}x{max(ext[0],ext[1]):5.1f}  tilt-from-flat {a0:4.0f}-{a1:4.0f}')
for zp in sys.argv[1:]:
    z=zipfile.ZipFile(zp)
    for n in z.namelist():
        if n.startswith('parts/') and n.endswith('.stl') and 'key' not in n:
            analyze(zp.split('/')[-1]+':'+n[6:], trimesh.load(io.BytesIO(z.read(n)),file_type='stl'))
