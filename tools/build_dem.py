"""땅 높이 자료 만들기.
AWS Terrain Tiles(terrarium PNG, 13단계) 9장을 읽어 학교 둘레 ±2640m를 80m 격자로 줄여 data/dem.js로 쓴다.
쓰기: python build_dem.py <타일 폴더> <출력 js>
높이는 학교 자리를 0으로 한 상대 높이(0.1m 단위 정수). 가장자리는 0으로 서서히 낮춘다."""
import sys,math,json,numpy as np
from PIL import Image
Z=13;X0,Y0=6988,3182;LAT0,LON0=37.18215,127.13923;S=80;R=2640
src,out=sys.argv[1],sys.argv[2]
big=np.zeros((768,768))
for i in range(3):
    for j in range(3):
        a=np.array(Image.open(f'{src}/{Z}_{X0+i}_{Y0+j}.png').convert('RGB')).astype(float)
        big[j*256:(j+1)*256,i*256:(i+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
# 부드럽게(자료의 잔 요철을 없앤다)
def blur(a,k):
    for _ in range(k):
        a=(np.roll(a,1,0)+np.roll(a,-1,0)+np.roll(a,1,1)+np.roll(a,-1,1)+a*2)/6
    return a
big=blur(big,5)
def h(x,z):
    lat=LAT0-z/111320;lon=LON0+x/(111320*math.cos(math.radians(LAT0)))
    n=2**Z;tx=((lon+180)/360*n-X0)*256-.5;ty=((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n-Y0)*256-.5
    i,j=int(tx),int(ty);fx,fy=tx-i,ty-j
    return big[j,i]*(1-fx)*(1-fy)+big[j,i+1]*fx*(1-fy)+big[j+1,i]*(1-fx)*fy+big[j+1,i+1]*fx*fy
n=2*R//S+1
RAW=np.array([[h(-R+i*S,-R+j*S) for i in range(n)] for j in range(n)])
def tri(H,x,z):
    u=(x+R)/S;v=(z+R)/S;i=np.clip(np.floor(u).astype(int),0,n-2);j=np.clip(np.floor(v).astype(int),0,n-2);fx=u-i;fz=v-j
    a=H[j,i];b=H[j,i+1];c=H[j+1,i];d=H[j+1,i+1]
    return np.where(fx+fz<=1,a+(b-a)*fx+(c-a)*fz,d+(c-d)*(1-fx)+(b-d)*(1-fz))
FIN=RAW.copy()
# ---------- 시가지 땅 고르기(35판): data/overrides/terrain.json ----------
# 쓰기: python build_dem.py <타일 폴더> <출력 js> [town-data.js] [terrain.json]
if len(sys.argv)>4:
    T=json.loads(open(sys.argv[3],encoding='utf8').read().split('window.TOWN=',1)[1].rstrip().rstrip(';'));OV=json.load(open(sys.argv[4],encoding='utf8'));RG=OV.get('regrade') or {}
    def dec(a):
        o=[];x=z=0
        for k in range(0,len(a),2):
            x+=a[k];z+=a[k+1];o.append((x/10,z/10))
        return np.array(o)
    def along(p,step):
        seg=np.hypot(*(p[1:]-p[:-1]).T);L=np.concatenate([[0],np.cumsum(seg)])
        t=np.arange(0,max(L[-1],step),step);return np.stack([np.interp(t,L,p[:,0]),np.interp(t,L,p[:,1])],1)
    car=[dec(r[4]) for r in T['roads'] if r[0]<=4 and len(r[4])>=4];bl=[dec(b[4][0]) for b in T['blds']]
    pts=np.concatenate([along(p,20) for p in car]+[p for p in bl]).astype(np.float32)
    def stats(H):
        g=[]
        for r in T['roads']:
            if r[0]>3 or len(r[4])<4: continue
            q=along(dec(r[4]),10)
            if len(q)<3: continue
            m=np.hypot(q[:,0],q[:,1])<T['r'];hh=tri(H,q[:,0],q[:,1]);gr=np.abs(np.diff(hh))/10*100;g+=list(gr[m[1:]&m[:-1]])
        d=[]
        for p in bl:
            hh=tri(H,p[:,0],p[:,1]);d.append(hh.max()-hh.min())
        d=np.array(d);return '찻길 경사(%%) 중간 %.1f, 90%% %.1f, 95%% %.1f, 가장 큼 %.1f / 건물 밑 땅 높이 차 1m 넘는 건물 %d, 3m 넘는 건물 %d (모두 %d채)'%(np.percentile(g,50),np.percentile(g,90),np.percentile(g,95),max(g),(d>1).sum(),(d>3).sum(),len(d))
    print('고치기 전:',stats(RAW))
    if RG:
        gx,gz=np.meshgrid(np.arange(n)*S-R,np.arange(n)*S-R);N=np.stack([gx.ravel(),gz.ravel()],1).astype(np.float32);dm=np.full(len(N),1e9,np.float32)
        for a in range(0,len(pts),4000):
            q=pts[a:a+4000];dm=np.minimum(dm,np.sqrt(((N[:,None,:]-q[None,:,:])**2).sum(2)).min(1))
        w=np.clip((RG['far_m']-dm.reshape(n,n))/(RG['far_m']-RG['near_m']),0,1);w=w*w*(3-2*w)
        sg=RG['sigma_m']/S;k=int(sg*3)+1;xs=np.arange(-k,k+1);gw=np.exp(-xs*xs/(2*sg*sg));gw/=gw.sum();P=np.pad(RAW,k,mode='edge')
        B=sum(gw[i]*P[i:i+n,:] for i in range(2*k+1));SM=sum(gw[i]*B[:,i:i+n] for i in range(2*k+1))
        FIN=RAW*(1-w)+SM*w
    for sp in OV.get('spots',[]):
        gx,gz=np.meshgrid(np.arange(n)*S-R,np.arange(n)*S-R);d=np.hypot(gx-sp['at'][0],gz-sp['at'][1]);w=np.clip(1-d/sp['radius_m'],0,1);w=w*w*(3-2*w);FIN=FIN+w*sp['raise_m']
    print('고친 뒤:  ',stats(FIN))
h0=float(tri(FIN,np.array([0.]),np.array([0.]))[0]);vals=[]
for j in range(n):
    for i in range(n):
        x,z=-R+i*S,-R+j*S;d=math.hypot(x,z);w=1 if d<2150 else max(0,(2560-d)/410);w=w*w*(3-2*w)
        vals.append(round((FIN[j,i]-h0)*w*10))
open(out,'w').write('/* 땅 높이: Mapzen/AWS Terrain Tiles 자료를 줄이고, 시가지는 완만하게 고른 것(data/overrides/terrain.json) */\nwindow.DEM='+json.dumps({'s':S,'n':n,'x0':-R,'h':vals},separators=(',',':'))+';\n')
print(n,min(vals)/10,max(vals)/10,len(json.dumps(vals))//1024,'KB')
