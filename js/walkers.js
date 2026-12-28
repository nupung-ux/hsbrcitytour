/* 걷는 사람의 몸과 걸음(40판). 어디로 걷는지는 js/life.js 가 정하고, 여기서는 그 사람을 그리기만 한다.
   모두 꾸민 사람이다(실제 사람을 본뜨지 않는다). 생김새는 주인공(js/avatars.js)과 같은 풍의 둥근 모형이다.

   39.5판의 잘못: 팔·다리·손·신발이 한 도형(반지름 .5, 길이 1 인 캡슐을 .5 내린 것)을 같이 썼다. 이 도형은 위로 +.5, 아래로 -1.5 까지 뻗어서
   길이 .66 인 다리가 골반 위로 .33, 땅 밑으로 .33 더 나왔다. 바지가 등을 뚫고, 바짓단이 신발을 덮고, 팔이 어깨 위로 솟은 까닭이다.
   또 몸통은 발밑을 가운데로 기울이는데 머리·팔·다리는 따로 어림해 옮겨서, 숙이면 서로 어긋났다.

   40판의 약속
   - 길이는 키 1 을 기준으로 적는다(어른이 1, 전체 높이 약 1.73m). 앞은 -z, 오른쪽은 +x, 땅은 y=0.
   - 팔다리 도형은 관절에서 관절까지가 꼭 y 0 ~ -1 이고, 둥근 이음매만 그 밖으로 조금 나온다(돌려도 이음매가 관절 자리에 그대로 있다).
   - 골반이 몸의 가운데다. 몸통은 골반에서 기울고, 목·어깨·가방은 기울어진 몸통 위의 자리에서 셈한다.
   - 발은 먼저 땅에 놓을 자리를 정하고 무릎은 그 자리에 맞춰 굽힌다. 디딘 발은 몸이 나아간 만큼 똑같이 뒤로 가므로 미끄러지지 않는다 */
(function(){
const T=THREE,PI=Math.PI;
const L1=.34,L2=.325,HA=.075,HIP=L1+L2+HA;      /* 넓적다리, 종아리, 발목 높이, 다리를 다 폈을 때의 골반 관절 높이 */
const PEL=.06,NECK=.468,SHX=.186,SHY=.352,HR=.235;      /* 관절에서 골반 가운데까지, 골반에서 목·어깨까지, 머리 크기 */
const HEEL=.05,TOE=.135;      /* 발목에서 뒤꿈치·발끝까지(땅에 닿는 곳) */
let N=0,mHead,mHair,mCap,mTorso,mHip,mLimb,mShoe,mHand,mPack,mBlob,all=[],who=[];
/* ---- 도형 ---- */
const W1=new T.Color(1,1,1),gray=v=>new T.Color(v,v,v);
/* 여러 조각을 한 도형으로. 색은 곱해지는 색(옷 색·살색에 곱한다) */
function weld(list){const P=[],Nn=[],C=[],I=[];for(const[g,c]of list){const p=g.attributes.position,n=g.attributes.normal,b=P.length/3;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));Nn.push(n.getX(i),n.getY(i),n.getZ(i));const k=typeof c==='function'?c(p.getX(i),p.getY(i),p.getZ(i)):c||W1;C.push(k.r,k.g,k.b);}
    if(g.index)for(const i of g.index.array)I.push(i+b);else for(let i=0;i<p.count;i++)I.push(i+b);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g;}
/* 타원체: 가운데, 반지름, 가로·세로 마디, 기울기(x, z) */
const egg=(x,y,z,a,b,c,w,h,rx,rz)=>{const g=new T.SphereGeometry(1,w||8,h||6);g.scale(a,b,c);if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);g.translate(x,y,z);return g;};
/* 돌린 모양: [반지름, 높이] 를 아래에서 위로. 앞뒤는 dz 배로 눌러 납작하게 */
const turned=(pts,seg,dz)=>{const g=new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),seg);if(dz)g.scale(1,1,dz);g.computeVertexNormals();
  /* 돌려 만든 도형은 처음과 끝이 만나는 줄에 꼭짓점이 두 벌이다. 법선을 맞춰 솔기가 안 보이게 한다 */
  const n=g.attributes.normal,m=pts.length,e=seg*m;for(let i=0;i<m;i++){const x=n.getX(i)+n.getX(e+i),y=n.getY(i)+n.getY(e+i),z=n.getZ(i)+n.getZ(e+i),l=Math.hypot(x,y,z)||1;n.setXYZ(i,x/l,y/l,z/l);n.setXYZ(e+i,x/l,y/l,z/l);}return g;};
