"""OSM 조각 파일(*.osm)을 읽어 웹에서 쓰는 data/town-data.js로 바꾼다.
쓰는 법: python build_data.py <osm 조각 폴더> <출력 파일>
좌표: 학교 가운데가 (0,0), x는 동쪽, z는 남쪽, 단위는 0.1m 정수."""
import sys,glob,json,math,base64,hashlib,statistics
import xml.etree.ElementTree as E
from collections import defaultdict,Counter
import numpy as np, shapely
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import polygonize,unary_union,substring as _subl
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
# ---------- 조사해서 고친 값(data/overrides) ----------
import os
OVD=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','overrides')
def _ov(n):
    f=os.path.join(OVD,n)
    return json.load(open(f,encoding='utf-8')) if os.path.exists(f) else {}
OVI=_ov('intersections.json');OVX=_ov('crosswalks.json');OVR=_ov('roads.json');OVL=_ov('landmarks.json');OVT=_ov('tree-types.json');OVZ=_ov('zones.json')
# 40판: 지도 자료 길의 꼭짓점을 옮긴다(roads.json 의 node_moves). near 에 가장 가까운 길 꼭짓점(2.5m 안)을 to 로 옮기고, 길의 이음은 그대로 둔다
for _m in OVR.get('node_moves',[]):
    _c=[(math.hypot(N[n][0]-_m['near'][0],N[n][1]-_m['near'][1]),n) for ids_,t_ in W.values() if 'highway' in t_ for n in ids_ if n in N]
    _d,_n=min(_c)
    if _d<_m.get('radius_m',2.5): N[_n]=(float(_m['to'][0]),float(_m['to'][1]))
    else: print('  길 꼭짓점 옮기기: 찾지 못함',_m['id'],round(_d,1))
# 38판(3차): 지도 자료에 없는 길을 더한다(roads.json 의 add_ways). 점마다 새 꼭짓점을 만들어 보통 길처럼 다룬다
for _a in OVR.get('add_ways',[]):
    _ids=[]
    for _j,(_x,_z) in enumerate(_a['line']): _n='%s#%d'%(_a['id'],_j);N[_n]=(float(_x),float(_z));_ids.append(_n)
    _t={'highway':_a.get('kind','service')}
    if _a.get('lanes'): _t['lanes']=str(_a['lanes'])
    if _a.get('bridge'): _t['bridge']='yes'      # 39.3판: 손으로 더한 길도 다리로 적을 수 있다(개울을 건너는 걷는 다리)
    W[_a['id']]=(_ids,_t)
# 40판: 지도 자료의 길 하나의 자리를 바꾼다(roads.json 의 way_lines). after 가 있으면 그 자리의 꼭짓점까지는 그대로 두고 그 뒤만 line 으로 바꾼다
for _a in OVR.get('way_lines',[]):
    _ids=[]
    if _a.get('after'):
        _o=W[_a['osm_way']][0];_j=min(range(len(_o)),key=lambda j:math.hypot(N[_o[j]][0]-_a['after'][0],N[_o[j]][1]-_a['after'][1]) if _o[j] in N else 1e9);_ids=list(_o[:_j+1])
    for _j,(_x,_z) in enumerate(_a['line']): _n='%s#%d'%(_a['id'],_j);N[_n]=(float(_x),float(_z));_ids.append(_n)
    W[_a['osm_way']]=(_ids,W[_a['osm_way']][1])
ROV={}   # 길 id -> 보정 항목
# 39.4판: 손으로 더한 길에 붙이는 표시. deck:'ends' = 물가의 낮은 단에서 단으로 건너는 걷는 다리(양 끝 땅 높이를 곧게 잇는다),
# stepping_stones = 돌 징검다리(걷는 길로 넣어 물을 건널 수 있게 하고, 게임에서는 둑의 돌 디딤판과 물 위의 넓적한 돌로 그린다)
for _a in OVR.get('add_ways',[]):
    if _a.get('deck')=='ends': ROV[_a['id']]=dict(deck_ends=True)
for _a in OVR.get('stepping_stones',[]):
    _ids=[]
    for _j,(_x,_z) in enumerate(_a['line']): _n='%s#%d'%(_a['id'],_j);N[_n]=(float(_x),float(_z));_ids.append(_n)
    W[_a['id']]=(_ids,{'highway':'footway'});ROV[_a['id']]=dict(stones=True)
def _split():
    # 구간(range_m)이 있는 보정은 길을 가까운 꼭짓점에서 끊어 조각마다 따로 적용한다
    by=defaultdict(list)
    for o in OVR.get('ways',[]):
        if 'osm_way' in o and o['osm_way'] in W: by[o['osm_way']].append(o)
    for wid,os_ in by.items():
        ids,t=W[wid];pts=[N[n] for n in ids];S=[0]
        for k in range(1,len(pts)): S.append(S[-1]+math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]))
        near=lambda d:min(range(len(S)),key=lambda k:abs(S[k]-d))
        cuts=sorted({0,len(ids)-1}|{near(v) for o in os_ for v in o.get('range_m',[0,S[-1]])})
        del W[wid]
        for a,b in zip(cuts,cuts[1:]):
            nid='%s_%d'%(wid,a);W[nid]=(ids[a:b+1],t)
            for o in os_:
                ra=o.get('range_m',[0,S[-1]])
                if near(ra[0])<=a and b<=near(ra[1]): ROV[nid]=dict(o,_s0=S[a]);break
_split()
# 39.3판(선생님 말씀: "빨간색은 터널이야. 저기 도로가 높이 있고 다올공원은 지대가 낮아"): 길 밑으로 지나는 통로(지하 보도)를 만들려고,
# 그 위를 지나는 길의 한 토막을 다리로 바꾼다(roads.json 의 bridge_marks). line 은 밑으로 지나는 통로의 선이고,
# 그 선을 건너는 길마다 건너는 자리 앞뒤 length_m/2 를 따로 끊어 다리(bridge=yes)로 적는다. 길의 차례는 그대로 둔다
for _b in OVR.get('bridge_marks',[]):
    _tl=LineString(_b['line']);_h=_b['length_m']/2;_skip=set(_b.get('skip',[]));_W2={}
    for _wid,(_ids,_t) in W.items():
        _ok='highway' in _t and 'bridge' not in _t and not _t.get('tunnel') and _wid not in _skip and _t.get('name') not in _b.get('skip_names',[]) and len(_ids)>1 and all(n in N for n in _ids)
        _x=LineString([N[n] for n in _ids]).intersection(_tl) if _ok else None
        if _x is None or _x.is_empty or _x.geom_type!='Point': _W2[_wid]=(_ids,_t);continue
        _ls=LineString([N[n] for n in _ids]);_d=_ls.project(_x);_d0,_d1=max(0,_d-_h),min(_ls.length,_d+_h);_S=[0]
        for _k in range(1,len(_ids)): _S.append(_S[-1]+math.hypot(N[_ids[_k]][0]-N[_ids[_k-1]][0],N[_ids[_k]][1]-N[_ids[_k-1]][1]))
        def _node(d,tag):
            for _k,_s in enumerate(_S):
                if abs(_s-d)<.3: return _ids[_k]
            _p=_ls.interpolate(d);_n='%s@%s'%(_wid,tag);N[_n]=(_p.x,_p.y);return _n
        _n0,_n1=_node(_d0,'b0'),_node(_d1,'b1');_ro=ROV.pop(_wid,None)
        _A=[_ids[_k] for _k in range(len(_ids)) if _S[_k]<_d0-.3]+[_n0]
        _B=[_n0]+[_ids[_k] for _k in range(len(_ids)) if _d0+.3<_S[_k]<_d1-.3]+[_n1]
        _C=[_n1]+[_ids[_k] for _k in range(len(_ids)) if _S[_k]>_d1+.3]
        for _sfx,_part,_tt,_off in(('',_A,_t,0),('~br',_B,dict(_t,bridge='yes',layer='1'),_d0),('~c',_C,_t,_d1)):
            if len(_part)<2: continue
            _W2[_wid+_sfx]=(_part,_tt)
            if _ro is not None: ROV[_wid+_sfx]=dict(_ro,_s0=_ro.get('_s0',0)+_off)
        print('  다리로 바꾼 토막',_b['id'],_wid,_t.get('highway'),round(_d0),round(_d1))
    W=_W2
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
ORDER=['indus','comm','resi','farm','dirt','grass','school','park','wood','parking','plaza','pave','paveD','rubber','rubberD','rubber2','rubberR','rubberG','turf','turfD','teal','rubberK','sandD','courtB','rubberY','rubberO','rubberV','clay','chip','sand','rubberM','play','deck','asph','tar','cream','tan','stepA','stepB','lawn','pitch','water','marsh','isle']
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
# 39.5판(선생님 말씀: "다올공원에 있는 놀이터들도 다시 한번 살펴보고 고칠 거 있음 고쳐줘"): 물놀이터의 크기와 모양을 전에 주신 하늘 사진에 맞춰 다시 잡았다.
# 예전 것은 실제보다 네 배에 다섯 배꼴로 컸고, 북쪽이 오목한 콩 모양·동남쪽 가장자리를 따라 굽은 흰 그늘막 셋·길에 바로 붙은 회색 마당·둥근 바닥분수 자리가 달랐다.
# 사진의 점(u,v)을 지도로: 공원 길이 만나는 두 곳과 화장실 건물을 맞대어 구한 비율(1~3m 는 틀릴 수 있다)
WS=lambda u,v:(24.7+(u-548)*.16,396+(v-480)*.163)
_wsp=lambda pts,n=2: Polygon(smooth([WS(u,v) for u,v in pts],n)).buffer(0)
POOL=_wsp([(500,215),(515,190),(545,172),(580,169),(610,184),(632,212),(660,233),(700,236),(740,225),(772,227),(792,250),(799,290),(793,322),(770,347),(735,367),(695,377),(655,372),(625,357),(595,340),(560,330),(538,305),(530,270),(512,245)])
WPLZ=_wsp([(395,248),(430,230),(468,205),(485,170),(520,138),(560,126),(602,144),(628,180),(655,204),(700,204),(740,187),(785,183),(822,198),(846,232),(852,280),(842,332),(812,374),(770,410),(720,430),(680,442),(600,448),(560,466),(545,484),(500,392),(455,310)]).difference(_wsp([(455,254),(480,262),(502,300),(522,345),(518,372),(505,378),(470,310)]))
def star(u,v,rad):
    cx,cz=WS(u,v);return Polygon([(cx+math.sin(i*math.pi/5)*(rad if i%2==0 else rad*.42),cz-math.cos(i*math.pi/5)*(rad if i%2==0 else rad*.42)) for i in range(10)])
# 물놀이터(드론 사진 참고): 회색 둘레 바닥, 두 가지 파란 바닥, 베이지색 동그라미와 별
G['plaza']+=[PP([(603,243),(742,243),(742,337),(603,337)])]+polys(WPLZ);G['grass'].append(_wsp([(455,254),(480,262),(502,300),(522,345),(518,372),(505,378),(470,310)]))
G['rubber'].append(POOL)
G['rubberD']+=polys(_wsp([(502,236),(511,200),(545,172),(582,170),(612,186),(634,214),(662,234),(700,237),(742,226),(772,229),(792,252),(799,290),(793,324),(768,349),(742,356),(756,325),(748,300),(720,288),(690,292),(668,306),(640,302),(622,276),(618,240),(600,212),(570,196),(540,200),(520,222),(510,242)]).intersection(POOL))
_wc=lambda u,v,r: Point(WS(u,v)).buffer(r,12).intersection(POOL)
G['sand']+=[_wc(768,252,4.4),_wc(695,364,4.8),_wc(515,255,2.4),_wc(562,313,1.5),_wc(650,268,2.7),_wc(602,232,2.1)]+[star_.intersection(POOL) for star_ in (star(720,265,1.5),star(771,308,2.3),star(737,320,1.4))];G['tan'].append(_wc(650,268,1.9))
_wf=Point(WS(578,398))
for _r0,_r1,_k in ((4.6,3.95,'asph'),(3.4,2.8,'asph'),(2.3,1.75,'asph'),(1.25,.85,'asph')): G[_k].append(_wf.buffer(_r0,14).difference(_wf.buffer(_r1,14)))
# 건물 위쪽(북쪽) 놀이터: 붉은 바닥에 나무 놀이대
# 38판(5차, 선생님 사진 4장과 항공 화면의 빨간 표시): 모래빛 바닥 위에, 놀이대 모양을 따라 짙은 붉은 탄성 바닥이 가지처럼 뻗어 있다.
# 놀이대는 긴 비탈길로 이어진 나무 조합놀이대(js/playsets.js 의 44), 그 옆에 통나무 시소(45). 놀이대의 크기·자리·방향은 어림.
PLAY2=Polygon([WS(u,v) for u,v in [(117,94),(262,52),(262,95),(305,125),(350,215),(392,248),(180,312),(150,190)]])      # 39.5판: 하늘 사진의 테두리(동쪽은 큰길까지)
G['plaza'].append(PLAY2)
_p2c,_p2s=math.cos(math.radians(18)),math.sin(math.radians(18));_P2=lambda u,v:(-25+u*_p2c+v*_p2s,346-u*_p2s+v*_p2c)
# 붉은 바닥은 볼록한 조각(길쭉한 알약 모양과 동그라미) 여럿으로 나눠 모래빛 바닥 위에 덧칠한다(바닥 칠 순서에서 'rubberM' 이 'sand' 보다 뒤).
# 한 덩어리로 합치면 오목한 곳이 많아 바닥 그물이 잘못 잘렸다
_p2in=PLAY2.buffer(-1)
G['sand'].append(PLAY2.buffer(-1.2))
G['rubberM']+=[LineString([_P2(*a_),_P2(*b_)]).buffer(2.5,4).intersection(_p2in) for a_,b_ in [((-11.5,0),(-4.2,0)),((-1.8,0),(2.5,-1)),((-3,1.2),(-.6,4.3)),((4.7,-.6),(7.6,2.4)),((9.4,3),(12.6,3)),((1.3,5.2),(5,6.4)),((3.6,-2.3),(3.6,-5.6))]]
G['rubberM']+=[Point(_P2(*c_)).buffer(3.4,5).intersection(_p2in) for c_ in [(-3,0),(3.6,-1),(.2,5.2),(8.4,3),(1.5,1.5),(5.5,1.2)]]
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
_NOLAP=[]      # 39.3판: 바닥 그림이 겹치면 안 되는 구역(땅이 굽은 곳). 아래 MOUNDS 대목에서 쓴다
EXTRA=dict(canopy=[[round(c,1) for c in WS(a,b)+WS(c_,d)]+[4.6] for a,b,c_,d in [(826,234,829,316),(826,331,779,389),(765,394,689,411)]],
  toys=[[t]+[round(c,1) for c in WS(u,v)]+[yaw] for t,u,v,yaw in [(4,543,217,0),(4,602,232,0),(6,650,268,0),(9,692,264,20),(5,705,320,80),(8,728,243,0),(7,749,288,200),
    (42,490,266,-62),(42,504,288,-62),(42,508,326,-62),(42,640,431,0),(42,665,428,0),(11,508,160,48),(11,548,133,14),(11,634,197,-42),(11,672,208,-6),(11,803,197,-24)]])
HANDPOI=[['park','물놀이터']+list(WS(650,285))+[7],['park','숲놀이터',128,482,7]]

# 다올공원 서쪽(소용돌이 길, 연못, 모험놀이터): 두 번째 항공사진. 소용돌이 가운데, 찻길, 연못 가장자리를 맞대어 구한 비율
PX2=lambda u,v:(-586+(u-441)/3.06,461.4+(v-343)/3.06)
PP2=lambda pts:Polygon([PX2(u,v) for u,v in pts])
_tear=Point(PX2(615,300)).buffer(17.5)
G['plaza']+=polys(PP2([(555,135),(640,130),(795,160),(795,185),(650,175),(630,200),(640,260),(672,300),(690,400),(745,470),(740,490),(640,470),(590,400),(560,330),(545,250)]).buffer(0).difference(_tear))
G['plaza']+=polys(PP2([(1000,215),(1040,195),(1090,205),(1085,300),(1030,330),(1000,380),(985,370),(1010,300),(1010,240)]).buffer(0))
ADV=Polygon(smooth([PX2(u,v) for u,v in [(450,520),(465,490),(500,478),(540,485),(570,515),(577,560),(570,600),(540,622),(495,622),(460,605),(445,565)]]))
G['rubber2'].append(ADV)
# 39.2판(선생님 말씀: "크루아상 모양의 언덕에 미끄럼틀 많다는 곳은 여기야", 모험놀이터 게임 화면): 모험놀이터의 모래 언덕은 한가운데의 둥근 덩어리가 아니라
# 서쪽이 열린 초승달(크루아상) 등성이다. 등성이의 자리는 data/overrides/terrain.json 의 mounds: adventure-hill.croissant 에 적고 여기서 모래 바닥과 놀이대 자리를 만든다
_CRO=next(q for q in _ov('terrain.json')['mounds'] if q['id']=='adventure-hill')['croissant']
_ccx,_ccz=_CRO['bowl_center'];_cR=_CRO['ridge_radius_m']
def CRP(deg,r=None):      # 가운데에서 잰 각도(동쪽 0, 남쪽으로 +)와 거리로 자리를 구한다
    r=_cR if r is None else r;return (_ccx+r*math.cos(math.radians(deg)),_ccz+r*math.sin(math.radians(deg)))
def CRY(deg,inward=True):      # 그 각도에서 가운데 쪽(또는 등성이를 따라 남쪽으로 도는 쪽)을 보는 놀이기구 방향
    d=(-math.cos(math.radians(deg)),-math.sin(math.radians(deg))) if inward else (-math.sin(math.radians(deg)),math.cos(math.radians(deg)))
    return round(math.degrees(math.atan2(-d[1],d[0])),1)
_cw0,_cw1=_CRO['sand_half_width_m'];_cn=48
CROSAND=unary_union([Point(CRP(_CRO['from_deg']+(_CRO['to_deg']-_CRO['from_deg'])*i_/_cn)).buffer(_cw0+(_cw1-_cw0)*math.sin(math.pi*i_/_cn),8) for i_ in range(_cn+1)]).intersection(_af.scale(ADV,.95,.95)).simplify(.25)
G['sand']+=polys(CROSAND)
# 39.3판(선생님 말씀: "빨간색 미끄럼틀 있는 곳. 파란색 모래놀이터. 노란색 아이들용 암벽등반(높이는 낮음)" + 색 선을 그은 하늘 사진과 사진 11장, 눈으로만 봄):
# 노란 선 = 물결 띠 바닥의 낮은 암벽 놀이터. 바깥(북동)쪽은 넓은 모래빛 바닥, 그 안쪽 가장자리를 따라 굽은 낮은 암벽(js/playsets.js 의 63),
# 암벽 안쪽(남서)으로 모래빛·연한 청록·살구빛 띠가 물결처럼 이어진다. 파란 선 = 그 남동쪽의 모래놀이터(붉은 테두리).
# 전에는 띠 바닥의 테두리와 벽 자리가 달랐고, 모래 자리를 서쪽 바깥에 작게 두었다. 테두리와 벽의 선은 하늘 사진의 선을 모험놀이터 테두리와 맞대어 옮긴 것(어림, 1~2m 는 틀릴 수 있다)
WAVE=Polygon(smooth([(-649,487.8),(-636,487.6),(-622.2,489.3),(-608.4,495.1),(-597.6,505),(-587,515.8),(-585.5,519),(-587.7,521.5),(-596.1,523.8),(-605.3,521.1),(-614.5,517.3),(-620.6,511.1),(-628.3,508.9),(-642,502.8),(-649,496.6),(-651,492)],2))
G['sand'].append(WAVE)
_wl=LineString([(-648.2,493.5),(-642,495.6),(-636,497.3),(-629,498.3),(-622.2,498.9),(-618,500.3),(-614.5,502.7),(-611,506.4),(-608.4,510.4),(-605.6,513.6),(-602.3,515.8),(-596.5,517.8),(-590.7,518.8)])
_win=WAVE.buffer(-.4)
G['rubber2']+=polys(_wl.offset_curve(4.3).buffer(1.9).intersection(_win))+polys(_wl.offset_curve(10.2).buffer(1.3).intersection(_win))
G['play']+=polys(_wl.offset_curve(7.7).buffer(.9).intersection(_win))
G['deck']+=polys(_wl.buffer(.55).intersection(_win))
G['rubberO']+=polys(_af.rotate(_af.scale(Point(-641.5,491.2).buffer(1,10),5.5,1.5),-12).intersection(_win))+polys(_af.rotate(_af.scale(Point(-606.8,507.2).buffer(1,10),3.6,1.1),-55).intersection(_win))
_wd=_wl.offset_curve(4.3)
G['sand']+=[_wd.interpolate(d_).buffer(.75,5) for d_ in (5,13,24,37,49) if d_<_wd.length]
SANDP=Polygon(smooth([(-624.8,513.4),(-620.6,513.1),(-614.5,519.6),(-605.3,523.4),(-597.6,525),(-596.1,531.1),(-598.4,535.7),(-605.3,538.3),(-609.9,536.4),(-619.1,528.8),(-624.5,521.9)],2)).difference(WAVE.buffer(2.2))
G['plaza']+=polys(unary_union([SANDP.buffer(3.4),WAVE.buffer(1.6).intersection(box(-640,498,-584,540))]).difference(WAVE))
G['rubberM']+=polys(SANDP.buffer(.45).difference(SANDP))
G['sand']+=polys(SANDP)
# 38판(스카이뷰·장소 사진·개장 기사로 확인한 것, docs/v38-survey.md): 모험놀이터는 나무 오두막 망루 무리(22), 기울어진 기둥 줄타기(23),
# 북서쪽 작은 섬의 원뿔 기구(24), 서쪽 가장자리의 세모 그늘막(25). 전에 항공사진만 보고 놓았던 놀이대·그네는 뺐다. 자리는 어림.
# 굽은 모래 언덕은 땅 높이를 바꿔야 해서 만들지 못했다(평평한 모래 바닥 그대로)
EXTRA['toys']+=[[t]+[round(c,1) for c in PX2(u,v)]+[0] for t,u,v in [(3,565,215),(3,578,360)]]
# 39.2판: 망루 무리(22)는 북동쪽 봉우리 위에 등성이를 따라 놓고, 줄타기(23)는 서쪽 열린 자리로 옮겼다(자리는 어림)
TOYS2=[[22]+[round(c,1) for c in CRP(-26.5)]+[CRY(-26.5,False)],[23,-580.5,523.5,80],[64,-573.8,519.8,20],[25,-583.2,531,0],[65]+[round(c,1) for c in CRP(30,_cR-.5)]+[CRY(30)]]+TOYS2      # 39.3판: 북서쪽 작은 원은 원뿔 기구(24)가 아니라 세모 그늘막 아래 작은 나무 성(64, 선생님 사진). 길고 굽은 쇠 미끄럼틀(65)을 더했다
# 38판(5차, 선생님 사진 9장): 검은 기둥 위 짙은 청록 고리 그늘(46) 여섯, 연두 통나무 세모 탑 둘을 잇는 밧줄 그물다리(47, 큰 언덕과 작은 언덕 사이 골 위),
# 언덕을 오르는 나무 널 길(48). 옆 모래밭에는 짙은 붉은 테두리. 숲 가장자리에 황톳길과 황토 체험장(50), 발 씻는 곳(49).
# 종류와 색은 사진대로, 자리는 모두 어림(황톳길·체험장·발 씻는 곳은 사진에 숲 비탈 바로 옆으로 보여 놀이터 남서쪽 숲 가장자리에 두었다)
# 39.2판: 고리 그늘(46)은 등성이 바깥 비탈과 서쪽 열린 자리에, 그물다리(47)는 두 봉우리 사이 골 위에 등성이를 따라, 나무 널 길(48)은 남쪽 봉우리로 오르는 바깥 비탈에 놓았다.
# 미끄럼틀 여덟(62)은 등성이에서 가운데(청록 바닥)를 향해 내려간다(선생님 말씀: 미끄럼틀이 굉장히 많고 가운데 쪽을 향해 내려간다. 수와 자리는 어림)
TOYS2+=[[46]+[round(c,1) for c in CRP(a_,r_)]+[0] for a_,r_ in ((-72,19),(-28,20.5),(18,19.5),(76,19),(96,18.5))]+[[46,-576.5,529,0]]
TOYS2+=[[47]+[round(c,1) for c in CRP(18)]+[CRY(18,False)],[48]+[round(c,1) for c in CRP(58,19.2)]+[CRY(58)],[50,-624.5,544,-27],[49,-613.5,549.6,-27]]
TOYS2+=[[62]+[round(c,1) for c in CRP(a_,_cR-1.2)]+[CRY(a_)] for a_ in _CRO['slides_deg']]
_clc,_cls=math.cos(math.radians(-27)),math.sin(math.radians(-27))
G['clay']+=[LineString([(-664,530),(-644.1,539),(-609.1,557),(-578,563.5)]).buffer(1.2),Polygon([(-624.5+u_*_clc+v_*_cls,544-u_*_cls+v_*_clc) for u_,v_ in [(-5,-2.2),(5,-2.2),(5,2.2),(-5,2.2)]])]
G['plaza'].append(Point(-613.5,549.6).buffer(4.6,4))
G['sand'].append(Point(-573.8,519.8).buffer(4.4,10))      # 39.3판: 작은 성이 선 낮은 모래빛 둔덕(자리는 선생님이 그린 작은 빨간 원)
# 38판(3차, E4): 따로 떨어진 작은 둥근 언덕(모래빛 바닥). 자리는 어림(terrain.json 의 mounds 셋째 항목과 같은 자리)
# 39.2판: 작은 언덕은 서쪽 열린 자리의 남쪽으로 옮겼다(mounds 의 마지막 항목과 같은 자리. 전의 자리는 초승달 등성이가 지난다)
G['sand'].append(Point(-579.5,535.5).buffer(3.6,8))
_ring=_af.scale(ADV,.9,.9).exterior
G['sand']+=[Point(q.x,q.y).buffer(.75,4) for q in [_ring.interpolate((k+.5)/22,normalized=True) for k in range(22)] if Point(q.x,q.y).distance(Point(-573.8,519.8))>6 and Point(q.x,q.y).distance(CROSAND)>1.6 and Point(q.x,q.y).distance(Point(-579.5,535.5))>5.2]
# 물놀이터: 서쪽 가운데의 배 모양 조합놀이대(20)와 남서쪽 포장 위 둥근 바닥분수(21). 자리는 어림
TOYS2=[[20]+[round(v_,1) for v_ in WS(577,264)]+[15]]+TOYS2
# 38판(5차, 선생님 사진 6장): 배 모양 놀이대를 사진대로 다시 그렸다(playsets.js 의 20). 지붕 달린 흔들 의자(42)를 서쪽 가장자리 둘·북동쪽 가장자리 둘,
# 하늘색 틀의 나무 통 악기(40), 바위 위 물 뿜는 기둥(43)을 더했다. 북서쪽 놀이터에는 조합놀이대(44)와 통나무 시소(45). 자리는 어림.
# 통나무 시소 사진은 숲놀이터 묶음에 들어 있었지만, 뒤에 보이는 붉은 바닥·버섯 갓 놀이대·건물로 보아 북서쪽 놀이터의 것으로 판단했다
TOYS2+=[[40]+[round(v_,1) for v_ in WS(652,339)]+[10],[43]+[round(v_,1) for v_ in WS(664,292)]+[0],[44,-25,346,18],[45,-27.6,357.2,40]]
HANDPOI.append(['park','공중화장실',-2,381.5,7])      # 선생님 사진: '다올근린공원 공중화장실' 건물(물놀이터 서쪽 건물로 봄)
HANDPOI.append(['park','모험놀이터']+list(PX2(510,550))+[7])
# 드론 사진으로 알게 된 것
# 연못은 습지: 물 위에 풀빛을 덧칠하고 작은 섬을 둔다
_pond=[g for g in G['water'] if g.intersects(box(-530,395,-395,495)) and g.area<20000]
# 39.3판(선생님 말씀: "파란색은 물"): 전에는 물 위에 풀빛(습지)을 덧칠했는데, 물로 보이도록 덧칠을 없앴다(작은 섬은 그대로).
# 찻길은 높은 둑 위에 있고 공원은 낮으므로(terrain.json 의 lowlands: daol-park-west), 둑 비탈에 걸치는 물은 잘라 낸다(다리 밑은 그대로 물)
_embk=LineString([(-459.3,436),(-459.6,560)]).buffer(17.5,cap_style=2)
G['water']=[q for g in G['water'] for q in (polys(g.difference(_embk)) if g in _pond else [g])]
_pond=[g for g in G['water'] if g.intersects(box(-530,395,-395,495)) and g.area<20000]
G['isle']+=[q for q in [_af.scale(Point(x_,z_).buffer(3.2),1.8,1).intersection(unary_union(_pond).buffer(-2)) for x_,z_ in [(-497,445),(-432,442),(-450,432)]] if not q.is_empty and q.geom_type=='Polygon']
# 소용돌이 가운데에서 서쪽으로 뻗은 나무 데크 길: 39.1판부터 높은 데크 다리(data/overrides/terrain.json 의 decks: daol-snail-deck)로 바꿨다.
# 전에는 땅에 붙은 납작한 판과 전망대로 그렸다
# 39.1판(선생님이 주신 하늘 사진 4장, 사진은 저장소에 넣지 않음): 달팽이 언덕(terrain.json 의 mounds: daol-snail-hill) 꼭대기의 둥근 모래빛 바닥과 고리 조형물(61),
# 물결 띠 바닥 바깥 가장자리의 색 그림 벽(63), 안쪽 가운데의 둥근 모래 자리. 벽의 길이는 어림.
# 39.2판: 39.1판에서는 이 물결 띠 바닥을 '크루아상 언덕'으로 잘못 알고 땅을 올리고 미끄럼틀 여섯을 놓았다. 선생님이 크루아상 언덕은 모험놀이터라고 알려 주셔서
# 여기의 언덕과 미끄럼틀은 없앴다(언덕은 terrain.json 에서 지움). 색 그림 벽과 둥근 모래 자리는 하늘 사진의 이 자리에서 본 것이라 남겼다
G['sand'].append(Point(-586,461.8).buffer(5.4,10))
TOYS2+=[[61,-586,458.2,0]]
# 39.3판: 낮은 암벽(63)은 물결 띠의 굽은 선(_wl)을 따라 처음부터 끝까지 5m 조각으로 세운다(전에는 바깥 가장자리에 색 그림 벽으로 62%만 세웠다)
_d=2.6
while _d<_wl.length-2:
    _a=_wl.interpolate(_d-2.5);_b=_wl.interpolate(min(_wl.length,_d+2.5));TOYS2+=[[63,round((_a.x+_b.x)/2,1),round((_a.y+_b.y)/2,1),round(math.degrees(math.atan2(-(_b.y-_a.y),_b.x-_a.x)),1)]];_d+=5.05
