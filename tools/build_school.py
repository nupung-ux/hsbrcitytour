#!/usr/bin/env python3
"""학교 탐방(hsbrmap)의 층별 평면과 바깥벽 규칙으로 우리 학교 겉모습 자료를 만든다.
쓰기: build_school.py school_plan.json town-data.js school.js
평면 좌표(x 동쪽, z 남쪽, m)를 지도 위 학교 건물 자리에 맞춰 옮긴다."""
import json,math,sys
from shapely.geometry import Polygon,box,Point
from shapely.ops import unary_union
import shapely
plan=json.load(open(sys.argv[1]));FH=3.6
s=open(sys.argv[2]).read();D=json.loads(s[s.index('window.TOWN=')+12:s.rindex('}')+1])
mi=D['types'].index('mine');tg=[]
for b in D['blds']:
    if b[0]!=mi:continue
    rings=[]
    for r in b[4]:
        pts=[];x=z=0
        for i in range(0,len(r),2):
            x+=r[i];z+=r[i+1];pts.append((x/10,z/10))
        rings.append(pts)
    tg.append(Polygon(rings[0],rings[1:]))
tgt=unary_union(tg)
fl=[unary_union([box(*r) for r in f]).buffer(.3,join_style=2).buffer(-.3,join_style=2) for f in plan['floors']]
allp=unary_union(fl)
ZB=[0,27,58.5,78]
def mk(prm):
    th,tx,sx,a0,a1,a2,a3=prm;A=[a0,a1,a2,a3];c,sn=math.cos(math.radians(th)),math.sin(math.radians(th))
    def wz(z):
        if z<ZB[0]:return A[0]+(z-ZB[0])
        for i in range(3):
            if z<=ZB[i+1]:return A[i]+(z-ZB[i])*(A[i+1]-A[i])/(ZB[i+1]-ZB[i])
        return A[3]+(z-ZB[3])
    def M(x,z):
        X=x*sx;Z=wz(z);return(X*c-Z*sn+tx,X*sn+Z*c)
    return M
def tr(g,M):return shapely.transform(g.segmentize(3),lambda a:[M(x,z) for x,z in a])
def score(prm):
    g=tr(allp,mk(prm));return g.intersection(tgt).area/g.union(tgt).area
b=tgt.bounds;prm=[0,b[0],(b[2]-b[0])/85,b[1],b[1]+27,b[1]+58.5,b[3]];best=score(prm)
for step in(4,2,1,.5,.25,.1):
    for _ in range(40):
        imp=False
        for i in range(7):
            for sg in(1,-1):
                q=list(prm);q[i]+=sg*step*(.01 if i==2 else .5 if i==0 else 1);v=score(q)
                if v>best+1e-6:best,prm,imp=v,q,True
        if not imp:break
print('맞춤',round(best,3),[round(v,2) for v in prm],file=sys.stderr)
M=mk(prm)
def mat(f,x,z,nx,nz):
    if nz<0 and z<3.6:
        if x>=80:return'twr'
        if x<38:return'stone' if f==0 else'met0'
        if x<42.5:return'gsm'
        if x<47.5:return'rbr'
        if x<54.5:return'gsm'
        if x<64.5:return'plain' if f==0 else'bge'
        return'plain' if f==0 else'grey'
    if nx<0 and x<13 and z<47:
        if f==0:return'stone'
        return'rbr' if z<8 else'gpan' if z<26 else'gsm'
    if nz>0 and 25.5<z<27.5 and 42<x<85:
        if f==0:return'gstw'
        return'met0' if f>=2 and x>=72.5 else'gbkw'
    if nx>0 and 84<x<85.5 and 8<z<27:
        if f==0:return'gst'
        return'met0' if f>=2 and z>=20.5 else'gbk'
    if nx>0 and 84<x<86 and 58<z<79:
        if f==0:return'gst'
        return'met0' if f>=2 and z>=70 else'gbk'
    if f==0:return'base'
    if x<38.2 and z<47 and f<=2:return'plain'
    if nz>0 and z>73:
        if 37.9<x<42.6:return'glass'
        if f==1:return'spk'
        if x<4.6 or x>72:return'metal'
        if x<37.9:return'red'
        if x<51 and f>=3:return'yel'
        return'redn'
    return'grey'
KINDS=[];walls=[];caps=[]
def kid(k):
    if k not in KINDS:KINDS.append(k)
    return KINDS.index(k)