function build(){
  const G={},ink=new T.Color(.12,.09,.12);
  /* 머리(살색): 목 아래쪽이 원점이다. 목은 몸통 속으로 조금 들어간다. 눈·볼·입은 살색에 곱하는 색으로 칠한다 */
  {const c=.96,l=[[egg(0,c,0,1,.93,.94,14,10)],[turned([[.42,-.42],[.38,0],[.36,.3]],8),gray(.93)]];
    for(const s of[-1,1]){l.push([egg(s*.97,c-.04,.02,.14,.2,.16,5,4)],[egg(s*.34,c-.03,-.862,.075,.115,.05,6,5),ink],[egg(s*.32,c+.015,-.905,.026,.034,.02,5,3),new T.Color(3,3,3)],[egg(s*.56,c-.24,-.725,.125,.075,.05,6,4,.2),new T.Color(1,.72,.68)]);}
    l.push([egg(0,c-.12,-.935,.05,.045,.05,5,4),new T.Color(1,.93,.9)]);
    for(let i=-2;i<=2;i++)l.push([egg(i*.045,c-.3+i*i*.0085,-.895+i*i*.004,.032,.022,.02,4,3),new T.Color(.62,.3,.28)]);
    G.head=weld(l);}
  /* 머리카락 셋: 짧은 머리, 단발, 묶은 머리. 머리통보다 조금 큰 껍질을 뒤로 물려 씌우고 앞머리를 얹는다 */
  {const c=.96,cap=()=>{const g=new T.SphereGeometry(1,12,7,0,2*PI,0,2.0);g.rotateX(.62);g.scale(1.045,.98,1.0);g.translate(0,c+.13,.13);return[g];},
      fringe=l=>l.map(([x,y,t])=>[egg(x,c+y,-.94*Math.sqrt(Math.max(.1,1-y*y/.865-x*x))+.12,.33,.27,.2,8,5,.45,t)]);
    G.hairA=weld([cap(),...fringe([[-.5,.47,.5],[-.1,.57,.35],[.36,.55,.3]]),[egg(-.9,c+.1,-.12,.13,.24,.2,5,4)],[egg(.9,c+.1,-.12,.13,.24,.2,5,4)]]);
    G.hairB=weld([cap(),...fringe([[-.5,.44,.45],[0,.52,0],[.5,.44,-.45]]),[egg(-.9,c-.2,.12,.27,.66,.52,7,5,0,-.06)],[egg(.9,c-.2,.12,.27,.66,.52,7,5,0,.06)],[egg(0,c-.2,.55,.84,.68,.46,8,5)]]);
    G.hairC=weld([cap(),...fringe([[-.5,.47,.5],[-.05,.57,.1],[.45,.5,-.5]]),[egg(-.9,c+.05,-.1,.12,.3,.2,5,4)],[egg(.9,c+.05,-.1,.12,.3,.2,5,4)],[egg(0,c+.3,1.12,.17,.17,.15,6,4),gray(.6)],[egg(0,c-.12,1.3,.26,.5,.25,7,5,-.28)]]);}
  /* 챙 모자(운동하는 사람, 어르신 몇 분) */
  {const c=.96,g=new T.SphereGeometry(1,12,5,0,2*PI,0,1.5);g.scale(1.1,.86,1.08);g.translate(0,c+.34,.08);const b=egg(0,c+.4,-.98,.62,.05,.52,8,3,.12);G.cap=weld([[g],[b,gray(.86)],[egg(0,c+1.2,.08,.08,.05,.08,5,3),gray(.86)]]);}
  /* 윗옷: 골반 가운데가 원점. 어깨는 비스듬하고 밑단이 바지 허리를 덮는다 */
  G.torso=weld([[turned([[.12,-.1],[.18,-.095],[.19,-.06],[.186,.05],[.193,.16],[.203,.27],[.203,.335],[.178,.395],[.115,.448],[.086,.485],[.0,.47]],12,.76),(x,y)=>y<-.05?gray(.88):y>.45?gray(.84):W1]]);
  /* 바지 허리(골반) */
  G.hip=weld([[turned([[0,-.135],[.09,-.13],[.15,-.1],[.172,-.04],[.168,.05],[0,.06]],10,.76)]]);
  /* 팔다리 마디 하나: 위 관절 y=0, 아래 관절 y=-1 */
  G.limb=weld([[turned([[0,-1.17],[.26,-1.14],[.4,-1.05],[.435,-.95],[.47,-.5],[.5,-.06],[.44,.1],[.27,.19],[0,.225]],8)]]);
  /* 신발: 발목이 원점, 밑창은 y=-HA. 둥근 신발을 밑창 높이에서 평평하게 잘랐다 */
  {const g=new T.SphereGeometry(1,10,7);g.scale(.056,.08,.112);g.translate(0,-.062,-.046);const p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<-HA)p.setY(i,-HA);g.computeVertexNormals();G.shoe=weld([[g,(x,y)=>y<-.0745?gray(.55):W1],[egg(0,-.062,-.046,.0585,.012,.1145,10,3),new T.Color(1.25,1.25,1.22)]]);}
  /* 손: 손목이 원점, 엄지 쪽이 앞 */
  G.hand=weld([[egg(0,-.035,0,.041,.055,.046,7,5)],[egg(0,-.022,-.042,.017,.026,.018,5,3)]]);
  /* 책가방: 윗옷과 같은 원점(같이 기운다). 끈은 어깨를 감는다 */
  {const l=[[egg(0,.225,.182,.155,.195,.1,10,8)],[egg(0,.155,.262,.112,.085,.045,8,5),gray(.86)],[egg(0,.42,.2,.05,.02,.03,5,3),gray(.7)]];for(const s of[-1,1]){const t=new T.TorusGeometry(.15,.015,4,10,PI*1.3);t.scale(.93,1,2);t.rotateY(PI/2);t.rotateX(.25);t.translate(s*.112,.275,.0);l.push([t,gray(.72)]);}G.pack=weld(l);}
  G.blob=new T.CircleGeometry(1,12);G.blob.rotateX(-PI/2);return G;}