TOYS2+=[[12,-598.6,503.2,48]]      # 물결 띠 북동 가장자리의 지붕 있는 쉼터(하늘 사진의 회색 지붕. 종류는 어림)
TOYS2+=[[13,-668,472,0],[13,-655,502,0],[13,-640,438,0],[13,-612,414,0],[13,-556,428,0],[13,-600,520,0],[12,-652,424,20],[12,-690,456,0],[12,-600,398,0],
  [13,-325,432,0],[13,-338,446,0],[13,-352,458,0],[13,-312,440,0],
  [14,-22,372,0],[14,-22,380,0],[14,-22,388,0],[14,-10,400,0],[14,0,400,0],[14,10,400,0],[12,-48,306,0],[12,-30,404,0],[12,-38,404,0],[5,-18.5,336,20],[5,-10.8,349.5,-8]]
# 숲놀이터: 나무 집 놀이대, 그네, 서쪽 데크와 정자(예전 드론 사진을 보고 놓은 것).
# 38판(스카이뷰로 확인, docs/v38-survey.md 의 C2): 바닥은 모래·흙색이고 둘레에 밝은 회색 띠가 있다. 전에는 청록색 바닥에 모래색 얼룩으로 그렸는데
# 그것은 모험놀이터의 모습이었던 것으로 보여 고쳤다. 놀이기구 종류는 조사에서도 확실하지 않아 그대로 두었다(더하지도 빼지도 않음)
# 39.5판(선생님 말씀: "숲놀이터는 높이가 너무 높이 있어. 주차장으로 내려오는 경사로 중간에 있는데 그 중간 높이 쯤에 있고 놀이터는 경사져있지 않고 평평해." + 전에 주신 하늘 사진·땅에서 찍은 사진 10장):
# 땅 높이는 terrain.json 의 lowlands: daol-forest-play-level(한 높이 -1.4)과 road_grades: daol-parking-ramp. 모양과 자리는 하늘 사진 한 장의 원근을 풀어 옮긴 것(어림, 3m 안팎은 틀릴 수 있다).
# 북서쪽 끝이 비탈길의 노란 횡단보도로 이어진다. 살구·갈색 토막 띠 길, 가장자리 돌 축대(찻길 쪽), 동쪽·남쪽의 나무 울타리와 긴 의자, 서쪽의 흰 판 데크와 검은 정자, 그 뒤 나무 조각 마당
FP=Polygon(smooth([(91,463.5),(97,461),(114,459.8),(128,460),(140,461),(149,463),(155,467.5),(159,474),(160,481),(158,489),(151,497),(142,502),(131,505),(119.5,505.3),(112.5,501.5),(109.5,495.5),(105,488),(101.5,481.5),(97.5,474),(93.2,468.2)],2))
_fg=FP.buffer(1.1).difference(FP)
G['grass'].append(FP.buffer(13));G['plaza']+=polys(_fg);G['rubber2'].append(FP)
G['plaza'].append(Polygon([(87,450),(95.5,451),(98.5,459.9),(96,461.2),(91.2,463.2),(88.5,461)]))      # 비탈길 횡단보도에서 놀이터로 들어오는 포장
_fchip=Polygon(smooth([(62,454.5),(80,453.5),(85.5,456),(86.5,462),(89,470),(93.5,479),(88,481.5),(90,488),(96,499),(104,508),(100,513),(90,508),(80,496),(68,486),(58,473),(57,461)],2));G['chip']+=polys(_fchip.difference(FP.buffer(1.4)))
SMOUNDS=[[116,466.8,4.6,1.5,0],[109,465.6,2.9,.8,0],[113.8,473.2,3.2,.9,0],[122,468.4,2.7,.75,0],[145.4,471.4,2.3,.6,0],[143.6,468.2,2,.5,0],[150.5,479.6,2.9,.7,0],[153.6,484,2.5,.55,0],[123.5,475.2,4.2,1.6,1]]
_fell=lambda x_,z_,a_,b_,d_=0: _af.rotate(_af.scale(Point(x_,z_).buffer(1,10),a_,b_),d_).intersection(FP.buffer(-.15))
G['rubberY']+=[_fell(m_[0],m_[1],m_[2]+.5,m_[2]+.5) for m_ in SMOUNDS if m_[4]==0]+[_fell(125,487.1,4.7,4.7)]
_fo=[_fell(123.5,475.2,4.7,4.7),_fell(102.2,472.6,3,1.6,35),_fell(115.4,482,1.5,1.1),_fell(119.3,494,1.9,1.4),_fell(149.5,488.6,1.4,1.1),_fell(156.6,488.5,3.2,2,60),_fell(145,499,2.2,1.3,-25),_fell(147.3,464.7,1.4,1)]
G['rubberO']+=_fo;_fs=[_fell(131,467,2.6,1.7),_af.rotate(box(133.6,488.4,143.2,492),-24).intersection(FP)]
G['sand']+=_fs
_fb=LineString(smooth([(134.1,504.6),(133.2,498),(131.5,493.5),(130.3,489.3),(132.9,485.8),(136.9,482),(138.5,478.6),(139,474.7),(138,471.5),(138,468),(138.8,463.5),(139.8,460.6)],2)[:-1])
_d=0;_i=0
while _d<_fb.length-.5:
    _e=min(_fb.length,_d+4.6);G['play' if _i%2==0 else 'clay']+=polys(_subl(_fb,_d,_e).buffer(1.15,cap_style=2).intersection(FP).difference(unary_union(_fo+_fs+G['rubberY'][-9:])));_d=_e;_i+=1
# 비탈길의 놀이터 맞은편(북쪽) 넓은 인도와 노란 횡단보도(하늘 사진·땅에서 찍은 사진). 가로수와 보안등이 인도를 따라 줄지어 선다(칸 사이는 어림)
_rmp=LineString([(198,386),(194,400),(175,442),(166,453),(154,455),(120,451),(90,447.6),(78,446.2),(59,444),(46,441),(40,434)])
_rwk=_subl(_rmp,26,_rmp.length-6)
_rsw=_rwk.buffer(6.6,cap_style=2,single_sided=True).difference(_rwk.buffer(3.3,cap_style=2))
G['plaza']+=polys(_rsw)
RAMPX=[[(89.2+k_*.95,444.7+k_*.11),(88.7+k_*.95,450.5+k_*.11)] for k_ in range(6)]
def _rmpn(q_,o_=7.3):      # 비탈길에서 인도 바깥쪽(북쪽·동쪽)으로 나가는 방향
    d_=_rwk.project(q_);a_,b_=_rwk.interpolate(max(0,d_-1)),_rwk.interpolate(min(_rwk.length,d_+1));l_=math.hypot(b_.x-a_.x,b_.y-a_.y);return (-(b_.y-a_.y)/l_*o_,(b_.x-a_.x)/l_*o_)
RAMPT=[_rwk.interpolate(d_) for d_ in range(6,int(_rwk.length)-4,11)]
EXTRA['swalls']=[[107,456.9,121,457.6,1.1],[121,457.6,135,458,1.3],[135,458,147.5,459.6,1.3],[147.5,459.6,154.5,463.2,1.1]]
# 39.3판(선생님 말씀: "119 맞은편쪽에는 인라인 연습장(파린색 초록색 모습)" + 하늘에서 찍은 사진 2장, 눈으로만 봄): 신리천 공원의 인라인 연습장.
# 둑 아래 낮은 땅에 긴 둥근 파란 트랙과 초록 안쪽 바닥, 둘레는 밝은 회색 포장, 길 쪽(북쪽) 가장자리에 흰 천막 줄. 가운데 자리·크기(60 x 28m)·방향은 사진과 둘레 길의 모양으로 맞춘 어림
_ru=(math.cos(math.radians(8)),math.sin(math.radians(8)));_rc=(-1896,-88)
_rax=LineString([(_rc[0]-_ru[0]*16,_rc[1]-_ru[1]*16),(_rc[0]+_ru[0]*16,_rc[1]+_ru[1]*16)])
_rt=[(_rc[0]+_ru[0]*s_+_ru[1]*18.6,_rc[1]+_ru[1]*s_-_ru[0]*18.6) for s_ in (-17,-5.5,-4.5,7)]
G['plaza']+=polys(unary_union([_rax.buffer(14+4.6,8),LineString([_rt[0],_rt[3]]).buffer(4.2,cap_style=2)]))
G['rubberD']+=polys(_rax.buffer(14,10));G['rubberG']+=polys(_rax.buffer(8.2,10))
EXTRA['canopy']+=[[round(v,1) for v in _rt[0]+_rt[1]],[round(v,1) for v in _rt[2]+_rt[3]]]
HANDPOI.append(['park','인라인 연습장',_rc[0],_rc[1],7])
_NOLAP.append(_rax.buffer(26))
# 39.4판 wangbae-sports (선생님이 주신 하늘 사진 화면 여러 장, 눈으로만 봄. 말씀: "왕배산 체육공원 모습.", "그 옆에 왕배산 테니스장 축구장 배드민턴장은 그 옆에 상가와 같은 높이에 있고 테니스장은 밑에 있어.",
# "테니스 장 옆으로 주차장과 농구장 게이트볼장이 있어. 모두 다 아래쪽에 있어."): 축구장(붉은 트랙, 초록 바닥, 흰 선)·배드민턴장은 높은 땅 그대로,
# 테니스장 여덟 면·주차장·농구장 두 면·게이트볼장은 개울 옆 낮은 땅에. 축구장의 테두리와 주차장 테두리는 지도 자료의 것, 나머지 자리와 크기는 사진으로 어림.
# 바닥 선은 EXTRA['glines'] = [색 번호(0 흰색, 1 노랑), 폭, [x, z, ...]], 세운 물건은 EXTRA['sport'] = [종류, x, z, 도, ...], 세워 둔 차는 EXTRA['parked'] = [x, z, 도, 차 종류, 색]
def _rot(c,deg):
    u=(math.cos(math.radians(deg)),math.sin(math.radians(deg)));v=(-u[1],u[0])
    return lambda a,d:(c[0]+u[0]*a+v[0]*d,c[1]+u[1]*a+v[1]*d)
def _rect(P,a0,a1,d0,d1): return Polygon([P(a0,d0),P(a1,d0),P(a1,d1),P(a0,d1)])
GLN=[[1,.5,[round(v_,2) for q_ in l_ for v_ in q_]] for l_ in RAMPX];SPORT=[];PARKED=[]
def _ln(P,pts,w=.12,ci=0): GLN.append([ci,w,[round(v,2) for a,d in pts for v in P(a,d)]])
def _bx(P,a0,a1,d0,d1,w=.12,ci=0): _ln(P,[(a0,d0),(a1,d0),(a1,d1),(a0,d1),(a0,d0)],w,ci)
def _arc(P,ca,cd,r,t0,t1,w=.12,ci=0,n=14): _ln(P,[(ca+r*math.cos(math.radians(t0+(t1-t0)*i/n)),cd+r*math.sin(math.radians(t0+(t1-t0)*i/n))) for i in range(n+1)],w,ci)
def _sp(P,k,a,d,deg,*more): x_,z_=P(a,d);SPORT.append([k,round(x_,2),round(z_,2),deg]+list(more))
_YSP=_sp;_YDR=(_rot,_rect,_ln,_bx,_arc)      # 39.5판: 아래에서 같은 이름을 다른 뜻으로 다시 쓰는 곳이 있어, yards 대목이 쓸 것을 따로 잡아 둔다
def _fence(P,a0,a1,d0,d1,h=3,gaps=()):
    c=[(a0,d0),(a1,d0),(a1,d1),(a0,d1),(a0,d0)]
    for i in range(4):
        if i in gaps: continue
        p_,q_=P(*c[i]),P(*c[i+1]);SPORT.append([4,round(p_[0],2),round(p_[1],2),0,round(q_[0],2),round(q_[1],2),h])
def _cars(P,slots,deg,seed):
    import random as _r;R_=_r.Random(seed)
    for a,d,flip in slots:
        x_,z_=P(a,d);PARKED.append([round(x_,2),round(z_,2),deg+(180 if flip else 0)+90,R_.randrange(5),R_.randrange(7)])
# --- 테니스장: 초록 바닥 위에 파란 코트 여덟 면(두 줄 x 네 면), 흰 선, 그물, 둘레 울타리(보기만, 지나갈 수 있다)
_TD=7;_TP=_rot((-1108,368.5),_TD)      # 39.5판(선생님 말씀: "테니스장은 평지여야 하는데 경사진 곳이 있어."): 땅은 terrain.json 의 wangbae-tennis-low 에서 테두리 바깥까지 한 높이로 맞췄다. 북쪽 길 비탈 자리를 내려고 남북 폭을 80m 에서 74m 로 줄였다(코트 크기는 그대로)
G['rubberG'].append(_rect(_TP,-38,38,-37,37))
for _a in(-28.5,-9.5,9.5,28.5):
    for _d in(-20,20):
        _C=_rot(_TP(_a,_d),_TD);G['courtB'].append(_rect(_C,-8.2,8.2,-16.2,16.2))
        _bx(_C,-5.485,5.485,-11.885,11.885);_ln(_C,[(-4.115,-11.885),(-4.115,11.885)]);_ln(_C,[(4.115,-11.885),(4.115,11.885)]);_ln(_C,[(-4.115,-6.4),(4.115,-6.4)]);_ln(_C,[(-4.115,6.4),(4.115,6.4)]);_ln(_C,[(0,-6.4),(0,6.4)])
        _sp(_C,0,0,0,_TD)
_fence(_TP,-38.3,38.3,-37.3,37.3,3,gaps=(1,))
HANDPOI.append(['park','왕배산 테니스장']+[round(v,1) for v in _TP(0,0)]+[7]);_NOLAP.append(_rect(_TP,-42,42,-41,41))
_HP=_rot((-1050,395.5),_TD);G['plaza'].append(_rect(_HP,-15,14,-13,11))
# --- 주차장(신리천7교 동쪽, 테두리는 지도 자료): 주차 칸 세 줄(가운데는 두 줄이 맞붙음)과 세워 둔 차
_PP=_rot((-968.15,402.1),7.8)
for _d0,_d1 in((-16.2,-11.2),(-5,0),(0,5),(11.2,16.2)):
    for _i in range(24): _ln(_PP,[(-29+_i*2.5,_d0),(-29+_i*2.5,_d1)],.12)
_ln(_PP,[(-29,0),(28.5,0)],.12);_ln(_PP,[(-29,-16.2),(28.5,-16.2)],.12);_ln(_PP,[(-29,16.2),(28.5,16.2)],.12)
_cars(_PP,[(-29+2.5*i+1.25,-13.7,0) for i in(1,2,5,9,10,14,19,21)]+[(-29+2.5*i+1.25,-2.5,1) for i in(0,3,4,8,13,17)]+[(-29+2.5*i+1.25,2.5,0) for i in(2,6,7,12,20)]+[(-29+2.5*i+1.25,13.7,1) for i in(1,5,6,11,15,16,22)],7.8,7)
HANDPOI.append(['park','주차장',-968,402,7])
# --- 농구장 두 면: 초록 바닥, 흰 선, 파란 골밑, 골대
_BD=2;_BP=_rot((-909,417.3),_BD);G['rubberG'].append(_rect(_BP,-21,21,-17,17))
for _a in(-10,10):
    _C=_rot(_BP(_a,0),_BD);_bx(_C,-7.5,7.5,-14,14);_ln(_C,[(-7.5,0),(7.5,0)]);_arc(_C,0,0,1.8,0,360,n=20)
    for _s in(-1,1):
        G['courtB'].append(_rect(_C,-2.45,2.45,_s*14,_s*8.2));_bx(_C,-2.45,2.45,_s*14,_s*8.2);_arc(_C,0,_s*8.2,1.8,0 if _s<0 else 180,180 if _s<0 else 360)
        _arc(_C,0,_s*12.4,6.6,20 if _s<0 else 200,160 if _s<0 else 340,n=18);_sp(_C,2,0,_s*13.2,_BD,-_s)
