"""OSM 조각 파일(*.osm)을 읽어 웹에서 쓰는 data/town-data.js로 바꾼다.
쓰는 법: python build_data.py <osm 조각 폴더> <출력 파일>
좌표: 학교 가운데가 (0,0), x는 동쪽, z는 남쪽, 단위는 0.1m 정수."""
import sys,glob,json,math,base64,hashlib,statistics
import xml.etree.ElementTree as E
from collections import defaultdict,Counter
import numpy as np, shapely
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import polygonize,unary_union
from shapely.strtree import STRtree

LAT0,LON0=37.18215,127.13923
R=2000    # 걸어 다닐 수 있는 반경
RD=2600   # 풍경으로 그리는 반경
KX,KZ=111320*math.cos(math.radians(LAT0)),110980
SCHOOL='1484514087'
N={};NT={};W={};REL={}
for f in sorted(glob.glob(sys.argv[1]+'/*.osm')):
    for e in E.parse(f).getroot():
        i=e.get('id');t={x.get('k'):x.get('v') for x in e.findall('tag')}
        if e.tag=='node':
            N[i]=((float(e.get('lon'))-LON0)*KX,-(float(e.get('lat'))-LAT0)*KZ)
            if t: NT[i]=t
        elif e.tag=='way': W[i]=([x.get('ref') for x in e.findall('nd')],t)
        elif e.tag=='relation': REL[i]=([(m.get('type'),m.get('ref'),m.get('role')) for m in e.findall('member')],t)
CIRC=Point(0,0).buffer(RD,64)
line=lambda ids:[N[n] for n in ids if n in N]
def polys(g):
    if g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    return [p for q in getattr(g,'geoms',[]) for p in polys(q)]
def valid(p): return p if p.is_valid else p.buffer(0)
# 닫힌 선과 다각형 관계를 모두 (태그, 도형) 목록으로
SH=[];used=set()
for i,(m,t) in REL.items():
    if t.get('type')!='multipolygon': continue
    def ring(role):
        ls=[LineString(line(W[r][0])) for ty,r,ro in m if ty=='way' and r in W and (ro==role or (role=='outer' and ro=='')) and len(line(W[r][0]))>1]
        return unary_union([p for p in polygonize(unary_union(ls))]) if ls else Polygon()
    o=ring('outer')
    if o.is_empty: continue
    g=o.difference(ring('inner'))
    for p in polys(valid(g)): SH.append((i,t,p))
    if 'building' in t:
        for ty,r,ro in m: used.add(r)
for i,(ids,t) in W.items():
    if len(ids)>3 and ids[0]==ids[-1] and t and i not in used:
        for p in polys(valid(Polygon(line(ids)))): SH.append((i,t,p))
def enc(cs):
    out=[];px=pz=0
    for x,z in cs:
        a,b=round(x*10),round(z*10)
        if out and a==px and b==pz: continue
        out+=[a-px,b-pz];px,pz=a,b
    return out
def encpoly(p):
    p=shapely.geometry.polygon.orient(p,1)
    return [enc(list(r.coords)[:-1]) for r in [p.exterior]+list(p.interiors)]
h32=lambda s:int(hashlib.md5(str(s).encode()).hexdigest()[:8],16)

# ---------- 바닥 ----------
def ground(t):
    l,u,n,a=t.get('leisure'),t.get('landuse'),t.get('natural'),t.get('amenity')
    if n=='water' or t.get('waterway')=='riverbank': return 'water'
    if l in('pitch','track'): return 'pitch'
    if l=='playground': return 'play'
    if a=='parking' and t.get('parking') not in('underground','multi-storey'): return 'parking'
    if a in('school','kindergarten','university'): return 'school'
    if n in('wood','scrub') or u=='forest': return 'wood'
    if l in('park','garden') or u=='village_green': return 'park'
    if l=='golf_course' or u in('grass','meadow','cemetery','greenfield') or n in('grassland','heath'): return 'grass'
    if u in('farmland','farmyard','orchard'): return 'farm'
    if u in('construction','brownfield'): return 'dirt'
    if u in('industrial',): return 'indus'
    if u in('commercial','retail'): return 'comm'
    if u=='residential': return 'resi'
ORDER=['indus','comm','resi','farm','dirt','grass','school','park','wood','parking','plaza','rubber','rubberD','rubber2','rubberR','sand','play','deck','pitch','water','marsh','isle']
G=defaultdict(list)
for i,t,p in SH:
    k=None if 'building' in t or t.get('tunnel') in('yes','culvert') or t.get('location')=='underground' else ground(t)
    if k and p.area>15:
        for q in polys(p.intersection(CIRC).simplify(0.4)):
            if q.area>15: G[k].append(q)