/* ---- 자리 적기 ----
   몸 좌표의 (lx,ly,lz) 에 놓고 x 축으로 th(앞으로 +), z 축으로 ph 만큼 돌린 뒤 몸 방향(C,S)으로 돌린다 */
let X=0,Y=0,Z=0;
function put(m,j,lx,ly,lz,th,ph,sx,sy,sz,C,S){const a=m.instanceMatrix.array,k=j*16,ct=Math.cos(th),st=Math.sin(th),cp=ph?Math.cos(ph):1,sp=ph?Math.sin(ph):0;
  a[k]=(C*cp+S*st*sp)*sx;a[k+1]=ct*sp*sx;a[k+2]=(C*st*sp-S*cp)*sx;a[k+3]=0;
  a[k+4]=(S*st*cp-C*sp)*sy;a[k+5]=ct*cp*sy;a[k+6]=(S*sp+C*st*cp)*sy;a[k+7]=0;
  a[k+8]=S*ct*sz;a[k+9]=-st*sz;a[k+10]=C*ct*sz;a[k+11]=0;
  a[k+12]=X+lx*C+lz*S;a[k+13]=Y+ly;a[k+14]=Z-lx*S+lz*C;a[k+15]=1;}
/* ---- 걸음 ----
   u: 한 다리의 한 바퀴(0 뒤꿈치가 닿음 → D 발끝이 떨어짐 → 1 다시 닿음). 두 걸음이 한 바퀴다.
   F 에 발목의 앞쪽 거리·땅에서의 높이·발의 기울기(+ 발끝 들림)를 적는다. 높이는 신발에서 가장 낮은 곳이 땅에 닿도록 셈하므로 신발이 땅에 묻히지 않는다 */