_fence(_BP,-21.3,21.3,-17.3,17.3,3,gaps=(2,))
HANDPOI.append(['park','농구장']+[round(v,1) for v in _BP(0,0)]+[7]);_NOLAP.append(_rect(_BP,-24,24,-20,20))
_GP=_rot((-875.5,420.5),_BD);G['plaza'].append(_rect(_GP,-15.5,15.5,-17.5,16));HANDPOI.append(['park','게이트볼장']+[round(v,1) for v in _GP(0,0)]+[7])
# --- 왕배산 체육공원(높은 땅): 지도 자료의 긴 둥근 테두리 = 붉은 트랙의 바깥 선, 네모 = 축구장
_wp=[p for p in G['pitch'] if box(-1340,285,-1190,380).contains(p.centroid)];G['pitch']=[p for p in G['pitch'] if p not in _wp]
if _wp:
    _wp.sort(key=lambda p:-p.area);_tr=_wp[0];_fr=(_wp[1] if len(_wp)>1 else _tr.buffer(-18)).minimum_rotated_rectangle;_rc_=list(_fr.exterior.coords)
    _e=sorted([(math.hypot(_rc_[i+1][0]-_rc_[i][0],_rc_[i+1][1]-_rc_[i][1]),_rc_[i],_rc_[i+1]) for i in range(2)],key=lambda q:-q[0])
    _FD=math.degrees(math.atan2(_e[0][2][1]-_e[0][1][1],_e[0][2][0]-_e[0][1][0]))
    if _FD>90: _FD-=180
    if _FD<-90: _FD+=180
    _hl,_hw=_e[0][0]/2,_e[1][0]/2;_FP=_rot((_fr.centroid.x,_fr.centroid.y),_FD)
    _in=_tr.buffer(-7.2);G['rubberR']+=polys(_tr.difference(_in));_ht=_rect(_FP,-_hl-1.2,_hl+1.2,-60,60);G['turf']+=polys(_in.intersection(_ht));G['turfD']+=polys(_in.difference(_ht))      # 45판: 골대 뒤(트랙 안쪽 두 반달)는 잔디. 전에는 동쪽 반달을 하늘 사진대로 모래로 두었는데, 선생님 말씀("뒤에 흙도 잔디로 바꿔줘")으로 바꿈
    for _o in(-1.3,-2.6,-3.9,-5.2,-6.5):
        for _q in polys(_tr.buffer(_o)): GLN.append([0,.09,[round(v,2) for c_ in _q.exterior.coords for v in c_]])
    _bx(_FP,-_hl,_hl,-_hw,_hw,.14);_ln(_FP,[(0,-_hw),(0,_hw)],.14);_arc(_FP,0,0,9.15,0,360,.14,n=28)
    for _s in(-1,1):
        _bx(_FP,_s*_hl,_s*(_hl-16.5),-20.15,20.15,.14);_bx(_FP,_s*_hl,_s*(_hl-5.5),-9.15,9.15,.14);_arc(_FP,_s*(_hl-11),0,9.15,-53 if _s<0 else 127,53 if _s<0 else 233,.14)
        _sp(_FP,1,_s*_hl,0,_FD,_s)
    EXTRA['canopy'].append([round(v,1) for v in _FP(-9,-_hw-10)+_FP(9,-_hw-10)])
    _sp(_FP,6,-12,_hw+11.5,_FD,16)
    HANDPOI.append(['park','축구장']+[round(v,1) for v in _FP(0,0)]+[7]);_NOLAP.append(_tr.buffer(6))
    # 배드민턴장(북서쪽): 초록 바닥에 두 면
    _MP=_rot(_FP(-_hl-47,-19.5),_FD);G['rubberG'].append(_rect(_MP,-11,11,-10,10))
    for _a in(-5,5):
        _C=_rot(_MP(_a,0),_FD);_bx(_C,-3.05,3.05,-6.7,6.7,.08);_ln(_C,[(-3.05,-1.98),(3.05,-1.98)],.08);_ln(_C,[(-3.05,1.98),(3.05,1.98)],.08);_ln(_C,[(0,-6.7),(0,-1.98)],.08);_ln(_C,[(0,1.98),(0,6.7)],.08);_sp(_C,3,0,0,_FD)
    HANDPOI.append(['park','배드민턴장']+[round(v,1) for v in _MP(0,0)]+[7])
    print('  왕배산 체육공원: 트랙',round(_tr.area),'축구장',round(_hl*2,1),'x',round(_hw*2,1),'기울기',round(_FD,1))
# 40판 ballpark (선생님이 주신 하늘 사진 화면, 눈으로만 봄. 말씀: "테니스장 건너편에 야구장"): 개울 남쪽 물가 산책길 바로 아래의 야구장. 테두리(붉은 흙의 바깥 선)는 지도 자료,
# 그 안의 잔디·흙·흰 선, 둘레의 알록달록한 포장 길, 쉼터·더그아웃의 자리와 크기는 사진으로 어림. 땅은 terrain.json 의 sinri-ballpark-low, 데크는 decks 의 ballpark-deck
def _bbT(zx,zz): return (-1155.2+(zx-300)*.0833,456.4+(zz-310)*.0827)
_bbp=[p for p in G['pitch'] if box(-1175,450,-1090,532).contains(p.centroid)]
if _bbp:
    _BB=max(_bbp,key=lambda p:p.area);G['pitch']=[p for p in G['pitch'] if p not in _bbp]
    _pt=lambda L:Polygon([_bbT(*q) for q in L]).buffer(0)
    _out=_pt([(342,378),(430,380),(540,403),(650,455),(760,535),(850,640),(912,760),(943,870),(948,1000),(934,1112),(572,1078),(592,1040),(611,980),(611,900),(572,812),(500,745),(400,716),(300,734)])      # 바깥 잔디
    _inn=_pt([(287,850),(462,850),(478,862),(486,900),(481,1050),(470,1058),(300,1046),(262,1010),(273,930)]);_mo=Point(_bbT(383,948)).buffer(2.1,8);_hm=Point(_bbT(255,1048)).buffer(3.8,8)
    _gr=unary_union([_out,_inn]).difference(_mo).difference(_hm);G['turf']+=polys(_gr);G['clay']+=polys(_BB.difference(_gr).difference(_mo).difference(_hm));G['chip']+=polys(_mo)+polys(_hm.intersection(_BB))
    _I=lambda a,d:(a,d)
    _ln(_I,[_bbT(255,1048),_bbT(345,332)],.14);_ln(_I,[_bbT(255,1048),_bbT(978,1122)],.14)
    for _q in ((478,1056),(470,852),(286,850)): _x,_z=_bbT(*_q);_bx(_rot((_x,_z),4),-.32,.32,-.32,.32,.3)      # 세 베이스
    for _s in(-1,1): _x,_z=_bbT(255+_s*17,1046);_bx(_rot((_x,_z),6),-.62,.62,-.95,.95,.1)      # 타자 자리
    for _q in ((236,848,0),(440,1106,90)): _x,_z=_bbT(_q[0],_q[1]);_ln(_rot((_x,_z),_q[2]+4),[(-.5,-1.9),(.7,-1.9),(.7,1.9),(-.5,1.9)],.1)      # 주루 코치 자리
    # 둘레의 포장 길: 흰·회색·살구색 블록이 번갈아
    _bd=_pt([(300,250),(440,257),(560,283),(700,343),(800,420),(870,500),(950,600),(1020,740),(1055,900),(1050,1050),(1020,1200),(620,1212),(210,1217),(130,1160),(88,1080),(88,960),(112,860),(160,740),(196,650),(196,560),(250,300)]).difference(_BB.buffer(.05))
    _nw=_pt([(90,250),(302,250),(298,320),(238,600),(196,655),(112,642),(150,420),(66,412),(78,320)]).difference(_BB.buffer(.05)).union(_pt([(255,170),(285,170),(285,255),(255,255)]));_ct=_pt([(812,232),(898,232),(882,480),(868,500),(800,420),(785,390),(812,330)])
    _cx,_cz=_bbT(480,760);_ring=unary_union([_bd,_nw,_ct]);_sec={0:[],1:[],2:[]}
    for _i in range(72):
        _a0,_a1=math.radians(_i*5),math.radians(_i*5+5);_w=Polygon([(_cx,_cz),(_cx+90*math.cos(_a0),_cz+90*math.sin(_a0)),(_cx+90*math.cos(_a1),_cz+90*math.sin(_a1))]);_sec[(0,1,0,2,1,0,2)[_i%7]].append(_ring.intersection(_w))
    G['plaza']+=polys(_ring);G['paveD']+=polys(unary_union(_sec[1]).buffer(.01));G['pave']+=polys(unary_union(_sec[2]).buffer(.01))
    G['paveD']+=polys(LineString([_bbT(890,350),_bbT(1000,356),_bbT(1180,362),_bbT(1330,318),_bbT(1440,268)]).buffer(1.2))
    for _q in ((0,150,214,196),(332,196,560,246),(560,214,790,268),(990,290,1170,325)): G['chip'].append(box(*_bbT(_q[0],_q[1]+(_q[0]*.0 if _q[0]<900 else 0)),*_bbT(_q[2],_q[3])))
    # 세운 물건: 9 공 막이 그물(기둥 높이), 10 더그아웃·기록실(폭, 깊이, 지붕 색 번호), 흰 막 그늘막은 EXTRA['canopy']
    _co=[(x,z) for x,z in _BB.exterior.coords]
    for _i in range(len(_co)-1):
        if math.dist(_co[_i],_co[_i+1])<.4: continue
        SPORT.append([9,round(_co[_i][0],2),round(_co[_i][1],2),0,round(_co[_i+1][0],2),round(_co[_i+1][1],2),12 if min(_co[_i][1],_co[_i+1][1])>505 or max(_co[_i][0],_co[_i+1][0])<-1150 else 8])
    for _q in ((132,1000,97,6.4,2.4,0),(272,1190,4,6.2,2.2,0),(163,1118,52,6.2,2.6,1),(115,383,8,7.6,2.8,0),(973,366,6,4.2,5.2,2)): _x,_z=_bbT(_q[0],_q[1]);SPORT.append([10,round(_x,2),round(_z,2),_q[2],_q[3],_q[4],_q[5]])
    EXTRA['canopy'].append([round(v,1) for v in _bbT(196,462)+_bbT(160,612)]+[5])
    HANDPOI.append(['park','야구장']+[round(v,1) for v in _bbT(470,900)]+[7]);_NOLAP.append(unary_union([_BB,_ring]).buffer(3))
    print('  야구장: 잔디',round(_gr.area),'흙',round(_BB.area-_gr.area),'둘레 포장',round(_ring.area))
# 39.4판 daol-parking (선생님 말씀: "주차장처럼 그려주고 차도 몇대 세워놓아주고."): 다올공원 주차장에 주차 칸 선과 세워 둔 차. 안쪽 찻길(지도 자료)을 따라 칸을 놓는다. 칸의 수와 자리는 어림
def _stalls(o,e,rows,seed,skip=()):
    import random as _r;R_=_r.Random(seed);deg=math.degrees(math.atan2(e[1]-o[1],e[0]-o[0]));P=_rot(o,deg);Ln=math.hypot(e[0]-o[0],e[1]-o[1])
    for a0,a1,d0,d1,flip,p in rows:
        n=int((min(a1,Ln)-a0)/2.5);run=[]
        for i in range(n+1):
            a=a0+i*2.5;ok=not any(LineString(s).distance(Point(P(a,(d0+d1)/2)))<4.2 for s in skip)
            if ok: _ln(P,[(a,d0),(a,d1)],.12)
            if ok and i<n and not any(LineString(s).distance(Point(P(a+1.25,(d0+d1)/2)))<4.4 for s in skip):
                run.append(a)
                if R_.random()<p: x_,z_=P(a+1.25,(d0+d1)/2);PARKED.append([round(x_,2),round(z_,2),round(deg+(180 if flip else 0)+90,1),R_.randrange(5),R_.randrange(7)])
        if run: _ln(P,[(run[0],d1 if abs(d1)>abs(d0) else d0),(run[-1]+2.5,d1 if abs(d1)>abs(d0) else d0)],.12)
_sk=[[(108,437),(103,400)],[(145,396),(149,432)]]
_stalls((37,408),(145,396),[(3,106,-8,-3,0,.34),(3,106,4,9,1,.3)],11,_sk)
_stalls((46,426),(147,414),[(3,100,-9,-4,0,.3),(8,50,3,8,1,.36),(63,100,4,9,1,.3)],12,_sk)
_stalls((108,437),(149,432),[(3,38,-9,-4,0,.36)],13,_sk)
_stalls((145,396),(149,432),[(3,33,-8,-3,0,.4)],14)
HANDPOI.append(['park','다올공원 주차장',95,416,7])
# 39.4판 changui-barrier (선생님이 주신 로드뷰 화면: 창의고와 큰길 사이에 파란·청록 띠가 있는 높은 방음벽). 학교 터의 동쪽 테두리(지도 자료)에서 2m 안쪽을 따라 세운다. 길이와 높이는 어림
SPORT.append([7,-1580.3,205.0,0,-1600.6,290.1,4.6])
# 39.5판 mokdong-barrier (선생님이 주신 로드뷰 화면·하늘 사진: 동탄목동이음터와 큰길 사이의 방음벽, 파란·청록 띠). 학교 터의 서쪽 테두리(지도 자료)를 따라 세운다. 길이와 높이는 어림
SPORT.append([7,-1387.4,-833.0,0,-1359.0,-729.5,5.5])
# 39.4판 apt-yards (선생님이 주신 하늘 사진: "파크아너스 위성 사진 모습" 3장, "A54 행복주택 아파트 모습." 1장, "LH 38단지 아파트 모습" 4장. 눈으로만 봄).
# 단지 안마당의 바닥(잔디 운동장, 놀이터 고무 바닥, 주차장과 주차 칸)만 그린다. 놀이기구는 사진으로 모양을 알 수 없어 만들지 않았다. 자리와 크기는 모두 어림(동 번호 글자의 자리로 맞춤, ±10m)
def _oval(cx,cz,rx,rz,deg=0,n=20):
    P_=_rot((cx,cz),deg);return Polygon([P_(rx*math.cos(2*math.pi*i/n),rz*math.sin(2*math.pi*i/n)) for i in range(n)])
# 39.5판: 파크아너스의 마당은 data/overrides/yards.json 의 parkhonors 로 옮겼다
# 39.5판: A54 행복주택(3871~3883동)과 LH 38단지(3801~3806동)의 마당은 data/overrides/yards.json 의 lh38-happy, lh38-a53 으로 옮겼다
# 39.4판 parklix-yards (선생님이 주신 조감도 4장: A51-1, A51-2, A52, A55 블록. 말씀 "단지내 구성을 조감도 보고 비슷하게 만들어줘."). 조감도는 비스듬히 내려다본 그림이라 자리를 정확히 알 수 없다.
# 지도 자료의 동 사이 빈 마당에, 조감도에서 본 것(가운데 마당의 물놀이 마당·잔디 계단·운동장·놀이터)을 바닥으로만 그린다. 자리·크기·모양은 모두 어림이고 놀이기구는 만들지 않았다
def _terr(P,n,w,d,gap=1.3):
    G['plaza'].append(_rect(P,-w/2-1.5,w/2+1.5,-1.5,n*(d+gap)+.2))
    for i in range(n): G['turf'].append(_rect(P,-w/2,w/2,i*(d+gap),i*(d+gap)+d))
def _pool(cx,cz,rx,rz,deg=0):
    G['plaza'].append(_oval(cx,cz,rx+2.2,rz+2.2,deg));G['courtB'].append(_oval(cx,cz,rx,rz,deg));G['plaza'].append(_oval(cx+rx*.25,cz-rz*.1,rx*.28,rz*.3,deg))
def _court(cx,cz,deg,hw=7.5,hl=12):
    P=_rot((cx,cz),deg);G['plaza'].append(_rect(P,-hw-1.5,hw+1.5,-hl-1.5,hl+1.5));G['rubberG'].append(_rect(P,-hw,hw,-hl,hl));_bx(P,-hw+.6,hw-.6,-hl+.6,hl-.6);_ln(P,[(-hw+.6,0),(hw-.6,0)]);_arc(P,0,0,1.8,0,360,n=18)
# 39.5판: 네 블록의 바닥은 data/overrides/yards.json 과 아래 'yards' 대목으로 옮겼다(선생님 말씀: "수정된게 거의 없어. 단지내 시설 및 길 같은 걸 비슷하게 해달라는거였는데")
# 40판 mokdong-inner (선생님 말씀: "지도에 나온 상가 안쪽 모습이야. 파란길을 따라서 찍은 모습이야. 주차장도 만들어주고 안쪽 상가 모습도 수정해줘" + 하늘 사진 1장, 지도 화면 2장, 로드뷰 화면 14장, 눈으로만 봄):
# 목동 상가 블록의 안쪽 바닥(풀밭이던 자리를 포장으로)과 공영주차장. 자리틀 _MI(a 동쪽, d 남쪽)의 가운데는 주차장 가운데다. 칸의 줄 수와 자리는 하늘 사진에서 센 것, 크기는 어림(칸 너비 2.45m)
# 세운 물건: 11 전기차 충전기, 12 둥근 지붕 자전거 보관대, 13 들머리 차단기, 14 말뚝 줄(초록·노랑), 15 주황 탄력봉 줄, 16 높은 가로등
_IDG=13.7;_MI=_rot((-1364.5,-114.5),_IDG);_MIB=[];_MIF=[]
def _mokdong_inner():
    P=_MI;park=Polygon([P(*q) for q in [(-26.9,-16.5),(-20.5,-23),(25.6,-22.6),(25.8,16.7),(-21.2,16.7),(-26.9,10.4)]]);inn=Polygon([P(*q) for q in [(-25,-15.6),(-18.4,-19.3),(24,-19.3),(24,14.1),(-21.6,14.1),(-25,10.4)]])
    blk=Polygon([(-1452,-150),(-1441,-172),(-1236,-121),(-1238,-95),(-1258,-21),(-1300,-26),(-1424,-57),(-1452,-66)])
    _MIB.append(blk);G['pave']+=polys(blk.difference(park));G['lawn']+=polys(park.difference(inn));_evq=_rot(P(0,0),_IDG+90);_ps=[_rect(P,-5.1+i*3.3,-1.9+i*3.3,8.8,13.8) for i in range(3)]+[_rect(_evq,-11.4+i*2.45,-11.6+(i+1)*2.45,20,24.8) for i in(5,6,7)];G['asph']+=polys(inn.difference(unary_union(_ps)))      # 색칠한 칸은 아스팔트보다 먼저 그려지므로 그 자리를 비운다
    G['paveD']+=[_rect(P,-55,-36.2,11.6,24),_rect(P,72.2,90,11.4,31)]      # 지하주차장 들머리 앞마당
    G['asph'].append(_rect(P,-15.8,-8.4,13.9,17));SL=2.45;_np0=len(PARKED)
    # 주차 칸: (첫 칸 a, 칸 수, d0, d1, 비운 칸, 뒤집기)
    for i_,(a0,n,d0,d1,free,fl) in enumerate([(-17.5,16,-19,-14,(14,15),0),(-13.5,11,-7.6,-2.6,(2,),1),(-13.5,11,-2.6,2.4,(5,),0),(4.75,6,8.8,13.8,(0,),1),(-21.3,2,8.8,13.8,(),1),(-7.6,1,8.8,13.8,(),1)]):
        for i in range(n+1): _ln(P,[(a0+i*SL,d0),(a0+i*SL,d1)],.11)
        if i_ in(1,2): _ln(P,[(a0,-2.6),(a0+n*SL,-2.6)],.11)
        else: _ln(P,[(a0,d0 if d0<0 else d1),(a0+n*SL,d0 if d0<0 else d1)],.11)
        _cars(P,[(a0+(i+.5)*SL,(d0+d1)/2,fl) for i in range(n) if i not in free],_IDG,40+i_)
    Q=_rot(P(0,0),_IDG+90)      # 서쪽·동쪽 줄(칸이 옆으로 눕는다): Q(a,d) = P(-d,a)
    for i_,(d0,d1,free,fl) in enumerate([(19.9,24.9,(4,5,7),0),(-23.6,-18.6,(3,6),1)]):
        for i in range(9): _ln(Q,[(-11.5+i*SL,d0),(-11.5+i*SL,d1)],.11)
        _ln(Q,[(-11.5,24.9 if d0>0 else -23.6),(-11.5+8*SL,24.9 if d0>0 else -23.6)],.11)
        _cars(Q,[(-11.5+(i+.5)*SL,(d0+d1)/2,fl) for i in range(8) if i not in free],_IDG+90,50+i_)
    import random as _r;_rc=_r.Random(5)      # 하늘 사진처럼 흰색·검정·회색 차가 대부분
    for q in PARKED[_np0:]: q[4]=_rc.choice([0,0,0,1,2,2,2,3,3,6,0,4,5]);q[3]=_rc.choice([0,1,2,0,1,2,4,3])
    for i in(5,6,7): G['rubberG'].append(_rect(Q,-11.4+i*SL,-11.6+(i+1)*SL,20,24.8))      # 초록 전기차 칸
    for i in range(3):      # 파란 장애인 칸
        a=-5.15+i*3.3;G['courtB'].append(_rect(P,a+.05,a+3.25,8.8,13.8));_bx(P,a,a+3.3,8.8,13.8,.13);_arc(P,a+1.65,11.6,.75,0,360,.14,n=12);_ln(P,[(a+1.65,10.1),(a+1.65,11.4)],.16)
    _ln(P,[(-15.8,13.9),(-8.4,13.9)],.18);_ln(P,[(-12.1,9.5),(-12.1,13.4)],.14,1);_ln(P,[(-15.6,-13.2),(-15.6,6.4),(-13.2,8.4)],.14,1)
    def arrow(R,a,d): _ln(R,[(a-1.1,d),(a+.6,d)],.16);_ln(R,[(a+.2,d-.45),(a+1.1,d),(a+.2,d+.45)],.16)
    arrow(P,-6,-10.8);arrow(P,8,-10.8);arrow(_rot(P(0,0),_IDG+90),-4,-16.2);arrow(_rot(P(0,0),_IDG+180),-6,-5.4)
    # 둘레의 낮은 검은 울타리(들머리와 북서쪽 모퉁이의 걷는 문은 틔운다)
    c=[P(*q) for q in [(-16.4,16.5),(-21.1,16.5),(-26.7,10.3),(-26.7,-16.4),(-24.6,-18.6)]];_MIF.append(c);_MIF.append([P(*q) for q in [(-22.5,-20.8),(-20.4,-22.8),(25.4,-22.4),(25.6,16.5),(-7.8,16.5)]])
    _sp(P,11,-25.4,1.9,0,0);_sp(P,11,-25.4,6.9,0,1);_sp(P,12,-23.1,12.1,_IDG+48,5.2);_sp(P,13,-12.1,14.6,_IDG,3.4)
    for a,d in((-26,-4),(1,-21.4),(24.8,-2),(8,15.4),(-24.4,12.6)): _sp(P,16,a,d,_IDG)
    def row(k,pts,st):
        l=LineString([P(*q) for q in pts])
        for i in range(int(l.length/st)+1): q=l.interpolate(min(l.length,i*st));SPORT.append([k,round(q.x,2),round(q.y,2),0])
    # 말뚝: 횡단보도 모퉁이. 탄력봉: 서쪽·남쪽 길의 가장자리
    for t in([(-36.5,-23.5),(-37.4,-26.2)],[(-28.9,-24.6),(-27.6,-26)],[(-36.6,9.6),(-36.6,11.2)],[(-36.6,24.2),(-36.6,25.8)],[(61,-23.6),(60,-25.2)],[(69,-23.6),(70,-25.2)],[(72,10),(71.9,11.4)],[(71.9,30.6),(71.8,32)]): row(14,t,1.5)
    row(15,[(-29.6,-17),(-29.6,14)],3.4);row(15,[(-36.3,-12),(-36.3,9)],3.5);row(15,[(-29.4,17.5),(-27.6,19.2),(-25,19.7),(-18,19.7)],2.6)
    import random as _r;R_=_r.Random(11);sh=[]      # 울타리 안쪽 풀 띠의 낮은 나무
    for p,q,st in(((-19,-21.2),(24.5,-20.9),1.25),((-25.9,-14.6),(-25.9,-1),1.5),((25,-19),(25,13),1.7),((-7,15.4),(23.5,15.4),1.9)):
        n=int(math.dist(p,q)/st)
        for i in range(n+1):
            t=i/n;x,z=P(p[0]+(q[0]-p[0])*t+R_.uniform(-.3,.3),p[1]+(q[1]-p[1])*t+R_.uniform(-.35,.35));sh.append((x,z,R_.uniform(.7,1.15)))
    import base64 as b6,struct as st_
    bx,bz=math.floor(min(q[0] for q in sh)),math.floor(min(q[1] for q in sh));EXTRA.setdefault('yshrubs',[]).append([bx,bz,b6.b64encode(b''.join(st_.pack('<HHB',round((x-bx)*10),round((z-bz)*10),round(s_*10)) for x,z,s_ in sh)).decode()])
    HANDPOI.append(['park','목동 공영주차장']+[round(q,1) for q in P(0,-1)]+[7]);print('  목동 상가 안쪽: 포장',round(blk.difference(park).area),'주차장',round(park.area),'관목',len(sh))