# ---------- 손으로 넣은 것: 다올공원 동쪽 ----------
# 지도 자료에 없는 시설. 선생님이 주신 항공사진을 눈으로 보고 자리를 어림했다(사진 자체는 쓰지 않는다).
# 사진의 점(u,v)을 지도 좌표로: 바퀴 모양 정원, 타원 광장, 주차장 세 곳을 맞대어 구한 비율
PX=lambda u,v:(-221.8+(u-18)/2.96,408.4+(v-372)/2.96)
PP=lambda pts:Polygon([PX(u,v) for u,v in pts])
def smooth(pts,n=3):
    for _ in range(n):
        q=[]
        for i in range(len(pts)):
            a,b=pts[i],pts[(i+1)%len(pts)];q+=[(a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25),(a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75)]
        pts=q
    return pts
POOL=Polygon(smooth([PX(u,v) for u,v in [(748,205),(762,168),(805,156),(850,166),(884,186),(918,200),(926,228),(914,256),(886,276),(858,290),(822,288),(792,272),(768,248)]]))
def star(u,v,rad):
    cx,cz=PX(u,v);return Polygon([(cx+math.sin(i*math.pi/5)*(rad if i%2==0 else rad*.42),cz-math.cos(i*math.pi/5)*(rad if i%2==0 else rad*.42)) for i in range(10)])
# 물놀이터(드론 사진 참고): 회색 둘레 바닥, 두 가지 파란 바닥, 베이지색 동그라미와 별
G['plaza']+=[PP([(603,243),(742,243),(742,337),(603,337)]),Point(PX(790,292)).buffer(7.5),POOL.buffer(6.5)]
G['rubber'].append(POOL)
G['rubberD']+=polys(Polygon(smooth([PX(u,v) for u,v in [(770,232),(800,215),(828,236),(850,222),(880,206),(905,214),(900,240),(872,262),(840,270),(812,258),(790,262),(772,250)]])).intersection(POOL.buffer(-2)))
G['sand']+=[g.intersection(POOL) for g in [Point(PX(828,221)).buffer(3.6),Point(PX(903,206)).buffer(5.5),Point(PX(858,283)).buffer(5.5),Point(PX(774,238)).buffer(3),Point(PX(769,222)).buffer(2.4),Point(PX(802,204)).buffer(2.6),star(862,200,3),star(885,241,2.6),star(908,229,4)]]
# 건물 위쪽(북쪽) 놀이터: 붉은 바닥에 나무 놀이대
PLAY2=PP([(555,135),(650,110),(695,205),(590,245)])
G['plaza'].append(PLAY2)
G['rubberR']+=polys(Polygon(smooth([(-16+a_,344+b_) for a_,b_ in [(-15,2),(-9,-7),(-1,-3),(5,-11),(12,-7),(9,1),(14,8),(6,12),(-2,6),(-9,11)]])).intersection(PLAY2.buffer(-2.5)))
from shapely import affinity as _af
_big=[p for i,t,p in SH if i=='1437140577']
TOYS2=[];DECKS=[]
if _big:
    # 둥근 광장(드론 사진 참고): 흰 바닥, 갈색 데크 고리, 풀밭, 가운데 데크와 분수
    E0=_big[0].buffer(4);cc=E0.centroid;S_=lambda f:_af.scale(E0,f,f,origin=cc)
    mr=list(E0.minimum_rotated_rectangle.exterior.coords);e1=(mr[1][0]-mr[0][0],mr[1][1]-mr[0][1]);e2=(mr[2][0]-mr[1][0],mr[2][1]-mr[1][1])
    if math.hypot(*e1)<math.hypot(*e2): e1,e2=e2,e1
    la,lb=math.hypot(*e1)/2,math.hypot(*e2)/2;ux,uz=e1[0]/2/la,e1[1]/2/la
    cross=unary_union([LineString([(cc.x-ux*la,cc.y-uz*la),(cc.x+ux*la,cc.y+uz*la)]).buffer(2),LineString([(cc.x+uz*lb,cc.y-ux*lb),(cc.x-uz*lb,cc.y+ux*lb)]).buffer(2)])
    G['plaza']+=polys(E0.difference(S_(.53).difference(S_(.3)).difference(cross)))
    G['deck']+=polys(S_(.65).difference(S_(.53)))+[S_(.3)]
    yw=round(math.degrees(-math.atan2(uz,ux)))
    TOYS2+=[[15,cc.x,cc.y,0],[12,cc.x-ux*la*.82,cc.y-uz*la*.82,yw],[12,cc.x+ux*la*.82,cc.y+uz*la*.82,yw]]
    for k in range(4): a_=k*math.pi/2+.8;TOYS2.append([11,cc.x+math.cos(a_)*la*.2,cc.y+math.sin(a_)*lb*.2,round(math.degrees(-a_))+90])
    rim=S_(1.07).exterior
    for k in range(16): q=rim.interpolate((k+.5)/16,normalized=True);TOYS2.append([14,q.x,q.y,0])
# 나무 놀이터에서 둥근 광장 쪽으로 난 디딤돌 세 줄
for zz in(372,381,390):
    for k in range(38): G['plaza'].append(box(-45-k*1.5-1,zz-.35,-45-k*1.5,zz+.35))
for k,pts in enumerate([[(622,255),(702,255),(702,298),(622,298)],[(637,301),(710,301),(710,331),(637,331)]]):
    SH.append(('hand%d'%k,{'building':'service','hand':'park','building:levels':'1'},PP(pts)))
