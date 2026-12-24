/* 정밀 건물(33판): 동탄9동 행정복지센터, 목동119안전센터, 남동탄우체국, 동탄3지구대.
   자동 건물 대신 여기서 따로 짓는다. 부딪힘 판정과 지도는 OpenStreetMap 윤곽을 그대로 쓴다.
   근거와 어림한 부분은 data/overrides/landmarks.json 과 docs/v33-survey.md 에 적었다.
   - 행정복지센터: 선생님이 주신 드론 사진으로 덩어리 나눔, 색, 주차 건물, 둥근 진입로를 맞췄다. 창 개수와 문 세부는 어림.
   - 나머지 세 곳: 윤곽과 자리만 실제. 겉모습은 같은 종류 시설의 흔한 꼴로 어림했다(거리뷰 확인 필요). */
window.Landmarks=(function(){
'use strict';
const fronts={};
const FONT='"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
/* 건물 앞면을 기준으로 한 자리틀: a는 앞면을 따라(밖에서 볼 때 왼쪽에서 오른쪽), d는 안쪽 깊이, y는 높이 */
function frame(b,G,A,ox,oz,ux,uz){const T=A.T,C=A.C,cx=(b.b[0]+b.b[2])/2,cz=(b.b[1]+b.b[3])/2,g=n=>G(n,cx,cz),P=g('plain'),vx=uz,vz=-ux,yaw=-Math.atan2(uz,ux),base=P.base||0;
  const W=(a,d)=>[ox+a*ux+d*vx,oz+a*uz+d*vz];
  const F={P,g,W,C,base,yaw,
    box(a0,a1,d0,d1,y0,y1,col,n){const c=W((a0+a1)/2,(d0+d1)/2);(n?g(n):P).box(c[0],y0,c[1],Math.abs(a1-a0),y1-y0,Math.abs(d1-d0),col,yaw);},
    /* 한 면의 네모: S 앞, N 뒤, W 왼쪽, E 오른쪽. p0~p1은 그 면을 따라가는 범위, k는 면의 자리 */
    quad(n,side,p0,p1,k,y0,y1,col,u1=1,v1=1){let s,e;if(side==='S'){s=W(p0,k);e=W(p1,k);}else if(side==='N'){s=W(p1,k);e=W(p0,k);}else if(side==='E'){s=W(k,p0);e=W(k,p1);}else{s=W(k,p1);e=W(k,p0);}
      const l=Math.hypot(e[0]-s[0],e[1]-s[1])||1;g(n).wall(s[0],s[1],e[0],e[1],y0,y1,-(e[1]-s[1])/l,(e[0]-s[0])/l,0,u1,0,v1,col);},
    /* 면 앞으로 t만큼 튀어나온 판 */
    slab(side,p0,p1,k,y0,y1,t,col){if(side==='S')F.box(p0,p1,k-t,k,y0,y1,col);else if(side==='N')F.box(p0,p1,k,k+t,y0,y1,col);else if(side==='E')F.box(k,k+t,p0,p1,y0,y1,col);else F.box(k-t,k,p0,p1,y0,y1,col);},
    /* 유리 면: 칸 폭 pw, 줄 높이 ph */
    glass(side,p0,p1,k,y0,y1,pw=1.4,ph=1.6,tint=[235,240,245]){const o=side==='S'||side==='W'?-.03:.03;F.quad('glassw',side,p0,p1,k+o,y0,y1,tint,Math.max(1,Math.round(Math.abs(p1-p0)/pw)),Math.max(1,Math.round((y1-y0)/ph)));},
    /* 깊이 있는 창: 유리 둘레에 튀어나온 틀 */
    win(side,p0,p1,k,y0,y1,fc,t=.16){F.glass(side,p0,p1,k,y0,y1,1.2,y1-y0);F.slab(side,p0-.08,p1+.08,k,y1,y1+.1,t,fc);F.slab(side,p0-.12,p1+.12,k,y0-.1,y0,t+.06,fc);F.slab(side,p0-.08,p0,k,y0,y1,t,fc);F.slab(side,p1,p1+.08,k,y0,y1,t,fc);},
    /* 창이 줄지은 벽: 층마다 bay 간격으로 창을 낸다 */
    rows(side,p0,p1,k,ys,bay,ww,fc){const n=Math.max(1,Math.floor((p1-p0)/bay)),m=(p1-p0-n*bay)/2;for(const[y0,y1]of ys)for(let i=0;i<n;i++){const c=p0+m+(i+.5)*bay;F.win(side,c-ww/2,c+ww/2,k,y0,y1,fc);}},
    /* 옥상 난간 */
    parapet(a0,a1,d0,d1,y,h,col,t=.3){F.box(a0,a1,d0,d0+t,y,y+h,col);F.box(a0,a1,d1-t,d1,y,y+h,col);F.box(a0,a0+t,d0,d1,y,y+h,col);F.box(a1-t,a1,d0,d1,y,y+h,col);},
    /* 글자 판: 면 밖을 보게 세운다 */
    text(str,side,pc,k,yc,w,h,fg,bg,font){const tx=A.tex(1024,Math.max(64,Math.round(1024*h/w)),(q,cw,ch)=>{q.fillStyle=bg;q.fillRect(0,0,cw,ch);q.fillStyle=fg;q.textAlign='center';q.textBaseline='middle';let fs=Math.round(ch*.72);q.font='bold '+fs+'px '+(font||FONT);const mw=q.measureText(str).width;if(mw>cw*.92){fs=Math.floor(fs*cw*.92/mw);q.font='bold '+fs+'px '+(font||FONT);}q.fillText(str,cw/2,ch/2+fs*.04);},false);
      const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map:tx})),nx=side==='S'?-vx:side==='N'?vx:side==='E'?ux:-ux,nz=side==='S'?-vz:side==='N'?vz:side==='E'?uz:-uz,c=side==='S'||side==='N'?W(pc,k):W(k,pc);
      m.position.set(c[0]+nx*.05,base+yc,c[1]+nz*.05);m.rotation.y=Math.atan2(nx,nz);m.updateMatrix();m.matrixAutoUpdate=false;A.scene.add(m);return m;},
    /* 둥근 기둥이나 원통 */
    cyl(a,d,y0,r,h,col,seg=14){const c=W(a,d);P.shape(new T.CylinderGeometry(r,r,h,seg),c[0],y0+h/2,c[1],1,1,1,col,yaw);},
    /* 꾸밈용 차(타고 움직이지 않는다): kind fire, amb, police */
    car(a,d,rot,kind){const c=W(a,d),y2=yaw+rot,bx=(lx,lz,y,w,h,dp,col)=>{const cs=Math.cos(y2),sn=Math.sin(y2);P.box(c[0]+lx*cs+lz*sn,y,c[1]-lx*sn+lz*cs,w,h,dp,col,y2);},dk=C('#1b1d20'),gl=C('#2a3a48'),wh=C('#f2f3f1');
      if(kind==='fire'){const r=C('#c8231c');bx(0,0,.45,7.6,.5,2.4,dk);bx(-.6,0,.95,6.2,1.9,2.45,r);bx(2.9,0,.95,1.9,2.1,2.45,r);bx(3.55,0,1.9,.62,.85,2.2,gl);bx(2.9,0,3.05,.7,.16,1.3,C('#d92b2b'));bx(-.6,0,2.85,5.6,.14,1.1,C('#c9ccd0'));bx(-.6,0,2.99,5.2,.1,.7,C('#9aa0a6'));bx(-.6,1.24,1.5,5.6,.34,.02,C('#f3d43b'));bx(-.6,-1.24,1.5,5.6,.34,.02,C('#f3d43b'));for(const wx of[-2.6,-1.5,2.6])for(const wz of[-1.15,1.15])bx(wx,wz,0,.95,.95,.34,dk);}
      else if(kind==='amb'){bx(0,0,.4,5.4,.4,2,dk);bx(-.5,0,.8,4.2,1.9,2.05,wh);bx(2.05,0,.8,1.3,1.3,2.05,wh);bx(2.3,0,1.55,.75,.6,1.86,gl);bx(-.5,1.04,1.35,4.2,.36,.02,C('#3d9a4f'));bx(-.5,-1.04,1.35,4.2,.36,.02,C('#3d9a4f'));bx(-.5,1.04,1.72,4.2,.12,.02,C('#e7cf3a'));bx(-.5,-1.04,1.72,4.2,.12,.02,C('#e7cf3a'));bx(1.2,0,2.7,.5,.16,1.4,C('#d92b2b'));for(const wx of[-1.6,1.9])for(const wz of[-.95,.95])bx(wx,wz,0,.76,.76,.3,dk);}
      else{bx(0,0,.32,4.5,.5,1.82,wh);bx(-.2,0,.82,2.4,.62,1.7,gl);bx(-.2,0,1.44,2.2,.05,1.6,wh);bx(0,.92,.55,3.4,.2,.02,C('#2449b4'));bx(0,-.92,.55,3.4,.2,.02,C('#2449b4'));bx(-.2,0,1.49,.36,.14,1.2,C('#2c58d6'));bx(-.2,.35,1.5,.3,.15,.4,C('#d92b2b'));for(const wx of[-1.4,1.4])for(const wz of[-.84,.84])bx(wx,wz,0,.66,.66,.26,dk);}}};
  /* 낮은 바닥 그림자(진짜 그림자를 끈 화질에서 보인다) */
  {const p=b.g[0],n=p.length/2,s=g('shade'),sx=-3.4,sz=-4.2;for(let i=0;i<n;i++){const j=(i+1)%n,a=p[i*2],d=p[i*2+1],e=p[j*2],f=p[j*2+1],q=s.v(a,0,d,0,1,0,0,0,[0,0,0]);s.v(e,0,f,0,1,0,0,0,[0,0,0]);s.v(e+sx,0,f+sz,0,1,0,0,0,[0,0,0]);s.v(a+sx,0,d+sz,0,1,0,0,0,[0,0,0]);s.i.push(q,q+1,q+2,q,q+2,q+3);}}
  return F;}