const g0={step:.6,D:.6,up:.6,dn:.3,lift:.05,run:0},F={x:0,y:0,p:0,on:true,fr:0},ss=t=>t*t*(3-2*t);
/* 빠르기 v(m/s), 키 H 로 걸음을 정한다. 한 걸음의 길이는 빠를수록 길고 키가 작을수록 짧다 */
function gait(v,H,jog){const w=v/Math.sqrt(H),r=jog?Math.min(1,Math.max(0,(w-.9)/.5)):Math.min(1,Math.max(0,(w-1.95)/.6));
  g0.run=r;g0.step=(.27+.27*Math.min(w,1.35)+.12*Math.max(0,Math.min(w,2.1)-1.35))*(1-r)+Math.max(.3,w/2.75)*r;      /* 키 1 기준 길이 */
  const k=Math.min(1,w/1.2);g0.D=.61-.2*r;g0.up=(.35+.45*k)*(1-r)+1.05*r;g0.dn=.32*k*(1-r)+.1*r;g0.lift=.022+.03*k+.075*r;return g0;}
const clearY=p=>p>=0?HEEL*Math.sin(p)+HA*Math.cos(p):TOE*Math.sin(-p)+HA*Math.cos(p);
function foot(u,g){const D=g.D,tr=2*g.step*D,xf=tr*(.42+.03*g.run);
  if(u<D){const X0=xf-2*g.step*u,h1=.14,h2=D*.52;F.on=true;F.fr=0;
    if(u<h1){const k=1-u/h1,p=g.dn*k*k;F.p=p;F.x=X0-HEEL+HEEL*Math.cos(p)-HA*Math.sin(p);F.y=clearY(p);}
    else if(u>h2){const k=(u-h2)/(D-h2),p=g.up*Math.pow(k,1.7);F.p=-p;F.x=X0+TOE-TOE*Math.cos(p)+HA*Math.sin(p);F.y=clearY(-p);}
    else{F.p=0;F.x=X0;F.y=HA;}return;}
  F.on=false;const t=(u-D)/(1-D);F.fr=ss(Math.min(1,t/.35))*ss(Math.min(1,(1-t)/.8));const e=ss(t),x0=xf-tr+TOE-TOE*Math.cos(g.up)+HA*Math.sin(g.up),x1=xf-HEEL+HEEL*Math.cos(g.dn)-HA*Math.sin(g.dn),q=Math.min(1,t*1.15);
  F.p=-g.up*(1-ss(Math.min(1,q*1.25)))*(1+g.run*.35*Math.sin(PI*q))+g.dn*ss(Math.max(0,(t-.45)/.55));F.x=x0+(x1-x0)*e;F.y=clearY(F.p)+g.lift*Math.pow(Math.sin(PI*t),1.3)*(1+g.run*.7*(1-t));}