SH.append(('hand2',{'building':'service','hand':'park','roof':'blue','building:levels':'1'},box(-304,455,-296,459.5)))
EXTRA=dict(canopy=[[round(c,1) for c in PX(a,b)+PX(c_,d)] for a,b,c_,d in [(912,196,930,236),(926,246,896,276),(890,282,850,300)]],
  toys=[[t]+[round(c,1) for c in PX(u,v)]+[yaw] for t,u,v,yaw in [(0,792,222,0),(10,781,238,0),(4,778,210,0),(4,802,204,0),(4,766,226,0),(6,828,221,0),(9,838,211,40),(5,858,247,90),(8,860,186,0),(7,890,210,200),
    (3,752,236,0),(3,756,222,0),(11,862,172,0),(11,905,188,0),(0,600,165,0),(0,640,150,0),(10,625,200,0),(0,660,195,0)]])
HANDPOI=[['park','물놀이터']+list(PX(832,226))+[7],['park','숲놀이터']+list(PX(1060,582))+[7]]

# 다올공원 서쪽(소용돌이 길, 연못, 모험놀이터): 두 번째 항공사진. 소용돌이 가운데, 찻길, 연못 가장자리를 맞대어 구한 비율
PX2=lambda u,v:(-586+(u-441)/3.06,461.4+(v-343)/3.06)
PP2=lambda pts:Polygon([PX2(u,v) for u,v in pts])
_tear=Point(PX2(615,300)).buffer(17.5)
G['plaza']+=polys(PP2([(555,135),(640,130),(795,160),(795,185),(650,175),(630,200),(640,260),(672,300),(690,400),(745,470),(740,490),(640,470),(590,400),(560,330),(545,250)]).buffer(0).difference(_tear))
G['plaza']+=polys(PP2([(1000,215),(1040,195),(1090,205),(1085,300),(1030,330),(1000,380),(985,370),(1010,300),(1010,240)]).buffer(0))
ADV=Polygon(smooth([PX2(u,v) for u,v in [(450,520),(465,490),(500,478),(540,485),(570,515),(577,560),(570,600),(540,622),(495,622),(460,605),(445,565)]]))
G['rubber2'].append(ADV)
G['sand']+=[_af.scale(ADV,.62,.62)]
WAVE=Polygon(smooth([PX2(u,v) for u,v in [(245,425),(300,420),(360,440),(400,480),(430,520),(440,560),(400,575),(340,570),(320,530),(300,490),(260,460)]],2))
G['sand'].append(WAVE)
_wl=LineString([PX2(u,v) for u,v in [(258,437),(320,447),(372,482),(405,530),(420,562)]])
for _k,_o in(('deck',3.2),('play',-3.2)): G[_k]+=polys(_wl.offset_curve(_o).buffer(1.1).intersection(WAVE))
G['rubber2']+=polys(LineString([PX2(u,v) for u,v in [(258,437),(320,447),(372,482),(405,530),(420,562)]]).buffer(2.6).intersection(WAVE))
EXTRA['toys']+=[[t]+[round(c,1) for c in PX2(u,v)]+[0] for t,u,v in [(0,500,522),(0,542,548),(1,482,578),(1,526,598),(2,556,588),(3,565,215),(3,578,360)]]
HANDPOI.append(['park','모험놀이터']+list(PX2(510,550))+[7])
# 드론 사진으로 알게 된 것
# 연못은 습지: 물 위에 풀빛을 덧칠하고 작은 섬을 둔다
_pond=[g for g in G['water'] if g.intersects(box(-530,395,-395,495)) and g.area<20000]
G['marsh']+=_pond
G['isle']+=[q for q in [_af.scale(Point(x_,z_).buffer(3.2),1.8,1).intersection(unary_union(_pond).buffer(-2)) for x_,z_ in [(-497,445),(-432,442),(-450,432)]] if not q.is_empty and q.geom_type=='Polygon']
# 소용돌이 가운데에서 서쪽으로 뻗은 나무 데크 길과 전망대
DECKS+=[[-590,461,-643,455,3],[-643,455,-651,454,8]]
TOYS2+=[[13,-668,472,0],[13,-655,502,0],[13,-640,438,0],[13,-612,414,0],[13,-556,428,0],[13,-600,520,0],[12,-652,424,20],[12,-690,456,0],[12,-600,398,0],
  [13,-325,432,0],[13,-338,446,0],[13,-352,458,0],[13,-312,440,0],
  [14,-22,372,0],[14,-22,380,0],[14,-22,388,0],[14,-10,400,0],[14,0,400,0],[14,10,400,0],[12,-48,306,0],[12,-30,404,0],[12,-38,404,0],[5,-18.5,336,20],[5,-10.8,349.5,-8]]