/* 찻길에 가장 가까운 긴 벽을 앞면으로 삼아 자리틀을 만든다(119, 우체국, 지구대) */
function frontFrame(b,G,A){const p=b.g[0],n=p.length/2;let best=null,mx=0;for(let i=0;i<n;i++){const j=(i+1)%n;mx=Math.max(mx,Math.hypot(p[j*2]-p[i*2],p[j*2+1]-p[i*2+1]));}
  for(let i=0;i<n;i++){const j=(i+1)%n,a=p[i*2],d=p[i*2+1],e=p[j*2],f=p[j*2+1],l=Math.hypot(e-a,f-d);if(l<mx*.55)continue;
    /* 윤곽은 양의 방향으로 돈다: 바깥은 (dz,-dx) */
    const nx=(f-d)/l,nz=-(e-a)/l,qx=(a+e)/2+nx*8,qz=(d+f)/2+nz*8;let dm=1e9;for(const r of A.roads){if(r.k>4||qx<r.b[0]-60||qx>r.b[2]+60||qz<r.b[1]-60||qz>r.b[3]+60)continue;for(let k=0;k+3<r.p.length;k+=2)dm=Math.min(dm,A.segD(qx,qz,r.p[k],r.p[k+1],r.p[k+2],r.p[k+3])[0]);}
    if(!best||dm<best.dm)best={dm,nx,nz};}
  if(!best)return null;const ux=best.nz,uz=-best.nx;/* 앞면 방향: 바깥 법선이 오른쪽에 오도록 (-uz,ux)=(nx,nz) */
  let a0=1e9,a1=-1e9,f0=-1e9,f1=1e9;for(let i=0;i<n;i++){const pa=p[i*2]*ux+p[i*2+1]*uz,pf=p[i*2]*best.nx+p[i*2+1]*best.nz;a0=Math.min(a0,pa);a1=Math.max(a1,pa);f0=Math.max(f0,pf);f1=Math.min(f1,pf);}
  const ox=ux*a0+best.nx*f0,oz=uz*a0+best.nz*f0,F=frame(b,G,A,ox,oz,ux,uz);F.L=a1-a0;F.Dp=f0-f1;fronts[b.lm]={x:ox+ux*F.L/2,z:oz+uz*F.L/2,nx:best.nx,nz:best.nz,ux,uz,L:F.L};return F;}