/* 한 사람. c: life.js 의 사람, j: 몇 번째로 그리나, now: 초 */
const leg=[{x:0,y:0,p:0},{x:0,y:0,p:0}];
function draw(j,c,now){const H=c.h,b=c.look2,fat=b.fat*H,am=ss(Math.max(0,Math.min(1,c.am))),g=gait(c.gs,H,c.ty===3),u=((c.ph/(2*PI))%1+1)%1,run=g.run*am;
  X=c.px;Z=c.pz;Y=c.y;const C=Math.cos(c.yaw),S=Math.sin(c.yaw);
  /* 발 자리 */
  /* 43판: 골반 높이는 '다리가 닿는 데까지'로 정하는데, 전에는 땅을 디딘 다리만 보아서 앞발이 닿는 순간 몸이 한 장 사이에 4~6cm 뚝 떨어졌다(걸음마다 한 번).
     이제 허공에 있는 다리도 본다. 발이 땅에서 멀어질수록 여유(fr)를 주었다가 닿기 전에 천천히 거두므로 몸이 미리 부드럽게 내려간다. 두 다리의 값은 둥글게 이어 고른다 */
  const SOFT=.0015+.0135*am;let e0=0;for(let k=0;k<2;k++){foot((u+k*.5)%1,g);const f=leg[k],gd=(k?c.gR:c.gL)/H;
      /* 멈추거나 떼기 시작할 때: 한 발씩 살짝 들어 가운데로 모은다 */
      const lift=am>0&&am<1?.05*4*am*(1-am)*Math.max(0,Math.min(1,.5+F.x*(c.mv?6:-6))):0;
      f.x=F.x*am;f.p=F.p*am+c.slope*(F.on?1:.5);f.y=gd+HA+(F.y-HA)*am+lift;
      {const m=f.y+Math.sqrt(Math.max(.05,(L1+L2-.003)**2-f.x*f.x))+.035*F.fr*am;e0+=Math.exp((HIP-.004-m)/SOFT);}}
  let hip=HIP-.004-SOFT*Math.log(1+e0);  hip-=run*.035-run*.045*Math.max(0,Math.cos(4*PI*(u-.46)));
  /* 골반과 다리 */
  const tw=.07*Math.cos(2*PI*u)*am,hx=.082*fat;
  for(let k=0;k<2;k++){const sd=k?1:-1,f=leg[k];let dx=f.x,dy=hip-f.y,d=Math.hypot(dx,dy);const m=L1+L2-.0015;if(d>m){dx*=m/d;dy*=m/d;d=m;}
    const a=Math.atan2(dx,dy)+Math.acos(Math.max(-1,Math.min(1,(L1*L1+d*d-L2*L2)/(2*L1*d)))),kx=L1*Math.sin(a),ky=-L1*Math.cos(a),a2=Math.atan2(dx-kx,ky+dy);
    put(mLimb,j*8+k,sd*hx,hip*H,0,a,0,.158*fat*b.leg,L1*H,.166*fat*b.leg,C,S);put(mLimb,j*8+2+k,sd*hx,(hip+ky)*H,-kx*H,a2,0,.137*fat*b.leg,L2*H,.142*fat*b.leg,C,S);
    put(mShoe,j*2+k,sd*hx,(hip-dy)*H,-dx*H,f.p,-sd*.0,H*b.shoe,H,H*b.shoe,C,S);}
  const py=hip+PEL,C1=Math.cos(c.yaw-tw),S1=Math.sin(c.yaw-tw);put(mHip,j,0,py*H,0,-b.lean*.35,0,fat,H,fat,C1,S1);
  /* 몸통: 골반에서 앞으로 기운다. 어깨는 골반과 반대로 조금 돈다 */
  const lean=b.lean+run*.09,cl=Math.cos(lean),sl=Math.sin(lean),C2=Math.cos(c.yaw+tw*1.1),S2=Math.sin(c.yaw+tw*1.1),br=1+.006*Math.sin(now*1.7+c.id);
  put(mTorso,j,0,py*H,0,-lean,0,fat*br,H,fat*br,C2,S2);
  /* 목과 머리: 기운 몸통의 목 자리에서 시작한다. 고개는 몸보다 덜 숙이고, 기다릴 때는 둘레를 살핀다 */
  const hr=HR*H*b.head,Ch=Math.cos(c.yaw+c.hd),Sh=Math.sin(c.yaw+c.hd),nx=-NECK*sl*H,ny=(py+NECK*cl)*H,hz=nx*C2,ox=nx*S2;
  /* 목 자리는 몸통 방향으로 셈했으므로 머리 방향의 좌표로 바꾼다 */
  {const wx=ox,wz=hz,lx=wx*Ch-wz*Sh,lz=wx*Sh+wz*Ch;put(mHead,j,lx,ny,lz,-lean*.3,0,hr,hr,hr,Ch,Sh);if(c.hs>=0)put(mHair[b.hair],c.hs,lx,ny,lz,-lean*.3,0,hr,hr,hr,Ch,Sh);if(c.cs>=0)put(mCap,c.cs,lx,ny,lz,-lean*.3,0,hr,hr,hr,Ch,Sh);}
  if(c.ks>=0)put(mPack,c.ks,0,py*H,0,-lean,0,fat*b.bag,H*b.bag,fat*b.bag,C2,S2);
  /* 팔: 같은 쪽 다리와 반대로 흔든다. 빨리 갈수록 크게 흔들고 달리면 팔꿈치를 굽힌다 */
  const sw=(.12+.2*Math.min(1.3,c.gs/1.3))*b.arm*(1-run)+.62*run;
  for(let k=0;k<2;k++){const sd=k?1:-1,q=Math.cos(2*PI*(u+k*.5)-.25),a=(-sw*q+.03+run*-.12)*am+.02*(1-am),ph=sd*(.13+.05*run),el=(.16+.16*Math.max(0,-q))*(1-run)*am+run*(1.35-.25*q)+.14*(1-am),a2=a+el,p2=sd*(.05-.4*run),
      sx=sd*SHX*fat,sy=(py+SHY*cl)*H,sz=-SHY*sl*H,U=.232*H,V=.205*H,cp=Math.cos(ph),ex=sx+U*Math.sin(ph),ey=sy-U*cp*Math.cos(a),ez=sz-U*cp*Math.sin(a),c2=Math.cos(p2);
    put(mLimb,j*8+4+k,sx,sy,sz,a,ph,.112*fat,U,.112*fat,C2,S2);put(mLimb,j*8+6+k,ex,ey,ez,a2,p2,(b.short?.086:.098)*fat,V,(b.short?.086:.098)*fat,C2,S2);
    put(mHand,j*2+k,ex+V*Math.sin(p2),ey-V*c2*Math.cos(a2),ez-V*c2*Math.sin(a2),a2+.12,p2,H*b.hand,H*b.hand,H*b.hand,C2,S2);}
  X=c.px;Y=c.y;put(mBlob,j,0,.03+Math.max(c.gL,c.gR,0)*.5,0,0,0,.3*fat,1,.27*fat,C,S);}