# 숲놀이터: 청록색 바닥에 모래색 얼룩, 나무 집 놀이대, 그네, 서쪽 데크와 정자
FP=Polygon(smooth([(85,457),(118,460),(150,465),(158,477),(150,494),(125,502),(100,498),(84,485),(80,469)]))
G['grass'].append(FP.buffer(9));G['rubber2'].append(FP)
G['sand']+=[_af.scale(Point(x_,z_).buffer(r_),1.5,1).intersection(FP.buffer(-1)) for x_,z_,r_ in [(98,470,3),(120,488,3.5),(140,474,3),(112,476,2.2),(134,490,2.5),(146,484,2)]]
G['play']+=polys(LineString([(88,480),(102,484),(114,480),(126,482),(140,480),(152,478)]).buffer(1).intersection(FP))
DECKS+=[[82,462,66,458,6]]
TOYS2+=[[16,122,478,0],[1,100,488,0],[1,138,484,30],[1,108,466,0],[1,144,470,90],[3,70,452,0],[11,96,497,0],[11,130,500,0],[14,160,470,0]]
# 보호수 마당(로렌하우스 맞은편): 지도 자료에 없어 드론 사진 두 장으로 자리를 어림했다
TX,TZ=440,255;_T=Point(TX,TZ)
G['grass']+=[_T.buffer(46),_af.scale(Point(TX+27,TZ+2).buffer(13),1.25,.8)]
G['plaza']+=[_T.buffer(11.5).difference(_T.buffer(7.5)),_T.buffer(33).difference(_T.buffer(30.5)),_T.buffer(22.5).difference(_T.buffer(20.5)).intersection(box(TX-30,TZ-30,TX+2,TZ+30)),box(TX+10,TZ-1.5,TX+32,TZ+1.5),box(TX-1.5,TZ-46,TX+1.5,TZ-30)]
G['sand'].append(_T.buffer(7.5))
TREEYARD=[_T.buffer(26)]
TOYS2+=[[19,TX,TZ,0],[12,TX-36,TZ+22,30]]
for r_,n_ in((14,7),(16.6,8),(19.2,9),(25,8),(27.6,9)):
    for k_ in range(n_):
        a_=math.radians(115+k_*(130/(n_-1)))+(.25 if r_>22 else 0);TOYS2.append([17,TX+math.cos(a_)*r_,TZ+math.sin(a_)*r_,round(math.degrees(-a_)+90)])
for k_ in range(14): a_=h32(('rock',k_))%628/100;r_=13+h32(('rk',k_))%15;TOYS2.append([18,TX+math.cos(a_)*r_*(1 if math.cos(a_)>0 else .0)+ (0 if math.cos(a_)>0 else 30+k_%5),TZ+math.sin(a_)*r_,0])
HANDPOI.append(['park','다올공원 보호수',TX,TZ,19])
EXTRA['toys']+=[[t,round(x_,1),round(z_,1),y_] for t,x_,z_,y_ in TOYS2];EXTRA['decks']=DECKS

# ---------- 물길(선으로 된 하천) ----------
WL=[];WLP=[]
for i,(ids,t) in W.items():
    k=t.get('waterway')
    if k not in('river','stream') or t.get('tunnel') or len(line(ids))<2: continue
    w=9 if k=='river' else 4
    c=LineString(line(ids)).simplify(0.3).intersection(CIRC)
    for g in ([c] if c.geom_type=='LineString' else getattr(c,'geoms',[])):
        if g.geom_type=='LineString' and g.length>3: WL.append([w*10,enc(g.coords)]);WLP.append(g.buffer(w/2+1.5))

# ---------- 길 ----------
RW={'motorway':14.5,'trunk':11,'primary':11,'secondary':10,'tertiary':8,'motorway_link':6,'trunk_link':6,'primary_link':5.5,'secondary_link':5.5,'tertiary_link':5,
 'unclassified':6.5,'residential':7,'living_street':6,'service':4.2,'busway':7,'track':3,'pedestrian':5,'footway':2.4,'cycleway':2.4,'path':1.6,'steps':2.4}
CAR={k for k in RW if RW[k]>=4 and k!='pedestrian'}
SIDE={'primary','secondary','tertiary','residential','unclassified','living_street','trunk'}
roads=[];use=Counter()
for i,(ids,t) in W.items():
    k=t.get('highway')
    if k not in RW or t.get('area')=='yes': continue
    if t.get('tunnel') in('yes','building_passage') or t.get('indoor')=='yes' or (t.get('layer','0').lstrip('-').isdigit() and int(t.get('layer','0'))<0): continue
    w=RW[k]; one=t.get('oneway') in('yes','1','-1') or k in('motorway','motorway_link') or t.get('junction')=='roundabout'
    try: ln=int(t['lanes'])
    except Exception: ln=0
    if ln and k in CAR: w=max(w if k=='service' else 3.2,min(ln,8)*3.2)
    elif k in('secondary','primary') and not one: w=13
    if k in CAR and k!='service':
        for n in set(ids): use[n]+=1 if n in(ids[0],ids[-1]) else 2
    roads.append(dict(id=i,ids=ids,k=k,w=w,one=one,foot=t.get('footway'),n=t.get('name'),ln=ln,layer=int(t.get('layer','0')) if t.get('layer','0').lstrip('-').isdigit() else 0,br='bridge' in t))