R=lambda v:round(v,2)
def edges(P):
    for p in getattr(P,'geoms',[P]):
        for ring in [p.exterior]+list(p.interiors):
            c=list(ring.coords)
            for i in range(len(c)-1):
                (x0,z0),(x1,z1)=c[i],c[i+1];l=math.hypot(x1-x0,z1-z0)
                if l<.05:continue
                dx,dz=(x1-x0)/l,(z1-z0)/l;nx,nz=dz,-dx
                if P.contains(Point((x0+x1)/2+nx*.15,(z0+z1)/2+nz*.15)):nx,nz=-nx,-nz
                yield x0,z0,dx,dz,l,nx,nz
def emit(lst,f,x0,z0,dx,dz,a,b,nx,nz,k):
    p=M(x0+dx*a,z0+dz*a);q=M(x0+dx*b,z0+dz*b)
    wn=M(x0+dx*a+nx,z0+dz*a+nz);ex,ez=q[0]-p[0],q[1]-p[1]
    if ez*(wn[0]-p[0])-ex*(wn[1]-p[1])<0:p,q=q,p   # 바깥쪽이 (dz,-dx)가 되게
    lst.append([f,R(p[0]),R(p[1]),R(q[0]),R(q[1])]+([k] if k is not None else[]))
for f,P in enumerate(fl):
    up=fl[f+1] if f+1<len(fl) else None
    for x0,z0,dx,dz,l,nx,nz in edges(P):
        n=max(1,int(math.ceil(l/.25)));run=None
        for i in range(n+1):
            if i<n:
                t=(i+.5)*l/n;px,pz=x0+dx*t,z0+dz*t
                k=mat(f,px-nx*.25,pz-nz*.25,nx,nz);c=not(up is not None and up.contains(Point(px-nx*.3,pz-nz*.3)))
                key=(k,c)
            else:key=None
            if run and run[0]!=key:
                a,bb=run[1]*l/n,i*l/n;emit(walls,f,x0,z0,dx,dz,a,bb,nx,nz,kid(run[0][0]))
                if run[0][1]:emit(caps,f,x0,z0,dx,dz,a,bb,nx,nz,None)
                run=None
            if key and not run:run=[key,i]
roofs=[]
for f,P in enumerate(fl):
    top=P if f+1==len(fl) else P.difference(fl[f+1].buffer(.01))
    if top.is_empty:continue
    zs=sorted(set(round(z,3) for p in getattr(top,'geoms',[top]) for r in [p.exterior]+list(p.interiors) for _,z in r.coords))
    for a,bz in zip(zs,zs[1:]):
        st=top.intersection(box(-999,a,999,bz))
        for g in getattr(st,'geoms',[st]):
            if g.geom_type!='Polygon' or g.area<.05:continue
            x0,_,x1,_=g.bounds;q=[M(x0,a),M(x1,a),M(x1,bz),M(x0,bz)]
            roofs.append([f]+[R(v) for p in q for v in p])
YS,YN0,YN1,YXN,YXS=56.3,32.4,34.3,61.3,54.6
YX=lambda z:YXS+(YS-z)*(YXN-YXS)/(YS-YN1)
yel=[R(v) for p in[(51.05,YN0),(YXN,YN1),(YXS,YS),(51.05,YS)] for v in M(*p)]
ycol=[R(v) for z in[35.6,40.6,45.2,49.05,55.5] for v in M(YX(z)-.6,z)]
kin=[R(v) for p in[(89.5,-1.7),(108,-1.7),(108,35.5),(89.5,35.5)] for v in M(*p)]
twr=[R(v) for p in[(80.6,0),(84.4,0)] for v in M(*p)]
fp=tr(allp.buffer(.01),M);fp=max(getattr(fp,'geoms',[fp]),key=lambda g:g.area).simplify(.05)
foot=[[R(v) for q in list(r.coords)[:-1] for v in q] for r in[fp.exterior]+list(fp.interiors)]
out={'foot':foot,'fh':FH,'kinds':KINDS,'walls':walls,'caps':caps,'roofs':roofs,'yellow':yel,'ycol':ycol,'kinder':kin,'tower':twr}
open(sys.argv[3],'w').write('/* 우리 학교 겉모습: tools/build_school.py가 만든 파일. 손으로 고치지 않는다 */\nwindow.SCHOOL='+json.dumps(out,separators=(',',':'))+';\n')
print(len(walls),'벽',len(caps),'난간',len(roofs),'지붕',KINDS,file=sys.stderr)
