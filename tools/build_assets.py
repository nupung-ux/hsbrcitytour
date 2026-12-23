#!/usr/bin/env python3
"""Poly Haven(CC0) 사진 재질을 사이트에서 쓸 작은 그림으로 만든다.
쓰기: build_assets.py assets/src js/assets.js
- 바닥 재질: 512px로 줄이고 평균 밝기를 맞춘다(지도 색을 곱해 쓰므로)
- 잎: 낱장 잎 사진을 가지에 뿌려 잎 묶음 그림(2x2 칸)을 만든다
- 결과는 data: 주소로 js 파일 하나에 담는다(파일을 그냥 열어도 그림이 뜬다)"""
import sys,io,base64,math,random
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
SRC,OUT=sys.argv[1],sys.argv[2];out={}
def put(name,im,fmt,**kw):
    b=io.BytesIO();im.save(b,fmt,**kw);out[name]='data:image/%s;base64,'%fmt.lower()+base64.b64encode(b.getvalue()).decode();print(name,im.size,len(b.getvalue())//1024,'KB',file=sys.stderr)
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
enc=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.clip(a,0,None)**(1/2.4)-.055)
def ground(name,src,size=512,keep=.35,q=78):
    im=Image.open(f'{SRC}/{src}_diff_1k.jpg').convert('RGB').resize((size,size),Image.LANCZOS);a=lin(np.asarray(im)/255.)
    m=a.reshape(-1,3).mean(0);g=m.mean();t=m*keep+g*(1-keep)   # 색을 조금 남기고 평균을 0.5로
    a=a/m*(t/g)*.5;put(name,Image.fromarray((np.clip(enc(a),0,1)*255).astype('uint8')),'JPEG',quality=q)
ground('grass','grass_ground',keep=.18);ground('forest','forest_leaves_02');ground('asphalt','asphalt_02',keep=.2);ground('pavers','concrete_pavers',keep=.2)
ground('sand','playground_sand',keep=.3);ground('brick','red_brick_pavers',keep=.25)
for n,s in(('bark','japanese_zelkova_bark'),('barkpine','pine_bark')):
    im=Image.open(f'{SRC}/{s}_diff_1k.jpg').convert('RGB').resize((256,256),Image.LANCZOS);a=lin(np.asarray(im)/255.);m=a.reshape(-1,3).mean(0);a=a/m.mean()*.5
    put(n,Image.fromarray((np.clip(enc(a),0,1)*255).astype('uint8')),'JPEG',quality=80)
def sprites(diff,alpha,minpx=1500):
    d=Image.open(f'{SRC}/{diff}').convert('RGB');a=Image.open(f'{SRC}/{alpha}').convert('L');m=np.asarray(a)>128;H,W=m.shape;lab=np.zeros((H,W),int);n=0;res=[]
    for y in range(0,H,4):
        for x in range(0,W,4):
            if m[y,x] and not lab[y,x]:
                n+=1;st=[(y,x)];lab[y,x]=n;x0=x1=x;y0=y1=y;c=0
                while st:
                    cy,cx=st.pop();c+=1;x0=min(x0,cx);x1=max(x1,cx);y0=min(y0,cy);y1=max(y1,cy)
                    for dy,dx in((2,0),(-2,0),(0,2),(0,-2)):
                        ny,nx=cy+dy,cx+dx
                        if 0<=ny<H and 0<=nx<W and m[ny,nx] and not lab[ny,nx]:lab[ny,nx]=n;st.append((ny,nx))
                if c*4>minpx:
                    box=(max(0,x0-3),max(0,y0-3),min(W,x1+4),min(H,y1+4));s=d.crop(box).convert('RGBA');s.putalpha(a.crop(box));res.append(s)
    return res
def tint(s,mul,sat=1.0):
    a=np.asarray(s).astype(float);rgb=a[...,:3]*np.array(mul);g=rgb.mean(-1,keepdims=True);rgb=g+(rgb-g)*sat;a[...,:3]=np.clip(rgb,0,255);return Image.fromarray(a.astype('uint8'),'RGBA')
def bleed(im,base=None):
    a=np.asarray(im).copy();m=a[...,3]>40;col=np.array(base) if base else a[m][:,:3].mean(0);a[...,:3][~m]=col;return Image.fromarray(a,'RGBA')