wayof=defaultdict(list)
for r in roads:
    if r['k'] in CAR and r['k']!='service':
        for n in r['ids']: wayof[n].append(r)
roads.sort(key=lambda r:(r['layer'],r['w']))
RO=[];names=[];nidx={};marks=[];roadg=[];cars=[]
KIND=['motorway','big','mid','small','service','foot','cycle','path','steps']
def kind(k):
    if k.startswith(('motorway','trunk')):return 0
    if k.startswith(('primary','secondary')):return 1
    if k.startswith('tertiary'):return 2
    if k in('residential','unclassified','living_street','busway'):return 3
    return {'service':4,'footway':5,'pedestrian':5,'cycleway':6,'path':7,'track':7,'steps':8}[k]
for r in roads:
    l=line(r['ids'])
    if len(l)<2: continue
    L=LineString(l)
    roadg.append((L,r))
    c=L.simplify(0.15).intersection(CIRC)
    for g in ([c] if c.geom_type=='LineString' else getattr(c,'geoms',[])):
        if g.geom_type!='LineString' or g.length<0.5: continue
        ni=-1
        if r['n']:
            if r['n'] not in nidx: nidx[r['n']]=len(names);names.append(r['n'])
            ni=nidx[r['n']]
        RO.append([kind(r['k']),round(r['w']*10),1 if r['k'] in SIDE else 0,ni,enc(g.coords),1 if r['br'] else 0,1 if r['one'] else 0])
    # 차선: 교차로 근처는 비운다
    if r['k'] in CAR and r['k'] not in('service','living_street') and r['w']>=5.5:
        big=[n for n in r['ids'] if use[n]>2]
        cut=unary_union([Point(N[n]).buffer(max(q['w'] for q in wayof[n])/2+5) for n in big]) if big else Polygon()
        cl=L.intersection(CIRC).difference(cut)
        nl=max(1,round(r['w']/3.2)); 
        def add(off,ty):
            for g in ([cl] if cl.geom_type=='LineString' else getattr(cl,'geoms',[])):
                if g.geom_type!='LineString' or g.length<6: continue
                o=g if abs(off)<.01 else g.offset_curve(off)
                for q in ([o] if o.geom_type=='LineString' else getattr(o,'geoms',[])):
                    if q.length>4: marks.append([ty,enc(q.simplify(0.1).coords)])
        if r['one']:
            for a in range(1,nl): add(-r['w']/2+a*r['w']/nl,1)
        else:
            add(0,0)
            if nl>=4:
                for a in range(1,nl):
                    if abs(a-nl/2)>.4: add(-r['w']/2+a*r['w']/nl,1)
cgeo=[(L.buffer(r['w']/2,cap_style=2),r) for L,r in roadg if r['k'] in CAR]
wgeo=[(L.buffer(r['w']/2+.3,cap_style=2),r) for L,r in roadg]
WT=STRtree([g for g,_ in wgeo])
# 횡단보도: 찻길 위 점마다 방향과 폭
XW=[]
for n,t in NT.items():
    if t.get('highway')!='crossing' or math.hypot(*N[n])>RD: continue
    rs=[r for r in wayof.get(n,[])]
    if not rs: continue
    r=max(rs,key=lambda q:q['w']);j=r['ids'].index(n)
    a,b=N[r['ids'][max(0,j-1)]],N[r['ids'][min(len(r['ids'])-1,j+1)]]
    XW.append([round(N[n][0]*10),round(N[n][1]*10),round(math.degrees(math.atan2(b[1]-a[1],b[0]-a[0]))),round(r['w']*10)])

# ---------- 건물 ----------
resi=[(p,t.get('name'),i) for i,t,p in SH if t.get('landuse')=='residential']
RT=STRtree([p for p,_,_ in resi])
sch=[p for i,t,p in SH if i==SCHOOL][0]
_sc=[(p,t.get('name')) for i,t,p in SH if t.get('amenity') in('school','kindergarten','university')];schools=[p for p,_ in _sc]
ST=STRtree(schools)
B=[]
def num(s):
    try: return float(str(s).replace('m','').strip())
    except Exception: return None
for i,t,p in SH:
    b=t.get('building')
    if not b or b in('no','construction','roof','bridge') or p.area<12: continue
    c=p.representative_point()
    if math.hypot(c.x,c.y)>RD: continue
    comp=None
    for j in RT.query(c,predicate='within'):
        if comp is None or resi[j][0].area<resi[comp][0].area: comp=int(j)
    _j=ST.query(c,predicate='within');ins=len(_j)>0;sn=_sc[int(_j[0])][1] if ins else None
    nm=t.get('name');lv=num(t.get('building:levels'));H=num(t.get('height'))
    k={'apartments':'apt','school':'school','kindergarten':'school','university':'school','terrace':'house','semidetached_house':'house','house':'house','detached':'house',
       'greenhouse':'green','industrial':'indus','warehouse':'indus','commercial':'comm','retail':'comm','office':'office','public':'office','fire_station':'office','church':'office','parking':'indus'}.get(b)
    if k is None:
        if ins: k='school'
        elif b=='residential': k='apt' if (lv or 0)>5 or p.area>330 else 'house'
        elif t.get('amenity') in('townhall','library','police'): k='office'
        elif nm and nm.rstrip('동').isdigit() and len(nm.rstrip('동'))>=3: k='apt'
        elif p.area<170: k='house'
        elif p.area>2500 and not nm and (lv or 0)<4: k='indus'
        else: k='comm'
    if t.get('hand')=='park': k='park'
    if k=='apt' and lv and lv<=4: k='house' if p.area<500 else 'apt'
    B.append(dict(id=i,k=k,sn=sn,blue=t.get('roof')=='blue',p=p,c=c,comp=comp,n=nm,lv=lv,H=H,est=lv is None and H is None))