/* ---------- 동탄9동 행정복지센터 ---------- */
function civic(b,G,A){fronts.civic={x:-105,z:185,nx:.0263,nz:.99965,ux:.99965,uz:-.0263,L:86};const F=frame(b,G,A,-148,186,.99965,-.0263),C=A.C,wh=C('#e8e6e0'),wf=C('#f3f2ee'),rb=C('#55362f'),st=C('#8b8a86'),dk=C('#2b3036'),mt=C('#5a6067'),rf=C('#d9d8d2'),gr=C('#b7b6b0'),red=C('#b3302a');
  /* 서쪽 사무동: 흰 판 벽, 2층 긴 띠창, 붉은 갈색 판 덩어리 */
  const H1=12.2,H2=13.8;
  F.box(0,48,0,27,0,H1,wh);F.slab('S',0,48,0,0,.7,.12,st);F.slab('W',0,27,0,0,.7,.12,st);F.slab('N',0,48,27,0,.7,.12,st);
  /* 1층: 기둥 사이 큰 유리 */
  for(let i=0;i<6;i++){const a=2+i*7.6;F.glass('S',a+.5,a+7.1,0,.9,3.5,1.3,2.6);F.slab('S',a-.2,a+.5,0,.7,3.9,.25,wh);}F.slab('S',0,48,0,3.5,4.6,.2,wh);
  /* 2층 긴 띠창과 창턱 */
  F.glass('S',1.5,46.5,0,5.3,7.1,1.35,1.8);F.slab('S',1,47,0,5.12,5.3,.3,wf);F.slab('S',1,47,0,7.1,7.3,.3,wf);for(let i=1;i<8;i++)F.slab('S',1.5+i*5.62,1.62+i*5.62,0,5.3,7.1,.18,dk);
  /* 3층: 붉은 갈색 판 덩어리 둘(튀어나옴)과 그 사이 창 */
  F.slab('S',3,19,0,7.8,H1+.5,.5,rb);F.slab('S',29,41,0,7.8,H1+.5,.5,rb);for(const a of[5.2,9.2,13.2,31,35])F.win('S',a,a+2.2,-.5,8.9,10.9,dk,.1);
  F.rows('S',19.5,28.5,0,[[8.8,10.8]],3,1.9,wf);F.rows('S',41.5,47.5,0,[[8.8,10.8]],3,1.9,wf);
  /* 옆면과 뒷면 */
  F.rows('W',2,25,0,[[1.2,3.1],[5.3,7.1],[8.9,10.8]],4.4,2.4,wf);F.rows('N',2,46,27,[[1.2,3.1],[5.3,7.1],[8.9,10.8]],4.6,2.6,wf);F.slab('W',8,17,0,7.8,H1+.4,.4,rb);
  F.parapet(0,48,0,27,H1,.6,wf);F.box(.3,47.7,.3,26.7,H1,H1+.06,rf);F.box(20,30,10,19,H1,H1+2.6,gr);F.box(34,38,16,22,H1,H1+1.5,mt);
  /* 가운데 유리 덩어리(현관): 안으로 들어간 유리벽, 차양, 계단과 난간 */
  F.box(48,55,2.4,27,0,H2-.6,mt);F.glass('S',48.2,54.8,2.4,0,H2-.9,1.1,1.75,[215,228,238]);F.slab('S',48,55,2.4,H2-.9,H2-.6,.25,wf);
  F.box(46.4,56.6,-3.6,2.4,3.35,3.7,wf);F.box(46.4,56.6,-3.7,-3.6,3.2,3.85,dk);for(const a of[47.1,55.9])F.cyl(a,-3.1,0,.19,3.35,mt,10);
  F.box(49.6,53.4,2.25,2.4,0,2.6,dk);F.glass('S',49.8,53.2,2.25,.1,2.5,.85,2.4,[200,215,228]);
  for(let i=0;i<3;i++)F.box(47.2-i*.3,55.8+i*.3,-4.2-i*.38,2.4,-.45+(2-i)*.15,-.3+(2-i)*.15,st);
  for(const a of[47.3,55.7]){F.box(a-.03,a+.03,-5,-3.7,.0,.92,dk);F.box(a-.03,a+.03,-5,-3.7,.86,.92,dk);for(const d of[-5,-4.3,-3.7])F.box(a-.035,a+.035,d-.035,d+.035,-.3,.92,dk);}
  F.text('동탄9동 행정복지센터','S',51.5,-3.7,3.52,8.2,.55,'#ffffff','#2b3036');
  /* 동쪽 사무동: 앞으로 나온 흰 틀 안에 2~3층 유리, 1층은 들어간 유리와 붉은 갈색 기둥 */
  F.box(55,86,0,22,0,H2,wh);F.slab('S',55,86,0,0,.7,.12,st);F.slab('E',0,22,86,0,.7,.12,st);
  F.slab('S',55,56,0,4.2,H2,1,wf);F.slab('S',85,86,0,4.2,H2,1,wf);F.slab('S',55,86,0,H2-1.1,H2,1,wf);F.slab('S',55,86,0,4.2,4.95,1,wf);F.slab('S',56,85,0,8.55,8.8,.5,wf);
  F.glass('S',56,85,0,4.95,H2-1.1,1.45,1.8,[220,232,240]);for(let i=1;i<6;i++)F.slab('S',56+i*4.83-.07,56+i*4.83+.07,0,4.95,H2-1.1,.3,wf);
  for(let i=0;i<5;i++){const a=56+i*6;F.glass('S',a+.9,a+5.9,.5,.8,3.6,1.25,2.8);F.box(a,a+.9,.0,.6,.7,4.2,rb);}F.box(85,86,0,.6,.7,4.2,rb);F.box(56,85,.5,.62,3.6,4.2,wh);
  F.text('동탄9동 행정복지센터','S',70.5,-1.0,H2-.55,15.5,.82,'#ffffff','#b3302a');
  F.rows('E',2,20,86,[[1.2,3.2],[5.3,7.1],[8.9,10.8]],4.5,2.4,wf);F.slab('E',9,15,86,7.8,H2,.4,rb);
  F.parapet(55,86,0,22,H2,.6,wf);F.box(55.3,85.7,.3,21.7,H2,H2+.06,rf);F.g('solar').flat([[...F.W(58,3),...F.W(83,3),...F.W(83,12),...F.W(58,12)]],H2+.45,[255,255,255],.5);for(const a of[58,70.5,83])for(const d of[3,12])F.box(a-.05,a+.05,d-.05,d+.05,H2,H2+.45,mt);
  F.box(60,72,14,21,H2,H2+3,gr);
  /* 주차 건물(2단): 흰 난간 벽 띠, 어두운 안쪽, 기둥, 옥상 서쪽의 태양광 지붕 */
  const PH=6.5;F.box(55.4,111.6,22.4,58.6,0,PH-.2,dk);F.box(55,112,22,59,PH-.25,PH,gr);
  for(const[y0,y1]of[[2.75,3.95],[5.75,7.25]]){F.slab('N',55,112,59,y0,y1,.12,wf);F.slab('E',22,59,112,y0,y1,.12,wf);F.slab('W',27,59,55,y0,y1,.12,wf);F.slab('S',86,112,22,y0,y1,.12,wf);}
  for(let a=55;a<=112.1;a+=7.125){F.box(a-.3,a+.3,58.6,59.1,0,PH,wf);if(a>86)F.box(a-.3,a+.3,21.9,22.4,0,PH,wf);}for(let d=29.4;d<59;d+=7.4){F.box(111.6,112.1,d-.3,d+.3,0,PH,wf);F.box(54.9,55.4,d-.3,d+.3,0,PH,wf);}
  /* 태양광 지붕: 기둥 위에 비스듬하지 않은 판 세 줄 */
  for(let r=0;r<3;r++){const d0=24.5+r*11.3,d1=d0+9.6;F.g('solar').flat([[...F.W(57,d0),...F.W(93,d0),...F.W(93,d1),...F.W(57,d1)]],PH+3.2,[255,255,255],.5);F.box(57,93,d0,d1,PH+3.02,PH+3.14,mt);for(let a=58;a<=92.1;a+=8.5)for(const d of[d0+.8,d1-.8])F.box(a-.07,a+.07,d-.07,d+.07,PH,PH+3.02,mt);}
  /* 옥상 동쪽 주차 칸의 차(꾸밈) */
  {const cc=['#e9eaec','#2f3237','#9aa1a8','#f3f3f1','#3d4f6b','#c7c9cc'];for(let i=0;i<10;i++){const a=96.5+(i%2)*9.5,d=25+Math.floor(i/2)*6.6;if(i===3||i===6)continue;F.box(a-2.1,a+2.1,d-.9,d+.9,PH,PH+.75,C(cc[i%6]));F.box(a-1.1,a+1.2,d-.82,d+.82,PH+.75,PH+1.3,C('#27333f'));}}
  /* 둥근 진입 램프: 부채꼴 살 지붕과 가운데 흰 원통 */
  {const ca=100,cd=26,R=14,y0=4.9,P=F.P,T=A.T,rc=C('#5c6066'),rl=C('#474b50');F.cyl(ca,cd-1,0,3.7,7.6,wf,20);F.cyl(ca,cd-1,7.6,3.9,.25,gr,20);
    const N=18,a0=Math.PI*1.06,a1=Math.PI*1.94;/* 앞(남)쪽 반원 */
    for(let i=0;i<N;i++){const t0=a0+(a1-a0)*i/N,t1=a0+(a1-a0)*(i+1)/N,p0=F.W(ca,cd),p1=F.W(ca+Math.cos(t0)*R,cd+Math.sin(t0)*R),p2=F.W(ca+Math.cos(t1)*R,cd+Math.sin(t1)*R),col=i%2?rc:rl,k=P.v(p0[0],y0+1.5,p0[1],0,1,0,0,0,col);P.v(p1[0],y0,p1[1],0,1,0,0,0,col);P.v(p2[0],y0,p2[1],0,1,0,0,0,col);P.i.push(k,k+1,k+2,k,k+2,k+1);
      const l=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]),m=[(p1[0]+p2[0])/2,(p1[1]+p2[1])/2];P.box(m[0],0,m[1],l+.05,1.15,.22,wf,-Math.atan2(p2[1]-p1[1],p2[0]-p1[0]));P.box(m[0],y0-.35,m[1],l+.05,.4,.25,wf,-Math.atan2(p2[1]-p1[1],p2[0]-p1[0]));if(i%3===0)P.box(p1[0],0,p1[1],.3,y0,.3,wf,0);}}
  return true;}