/* ---- 생김새 ---- */
const pick=(l,i)=>l[((i%l.length)+l.length)%l.length],col=new T.Color();
const SKIN=['#f0c39f','#f5c8ac','#e8b48f','#f3cdb2'],HAIRC=['#3d3034','#493c40','#5a4038','#684647','#352a2c'],
  KID=['#e8705f','#5f9fd0','#f0bf52','#67b28b','#b28cc9','#ef9a5e','#79afd3','#e99bb0'],TEEN=['#e9e9e2','#5b6f95','#8f9aa6','#c7d3dd','#a65f5a','#3f4d66'],GROWN=['#7f93b8','#c98f76','#8fb6a0','#d9cdb6','#6a7fa0','#a98ab0','#b9665c','#e4e1d6','#5f8f8a'],SPORT=['#33b3a2','#ee7a4d','#4c86d8','#c9d65a'],OLD=['#a38fae','#8d9b7a','#b98a7c','#7d8fa6','#c7b48f'],
  PANTS=['#536b85','#5d6478','#4f566a','#7b6b5c','#6d7686','#3f4657'],PACK=['#da7962','#65a99d','#eeb754','#ab90ce','#668fb7'],SHOE=['#eeece4','#4d535e','#d9776c','#6f93bd','#e6c069'];
function dress(c,i){const t=c.ty,k=i>>1,f=((i*37)%17)/17,b=c.look2={fat:.95+f*.13,head:1,lean:.025,hair:(i%5===1||i%5===4)?1:i%5===3?2:0,arm:1,leg:1,shoe:1,hand:1,bag:1,short:false,cap:false,pack:false};
  let sh,pa=pick(PANTS,i*5+k),ha=pick(HAIRC,i*3+k),pk=pick(PACK,i+k),so=pick(SHOE,i*2+k),cp='#ffffff';
  if(t===0){b.head=1.17;b.fat=1.02+f*.1;b.pack=true;b.bag=1.02;b.hand=1.06;b.shoe=1.08;b.short=k%3===0;sh=pick(KID,k);if(k%4===2){b.cap=true;cp='#f4cf5c';}}
  else if(t===5){b.head=1.06;b.fat=.92+f*.09;b.pack=true;b.bag=.98;sh=pick(TEEN,k);pa=pick(['#3f4657','#4f566a','#5d6478'],k);pk=pick(['#4d5870','#6b6f78','#7f5a5a','#4f7a78'],k);}
  else if(t===3){b.lean=.04;b.fat=.93+f*.08;b.short=true;b.leg=.92;sh=pick(SPORT,k);pa=pick(['#343a46','#3d3f57'],k);so=pick(['#ee7a4d','#eeece4','#4cc0b0'],k);b.cap=k%2===0;cp=pick(['#eeece4','#4c5a78','#ee7a4d'],k);}
  else if(t===4){b.lean=.15;b.arm=.75;b.fat=1.02+f*.1;b.hair=i%2?1:0;ha=pick(['#c9c7c4','#a9a7a6','#e2dfda'],k);sh=pick(OLD,k);pa=pick(['#6d6a66','#77706a','#5d6478'],k);b.cap=k%3===1;cp=pick(['#b9a888','#7d8a78'],k);}
  else sh=pick(GROWN,k*2+(t===2?1:0)),b.short=t===2&&k%3===0;
  b.c={skin:new T.Color(pick(SKIN,i*7+k)),hair:new T.Color(ha),shirt:new T.Color(sh),pants:new T.Color(pa),shoe:new T.Color(so),pack:new T.Color(pk),cap:new T.Color(cp)};}