known=[b for b in B if b['k']=='apt' and b['lv']]
KT=STRtree([b['c'] for b in known])
for b in B:
    if sch.contains(b['c']): b['lv']=5 if b['p'].area>600 else 2;b['k']='mine';b['est']=True
    if b['lv'] is None and b['H'] is None:
        a=b['p'].area;r=h32(b['id'])
        if b['k']=='apt':
            q=[known[j] for j in KT.query(b['c'].buffer(400))]
            s=[x['lv'] for x in q if x['comp']==b['comp'] and b['comp'] is not None] or [x['lv'] for x in q]
            b['lv']=statistics.median(s) if s else 15
            if a>2500: b['lv']=2;b['k']='comm'
        elif b['k']=='house': b['lv']=2+r%2 if a>60 else 1
        elif b['k']=='school': b['lv']=4 if a>500 else 2
        elif b['k']=='office': b['lv']=4
        elif b['k']=='green': b['lv']=1
        elif b['k']=='indus': b['lv']=3
        else: b['lv']=(3+r%3) if a<1500 else (4+r%5)
    fh={'apt':2.9,'house':3,'comm':3.9,'office':3.8,'school':3.7,'mine':3.7,'indus':3.6,'green':3,'park':3.6}[b['k']]
    b['h']=b['H'] or b['lv']*fh+(1.5 if b['k']=='apt' else .6)
TY=['apt','house','comm','office','school','mine','indus','green','park']
BO=[];CN=[]
def cidx(b):
    n=(b['sn'] if b['k']=='school' else None) or (resi[b['comp']][1] if b['comp'] is not None else None)
    if not n: return -1
    if n not in CN: CN.append(n)
    return CN.index(n)
for b in B:
    s=b['p'].simplify(0.25)
    if not s.is_valid or s.geom_type!='Polygon': s=b['p']
    tint=h32(resi[b['comp']][2] if b['comp'] is not None else (round(b['c'].x/250),round(b['c'].y/250)) if b['k']=='apt' else b['id'])%8
    if b['k']=='park': tint=1 if b['blue'] else 0
    BO.append([TY.index(b['k']),round(b['h']*10),tint,b['n'] or 0,encpoly(s),cidx(b)])
bg=[b['p'] for b in B];BT=STRtree(bg)
# 파크릭스: 가까이 붙은 동 사이를 잇는 통로(선생님 사진에서 앞 동들이 중간에서 이어져 있다)
from shapely.ops import nearest_points as _np
_pk=[b for b in B if b['k']=='apt' and b['comp'] is not None and '파크릭스' in (resi[b['comp']][1] or '')]
LINKS=[]
for i_,a_ in enumerate(_pk):
    for b_ in _pk[i_+1:]:
        d_=a_['p'].distance(b_['p'])
        if 1.5<d_<11 and min(a_['h'],b_['h'])>18:
            p_,q_=_np(a_['p'],b_['p']);LINKS.append([round(p_.x,1),round(p_.y,1),round(q_.x,1),round(q_.y,1)])
EXTRA['links']=LINKS;print('파크릭스 동',len(_pk),'통로',len(LINKS),sorted(round(a_['p'].distance(b_['p'])) for i_,a_ in enumerate(_pk) for b_ in _pk[i_+1:] if a_['p'].distance(b_['p'])<25))

# ---------- 산: 길, 건물, 물을 피할 수 있는 만큼만 솟게 ----------
hard=[L for L,r in roadg if r['k'] not in('path','track','steps','footway')]+bg+G['water']+G['farm']
HT=STRtree(hard);HL=[]
for n,t in NT.items():
    if t.get('natural')!='peak': continue
    p=Point(N[n]);e=num(t.get('ele'))
    if not e or math.hypot(p.x,p.y)>RD+300: continue
    d=hard[HT.nearest(p)].distance(p)-6
    if d>45: HL.append([round(p.x),round(p.y),round(min(d,700)),round(min(max(12,e-55),d*.55)),t.get('name') or 0])