leaves=sprites('island_tree_02_leaves_diff_1k.jpg','island_tree_02_leaves_alpha_1k.png');firs=sprites('fir_tree_01_twig_diff_1k.jpg','fir_tree_01_twig_alpha_1k.png',3000)
firs=[s for s in firs if 60<s.size[0]<420 and 60<s.size[1]<420]
print(len(leaves),'잎',len(firs),'침엽 가지',file=sys.stderr)
def cluster(R,S,mul,sat,n,lmin,lmax,twig='#5b4630',fill=.86):
    """한 칸: 가운데에서 뻗은 잔가지에 잎을 단다"""
    im=Image.new('RGBA',(S,S),(0,0,0,0));dr=ImageDraw.Draw(im);pts=[]
    for k in range(5):
        a=R.uniform(0,6.283);r=S*.5*fill*R.uniform(.75,1);x,y=S/2,S/2
        for t in range(1,9):
            nx=S/2+math.cos(a+math.sin(t*.7+k)*.25)*r*t/8;ny=S/2+math.sin(a+math.sin(t*.7+k)*.25)*r*t/8;dr.line([x,y,nx,ny],fill=twig,width=max(1,int(S/110*(1-t/10)+1)));x,y=nx,ny;pts.append((x,y,a))
    order=[]
    for i in range(n):
        if i<len(pts)*2:x,y,a=pts[i%len(pts)];x+=R.uniform(-.06,.06)*S;y+=R.uniform(-.06,.06)*S;a+=R.uniform(-1.1,1.1)
        else:
            a=R.uniform(0,6.283);r=S*.5*fill*math.sqrt(R.random());x=S/2+math.cos(a)*r;y=S/2+math.sin(a)*r;a+=R.uniform(-1,1)
        order.append((x,y,a))
    for x,y,a in order:
        s=R.choice(leaves);L=S*R.uniform(lmin,lmax);sc=L/max(s.size);s2=s.resize((max(2,int(s.size[0]*sc)),max(2,int(s.size[1]*sc))),Image.LANCZOS)
        b=R.uniform(.72,1.18);s2=tint(s2,[mul[0]*b,mul[1]*b,mul[2]*b],sat).rotate(-math.degrees(a)+90+R.uniform(-25,25),expand=True,resample=Image.BICUBIC)
        px=min(max(0,int(x-s2.size[0]/2)),S-s2.size[0]);py=min(max(0,int(y-s2.size[1]/2)),S-s2.size[1])
        if px>=0 and py>=0:im.alpha_composite(s2,(px,py))
    return im