function paint(j,c){const k=c.look2.c,b=c.look2;mHead.setColorAt(j,k.skin);mTorso.setColorAt(j,k.shirt);mHip.setColorAt(j,k.pants);
  for(let q=0;q<4;q++)mLimb.setColorAt(j*8+q,k.pants);for(let q=4;q<6;q++)mLimb.setColorAt(j*8+q,k.shirt);for(let q=6;q<8;q++)mLimb.setColorAt(j*8+q,b.short?k.skin:k.shirt);
  for(let q=0;q<2;q++){mShoe.setColorAt(j*2+q,k.shoe);mHand.setColorAt(j*2+q,k.skin);}
  if(c.hs>=0)mHair[b.hair].setColorAt(c.hs,k.hair);if(c.cs>=0)mCap.setColorAt(c.cs,k.cap);if(c.ks>=0)mPack.setColorAt(c.ks,k.pack);}
window.Walkers={
  init(scene,people){N=people.length;const G=build(),lam=()=>new T.MeshLambertMaterial({vertexColors:true}),mk=(g,n,sh,m)=>{const im=new T.InstancedMesh(g,m||lam(),n);im.frustumCulled=false;im.castShadow=!!sh;im.userData.walker=true;im.instanceMatrix.setUsage(T.DynamicDrawUsage);if(!m)for(let i=0;i<n;i++)im.setColorAt(i,W1);im.count=0;scene.add(im);all.push(im);return im;};
    mHead=mk(G.head,N,1);mHair=[mk(G.hairA,N),mk(G.hairB,N,1),mk(G.hairC,N)];mCap=mk(G.cap,N);mTorso=mk(G.torso,N,1);mHip=mk(G.hip,N);mLimb=mk(G.limb,N*8,1);mShoe=mk(G.shoe,N*2,1);mHand=mk(G.hand,N*2);mPack=mk(G.pack,N,1);
    mBlob=mk(G.blob,N,0,new T.MeshBasicMaterial({color:0x10180c,transparent:true,opacity:.26,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));mBlob.renderOrder=1;
    people.forEach((c,i)=>{c.id=i;dress(c,i);c.hd=0;c.am=0;c.gs=0;c.sp=0;c.gL=c.gR=0;c.slope=0;c.yaw=0;c.y=0;});},
  /* 이번 장면에 보일 사람만 앞에서부터 채워 그린다. 카메라 뒤에 있는 사람은 그리지 않는다(그림자가 들어올 수 있는 가까운 사람은 그린다) */
  frame(people,now,cam){let fx=0,fz=0,hc=-2;if(cam){const e=cam.matrixWorld.elements,l=Math.hypot(e[8],e[10]);if(l>.55){fx=-e[8]/l;fz=-e[10]/l;hc=Math.cos(Math.min(3,Math.atan(Math.tan(cam.fov*PI/360)*cam.aspect)+.12));}}
    let j=0,ch=false,h=[0,0,0],cp=0,kn=0;for(const c of people){if(!c.vis)continue;if(hc>-2){const dx=c.px-cam.position.x,dz=c.pz-cam.position.z,d=Math.hypot(dx,dz);if(d>22&&(dx*fx+dz*fz)<hc*d)continue;}
      const b=c.look2;c.hs=h[b.hair]++;c.cs=b.cap?cp++:-1;c.ks=b.pack?kn++:-1;if(who[j]!==c){who[j]=c;ch=true;}j++;}
    if(who.length>j){who.length=j;ch=true;}for(let i=0;i<j;i++){if(ch)paint(i,who[i]);draw(i,who[i],now);}
    const n=[j,h[0],h[1],h[2],cp,j,j,j*8,j*2,j*2,kn,j];all.forEach((m,i)=>{m.count=n[i];if(n[i]){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,n[i]*16);m.instanceMatrix.needsUpdate=true;if(ch&&m.instanceColor)m.instanceColor.needsUpdate=true;}});},
  /* 한 걸음의 길이(m)와 두 발의 지금 자리(검사용) */
  gait,foot,F,meshes:()=>all,dress};
})();
