"""이름 있는 공원 터와 하천 물길을 data/names.js 로 만든다.
쓰기: python tools/build_names.py tools/names_osm.json data/names.js
names_osm.json 은 Overpass 에서 받은 것(학교 둘레 2.1km 의 waterway[name], leisure=park[name], out tags geom)"""
import json,math,sys
LAT0,LON0=37.18215,127.13923;KX=111320*math.cos(math.radians(LAT0));KZ=110980;R=2100
d=json.load(open(sys.argv[1]));parks=[];streams=[]
for e in d['elements']:
    t=e['tags'];g=e.get('geometry') or []
    if e['type']=='relation':g=[p for m in e.get('members',[]) if m.get('role')=='outer' for p in m.get('geometry',[])]
    pts=[((p['lon']-LON0)*KX,-(p['lat']-LAT0)*KZ) for p in g]
    if t.get('leisure')=='park':
        parks.append([t['name'],[round(v,1) for p in pts[:-1] for v in p]])
    else:
        keep=[p for p in pts if math.hypot(*p)<R+300]
        if len(keep)>1:streams.append([t['name'],[round(v,1) for p in keep for v in p]])
open(sys.argv[2],'w').write('/* 이름 있는 공원 터와 하천 물길. 자료 © OpenStreetMap contributors (ODbL). tools/build_names.py 가 만든다 */\nwindow.NAMES='+json.dumps({'parks':parks,'streams':streams},ensure_ascii=False,separators=(',',':'))+';\n')
print([p[0] for p in parks],[(s[0],len(s[1])//2) for s in streams])
