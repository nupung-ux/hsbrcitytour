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
n=2*R//S+1;h0=h(0,0);vals=[]
for j in range(n):
    for i in range(n):
        x,z=-R+i*S,-R+j*S;d=math.hypot(x,z);w=1 if d<2150 else max(0,(2560-d)/410);w=w*w*(3-2*w)
        vals.append(round((h(x,z)-h0)*w*10))
open(out,'w').write('/* 땅 높이: Mapzen/AWS Terrain Tiles 자료를 줄인 것 */\nwindow.DEM='+json.dumps({'s':S,'n':n,'x0':-R,'h':vals},separators=(',',':'))+';\n')
print(n,min(vals)/10,max(vals)/10,len(json.dumps(vals))//1024,'KB')