# ---------- 나무 ----------
CELL=9;M=int(2*RD/CELL)
ax=-RD+CELL*(np.arange(M)+.5);X,Z=np.meshgrid(ax,ax)
def mask(gs,buf=0):
    m=np.zeros(X.shape,bool)
    for g in gs:
        if buf: g=g.buffer(buf)
        x0,z0,x1,z1=g.bounds
        a,b=max(0,int((x0+RD)/CELL)-1),min(M,int((x1+RD)/CELL)+2);c,d=max(0,int((z0+RD)/CELL)-1),min(M,int((z1+RD)/CELL)+2)
        if a>=b or c>=d: continue
        m[c:d,a:b]|=shapely.contains_xy(g,X[c:d,a:b],Z[c:d,a:b])
    return m
rng=np.random.default_rng(7);rr=rng.random(X.shape)
apt=[p for p,_,_ in resi]
want=(mask(G['wood'])&(rr<.85))|(mask(G['park'])&(rr<.4))|(mask(apt)&(rr<.28))|(mask(G['grass'])&(rr<.12))|(mask([sch])&(rr<.12))
bad=mask([g for g,_ in wgeo],2.6)|mask(bg,3.4)|mask(G['water'],2)|mask(WLP,1)|mask(G['pitch'],2)|mask(G['play'],1)|mask(G['plaza'],1)|mask(G['rubber'],2)|mask(G['rubber2'],2)|mask(G['rubberR'],2)|mask(G['deck'],1)|mask(TREEYARD)|mask([LineString([(d[0],d[1]),(d[2],d[3])]).buffer(d[4]/2+1) for d in DECKS])|mask(G['parking'],1)|mask(G['farm'])|(X**2+Z**2>RD*RD)
tm=want&~bad
ST_=[]
for L,r in roadg:
    if r['k'] not in('primary','secondary','tertiary','residential') or r['br'] or L.length<25: continue
    step=11 if r['k']!='residential' else 15
    for s in(-1,1):
        d=7
        while d<L.length-6:
            p,q=L.interpolate(d),L.interpolate(d+.5);d+=step
            dx,dz=q.x-p.x,q.y-p.y;l=math.hypot(dx,dz) or 1;o=s*(r['w']/2+1.1)
            x,z=p.x-dz/l*o,p.y+dx/l*o
            if x*x+z*z>RD*RD: continue
            pt=Point(x,z)
            if any(wgeo[j][0].distance(pt)<.5 for j in WT.query(pt.buffer(1))): continue
            if len(BT.query(pt.buffer(3),predicate='intersects')): continue
            ST_.append((round(x),round(z)))
ST_=sorted(set(ST_));fl=[];px=pz=0
for x,z in ST_: fl+=[x-px,z-pz];px,pz=x,z

# ---------- 공원 의자와 가로등: 자리는 꾸민 것(산책로를 따라 일정한 간격) ----------
PK=unary_union(G['park']) if G['park'] else Polygon()
WET=unary_union(G['water']+WLP) if G['water'] or WLP else Polygon()
BEN=[];LAMP=[]
for L,r in roadg:
    if r['k'] not in('footway','path','pedestrian') or r['foot']=='sidewalk' or r['br'] or L.length<25 or not L.intersects(PK): continue
    d=12;n=0
    while d<L.length-8:
        p,q=L.interpolate(d),L.interpolate(d+.5);dx,dz=q.x-p.x,q.y-p.y;l=math.hypot(dx,dz) or 1
        s=1 if (h32((r['id'],n))%2) else -1
        for kind,side,off in (('b',s,r['w']/2+.9),('l',-s,r['w']/2+.7)):
            if kind=='b' and n%2: continue
            x,z=p.x-dz/l*off*side,p.y+dx/l*off*side;pt=Point(x,z)
            if not PK.contains(pt) or WET.distance(pt)<1.5 or math.hypot(x,z)>RD: continue
            if any(wgeo[j][0].distance(pt)<.3 for j in WT.query(pt.buffer(1))): continue
            if kind=='b': BEN.append([round(x*10),round(z*10),round(math.degrees(math.atan2(-dz*side,dx*side)))])
            else: LAMP.append([round(x*10),round(z*10)])
        d+=24;n+=1

# ---------- 이름표 ----------
PO=[]
def poi(k,n,x,z,h):
    if n and math.hypot(x,z)<=RD: PO.append([k,n,round(x),round(z),round(h)])
def top(p):
    q=[B[j]['h'] for j in BT.query(p,predicate='intersects')]
    return max(q) if q else 4
for i,t,p in SH:
    c=p.representative_point();n=t.get('name')
    if not n: continue
    if t.get('leisure') in('park','garden') : poi('park',n,c.x,c.y,9)
    elif t.get('natural')=='water': poi('water',n,c.x,c.y,6)
    elif t.get('amenity') in('school','kindergarten','university','library','townhall','police','fire_station'): poi('school' if t['amenity'] in('school','kindergarten','university') else 'public',n,c.x,c.y,min(top(p),30)+5)
    elif t.get('landuse')=='residential': poi('apt',n,c.x,c.y,min(top(p),75)+7)
    elif 'building' in t and not n.rstrip('동').isdigit(): 
        q='public' if any(w in n for w in('행정복지센터','도서관','우체국','경찰','소방','119','지구대','파출소')) else 'bld'
        poi(q,n,c.x,c.y,min(top(p.buffer(-.5)),60)+5)