_mokdong_inner()
EXTRA['glines']=GLN;EXTRA['sport']=SPORT;EXTRA['parked']=PARKED
# 39.3판(선생님 말씀: "경사놀이공간의 모습이야. 신리천 공원이 아래쪽에 있으니 그 경사를 이용해 놀이터가 있어", "하늘색의 물놀이터처럼 되어 있는 곳이 평소엔 물이 없고 이런 식이야"
# + 하늘 사진 화면, 안내판 그림, 사진 4장, 눈으로만 봄): 신리천 공원 동쪽 끝(동탄순환대로 옆 비탈 아래)의 참여형 어린이놀이터.
# 비탈(큰길 옆 인도에서 3.4m 내려가는 둑)에 인조 잔디 바닥을 깔고 통 미끄럼틀·물결 벽 계단·미끄럼틀을 붙였다. 비탈 위 가장자리는 세로 널 울타리.
# 그 서쪽에 강낭콩 모양 돌 마당(물놀이 마당. 평소에는 물이 없다)과 파란 그늘막, 북쪽 비탈에 구불구불한 모래빛 길과 붉은 굽은 길(유아숲놀이공간).
# 자리는 화장실 건물과 큰길을 기준으로 하늘 사진에서 옮긴 어림(3~5m 는 틀릴 수 있다). 안내판의 미로놀이공간은 사진이 없어 만들지 않았다
# 40.1판(선생님 말씀 "경사 놀이 공간도 좀 다시 꾸며줘." + 사진 5장, 눈으로만 봄): 놀이기구를 다시 만들었다(js/playsets.js 88~92). 바닥은 초록 인조 잔디(비탈은 짙은 초록과 밝은 초록 조각),
# 통 미끄럼틀 끝의 붉은 테 두른 노란 동그라미, 왼쪽 망루 밑의 노란 바닥과 하늘색 고리, 오른쪽 비탈의 노란 띠. 벽의 캐릭터 그림은 옮기지 않았다. 자리와 크기는 어림
_sx=lambda z_: -1537-(z_-60)*.3      # 비탈 위 가장자리 선(큰길 옆 인도의 서쪽 끝)
_sf=Polygon([(-1570,60),(_sx(59.5)+.6,59.5),(_sx(95.5)+.6,95.5),(-1570,95.5)]).buffer(-3).buffer(3,6)
_so=(-1542.2,77.5);_sp2=lambda u,v:(_so[0]-.287*u-.958*v,_so[1]+.958*u-.287*v)      # u 비탈 가장자리를 따라(아래에서 보아 오른쪽이 +), v 비탈 아래쪽
_sq=lambda u0,u1,v0,v1,s_=0: Polygon([_sp2(u0,v0),_sp2(u1,v0),_sp2(u1+s_,v1),_sp2(u0+s_,v1)])
_sc=[]
def _sput(k_,p_):
    p_=p_.intersection(_sf)
    if _sc: p_=p_.difference(unary_union(_sc))
    G[k_]+=polys(p_);_sc.append(p_)
_se=_sp2(7.1,14.2)
_sput('rubberY',Point(_se).buffer(2.2,12));_sput('rubberR',Point(_se).buffer(3.4,12))
_sput('rubber',Point(_sp2(-13,16)).buffer(2.6,12).difference(Point(_sp2(-13,16)).buffer(1.9,12)))
_sput('rubberY',_sq(-16.4,-7.4,9.2,10.6));_sput('rubberY',Polygon([_sp2(-4.4,11.3),_sp2(.1,11.3),_sp2(.1,12.6),_sp2(-4.4,12.6)]));_sput('rubberY',Polygon([_sp2(8.6,9.4),_sp2(12.6,7.6),_sp2(17,9.6),_sp2(17,11.6),_sp2(12.6,9.4),_sp2(8.6,11.2)]))
for u0_,u1_,v0_,v1_,k_ in ((-13,-8.4,4.9,12,'turfD'),(-8.2,-3.8,6.8,12,'turf'),(-3.6,.1,.6,11.3,'turfD'),(2.8,6.4,.6,9,'turfD'),(8.2,12.2,6.8,12.6,'turfD'),(12.4,17.5,.6,12.4,'turfD'),(-17.5,-8.4,.4,4.9,'turf'),(3,16,.4,4.4,'turf')): _sput(k_,_sq(u0_,u1_,v0_,v1_))
_sput('turf',_sf)
_dg=lambda dx_,dz_: round(math.degrees(math.atan2(-dz_,dx_)),1)
TOYS2+=[[t_,_so[0],_so[1],_dg(-.287,.958)] for t_ in (88,89,90,91,92)]
# 40.1판(선생님 말씀 "다리 아래쪽에도 모래놀이장이랑 짚라인 놀이가 있어. 그 옆으론 직육면체의 조형물들이 있고." + 사진 3장·게임 화면 1장, 눈으로만 봄): 동탄순환대로 다리 아래, 신리천 북쪽 물가 길 옆.
# 본 것: 벽돌 테를 두른 모래밭이 다리 밑에서 바깥(서쪽)까지 이어지고 통나무 틀과 짚라인이 있다. 그 옆 한 단 높은 벽돌 마당에 거울 네모 기둥들, 뒤쪽에 흰·갈색 나무 살 벽, 길 쪽에 난간과 긴 의자. 자리·크기·기둥 수는 어림
_bo=(-1574,120.8);_bu=(.7035,.7107);_bp=lambda t,w_:(_bo[0]+_bu[0]*t+_bu[1]*w_,_bo[1]+_bu[1]*t-_bu[0]*w_)      # t 물가 길을 따라(다리 쪽이 +), w 물가에서 먼 쪽
_bq=lambda t0,t1,w0,w1: Polygon([_bp(t0,w0),_bp(t1,w0),_bp(t1,w1),_bp(t0,w1)])
_sand=_bq(17,50,2.6,8.3).buffer(-1.6).buffer(1.6,8);G['sandD']+=polys(_sand);G['clay']+=polys(_sand.buffer(.45,8).difference(_sand));G['cream']+=polys(_bq(30,50.7,8.9,10.3).difference(_sand.buffer(.45,8)));G['pave']+=polys(_bq(15,50.6,1.6,2.7).difference(_sand.buffer(.45,8)));G['pave']+=polys(_bq(48.2,82,1.6,11.4).difference(_sand.buffer(.45,8)))
_bd=round(math.degrees(math.atan2(-_bu[1],_bu[0])),1)
TOYS2+=[[94,*_bp(24.5,5.5),_bd],[95,*_bp(32.5,5),_bd],[95,*_bp(42,6),_bd],[96,*_bp(67,7.1),_bd],[97,*_bp(65,12.1),_bd+180]]
HANDPOI.append(['park','다리 밑 모래놀이장',round(_bp(36,6)[0],1),round(_bp(36,6)[1],1),7])
_kc=(-1585,73)
_kid=_af.rotate(_af.scale(Point(_kc).buffer(1,16),11,21),8).difference(Point(-1570.3,72).buffer(6.5,10))
G['plaza']+=polys(_kid);G['paveD']+=polys(_kid.buffer(1.3).difference(_kid))+polys(_kid.buffer(-2.2).difference(_kid.buffer(-2.6)))
for a_ in (-42,-14,14,42):
    r_=math.radians(a_);TOYS2+=[[71,round(_kc[0]-8.2*math.cos(r_),1),round(_kc[1]+18.2*math.sin(r_),1),round(-a_*.6,1)]]
for a_ in (-58,-36,36,58):
    r_=math.radians(a_);TOYS2+=[[70,round(_kc[0]+7*math.cos(r_),1),round(_kc[1]+17*math.sin(r_),1),a_]]
TOYS2+=[[70,-1583,60,40],[70,-1582,86,-30],[72,-1587,67,12],[72,-1585,81,-24]]
G['sand']+=polys(LineString(smooth([(-1568,12),(-1559,20),(-1568,28),(-1559,36),(-1565,44),(-1563,50),(-1566,58)],2)[:-1] if False else [(-1568,12),(-1563,14.5),(-1559.5,19),(-1562,24),(-1567,27.5),(-1565,32.5),(-1560,35.5),(-1560.5,40.5),(-1565,44),(-1564,49.5),(-1566,57)]).buffer(1.15,6))
G['clay']+=polys(LineString([(-1555,13),(-1551,19),(-1549,26),(-1548.5,33),(-1549.5,40),(-1553,46.5),(-1557,51),(-1562,57),(-1566,60.5)]).buffer(1.3,6))
HANDPOI.append(['park','경사놀이공간',-1556,78,7]);HANDPOI.append(['park','유아숲놀이공간',-1560,30,7])
_NOLAP.append(box(-1604,6,-1532,100))
SMOUNDS+=[[-573.8,519.8,4.3,.8,2]]      # 39.3판: 모험놀이터 북서쪽, 작은 성이 선 낮은 모래빛 둔덕(높이는 어림)
# 39.5판: 숲놀이터 놀이기구 자리(하늘 사진에서 옮김, 어림). 77 데크 한 칸(흰·베이지 널 난간), 78 나무 울타리 한 칸
TOYS2+=[[30,132,475.6,-105],[31,116,466.8,0],[32,144.6,469.9,0],[33,142,479.8,30],[34,151.8,493.4,-60],[35,125,487.1,0],[36,107.6,484.4,-62],[37,140.2,490.4,24],[38,124.5,499.2,0]]
def _along5(pts,st,kind,off=0,skip=()):
    L_=LineString(pts);n_=max(1,round(L_.length/st))
    for i_ in range(n_):
        if i_ in skip: continue
        a_,b_=L_.interpolate(i_/n_,normalized=True),L_.interpolate((i_+1)/n_,normalized=True);TOYS2.append([kind,(a_.x+b_.x)/2,(a_.y+b_.y)/2,round(math.degrees(math.atan2(-(b_.y-a_.y),b_.x-a_.x)),1)])
_along5([(89.6,482),(95.2,496.4),(104.2,507.6),(113.4,512.6)],5.4,77)
TOYS2+=[[39,96.6,500.2,-52],[25,86.5,488.5,20],[25,82.2,478.6,60]]
_fr=FP.buffer(2.6).exterior;_fq=[_fr.interpolate(k_/160,normalized=True) for k_ in range(160)];_fq=[(q_.x,q_.y) for q_ in _fq]
_i0=min(range(160),key=lambda k_: math.hypot(_fq[k_][0]-158.5,_fq[k_][1]-468));_i1=min(range(160),key=lambda k_: math.hypot(_fq[k_][0]-120,_fq[k_][1]-508))
_seg=(_fq[_i0:]+_fq[:_i1+1]) if _i0>_i1 else _fq[_i0:_i1+1]
if LineString(_seg).length>90: _seg=((_fq[_i1:]+_fq[:_i0+1]) if _i1>_i0 else _fq[_i1:_i0+1])
_along5(_seg,3.2,78)
TOYS2+=[[11,158.3,476.5,-85],[11,158.8,482,-95],[11,147,501.4,148],[11,137.5,505.2,168],[11,109.4,489.4,-60]]
FLAMP=[(104,458.6),(119,458.8),(133,459),(146,461),(161.5,478),(156.5,495),(138,507.4),(103,489),(88,473),(76,456)]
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
# 39.3판(선생님 말씀: "창의고 위치 확인" + 하늘 사진 화면과 게임 지도 화면): 학교 건물·운동장은 맞는 자리(동탄순환대로 서쪽, 신리천 남쪽)에 있었지만
# 지도 자료(OpenStreetMap)에 학교 이름이 없어 이름표가 없었다. 지도에 보이던 '창의고'는 버스 정류장 이름(개울 건너 큰길 쪽)이었다. 학교 건물 자리에 이름표를 단다
HANDPOI.append(['school','창의고등학교',-1633,187,20])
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
    ov=ROV.get(i);lf=None
    if ov is None:
        for o in OVR.get('ways',[]):
            if (o.get('name_match') and t.get('name')==o['name_match'] and k in o.get('kinds',[k])) or i in o.get('osm_ways',[]): ov=o;break
    if ov and ov.get('look') and ov.get('set_width_m'): w=ov['set_width_m']      # 40판: 모습을 따로 정한 산책길(ochre, bike2, bike1)
    if ov and ov.get('lanes'):
        ln=int(ov['lanes']);w=ov.get('width_m') or ln*OVR['defaults'].get('lane_m',3.2);lf=ov.get('lanes_forward')
    if k in CAR and k!='service':
        for n in set(ids): use[n]+=1 if n in(ids[0],ids[-1]) else 2
    roads.append(dict(id=i,ids=ids,k=k,w=w,one=one,ov=ov,lf=lf,foot=t.get('footway'),n=t.get('name'),ln=ln,layer=int(t.get('layer','0')) if t.get('layer','0').lstrip('-').isdigit() else 0,br='bridge' in t))
wayof=defaultdict(list)
for r in roads:
    if r['k'] in CAR and r['k']!='service':
        for n in r['ids']: wayof[n].append(r)
# ---------- 33판: 길 양쪽 인도, 마주 보는 길(중앙분리대), 보정 구역 ----------
from shapely.ops import substring as _sub
RDEF=OVR.get('defaults',{});SCHP=[p for i,t,p in SH if i==SCHOOL][0]
SZP=SCHP.buffer(OVZ.get('school_zone',{}).get('buffer_m',0)) if OVZ.get('school_zone') else Polygon()
for r in roads:
    l=line(r['ids']);r['L']=LineString(l) if len(l)>1 else None;r['med']=0;r['gap']=0
for o in OVR.get('ways',[]):
    if 'near' not in o: continue
    P_=Point(o['near'])
    for r in roads:
        if r['ov'] is None and r['L'] is not None and r['k'] in o.get('kinds',[]) and r['L'].distance(P_)<o.get('radius_m',3):
            r['ov']=o
            # 39.1판: 지도 자료에 단지 안길(service)로만 적힌 길을 인도가 있는 찻길로 올린다(as_kind). 너비는 set_width_m
            if o.get('set_width_m'): r['w']=o['set_width_m']
            if o.get('lanes') and o.get('as_kind'): r['ln']=int(o['lanes'])
            if o.get('oneway'): r['one']=True      # 40판: 한쪽으로만 가는 길(길이 그려진 방향으로)
            if o.get('as_kind') and r['k']!=o['as_kind']:
                if r['k']=='service':
                    for n in set(r['ids']): use[n]+=1 if n in(r['ids'][0],r['ids'][-1]) else 2
                    for n in r['ids']:
                        if all(q_.get('_ak') for q_ in wayof.get(n,[])): wayof[n].append(r)      # 40판: 올린 길끼리 만나는 갈림길에서도 차선을 비운다(원래 찻길과 만나는 꼭짓점의 자료는 그대로 둔다)
                    r['_ak']=1
                r['k']=o['as_kind']
def _dir(L,d):
    p,q=L.interpolate(max(0,d-.5)),L.interpolate(min(L.length,d+.5));dx,dz=q.x-p.x,q.y-p.y;l=math.hypot(dx,dz) or 1
    return dx/l,dz/l
_ow=[r for r in roads if r['one'] and r['k'] in('primary','secondary','tertiary') and r['L'] is not None]
_OT=STRtree([r['L'] for r in _ow]) if _ow else None
for r in _ow:
    L=r['L'];votes=[];gaps=[]
    for f in(.2,.5,.8):
        d=L.length*f;p=L.interpolate(d);dx,dz=_dir(L,d);best=None
        for j in _OT.query(p.buffer(26)):
            o=_ow[int(j)]
            if o is r: continue
            dd=o['L'].distance(p)
            if dd<4 or dd>26: continue
            e=o['L'].project(p);q=o['L'].interpolate(e);ox,oz=_dir(o['L'],e)
            if ox*dx+oz*dz>-.5: continue
            if best is None or dd<best[0]: best=(dd,q)
        if best: votes.append(1 if (best[1].x-p.x)*(-dz)+(best[1].y-p.y)*dx>0 else -1);gaps.append(best[0])
    if len(votes)>=2: r['med']=1 if sum(votes)>0 else -1;r['gap']=statistics.median(gaps)
_cyc=[LineString(line(ids)) for ids,t in W.values() if t.get('highway')=='cycleway' and len(line(ids))>1];_CY=STRtree(_cyc)
for r in _ow:   # 조사한 화단 폭보다 두 길 사이가 좁으면 길을 조금 바깥으로 옮긴다
    ov=r['ov'] or {}
    if r['med'] and ov.get('median_m'):
        need=r['w']+ov['median_m']+.6
        if r['gap']<need:
            o=r['L'].offset_curve(-r['med']*(need-r['gap'])/2)
            if o.geom_type=='LineString' and len(o.coords)>1:
                if Point(o.coords[0]).distance(Point(r['L'].coords[0]))>Point(o.coords[-1]).distance(Point(r['L'].coords[0])): o=LineString(list(o.coords)[::-1])
                r['Ls']=o;r['L']=o;r['gap']=need
# 39.2판: 동네 구역(data/overrides/buildings.json 의 districts). 구역 안 골목길(가운데 점이 구역 안에 든 residential 길)에는 가로수를 심지 않는다
# (선생님이 주신 로드뷰 화면: 상가주택 골목에는 가로수가 없다). 따로 보정한 길은 건드리지 않는다
_DIST=[dict(q,P=Polygon(q['poly'])) for q in _ov('buildings.json').get('districts',[])]
for q in _DIST:
    if not q.get('alley_tree_type'): continue
    _n=0
    for r in roads:
        if r['ov'] is None and r['L'] is not None and r['k'] in('residential','unclassified','living_street') and q['P'].contains(r['L'].interpolate(.5,normalized=True)):
            r['ov']={'id':'district:'+q['id'],'tree_type':q['alley_tree_type']};_n+=1
    print('  구역',q['id'],'골목길',_n)
def _cls(r):
    if r['one'] and r['k'] in('primary','secondary'): return RDEF.get('secondary_oneway',{})
    if r['k']=='tertiary': return RDEF.get('tertiary',{})
    if r['k'] in('residential','unclassified','living_street'): return RDEF.get('residential',{})
    return {}
for r in roads:
    ov=r['ov'] or {};c=_cls(r);base=ov.get('sidewalk_m',c.get('sidewalk_m',2.9)) if r['k'] in SIDE else 0
    sl=ov.get('sidewalk_left_m',base) if r['k'] in SIDE else 0;sr=ov.get('sidewalk_right_m',base) if r['k'] in SIDE else 0
    if r['med']==-1: sl=0
    if r['med']==1: sr=0
    r['sl'],r['sr']=sl,sr
    if not r['ln'] and c.get('lanes') and r['k'] in CAR: r['ln']=c['lanes']
    r['nl']=r['ln'] if (r['ln'] and r['k'] in CAR) else max(1,round(r['w']/3.2))
    r['bike']=bool(ov.get('bike',c.get('bike'))) and max(sl,sr)>=4
    if r['bike'] and r['L'] is not None:   # 자전거길이 지도에 따로 그려진 곳은 겹쳐 그리지 않는다
        n_=sum(1 for f in(.25,.5,.75) if any(_cyc[int(j)].distance(r['L'].interpolate(r['L'].length*f))<r['w']/2+9 for j in _CY.query(r['L'].interpolate(r['L'].length*f).buffer(r['w']/2+9))))
        if n_>=2: r['bike']=False
    r['sz']=bool(ov.get('school_zone'));r['fence']=bool(ov.get('fence'))
    r['tt']=ov.get('tree_type') or c.get('tree_type') or ('street' if r['k'] in('primary','secondary','tertiary') else 'street_new')
    r['ts']=ov.get('tree_spacing_m') or c.get('tree_spacing_m') or (11 if r['k']!='residential' else 15)
    r['lamp']=bool(c.get('lamps')) or r['k'] in('primary','secondary','tertiary')
    # 가운데선 자리(+는 길 방향의 오른쪽). 한쪽으로만 가는 길은 없음
    lw=r['w']/r['nl'];nf=r['lf'] if r['lf'] else r['nl']/2
    r['c']=None if r['one'] else r['w']/2-nf*lw
# 38판(6차): 지도 자료의 보행·자전거 겸용길을 다른 자리로 옮긴다(roads.json 의 path_moves).
# box 안을 지나는 토막을 line 으로 바꾼다. box 를 한 번만 드나드는 길(그 안에서 끝나는 갈래)은 box 밖 토막만 남긴다
for _pm in OVR.get('path_moves',[]):
    _bx=box(*_pm['box']);_nl=[tuple(q) for q in _pm['line']];_n=0
    for r in roads:
        if r['k'] not in _pm.get('kinds',['cycleway']): continue
        l=line(r['ids'])
        if len(l)<2: continue
        L0=LineString(l)
        if not L0.intersects(_bx): continue
        o=L0.difference(_bx)
        pp=sorted([g for g in ([o] if o.geom_type=='LineString' else getattr(o,'geoms',[])) if g.geom_type=='LineString' and g.length>.5],key=lambda g:L0.project(Point(g.coords[0])))
        if len(pp)==2:
            a_=list(pp[0].coords);b_=list(pp[1].coords)
            m_=_nl if Point(_nl[0]).distance(Point(a_[-1]))<Point(_nl[-1]).distance(Point(a_[-1])) else _nl[::-1]
            r['Ls']=LineString(a_+m_+b_);_n+=1
        elif len(pp)==1: r['Ls']=pp[0];_n+=1
    print('길 옮기기',_pm.get('id'),'고친 길',_n)
KIND=['motorway','big','mid','small','service','foot','cycle','path','steps']
def kind(k):
    if k.startswith(('motorway','trunk')):return 0
    if k.startswith(('primary','secondary')):return 1
    if k.startswith('tertiary'):return 2
    if k in('residential','unclassified','living_street','busway'):return 3
    return {'service':4,'footway':5,'pedestrian':5,'cycleway':6,'path':7,'track':7,'steps':8}[k]
# 40판(선생님 말씀 "노란색 길은 고가도로인데 그냥 도로처럼 표현됨"): 땅 위로 높이 지나가는 고가도로(roads.json 의 flyovers).
# 지도 자료에 다리로 적힌 그 길 토막을 땅의 길 목록에서 빼면, 밑의 찻길·인도·가운데 화단·산책길이 끊기지 않고 이어진다. 고가는 js/world.js 의 flyovers 가 따로 그린다
FLY=[];_FLYP=Polygon()
for _f in OVR.get('flyovers',[]):
    if _f.get('style')=='highway':      # 119 옆 고속도로: 고가·흙둑·산을 판 길을 한 줄로 이어 그린다(땅의 길은 통째로 뺀다). cover = [어디부터, 어디까지, roof(막힌 지붕)|glass(살만 있는 지붕)]
        _bx=_f.get('remove_box');_fr=[r for r in roads if _bx and r['n']==_f.get('remove_name') and r['L'] is not None and (lambda c:not c.is_empty and _bx[0]<=c.bounds[0] and c.bounds[2]<=_bx[2] and _bx[1]<=c.bounds[1] and c.bounds[3]<=_bx[3])(r['L'].intersection(CIRC))]
        assert _fr or not _bx,_f['id'];roads=[r for r in roads if r not in _fr]
        FLY.append(dict(id=_f['id'],st='hw',n=_f['name'].split('(')[0].split(':')[0],line=_f['line'],hw=_f['half_width_m'],over=0,gd=_f['girder_m'],piers=[],cover=_f['cover'],bents=_f.get('bents',[]),ab=_f.get('abutment_at_m',-1),nl=2))
        _FLYP=_FLYP.union(LineString([q[:2] for q in _f['line']]).buffer(_f['half_width_m']+9,cap_style=3));print('고속도로',_f['id'],'땅에서 뺀 길',len(_fr));continue
    _fr=[r for r in roads if r['br'] and r['L'] is not None and r['L'].interpolate(.5,normalized=True).distance(Point(_f['near']))<_f['radius_m'] and kind(r['k'])<=2]
    assert _fr,_f['id']
    roads=[r for r in roads if r not in _fr]
    FLY.append(dict(id=_f['id'],n=_fr[0]['n'] or '',line=_f['line'],hw=_f['half_width_m'],over=_f['over_m'],gd=_f['girder_m'],piers=_f['piers_at_m'],wall=[1 if _f['wall']['side']=='right' else -1,_f['wall']['from_m'],_f['wall']['to_m'],_f['wall']['height_m']],nl=_fr[0]['nl'],one=[enc(line(r['ids'])) for r in _fr]))
    _FLYP=_FLYP.union(LineString([q[:2] for q in _f['line']]).buffer(_f['half_width_m']+1.6,cap_style=3))
    print('고가도로',_f['id'],'땅에서 뺀 길',len(_fr))