def atlas(name,seed,mul,sat,n,lmin,lmax,base):
    R=random.Random(seed);im=Image.new('RGBA',(512,512),(0,0,0,0))
    for c in range(4):im.paste(cluster(R,248,mul,sat,n,lmin,lmax),((c%2)*256+4,(c//2)*256+4))
    put(name,bleed(im,base),'WEBP',quality=82,method=6)
atlas('leaf_broad',11,[1.0,1.08,.86],1.0,170,.17,.27,[86,118,52])
atlas('leaf_birch',23,[1.25,1.22,.7],.95,170,.12,.19,[128,150,60])
atlas('leaf_maple',37,[1.75,.62,.42],1.2,160,.16,.25,[150,66,40])
# 침엽수: 가지 사진을 칸마다 두세 개
R=random.Random(5);im=Image.new('RGBA',(512,512),(0,0,0,0))
for c in range(4):
    cell=Image.new('RGBA',(248,248),(0,0,0,0))
    for k in range(6):
        s=R.choice(firs);sc=R.uniform(150,225)/max(s.size);s2=tint(s.resize((int(s.size[0]*sc),int(s.size[1]*sc)),Image.LANCZOS),[.8,.95,.82]).rotate(R.uniform(0,360),expand=True,resample=Image.BICUBIC)
        x=R.randint(0,max(0,248-s2.size[0]));y=R.randint(0,max(0,248-s2.size[1]))
        if s2.size[0]<=248 and s2.size[1]<=248:cell.alpha_composite(s2,(x,y))
    im.paste(cell,((c%2)*256+4,(c//2)*256+4))
put('leaf_pine',bleed(im,[52,84,50]),'WEBP',quality=82,method=6)
# 나무 한 그루의 잎 덩어리(멀리 있는 나무용): 둥글게 빽빽이, 위는 밝고 아래 안쪽은 어둡게
R=random.Random(77);S=512;im=Image.new('RGBA',(S,S),(0,0,0,0))
for i in range(1500):
    a=R.uniform(0,6.283);r=math.sqrt(R.random())*S*.47;x=S/2+math.cos(a)*r;y=S*.5+math.sin(a)*r*.9;t=i/1500
    s=R.choice(leaves);sc=S*R.uniform(.045,.075)/max(s.size);up=1-y/S;b=(.5+.62*t*(.5+.5*up))*R.uniform(.85,1.15)
    s2=tint(s.resize((max(2,int(s.size[0]*sc)),max(2,int(s.size[1]*sc))),Image.LANCZOS),[1.0*b,1.1*b,.85*b]).rotate(R.uniform(0,360),expand=True,resample=Image.BICUBIC)
    px,py=int(x-s2.size[0]/2),int(y-s2.size[1]/2)
    if px>=0 and py>=0 and px+s2.size[0]<=S and py+s2.size[1]<=S:im.alpha_composite(s2,(px,py))
im=bleed(im,[70,100,45]);ImageDraw.Draw(im).rectangle([492,492,511,511],fill=(92,70,50,255));put('crown',im,'WEBP',quality=80,method=6)
# 풀 포기: 원본 그림에서 포기를 하나씩 잘라, 뿌리가 칸 바닥에 닿게 네 칸(128x128)에 나란히 놓는다
g=Image.open(f'{SRC}/grass_medium_01_diff_1k.jpg').convert('RGB');ga=Image.open(f'{SRC}/grass_medium_01_Alpha_1k.png').convert('L')
def cut(box,light=0):
    t=g.crop(box).convert('RGBA');t.putalpha(ga.crop(box));q=np.asarray(t).copy()
    if light:q[...,3][q[...,:3].max(-1)<light]=0   # 겹쳐 찍힌 어두운 잎 조각은 버린다
    from scipy import ndimage
    lab,n=ndimage.label(q[...,3]>60);sz=ndimage.sum(q[...,3]>60,lab,range(1,n+1));q[...,3][np.isin(lab,[i+1 for i,v in enumerate(sz) if v<60])]=0;q[...,3][lab==0]=0
    t=Image.fromarray(q,'RGBA');bb=t.getchannel('A').point(lambda v:255 if v>60 else 0).getbbox();return t.crop(bb)
def fit(t,w,h):
    k=min(w/t.size[0],h/t.size[1]);return t.resize((max(1,round(t.size[0]*k)),max(1,round(t.size[1]*k))),Image.LANCZOS)
im=Image.new('RGBA',(512,128),(0,0,0,0))
for c,box in enumerate([(195,765,510,908),(20,893,205,1008),(250,905,505,1012),(588,885,805,1012)]):
    t=fit(cut(box),124,124);im.alpha_composite(t,(c*128+(128-t.size[0])//2,128-t.size[1]))
put('tuft',bleed(tint(im,[1.05,1.12,.9]),[84,104,52]),'WEBP',quality=84,method=6)
# 갈대와 키 큰 풀: 이삭 달린 줄기를 몇 개씩 모아 한 포기로(네 칸, 128x256)
stalks=[cut(b,96) for b in [(835,8,905,172),(940,15,1005,205),(955,228,1015,565),(505,318,592,602),(685,295,725,565)]]
im=Image.new('RGBA',(512,256),(0,0,0,0));R=random.Random(5)
for c in range(4):
    for k in range(5):
        t=R.choice(stalks);hh=R.uniform(150,250);t=fit(t,60,hh)
        if R.random()<.5:t=t.transpose(Image.FLIP_LEFT_RIGHT)
        t=t.rotate(R.uniform(-9,9),resample=Image.BICUBIC,expand=True);x=c*128+int(R.uniform(6,122-t.size[0]));im.alpha_composite(t,(x,256-t.size[1]))
    t=fit(cut((20,893,205,1008)),120,70);im.alpha_composite(t,(c*128+4,256-t.size[1]))
put('reed',bleed(tint(im,[1.12,1.08,.82]),[120,118,70]),'WEBP',quality=84,method=6)
open(OUT,'w').write('/* 사진 재질: Poly Haven(polyhaven.com)의 CC0 자료로 tools/build_assets.py가 만든 파일. 손으로 고치지 않는다 */\nwindow.ASSETS={\n'+',\n'.join(f'{k}:"{v}"' for k,v in out.items())+'\n};\n')