for n,t in NT.items():
    nm=t.get('name')
    if nm and t.get('amenity') in('library','townhall','police','fire_station','post_office'): poi('public',nm,*N[n],6)
for x,z,d,h,n in HL: poi('peak',n,x,z,h+8)
for k,n,x,z,h in HANDPOI: poi(k,n,x,z,h)
for q in PO:
    if q[1]=='동탄9동 행정복지센터': q[4]=15
    if q[1] in('동탄3지구대','목동119안전센터'): q[4]=13
    if q[1]=='남동탄우체국': q[4]=19  # 사진으로 3층 건물임을 확인
BS=[]
for n,t in NT.items():
    if t.get('highway')=='bus_stop' and math.hypot(*N[n])<=RD:
        x,z=N[n];near=min(((L,r) for L,r in roadg if r['k'] in CAR and L.distance(Point(x,z))<30),key=lambda a:a[0].distance(Point(x,z)),default=None)
        a=0
        if near:
            q=near[0].interpolate(near[0].project(Point(x,z)));dx,dz=x-q.x,z-q.y;l=math.hypot(dx,dz)
            if l>.3:
                a=math.degrees(math.atan2(dx,dz))
                if l<near[1]['w']/2+1.8: k=(near[1]['w']/2+1.8)/l;x,z=q.x+dx*k,q.y+dz*k
        BS.append([round(x*10),round(z*10),round(a),(t.get('name') or '버스정류장').replace('(임시)','').strip()])
SG=[[round(N[n][0]*10),round(N[n][1]*10)] for n,t in NT.items() if t.get('highway')=='traffic_signals' and math.hypot(*N[n])<=RD]
D=dict(r=R,rd=RD,complex=CN,extra=EXTRA,wl=WL,benches=BEN,lamps=LAMP,ground=[[ORDER.index(k),[encpoly(p) for p in G[k]]] for k in ORDER],groundKeys=ORDER,roads=RO,names=names,marks=marks,cross=XW,types=TY,blds=BO,hills=HL,
 treeCell=CELL,treeN=M,trees=base64.b64encode(np.packbits(tm).tobytes()).decode(),street=fl,poi=PO,stops=BS,signals=SG,school=encpoly(sch))
KEY=[['화성바른초등학교 교문',None,None]]
for k,n,x,z,h in sorted(PO,key=lambda p:math.hypot(p[2],p[3])):
    if math.hypot(x,z)<=R and (k=='public' or n in('동탄다올공원','다올공원 보호수')) and n not in [q[0] for q in KEY]: KEY.append([n,x,z])
D['key']=KEY
print('주요 장소',KEY)
# 학교 담장: 찻길과 인도를 뺀 안쪽 선. 교문은 북쪽 가운데 오른쪽(기존 3D 탐방의 배치와 같은 자리)
gx,gz=(127.13955-LON0)*KX,-(37.18262-LAT0)*KZ
yard=max(polys(sch.difference(unary_union([L.buffer(r['w']/2+3.6) for L,r in roadg if r['k'] in CAR and L.distance(sch)<20 and r['k']!='service']))),key=lambda p:p.area).simplify(.5)
q=yard.exterior.interpolate(yard.exterior.project(Point(gx,gz)))
D['fence']=enc(list(yard.exterior.coords));D['gate']=[round(q.x,1),round(q.y,1)]
print('담장',[(round(a),round(b)) for a,b in yard.exterior.coords],'문',D['gate'],'담장과 건물 사이',[round(yard.exterior.distance(b['p']),1) for b in B if b['k']=='mine'])
s='window.TOWN='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';'
open(sys.argv[2],'w').write('/* 지도 데이터 © OpenStreetMap contributors, ODbL 1.0 - https://www.openstreetmap.org/copyright */\n'+s)
from collections import Counter as _C
print('단지별 건물',_C((CN[c[5]],TY[c[0]]) for c in BO if c[5]>=0 and ('로렌' in CN[c[5]] or '파크릭스' in CN[c[5]] or '38' in CN[c[5]] or '파크아너스' in CN[c[5]])));print('물길',len(WL),'의자',len(BEN),'가로등',len(LAMP));print(len(s)//1024,'KB','건물',len(BO),'층수추정',sum(b['est'] for b in B),Counter(b['k'] for b in B),'길',len(RO),'차선',len(marks),'횡단보도',len(XW),'산',len(HL),'숲나무',int(tm.sum()),'가로수',len(ST_),'이름',Counter(p[0] for p in PO),'정류장',len(BS))
print('학교 건물',[(round(b['c'].x),round(b['c'].y),round(b['p'].area),b['lv']) for b in B if b['k']=='mine'])
gx,gz=(127.13955-LON0)*KX,-(37.18262-LAT0)*KZ
print('교문',gx,gz,[(r['k'],r['n'],round(L.distance(Point(gx,gz)),1)) for L,r in roadg if L.distance(Point(gx,gz))<35])
print('학교 경계',[(round(x),round(z)) for x,z in sch.exterior.coords])
