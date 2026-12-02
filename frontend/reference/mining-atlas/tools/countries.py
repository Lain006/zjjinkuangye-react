"""Create compact Natural Earth administrative outlines for the atlas selection layer."""
import json
import sys
from pathlib import Path

def path_for(polygons):
    rings=[]
    for polygon in polygons:
        for ring in polygon:
            if max(lat for _,lat in ring)<-65:
                continue
            pairs=[((lon+180)*3.6,(85-lat)*3.6) for lon,lat in ring]
            rings.append('M'+'L'.join(f'{x:.1f},{y:.1f}' for x,y in pairs)+'Z')
    return ''.join(rings)

features=json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))['features']
out=[]
for feature in features:
    p=feature['properties']
    geometry=feature['geometry']
    parts=[geometry['coordinates']] if geometry['type']=='Polygon' else geometry['coordinates']
    outline=path_for(parts)
    if outline:
        out.append({'id':p['ADM0_A3'],'name':p.get('NAME_ZH') or p['ADMIN'],'path':outline})
assert len(out)==len({item['id'] for item in out})
Path(sys.argv[2]).write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