/* ---------- 목동119안전센터(겉모습은 어림) ---------- */
function fire(b,G,A){const F=frontFrame(b,G,A);if(!F)return false;const C=A.C,L=F.L,Dp=Math.min(F.Dp,22),wl=C('#dedcd5'),gy=C('#6a6f75'),dk=C('#24272b'),red=C('#c3261f'),wf=C('#f1f0ec'),st=C('#85847f'),H=b.h>8?b.h:11,HB=7.6,gb=Math.min(L*.6,30),nb=Math.max(3,Math.round(gb/6.4)),bw=gb/nb;
  /* 왼쪽: 차고(붉은 문), 위층 띠창 */
  F.box(0,gb,0,Dp,0,HB,wl);F.slab('S',0,gb,0,4.9,5.6,.35,gy);
  for(let i=0;i<nb;i++){const a=i*bw;F.slab('S',a,a+.5,0,0,4.9,.3,gy);F.box(a+.5,a+bw-.1,.0,.25,0,4.9,dk);for(let k=0;k<5;k++)F.box(a+.7,a+bw-.3,-.06,.02,.25+k*.9,1.05+k*.9,k===3?C('#9db7c9'):red);}
  F.slab('S',gb-.5,gb,0,0,4.9,.3,gy);F.rows('S',1,gb-1,0,[[5.9,7.1]],3.2,2.2,wf);F.parapet(0,gb,0,Dp,HB,.5,wf);
  /* 오른쪽: 사무동과 유리 계단실, 현관 차양 */
  F.box(gb,L,0,Dp,0,H,wl);F.slab('S',gb,L,0,0,.6,.1,st);F.box(gb,gb+3.4,-.5,Dp*.6,0,H+1.2,red);F.glass('S',gb+.5,gb+2.9,-.5,.4,H+.4,1.2,1.7,[225,235,242]);
  const fl=Math.max(2,Math.round(H/3.6)),ys=[];for(let f=0;f<fl;f++)ys.push([f*3.6+1.1,f*3.6+2.7]);F.rows('S',gb+4,L-.8,0,ys,3.4,2.3,wf);
  F.box(gb+4.2,gb+9.4,-2.4,0,2.95,3.25,wf);F.box(gb+4.2,gb+9.4,-2.5,-2.4,2.85,3.35,red);for(const a of[gb+4.5,gb+9.1])F.cyl(a,-2.1,0,.13,2.95,gy,8);F.box(gb+5.4,gb+8.2,-.04,.1,0,2.5,dk);F.glass('S',gb+5.6,gb+8,-.04,.1,2.4,1.2,2.3);
  F.rows('E',1.5,Dp-1.5,L,ys,4,2.2,wf);F.rows('W',1.5,Dp-1.5,0,[[5.9,7.1]],4,2.2,wf);F.rows('N',2,L-2,Dp,ys.slice(0,2),4.2,2.2,wf);F.parapet(gb,L,0,Dp,H,.5,wf);F.box(gb+6,L-3,Dp*.35,Dp*.7,H,H+2.2,C('#b7b6b0'));
  F.text('목동119안전센터','S',gb/2,-.36,5.25,Math.min(gb-2,13),.62,'#ffffff','#c3261f');F.text('119','S',gb+1.7,-.52,H+.55,2.6,1.1,'#ffffff','#c3261f','Arial,sans-serif');
  /* 앞마당의 소방차와 구급차(꾸밈) */
  F.car(bw*.5,-7.5,Math.PI/2,'fire');if(nb>2)F.car(bw*2.5,-6,Math.PI/2,'amb');return true;}