roads.sort(key=lambda r:(r['layer'],r['w']))
RO=[];names=[];nidx={};marks=[];roadg=[];cars=[]
MK=[]
for r in roads:
    l=list(r['Ls'].coords) if r.get('Ls') is not None else line(r['ids'])
    if len(l)<2: continue
    L=LineString(l)
    roadg.append((L,r));MK.append((L,r))
    c=L.simplify(0.15).intersection(CIRC)
    for g in ([c] if c.geom_type=='LineString' else getattr(c,'geoms',[])):
        if g.geom_type!='LineString' or g.length<0.5: continue
        ni=-1
        if r['n']:
            if r['n'] not in nidx: nidx[r['n']]=len(names);names.append(r['n'])
            ni=nidx[r['n']]
        RO.append([kind(r['k']),round(r['w']*10),1 if r['k'] in SIDE else 0,ni,enc(g.coords),1 if r['br'] else 0,1 if r['one'] else 0,r['nl'],round(r['sl']*10),round(r['sr']*10),(1 if r['bike'] else 0)|(2 if r['sz'] else 0)|(2048 if (r['ov'] or {}).get('cross_only') else 0)|(4 if r['fence'] else 0)|(8 if r['med']==-1 else 0)|(16 if r['med']==1 else 0)|(32 if (r['ov'] or {}).get('sidewalk_color')=='brick' else 0)|(64 if (r['ov'] or {}).get('sidewalk_left_color')=='dark' else 0)|(128 if (r['ov'] or {}).get('sidewalk_right_color')=='dark' else 0)|(256 if (r['ov'] or {}).get('follow_ground') else 0)|(512 if (r['ov'] or {}).get('stones') else 0)|(1024 if (r['ov'] or {}).get('deck_ends') else 0)|{'ochre':4096,'bike2':8192,'bike1':12288,'yard':16384}.get((r['ov'] or {}).get('look'),0),round(r['gap']*10)])      # 39.4판: 256 = 낮은 땅 바닥을 따라가는 길(roads.json 의 follow_ground). 40판: 16384 = 바닥을 단지 마당(yards)이 그리는 길
cgeo=[(L.buffer(r['w']/2,cap_style=2),r) for L,r in roadg if r['k'] in CAR]
wgeo=[(L.buffer(r['w']/2+.3,cap_style=2),r) for L,r in roadg]
WT=STRtree([g for g,_ in wgeo])
# 횡단보도: 찻길 위 점마다 방향과 폭
XW=[];XWR=[]
_car=[(L,r) for L,r in roadg if r['k'] in CAR and r['k']!='service'];_CT=STRtree([L for L,r in _car])
_xc=[]   # 건널목 후보: (x,z,길,길 위 거리,신호 여부)
for n,t in NT.items():
    if t.get('highway')!='crossing' or math.hypot(*N[n])>RD: continue
    sig=t.get('crossing')=='traffic_signals' or t.get('crossing:signals')=='yes'
    rs=[r for r in wayof.get(n,[])]
    if rs:
        r=max(rs,key=lambda q:q['w']);_xc.append((N[n][0],N[n][1],r,sig,n,None,'n%s'%n,0));continue
    # 인도나 자전거길에만 달린 건널목 표시: 그 길이 찻길을 건너는 자리를 찾아 찻길마다 하나씩 만든다(마주 보는 큰길은 두 개)
    P_=Point(N[n]);ws=[ids for ids,tt in W.values() if n in ids and tt.get('highway') in('footway','cycleway','path','pedestrian')]
    seen=set()
    for ids in ws:
        k=ids.index(n);seg=LineString([N[q] for q in ids[max(0,k-6):k+7]])
        for jj in _CT.query(seg.buffer(.5)):
            L,r=_car[int(jj)]
            if r['id'] in seen: continue
            q=seg.intersection(L)
            if q.is_empty: continue
            q=q if q.geom_type=='Point' else q.representative_point()
            if q.distance(P_)>r['w']/2+9: continue
            seen.add(r['id']);_xc.append((q.x,q.y,r,sig,n,L,'n%s_%s'%(n,r['id']),1))
# 35판: 선으로 그려진 건널목(footway=crossing)인데 건널목 점이 없는 것
for wid,(ids,tt) in W.items():
    if not(tt.get('footway')=='crossing' or (tt.get('highway') in('footway','cycleway','path') and tt.get('crossing') not in(None,'no'))): continue
    if any(NT.get(q,{}).get('highway')=='crossing' for q in ids) or len(ids)<2: continue
    seg=LineString([N[q] for q in ids]);sig=tt.get('crossing')=='traffic_signals' or tt.get('crossing:signals')=='yes'
    for jj in sorted(_CT.query(seg.buffer(.5)),key=lambda j:str(_car[int(j)][1]['id'])):      # 40판: 두 찻길에 함께 걸친 횡단보도가 (상관없는 길을 더할 때마다) 다른 길을 고르지 않게 길 번호 순서로 본다
        L,r=_car[int(jj)];q=seg.intersection(L)
        if q.is_empty: continue
        q=q if q.geom_type=='Point' else q.representative_point()
        if math.hypot(q.x,q.y)>RD: continue
        _xc.append((q.x,q.y,r,sig,None,L,'w%s_%s'%(wid,r['id']),1))
# 조사해서 더한 건널목(data/overrides/crosswalks.json 의 add, 예전 intersections.json 의 add_crossings)
for o in list(OVI.get('add_crossings',[]))+list(OVX.get('add',[])):
    P_=Point(o['at']);c_=[(L,r) for L,r in _car if str(r['id']).split('_')[0]==str(o.get('osm_way'))]
    if not c_ and o.get('on_service'): c_=[min(((L,r) for L,r in roadg if r['k']=='service'),key=lambda q:q[0].distance(P_))]      # 43판: 단지 들머리 길(자료에서는 '안쪽 길')을 건너는 횡단보도는 적어 준 것만 놓는다
    if not c_: c_=[min(_car,key=lambda q:q[0].distance(P_))]
    if c_:
        L,r=min(c_,key=lambda q:q[0].distance(P_));q=L.interpolate(L.project(P_));_xc.append((q.x,q.y,r,bool(o.get('signal')),None,L,o['id'],2))
_xrm=OVX.get('remove',[]);_xset={o['id']:o for o in OVX.get('set',[])}
# 36판: 과속방지턱(조사한 자리만). 가장 가까운 찻길 위에 놓고 길 방향을 적는다
BUMPS=[]
for o in OVX.get('speed_bumps',[]):
    P_=Point(o['at']);L,r=min(_car,key=lambda q:q[0].distance(P_));e=L.project(P_);q=L.interpolate(e);q2=L.interpolate(min(L.length,e+1));q0=L.interpolate(max(0,e-1))
    BUMPS.append([round(q.x*10),round(q.y*10),round(math.degrees(math.atan2(q2.y-q0.y,q2.x-q0.x))),round(r['w']*10),o['id']])
def _removed(i,x,z):
    for o in _xrm:
        if o.get('id')==i or ('at' in o and math.hypot(x-o['at'][0],z-o['at'][1])<o.get('radius_m',4)): return True
    return False
# 37판: 마주 보는 두 토막(오가는 두 줄로 나뉜 큰길의 횡단보도)이 길 방향으로 어긋나 있으면 한 줄로 맞춘다. 실제로는 곧게 건너는 하나의 횡단보도다.
# 조사해서 자리를 적은 것(src 2, set 의 at)은 그대로 두고 짝만 옮긴다
_xc=[list(q) for q in _xc];_xl=[];_al=0
for q in _xc:
    Ls=[L for L,rr in _car if rr is q[2]];P_=Point(q[0],q[1]);L=q[5] if q[5] is not None else (min(Ls,key=lambda g:g.distance(P_)) if Ls else None)
    if L is None: _xl.append(None);continue
    d=_dir(L,L.project(P_));l=math.hypot(*d) or 1;_xl.append((L,d[0]/l,d[1]/l))
for _it in range(4):   # 겹쳐 들어온 자료 때문에 한 번에 다 맞지 않아 몇 번 되풀이한다
    for i,a in enumerate(_xc):
        if _xl[i] is None or _removed(a[6],a[0],a[1]): continue
        best=None
        for j,b in enumerate(_xc):
            if j==i or _xl[j] is None or a[2] is b[2] or _removed(b[6],b[0],b[1]): continue
            ux,uz=_xl[i][1],_xl[i][2];dx,dz=b[0]-a[0],b[1]-a[1];al=dx*ux+dz*uz;ac=abs(-dx*uz+dz*ux)
            if abs(ux*_xl[j][1]+uz*_xl[j][2])>.9 and abs(al)<6 and 1<ac<(a[2]['w']+b[2]['w'])/2+12 and (best is None or ac<best[0]): best=(ac,j,al)
        if not best or best[1]<i or abs(best[2])<.4: continue
        j=best[1];b=_xc[j];al=best[2];ux,uz=_xl[i][1],_xl[i][2]
        fa=a[7]==2 or 'at' in _xset.get(a[6],{});fb=b[7]==2 or 'at' in _xset.get(b[6],{})
        if fa and fb: continue
        ma=0 if fa else (al if fb else al/2);mb=0 if fb else (-al if fa else -al/2)
        for q,m,k in((a,ma,i),(b,mb,j)):
            if not m: continue
            L=_xl[k][0];pt=L.interpolate(L.project(Point(q[0]+ux*m,q[1]+uz*m)));q[0],q[1],q[5]=pt.x,pt.y,L
        _al+=1
print('한 줄로 맞춘 횡단보도 짝',_al)
_done=[]
for x,z,r,sig,n,L_,xid,src in sorted(_xc,key=lambda q:0 if q[7]==2 else 1):   # 조사해서 더한 것 먼저(겹치면 조사한 것이 남는다)
    if _removed(xid,x,z): continue
    so=_xset.get(xid,{})
    if 'at' in so:
        L2=[L for L,rr in _car if rr is r];P_=Point(so['at'])
        if L2: L_=min(L2,key=lambda q:q.distance(P_));q=L_.interpolate(L_.project(P_));x,z=q.x,q.y
    if 'signal' in so: sig=bool(so['signal'])
    if any((math.hypot(x-a,z-b)<5 and rr is r) or math.hypot(x-a,z-b)<3 for a,b,rr in _done): continue
    _done.append((x,z,r))
    if L_ is None:
        j=r['ids'].index(n);a,b=N[r['ids'][max(0,j-1)]],N[r['ids'][min(len(r['ids'])-1,j+1)]];ux,uz=b[0]-a[0],b[1]-a[1]
    else: ux,uz=_dir(L_,L_.project(Point(x,z)))
    l=math.hypot(ux,uz) or 1;ux/=l;uz/=l;w=r['w'];dep=6 if w>=9 else 4
    if 'angle_deg' in so: ux,uz=math.cos(math.radians(so['angle_deg'])),math.sin(math.radians(so['angle_deg']))
    xw_w=so.get('width_m',w);dep=so.get('depth_m',dep)
    yel=bool(OVZ.get('school_zone',{}).get('yellow_crosswalk')) and SZP.contains(Point(x,z))
    if 'yellow' in so: yel=bool(so['yellow'])
    # 건널목 하나: [x, z, 찻길 방향(도), 건너는 길이, 표시(1 신호, 2 노랑, 4 가운데 대기 자리), 줄무늬 깊이, 고유 이름, 근거(0 OSM 점, 1 OSM 인도 선, 2 조사)]
    # 36판: 옆에 붙은 붉은 자전거 횡단도(조사해서 어느 쪽인지 본 곳만). 찻길 방향으로 +1 / -1
    bk=0
    if so.get('bike_side'):
        cv={'north':(0,-1),'south':(0,1),'east':(1,0),'west':(-1,0)}[so['bike_side']];bk=1 if ux*cv[0]+uz*cv[1]>0 else -1
    XW.append([round(x*10),round(z*10),round(math.degrees(math.atan2(uz,ux))),round(xw_w*10),(1 if sig else 0)|(2 if yel else 0)|(4 if so.get('island') else 0),round(dep*10),xid,src,bk])
    XWR.append(dict(n=n,id=xid,x=x,z=z,ux=ux,uz=uz,r=r,sig=sig,dep=dep,sz=SZP.contains(Point(x,z))))
    # 정지선: 건널목 앞 2.5m, 다가오는 쪽 차로만 가로지른다
    rx,rz=-uz,ux;c=r['c']
    for sgn,o0,o1 in ([(1,-w/2,w/2)] if r['one'] else [(1,c,w/2),(-1,-w/2,c)]):
        sx,sz_=x-ux*sgn*(dep/2+2.5),z-uz*sgn*(dep/2+2.5)
        marks.append([2,enc([(sx+rx*(o0+.25),sz_+rz*(o0+.25)),(sx+rx*(o1-.25),sz_+rz*(o1-.25))])])

# 37판: 큰길이 지도 자료에서 오가는 두 줄로 나뉘어 있으면 횡단보도도 두 토막으로 들어온다. 동탄에는 가운데에서 멈추는 횡단보도가 없으므로
# 마주 보는 두 토막을 하나의 횡단보도로 묶는다(짝 번호를 적고, 한쪽이라도 신호가 있으면 둘 다 신호, 한쪽이 노랑이면 둘 다 노랑)
_pair={}
for i,a in enumerate(XWR):
    best=None
    for j,b in enumerate(XWR):
        if i==j or a['r'] is b['r']: continue
        dx,dz=b['x']-a['x'],b['z']-a['z'];al=abs(dx*a['ux']+dz*a['uz']);ac=abs(-dx*a['uz']+dz*a['ux'])
        if abs(a['ux']*b['ux']+a['uz']*b['uz'])>.9 and al<6 and 1<ac<(a['r']['w']+b['r']['w'])/2+12 and (best is None or ac<best[0]): best=(ac,j)
    if best: _pair[i]=best[1]
_np=0
for i,j in _pair.items():
    if _pair.get(j)!=i: XW[i].append(-1);continue
    XW[i].append(j)
    if i<j:
        _np+=1;f=(XW[i][4]|XW[j][4])&3;XW[i][4]|=f;XW[j][4]|=f
        if f&1: XWR[i]['sig']=XWR[j]['sig']=True
for i in range(len(XW)):
    if len(XW[i])<10: XW[i].append(-1)
print('마주 보는 횡단보도 짝',_np)

# ---------- 건물 ----------
# 46.2판: 단지 이름을 선생님이 부르시는 이름으로(같은 지도 이름의 단지가 둘일 수 있어 자리까지 맞아야 바꾼다)
for q in _ov('apartments.json').get('display_names',[]):
    hit=[t for i,t,p in SH if t.get('landuse')=='residential' and t.get('name')==q['osm_name'] and p.covers(Point(*q['at']))]
    if len(hit)!=1: print('  [주의] 단지 이름 바꾸기: 맞는 단지가',len(hit),'곳',q['osm_name'])
    for t in hit: t['name']=q['name']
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
    B.append(dict(id=i,k=k,sn=sn,blue=t.get('roof')=='blue',p=p,c=c,comp=comp,n=nm,lv=lv,H=H,est=lv is None and H is None,bt=b))
# 39.1판: 지도 자료(OpenStreetMap)에 없는 건물을 손으로 더하고(data/overrides/buildings.json 의 add), 이름·높이가 틀리거나 없는 건물을 고친다(set).
# 자리와 크기는 어림이고 근거는 그 파일에 적는다. look 을 적으면 js/landmarks.js 의 같은 이름 함수가 그 건물을 따로 짓는다
_OVB=_ov('buildings.json');_LMX={};_BOPT={}
for q in _OVB.get('add',[]):
    if 'rect' in q:
        (cx_,cz_),(w_,d_)=q['rect']['center'],q['rect']['size_m'];a_=math.radians(q['rect'].get('angle_deg',0));ux_,uz_=math.cos(a_),math.sin(a_)
        pts=[(cx_+ux_*sx*w_/2-uz_*sz*d_/2,cz_+uz_*sx*w_/2+ux_*sz*d_/2) for sx,sz in((-1,-1),(1,-1),(1,1),(-1,1))]
    else: pts=[tuple(p) for p in q['poly']]
    p=Polygon(pts);i_='add:'+q['id']
    B.append(dict(id=i_,k=q.get('kind','comm'),sn=None,blue=False,p=p,c=p.representative_point(),comp=None,n=q.get('name'),lv=None,H=q['height_m'],est=True,bt='yes'))
    if q.get('look'): _LMX[i_]=q['look'];_BOPT[i_]=q.get('opts',{})
    elif q.get('opts'): _BOPT[i_]=q['opts']      # 40판: 따로 짓지 않고 보통 상가 그리기에 값만 넘기는 건물