/* ---------- 남동탄우체국(3층은 예전 사진 메모, 그 밖은 어림) ---------- */
function post(b,G,A){const F=frontFrame(b,G,A);if(!F)return false;const C=A.C,L=Math.min(F.L,40),Dp=Math.min(F.Dp,24),H=13.2,wl=C('#e6e4dd'),ya=C('#cfd39a'),yb=C('#efeee8'),dk=C('#2b3036'),red=C('#c8322b'),wf=C('#f3f2ee'),st=C('#85847f'),mt=C('#5a6067');
  F.box(0,L,0,Dp,0,H,wl);F.slab('S',0,L,0,0,.6,.1,st);
  /* 1층 유리 띠와 기둥 */
  for(let a=0;a<L-.5;a+=5){F.box(a,a+.6,-.25,.1,.6,4,wl);}F.glass('S',.6,L-.3,.08,.7,3.7,1.25,3);F.slab('S',0,L,0,4,4.7,.4,wf);
  /* 2~3층: 연두와 흰색 판이 엇갈리고 사이에 창 */
  {const nx=Math.max(5,Math.round(L/3.3)),w=L/nx;for(let i=0;i<nx;i++)for(let j=0;j<2;j++){const y0=4.7+j*4.1;F.slab('S',i*w+.05,(i+1)*w-.05,0,y0,y0+4,.22,(i+j)%2?ya:yb);if((i+j)%2)F.win('S',i*w+w*.24,i*w+w*.76,-.22,y0+1,y0+3,dk,.08);}}
  F.slab('S',0,L,0,H-.3,H+.5,.35,wf);
  /* 현관 차양과 붉은 간판 */
  F.box(L*.42,L*.42+7,-3,0,3.2,3.5,wf);F.box(L*.42,L*.42+7,-3.1,-3,3.1,3.6,red);for(const a of[L*.42+.3,L*.42+6.7])F.cyl(a,-2.6,0,.14,3.2,mt,8);F.box(L*.42+1.8,L*.42+5.2,-.02,.2,0,2.6,dk);
  F.text('남동탄우체국','S',L*.42+3.5,-3.1,3.35,6.4,.42,'#ffffff','#c8322b');F.text('남동탄우체국','S',L*.2,-.24,H-1.6,9,1.05,'#ffffff','#c8322b');
  const ys=[[1.2,3.2],[5.6,7.6],[9.7,11.7]];F.rows('E',2,Dp-2,L,ys,4.4,2.4,wf);F.rows('W',2,Dp-2,0,ys,4.4,2.4,wf);F.rows('N',2,L-2,Dp,ys,4.6,2.4,wf);
  F.parapet(0,L,0,Dp,H,.5,wf);F.box(L*.55,L*.8,Dp*.35,Dp*.7,H,H+2.6,C('#b7b6b0'));
  /* 문 옆의 빨간 우체통과 깃대(꾸밈) */
  F.box(L*.42-1.6,L*.42-1,-1.5,-.95,0,1.25,red);F.box(L*.42-1.66,L*.42-.94,-1.56,-.89,1.25,1.34,C('#8f1f1a'));F.cyl(L*.12,-3.5,0,.06,8,C('#c9ccd0'),8);
  return true;}

/* ---------- 동탄3지구대(겉모습은 어림) ---------- */
function police(b,G,A){const F=frontFrame(b,G,A);if(!F)return false;const C=A.C,L=F.L,Dp=Math.min(F.Dp,15),H=7.6,wl=C('#e9e8e3'),bl=C('#23479f'),dk=C('#2b3036'),wf=C('#f3f2ee'),st=C('#85847f'),mt=C('#5a6067');
  F.box(0,L,0,Dp,0,H,wl);F.slab('S',0,L,0,0,.6,.1,st);F.slab('S',0,L,0,3.4,3.95,.3,bl);
  const e0=L*.38,e1=e0+5.4;F.glass('S',e0+.4,e1-.4,.05,.2,3.1,1.15,2.9);F.box(e0-.6,e1+.6,-2.6,0,3.1,3.4,wf);F.box(e0-.6,e1+.6,-2.7,-2.6,3,3.5,bl);for(const a of[e0-.3,e1+.3])F.cyl(a,-2.2,0,.13,3.1,mt,8);
  F.rows('S',.8,e0-.8,0,[[1.1,2.9]],3.2,2.2,wf);F.rows('S',e1+.8,L-.8,0,[[1.1,2.9]],3.2,2.2,wf);F.rows('S',.8,L-.8,0,[[4.6,6.3]],3.2,2.2,wf);
  F.rows('E',1.5,Dp-1.5,L,[[1.1,2.9],[4.6,6.3]],3.6,2,wf);F.rows('W',1.5,Dp-1.5,0,[[1.1,2.9],[4.6,6.3]],3.6,2,wf);F.rows('N',1.5,L-1.5,Dp,[[1.1,2.9],[4.6,6.3]],3.8,2,wf);
  F.parapet(0,L,0,Dp,H,.5,wf);F.box(L*.6,L*.85,Dp*.3,Dp*.7,H,H+1.6,C('#b7b6b0'));
  F.text('동탄3지구대','S',(e0+e1)/2,-2.7,3.25,6,.4,'#ffffff','#23479f');F.text('동탄3지구대','S',L*.22,-.31,3.68,Math.min(8,L*.36),.5,'#ffffff','#23479f');
  /* 경찰 표지(노란 원판)와 순찰차(꾸밈) */
  F.slab('S',e1+1.7,e1+2.7,0,4.5,5.5,.08,C('#e8c532'));F.slab('S',e1+1.95,e1+2.45,0,4.75,5.25,.11,bl);F.car(L*.8,-5,0,'police');F.cyl(L*.06,-3,0,.06,7,C('#c9ccd0'),8);return true;}
return{civic,fire,post,police,fronts};
})();