# 39.2판(선생님 말씀: "빨간부분 안쪽에 있는 건물들은 다 이런 식의 건물이야 1층에 상가 그 위는 원룸이나 투룸"): 구역(districts) 안의 건물을 한 가지 모습으로 바꾼다.
# look 'shophouse' = 3~4층 상가주택. 층수와 겉모습 갈래(opts.sh, js/world.js 가 그린다)는 건물마다 정해진 값으로 고른다(어림). 따로 짓는 건물(look)과 학교·공원 건물은 빼고, set 으로 다시 고칠 수 있다
_LMO={o['osm_way'] for o in OVL.get('items',[])}
for q in _DIST:
    if q.get('look')!='shophouse': continue
    _n=0
    for b in B:
        if b['id'] in _LMX or b['id'] in _LMO or b['k'] in('park','school','mine','green') or not q['P'].contains(b['c']): continue
        r_=h32(('dist',b['id']));fl=q['floors'][r_%len(q['floors'])] if b['p'].area<q.get('big_area_m2',400) else max(q['floors'])
        b['k']='comm';b['lv']=None;b['H']=q['ground_floor_m']+q['upper_floor_m']*(fl-1)+q['crown_m'];b['est']=True;b['dist']=q['id']
        _BOPT[b['id']]={'sh':1+(r_//7)%q.get('variants',6)};_n+=1
    print('  구역',q['id'],'건물',_n)
# 39.4판(선생님 말씀: "로렌하우스는 테라스형 주택이야."): look 'terrace' 구역 안의 집(house)은 모두 3층 테라스형 주택 모습(js/landmarks.js terrace)으로 짓는다. opts.tv = 집마다 다른 색 갈래
for q in _DIST:
    if q.get('look')!='terrace': continue
    _n=0
    for b in B:
        if b['id'] in _LMX or b['id'] in _LMO or b['k']!='house' or not q['P'].contains(b['c']): continue
        b['lv']=None;b['H']=q['height_m'];b['est']=True
        _LMX[b['id']]='terrace';_BOPT[b['id']]={'tv':h32(('dist',b['id']))%24,'front':q.get('front',[.15,1])};_n+=1
    print('  구역',q['id'],'집',_n)
for q in _OVB.get('set',[]):
    pt=Point(q['near']);c_=[b for b in B if b['p'].distance(pt)<q.get('radius_m',6)]
    if not c_: print('  건물 보정: 건물을 찾지 못함',q['id']);continue
    b=min(c_,key=lambda b:b['p'].distance(pt))
    if 'cut' in q: b['p']=max(polys(b['p'].difference(Polygon(q['cut']))),key=lambda g:g.area);b['c']=b['p'].representative_point()      # 39.5판: 지도 자료에 한 덩어리로 그려진 건물에서 일부를 떼어 낸다
    if 'name' in q: b['n']=q['name']
    if 'height_m' in q: b['H']=q['height_m'];b['lv']=None
    if 'kind' in q: b['k']=q['kind']      # 39.2판: 건물 종류도 고칠 수 있다
    if q.get('look'): _LMX[b['id']]=q['look'];_BOPT[b['id']]=q.get('opts',{})
    if q.get('opts') and not q.get('look'): _BOPT[b['id']]={**_BOPT.get(b['id'],{}),**q['opts']}      # 39.2판: 구역이 붙인 값에 덧쓴다
# 39.2판: 구역의 건물 둘레 바닥(ground). 지도 자료에는 이 동네의 땅 쓰임이 없어 온통 잔디색 바탕이었다. 건물에서 (ground_reach_m - 8)m 안쪽과 건물 사이 빈 자리를 포장 바닥으로 칠한다(공원·물은 그 위에 그대로 칠해진다)
for q in _DIST:
    _db=[b['p'] for b in B if b.get('dist')==q['id']]
    if q.get('ground') and _db: G[q['ground']]+=polys(unary_union([p.buffer(q.get('ground_reach_m',22)) for p in _db]).buffer(-8).intersection(q['P']).simplify(.4))
print('손으로 더한 건물',len(_OVB.get('add',[])),'고친 건물',len(_OVB.get('set',[])))
_CFL=sorted(_ov('commercial.json').get('floors_when_unknown',[]),key=lambda q:-q['min_area_m2']);_NCF=[0]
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
        elif b.get('bt') in('commercial','retail') and _CFL:      # 38판(7차): 층수가 적히지 않은 상가는 바닥 넓이로 어림(data/overrides/commercial.json. 선생님 사진: 큰길가 상가는 7~8층이 넘는다)
            _fl=next((q['floors'] for q in _CFL if a>=q['min_area_m2']),None);b['lv']=_fl[r%len(_fl)] if _fl else (3+r%3);_NCF[0]+=1
        else: b['lv']=(3+r%3) if a<1500 else (4+r%5)
    fh={'apt':2.9,'house':3,'comm':3.9,'office':3.8,'school':3.7,'mine':3.7,'indus':3.6,'green':3,'park':3.6}[b['k']]
    b['h']=b['H'] or b['lv']*fh+(1.5 if b['k']=='apt' else .6)
TY=['apt','house','comm','office','school','mine','indus','green','park']
BO=[];CN=[];_LM={o['osm_way']:o['key'] for o in OVL.get('items',[])};_LM.update(_LMX)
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
    BO.append([TY.index(b['k']),round(b['h']*10),tint,b['n'] or 0,encpoly(s),cidx(b)]+([_LM[b['id']]] if b['id'] in _LM else ['',] if b['id'] in _BOPT else [])+([_BOPT[b['id']]] if b['id'] in _BOPT else []))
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
# 39.4판: 선생님이 실제로는 이어져 있지 않다고 알려 주신 통로는 뺀다(data/overrides/apartments.json 의 links_removed, 통로 가운데가 near 에서 3m 안)
_lrm=[q['near'] for q in _ov('apartments.json').get('links_removed',[])]
_n0=len(LINKS);LINKS=[l for l in LINKS if not any(math.hypot((l[0]+l[2])/2-n[0],(l[1]+l[3])/2-n[1])<3 for n in _lrm)]
print('  뺀 통로',_n0-len(LINKS),'/ 적어 둔 것',len(_lrm))
EXTRA['links']=LINKS;print('파크릭스 동',len(_pk),'통로',len(LINKS),sorted(round(a_['p'].distance(b_['p'])) for i_,a_ in enumerate(_pk) for b_ in _pk[i_+1:] if a_['p'].distance(b_['p'])<25))

# ---------- 39.5판 yards: 단지와 공원 안의 길 그물, 화단, 시설(data/overrides/yards.json) ----------
# 길 그물은 '건물과 건물 사이의 가운데'(보로노이 선)를 따라 저절로 놓고, 손으로 적은 길·마당·시설을 더한다. 남은 풀밭 가장자리(길가)에는 낮은 관목을, 안쪽에는 나무를 심는다.
# 바닥 조각끼리는 겹치지 않게 도려낸다(굽은 땅에서 겹친 그림이 뒤바뀌어 보이는 일을 막는다)
def _smooth(P_,n=2,close=False):
    for _ in range(n):
        Q_=[] if close else [P_[0]]
        for i in range(len(P_) if close else len(P_)-1):
            a,b=P_[i],P_[(i+1)%len(P_)];Q_+=[(a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25),(a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75)]
        P_=Q_ if close else Q_+[P_[-1]]
    return P_
def _along(L_,step,d0=0):
    d=d0
    while d<L_.length:
        p,q=L_.interpolate(d),L_.interpolate(min(L_.length,d+.4))
        if p.distance(q)<1e-6: p2=L_.interpolate(d-.4);l=p.distance(p2) or 1;yield p.x,p.y,(p.x-p2.x)/l,(p.y-p2.y)/l
        else: l=p.distance(q);yield p.x,p.y,(q.x-p.x)/l,(q.y-p.y)/l
        d+=step
def _shape(q):
    _rot,_rect=_YDR[:2]
    if 'ring' in q: return Point(q['ring'][:2]).buffer(q['ring'][3],12).difference(Point(q['ring'][:2]).buffer(q['ring'][2],12))
    if 'line' in q: return LineString(_smooth(q['line'])).buffer(q['w']/2,cap_style=2)
    if 'oval' in q: return _oval(*q['oval'],n=28)
    if 'rect' in q: cx,cz,w_,d_,g_=q['rect'];return _rect(_rot((cx,cz),g_),-w_/2,w_/2,-d_/2,d_/2)
    return Polygon(_smooth(q['poly'],int(q['soft']),True)) if q.get('soft') else Polygon(q['poly'])
YZONES=[];_YGAPS=[];_DGAPS=[];_YTREE=defaultdict(list);_YTREE['zelkova']+=[(round(q_.x+_o[0],1),round(q_.y+_o[1],1)) for i_,q_ in enumerate(RAMPT) if i_%3!=2 for _o in [_rmpn(q_)]];_YLAMP=[[round((q_.x+_rmpn(q_)[0])*10),round((q_.y+_rmpn(q_)[1])*10)] for i_,q_ in enumerate(RAMPT) if i_%3==2];_YBEN=[];EXTRA.setdefault('yshrubs',[])
def _yard(q):
    from scipy.spatial import Voronoi
    _rot,_rect,_ln,_bx,_arc=_YDR
    import random as _r;R_=_r.Random(q['id']);Z=Polygon(q['zone']).buffer(0);YZONES.append(Z);_NOLAP.append(Z)
    bs=[b['p'] for b in B if b['p'].intersects(Z)]+[Polygon(o_) for o_ in q.get('obst',[])];BU=unary_union(bs) if bs else Point(9e5,9e5).buffer(1);RDS=unary_union([g for g,_r in wgeo if (_r['ov'] or {}).get('look')!='yard' and g.intersects(Z)]+[Point(-9e5,0).buffer(1)])
    # 산책길 그물
    net=[];ap=q.get('auto_path')
    if ap and bs:
        pts=[];own=[]
        for i,p in enumerate(bs+[Z]):
            for ring in ([p.exterior] if p.geom_type=='Polygon' else [g.exterior for g in p.geoms]):
                n=max(4,int(ring.length/1.6))
                for k in range(n): c=ring.interpolate(k/n,normalized=True);pts.append((c.x,c.y));own.append(i)
        V=Voronoi(np.array(pts));ZP=shapely.prepared.prep(Z.buffer(-1.2));se=[]
        for (i,j),(u,v) in zip(V.ridge_points,V.ridge_vertices):
            if u<0 or v<0 or own[i]==own[j]: continue
            a,b=V.vertices[u],V.vertices[v]
            if not(ZP.contains(Point(a)) and ZP.contains(Point(b))): continue
            if math.hypot(a[0]-pts[i][0],a[1]-pts[i][1])<ap['min_gap']/2: continue
            # 바깥 테두리와 건물 사이가 아주 넓으면 테두리에서 9m 안쪽을 도는 길로 갈음한다
            se.append(LineString([a,b]))
        if se:
            m=shapely.line_merge(unary_union(se))
            for g in (m.geoms if hasattr(m,'geoms') else [m]):
                if g.length>5: net.append((LineString(_smooth(list(g.simplify(1.1).coords))),ap['w']))
    for h in q.get('paths',[]): net.append((LineString(_smooth(h['line'])),h['w']))
    NL=unary_union([l for l,_ in net]) if net else None;walk=[l.buffer(w/2) for l,w in net]
    for x,z,nx,nz in q.get('doors',[]):
        if NL is None: break
        a=Point(x+nx*1.2,z+nz*1.2);b=_np(a,NL)[1];L_=LineString([(x+nx*.2,z+nz*.2),(x+nx*2.6,z+nz*2.6),(b.x,b.y)])
        if a.distance(b)<30 and L_.intersection(BU).length<.6: walk.append(L_.buffer(1.5))
    claim=[unary_union(_pv)] if (_pv:=[p_ for p_ in (Polygon(h['poly']) for h in OVR.get('paved_patches',[]) if h.get('cut_paths')) if p_.intersects(Z)]) else [];BB=BU.buffer(.5);cut=lambda p: p.intersection(Z.buffer(6)).difference(BB)
    def put(k,p,keep_road=False):
        p=cut(p.simplify(.2) if p.area>60 else p.simplify(.05))      # 점을 줄인다(그리는 양과 자료 크기)
        if not keep_road: p=p.difference(RDS)
        if claim: p=p.difference(unary_union(claim))
        for g in polys(p):
            if g.area>.4: G[k].append(g)
        if not p.is_empty: claim.append(p.buffer(0))
    for cx,cz,deg,hw,hl in q.get('courts',[]):
        P=_rot((cx,cz),deg);put('rubberG',_rect(P,-hw,hw,-hl,hl));put('cream',_rect(P,-hw-1.6,hw+1.6,-hl-1.6,hl+1.6))
        _bx(P,-hw+.5,hw-.5,-hl+.5,hl-.5);_ln(P,[(-hw+.5,0),(hw-.5,0)]);_arc(P,0,0,1.7,0,360,n=18)
        for s_ in(-1,1): _ln(P,[(-hw*.5,s_*(hl-.5)),(-hw*.5,s_*(hl-3.6)),(hw*.5,s_*(hl-3.6)),(hw*.5,s_*(hl-.5))])
    for cx,cz,deg,n,w_,d_ in q.get('terraces',[]):
        P=_rot((cx,cz),deg)
        for i in range(n): a0=i*(d_+1.0);put('lawn',_rect(P,-w_/2,w_/2,a0,a0+d_));put('stepB',_rect(P,-w_/2-.4,w_/2+.4,a0+d_,a0+d_+.5));
        put('cream',_rect(P,-w_/2-1.8,w_/2+1.8,-1.8,n*(d_+1)+1.6))
    # 축구장: 인조 잔디와 흰 선, 둘레의 흙빛 달리기 길(field = [가운데 x, z, 긴 쪽 방향, 긴 쪽 절반, 짧은 쪽 절반, 둘레길 바깥 긴 쪽 절반, 짧은 쪽 절반, 모서리 둥글기])
    if q.get('field'):
        cx,cz,deg,hl,hw,tl,tw,tr_=q['field'];P=_rot((cx,cz),deg);out=_rect(P,-tl+tr_,tl-tr_,-tw+tr_,tw-tr_).buffer(tr_,10);inn=out.buffer(-4.2)
        put('turf',_rect(P,-hl,hl,-hw,hw).intersection(inn));put('rubberM',out.difference(inn))
        _bx(P,-hl+.5,hl-.5,-hw+.5,hw-.5,.13);_ln(P,[(0,-hw+.5),(0,hw-.5)],.13);_arc(P,0,0,6.6,0,360,.13,n=24)
        for s_ in(-1,1):
            _bx(P,s_*(hl-.5),s_*(hl-10.5),-13,13,.13);_bx(P,s_*(hl-.5),s_*(hl-4),-6,6,.13);_arc(P,s_*(hl-7),0,5.6,-51 if s_<0 else 129,51 if s_<0 else 231,.13);_YSP(P,1,s_*(hl-.5),0,deg,s_)
        for o_ in(-1.4,-2.8):
            for g in polys(out.buffer(o_)): GLN.append([0,.08,[round(v,2) for c_ in g.exterior.coords for v in c_]])
        _YSP(P,8,-1,-(tw+2.6),deg+180,34);HANDPOI.append(['park','축구장',round(cx,1),round(cz,1),7])
    for h in q.get('parking',[]):
        o_,e_=h['o'],h['e'];Ln=math.hypot(e_[0]-o_[0],e_[1]-o_[1]);P=_rot(o_,math.degrees(math.atan2(e_[1]-o_[1],e_[0]-o_[0])));put('parking',_rect(P,-1,Ln+1,-h['hw'],h['hw']))
        _stalls(o_,e_,[(5,Ln-1,-h['hw']+.2,-h['hw']+5,0,.4),(0,Ln-1,h['hw']-5,h['hw']-.2,1,.5)],h32(q['id'])%97)
    for i_,h in enumerate(q.get('stalls',[])): _stalls(h['o'],h['e'],[tuple(r_) for r_ in h['rows']],h32(q['id'])%89+i_)      # 바닥은 areas 의 asph, 여기서는 칸 선과 차만
    for t_ in q.get('toys',[]): EXTRA['toys'].append(t_)
    for k_,x_,z_ in q.get('trees_at',[]): _YTREE[k_].append((x_,z_))
    for h in q.get('areas',[]):
        put(h['k'],_shape(h),h['k'] in('asph','tar'))      # tar: 블록 무늬 없는 아스팔트(46판)
        if h.get('rim'): put(h['rim'][0],_shape(h).buffer(h['rim'][1]))      # 둘레의 테두리 [바닥 종류, 폭]
        if h.get('curb_gap'): _DGAPS.append(LineString(h['line']).buffer(h['w']/2+.8,cap_style=3))
        if h['k'] in('asph','tar') and 'line' in h: _YGAPS.append(LineString(h['line']).buffer(h['w']/2+.6))      # 들머리가 인도를 만나는 자리는 바깥 난간을 틔운다
    for h in q.get('exits',[]): _YGAPS.append(LineString(h['line']).buffer(h['w']/2+.3))
    strips=[]
    for h in q.get('stripes',[]):
        L_=LineString(_smooth(h['line']));d=0;i=0;w_=h['w']/2
        while d<L_.length-.4:
            e=min(L_.length,d+(1.5 if i%2==0 else .9));a,b=L_.interpolate(d),L_.interpolate(e);l=a.distance(b) or 1;nx,nz=-(b.y-a.y)/l,(b.x-a.x)/l
            strips.append(('stepA' if i%2==0 else 'stepB',Polygon([(a.x+nx*w_,a.y+nz*w_),(b.x+nx*w_,b.y+nz*w_),(b.x-nx*w_,b.y-nz*w_),(a.x-nx*w_,a.y-nz*w_)])));d=e;i+=1
    if strips:
        base=unary_union(claim) if claim else Polygon();sA=[]
        for k,p in strips:
            p=cut(p.buffer(0)).difference(RDS).difference(base)
            for g in polys(p):
                if g.area>.3: G[k].append(g);sA.append(g)
        claim.append(unary_union(sA).buffer(.05))
        for h in q.get('stripes',[]):
            if h.get('gap',True): _YGAPS.append(LineString(h['line']).buffer(h['w']/2+3))
    W_=unary_union(walk) if walk else Polygon();EX_=unary_union([LineString(h['line']).buffer(h['w']/2,cap_style=2) for h in q.get('exits',[])]) if q.get('exits') else Polygon();cut=lambda p: p.difference(BB);put(q.get('path_kind','cream'),W_.buffer(1.2,4).buffer(-1.2,4).intersection(Z.buffer(3)).union(EX_))
    # 물길: 반폭이 바뀌는 선. 길과 마당이 지나는 자리는 도려내므로(그만큼이 건너는 다리 자리) 늘 걸어서 건널 수 있다
    wat=[]
    for h in q.get('brooks',[]):
        g=unary_union([shapely.MultiPoint([a_[:2],b_[:2]]).convex_hull if False else unary_union([Point(a_[:2]).buffer(a_[2],8),Point(b_[:2]).buffer(b_[2],8)]).convex_hull for a_,b_ in zip(h,h[1:])]).buffer(1.2).buffer(-1.2)
        wat.append(g)
    if wat:
        g=unary_union(wat).intersection(Z.buffer(-.5)).difference(BB).difference(RDS.buffer(1)).difference(unary_union(claim).buffer(.15)).buffer(-.35).buffer(.35).simplify(.15)
        for g_ in polys(g):
            if g_.area>4: G['water'].append(g_)
        claim.append(g)
    C_=unary_union(claim).buffer(0);green=Z.difference(C_).difference(BU.buffer(.8)).difference(RDS.buffer(1)).buffer(-.2).buffer(.2)
    # 길가의 낮은 관목: 풀밭의 테두리를 따라, 길이나 마당에 닿은 쪽만
    sh=[];chv=[LineString(_smooth(l)) for l in q.get('cherry',[])];CH=unary_union(chv) if chv else Point(9e5,9e5);CP=shapely.prepared.prep(C_.buffer(.25));dn=q.get('shrub',.8)
    for g in polys(green.buffer(-.75)):
        if g.area<3: continue
        for ring in [g.exterior]+list(g.interiors):
            for x,z,dx,dz in _along(ring,1.45,R_.random()):
                p=Point(x,z);near=C_.distance(p)<1.3
                if (R_.random()<dn if near and math.sin(x*.21+z*.13)+math.sin(z*.27-x*.09)>-1.05 else R_.random()<.12): sh.append((x+R_.uniform(-.25,.25),z+R_.uniform(-.25,.25),R_.uniform(.75,1.25)))
    # 화단 안쪽의 나무와 관목 무더기
    GI=green.buffer(-1.7);GP=shapely.prepared.prep(GI);x0,z0,x1,z1=Z.bounds;st=q.get('tree_step',5.6);mix=q.get('tree_mix',[['garden_tree',.62],['garden_cone',.2],['apt',.18]]);nt=0
    z=z0
    while z<z1:
        x=x0
        while x<x1:
            u,v=x+R_.uniform(.8,st-.8),z+R_.uniform(.8,st-.8);p=Point(u,v)
            if GP.contains(p) and BU.distance(p)>3.4 and CH.distance(p)>3.2:
                if R_.random()<q.get('tree',.72):
                    t=R_.random();k=mix[-1][0]
                    for n_,w_ in mix:
                        t-=w_
                        if t<0: k=n_;break
                    if k=='apt' and BU.distance(p)<5: k='garden_tree'
                    _YTREE[k].append((u,v));nt+=1
                if R_.random()<q.get('clump',.5):
                    for _ in range(4): sh.append((u+R_.uniform(-1.6,1.6),v+R_.uniform(-1.6,1.6),R_.uniform(.8,1.35)))
            x+=st
        z+=st
    GS=shapely.prepared.prep(green.buffer(-.45));sh=[s for s in sh if GS.contains(Point(s[0],s[1]))]
    # 벚나무 줄(길 위나 건물에 너무 가까운 자리는 뺀다)
    BR=BU.buffer(2.6);nc=0;asp=unary_union([p for k_ in('asph','tar') for p in G[k_] if p.intersects(Z)]+[Point(9e5,0).buffer(1)])
    for l in chv:
        for x,z,dx,dz in _along(l,6.2,1.5):
            p=Point(x,z)
            if BR.contains(p) or RDS.distance(p)<1.6 or asp.distance(p)<1.4: continue
            if not green.is_empty and not green.contains(p):      # 길 위에 걸친 자리는 가까운 화단으로 옮긴다
                p2=_np(p,green.buffer(-.7))[1]
                if p2.distance(p)>3.2: continue
                x,z=p2.x,p2.y
            _YTREE['cherry'].append((x,z));nc+=1
    # 보안등과 걸상: 길 그물을 따라 띄엄띄엄
    for l,w in net:
        for i,(x,z,dx,dz) in enumerate(_along(l,17,8)):
            s_=1 if i%2 else -1;o=w/2+.7;px,pz=x-dz*o*s_,z+dx*o*s_;p=Point(px,pz)
            if BB.contains(p) or RDS.distance(p)<1 or not Z.contains(p): continue
            if i%3==1:
                if C_.distance(p)>.2: _YBEN.append([round(px*10),round(pz*10),round(math.degrees(math.atan2(-dz*s_,dx*s_)))])
            else: _YLAMP.append([round(px*10),round(pz*10)])
    for x,z,y in q.get('shelters',[]): EXTRA['toys'].append([3,x,z,y])
    # 40판: 공원 길가의 물건. poles 말뚝등, lamps_at 가로등, canopies 흰 그늘막, walls 낮은 돌 담, hedges 길가의 낮은 생울타리(선을 따라 한 줄), ivy 담쟁이와 관목으로 덮인 비탈(여러모꼴 안을 촘촘히)
    for x,z in q.get('poles',[]): SPORT.append([17,x,z,0])
    for x,z in q.get('lamps_at',[]): _YLAMP.append([round(x*10),round(z*10)])
    for x,z,y in q.get('shades',[]): SPORT.append([18,x,z,y])
    EXTRA['canopy']+=q.get('canopies',[]);EXTRA['swalls']+=q.get('walls',[])
    for l in q.get('hedges',[]):
        for x,z,dx,dz in _along(LineString(l),.95,.4):
            if C_.distance(Point(x,z))>.35: sh.append((x+R_.uniform(-.12,.12),z+R_.uniform(-.12,.12),R_.uniform(.7,.95)))
    for h in q.get('ivy',[]):
        P_=Polygon(h['poly']).difference(BU.buffer(1.2)).difference(C_.buffer(.7));s_=h.get('step',1.6);PP=shapely.prepared.prep(P_);a0,b0,a1,b1=P_.bounds;b_=b0
        while b_<b1:
            a_=a0
            while a_<a1:
                x,z=a_+R_.uniform(0,s_),b_+R_.uniform(0,s_)
                if PP.contains(Point(x,z)): sh.append((x,z,R_.uniform(1.1,1.7)))
                a_+=s_
            b_+=s_
    if sh:      # 자료 크기를 줄이려고 [기준 x, 기준 z, base64(관목마다 x 2바이트, z 2바이트, 크기 1바이트. 단위 0.1m)] 로 적는다
        import base64,struct
        bx_=math.floor(min(q_[0] for q_ in sh));bz_=math.floor(min(q_[1] for q_ in sh))
        EXTRA['yshrubs'].append([bx_,bz_,base64.b64encode(b''.join(struct.pack('<HHB',round((x-bx_)*10),round((z-bz_)*10),round(s*10)) for x,z,s in sh)).decode()])
    print('  단지 마당',q['id'],'길',round(NL.length) if NL is not None else 0,'m, 포장',round(C_.area),'풀밭',round(green.area),'나무',nt,'벚나무',nc,'관목',len(sh))
_YCFG=_ov('yards.json').get('sites',[])
for _q in _ov('yards.json').get('props',[]): SPORT.extend(_q.get('sport',[]));EXTRA['toys'].extend(_q.get('toys',[]));GLN.extend(_q.get('glines',[]))      # 40판: 구역 없이 물건만 세우는 자리(골대, 농구 골대, 담). 40.2판: 바닥 선 glines
for q in _YCFG: _yard(q)
# 40판: 고속도로 흙둑 비탈의 관목(로드뷰: 비탈에 풀과 관목이 우거짐. 그루 수와 자리는 어림). bank_shrubs: [쪽(1 동쪽, -1 서쪽), 어디부터, 어디까지, 벽에서 가까운 거리, 먼 거리, 그루 수]
for _f in OVR.get('flyovers',[]):
    if not _f.get('bank_shrubs'): continue
    import base64,struct
    _L=LineString([q_[:2] for q_ in _f['line']]);_rg=np.random.default_rng(40);_no=unary_union([g for g,_ in wgeo if g.distance(_L)<60]+[b['p'] for b in B if b['p'].distance(_L)<60]).buffer(1.2);_sh=[]
    for sd_,s0_,s1_,d0_,d1_,n_ in _f['bank_shrubs']:
        for _ in range(n_):
            s_=_rg.uniform(s0_,s1_);d_=_f['half_width_m']+d0_+(d1_-d0_)*_rg.random()**.8;a_,b_=_L.interpolate(s_-1),_L.interpolate(s_+1);l_=a_.distance(b_);x_=(a_.x+b_.x)/2-(b_.y-a_.y)/l_*d_*sd_;z_=(a_.y+b_.y)/2+(b_.x-a_.x)/l_*d_*sd_
            if _no.contains(Point(x_,z_)) or any(math.hypot(x_-p_[0],z_-p_[1])<1.1 for p_ in _sh): continue
            _sh.append((x_,z_,_rg.uniform(.7,1.5)))
    _bx,_bz=math.floor(min(p_[0] for p_ in _sh)),math.floor(min(p_[1] for p_ in _sh))
    EXTRA.setdefault('yshrubs',[]).append([_bx,_bz,base64.b64encode(b''.join(struct.pack('<HHB',round((x_-_bx)*10),round((z_-_bz)*10),round(s_*10)) for x_,z_,s_ in _sh)).decode()]);print('고속도로 둑 관목',len(_sh))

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
_mw,_mp,_ma=mask(G['wood']),mask(G['park']),mask(apt)
want=(_mw&(rr<.85))|(_mp&(rr<.4))|(_ma&(rr<.28))|(mask(G['grass'])&(rr<.12))|(mask([sch])&(rr<.12))
# 33판: 나무 유형을 고르기 위한 거친 구역 표(27m 칸, 2비트: 0 숲, 1 공원, 2 아파트, 3 그 밖)
_kc=np.full(X.shape,3,np.uint8);_kc[_ma]=2;_kc[_mp]=1;_kc[_mw]=0
M3=-(-M//3);_ix=np.minimum(M-1,np.arange(M3)*3+1);_k3=_kc[np.ix_(_ix,_ix)].ravel();_k3=np.concatenate([_k3,np.zeros((-len(_k3))%4,np.uint8)])
TREEK=base64.b64encode((_k3[0::4]|(_k3[1::4]<<2)|(_k3[2::4]<<4)|(_k3[3::4]<<6)).astype(np.uint8).tobytes()).decode()
bad=mask([g for g,_ in wgeo],2.6)|mask(bg,3.4)|mask(G['water'],2)|mask(WLP,1)|mask(G['pitch'],2)|mask(G['play'],1)|mask(G['plaza'],1)|mask(G['rubber'],2)|mask(G['rubber2'],2)|mask(G['rubberR'],2)|mask(G['rubberG'],2)|mask(G['turf'],2)|mask(G['turfD'],2)|mask(G['teal'],1)|mask([_sand],1)|mask(G['courtB'],1)|mask(G['rubberD'],1)|mask(G['clay'],1.5)|mask(G['chip'],1)|mask([FP],5)|mask(G['sand'],1)|mask(G['deck'],1)|mask(TREEYARD)|mask([LineString([(d[0],d[1]),(d[2],d[3])]).buffer(d[4]/2+1) for d in DECKS])|mask(G['parking'],1)|mask(G['farm'])|(X**2+Z**2>RD*RD)
# 39.3판: 찻길 터널의 통이 놓이는 자리에는 숲 나무를 심지 않는다(data/overrides/terrain.json 의 road_tunnels)
_TUN=_ov('terrain.json').get('road_tunnels',[])
bad|=mask([Polygon([(q['face'][0]+q['dir'][0]*s_+q['dir'][1]*v_,q['face'][1]+q['dir'][1]*s_-q['dir'][0]*v_) for s_,v_ in ((-4,-q['half_w_m']-4),(q['shell_len_m']+3,-q['half_w_m']-4),(q['shell_len_m']+3,q['half_w_m']+4),(-4,q['half_w_m']+4))]) for q in _TUN]) if _TUN else False
if not _FLYP.is_empty: bad|=mask([_FLYP],1.5)      # 40판: 고가도로 밑
bad|=mask(_MIB,-8)      # 40판: 목동 상가 블록 안의 포장(가로수는 길가에만)
if YZONES: bad|=mask(YZONES,.5)      # 39.5판: 꾸민 마당 안의 나무는 yards 대목이 심는다
tm=want&~bad
# 차선: 교차로와 건널목 근처는 비운다
for L,r in MK:
    if r['k'] in CAR and r['k'] not in('service','living_street') and r['w']>=5.5:
        big=[n for n in r['ids'] if use[n]>2]
        cut=unary_union([Point(N[n]).buffer(max(q['w'] for q in wayof[n])/2+5) for n in big]+[Point(c['x'],c['z']).buffer(c['dep']/2+3) for c in XWR if c['r'] is r])
        cl=L.intersection(CIRC).difference(cut)
        nl=r['nl'];lw=r['w']/nl
        def add(off,ty):
            for g in ([cl] if cl.geom_type=='LineString' else getattr(cl,'geoms',[])):
                if g.geom_type!='LineString' or g.length<6: continue
                o=g if abs(off)<.01 else g.offset_curve(off)
                for q in ([o] if o.geom_type=='LineString' else getattr(o,'geoms',[])):
                    if q.length>4: marks.append([ty,enc(q.simplify(0.1).coords)])
        if r['one']:
            for a in range(1,nl): add(-r['w']/2+a*lw,1)
        else:
            c=r['c']
            if nl>=4: add(c-.13,0);add(c+.13,0)
            else: add(c,0)
            if nl>=3:
                for a in range(1,nl):
                    o=-r['w']/2+a*lw
                    if abs(o-c)>.4: add(o,1)
# ---------- 33판: 길가 시설(가로수 유형, 가로등, 울타리, 붉은 포장, 중앙분리대, 신호등, 정류장) ----------
TTN=list(OVT.get('types',{}).keys()) or ['street']
_xp=[Point(c['x'],c['z']) for c in XWR]
_bs=[Point(N[n]) for n,t in NT.items() if t.get('highway')=='bus_stop']
_jn=[(Point(N[n]),max(q['w'] for q in wayof[n])/2+6) for n in use if use[n]>2 and n in wayof]
_svc={n for ids,t in W.values() if t.get('highway')=='service' for n in ids}
_dw=[Point(N[n]) for n in wayof if n in _svc]
def _zone(xw,bs,jn,dw):
    g=[p.buffer(xw) for p in _xp]+[p.buffer(bs) for p in _bs]+[p.buffer(d+jn) for p,d in _jn]+[p.buffer(dw) for p in _dw]
    return shapely.prepared.prep(unary_union(g)) if g else None
import shapely.prepared
_ZT=_zone(8,9,0,6.5);_ZF=_zone(5,7,-2.5,5);_ZL=_zone(4,4,-4,3)
_ZFg=unary_union([Point(c['x'],c['z']).buffer(math.hypot(c['r']['w']/2+.4,c['dep']/2+1.6)) for c in XWR]+[p.buffer(7) for p in _bs]+[p.buffer(d-2.5) for p,d in _jn]+[p.buffer(5) for p in _dw])
_MFB=box(*OVZ['median_fence']['box']) if OVZ.get('median_fence') else None
STT=defaultdict(set);RLAMP=[];FEN=[];FEN2=[];FEN3=[];RED=[];MED=[];MFILL=[];_MFL=[];_MD=[];_F2G=[];_F2L=set()
# 39.1판(선생님 말씀 '횡단보도 중간에 가로수는 없다', 로드뷰 2026년 6월): 가운데 화단은 횡단보도에서 끊긴다.
# 전에는 횡단보도 점(한쪽 찻길의 가운데)에서 7m만 끊어서, 두 찻길 사이(점에서 7~10m 떨어진 곳)의 화단과 나무는 그대로 남아 횡단보도 한가운데에 섬처럼 서 있었다.
# 마주 보는 찻길과의 거리(gap)의 반 + 4m 로 끊어, 줄무늬에서 5m 안에는 화단이 없게 한다
_MCUT=unary_union([p.buffer(7) for p in _xp]+[p.buffer(d+2) for p,d in _jn]+[Point(c['x'],c['z']).buffer(c['r']['gap']/2+4) for c in XWR if c['r'].get('med') and c['r'].get('gap',0)>0])
def _side(L,d,o):
    p=L.interpolate(d);dx,dz=_dir(L,d);return p.x-dz*o,p.y+dx*o,dx,dz
for L,r in roadg:
    if r['br']: continue
    w=r['w'];ov=r['ov'] or {}
    # 38판: tree_type 이 'none' 이면 인도에 가로수를 심지 않는다(거리뷰에서 가로수가 없다고 확인한 길)
    if r['k'] in('primary','secondary','tertiary','residential') and L.length>=25 and r['tt']!='none':
        step=r['ts'];ti=TTN.index(r['tt']) if r['tt'] in TTN else 0
        for s_,sw in((-1,r['sl']),(1,r['sr'])):
            if sw<1.8: continue
            d=7+(h32((r['id'],s_))%int(step))
            while d<L.length-6:
                x,z,dx,dz=_side(L,d,s_*(w/2+1.0));d+=step
                if x*x+z*z>RD*RD: continue
                pt=Point(x,z)
                if _ZT.contains(pt): continue
                if any(wgeo[j][0].distance(pt)<.5 for j in WT.query(pt.buffer(1))): continue
                if len(BT.query(pt.buffer(3),predicate='intersects')): continue
                STT[ti].add((round(x),round(z)))
    # 큰길 가로등: 인도 쪽 가장자리에 36m마다(자리는 어림)
    if r['lamp'] and r['k'] in('primary','secondary','tertiary') and L.length>=30:
        for s_,sw in((-1,r['sl']),(1,r['sr'])):
            if sw<1.8: continue
            d=12+(h32((r['id'],s_,'l'))%18)
            while d<L.length-8:
                x,z,dx,dz=_side(L,d,s_*(w/2+.55));d+=36
                if x*x+z*z>RD*RD or _ZL.contains(Point(x,z)): continue
                RLAMP.append([round(x*10),round(z*10),round(math.degrees(math.atan2(dx*s_,-dz*s_))),1 if r['k'] in('primary','secondary') else 0])
    # 보행자 울타리: 조사해서 적어 둔 길에만
    if r['fence'] or ov.get('fence_in_zone'):
        for s_,sw in((-1,r['sl']),(1,r['sr'])):
            if sw<.5: continue
            if ov.get('fence_sides') in('left','right') and (s_>0)!=(ov['fence_sides']=='right'): continue      # 38판(4차): 한쪽 인도에만 찻길 쪽 울타리
            o=L.offset_curve(s_*(w/2+.35)).intersection(CIRC).difference(_ZFg)
            _dg=[g_ for g_ in _DGAPS if g_.distance(L)<w/2+6]      # 39.5판: 주차장 들머리(yards.json 의 curb_gap)
            if _dg: o=o.difference(unary_union(_dg))
            if not r['fence']: o=o.intersection(SZP)
            for q in ([o] if o.geom_type=='LineString' else getattr(o,'geoms',[])):
                if q.geom_type=='LineString' and q.length>3: FEN.append(enc(q.simplify(.1).coords))
    # 38판(4차): 인도의 바깥쪽(공원 쪽) 난간. 인도와 그 옆에 붙어 가는 보행길을 한 덩어리로 보고 그 바깥 테두리에 세운다.
    # 보행길·계단이 공원 쪽으로 갈라져 나가는 자리와 다른 찻길이 만나는 자리는 틔운다(선생님 말씀: 인도는 양쪽으로 난간이 있어 바로 공원 쪽으로 갈 수 없다)
    # 39.1판: fence_outer 가 'both' 면 양쪽 인도의 바깥 가장자리에 모두 세운다(선생님 로드뷰 화면 2026년 3월: 아파트 쪽에도 인도와 단지 사이에 검은 울타리)
    for _fo in (['left','right'] if ov.get('fence_outer')=='both' else [ov.get('fence_outer')]):
      if _fo in('left','right'):
            s_=1 if _fo=='right' else -1;sw=r['sr'] if s_>0 else r['sl'];h_=w/2
            zone=L.buffer(s_*(h_+sw+2.6),single_sided=True);core=L.buffer(h_+.3)
            along=[];cross=[];outp=[]
            for L2,r2 in roadg:
                if r2['k'] in CAR or r2 is r or L2.distance(L)>h_+sw+2.6: continue
                ins=L2.intersection(zone).difference(core)
                for q in ([ins] if ins.geom_type=='LineString' else getattr(ins,'geoms',[])):
                    if q.geom_type!='LineString' or q.length<.5: continue
                    (along if (q.length>=7 and r2['k']!='steps') else cross).append(q)
                o2=L2.difference(zone)
                if not o2.is_empty: outp.append(o2)
            A=unary_union([L.buffer(s_*(h_+sw+.2),single_sided=True)]+[q.buffer(1.35,cap_style=2) for q in along]).buffer(.4).buffer(-.4)
            edge=unary_union([g.exterior for g in polys(A)]).difference(L.buffer(h_+sw-.1))
            gaps=[q.buffer(1.9) for q in cross]+[q.buffer(1.9) for q in outp]
            gaps+=[L2.buffer(r2['w']/2+max(r2['sl'],r2['sr'])+1.5) for L2,r2 in roadg if r2['k'] in CAR and r2 is not r and r2['n']!=r['n'] and L2.distance(L)<h_+sw+4]
            gaps+=[g_ for g_ in _YGAPS if g_.distance(L)<h_+sw+6]      # 39.5판: 단지 들머리와 돌계단 마당 앞
            o=edge.difference(unary_union(gaps)).intersection(CIRC)      # 횡단보도 앞이라고 틔우지 않는다(공원 쪽 난간은 횡단보도 뒤에서도 이어진다). 다른 찻길과 만나는 곳은 위의 gaps 가 틔운다
            n_=0
            for q in ([o] if o.geom_type=='LineString' else getattr(o,'geoms',[])):
                if q.geom_type=='LineString' and q.length>3: _F2G.append((r['id'],q.simplify(.1)));FEN2.append(enc(_F2G[-1][1].coords));n_+=1
                elif q.geom_type=='MultiLineString':
                    for q2 in q.geoms:
                        if q2.length>3: _F2G.append((r['id'],q2.simplify(.1)));FEN2.append(enc(_F2G[-1][1].coords));n_+=1
            # 38판(7차): 난간을 다른 난간(다리 난간 따위)까지 잇는 손으로 넣은 선(roads.json 의 fence_outer_links). 큰길 모퉁이처럼 '다른 찻길 자리'라서 틔워진 곳을 메운다
            for _ln in ov.get('fence_outer_links',[]):
                if ov['id'] not in _F2L: FEN2.append(enc([(float(a),float(b)) for a,b in _ln]))
            _F2L.add(ov['id'])
            print('바깥 난간',r['id'],'조각',n_,'틈(갈라지는 길)',len(cross),'붙어 가는 길',len(along))
    # 붉은 포장
    for a,b in ov.get('red_pavement_m',[]) if 'osm_way' in ov else []:
        a-=ov.get('_s0',0);b-=ov.get('_s0',0);a,b=max(0,a),min(L.length,b)
        if b-a>2: RED.append([round((w-.5)*10),enc(_sub(L,a,b).coords)])
    if ov.get('red_near_m') and 'near' in ov:
        e=L.project(Point(ov['near']));a,b=max(0,e-ov['red_near_m']),min(L.length,e+ov['red_near_m'])
        if b-a>2: RED.append([round((w-.5)*10),enc(_sub(L,a,b).coords)])
    # 중앙분리대: 마주 보는 길과의 사이(교차로와 건널목에서는 끊는다). 번호가 작은 길이 맡는다
    if r['med'] and r['gap']>w+1.5:
        mw=r['gap']-w-.6
        if 1.0<mw<14:
            _of=L.offset_curve(r['med']*r['gap']/2).intersection(CIRC);o=_of.difference(_MCUT)
            if _MD: o=o.difference(unary_union(_MD))
            _parts=[(o,0)] if _MFB is None else [(o.difference(_MFB),0),(o.intersection(_MFB),1)]
            for q,kf in [(q_,k_) for o_,k_ in _parts for q_ in ([o_] if o_.geom_type=='LineString' else getattr(o_,'geoms',[]))]:
                # 39.1판: 횡단보도와 교차로 사이에 남는 짧은 토막(26m 안 됨)은 버린다. 교차로 안쪽에 풀 조각이 섬처럼 남던 것
                if q.geom_type=='LineString' and q.length<26 and any(p_.distance(q)<d_+4 for p_,d_ in _jn): continue
                if q.geom_type=='LineString' and q.length>8:
                    MED.append([round(mw*10),enc(q.simplify(.2).coords),kf]);_MD.append(q.buffer(2.5))
                    ti=TTN.index('median') if 'median' in TTN else 0;d=4
                    while d<q.length-3 and not kf:
                        p_=q.interpolate(d);d+=9
                        if mw>=1.2: STT[ti].add((round(p_.x),round(p_.y)))
            # 39.1판: 화단을 끊은 자리(횡단보도 둘레, 교차로 안쪽)는 찻길 바닥으로 메운다. 전에는 두 찻길 사이에 풀밭이 그대로 드러났다
            _f=_of.difference(unary_union(_MD+_MFL)) if (_MD or _MFL) else _of
            for q in ([_f] if _f.geom_type=='LineString' else getattr(_f,'geoms',[])):
                if q.geom_type=='LineString' and q.length>1.5: MFILL.append([round((mw+1.4)*10),enc(q.simplify(.2).coords)]);_MFL.append(q.buffer(2.5))
# ---------- 38판(3차): 학교 둘레 — 거리뷰 조사(docs/v38-survey.md 4차의 S1~S4)대로 ----------
# 돌담은 넓은 잔디 없이 걷는 길 바로 뒤에 붙어 있다. 학교 터(돌담 자리)는 지도 자료 그대로 두고(선생님 말씀), 인도와 돌담 사이를
# '돌담 발치의 적갈색 블록 길 + 받침대 댄 어린 나무를 심은 좁은 풀 띠'로 채운다. 남동 모퉁이와 동쪽 들머리 앞은 통째로 포장한다.
# 폭은 지도 자료의 간격을 따른 것이라 실제(울타리에서 돌담까지 4~5걸음)보다 넓다(어림).
def _foot(L,r,ex=0):
    h=r['w']/2;return unary_union([L.buffer(h+r['sr']+ex,single_sided=True),L.buffer(-(h+r['sl']+ex),single_sided=True),L.buffer(h)])
_yOSM=max(polys(sch.difference(unary_union([L.buffer(r['w']/2+3.6) for L,r in roadg if r['k'] in CAR and L.distance(sch)<20 and r['k']!='service']))),key=lambda p:p.area).simplify(.5)
_SCH=[q for q in _ov('building-sites.json').get('sites',[]) if q.get('id')=='school'][0]
# ---------- 38판(6차): 돌담을 걷는 길 바로 뒤로 옮긴다(선생님 결정. building-sites.json 학교 항목의 wall.line) ----------
# 조사(S1~S3)에서 돌담은 걷는 길 바로 뒤에 붙어 있었다. 담만 옮기면 담과 울타리가 학교 터 밖으로 나가므로(36·37판의 잘못),
# 학교 터의 테두리 자체를 남쪽·남동 모퉁이·동쪽(5길 쪽)에서 걷는 길 뒤까지 넓힌다. 넓힌 띠는 학교 바닥으로 칠하고 터 높이로 올라간다.
_YC=None
def _grow_yard(y0):
    global _YC
    cf=(_SCH.get('wall') or {}).get('line')
    if not cf: return y0
    ko=[]
    for L,r in roadg:
        if r['k'] not in CAR or r['k']=='service' or L.distance(y0)>40: continue
        d=cf['south_from_road_edge_m'] if (r['ov'] or {}).get('id') in cf.get('south_roads',[]) else max(r['sl'],r['sr'])+cf.get('behind_sidewalk_m',.2)
        ko.append(L.buffer(r['w']/2+d))
    ko=unary_union(ko)
    grow=y0.buffer(cf.get('max_m',13)).intersection(unary_union([box(*b) for b in cf['grow_boxes']])).difference(ko)
    y1=max(polys(unary_union([y0,grow]).buffer(.3).buffer(-.3)),key=lambda p:p.area)
    ex=y1.exterior;sc=ex.project(Point(cf['corner']));C=ex.interpolate(sc)
    # 동쪽 끝: 모퉁이에서 담을 따라 east_end_m 간 자리에서 끊는다(그 북쪽은 정원). 담에 수직인 선 너머를 뺀다
    e=cf.get('east_end_m')
    if e:
        c2=[(sc+sg_*e)%ex.length for sg_ in(1,-1)];se=max(c2,key=lambda v:ex.interpolate(v).x);sg_=1 if se==c2[0] else -1
        P=ex.interpolate(se);Q=ex.interpolate((se+sg_*1.5)%ex.length);dx,dz=Q.x-P.x,Q.y-P.y;l_=math.hypot(dx,dz);dx/=l_;dz/=l_
        far=Polygon([(P.x-dz*60,P.y+dx*60),(P.x+dz*60,P.y-dx*60),(P.x+dz*60+dx*200,P.y-dx*60+dz*200),(P.x-dz*60+dx*200,P.y+dx*60+dz*200)])
        y1=max(polys(unary_union([y0,grow.difference(far)]).buffer(.3).buffer(-.3)),key=lambda p:p.area)
        ex=y1.exterior;sc=ex.project(Point(cf['corner']));C=ex.interpolate(sc)
    # 남동 모퉁이는 비스듬히 잘라 넓은 모퉁이 인도를 남긴다
    c=cf.get('corner_cut_m',0)
    if c:
        a_=ex.interpolate((sc-c)%ex.length);b_=ex.interpolate((sc+c)%ex.length)
        y1=max(polys(y1.difference(Polygon([(a_.x,a_.y),(C.x,C.y),(b_.x,b_.y)]).buffer(.02))),key=lambda p:p.area)
        _YC=((a_.x+b_.x)/2,(a_.y+b_.y)/2)
    y1=y1.simplify(.3)
    print('학교 터 넓히기: 넓이',round(y0.area),'→',round(y1.area),'모퉁이',[round(v,1) for v in (_YC or (C.x,C.y))],'테두리',[(round(x,1),round(z,1)) for x,z in y1.exterior.coords])
    return y1
_y0=_grow_yard(_yOSM)
G['school']+=[q for q in polys(_y0.difference(sch)) if q.area>.5]      # 넓힌 띠의 바닥은 학교 바닥
_SE=_SCH.get('side_entrance');SIDEGATE=None
_RF=unary_union([_foot(L,r) for L,r in roadg if r['k'] in CAR and r['k']!='service' and L.distance(_y0)<40]).buffer(.05)
_GAP=_y0.buffer(13.5).difference(_y0).difference(_RF).intersection(box(-60.4,20,130,130)).intersection(_RF.buffer(9.6))
# 지도 자료에는 학교 담 앞을 따라가는 자전거·보행 겸용길이 따로 그려져 있다(남쪽은 인도 바로 뒤, 동쪽은 인도 안쪽). 그 길은 그대로 두고 그 뒤를 채운다.
# 남쪽: 그 길(조사의 '짙은 회색 포장 띠'로 봄) → 좁은 풀 띠(어린 나무) → 적갈색 블록 띠 1.4m → 돌담. 동쪽: 인도 → 풀 띠(어린 나무) → 적갈색 블록 띠 2.3m → 돌담
_CYC=unary_union([L.buffer(r['w']/2) for L,r in roadg if r['k'] not in CAR and r['k']!='steps' and L.distance(_y0)<14 and L.length>20]).buffer(.05)
_SOUTH=box(-61,100.5,13,112)
# 38판(6차): 남쪽은 짙은 회색 띠(겸용길) → 좁은 풀 띠(어린 나무) → 적갈색 블록 띠 1.2m → 돌담. 동쪽은 인도 바로 뒤가 돌담이라 띠가 없다(담 발치의 가는 틈만 포장)
_BAND=unary_union([_y0.buffer(1.2 if _YC else 1.4).difference(_y0).intersection(_SOUTH),_y0.buffer(2.3).difference(_y0).difference(_SOUTH)]).intersection(_GAP).difference(_CYC)
_CORN=_GAP.intersection(Point(*_YC).buffer(12)) if _YC else _GAP.intersection(Point(13,99).buffer(15))
_FORE=Polygon()
if _SE:
    # 동쪽 계단 들머리: 터 테두리에서 at 에 가장 가까운 자리. 계단은 js/world.js 가 그 자리에서 안쪽으로 width×depth 만큼 파서 넣는다(터의 테두리 자체는 그대로)
    _ex=_y0.exterior;_s=_ex.project(Point(_SE['at']));_m=_ex.interpolate(_s);_a=_ex.interpolate(_s-1);_b=_ex.interpolate(_s+1)
    _ux,_uz=_b.x-_a.x,_b.y-_a.y;_l=math.hypot(_ux,_uz);_ux/=_l;_uz/=_l;_nx,_nz=-_uz,_ux      # (_nx,_nz): 테두리에 수직
    if not _y0.contains(Point(_m.x+_nx*2,_m.y+_nz*2)): _nx,_nz=-_nx,-_nz                      # 터 안쪽을 보게
    _w,_d=_SE['width_m'],_SE['depth_m'];_h=_w/2
    SIDEGATE=dict(x=round(_m.x,2),z=round(_m.y,2),ux=round(_ux,4),uz=round(_uz,4),nx=round(_nx,4),nz=round(_nz,4),w=_w,d=_d,lift=_SE.get('lift_tower'),door=_SE.get('small_door'))
    _FORE=_GAP.intersection(Point(_m.x-_nx*2,_m.y-_nz*2).buffer(_SE.get('forecourt_m',11)))
G['pave']+=[q for g_ in (_BAND,_CORN,_FORE) for q in polys(g_) if q.area>1]
# 풀 띠의 어린 나무(받침대): 돌담 발치 길 바로 바깥에 7.5m쯤마다
_STRIP=_GAP.difference(_BAND.buffer(.02)).difference(_CORN).difference(_FORE).difference(_CYC)
_ti=TTN.index('school') if 'school' in TTN else 0;_SCHTREE=[]
for _off,_sel,_mg in ((3.5,None,.7),(1.6 if _YC else 1.8,_SOUTH,.12 if _YC else .15)):      # 동쪽은 담에서 3.5m, 남쪽은 좁은 풀 띠의 가운데
    _tl=_y0.buffer(_off).exterior;_d=3.0
    while _d<_tl.length:
        _p=_tl.interpolate(_d);_d+=7.5
        if (_sel is None)==(not _SOUTH.contains(_p)) and _STRIP.buffer(-_mg).contains(_p): _SCHTREE.append((round(_p.x,1),round(_p.y,1)))
# 38판(6차): 동쪽(5길 쪽)은 돌담이 인도 바로 뒤라 풀 띠가 없다. 조사의 '울타리 뒤 잔디 띠의 받침대 댄 나무'는 인도의 찻길 쪽 가장자리(찻길 끝에서 0.55m)에 7.5m마다 심는다.
# 겸용길이 인도 안에 그려져 있어 보통 가로수는 여기에 서지 않는다. 모퉁이 인도, 횡단보도 앞, 계단 들머리 앞은 비운다
if _YC:
    _sr=(_SCH.get('wall') or {}).get('line',{}).get('south_roads',[])
    for L,r in roadg:
        if r['k'] not in CAR or r['k']=='service' or (r['ov'] or {}).get('id') in _sr or L.distance(_y0)>r['w']/2+max(r['sl'],r['sr'])+1: continue
        for s_ in(-1,1):
            _d=4.0
            while _d<L.length-2:
                x_,z_,dx_,dz_=_side(L,_d,s_*(r['w']/2+.55));_d+=7.5;_p=Point(x_,z_)
                if _y0.distance(_p)>max(r['sl'],r['sr'])+.1 or _y0.contains(_p): continue
                if _p.distance(Point(*_YC))<11 or _ZT.contains(_p) or (SIDEGATE and _p.distance(Point(SIDEGATE['x'],SIDEGATE['z']))<6.5): continue
                _SCHTREE.append((round(x_,1),round(z_,1)))
for _t in _SCHTREE: STT[_ti].add((round(_t[0]),round(_t[1])))
# 남동 모퉁이: 담 발치의 노란 상자 하나, 횡단보도 앞의 큰 그늘막 하나(자리는 어림)
SCHPROPS=[]
if not _CORN.is_empty:
    if _YC:      # 38판(6차): 옮긴 담에 맞춰 노란 상자는 남쪽 담 발치(모퉁이 서쪽)에, 그늘막은 모퉁이 인도 가운데(담에서 3m 넘게 떨어뜨림)에
        _pp=(_SCH.get('wall') or {}).get('line',{})
        _c=_y0.exterior.interpolate(_y0.exterior.project(Point(*_pp.get('ybox_near',[9,107]))));SCHPROPS.append(['ybox',round(_c.x,1),round(_c.y+.55,1),0])
        _sh=_pp.get('shade_at',[17.5,106.1]);SCHPROPS.append(['shade',_sh[0],_sh[1],0])
    else:
        _c=_y0.exterior.interpolate(_y0.exterior.project(Point(12,99.5)));SCHPROPS.append(['ybox',round(_c.x+.5,1),round(_c.y+.6,1),45])
        SCHPROPS.append(['shade',21.5,100.0,0])
# 유치원 동쪽 정원(S4): 완만한 잔디 정원, 굽은 밝은 회색 산책길, 긴 의자, 북쪽 네거리 쪽의 어두운 지붕 쉼터. 자리와 모양은 모두 어림
_GD=_SCH.get('east_garden');_SBEN=[]
if _GD:
    _pp=[tuple(v) for v in _GD['path']]
    for _ in range(2):      # 열린 선을 둥글게(양 끝은 그대로)
        _q=[_pp[0]]
        for a_,b_ in zip(_pp,_pp[1:]): _q+=[(a_[0]*.75+b_[0]*.25,a_[1]*.75+b_[1]*.25),(a_[0]*.25+b_[0]*.75,a_[1]*.25+b_[1]*.75)]
        _pp=_q+[_pp[-1]]
    _pl=LineString(_pp)
    G['plaza']+=polys(_pl.buffer(_GD.get('path_w',1.8)/2,cap_style=1).difference(_y0.buffer(.3)).difference(_RF))
    for x_,z_,y_ in _GD.get('benches',[]): _SBEN.append([round(x_*10),round(z_*10),y_])
    for x_,z_ in _GD.get('trees',[]): STT[TTN.index('civic') if 'civic' in TTN else 0].add((round(x_),round(z_)))
    if _GD.get('shelter'): EXTRA['toys'].append([3,_GD['shelter'][0],_GD['shelter'][1],0])
    # 38판(5차): 받침대를 댄 키 큰 소나무(나무 유형 garden_pine, 받침대는 가로수와 같은 것), 뾰족한 원뿔 상록수(나무 유형 garden_cone), 낮은 둥근 관목(51), 횡단보도 턱의 노란 말뚝(52)
    for x_,z_ in _GD.get('pines',[]):
        STT[TTN.index('garden_pine') if 'garden_pine' in TTN else 0].add((round(x_),round(z_)))
    for x_,z_ in _GD.get('cones',[]): STT[TTN.index('garden_cone') if 'garden_cone' in TTN else 0].add((round(x_),round(z_)))
    for k_,t_ in(('shrubs',51),('bollards',52)):
        for x_,z_ in _GD.get(k_,[]): EXTRA['toys'].append([t_,x_,z_,0])
print('학교 둘레: 돌담 발치 길',round(_BAND.area),'모퉁이',round(_CORN.area),'들머리 앞',round(_FORE.area),'풀 띠',round(_STRIP.area),'나무',len(_SCHTREE),'들머리',SIDEGATE)
# 39.2판: 손으로 심는 나무(data/overrides/buildings.json 의 trees: 나무 유형과 자리). 우체국 옆 인도의 소나무 줄처럼 사진으로 본 것만 적는다
for q in _OVB.get('trees',[]):
    if q['type']=='clear':      # 39.5판: 가로수를 빼는 자리(at 에서 radius_m 안)
        for S_ in STT.values():
            for t_ in [t for t in S_ if any(math.hypot(t[0]-x_,t[1]-z_)<q.get('radius_m',3) for x_,z_ in q['at'])]: S_.discard(t_)
        continue
    if q['type']=='shrub':      # 39.5판: 낮은 둥근 나무(js/playsets.js 의 51번)
        for x_,z_ in q['at']: EXTRA['toys'].append([51,x_,z_,0])
        continue
    for x_,z_ in q['at']: STT[TTN.index(q['type']) if q['type'] in TTN else 0].add((round(x_),round(z_)))
for k_ in sorted(_YTREE):
    if k_ in TTN:
        for x_,z_ in _YTREE[k_]: STT[TTN.index(k_)].add((round(x_),round(z_)))
# 40판: 고가도로 밑에는 키 큰 나무와 가로등을 두지 않는다(바닥판을 뚫고 올라온다)
if FLY:
    for S_ in STT.values():
        for t_ in [t for t in S_ if _FLYP.contains(Point(t))]: S_.discard(t_)
    RLAMP=[q for q in RLAMP if not _FLYP.contains(Point(q[0]/10,q[1]/10))]
ST_=sorted(set().union(*STT.values())) if STT else []
STREET=[]
for ti in sorted(STT):
    fl=[];px=pz=0
    for x,z in sorted(STT[ti]): fl+=[x-px,z-pz];px,pz=x,z
    STREET.append([ti,fl])
fl=[]
# 신호등: 신호가 있는 건널목마다. 차량 신호는 다가오는 쪽 오른편 기둥에서 차로 위로 팔을 뻗고, 보행 신호는 건널목 양 끝에 선다(자리는 표준 배치로 어림)
_big=[L for L,r in roadg if r['k'] in('primary','secondary','trunk')];_BGT=STRtree(_big) if _big else None;_yd=OVZ.get('school_zone',{}).get('yellow_signal_except_near_big_road_m',0)
def _yel(c):
    if not OVZ.get('school_zone',{}).get('yellow_signal'): return False
    P_=Point(c['x'],c['z'])
    return not (_BGT is not None and _yd and any(_big[int(j)].distance(P_)<_yd for j in _BGT.query(P_.buffer(_yd))))
SGV=[];SGP=[]
for k_,c in enumerate(XWR):
    if not c['sig']: continue
    r=c['r'];w=r['w'];ux,uz=c['ux'],c['uz'];rx,rz=-uz,ux;lw=w/r['nl'];sz=2 if (c['sz'] and _yel(c) and _xset.get(c['id'],{}).get('yellow')is not False) else 0      # 43판: 노랑이 아니라고 본 곳(set 의 yellow:false)은 신호등 기둥도 노랗게 하지 않는다
    for sgn,o0,o1 in ([(1,-w/2,w/2)] if r['one'] else [(1,r['c'],w/2),(-1,-w/2,r['c'])]):
        # sgn=1: 길 방향으로 다가오는 차. 기둥은 그 차의 오른쪽
        px,pz=c['x']-ux*sgn*(c['dep']/2+1.2)+rx*sgn*(w/2+.9),c['z']-uz*sgn*(c['dep']/2+1.2)+rz*sgn*(w/2+.9)
        lanes=max(1,round((o1-o0)/lw));arm=min(11,max(3,(o1-o0)-lw/2+.9))
        SGV.append([round(px*10),round(pz*10),round(math.degrees(math.atan2(uz*sgn,ux*sgn))),round(arm*10),min(3,max(1,(lanes+1)//2)),sz|(1 if lanes>=3 else 0),c['id']])
    for sgn in(-1,1):
        px,pz=c['x']+rx*sgn*(w/2+1.3)+ux*sgn*(c['dep']/2-.6),c['z']+rz*sgn*(w/2+1.3)+uz*sgn*(c['dep']/2-.6)
        SGP.append([round(px*10),round(pz*10),round(math.degrees(math.atan2(-rz*sgn,-rx*sgn))),sz,c['id']])

# ---------- 35판: 건널목 후보(조사할 자리). 인도·산책로가 찻길을 가로지르는데 건널목 표시가 없는 곳 ----------
# 여기 나온 자리는 화면에 그리지 않는다. 실제로 횡단보도가 있는지 거리뷰·항공사진으로 본 뒤 crosswalks.json 의 add 에 옮겨 적는다.
XCAND=[];_noauto=OVX.get('no_auto',[])
for L,r in roadg:
    if r['k'] not in('footway','path','cycleway','pedestrian','steps') or r['br']: continue
    for jj in _CT.query(L):
        L2,r2=_car[int(jj)]
        if r2['br']: continue
        q=L.intersection(L2)
        if q.is_empty: continue
        for g in (q.geoms if hasattr(q,'geoms') else [q]):
            g=g if g.geom_type=='Point' else g.representative_point();x,z=g.x,g.y
            if math.hypot(x,z)>RD or any(math.hypot(x-c['x'],z-c['z'])<max(9,c['r']['w']/2+4) for c in XWR): continue
            if any(math.hypot(x-o['at'][0],z-o['at'][1])<o.get('radius_m',8) for o in _noauto): continue
            if any(math.hypot(x-c['x'],z-c['z'])<8 for c in XCAND): continue
            XCAND.append(dict(x=round(x,1),z=round(z,1),road=r2.get('n') or '',road_kind=KIND[kind(r2['k'])],road_w=round(r2['w'],1),path_kind=r['k'],osm_path=str(r['id']).split('_')[0],osm_road=str(r2['id']).split('_')[0],
                dist_from_school=round(math.hypot(x,z)),lat=round(37.18215-z/110980,6),lon=round(127.13923+x/88690,6),status='미확인'))
XCAND.sort(key=lambda c:c['dist_from_school'])
for i,c in enumerate(XCAND): c['id']='cand-%03d'%(i+1);c['kakao_roadview']='https://map.kakao.com/link/roadview/%s,%s'%(c['lat'],c['lon'])
json.dump(dict(note='건널목 후보(자동으로 찾은 것, 미확인). tools/build_data.py 가 다시 만들 때마다 새로 쓴다. 화면에는 그리지 않는다. 실제로 확인한 것만 data/overrides/crosswalks.json 의 add 에 옮긴다.',candidates=XCAND),
    open(os.path.join(OVD,'..','crosswalk-candidates.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
print('건널목',len(XW),'(OSM 점',sum(1 for c in XW if c[7]==0),', OSM 인도 선',sum(1 for c in XW if c[7]==1),', 조사',sum(1 for c in XW if c[7]==2),') 신호',sum(1 for c in XW if c[4]&1),'후보',len(XCAND))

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

BEN+=_SBEN+_YBEN;LAMP+=_YLAMP+[[round(x_*10),round(z_*10)] for x_,z_ in FLAMP]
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
BS=[];BSJ=[];SHEL=set(OVI.get('shelter_seen',[]))
for _q in OVI.get('stops_add',[]): NT[_q['id']]={'highway':'bus_stop','name':_q['name']};N[_q['id']]=(float(_q['at'][0]),float(_q['at'][1]))      # 42판: 지도 자료에 없는 정류장
for _k,_q in OVI.get('stops_move',{}).items():
    if _k in N: N[_k]=(float(_q[0]),float(_q[1]))      # 43판: 자리를 바로잡은 정류장
for n,t in NT.items():
    if t.get('highway')=='bus_stop' and math.hypot(*N[n])<=RD:
        x,z=N[n];near=min(((L,r) for L,r in roadg if r['k'] in CAR and L.distance(Point(x,z))<30),key=lambda a:a[0].distance(Point(x,z)),default=None)
        a=0
        if near:
            q=near[0].interpolate(near[0].project(Point(x,z)));dx,dz=x-q.x,z-q.y;l=math.hypot(dx,dz)
            if l>.3:
                a=math.degrees(math.atan2(dx,dz))
                if l<near[1]['w']/2+1.8: k=(near[1]['w']/2+1.8)/l;x,z=q.x+dx*k,q.y+dz*k
        nm_=(t.get('name') or '버스정류장').replace('(임시)','').strip();nm_=OVI.get('stop_names',{}).get(nm_,nm_);sx=sz_=None;hd=None
        if near:
            L_,r_=near;e_=L_.project(Point(x,z));q=L_.interpolate(e_);dx_,dz_=_dir(L_,e_);sd=1 if (x-q.x)*(-dz_)+(z-q.y)*dx_>0 else -1
            sx,sz_=q.x-dz_*sd*(r_['w']/2-1.6),q.y+dx_*sd*(r_['w']/2-1.6);hd=math.degrees(math.atan2(dz_*sd,dx_*sd))
        BS.append([round(x*10),round(z*10),round(a),nm_,t.get('ref') or 0,round(sx*10) if sx is not None else 0,round(sz_*10) if sx is not None else 0,round(hd) if hd is not None else 0,{'booth':2,'open':3,'solo':4}.get(OVI.get('stop_looks',{}).get(str(t.get('ref') or n),OVI.get('stop_looks',{}).get(str(n))),1 if (t.get('shelter')=='yes' or nm_ in SHEL) else 0)])
        BSJ.append(dict(id='bus-'+(t.get('ref') or n),osm_node=n if not str(n).startswith('add-') else None,name=nm_,ref=t.get('ref'),wait=[round(x,1),round(z,1)],stop=[round(sx,1),round(sz_,1)] if sx is not None else None,heading_deg=round(hd) if hd is not None else None,
            road=(near[1]['n'] if near else None),shelter_tag=t.get('shelter'),bench_tag=t.get('bench'),source='OpenStreetMap' if not str(n).startswith('add-') else '선생님이 주신 노선 지도',confidence='mid',needs_check=True))
SG=[[round(N[n][0]*10),round(N[n][1]*10)] for n,t in NT.items() if t.get('highway')=='traffic_signals' and math.hypot(*N[n])<=RD]
APT_OV=[dict(match=q['match'],**q['style']) for q in _ov('apartments.json').get('complexes',[]) if q.get('style')]
GRADE=[[q['half_width_m'],q['blend_m'],[v for pt in q['line'] for v in pt]]+([1] if q.get('over_low') else []) for q in _ov('terrain.json').get('road_grades',[])]
BRIDGES=[{k:q[k] for k in ('id','a','b','depth_m','bottom_m','top_m','cap_m','tower','roof','plaza') if k in q} for q in _ov('apartments.json').get('bridges',[])]
LOW=[dict(zone=q['zone'],drop=q.get('drop_m',0),shoulder=q['shoulder_m'],slope=q['slope_m'],**({'level':q['level_m'],'both':1 if q.get('both_ways') else 0,**({'over':1} if q.get('over_sites') else {}),**({'after':1} if q.get('after_sites') else {})} if 'level_m' in q else {})) for q in _ov('terrain.json').get('lowlands',[])]      # 39.3판: level_m 이 있으면 그 높이까지 맞춘다
# 38판(3차): 골짜기(물길을 따라 바닥 높이를 적은 선)와 다리(위와 밑을 따로 걷는 곳)의 치수
def _vnode(q,v): return [v[0],v[1],v[2]]+[(v[3+i] if len(v)>3+i else (q['half_m'] if i<2 else q['bank_m'])[i%2]) for i in range(4)]
VALLEY=[dict(P=[_vnode(q,v) for v in q['line']],sh=q['road_guard_m'][0],sl=q['road_guard_m'][1],eh=q['end_guard_m'][0],el=q['end_guard_m'][1]) for q in _ov('terrain.json').get('valleys',[])]
_bs=_ov('terrain.json').get('bridge_spans') or {}
SPANCFG=dict(T=_bs.get('slab_m',1.0),clear=_bs.get('min_clearance_m',2.3),pier=(_bs.get('piers') or {}).get('offset_m',[]),pt=(_bs.get('piers') or {}).get('thick_m',.9))
# 38판: 둥글게 올린 땅(모험놀이터의 모래 언덕). [x, z, 반지름, 높이]
MOUNDS=[b for q in _ov('terrain.json').get('mounds',[]) for b in q['bumps']]
# 올린 땅 위에서는 바닥 그림이 서로 겹치지 않게 아래 것을 도려낸다. 겹친 채로 땅이 굽으면, 그리는 순서가 '평평한 조각 먼저'라서
# 아래 그림(잔디, 청록 바닥)의 굽은 조각이 위 그림(모래)의 평평한 조각을 덮어 버린다
if MOUNDS:
    _mz=unary_union([Point(b[0],b[1]).buffer(b[2]+6) for b in MOUNDS]+_NOLAP)      # 39.3판: 비탈이나 높이를 맞춘 땅에 겹쳐 칠한 바닥(_NOLAP)도 같은 까닭으로 도려낸다
    for i_,k_ in enumerate(ORDER):
        if not any(p.intersects(_mz) for p in G[k_]): continue
        up=[p for k2 in ORDER[i_+1:] for p in G[k2] if p.intersects(_mz)]
        if not up: continue
        U_=unary_union(up).buffer(0);G[k_]=[q for p in G[k_] for q in (polys(p.buffer(0).difference(U_)) if p.intersects(_mz) else [p])]
EXTRA['portals']=[[*q['face'],*q['dir'],q['half_w_m'],q['height_m'],q['shell_len_m'],q['wall_at_m'],q['road_offset_m'],q['floor']] for q in _TUN]      # 39.3판: 찻길 터널의 들머리(js/world.js 의 roadTunnels)
EXTRA['tunnels']=[[*q['a'],*q['b'],q['width_m'],q['height_m']] for q in _ov('terrain.json').get('underpasses',[])]      # 39.3판: 길 밑 통로의 겉모습(js/world.js 의 underpasses)
DECKS=[dict(id=q['id'],line=q['line'],w=q['width_m'],**{k_:q[k_] for k_ in ('level','fall','after') if k_ in q},**({'plaza':q['plaza_m']} if 'plaza_m' in q else {})) for q in _ov('terrain.json').get('decks',[])]
# 38판(7차): 서로 다른 길 토막의 바깥 난간 끝이 3m 안으로 가까우면 짧은 난간으로 잇는다. 한 길을 구간으로 나눠 토막마다 난간을 따로 만들다 보니
# 길이 꺾이는 이음매에 생긴 좁은 틈이다. 같은 토막 안의 틈(갈래 길·계단 자리)은 일부러 틔운 것이라 잇지 않는다
_ends=[(rid,e,g.coords[0 if e==0 else -1]) for rid,g in _F2G for e in (0,1)];_nl=0
for _i in range(len(_ends)):
    for _j in range(_i+1,len(_ends)):
        a,b=_ends[_i],_ends[_j]
        if a[0]==b[0]: continue
        d_=math.hypot(a[2][0]-b[2][0],a[2][1]-b[2][1])
        if .3<d_<3: FEN2.append(enc([a[2],b[2]]));_nl+=1;print('  난간 틈 잇기',[round(v,1) for v in a[2]],[round(v,1) for v in b[2]],round(d_,1))
print('바깥 난간 좁은 틈 이음',_nl)
# 38판: 상가 간판에 쓰는 교육용 가상 상호(실제 가게 이름이 아니다. 간판 그림에만 쓴다)
FAKESHOPS=[q['name'] for q in _ov('shop-signs.json').get('names',[])] if _ov('shop-signs.json').get('use',True) else []      # 38판(7차): use 가 false 면 가게 이름을 쓰지 않는다(간판은 글자 없는 색 판)
print('상가 층수 어림',_NCF[0],'동, 가게 이름',len(FAKESHOPS))
APTGATES=[{k:v for k,v in q.items() if k not in ('source','observed','estimated','confidence','needs_check','note','not_seen')} for q in _ov('apartments.json').get('gates',[])]      # 39.1판: kind(문 모양), span_m(지붕 판 길이), lodge(붙은 1층 건물), text2
APTSHOPS=[r for q in _ov('apartments.json').get('shop_rows',[]) for r in q.get('rows',[])]
for _q in _ov('roads.json').get('free_rails',[]): (FEN3 if _q.get('look')=='white' else FEN2).append(enc([(float(a_),float(b_)) for a_,b_ in _q['line']]))      # 39.3판: 길을 따라가지 않는 난간(인라인 연습장 둘레)
for _q in _MIF: FEN2.append(enc([tuple(p_) for p_ in _q]))      # 40판: 목동 공영주차장 둘레의 낮은 울타리
D=dict(smounds=SMOUNDS,aptGates=APTGATES,aptShops=APTSHOPS,valley=VALLEY,spanCfg=SPANCFG,mounds=MOUNDS,fakeShops=FAKESHOPS,aptOv=APT_OV,bridges=BRIDGES,grade=GRADE,low=LOW,decks=DECKS,r=R,rd=RD,complex=CN,extra=EXTRA,wl=WL,benches=BEN,lamps=LAMP,ground=[[ORDER.index(k),[encpoly(p) for p in G[k]]] for k in ORDER],groundKeys=ORDER,roads=RO,names=names,marks=marks,cross=XW,types=TY,blds=BO,hills=HL,
 treeCell=CELL,treeN=M,trees=base64.b64encode(np.packbits(tm).tobytes()).decode(),street=STREET,treeK=TREEK,treeKN=M3,treeTypes=[dict(OVT['types'][k],key=k) for k in TTN] if OVT.get('types') else [],poi=PO,stops=BS,signals=SG,school=encpoly(sch),
 rlamps=RLAMP,bumps=BUMPS,fences=FEN,fences2=FEN2,fences3=FEN3,railOpen=[[_q['at'][0],_q['at'][1],_q.get('radius_m',3)] for _q in _ov('roads.json').get('rail_openings',[])],red=RED,medians=MED,sigV=SGV,sigP=SGP,crossCand=[[round(c['x']*10),round(c['z']*10),{'motorway':0,'big':1,'mid':2,'small':3}[c['road_kind']]] for c in XCAND],crossFree=[[o['at'][0],o['at'][1],o.get('radius_m',3)] for o in OVX.get('allow_unmarked',[])],landmarks=[dict(key=o['key'],name=o['name'],floors=o.get('floors'),id=o['id']) for o in OVL.get('items',[])])
json.dump(dict(note='정류장 자리 자료. tools/build_data.py가 OpenStreetMap에서 만든다. wait는 기다리는 자리, stop은 버스가 서는 차로 위의 점, heading_deg는 버스가 가는 방향(동쪽 0, 남쪽 90). 모양(지붕, 의자)은 거리뷰로 확인하지 못했다.',stops=sorted(BSJ,key=lambda b:b['id'])),open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','bus-stops.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
KEY=[['화성바른초등학교 교문',None,None]]
for k,n,x,z,h in sorted(PO,key=lambda p:math.hypot(p[2],p[3])):
    if math.hypot(x,z)<=R and (k=='public' or n in('동탄다올공원','다올공원 보호수')) and n not in [q[0] for q in KEY]: KEY.append([n,x,z])
D['key']=KEY
print('주요 장소',KEY)
# 학교 담장: 찻길과 인도를 뺀 안쪽 선. 교문은 북쪽 가운데 오른쪽(기존 3D 탐방의 배치와 같은 자리)
gx,gz=(127.13955-LON0)*KX,-(37.18262-LAT0)*KZ
yard=_y0      # 38판(6차): 학교 터(돌담 자리). 위의 _grow_yard 가 걷는 길 뒤까지 넓힌 것
q=yard.exterior.interpolate(yard.exterior.project(Point(gx,gz)))
D['brLook']=[{k:v for k,v in q.items() if k not in ('source','observed','estimated','confidence','needs_check','note')} for q in _ov('roads.json').get('bridge_looks',[])]      # 39.1판: 다리마다 다른 난간·걷는 띠
D['brGap']=[dict(id=q['id'],near=q['near'],radius_m=q['radius_m']) for q in _ov('roads.json').get('bridge_gaps',[])]      # 39.4판: 땅과 같은 높이인 구간에서 산책길이 가로지르는 자리를 틈으로 남길 긴 다리
D['medFill']=MFILL
D['fly']=FLY
D['pave']=[[q.get('color','brick'),[round(v*10) for p in q['poly'] for v in p]]+([2 if q['cut_paths']=='all' else 1] if q.get('cut_paths') else []) for q in _ov('roads.json').get('paved_patches',[])];D['rcor']=[[*q['at'],*q['a'],*q['b'],q['r_m']] for q in _ov('roads.json').get('round_corners',[])]      # 39.1판: 인도 사이에 남은 풀 조각을 메우는 포장 조각(볼록한 여러모꼴)
D['fence']=enc(list(yard.exterior.coords));D['gate']=[round(q.x,1),round(q.y,1)];D['sideGate']=SIDEGATE;D['schProps']=SCHPROPS;D['pathDark']=[q['box'] for q in _ov('roads.json').get('path_looks',[]) if q.get('color')=='dark']
print('담장',[(round(a),round(b)) for a,b in yard.exterior.coords],'문',D['gate'],'담장과 건물 사이',[round(yard.exterior.distance(b['p']),1) for b in B if b['k']=='mine'])
# 35판: 따로 정한 건물 터(data/overrides/building-sites.json)
try:
    _bs=json.load(open(os.path.join(OVD,'building-sites.json'),encoding='utf8')).get('sites',[])
except FileNotFoundError:
    _bs=[]
D['sites']=[]
for q in _bs:
    poly=[round(v,1) for xy in list(yard.exterior.coords)[:-1] for v in xy] if q['poly']=='school_yard' else q['poly']
    anc=D['gate'] if q.get('anchor')=='gate' else q.get('anchor')
    o={'id':q['id'],'name':q.get('name',''),'poly':poly}
    if anc: o['anchor']=anc
    for k in('level','keep_road','margin_m','blend_m','wall','sunk'):
        if k in q: o[k]=q[k]
    D['sites'].append(o)
s='window.TOWN='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';'
open(sys.argv[2],'w').write('/* 지도 데이터 © OpenStreetMap contributors, ODbL 1.0 - https://www.openstreetmap.org/copyright */\n'+s)
from collections import Counter as _C
print('단지별 건물',_C((CN[c[5]],TY[c[0]]) for c in BO if c[5]>=0 and ('로렌' in CN[c[5]] or '파크릭스' in CN[c[5]] or '38' in CN[c[5]] or '파크아너스' in CN[c[5]])));print('물길',len(WL),'의자',len(BEN),'가로등',len(LAMP));print(len(s)//1024,'KB','건물',len(BO),'층수추정',sum(b['est'] for b in B),Counter(b['k'] for b in B),'길',len(RO),'차선',len(marks),'횡단보도',len(XW),'산',len(HL),'숲나무',int(tm.sum()),'가로수',len(ST_),'이름',Counter(p[0] for p in PO),'정류장',len(BS))
print('학교 건물',[(round(b['c'].x),round(b['c'].y),round(b['p'].area),b['lv']) for b in B if b['k']=='mine'])
gx,gz=(127.13955-LON0)*KX,-(37.18262-LAT0)*KZ
print('교문',gx,gz,[(r['k'],r['n'],round(L.distance(Point(gx,gz)),1)) for L,r in roadg if L.distance(Point(gx,gz))<35])
print('학교 경계',[(round(x),round(z)) for x,z in sch.exterior.coords])
