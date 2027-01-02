/* 정밀 건물(33판): 동탄9동 행정복지센터, 목동119안전센터, 남동탄우체국, 동탄3지구대.
   자동 건물 대신 여기서 따로 짓는다. 부딪힘 판정과 지도는 OpenStreetMap 윤곽을 그대로 쓴다.
   겉모습은 카카오맵 로드뷰(2026년 9월 촬영분)를 눈으로 보고 적은 조사 기록(docs/v33-survey.md)과 선생님이 주신 드론 사진을 따랐다.
   로드뷰 그림은 쓰지 않았고 저장하지도 않았다. 치수와 창 칸 수는 눈어림이다. 건물마다 본 것과 어림한 것을 주석과 data/overrides/landmarks.json 에 나눠 적었다. */
window.Landmarks=(function(){
'use strict';
const fronts={};
const FONT='"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
/* 건물 앞면을 기준으로 한 자리틀: a는 앞면을 따라(밖에서 볼 때 왼쪽에서 오른쪽), d는 안쪽 깊이, y는 높이 */
function frame(b,G,A,ox,oz,ux,uz,ns){const T=A.T,C=A.C,cx=(b.b[0]+b.b[2])/2,cz=(b.b[1]+b.b[3])/2,g=n=>G(n,cx,cz),P=g('plain'),vx=uz,vz=-ux,yaw=-Math.atan2(uz,ux),base=P.base||0;
  const W=(a,d)=>[ox+a*ux+d*vx,oz+a*uz+d*vz];
  const tops=[];/* 지금까지 놓은 상자의 윗면 [a0,a1,d0,d1,높이] */
  const F={P,g,W,C,base,yaw,
    box(a0,a1,d0,d1,y0,y1,col,n){const c=W((a0+a1)/2,(d0+d1)/2);const w=Math.abs(a1-a0),d=Math.abs(d1-d0),Q=n?g(n):P;Q.box(c[0],y0,c[1],w,y1-y0,d,col,yaw);
      /* 40.2판: 머리 위에 떠 있는 상자(처마, 천장, 내민 2층)는 밑면도 그린다. 상자에는 밑면이 없어서 올려다보면 하늘이나 뒤쪽 건물이 비쳐 지붕이 떠 보였다.
         다른 상자 위에 그대로 얹힌 것(지붕 덮개, 지붕 위 기계)은 밑이 보이지 않으므로 뺀다 */
      const A0=Math.min(a0,a1),A1=Math.max(a0,a1),D0=Math.min(d0,d1),D1=Math.max(d0,d1),on=tops.some(t=>Math.abs(t[4]-y0)<.02&&t[0]<=A0+.01&&t[1]>=A1-.01&&t[2]<=D0+.01&&t[3]>=D1-.01);tops.push([A0,A1,D0,D1,y1]);
      if(!on&&y0>=1.9&&Math.min(w,d)>=.3&&w*d>=.6)quad4(Q,[[a0,d0],[a1,d0],[a1,d1],[a0,d1]].map(q=>{const t=W(q[0],q[1]);return[t[0],y0,t[1]];}),[0,-1,0],col);},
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
    /* 세로 살(갈색 루버): 어두운 바탕 앞에 가는 살을 촘촘히 세운다 */
    louver(side,p0,p1,k,y0,y1,step=.3){const br=C('#7b5236'),bd=C('#3b2b20');F.slab(side,p0,p1,k,y0,y1,.06,bd);for(let p=p0+.05;p<p1-.1;p+=step)F.slab(side,p,p+.11,k,y0,y1,.24,br);},
    /* 그림 판: 캔버스에 그린 그림을 면 밖을 보게 세운다 */
    pattern(side,p0,p1,k,y0,y1,draw,pw=1024,ph=256){const tx=A.tex(pw,ph,draw,false),w=Math.abs(p1-p0),h=y1-y0,m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map:tx})),nx=side==='S'?-vx:side==='N'?vx:side==='E'?ux:-ux,nz=side==='S'?-vz:side==='N'?vz:side==='E'?uz:-uz,pc=(p0+p1)/2,c=side==='S'||side==='N'?W(pc,k):W(k,pc);
      m.position.set(c[0]+nx*.05,base+(y0+y1)/2,c[1]+nz*.05);m.rotation.y=Math.atan2(nx,nz);m.updateMatrix();m.matrixAutoUpdate=false;m.receiveShadow=true;A.scene.add(m);return m;},
    /* 글자 판 */
    text(str,side,pc,k,yc,w,h,fg,bg,font){return F.pattern(side,pc-w/2,pc+w/2,k,yc-h/2,yc+h/2,(q,cw,ch)=>{q.fillStyle=bg;q.fillRect(0,0,cw,ch);q.fillStyle=fg;q.textAlign='center';q.textBaseline='middle';let fs=Math.round(ch*.72);q.font='bold '+fs+'px '+(font||FONT);const mw=q.measureText(str).width;if(mw>cw*.92){fs=Math.floor(fs*cw*.92/mw);q.font='bold '+fs+'px '+(font||FONT);}q.fillText(str,cw/2,ch/2+fs*.04);},1024,Math.max(64,Math.round(1024*h/w)));},
    /* 둥근 기둥이나 원통 */
    cyl(a,d,y0,r,h,col,seg=14){const c=W(a,d);P.shape(new T.CylinderGeometry(r,r,h,seg),c[0],y0+h/2,c[1],1,1,1,col,yaw);},
    /* 꾸밈용 차(타고 움직이지 않는다): kind fire, amb, police */
    car(a,d,rot,kind,col){const c=W(a,d),V=window.Vehicles;if(V)V.put(P,kind,c[0],0,c[1],yaw+rot,C(col||(kind==='fire'?'#c8231c':'#f2f3f1')));}};
  /* 낮은 바닥 그림자(진짜 그림자를 끈 화질에서 보인다). ns: 한 건물에 자리틀을 여럿 만들 때 두 번째부터는 그리지 않는다 */
  if(!ns){const p=b.g[0],n=p.length/2,s=g('shade'),sx=-3.4,sz=-4.2;for(let i=0;i<n;i++){const j=(i+1)%n,a=p[i*2],d=p[i*2+1],e=p[j*2],f=p[j*2+1],q=s.v(a,0,d,0,1,0,0,0,[0,0,0]);s.v(e,0,f,0,1,0,0,0,[0,0,0]);s.v(e+sx,0,f+sz,0,1,0,0,0,[0,0,0]);s.v(a+sx,0,d+sz,0,1,0,0,0,[0,0,0]);s.i.push(q,q+1,q+2,q,q+2,q+3);}}
  return F;}
/* 찻길에 가장 가까운 긴 벽을 앞면으로 삼아 자리틀을 만든다(119, 우체국, 지구대) */
function frontFrame(b,G,A,pref){const p=b.g[0],n=p.length/2;let best=null,mx=0;for(let i=0;i<n;i++){const j=(i+1)%n;mx=Math.max(mx,Math.hypot(p[j*2]-p[i*2],p[j*2+1]-p[i*2+1]));}
  for(let i=0;i<n;i++){const j=(i+1)%n,a=p[i*2],d=p[i*2+1],e=p[j*2],f=p[j*2+1],l=Math.hypot(e-a,f-d);if(l<mx*.55)continue;
    /* 윤곽은 양의 방향으로 돈다: 바깥은 (dz,-dx) */
    const nx=(f-d)/l,nz=-(e-a)/l,qx=(a+e)/2+nx*8,qz=(d+f)/2+nz*8;let dm=1e9;if(!pref)for(const r of A.roads){if(r.k>4||qx<r.b[0]-60||qx>r.b[2]+60||qz<r.b[1]-60||qz>r.b[3]+60)continue;for(let k=0;k+3<r.p.length;k+=2)dm=Math.min(dm,A.segD(qx,qz,r.p[k],r.p[k+1],r.p[k+2],r.p[k+3])[0]);}
    /* 조사로 앞면 방향을 알면 그쪽을 보는 벽을 고른다 */
    if(pref)dm=-(nx*pref[0]+nz*pref[1])*1000-l;
    if(!best||dm<best.dm)best={dm,nx,nz};}
  if(!best)return null;const ux=best.nz,uz=-best.nx;/* 앞면 방향: 바깥 법선이 오른쪽에 오도록 (-uz,ux)=(nx,nz) */
  let a0=1e9,a1=-1e9,f0=-1e9,f1=1e9;for(let i=0;i<n;i++){const pa=p[i*2]*ux+p[i*2+1]*uz,pf=p[i*2]*best.nx+p[i*2+1]*best.nz;a0=Math.min(a0,pa);a1=Math.max(a1,pa);f0=Math.max(f0,pf);f1=Math.min(f1,pf);}
  const ox=ux*a0+best.nx*f0,oz=uz*a0+best.nz*f0,F=frame(b,G,A,ox,oz,ux,uz);F.L=a1-a0;F.Dp=f0-f1;fronts[b.lm]=b.front={x:ox+ux*F.L/2,z:oz+uz*F.L/2,nx:best.nx,nz:best.nz,ux,uz,L:F.L};return F;}      /* 40판: 같은 모양의 건물이 여럿이라 앞면은 건물마다(b.front) 따로 적는다 */

/* 39판: (x,z)에서 (nx,nz) 쪽으로 가다가 처음 만나는 찻길 인도의 바깥 가장자리까지의 거리. 없으면 0 */
/* 40.1판: (x0,z0) 에서 (nx,nz) 쪽으로 찻길 가장자리까지의 거리(인도가 아니라 아스팔트까지) */
function reachRoad(A,x0,z0,nx,nz,max){for(let t=1;t<max;t+=.1){const x=x0+nx*t,z=z0+nz*t;for(const r of A.roads){if(r.k>3||x<r.b[0]-12||x>r.b[2]+12||z<r.b[1]-12||z>r.b[3]+12)continue;for(let k=0;k+3<r.p.length;k+=2)if(A.segD(x,z,r.p[k],r.p[k+1],r.p[k+2],r.p[k+3])[0]<r.w/2)return t;}}return 0;}
function reach(A,x0,z0,nx,nz,max){for(let t=2;t<max;t+=.5){const x=x0+nx*t,z=z0+nz*t;for(const r of A.roads){if(r.k>3||x<r.b[0]-12||x>r.b[2]+12||z<r.b[1]-12||z>r.b[3]+12)continue;const m=r.w/2+Math.max(r.sl||0,r.sr||0)-.2;for(let k=0;k+3<r.p.length;k+=2)if(A.segD(x,z,r.p[k],r.p[k+1],r.p[k+2],r.p[k+3])[0]<m)return t;}}return 0;}

/* ---------- 동탄9동 행정복지센터 ----------
   39.5판(선생님 말씀 "행정복지센터 모습도 수정해줘"와 로드뷰 화면 7장, 2026년 3월 촬영분. 눈으로만 보고 저장소에 넣지 않았다)
   앞(남쪽) 왼쪽부터: 1층이 안으로 들어간 회색 2층 날개(갈색 세로 살, 옥상 유리 난간), 가라앉은 붉은 덩어리(본체와 높이가 거의 같다), 짙은 회색 돌 틀의 정문,
   회베이지 가로 판 본체(3층 띠창, 안으로 들어간 2층과 갈색 살, 앞에 선 회색 기둥, 동쪽 끝의 큰 갈색 살 벽).
   뒤(북쪽): 1층이 뚫린 2층 주차 건물(회색 기둥, 세워 둔 차, 노랑검정 띠, 세로 창 셋, 하늘이 비치는 갈색 살 가림막, 차단기와 파란 정산기), 3층 높이 유리벽과 뒷문, 붉은 덩어리의 높은 유리창, 시립바른어린이집.
   드론 사진으로 본 것(전부터): 주차 건물의 태양광 지붕, 남동쪽 둥근 진입로. 창 칸 수, 치수, 안쪽 모습은 어림 */
function civic(b,G,A){fronts.civic={x:-105,z:185,nx:.0263,nz:.99965,ux:.99965,uz:-.0263,L:86};const F=frame(b,G,A,-148,186,.99965,-.0263),C=A.C,bg=C('#cbc4b9'),bj=C('#a9a298'),bg2=C('#bdb6ab'),wf=C('#e4e1da'),tc=C('#96625a'),cg=C('#74787d'),cg2=C('#8b8f93'),st=C('#8b8a86'),dk=C('#2b3036'),mt=C('#5a6067'),rf=C('#d6d3cb'),gr=C('#b7b6b0'),pl=C('#9a9da1'),shd=C('#3a3d42'),blk=C('#23272c');
  const lv=(side,p0,p1,k,y0,y1)=>{F.slab(side,p0,p1,k,y0,y1,.06,C('#2f2522'));for(let p=p0+.05;p<p1-.1;p+=.34)F.slab(side,p,p+.15,k,y0,y1,.24,C('#6a5048'));};      /* 갈색 세로 살 */
  const jn=(side,a0,a1,k,y0,y1,step=1.25)=>{for(let y=y0+step;y<y1-.2;y+=step)F.slab(side,a0,a1,k,y,y+.045,.015,bj);};      /* 가로 판의 줄눈 */
  const slat=(side,p0,p1,k,y0,y1,step=.42,t=.3)=>{const br=C('#654a43');for(let p=p0+.05;p<p1-.1;p+=step)F.slab(side,p,p+.16,k,y0,y1,t,br);};      /* 뒤가 비치는 살 */
  const HD=8.2,HT=12.75,H=13;
  /* 서쪽 날개: 앞쪽 1층은 4m 들어가 그늘지고 기둥과 자전거 보관대가 있다. 뒤쪽(북쪽) 1층이 시립바른어린이집 */
  F.box(0,30,4,27,0,3.7,cg2);F.box(0,30,0,27,3.7,HD,cg2);F.box(0,30,4,4.05,0,3.7,shd);for(const a of[.4,7.4,14.4,21.4,29.2])F.box(a,a+.5,.2,.7,0,3.7,pl);F.box(.1,29.9,.1,4,3.62,3.7,shd);
  for(let a=2;a<27;a+=.8){F.box(a-.02,a+.02,1.6,1.65,0,.78,C('#b3b8bd'));F.box(a-.02,a+.02,2.5,2.55,0,.78,C('#b3b8bd'));F.box(a-.02,a+.02,1.6,2.55,.74,.78,C('#b3b8bd'));}
  jn('S',0,30,0,3.7,HD,1.5);for(const[p,q]of[[.6,2.9],[3.4,5.7],[6.2,8.5]])F.win('S',p,q,0,5.2,6.8,dk,.1);lv('S',9.2,18.4,0,3.7,HD);F.box(18.4,30,-.1,0,3.7,HD,cg);for(const[p,q]of[[19.2,21.4],[21.8,24],[24.6,26.8]])F.win('S',p,q,-.1,4.9,7,dk,.08);F.glass('S',27.1,29.8,-.1,4.4,7.6,1.3,1.6,[170,196,205]);
  F.rows('W',5,25,0,[[1.1,3],[4.9,6.8]],4.4,2.4,dk);F.box(.2,29.8,.2,26.8,HD,HD+.08,rf);F.glass('S',.3,29.7,.25,HD,HD+1.05,1.5,1.05,[225,238,244]);F.glass('W',.3,26.7,.25,HD,HD+1.05,1.5,1.05,[225,238,244]);F.glass('N',.3,29.7,26.75,HD,HD+1.05,1.5,1.05,[225,238,244]);F.box(8,16,10,18,HD,HD+2.2,gr);
  /* 뒷면: 맨 위 판과 갈색 살, 안으로 들어간 2층과 흰 기둥, 1층 세로 창과 어린이집 문 */
  {const k=27;F.box(0,30,k,k+.35,6.55,HD+.25,bg);jn('N',0,30,k+.35,6.55,HD+.25,.85);slat('N',15.6,21.6,k+.35,6.55,HD+.25,.3,.12);F.box(0,30,k,k+.35,0,3.75,bg);jn('N',0,30,k+.35,0,3.75);F.box(0,30,k,k+.02,3.75,6.55,shd);
    for(const[p,q]of[[1.4,7.2],[8.4,14.4],[15.8,21.4],[22.6,27.6]])F.glass('N',p,q,k+.02,4.2,6.3,1.4,2.1,[170,190,205]);for(const a of[.1,7.6,14.8,21.8,29.4])F.box(a,a+.5,k,k+.35,3.75,6.55,wf);F.glass('N',.5,29.4,k+.3,3.75,4.75,1.6,1,[214,228,234]);
    lv('N',22.6,29.8,k+.35,.1,3.6);for(const a of[1.2,2.9,4.6,7.6,9.2,16.4,18.2])F.win('N',a,a+1.05,k+.35,.5,2.75,dk,.08);
    F.box(10.6,15.2,k+.35,k+.42,.05,2.7,shd);F.glass('N',10.9,14.9,k+.42,.1,2.5,1,2.4,[205,222,232]);F.box(10.2,15.6,k+.35,k+1.5,2.75,2.95,cg);F.text('시립바른어린이집','N',12.9,k+.37,3.3,5.2,.5,'#3a4a78','#cbc4b9');
    F.box(1,4.2,k+.4,k+2.6,2.35,2.42,dk);F.box(2.6,2.66,k+1.5,k+1.56,0,2.4,dk);}
  /* 붉은 덩어리: 3층의 작은 창 둘, 아래의 작은 창 둘, 그 사이 갈색 살. 뒤쪽은 높은 유리창 */
  F.box(30,39,-.5,27,0,HT,tc);for(const y of[4.2,8.4])F.box(29.98,39.02,-.52,27.02,y,y+.05,C('#7f5049'));lv('S',30.6,38.4,-.5,3.9,8.2);for(const a of[31.6,35.2]){F.win('S',a,a+1.5,-.5,9.6,11,dk,.1);F.win('S',a,a+1.5,-.5,1.3,2.7,dk,.1);}
  F.rows('W',3,24,30,[[9.6,11]],5,1.6,dk);F.box(30.2,38.8,-.3,26.8,HT,HT+.3,C('#7f5049'));for(const a of[32,34.5,36.6])F.box(a-.03,a+.03,12,12.06,HT,HT+2.6,mt);
  F.box(31.6,36.6,27,27.08,2.9,11.6,dk);F.quad('glassw','N',31.8,36.4,27.12,3.1,11.4,[196,216,230],3,5);
  /* 정문: 짙은 회색 돌 틀(1, 2층), 2층의 큰 창, 아래의 넓은 유리문. 문 위에 얇은 캐노피와 가로 이름판, 계단 없이 앞마당과 평평하게 이어진다 */
  F.box(39,48.2,0,27,0,H,bg);{const m=43.6,hw=2.3;F.box(39,48.2,-.9,0,0,.05,st);F.box(39,40.2,-.9,0,0,8.7,cg);F.box(47,48.2,-.9,0,0,8.7,cg);F.box(40.2,47,-.9,0,7.6,8.7,cg);F.box(40.2,47,-.9,0,3.3,4.6,cg);for(const y of[1.6,3.1,4.6,6.1,7.6])F.box(38.98,48.22,-.92,-.9,y,y+.04,C('#5f6368'));
    F.box(40.2,47,-.25,0,4.6,7.6,dk);F.quad('glassw','S',40.4,46.8,-.29,4.75,7.45,[180,202,212],5,2);
    F.box(m-hw-1.1,m+hw+1.1,-.2,0,0,3.3,blk);for(let k=0;k<4;k++){const a0=m-hw+k*hw/2+.04,a1=m-hw+(k+1)*hw/2-.04;F.glass('S',a0,a1,-.22,.08,2.6,1.05,2.52,[214,230,242]);}for(const a of[m-hw-.95,m+hw+.15])F.glass('S',a,a+.8,-.22,.08,2.6,.8,2.52,[190,210,222]);
    for(const a of[m-.16,m+.12])F.box(a,a+.04,-.32,-.22,.95,1.45,C('#c9ccd0'));F.box(m-hw-1,m+hw+1,-2.1,-.05,2.72,2.92,C('#6a6f76'));F.text('동탄9동 행정복지센터','S',m,-2.1,2.82,3.8,.2,'#ffffff','#6a6f76');F.box(m-1.6,m+1.6,-2,-.3,0,.04,C('#4a4f55'));
    F.win('S',40.4,42.2,0,9.7,11.4,dk,.1);F.win('S',42.8,46.6,0,9.7,11.4,dk,.1);
    /* 길 양옆의 낮은 생울타리 */
    const hg=C('#4a7a3a'),hg2=C('#3f6b32');for(const a of[m-5.8,m+5.8])for(let d=-4.6;d>-15;d-=2.8){const dy=-(4.2+(-d))*.03+.1;F.box(a-.45,a+.45,d-2.8,d,-.8,.62+dy,hg);F.box(a-.38,a+.38,d-2.75,d-.05,.62+dy,.7+dy,hg2);}}
  /* 본체: 1층 긴 창, 안으로 들어간 2층(유리 난간), 그 위를 덮는 3층 */
  F.box(48.2,86,0,22,0,4.05,bg);F.box(48.2,86,2.6,22,4.05,8.3,bg2);F.box(48.2,86,0,22,8.3,H,bg);F.slab('S',48.2,86,0,0,.5,.1,st);F.slab('E',0,22,86,0,.5,.1,st);jn('S',48.2,86,0,0,4.05);jn('S',48.2,86,0,8.3,H);jn('S',39,48.2,0,8.7,H);jn('E',0,22,86,0,H);
  for(const[p,q]of[[49.4,54.4],[55.2,61],[62.2,69.4]]){F.box(p-.12,q+.12,-.07,0,1.05,3.05,dk);F.quad('glassw','S',p,q,-.1,1.15,2.95,[128,160,165],Math.round((q-p)/1.3),1);}
  lv('S',48.6,55.6,0,4.05,7.3);F.glass('S',55.8,71.4,2.6,4.5,8,1.4,1.8,[176,196,206]);F.glass('S',55.6,71.6,.12,4.05,5.1,1.6,1.05,[228,240,246]);F.box(55.6,71.6,.08,.16,5.08,5.15,mt);F.box(71.6,86,.3,2.6,4.05,8.3,bg2);
  lv('S',72.2,85.2,.02,.5,7.2);F.glass('S',72.2,85.6,.3,7.3,8.25,1.5,.9,[214,228,234]);
  for(const a of[60,71.6,85.5])F.box(a-.22,a+.22,-.6,-.2,0,11.6,pl);
  /* 3층 띠창: 짙은 틀에 푸른 유리 */
  for(const[a0,a1]of[[49.6,50.8],[52,59.4],[61.4,69.6],[72.6,74.2],[75.8,82]]){F.slab('S',a0-.15,a1+.15,0,9.6,11.4,.1,dk);F.quad('glassw','S',a0,a1,-.13,9.72,11.28,[176,202,222],Math.max(1,Math.round((a1-a0)/1.5)),1);}
  /* 낱글자 간판: 동쪽 끝 3층 창 위 */
  F.pattern('S',72.4,85.6,-.02,11.72,12.62,(q,w,h)=>{q.fillStyle='#cbc4b9';q.fillRect(0,0,w,h);q.textBaseline='middle';q.font='bold '+Math.round(h*.7)+'px '+FONT;let x=w*.03;q.fillStyle='#b5553a';q.beginPath();q.arc(x+h*.3,h/2,h*.26,0,6.3);q.fill();x+=h*.75;
    for(const[t,c]of[['동탄9동 ','#3a3d42'],['행정','#b5553a'],['복지','#3a3d42'],['센터','#b5553a']]){q.fillStyle=c;q.fillText(t,x,h/2+2);x+=q.measureText(t).width;}},1024,72);
  F.rows('E',2,20,86,[[1.2,3.2],[5.3,7.1],[9.6,11.3]],4.5,2.4,dk);
  /* 본체 뒷면: 3층 높이 유리벽과 뒷문, 네모 창 줄, 유리 지붕이 달린 바깥 철계단 */
  F.box(48.2,55,22,27,0,H,bg);jn('N',39,55,27,0,H);F.box(39.4,46.6,27,27.08,0,10.9,dk);F.quad('glassw','N',39.6,46.4,27.12,3.1,10.7,[176,200,214],5,4);F.box(40.6,45.4,27,28.8,2.7,2.95,cg);for(let k=0;k<4;k++)F.glass('N',41+k*1.05,41.95+k*1.05,27.12,.08,2.55,1,2.4,[205,222,232]);
  F.win('N',49,50.8,27,9.6,11.2,dk,.1);F.win('N',52,53.8,27,9.6,11.2,dk,.1);F.win('N',49,53.8,27,5.4,7,dk,.1);
  {const sx=C('#5d6268');for(let i=0;i<14;i++){F.box(47.8+i*.36,48.2+i*.36,28.1,29.7,.28*(i+1)-.08,.28*(i+1),sx);}for(const d of[28.1,29.66])for(let i=0;i<14;i+=2){F.box(47.8+i*.36,47.86+i*.36,d,d+.05,.28*(i+1),.28*(i+1)+1,sx);}F.box(52.8,54.9,27.2,29.7,3.84,3.96,sx);for(const a of[52.9,54.8])for(const d of[27.4,29.5])F.box(a-.06,a+.06,d-.06,d+.06,0,6.4,sx);F.glass('N',52.7,55,29.72,3.96,4.96,1.1,1,[214,228,234]);F.box(47.6,55,27.1,30,6.4,6.5,C('#c5d6de'));for(const a of[47.8,50.4])F.box(a-.05,a+.05,29.6,29.7,0,6.4,sx);}
  F.parapet(39,86,0,22,H,.35,bg);F.box(39.3,85.7,.3,21.7,H,H+.06,rf);F.box(39.3,54.7,22,26.7,H,H+.06,rf);F.box(52,62,13,20,H,H+2.6,gr);F.g('solar').flat([[...F.W(66,4),...F.W(83,4),...F.W(83,11),...F.W(66,11)]],H+.4,[255,255,255],.5);
  /* 주차 건물: 1층은 기둥만 있는 열린 주차장(차가 서 있다), 위층은 회베이지 가로 판 벽. 북쪽 서편과 서쪽 남편은 하늘이 비치는 갈색 살 가림막 */
  const Y1=3.9,Y2=7.9,asph=C('#5d6064'),cl=C('#c9cac8'),yb=C('#e8b62a');F.box(55.2,111.8,22.2,58.8,0,.04,asph);F.box(55,112,22,59,Y1-.25,Y1+.35,cl);F.box(55.3,111.7,22.3,58.7,Y1+.35,Y1+.4,asph);
  {const wall=(side,p0,p1,k)=>{F.slab(side,p0,p1,k,Y1,Y2,.16,bg);jn(side,p0,p1,side==='N'||side==='E'?k+.16:k-.16,Y1,Y2);};
    wall('N',80.5,112,59);wall('N',55,58.8,59);wall('E',22,59,112);wall('W',43.5,59,55);wall('W',27,31,55);wall('S',86,112,22);
    slat('N',58.8,80.5,59,Y1-.3,Y2+.15);slat('W',31,43.5,55,Y1-.3,Y2+.15);const rl=C('#574039');for(const y of[Y1+.1,Y2-.35]){F.slab('N',58.8,80.5,59,y,y+.16,.1,rl);F.slab('W',31,43.5,55,y,y+.16,.1,rl);}
    for(const a of[86.2,88.8,91.4]){F.slab('N',a-.1,a+1.3,59.16,4.7,7.1,.06,dk);F.quad('glassw','N',a,a+1.2,59.25,4.8,7,[150,195,230],1,2);}
    F.slab('N',106.2,110.9,59.16,6.1,7,.06,dk);F.quad('glassw','N',106.3,110.8,59.25,6.2,6.9,[150,190,220],3,1);F.slab('W',46.6,57,54.84,5.9,7.1,.06,dk);F.quad('glassw','W',46.7,56.9,54.75,6,7,[150,190,220],4,1);}
  for(let a=55.3;a<=112;a+=8.05)for(const d of[22.4,31.4,40.5,49.6,58.4]){F.box(a-.3,a+.3,d-.3,d+.3,0,Y1-.2,pl);if(d>58||a<56)for(let y=.1;y<1.2;y+=.4)F.box(a-.34,a+.34,d-.34,d+.34,y,y+.2,yb);}
  {const cc=['#e9eaec','#2f3237','#9aa1a8','#f3f3f1','#3d4f6b','#c7c9cc','#eceae4','#1f2226'],car=(a,d,y,i)=>{F.box(a-.88,a+.88,d-2.15,d+2.15,y+.3,y+.86,C(cc[i%8]));F.box(a-.78,a+.78,d-1.2,d+1.35,y+.86,y+1.4,C('#27333f'));F.box(a-.9,a+.9,d-1.55,d-.95,y,y+.6,C('#1d1f22'));F.box(a-.9,a+.9,d+.95,d+1.55,y,y+.6,C('#1d1f22'));};let i=0;
    for(let a=82;a<111;a+=2.65){i++;if(i%6!==4)car(a,56.2,0,i*3);if(i%5!==2)car(a,43.6,0,i*5+1);}for(let a=57.4;a<72;a+=2.65){i++;if(i%4)car(a,43.6,0,i*3);}for(let a=96.6;a<110;a+=2.7){i++;if(i%4!==1){car(a,52.5,Y1+.4,i*3);}if(i%3)car(a,43.5,Y1+.4,i*7);}}
  /* 들머리: 안전 띠, 정산기와 차단기, 나가는 곳·들어오는 곳 표시 */
  {const bl=C('#2b57b8'),wh=C('#eceae4'),a0=73.6;F.box(a0-.9,a0+.9,60,66.4,0,.18,yb);for(const d of[61.2,63.4]){F.box(a0-.35,a0+.35,d-.4,d+.4,.18,1.45,wh);F.box(a0-.37,a0+.37,d-.42,d+.42,.18,.8,bl);}F.box(a0-.3,a0+.3,65,65.6,.18,1.5,C('#26292d'));for(const[a,sg]of[[a0+.5,1],[a0-.5,-1]]){F.box(a-.05,a+.05,62.3,62.4,1,4.1,wh);F.box(a-.06,a+.06,62.28,62.42,2,2.4,C('#c8372d'));F.box(a-.06,a+.06,62.28,62.42,3,3.4,C('#c8372d'));}
    F.text('OUT','N',77.4,59.36,Y1+.25,1.7,.4,'#ffffff','#5f3d33');F.text('IN','N',69.6,59.36,Y1+.25,1.2,.4,'#ffffff','#5f3d33');F.text('높이 제한 2.2m','N',69.6,59.32,Y1-.62,2.9,.42,'#f2c531','#23272c');}
  /* 옥상 태양광 지붕(드론 사진). 땅에서는 살 가림막 뒤에 가려 보이지 않는다 */
  for(let r=0;r<3;r++){const d0=24.5+r*11.3,d1=d0+9.6,y=Y2-.35;F.g('solar').flat([[...F.W(57,d0),...F.W(93,d0),...F.W(93,d1),...F.W(57,d1)]],y+.12,[255,255,255],.5);F.box(57,93,d0,d1,y-.06,y+.06,mt);for(let a=58;a<=92.1;a+=11.3)for(const d of[d0+.8,d1-.8])F.box(a-.07,a+.07,d-.07,d+.07,Y1+.4,y,mt);}
  /* 둥근 진입로: 부채꼴 살 지붕과 가운데 흰 원통(드론 사진) */
  {const ca=100,cd=26,R=14,y0=5.4,P=F.P,rc=C('#5c6066'),rl=C('#474b50');F.cyl(ca,cd-1,0,3.7,8.2,wf,20);F.cyl(ca,cd-1,8.2,3.9,.25,gr,20);
    const N=18,a0=Math.PI*1.06,a1=Math.PI*1.94;
    for(let i=0;i<N;i++){const t0=a0+(a1-a0)*i/N,t1=a0+(a1-a0)*(i+1)/N,p0=F.W(ca,cd),p1=F.W(ca+Math.cos(t0)*R,cd+Math.sin(t0)*R),p2=F.W(ca+Math.cos(t1)*R,cd+Math.sin(t1)*R),col=i%2?rc:rl,k=P.v(p0[0],y0+1.5,p0[1],0,1,0,0,0,col);P.v(p1[0],y0,p1[1],0,1,0,0,0,col);P.v(p2[0],y0,p2[1],0,1,0,0,0,col);P.i.push(k,k+1,k+2,k,k+2,k+1);
      const l=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]),m=[(p1[0]+p2[0])/2,(p1[1]+p2[1])/2],yw=-Math.atan2(p2[1]-p1[1],p2[0]-p1[0]);P.box(m[0],0,m[1],l+.05,1.15,.22,bg,yw);P.box(m[0],y0-.35,m[1],l+.05,.4,.25,bg,yw);if(i%3===0)P.box(p1[0],0,p1[1],.3,y0,.3,wf,0);}}
  return true;}
/* 행정복지센터 앞마당 바닥(정문까지의 길)과 119안전센터 앞마당 */
/* 39.1판: 지도 자료(OpenStreetMap)에 없어 손으로 더한 건물들(data/overrides/buildings.json 의 add).
   모두 선생님이 주신 로드뷰 화면과 사진을 눈으로 보고 지었다(그림은 저장하지 않았다). 자리와 치수는 어림이다.
   가게 이름은 선생님이 넣으라고 한 것(CU, 이마트)만 우리 글씨로 적었고 간판 그림은 베끼지 않았다. 다른 가게는 이름 없는 색 판이다 */
/* 파크릭스 동 앞의 1층 기단부와 가게 줄(5길, 정류장 '행복주택' 맞은편) */
function podium(b,G,A){const o=b.o||{},F=frontFrame(b,G,A,o.front||[1,0]);if(!F)return false;const C=A.C,L=F.L,Dp=F.Dp,H=b.h,st=C('#d9d5cc'),st2=C('#c4c0b6'),bk=C('#1f2124');
  F.box(0,L,0,Dp,0,H,st);F.slab('S',0,L,0,H-.3,H,.1,st2);F.slab('S',0,L,0,0,.35,.06,st2);
  /* 테라스의 검은 쇠 난간 */
  F.box(0,L,-.04,.04,H+1.0,H+1.07,bk);for(let a=.1;a<L;a+=1.9)F.box(a,a+.06,-.03,.03,H,H+1.0,bk);
  /* 남쪽: 세로 틈이 있는 돌벽 */
  const s0=Math.max(2,L-27.5);for(let a=1.6;a<s0-1.5;a+=2.6)F.box(a,a+.45,-.03,0,.5,H-.6,C('#55585d'));
  /* 가게 셋: 짙은 간판 가게, 보라 차양 가게, CU */
  const U=[[s0,s0+9.5,'#2a2c30',null],[s0+9.5,s0+17.5,'#4a3566','#6d4aa6'],[s0+17.5,L-.6,'#6a3f9c',null]];
  U.forEach(([a0,a1,sg,aw],i)=>{F.glass('S',a0+.35,a1-.35,0,.25,2.95,1.5,2.7,[210,226,238]);F.box(a0,a0+.35,-.12,0,0,H-.3,st2);F.slab('S',a0+.36,a1-.01,0,3.1,3.95,.14,C(sg));
    if(aw)F.box(a0+.4,a1-.05,-1.15,-.15,2.78,2.92,C(aw));
    if(i===2&&o.sign)F.text(o.sign,'S',(a0+a1)/2,-.16,3.52,Math.min(3,a1-a0-1),.68,'#ffffff','#6a3f9c','Arial Black,Arial,sans-serif');});
  F.box(L-.6,L,-.12,0,0,H-.3,st2);return true;}
/* 목동 상가 네거리의 이마트(자리는 어림) */
function emart(b,G,A){const o=b.o||{},C=A.C,p=b.g[0],n=p.length/2,H=b.h,gr=C('#8d9095'),g2=C('#7b7e83'),yl=C('#f2c200'),rd=C('#a8262e'),bk=C('#222427'),st=o.store_toward||[.71,-.71],rt=o.road_toward||[0,-1];
  /* 39.2판: 선생님이 지도 화면으로 알려 주신 자리(큰길 남쪽 상가 줄의 동쪽 끝 건물)로 옮기면서, 네모 상자 대신 지도 자료의 윤곽대로 벽을 세운다.
     벽마다 자리틀을 하나씩 만든다(밖에서 볼 때 왼쪽 끝이 a=0). 북동 모퉁이의 비스듬한 면이 가게 앞면(유리, 붉은 차양, 글자)이고,
     큰길 쪽 벽은 모퉁이 가까이에 작은 차양과 글자, 나머지는 창 없는 회색 판 벽(로드뷰 2026년 6월 촬영분으로 본 것). 유리 칸 수, 파라솔·말뚝 자리는 어림 */
  const ES=[];for(let i=0;i<n;i++){const j=(i+1)%n,a=p[i*2],d=p[i*2+1],e=p[j*2],f=p[j*2+1],l=Math.hypot(e-a,f-d);if(l<.6)continue;ES.push({l,nx:(f-d)/l,nz:-(e-a)/l,F:frame(b,G,A,e,f,-(e-a)/l,-(f-d)/l,ES.length>0)});}
  if(ES.length<3)return false;let mx=0;for(const e of ES)mx=Math.max(mx,e.l);
  const dot=(e,v)=>e.nx*v[0]+e.nz*v[1];let S=null,R=null;for(const e of ES){if(e.l<mx*.5&&e.l>3&&dot(e,st)>.6&&(!S||dot(e,st)>dot(S,st)))S=e;if(e.l>=mx*.5&&(!R||dot(e,rt)>dot(R,rt)))R=e;}
  for(const e of ES){const F=e.F,l=e.l;F.box(0,l,0,.35,0,H-.5,gr);F.box(-.12,l+.12,-.12,.4,H-.5,H+.15,yl);for(let a=3;a<l-.5;a+=3)F.box(a,a+.05,-.025,0,0,H-.5,g2);for(const y of[2.05,3.3,4.5])if(y<H-.8)F.box(0,l,-.02,0,y,y+.04,g2);}
  ES[0].F.P.flat(b.g,H+.1,C('#6f7276'));
  if(S){const F=S.F,l=S.l;F.glass('S',.35,l-.35,0,.2,2.8,1.3,2.6,[205,222,235]);F.slab('S',.25,l-.25,0,2.8,2.95,.08,yl);for(const a of[.25,l-.37])F.slab('S',a,a+.12,0,0,2.8,.08,yl);
    F.box(-.5,l+.5,-1.7,-.02,2.98,3.22,rd);F.box(-.5,l+.5,-1.72,-1.66,2.8,3.0,C('#8f1f26'));
    if(o.sign)F.text(o.sign,'S',l/2,-.06,H-1.75,Math.min(l-.8,6.6),1.2,'#ffd21f','#8d9095');
    /* 앞마당: 짙은 파라솔 하나와 검은 말뚝 줄(인도 가장자리 안쪽) */
    /* 39.2판: 앞마당이 찻길 쪽으로 조금 오르막이라 파라솔과 말뚝은 가게 바닥이 아니라 그 자리 땅 위에 세운다 */
    const gy=(a,d)=>{const c=F.W(a,d);return A.hillAt(c[0],c[1])-F.base;};
    {const c=F.W(-2.6,-5),y=gy(-2.6,-5);F.cyl(-2.6,-5,y,.06,2.5,bk,8);F.P.shape(new A.T.ConeGeometry(2.3,1.0,4),c[0],y+2.95,c[1],1,1,1,C('#4b3a30'),F.yaw+Math.PI/4);}
    const c0=F.W(l/2,0),r=reach(A,c0[0],c0[1],S.nx,S.nz,24);if(r>5)for(let i=-2;i<=2;i++){const d=-Math.min(r-.7,7.2);F.cyl(l/2+i*2.3,d,gy(l/2+i*2.3,d),.08,.85,bk,8);}
    fronts.emart={x:c0[0],z:c0[1],nx:S.nx,nz:S.nz,ux:-S.nz,uz:S.nx,L:l,pv:[]};
    /* 찻길 쪽 벽 앞은 인도까지 블록 바닥(사진: 건물 앞이 잔디가 아니라 포장). 인도가 14m 안에 있는 벽만 */
    for(const e of ES){const m=e.F.W(e.l/2,0),r2=reach(A,m[0],m[1],e.nx,e.nz,14);if(r2>1.2){const r3=e===S?Math.min(r2,10.5):r2+.3;fronts.emart.pv.push([m[0]+e.nx*.05,m[1]+e.nz*.05,m[0]+e.nx*r3,m[1]+e.nz*r3,e.l+(e===S?8:.4)]);}}}
  if(R){const F=R.F,l=R.l,sc=S?S.F.W(S.l/2,0):F.W(0,0),q0=F.W(0,0),q1=F.W(l,0),n0=Math.hypot(q0[0]-sc[0],q0[1]-sc[1])<Math.hypot(q1[0]-sc[0],q1[1]-sc[1]),m=a=>n0?a:l-a,sp=(a0,a1)=>n0?[a0,a1]:[l-a1,l-a0];
    {const[a0,a1]=sp(.8,4.8);F.glass('S',a0,a1,0,.2,2.8,1.3,2.6,[205,222,235]);const[b0,b1]=sp(.5,7.4);F.box(b0,b1,-1.35,-.02,2.98,3.2,rd);F.box(b0,b1,-1.37,-1.31,2.82,3.0,C('#8f1f26'));const[c1,c2]=sp(5.3,6.5);F.slab('S',c1,c2,0,.1,2.3,.5,C('#e9e9e6'));}
    if(o.sign2&&l>16){F.text(o.sign2,'S',m(9.2),-.06,H-1.75,7,1.0,'#ffd21f','#8d9095');for(const a of[4.4,14])F.slab('S',m(a)-.9,m(a)+.9,0,H-2.0,H-1.5,.07,yl);}}
  return true;}
/* 39.2판(선생님이 주신 로드뷰 화면, 2026년 6월 촬영분): 우체국 차 들머리 북쪽, 작은 길 서쪽 인도 바로 뒤의 낮고 긴 회색 상자 건물.
   위는 창 없는 밝은 회색 판 벽, 아래는 흰 세로 살 가림벽, 길 쪽 가운데에 차 들머리(어두운 안쪽)와 노란 차단기 기둥, 인도 가장자리에 검은 말뚝 줄.
   지도 자료에 없는 건물이라 자리·크기·높이는 모두 어림(data/overrides/buildings.json). 쓰임새를 몰라 이름표는 없다. 북쪽 끝의 바깥 쇠 계단은 만들지 않았다 */
function slatbox(b,G,A){const o=b.o||{},F=frontFrame(b,G,A,o.front||[1,0]);if(!F)return false;const C=A.C,L=F.L,Dp=F.Dp,H=b.h,gy=C('#aaa9a8'),g2=C('#939292'),wh=C('#ebebe8'),dk=C('#2a2c30'),yl=C('#e2a81a'),bk=C('#222427'),y1=2.9,e0=L*.44,e1=e0+6.2;
  F.box(0,L,0,Dp,y1,H,gy);F.box(-.06,L+.06,-.06,Dp+.06,H,H+.12,g2);F.box(.3,e0,.3,Dp-.3,0,y1,C('#77797c'));F.box(e1,L-.3,.3,Dp-.3,0,y1,C('#77797c'));F.box(e0,e1,2.2,Dp-.3,0,y1,dk);for(let a=4;a<L-1;a+=4)F.box(a,a+.04,-.02,0,y1,H,g2);
  const slat=(side,p0,p1,k)=>{for(let q=p0;q<p1-.05;q+=.4)F.slab(side,q,q+.27,k,0,y1,.16,wh);};
  slat('S',.2,e0-.3,0);slat('S',e1+.3,L-.2,0);slat('W',.2,Dp-.2,0);slat('E',.2,Dp-.2,L);slat('N',.2,L-.2,Dp);
  F.box(e0-.3,e0,-.05,.5,0,y1,gy);F.box(e1,e1+.3,-.05,.5,0,y1,gy);
  F.box(e0+.5,e0+.85,-1.1,-.75,0,1.15,yl);F.box(e0+.85,e1-.6,-.98,-.9,.95,1.05,C('#f1f0ec'));
  {const gy=a=>{const c=F.W(a,-1.5);return A.hillAt(c[0],c[1])-F.base;};for(let i=0;i<5;i++)F.cyl(1.5+i*2.6,-1.5,gy(1.5+i*2.6),.08,.9,bk,8);for(let i=0;i<4;i++)F.cyl(e1+2+i*2.6,-1.5,gy(e1+2+i*2.6),.08,.9,bk,8);}
  return true;}
/* 만의천5교 건너 오른쪽의 주황 벽돌 건물(3층, 덩어리 셋). 쓰임새를 몰라 이름표는 없다 */
function brick3(b,G,A){const o=b.o||{},F=frontFrame(b,G,A,o.front||[-1,0]);if(!F)return false;const C=A.C,L=F.L,Dp=F.Dp,H=b.h,bk=C('#b96a41'),oc=C('#ad8650'),st=C('#cfcdc7'),gy=C('#8b8f94'),dg=C('#4a4d52'),HB=H-1.6,g0=L*.32,g1=g0+5;
  /* 밝은 회색 돌 상자(더 높다): 창 없는 넓은 벽, 1층 셔터 문 둘. 뒷벽 가운데에 크고 짙은 회색 면, 옆벽에 가늘고 긴 세로 창 넷 */
  F.box(0,g0,0,Dp,0,H,st);for(const a of[g0*.14,g0*.56]){F.box(a,a+g0*.3,-.04,0,0,3.4,gy);for(let y=.4;y<3.3;y+=.42)F.box(a,a+g0*.3,-.06,-.04,y,y+.04,dg);}
  for(let y=2.9;y<H-.5;y+=2.9)F.box(0,g0,-.02,0,y,y+.04,C('#b4b2ac'));
  F.slab('N',g0*.2,g0*.8,Dp,1.8,H-1.6,.06,dg);
  for(let i=0;i<4;i++){const d=1.6+i*(Dp-3.2)/3;F.glass('W',d-.25,d+.25,0,1.4,H-1.6,.5,H-3);}
  /* 가운데: 푸른빛 유리벽 띠(조금 들어가 있다) */
  F.box(g0+.02,g1-.02,1.4,Dp-.5,0,HB-.3,C('#7da3b6'));F.glass('S',g0+.02,g1-.02,1.4,0,HB-.3,1.25,1.55,[150,196,222]);
  /* 주황·황토 벽돌 덩어리: 2·3층 작은 네모 창 줄, 1층 유리 들머리와 회색 기둥 */
  F.box(g1,L,0,Dp,0,HB,bk);F.box(g1,L,-.05,0,3.5,3.9,oc);F.box(g1-.02,L+.02,-.06,Dp+.06,HB,HB+.35,C('#a9643a'));
  F.rows('S',g1+.8,L-.8,0,[[4.7,6.1],[7.5,8.9]],2.3,1.15,gy);
  {const m=(g1+L)/2;F.glass('S',m-3.6,m+3.6,0,.25,3.2,1.2,2.95,[200,220,235]);for(const a of[m-4.2,m+3.7])F.box(a,a+.5,-.9,0,0,3.5,gy);F.box(m-4.4,m+4.4,-1.3,0,3.5,3.78,gy);}
  return true;}
/* 45판(선생님이 주신 하늘 사진): 만의천5교 앞의 낮고 긴 짙은 회색 건물들. 쓰임새를 몰라 이름표는 없다.
   윤곽을 따라 벽과 층마다 긴 띠 창을 세우고, 지붕은 잔디(둘레에 밝은 돌 난간벽). deck 이 있으면 북쪽 덩어리: 지붕의 서쪽은 가로 살, 동쪽은 두 가지 초록 바닥, 작은 상자 하나 */
function lawnroof(b,G,A){const o=b.o||{},F=frame(b,G,A,0,0,1,0),C=A.C,P=F.P,GW=F.g('glassw'),p=b.g[0],n=p.length/2,H=b.h,dg=C('#54575c'),d2=C('#3e4145'),st=C('#cfccc3'),FL=o.floors||[[1.0,H/2-.5],[H/2+.7,H-.9]];
  for(let i=0;i<n;i++){const j=(i+1)%n,a=p[i*2],d=p[i*2+1],e=p[j*2],f=p[j*2+1],l=Math.hypot(e-a,f-d);if(l<.2)continue;const nx=(f-d)/l,nz=-(e-a)/l,yaw=-Math.atan2(f-d,e-a),mx=(a+e)/2,mz=(d+f)/2;
    P.wall(e,f,a,d,-1.6,H,nx,nz,0,1,0,1,dg);
    if(l>4.5)for(const[y0,y1]of FL){if(A.hillAt(mx+nx*1.6,mz+nz*1.6)-F.base>y0+.3)continue;/* 땅에 묻힌 층에는 창을 내지 않는다 */const m=.18/l,ax=a+(e-a)*m+nx*.04,az=d+(f-d)*m+nz*.04,ex=e-(e-a)*m+nx*.04,ez=f-(f-d)*m+nz*.04;GW.wall(ex,ez,ax,az,y0,y1,nx,nz,0,Math.max(1,Math.round(l/1.8)),0,1,[130,158,176]);P.box(mx+nx*.06,y1,mz+nz*.06,l,.12,.14,d2,yaw);P.box(mx+nx*.06,y0-.12,mz+nz*.06,l,.12,.14,d2,yaw);}
    P.box(mx-nx*.12,H,mz-nz*.12,l+.3,.45,.36,st,yaw);}
  if(!o.deck){P.flat([p],H+.2,C('#86994f'));return true;}
  P.flat([p],H+.06,C('#8d9290'));
  {const D=frontFrame(b,G,A,o.front||[-1,0]);if(!D)return true;const L=D.L,W=D.Dp,x1=W*.4,bar=C('#b9bdbb'),g1=C('#3f9a5a'),g2=C('#1f6b45');
    for(let y=.7;y<L-1;y+=.5)D.box(y,y+.16,.6,x1,H+.3,H+.5,bar);for(const a of[.5,L*.28,L*.64,L-1])D.box(a,a+.3,.5,x1+.1,H+.06,H+.56,st);D.box(.5,L-.7,x1,x1+.3,H+.06,H+.56,st);
    const N=14,w=t=>x1+.3+(W-.4-x1-.3)*(.5+.22*Math.sin(t*Math.PI*2.3+.6)),A2=[];for(let i=0;i<=N;i++){const t=i/N,c=D.W(.4+(L-.8)*t,w(t));A2.push(c[0],c[1]);}
    const q=(a,d)=>D.W(a,d),R=(...L2)=>L2.flatMap(v=>q(...v));P.flat([R([.4,x1+.3],[L-.4,x1+.3],[L-.4,W-.4],[.4,W-.4])],H+.1,g1);P.flat([[...A2,...R([L-.4,W-.4],[.4,W-.4])]],H+.13,g2);
    D.box(L*.68,L*.68+3.2,W-3.6,W-.5,H+.06,H+1.5,C('#d6d2c4'));}
  return true;}
function ground(K){
  /* 39.1판: 5길 가게 줄 앞마당(밝은 블록). 39.2판: 이마트 앞마당은 새 자리(북동 모퉁이의 가게 앞면 앞)로 옮겼다. 넓이는 어림 */
  {const bl=K.C('#d5d1c8');K.ribbon('side',[201.7,-624.5,201.7,-585.5],4.6,bl,.5,false);
    const fe=fronts.emart;if(fe)for(const q of fe.pv)K.ribbon('side',[q[0],q[1],q[2],q[3]],q[4],bl,.5,false);}
  /* 39.2판(선생님이 주신 로드뷰 화면): 우체국 차 들머리가 인도를 가로지르는 자리의 붉은 바탕 흰 줄(찻길 횡단보도가 아니라 인도 위의 표시). 자리와 길이는 어림 */
  {const rd=K.C('#b8493f'),wh=K.C('#f1f0ec'),a=[-1448.1,123.6],d=[-.211,.977],n=17;for(let i=0;i<n;i++){const p=[a[0]+d[0]*i*.55,a[1]+d[1]*i*.55];K.ribbon('mark',[p[0],p[1],p[0]+d[0]*.55,p[1]+d[1]*.55],2.9,i%2&&i>1&&i<n-2?wh:rd,1,false);}}
  /* 38판(로드뷰 2026년 9월): 큰길 인도에서 정문까지 곧게 뻗은 넓은 포장길 하나. 인도 쪽에서 나팔처럼 넓어진다.
     문 바로 앞은 밝은 회색 돌, 큰길 쪽은 분홍빛 베이지 블록. 양옆은 잔디. 길의 폭은 어림 */
  {const fc=Landmarks.fronts.civic||{ux:.99965,uz:-.0263,nx:.0263,nz:.99965},ox=-148+fc.ux*43.6,oz=186+fc.uz*43.6,at=d=>[ox+fc.nx*d,oz+fc.nz*d],seg=(d0,d1,w,col)=>{const a=at(d0),b=at(d1);K.ribbon('side',[a[0],a[1],b[0],b[1]],w,col,.5,false);},pk=K.C('#d6bcaa'),gy=K.C('#cfcdc6');
    seg(-.8,5.2,9.4,gy);seg(5.2,15.6,7.6,pk);seg(15.6,17.6,9.2,pk);seg(17.6,19.4,11.4,pk);seg(19.4,21.6,14,pk);}
  /* 39판: 동탄3지구대 앞 블록 주차장과 남동탄우체국 문 앞 포장. 전에는 두 곳 모두 문 앞까지 잔디였다.
     지구대(로드뷰 2026년 9월로 본 것): 앞에 블록 주차장, 들머리에 기둥 간판, 서쪽 상자 아래 열린 주차 자리. 주차장의 깊이, 주차 칸, 찻길로 나가는 길의 자리는 어림.
     우체국(로드뷰 2026년 9월로 본 것): 들어간 1층과 유리문 두 곳, 남쪽 끝 앞 우체통. 문 앞 포장의 폭과 인도로 나가는 길은 어림. 우편 차 자리는 보지 못해 만들지 않았다 */
  {const mk=f=>({P:(a,d)=>[f.ox+f.ux*a+f.nx*d,f.oz+f.uz*a+f.nz*d]}),lay=(f,a,d0,d1,w,col,n)=>{const p=mk(f).P(a,d0),q=mk(f).P(a,d1);K.ribbon(n||'side',[p[0],p[1],q[0],q[1]],w,col,.5,false);};
    const fp=fronts.police;if(fp&&fp.ox!==undefined){const bk=K.C('#cfcdc8'),dkb=K.C('#b3b1ab'),wh=K.C('#eeeeea'),L=fp.L;
      lay(fp,L/2,.1,13.6,L+3,bk);lay(fp,(fp.m0+L)/2,-fp.Dp+.3,.2,L-fp.m0,dkb);if(fp.dr>14)lay(fp,fp.da,13.4,fp.dr,6,bk);
      /* 39판(조사 답 G8): 길 쪽 가장자리에 한 줄 6~7칸, 서쪽 상자 아래 3칸쯤 */
      for(let i=0;i<8;i++)lay(fp,9.5+i*2.5,8.6,13.2,.12,wh,'mark');for(let i=0;i<4;i++)lay(fp,fp.m0+.5+i*((L-fp.m0-1)/3),-7.6,-1,.12,wh,'mark');}
    const fo=fronts.post;if(fo&&fo.ox!==undefined){const gy=K.C('#d9d0be'),L=fo.bl;      /* 39판(조사 답 G6): 밝은 베이지 블록 */lay(fo,L/2+1,-1.7,4.6,L-2,gy);if(fo.dr>4.6)lay(fo,fo.wa,4.4,fo.dr,4,gy);
      /* 40.1판(하늘에서 찍은 사진): 뒤쪽 차고 앞 들머리. 회색 돌 포장이 인도까지 나오고, 인도 위에는 짙은 줄과 흰 줄 */
      const bk=fo.back;if(bk&&bk.dr){const at=(a,d)=>[bk.x+bk.ux*a+bk.nx*d,bk.z+bk.uz*a+bk.nz*d],gr=['#8d9095','#a5a7aa','#777b80','#9a9ca0'].map(K.C),n0=Math.max(1,Math.round(bk.dr/1.1));for(let i=0;i<n0;i++)for(let j=0;j<4;j++){const w4=bk.w/4,p=at(-bk.w/2+(j+.5)*w4,bk.dr*i/n0-.05),q=at(-bk.w/2+(j+.5)*w4,bk.dr*(i+1)/n0);K.ribbon('side',[...p,...q],w4,gr[(i*3+j*2+(i*j)%3)%4],.5,false);}
        for(let i=0;i<9;i++){const e=(bk.rd&&bk.rd[i])||bk.dr+2.9,p=at(-bk.w/2+(i+.5)*bk.w/9,bk.dr),q=at(-bk.w/2+(i+.5)*bk.w/9,Math.max(bk.dr+.3,e));K.ribbon('mark',[...p,...q],bk.w/9,K.C(i%2?'#e8e8e4':'#4a4d52'),1,false);}}}}
  /* 35판: 119안전센터 앞마당. 차고 문 앞은 인도까지 턱 없이 이어진 콘크리트 바닥(로드뷰에서 본 것), 깊이는 어림 */
  const f=fronts.fire;if(f&&f.g0){const d=(f.ap||8.6)+.4,mx=(f.g0[0]+f.g1[0])/2,mz=(f.g0[1]+f.g1[1])/2,w=Math.hypot(f.g1[0]-f.g0[0],f.g1[1]-f.g0[1]);
    /* 38판(로드뷰 2026년 9월): 차고 앞은 짙은 회색 포장이 찻길까지 끊김 없이 이어진다(사이에 인도·잔디·나무 없음, 턱 없음).
       폭은 차고 세 칸보다 넓어 왼쪽 천막 차고 앞까지. 찻길과 만나는 곳에 밝은 회색 줄 하나와 길쭉한 배수 격자 */
    K.ribbon('road',[mx+f.nx*.1,mz+f.nz*.1,mx+f.nx*d,mz+f.nz*d],w,K.C('#6c7076'),.4,false);
    {const e=d-.55,hx=f.ux*(w/2-.3),hz=f.uz*(w/2-.3),lx=mx+f.nx*e,lz=mz+f.nz*e;K.ribbon('mark',[lx-hx,lz-hz,lx+hx,lz+hz],.22,K.C('#c9c8c2'),1,false);
      const gx=mx+f.nx*(e-.75),gz=mz+f.nz*(e-.75);K.ribbon('mark',[gx-hx*.8,gz-hz*.8,gx+hx*.8,gz+hz*.8],.34,K.C('#3b3e42'),1,false);}
    /* 39판(조사 답 G1): 사무동 앞은 밝은 회색 블록 주차 마당(노란 선). 전에는 문까지 가는 길 하나만 있고 나머지는 잔디였다. 주차 칸의 수와 자리는 어림 */
    if(f.oc&&f.od>3){const P=(a,q)=>[f.oc[0]+f.ux*a+f.nx*q,f.oc[1]+f.uz*a+f.nz*q],yl=K.C('#e2b521'),p0=P(0,.1),p1=P(0,f.od+.2);K.ribbon('side',[p0[0],p0[1],p1[0],p1[1]],f.ow-.2,K.C('#cfcdc8'),.5,false);
      for(let a=-f.ow/2+1.2;a<f.ow/2-.5;a+=2.6){if(Math.abs(a-f.oe)<2.9)continue;const q0=P(a,Math.max(1.5,f.od-6)),q1=P(a,f.od-.8);K.ribbon('mark',[q0[0],q0[1],q1[0],q1[1]],.12,yl,1,false);}}
    else{const v=.3*f.L,bx=f.x+f.ux*v,bz=f.z+f.uz*v;K.ribbon('side',[bx+f.nx*.2,bz+f.nz*.2,bx+f.nx*(d-.4),bz+f.nz*(d-.4)],3.6,K.C('#b9b6ae'),.5,false);}
    /* 39판(조사 답 G2): 차고 앞 찻길 전체에 노란 선 네모(테두리 안쪽에 짧은 노란 빗금)가 양쪽 차로에 걸쳐 있다. 빗금의 간격과 길이는 어림. 앞뒤의 흰 정지선과 화살표는 차로를 알 수 없어 넣지 않았다 */
    if(f.far>d+4){const yl=K.C('#e2b521'),hx=f.ux*(w/2-.4),hz=f.uz*(w/2-.4),d0=d+.5,d1=f.far-.5,P=(a,q)=>[mx+f.ux*a+f.nx*q,mz+f.uz*a+f.nz*q],ln=(a0,q0,a1,q1,t)=>{const p=P(a0,q0),q=P(a1,q1);K.ribbon('mark',[p[0],p[1],q[0],q[1]],t||.15,yl,1,false);},h=w/2-.4;
      ln(-h,d0,h,d0);ln(-h,d1,h,d1);ln(-h,d0,-h,d1);ln(h,d0,h,d1);for(let a=-h+1.2;a<h-1;a+=2.4){ln(a,d0+.15,a+.9,d0+1.05,.12);ln(a,d1-.15,a+.9,d1-1.05,.12);}for(let q=d0+1.2;q<d1-1;q+=2.4){ln(-h+.15,q,-h+1.05,q+.9,.12);ln(h-.15,q,h-1.05,q+.9,.12);}}}}

/* ---------- 목동119안전센터 ----------
   로드뷰(2026년 9월): 가운데 짙은 회색 차고(1층이지만 2층 높이, 문 셋: 왼쪽은 두 대 폭), 문 위 띠의 간판,
   오른쪽 흰 1층 사무동과 붉은 상자 문틀, 그 뒤 짙은 회색 2층, 차고 지붕의 검은 철골 계단 탑 둘과 깃대 셋, 왼쪽 마당의 회색 천막 차고.
   문 색 일부, 창 치수, 뒷면은 어림. 차는 꾸밈. */
function fire(b,G,A){const F=frontFrame(b,G,A,[0,1]);if(!F)return false;const C=A.C,L=F.L,Dp=Math.min(F.Dp,24),cg=C('#6a6e73'),cg2=C('#565a5f'),tl=C('#d9d9d4'),wh=C('#e9e8e3'),dk=C('#1d2024'),red=C('#c3261f'),or=C('#d24a2a'),wf=C('#f1f0ec'),st=C('#85847f'),bk=C('#17191b'),mt=C('#5a6067'),HG=7.2,gb=L*.58;
  /* 38판: 차고는 속이 빈 구조다(앞면이 열려 있어 안의 차가 보인다). 옆벽, 뒷벽, 지붕, 문 위 보, 문 사이 기둥을 따로 세운다.
     안쪽은 밖에서 보이는 앞부분만 만들었다(바닥, 옆·뒷벽, 천장과 등). 실제 내부 시설은 만들지 않았다 */
  const GD=Math.max(9.6,Math.min(Dp-1,11.6)),bw=(gb-5.6)/4,doors=[[1.3,1.3+2*bw],[2.8+2*bw,2.8+3*bw],[4.3+3*bw,gb-1.3]],      /* 왼쪽 칸이 나머지 한 칸의 두 배(로드뷰 2026년 9월) */
    in1=C('#7d8187'),in2=C('#5f6368'),in3=C('#43464b'),fl1=C('#a9a8a2'),fl2=C('#84837e');
  F.box(0,.35,0,GD,0,HG,cg);F.box(gb-.35,gb,0,GD,0,HG,cg);F.box(0,gb,GD,Dp,0,HG,cg);F.box(0,gb,0,GD,HG-.4,HG,cg);F.box(0,gb,0,.55,4.9,HG-.4,cg);
  for(const[a0,a1]of[[0,1.3],[doors[0][1],doors[1][0]],[doors[1][1],doors[2][0]],[gb-1.3,gb]])F.box(a0,a1,0,.55,0,4.9,tl);
  /* 안쪽 벽은 깊이 들어갈수록 어둡게 칠한다(그림자를 끈 화질에서도 안이 어두워 보이게) */
  {const seg=[[.55,3.5,in1],[3.5,7,in2],[7,GD,in3]];for(const[d0,d1,c]of seg){F.quad('plain','E',d0,d1,.36,0,HG-.4,c);F.quad('plain','W',d0,d1,gb-.36,0,HG-.4,c);}F.quad('plain','S',.35,gb-.35,GD-.01,0,HG-.4,in3);
    for(const[d0,d1,c]of[[-.25,3,fl1],[3,GD,fl2]])F.box(.35,gb-.35,d0,d1,0,.045,c);
    /* 천장(아래를 보는 면)과 천장 등: 등은 빛을 받지 않는 밝은 판으로 한 덩어리 */
    const cy=HG-.42,cp=[],ci=[];for(const[d0,d1,c]of[[.55,4,in2],[4,GD,in3]]){const a=F.W(.35,d0),b=F.W(gb-.35,d0),e=F.W(gb-.35,d1),f=F.W(.35,d1),k=F.P.v(a[0],cy,a[1],0,-1,0,0,0,c);F.P.v(b[0],cy,b[1],0,-1,0,0,0,c);F.P.v(e[0],cy,e[1],0,-1,0,0,0,c);F.P.v(f[0],cy,f[1],0,-1,0,0,0,c);F.P.i.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2);}
    const lamp=(a0,a1,d0,d1)=>{const y=F.base+cy-.06,q=[F.W(a0,d0),F.W(a1,d0),F.W(a1,d1),F.W(a0,d1)],k=cp.length/3;for(const v of q)cp.push(v[0],y,v[1]);ci.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2);};
    for(const[a0,a1]of doors)for(const d of[2.6,6.4]){const n=a1-a0>7?2:1;for(let i=0;i<n;i++){const c=a0+(a1-a0)*(i+.5)/n;lamp(c-1.1,c+1.1,d-.11,d+.11);}}
    const T=A.T,lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(cp,3));lg.setIndex(ci);const lm=new T.Mesh(lg,new T.MeshBasicMaterial({color:0xfff3d2,fog:true}));lm.matrixAutoUpdate=false;A.scene.add(lm);}
  /* 문(38판, 로드뷰 2025년 6월·2026년 9월): 산호색 평판 문. 넓은 간격의 가로 이음선, 가운데 흰 글자 한 줄, 그 아래 작은 네모 창 넷.
     2026년 9월에는 세 칸이 모두 열려 있었다. 여기서는 문 모양이 보이도록 오른쪽 칸만 반쯤 내려 두었다(꾸밈). 문 위의 주황 띠는 실제로 없어서 뺐다 */
  {const co=C('#e88a72'),co2=C('#cf7560'),lows=[4.32,4.32,1.7],DH=4.5,PH=.5625;doors.forEach(([a0,a1],i)=>{const lo=lows[i];
      F.box(a0,a1,.12,.2,lo,4.5,co);for(let y=lo+((DH-lo)%PH||PH);y<4.5-.01;y+=PH)F.box(a0,a1,.105,.12,y-.02,y+.02,co2);F.box(a0,a1,.1,.22,lo-.07,lo,C('#3a3d41'));
      if(lo<2.2){const m=(a0+a1)/2,ty=lo+2.45,wy=lo+1.72;F.text('화재 · 구조 · 구급','S',m,.1,ty,Math.min(3.6,a1-a0-.6),.34,'#ffffff','#e88a72');
        for(let k=0;k<4;k++){const c=m+(k-1.5)*.62;F.box(c-.2,c+.2,.095,.12,wy-.2,wy+.2,C('#f3f1ec'));F.box(c-.16,c+.16,.085,.1,wy-.16,wy+.16,C('#3d4a57'));}}
      for(const a of[a0,a1-.09])F.box(a,a+.09,.08,.26,0,4.5,C('#7b8086'));});}
  for(const a of[0,doors[0][1],doors[1][1],gb-1.3])F.slab('S',a,a+(a===0||a===gb-1.3?1.3:1.5),0,0,4.9,.22,tl);
  F.slab('S',0,gb,0,4.9,HG,.3,cg2);F.pattern('S',gb*.3,gb*.74,-.3,5.2,6.9,(q,w,h)=>{q.fillStyle='#565a5f';q.fillRect(0,0,w,h);q.fillStyle='#6fb0f5';q.textAlign='center';q.textBaseline='middle';q.font='bold '+Math.round(h*.3)+'px '+FONT;q.fillText('화성소방서',w/2,h*.27);q.font='bold '+Math.round(h*.42)+'px '+FONT;q.fillText('목동119안전센터',w/2,h*.7);},1024,150);
  F.text('119','S',gb*.14,-.3,6.05,3.2,1.25,'#e0342b','#565a5f','Arial Black,Arial,sans-serif');
  /* 39판: 차고 윗벽과 서쪽 옆벽의 판 이음선(간판과 글자를 피해서 긋는다. 간격은 어림) */
  {const jc=C('#44484d');for(const q of[gb*.14-2.1,gb*.14+2.1,gb*.3-.35,gb*.74+.35,gb*.84-.5,gb*.84+1.8])if(q>.3&&q<gb-.3)F.box(q-.02,q+.02,-.325,-.3,4.95,HG,jc);
    for(let d=2.4;d<Dp-.5;d+=2.4)F.box(-.025,0,d-.02,d+.02,0,HG,jc);for(const y of[2.4,4.8])F.box(-.025,0,.5,Dp,y-.02,y+.02,jc);}F.slab('S',gb*.84,gb*.84+1.3,-.3,5.4,6.7,.06,C('#e2b93a'));
  /* 차는 앞머리가 길 쪽을 보게 세운다(뒤로 넣어 둔 모습). 소방차 둘, 구급차 하나. 모두 꾸밈 */
  F.car(doors[0][0]+2.2,5.3,-Math.PI/2,'fire');F.car(doors[0][1]-2.2,5.3,-Math.PI/2,'fire');F.car((doors[1][0]+doors[1][1])/2,4.2,-Math.PI/2,'amb');
  /* 차고 앞에서 찻길 가장자리까지의 거리: 앞마당 포장을 거기까지 잇는다 */
  {const f=fronts.fire,c=F.W(gb/2,0);let ap=8.6;for(let t=2;t<40;t+=.5){const x=c[0]+f.nx*t,z=c[1]+f.nz*t;let hit=false;for(const r of A.roads){if(r.k>3||x<r.b[0]-8||x>r.b[2]+8||z<r.b[1]-8||z>r.b[3]+8)continue;for(let k=0;k+3<r.p.length;k+=2)if(A.segD(x,z,r.p[k],r.p[k+1],r.p[k+2],r.p[k+3])[0]<r.w/2){hit=true;break;}if(hit)break;}if(hit){ap=t;break;}}
    f.ap=ap;{const oc=F.W((gb+L)/2,0);f.oc=oc;f.ow=L-gb;f.od=reach(A,oc[0],oc[1],f.nx,f.nz,40);f.oe=(gb+(L-gb)*.42+1.6)-(gb+L)/2;if(A.clear&&f.od)A.clear.push({x:oc[0],z:oc[1],ux:f.ux,uz:f.uz,nx:f.nx,nz:f.nz,hw:(L-gb)/2,d:f.od+.4});}
    /* 39판(조사 답 G2): 차고 앞 찻길의 노란 네모(양쪽 차로에 걸침)가 놓일 깊이: 찻길이 끝나는 곳까지 */
    {let far=0,gapn=0;for(let t=ap+1;t<ap+46;t+=.5){const x=c[0]+f.nx*t,z=c[1]+f.nz*t;let on=false;for(const r of A.roads){if(r.k>3||x<r.b[0]-8||x>r.b[2]+8||z<r.b[1]-8||z>r.b[3]+8)continue;for(let k=0;k+3<r.p.length;k+=2)if(A.segD(x,z,r.p[k],r.p[k+1],r.p[k+2],r.p[k+3])[0]<r.w/2){on=true;break;}if(on)break;}if(on){far=t;gapn=0;}else if(++gapn>16)break;}f.far=far;}
    f.g0=F.W(-10.4,0);f.g1=F.W(gb+.4,0);f.d0=F.W(doors[0][0],0);f.d1=F.W(gb-1.3,0);f.gy=F.base;
    if(A.clear){const m=F.W((gb-10)/2,0);A.clear.push({x:m[0],z:m[1],ux:f.ux,uz:f.uz,nx:f.nx,nz:f.nz,hw:(gb+10.8)/2+.6,d:ap+.6});}
    /* 바닥 표시(로드뷰): 노란 점선 네모 테두리와 노란 "119". 빛을 받는 납작한 판 한 장.
       38판(3차, 두 번째 조사): 네모는 차고 문 세 칸 앞 전체에 서쪽(왼쪽) 천막 차고 앞까지 이어지고, 동·서 두 끝은 노란 빗금 띠다. 노란 "119"는 동쪽 문 앞.
       그 바로 서쪽 옆(앞마당 가운데쯤)에 흰 글자 한 줄(세 글자쯤)이 있으나 읽지 못해 넣지 않았다. 빗금 띠의 폭과 글자 크기는 어림 */
    {const T=A.T,aL=-9.9,aR=gb+.3,w=aR-aL,d=Math.max(6,ap-5.5),cv=document.createElement('canvas');cv.width=2048;cv.height=Math.round(2048*d/w);const q=cv.getContext('2d'),W2=cv.width,H2=cv.height,px=W2/w,YL='#e2b521',y0=H2*.05,y1=H2*.95,hb=1.3*px;
      q.strokeStyle=YL;q.lineWidth=.17*px;for(const x0 of[.1*px,W2-.1*px-hb]){q.save();q.beginPath();q.rect(x0,y0,hb,y1-y0);q.clip();for(let t=-(y1-y0);t<hb+.6*px;t+=.62*px){q.beginPath();q.moveTo(x0+t,y1);q.lineTo(x0+t+(y1-y0),y0);q.stroke();}q.restore();}
      q.lineWidth=.13*px;q.setLineDash([.48*px,.34*px]);q.strokeRect(.1*px,y0,W2-.2*px,y1-y0);q.setLineDash([]);
      const a9=(doors[1][0]+doors[2][1])/2,fh=Math.min(d*.3,2.2)*px;q.fillStyle=YL;q.textAlign='center';q.textBaseline='middle';q.font='900 '+Math.round(fh)+'px Arial Black,Arial,sans-serif';q.fillText('119',(a9-aL)*px,H2*.5);
      const tx=new T.CanvasTexture(cv);if(T.SRGBColorSpace)tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshLambertMaterial({map:tx,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6})),
        cc=F.W((aL+aR)/2,-(2.6+d/2));m.rotation.order='YXZ';m.rotation.y=Math.atan2(f.nx,f.nz);m.rotation.x=-Math.PI/2;      /* 글자는 찻길 쪽에서 읽힌다 */m.position.set(cc[0],F.base+.05,cc[1]);m.renderOrder=2;m.receiveShadow=true;m.updateMatrix();m.matrixAutoUpdate=false;A.scene.add(m);}}
  F.parapet(0,gb,0,Dp,HG,.35,cg2);
  /* 지붕 위 검은 철골 계단 탑 둘, 잇는 가로 막대, 깃대 셋 */
  for(const a of[3.5,gb-3.5]){for(const[u,v]of[[-1.2,-1.2],[1.2,-1.2],[1.2,1.2],[-1.2,1.2]])F.box(a+u-.07,a+u+.07,9+v-.07,9+v+.07,HG,HG+6.2,bk);for(const y of[2,4,6.1]){F.box(a-1.3,a+1.3,7.7,10.3,HG+y,HG+y+.08,bk);}for(const y of[1,3,5])F.box(a-1.25,a+1.25,8.9,9.1,HG+y,HG+y+.06,bk);}
  F.box(3.5,gb-3.5,8.95,9.05,HG+6.1,HG+6.2,bk);for(let i=0;i<2;i++)F.cyl(gb/2-1+i*2,2,HG,.05,5,C('#c9ccd0'),6);      /* 39판(조사 답 G1): 옥상 깃대는 둘 */
  /* 오른쪽: 흰 1층 사무동, 붉은 상자 문틀, 초록 틀 큰 창, 좁고 긴 창 여섯, 뒤로 물러난 짙은 회색 2층 */
  const o0=gb,o1=L,HO=4.3;F.box(o0,o1,0,Dp*.42,0,HO,wh);
  /* 39판(조사 답 G1): 사무동 1층 지붕 왼쪽(뒤로 물러난 2층 앞 테라스)의 가는 쇠 난간. 높이와 살 간격은 어림 */
  {const rc=C('#4a4e53'),e9=o0+(o1-o0)*.42-.6;for(let a=o0+.3;a<e9;a+=1.5)F.box(a-.02,a+.02,.12,.16,HO+.3,HO+1.25,rc);for(const y of[.78,1.25])F.box(o0+.3,e9,.12,.16,HO+y-.03,HO+y,rc);}F.slab('S',o0,o1,0,0,.5,.08,st);F.parapet(o0,o1,0,Dp*.42,HO,.3,wf);
  const e=o0+(o1-o0)*.42;F.box(e-.4,e+3.6,-.7,.4,0,6.3,red);F.box(e+.3,e+2.9,-.76,-.7,0,2.7,dk);F.glass('S',e+.45,e+2.75,-.76,.1,2.6,1.15,2.5);F.text('119','S',e+1.6,-.7,5.3,2.4,.9,'#ffffff','#c3261f','Arial Black,Arial,sans-serif');F.text('경기도소방','S',e+1.6,-.7,4.2,3.2,.5,'#ffffff','#c3261f');
  F.slab('S',o0+1.2,e-1.2,0,.85,3.35,.12,C('#2f7a4d'));F.quad('glassw','S',o0+1.4,e-1.4,-.15,1,3.2,[205,225,235],6,2);
  for(let i=0;i<6;i++){const a=e+4.6+i*((o1-e-5.6)/6);F.win('S',a,a+.55,0,.9,3.4,dk,.08);}
  F.box(o0,o1,Dp*.42,Dp,0,8.6,cg);F.rows('S',o0+2,o1-2,Dp*.42,[[5.3,7]],3.6,2.2,dk);F.box(o0+1,o1-1,Dp*.42-1.3,Dp*.42,4.95,5.1,C('#2f8f86'));F.box(o0+1,o1-1,Dp*.42-1.3,Dp*.42-1.24,HO+.3,HO+1.3,C('#2f8f86'));
  F.g('solar').flat([[...F.W(o0+2,Dp*.5),...F.W(o1-2,Dp*.5),...F.W(o1-2,Dp-2),...F.W(o0+2,Dp-2)]],8.95,[255,255,255],.5);
  F.rows('E',2,Dp-2,L,[[1.1,2.9]],4,2.2,dk);F.rows('N',2,L-2,Dp,[[1.1,2.9]],4.6,2.2,dk);
  /* 왼쪽(서쪽) 마당의 회색 천막 차고: 건물보다 찻길 쪽으로 나와 있고 앞이 열려 있다(로드뷰 2026년 9월. 2025년 6월에는 없었다). 붉은 지휘차는 꾸밈 */
  {const tc=C('#a9abad'),ti=C('#6a6d70'),t0=-8.6,t1=.4;F.box(-9.5,-9.3,t0,t1,0,4,tc);F.box(-2.2,-2,t0,t1,0,4,tc);F.box(-9.5,-2,t1-.2,t1,0,4,tc);F.box(-9.5,-2,t0,t1,3.8,4,tc);F.box(-9.5,-2,t0,t0+.25,3.5,3.8,tc);
    F.quad('plain','E',t0+.1,t1-.2,-9.29,0,3.8,ti);F.quad('plain','W',t0+.1,t1-.2,-2.21,0,3.8,ti);F.quad('plain','S',-9.3,-2.2,t1-.21,0,3.8,C('#4b4e52'));
    F.car(-5.75,-4.2,-Math.PI/2,'suv','#c8231c');}
  return true;}

/* ---------- 39.3판: 윤곽대로 세우는 도구 ---------- */
/* 윤곽(세상 자리 [x,z] 점들)을 y0~y1 로 세운 기둥꼴: 바깥을 보는 벽과 위 뚜껑. o.skip 벽을 세우지 않을 변 번호들, o.top 뚜껑 색, o.noTop 뚜껑 없음 */
function prism(P,pts,y0,y1,col,o){o=o||{};const n=pts.length;let ar=0;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];ar+=a[0]*b[1]-b[0]*a[1];}
  for(let i=0;i<n;i++){if(o.skip&&o.skip.indexOf(i)>=0)continue;const a=pts[i],b=pts[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.01)continue;
    if(ar>0)P.wall(b[0],b[1],a[0],a[1],y0,y1,(b[1]-a[1])/l,-(b[0]-a[0])/l,0,1,0,1,col);else P.wall(a[0],a[1],b[0],b[1],y0,y1,-(b[1]-a[1])/l,(b[0]-a[0])/l,0,1,0,1,col);}
  if(!o.noTop){const f=[];for(const p of(ar>0?pts:pts.slice().reverse()))f.push(p[0],p[1]);P.flat([f],y1,o.top||col);}}
/* 윤곽을 따라 두른 유리 벽(칸 폭 pw, 줄 높이 ph) */
function gring(F,pts,y0,y1,pw,ph,tint){const n=pts.length,g=F.g('glassw');let ar=0;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];ar+=a[0]*b[1]-b[0]*a[1];}
  for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.05)continue;const u=Math.max(1,Math.round(l/pw)),v=Math.max(1,Math.round((y1-y0)/ph));
    if(ar>0)g.wall(b[0],b[1],a[0],a[1],y0,y1,(b[1]-a[1])/l,-(b[0]-a[0])/l,0,u,0,v,tint);else g.wall(a[0],a[1],b[0],b[1],y0,y1,-(b[1]-a[1])/l,(b[0]-a[0])/l,0,u,0,v,tint);}}
/* 윤곽의 한 변을 앞면으로 하는 자리틀. 양의 방향 윤곽의 변 pi→pj 에서, 밖에서 볼 때 왼쪽 끝(pj)이 a=0 */
function edgeFrame(b,G,A,pj,pi,ns){const l=Math.hypot(pi[0]-pj[0],pi[1]-pj[1])||1,F=frame(b,G,A,pj[0],pj[1],(pi[0]-pj[0])/l,(pi[1]-pj[1])/l,ns);F.L=l;return F;}
/* 네 점으로 된 면(높이가 서로 달라도 됨). nrm 쪽을 보게 감는다 */
function quad4(P,q,nrm,col){const k=P.v(q[0][0],q[0][1],q[0][2],nrm[0],nrm[1],nrm[2],0,0,col);for(let i=1;i<4;i++)P.v(q[i][0],q[i][1],q[i][2],nrm[0],nrm[1],nrm[2],0,0,col);
  const ax=q[1][0]-q[0][0],ay=q[1][1]-q[0][1],az=q[1][2]-q[0][2],bx=q[3][0]-q[0][0],by=q[3][1]-q[0][1],bz=q[3][2]-q[0][2];
  if((ay*bz-az*by)*nrm[0]+(az*bx-ax*bz)*nrm[1]+(ax*by-ay*bx)*nrm[2]>0)P.i.push(k,k+1,k+2,k,k+2,k+3);else P.i.push(k,k+2,k+1,k,k+3,k+2);}

/* ---------- 남동탄우체국 ----------
   33판 로드뷰 조사(2026년 9월): 정면은 서쪽(동탄순환대로 쪽). 북쪽 끝의 회색 탑 덩어리, 탑과 본체 사이 세로 유리 틈, 연두·흰색·연회색 세모 무늬 판,
   좁고 세로로 긴 파란 창 두 줄, 들어간 1층과 어두운 처마, 탑 꼭대기의 빨간 우체국 마크, 1층 유리 위의 띠 간판, 빨간 우체통.
   39.3판(선생님 말씀 "우체국 방향이 이상해" + 지도 화면 + 큰길 건너에서 본 사진): 전에는 비스듬한 남서 면에 맞춘 네모 상자 하나로 지어서
   건물 전체가 큰길에 대해 돌아가 있었고 탑이 터 밖으로 나와 있었다. 이제 지도 자료의 윤곽(지도 화면의 윤곽과 같다) 그대로 벽을 세운다:
   큰길과 나란한 서쪽 벽이 회색 탑, 서쪽 벽과 비스듬한 면이 만나는 모퉁이가 파란 유리, 비스듬한 남서 면이 무늬 판 본체, 동쪽 벽은 작은 길과 나란하다.
   탑의 깊이(9m), 유리 모퉁이의 폭, 창의 수, 문의 자리는 어림. 층수는 4층으로 보임(어림) */
/* 40.1판(선생님 말씀 "우체국 뒷편의 모습" + 하늘에서 찍은 사진 1장·게임 화면 1장, 눈으로만 봄): 작은 길 쪽(동쪽·남동쪽) 뒷모습을 새로 만들었다.
     본 것: 남쪽 끝이 둥글게 돌아가는 낮은 날개(위쪽은 창 없는 높은 띠, 그 밑에 갈색 줄과 두 짝 창), 지붕 위에 나란한 태양광 판, 가운데 한 층 더 높은 덩어리 둘(갈색 지붕, 풀 지붕)과 작은 창,
     그 앞 주차 자리를 덮은 휜 짙은 지붕(흰 살), 날개 1층의 갈색 셔터 차고와 돌 포장 들머리, 큰길 쪽 높은 동의 뒷면 창과 그 위 태양광 판, 접는 문.
     어림: 치수, 둥근 끝의 반지름(8m), 판의 수, 창의 수. 현수막·차·사람은 옮기지 않았다 */
function inset(pts,t){const n=pts.length;let ar=0;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];ar+=a[0]*b[1]-b[0]*a[1];}const sg=ar>0?-1:1,nr=i=>{const a=pts[(i+n)%n],b=pts[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[1]-a[1])/l*sg,-(b[0]-a[0])/l*sg];};      /* 안쪽 방향 */
  return pts.map((p,i)=>{const a=nr(i-1),b=nr(i),k=t/Math.max(.35,1+a[0]*b[0]+a[1]*b[1]);return[p[0]+(a[0]+b[0])*k,p[1]+(a[1]+b[1])*k];});}
/* 옥상 난간의 안쪽 벽과 윗면(바깥벽은 prism 이 세운다). skip 은 다른 덩어리와 붙은 변 */
function parapetRing(P,pts,y0,y1,t,ci,cc,skip){const n=pts.length,q=inset(pts,t);let ar=0;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];ar+=a[0]*b[1]-b[0]*a[1];}
  for(let i=0;i<n;i++){if(skip&&skip.indexOf(i)>=0)continue;const j=(i+1)%n,a=q[i],b=q[j],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.01)continue;
    if(ar>0)P.wall(a[0],a[1],b[0],b[1],y0,y1,-(b[1]-a[1])/l,(b[0]-a[0])/l,0,1,0,1,ci);else P.wall(b[0],b[1],a[0],a[1],y0,y1,(b[1]-a[1])/l,-(b[0]-a[0])/l,0,1,0,1,ci);
    quad4(P,[[pts[i][0],y1,pts[i][1]],[pts[j][0],y1,pts[j][1]],[b[0],y1,b[1]],[a[0],y1,a[1]]],[0,1,0],cc);}}
const inPoly=(P,x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
/* 기울어진 태양광 판 한 줄: 자리틀 F 의 a0(낮은 쪽)~a1(높은 쪽), 깊이 d0~d1, 바닥 높이 y */
function solarRow(F,a0,a1,d0,d1,y){const S=F.g('solar'),P=F.P,N=F.g('plainN'),W=F.W,q=[W(a0,d0),W(a0,d1),W(a1,d1),W(a1,d0)],yl=y+.45,yh=y+1.2,l=Math.hypot(a1-a0,.75),n0=W(a0,0),n1=W(a1,0),w=Math.abs(a1-a0),nx=(n0[0]-n1[0])/w*.35,nz=(n0[1]-n1[1])/w*.35,Y=[yl,yl,yh,yh],k=S.p.length/3,u=(d1-d0)*.5,c=[196,200,208];
  [[0,0],[u,0],[u,l*.5],[0,l*.5]].forEach((t,i)=>S.v(q[i][0],Y[i],q[i][1],nx,.94,nz,t[0],t[1],c));
  const ax=q[1][0]-q[0][0],az=q[1][1]-q[0][1],bx=q[3][0]-q[0][0],bz=q[3][1]-q[0][1];if(az*bx-ax*bz>0)S.i.push(k,k+1,k+2,k,k+2,k+3);else S.i.push(k,k+2,k+1,k,k+3,k+2);
  const bk=F.C('#5d6064'),e=F.C('#c5c9cd'),v=q.map((t,i)=>[t[0],Y[i]-.06,t[1]]);quad4(P,v,[-nx,-.94,-nz],bk);
  for(const[i,j]of[[0,1],[1,2],[2,3],[3,0]]){const a=q[i],b=q[j],m=[(a[0]+b[0])/2-(q[0][0]+q[2][0])/2,0,(a[1]+b[1])/2-(q[0][1]+q[2][1])/2];quad4(P,[[a[0],Y[i]-.06,a[1]],[b[0],Y[j]-.06,b[1]],[b[0],Y[j]+.02,b[1]],[a[0],Y[i]+.02,a[1]]],m,e);}
  const m=Math.max(1,Math.round((d1-d0)/3.6)),hi=a1>a0?a1-.12:a1+.12;for(let i=0;i<=m;i++){const d=d0+.25+(d1-d0-.5)*i/m,c2=W(hi,d);N.box(c2[0],y,c2[1],.07,1.1,.07,e,F.yaw);}}
function post(b,G,A){const p=b.g[0],n=p.length/2;if(n!==8)return false;const C=A.C,H=15.6,HT=17.4,HL=11.4,TD=8,TA=6.2,SL=1.5,gs=C('#9c9d9b'),g2=C('#aaaba8'),wl=C('#e3e2dc'),dk=C('#2b3036'),red=C('#c8322b'),ev=C('#34383d'),rfc=C('#b9b8b2'),bt=[150,188,232];
  /* 가장 긴 변(비스듬한 남서 면)에서 시작해 꼭짓점에 이름을 붙인다: D1 비스듬한 면의 남동 끝, D0 서쪽 벽과 만나는 끝, NW 북서 모퉁이, NA·NB 북쪽의 꺾인 자리, NE 북동, EA·EB 남동의 둥근 모퉁이 */
  let k=0,mx=0;for(let i=0;i<n;i++){const j=(i+1)%n,l=Math.hypot(p[j*2]-p[i*2],p[j*2+1]-p[i*2+1]);if(l>mx){mx=l;k=i;}}
  const Q=i=>{const m=(k+i)%n;return[p[m*2],p[m*2+1]];},D1=Q(0),D0=Q(1),NW=Q(2),NA=Q(3),NB=Q(4),NE=Q(5),EA=Q(6),EB=Q(7),sub=(a,c)=>[c[0]-a[0],c[1]-a[1]],len=v=>Math.hypot(v[0],v[1])||1,un=v=>{const l=len(v);return[v[0]/l,v[1]/l];},add=(a,v,t)=>[a[0]+v[0]*t,a[1]+v[1]*t];
  const uw=un(sub(NW,D0)),lw=len(sub(NW,D0)),ud=un(sub(D0,D1)),ld=len(sub(D0,D1)),ue=un(sub(NW,NA)),le=len(sub(NW,NA));if(lw<14||lw>30||ld<30)return false;
  /* 39.4판(선생님이 주신 게임 화면 2장·실제 사진 2장, 말씀 "우체국의 메인 입구는 이쪽에 있어.", "이쪽면은 이렇게 생김"): 건물을 세 덩어리로 다시 나눴다.
     ① 큰길(서쪽) 면의 북쪽 끝 = 회색 돌 탑(빨간 우체국 마크). ② 탑 남쪽으로 이어지는 높은 동 = 큰길 쪽 면이 세모 무늬 판 벽(좁은 창 두 줄), 1층은 들어간 유리 현관과 붉은 띠 간판·빨간 우체통(정문).
     ③ 비스듬한 남서 면을 따라 뒤로 이어지는 낮은 회색 동 = 가로로 긴 유리 띠 두 줄, 남동 끝은 둥근 모퉁이.
     본 것: 위 세 덩어리의 차례와 겉모습. 어림: 덩어리를 나눈 자리(지도 자료의 윤곽에서 북서쪽 네모를 높은 동으로 봄), 높이(탑 17.4m, 높은 동 15.6m, 낮은 동 11.4m), 창의 수, 북·동쪽 면 */
  const X=add(D0,ue,le),T1=add(NW,ue,TD),T2=add(T1,uw,TA),T3=add(NW,uw,TA),TWp=[NW,T1,T2,T3],TB=[T3,T2,T1,NA,X,D0],TB0=[add(T3,ue,1.6),T2,T1,NA,X,add(D0,ue,1.6)],uz9=un(sub(NE,NB));
  const Fe=edgeFrame(b,G,A,EA,NE,1),LE=Fe.L,YD=9.9,YT=HL+.4,CW0=11.6,CW1=22.4,DS=8;      /* YD 낮은 동의 지붕 바닥, YT 난간 위, CW0~CW1 휜 지붕이 덮는 자리(동쪽 면을 따라), DS 물러난 벽까지의 깊이 */
  /* 남쪽 끝을 둥글게: 동쪽 면과 비스듬한 남서 면에 함께 닿는 반지름 8m 의 활꼴 */
  const R8=8,dS=[-Fe.W(1,0)[0]+Fe.W(0,0)[0],-Fe.W(1,0)[1]+Fe.W(0,0)[1]],vi=[Fe.W(0,1)[0]-Fe.W(0,0)[0],Fe.W(0,1)[1]-Fe.W(0,0)[1]],dt=dS[0]*-ud[1]+dS[1]*ud[0],tA=((D1[0]-EA[0])*-ud[1]+(D1[1]-EA[1])*ud[0])/dt,AP=add(EA,dS,tA),th=Math.PI-Math.acos(dS[0]*ud[0]+dS[1]*ud[1]),tl=R8*Math.tan(th/2),A1=add(AP,dS,-tl),A2=add(AP,ud,-tl),CC=add(A1,vi,R8),
    rot=t=>{const x=-vi[0]*R8,z=-vi[1]*R8,c=Math.cos(t),q=Math.sin(t);return[CC[0]+x*c-z*q,CC[1]+x*q+z*c];},sgn=Math.hypot(rot(th)[0]-A2[0],rot(th)[1]-A2[1])<Math.hypot(rot(-th)[0]-A2[0],rot(-th)[1]-A2[1])?1:-1,ARC=[];for(let i=0;i<=16;i++)ARC.push(rot(sgn*th*i/16));
  const LB=[NB,add(NE,uz9,DS),Fe.W(CW0,DS),Fe.W(CW0,0),...ARC,D0,X];
  const Fw=frame(b,G,A,NW[0],NW[1],uw[0],uw[1]),P=Fw.P,Fd=frame(b,G,A,D0[0],D0[1],ud[0],ud[1],1),Fn=edgeFrame(b,G,A,NE,NB,1),Fb=edgeFrame(b,G,A,X,NA,1);
  const flat=(pts,y,c)=>{const f=[];for(const q of pts)f.push(q[0],q[1]);P.flat([f],y,c);};
  prism(P,TWp,0,HT+.4,gs,{noTop:1});flat(TWp,HT,rfc);prism(P,TB0,0,4,wl,{noTop:1});prism(P,TB,4,H+.5,wl,{noTop:1});flat(TB,H,rfc);prism(P,LB,0,YT,g2,{noTop:1,skip:ARC.slice(1).map((_,i)=>4+i)});      /* 40.2판: 건너뛸 변 번호가 하나 밀려 휜 지붕과 둥근 끝 사이의 곧은 벽이 통째로 빠져 있었다(LB 의 0~3번이 앞의 네 점, 4~19번이 둥근 끝) */
  for(let i=0;i<16;i++){const a=ARC[i],c=ARC[i+1],o=q=>[(q[0]-CC[0])/R8,(q[1]-CC[1])/R8],k=P.v(a[0],0,a[1],o(a)[0],0,o(a)[1],0,0,g2);P.v(c[0],0,c[1],o(c)[0],0,o(c)[1],0,0,g2);P.v(c[0],YT,c[1],o(c)[0],0,o(c)[1],0,0,g2);P.v(a[0],YT,a[1],o(a)[0],0,o(a)[1],0,0,g2);if((c[0]-a[0])*o(a)[1]-(c[1]-a[1])*o(a)[0]>0)P.i.push(k,k+1,k+2,k,k+2,k+3);else P.i.push(k,k+2,k+1,k,k+3,k+2);}flat(LB,YD,C('#8f8d88'));parapetRing(P,LB,YD,YT,.32,C('#9b9c9a'),C('#cfcec9'),[LB.length-1]);parapetRing(P,TB,H,H+.5,.3,C('#cfcec8'),C('#dcdbd6'));
  const tri=(q,w,h)=>{const cs=['#cfd89a','#f2f1ea','#d9dad6','#bfcf88'],m=Math.max(4,Math.round(w/h*5)),cw=w/m,ch=h/5;for(let j=0;j<5;j++)for(let i=0;i<m;i++){const x=i*cw,y=j*ch,kk=(i+j)%2,r=(i*7+j*13)%4;q.fillStyle=cs[r];q.beginPath();if(kk){q.moveTo(x,y);q.lineTo(x+cw,y);q.lineTo(x,y+ch);}else{q.moveTo(x,y);q.lineTo(x+cw,y);q.lineTo(x+cw,y+ch);}q.fill();q.fillStyle=cs[(r+1+j)%4];q.beginPath();if(kk){q.moveTo(x+cw,y);q.lineTo(x+cw,y+ch);q.lineTo(x,y+ch);}else{q.moveTo(x,y);q.lineTo(x+cw,y+ch);q.lineTo(x,y+ch);}q.fill();}
      q.strokeStyle='rgba(60,70,60,.18)';q.lineWidth=2;for(let i=0;i<=m;i++){q.beginPath();q.moveTo(i*cw,0);q.lineTo(i*cw,h);q.stroke();}for(let j=0;j<=5;j++){q.beginPath();q.moveTo(0,j*ch);q.lineTo(w,j*ch);q.stroke();}};
  /* 큰길 쪽(서쪽) 면. 길에서 볼 때 왼쪽(북)부터: 탑, 세로 유리, 무늬 벽 */
  {const a0=TA+SL,a1=lw,bw=a1-a0,sa=a0+bw*.42;
    Fw.pattern('S',TA/2-1.7,TA/2+1.7,-.02,13.3,16.6,(q,w,h)=>{q.fillStyle='#9c9d9b';q.fillRect(0,0,w,h);q.fillStyle='#d2261e';q.fillRect(w*.2,h*.06,w*.6,h*.6);q.fillStyle='#fff';q.beginPath();q.moveTo(w*.28,h*.42);q.quadraticCurveTo(w*.5,h*.14,w*.72,h*.3);q.quadraticCurveTo(w*.5,h*.34,w*.34,h*.56);q.fill();q.fillStyle='#2b3036';q.textAlign='center';q.textBaseline='middle';q.font='bold '+Math.round(h*.16)+'px Arial,sans-serif';q.fillText('KOREA POST',w/2,h*.84);},256,240);
    Fw.glass('S',.35,1.45,0,8.4,12.6,1.1,1.4,bt);for(const a of[2.4,4.4])Fw.cyl(a,3.5,HT,.05,4.5,C('#c9ccd0'),6);
    Fw.glass('S',TA+.05,a0-.05,-.02,4.4,H-.3,1.4,1.7,bt);Fw.box(TA,a0,-.02,.3,0,4.4,dk);
    Fw.glass('S',a0+.5,a1-.5,1.6,.5,3.6,1.3,3.1,[195,212,226]);Fw.slab('S',a0,a1,0,3.75,4.5,.25,ev);for(let a=a0+.1;a<a1-.4;a+=(bw-.65)/3)Fw.box(a,a+.45,.1,.55,0,3.75,wl);
    Fw.pattern('S',a0+.05,a1-.05,-.02,4.5,H-.05,tri,512,400);
    for(let i=0;i<8;i++){const a=a0+.8+(i+.5)*(bw-1.6)/8;Fw.win('S',a-.3,a+.3,-.06,11.2,14,dk,.08);}for(let i=0;i<7;i++){const a=a0+1.4+(i+.5)*(bw-2.8)/7;Fw.win('S',a-.3,a+.3,-.06,6.1,8.9,dk,.08);}
    /* 붉은 띠 간판(흰 마크와 이름), 유리문, 빨간 우체통, 낮은 울타리 나무 */
    Fw.pattern('S',sa-3.2,sa+3.2,1.5,2.9,3.7,(q,w,h)=>{q.fillStyle='#d2261e';q.fillRect(0,0,w,h);q.fillStyle='#fff';q.fillRect(h*.22,h*.18,h*.64,h*.64);q.fillStyle='#d2261e';q.beginPath();q.moveTo(h*.3,h*.56);q.quadraticCurveTo(h*.54,h*.26,h*.8,h*.38);q.quadraticCurveTo(h*.54,h*.44,h*.38,h*.7);q.fill();q.fillStyle='#fff';q.textBaseline='middle';q.font='bold '+Math.round(h*.6)+'px '+FONT;q.fillText('남동탄우체국',h*1.2,h/2+2,w-h*1.4);},768,96);
    Fw.box(sa-1.9,sa+1.9,1.42,1.6,0,2.86,dk);Fw.glass('S',sa-1.6,sa+1.6,1.42,.1,2.74,1.5,2.6,[205,222,236]);
    {const hg=C('#3f6b38'),hb=C('#8a8679');for(const[h0,h1]of[[a0+.3,sa-2.6],[sa+3.6,a1-.3]])if(h1>h0+1){Fw.box(h0,h1,-1.5,-.7,0,.2,hb);Fw.box(h0+.12,h1-.12,-1.4,-.8,.2,.7,hg);}}
    Fw.box(sa+2.5,sa+3.1,-1.35,-.8,0,1.25,red);Fw.box(sa+2.44,sa+3.16,-1.41,-.74,1.25,1.34,C('#8f1f1a'));
    const nx=-uw[1],nz=uw[0],O=add(NW,uw,a0),f={x:O[0]+uw[0]*bw/2,z:O[1]+uw[1]*bw/2,nx,nz,ux:uw[0],uz:uw[1],L:bw,ox:O[0],oz:O[1],bl:bw,wa:sa-a0};f.dr=reach(A,f.ox+f.ux*f.wa,f.oz+f.uz*f.wa,nx,nz,40);fronts.post=f;
    if(A.clear){A.clear.push({x:f.x,z:f.z,ux:f.ux,uz:f.uz,nx,nz,hw:bw/2-.6,d:3});if(f.dr)A.clear.push({x:f.ox+f.ux*f.wa,z:f.oz+f.uz*f.wa,ux:f.ux,uz:f.uz,nx,nz,hw:2.4,d:f.dr+.5});}}
  /* 높은 동의 뒷면(마당 쪽): 낮은 동 지붕 위로 두 짝 창 셋과 작은 창, 옥상으로 나가는 문. 북쪽 끝의 마당에 드러난 아래 벽에는 좁은 창 셋 */
  for(const a of[3.2,5.9,8.6])Fb.win('S',a-.65,a+.65,0,12.1,13.5,dk,.08);Fb.win('S',11.6,12.3,0,12.2,13.3,dk,.08);/* 낮은 동의 지붕은 이 벽의 aN(꺾인 자리 NB)에서 끝난다. 문은 그 안쪽 지붕 위에, 좁은 창은 그 너머 벽에 단다(NB 가 이 벽보다 26cm 안쪽이라 NB-NA 선에 달면 창이 벽에 묻힌다) */const ub=un(sub(X,NA)),aN=(NB[0]-X[0])*ub[0]+(NB[1]-X[1])*ub[1],aM=(aN+len(sub(X,NA)))/2;Fb.box(aN-1.28,aN-.4,-.05,.1,YD,YD+2.1,dk);
  for(let i=0;i<3;i++)Fb.win('S',aM-1.3+i*1.05,aM-.8+i*1.05,0,6.1,8.9,dk,.08);
  /* 비스듬한 남서 면: 낮은 회색 동. 가로로 긴 유리 띠 두 줄(짙은 틀), 1층은 작은 창. 둥근 끝 앞에서 끝난다 */
  {const e1=ld-tl+Math.hypot(AP[0]-D1[0],AP[1]-D1[1])-.8;for(const[y0,y1]of[[4.5,6.5],[7.9,9.9]]){Fd.glass('S',5,e1,-.03,y0,y1,1.15,y1-y0,[70,88,108]);Fd.slab('S',4.9,e1+.1,0,y0-.14,y0,.12,ev);Fd.slab('S',4.9,e1+.1,0,y1,y1+.14,.12,ev);Fd.slab('S',e1,e1+.12,0,y0,y1,.12,ev);}
    for(let a=7;a<e1-1;a+=4.6)Fd.win('S',a,a+1.3,0,1.3,2.9,dk,.06);}
  /* 둥근 끝과 작은 길 쪽 면: 창 없는 윗띠 아래 갈색 줄, 두 짝 창, 갈색 셔터 차고, 짙은 들머리 */
  {const br=C('#7a4a33'),br2=C('#5e3524'),tan=(t,f)=>{const p=rot(sgn*th*t),w=[(CC[0]-p[0])/R8,(CC[1]-p[1])/R8],F=frame(b,G,A,p[0],p[1],-w[1],w[0],1);f(F);};
    for(let i=0;i<16;i++){const a=ARC[i+1],c=ARC[i],F=edgeFrame(b,G,A,a,c,1);F.box(-.03,F.L+.03,-.2,.05,7.42,7.62,br);}
    const a1=Math.max(.2,-(A1[0]-EA[0])*dS[0]-(A1[1]-EA[1])*dS[1]);      /* 동쪽 면에서 둥근 끝이 시작하는 자리 */
    Fe.box(a1-.03,8.1,-.2,.05,7.42,7.62,br);
    for(const t of[.1,.3,.5,.7,.9])tan(t,F=>{F.win('S',-.75,.75,-.01,5.55,7.15,dk,.08);F.slab('S',-.03,.03,-.03,5.55,7.15,.06,dk);});for(const t of[.3,.6,.88])tan(t,F=>F.win('S',-.5,.5,-.01,1.5,2.9,dk,.06));
    for(const a of[a1+.95,a1+3.5]){Fe.win('S',a-.75,a+.75,0,5.55,7.15,dk,.08);Fe.slab('S',a-.03,a+.03,-.03,5.55,7.15,.06,dk);}
    Fe.win('S',9.2,10.2,0,8.3,9.5,dk,.08);Fe.box(9,10.9,-.04,.2,0,2.9,dk);
    const g0=a1+.7,g1=g0+4.4;Fe.box(g0,g1,-.03,.2,0,3.2,C('#2a2522'));Fe.slab('S',g0,g1,-.03,1.5,3.2,.05,br);for(let y=1.62;y<3.15;y+=.24)Fe.slab('S',g0,g1,-.08,y,y+.05,.03,br2);Fe.slab('S',g0-.15,g1+.15,0,3.2,3.4,.14,ev);
    /* 뒤로 물러난 벽과 그 위의 두 덩어리(갈색 지붕, 풀 지붕) */
    const MA=[Fe.W(CW0-1,DS+.06),Fe.W(16.6,DS+.06),Fe.W(16.6,18),Fe.W(CW0-1,18)],n1=add(NE,uz9,DS+.06),n2=add(NE,uz9,18),MB=[Fe.W(16.6,DS+.06),n1,n2,Fe.W(16.6,18)],HA=15,HB=13.4;
    prism(P,MA,YD,HA,g2,{noTop:1});flat(MA,HA-.7,C('#8a6f58'));parapetRing(P,MA,HA-.7,HA,.3,C('#a08e80'),C('#cfcec9'));
    prism(P,MB,YD,HB,g2,{noTop:1});flat(MB,HB-.7,C('#6f8a4a'));parapetRing(P,MB,HB-.7,HB,.3,C('#a3a49f'),C('#cfcec9'),[3]);
    Fe.win('S',13.2,14.5,DS+.06,12.5,13.6,dk,.08);Fe.win('S',14.6,15.9,DS,8.2,9.5,dk,.08);for(let i=0;i<5;i++)Fe.win('S',17.1+i*1,17.6+i*1,DS,7,8.6,dk,.08);
    /* 휜 지붕: 물러난 벽에서 작은 길 쪽으로 둥글게 내려온다. 짙은 판에 흰 살, 아래는 기둥만 선 주차 자리 */
    const cv=t=>[DS-.02-(DS-.35)*t,3+2.7*(1-Math.pow(t,1.9))],n=7,cd=C('#3b3842'),cu=C('#27252b'),rb=C('#c9ccd1'),N=F2=>F2.g('plainN'),PN=N(Fe),u0=[Fe.W(1,0)[0]-Fe.W(0,0)[0],Fe.W(1,0)[1]-Fe.W(0,0)[1]];
    for(let i=0;i<n;i++){const[p,y]=cv(i/n),[q,z]=cv((i+1)/n),k=Math.hypot(p-q,y-z),nn=[-vi[0]*(y-z)/k,(p-q)/k,-vi[1]*(y-z)/k],at=(a,d,h)=>{const w=Fe.W(a,d);return[w[0],h,w[1]];};
      quad4(P,[at(CW0+.05,p,y),at(CW1,p,y),at(CW1,q,z),at(CW0+.05,q,z)],nn,cd);quad4(P,[at(CW0+.05,p,y-.1),at(CW1,p,y-.1),at(CW1,q,z-.1),at(CW0+.05,q,z-.1)],nn.map(v=>-v),cu);
      quad4(P,[at(CW1,p,y-.1),at(CW1,q,z-.1),at(CW1,q,z),at(CW1,p,y)],[u0[0],0,u0[1]],rb);
      for(let r=0;r<10;r++){const a=CW0+.25+r*(CW1-CW0-.5)/9;quad4(PN,[at(a-.05,p,y+.04),at(a+.05,p,y+.04),at(a+.05,q,z+.04),at(a-.05,q,z+.04)],nn,rb);}}
    Fe.box(CW0+.05,CW1,.28,.42,2.86,3.02,rb);for(let i=0;i<4;i++)Fe.box(CW0+.3+i*3.4,CW0+.42+i*3.4,.4,.52,0,2.9,C('#6b6e73'));
    Fe.box(CW0+.6,CW1-.4,DS-.06,DS+.1,0,3.1,C('#4a4c50'));for(let i=0;i<3;i++)Fe.glass('S',CW0+1+i*3.3,CW0+3.4+i*3.3,DS-.06,.3,2.7,1.2,2.4,[150,165,180]);
    Fe.car(13.6,3.6,Math.PI/2,'van','#e9eaea');Fe.car(16.9,3.7,Math.PI/2,'suv','#3a3d42');Fe.car(20.2,3.6,Math.PI/2,'sedan','#c9ccd0');
    /* 태양광 판: 낮은 동 지붕에는 동쪽 면에 곧은 줄, 높은 동 지붕에는 큰길 쪽 벽에 곧은 줄. 남쪽이 낮다 */
    const IN=inset(LB,1.1),ok=(a,d)=>{const w=Fe.W(a,d);return inPoly(IN,w[0],w[1])&&!(a>CW0-1.8&&d>DS-1&&d<19);},wd=2.1;
    for(let a=-6;a<11;a+=2.85){let run=null;const rows=[];for(let d=.5;d<34;d+=.5){if(ok(a,d)&&ok(a+wd,d)){if(!run)run=[d,d];run[1]=d;if(run[1]-run[0]>=12){rows.push(run);run=null;d+=1;}}else{if(run)rows.push(run);run=null;}}if(run)rows.push(run);for(const r of rows.slice(0,2))if(r[1]-r[0]>2.8)solarRow(Fe,a,a+wd,r[0],r[1],YD);}
    for(let a=TA+3;a<lw-1.2;a+=2.5)solarRow(Fw,a,a-1.8,1.4,Math.min(le,Math.hypot(NA[0]-NW[0],NA[1]-NW[1]))-1.6,H);
    /* 높은 동과 가운데 덩어리 사이의 풀 지붕, 갈색 살 가림막 */
    const Q=(a,d)=>Fn.W(a,d);P.flat([[...Q(18.6,1),...Q(23.6,1),...Q(23.6,3.4),...Q(18.6,3.4)].map(v=>v)],YD+.06,C('#6f8a4a'));
    Fn.box(20.4,23.8,3.8,6.6,YD,YD+3.1,C('#8d5b45'));Fn.louver('S',20.4,23.8,3.8,YD,YD+3.1,.34);Fn.louver('W',3.8,6.6,20.4,YD,YD+3.1,.34);
    /* 작은 길 쪽 들머리의 접는 문(한쪽으로 접어 둠): 흰 살과 검은 살이 엇갈린다 */
    const gx=Fe.W(LE+.5,-2.2),FG=frame(b,G,A,gx[0],gx[1],u0[0],u0[1],1),wh2=C('#eceeee'),bk2=C('#26282b');for(let i=0;i<8;i++){FG.box(i*.42,i*.42+.07,-.16,.16,.06,1.15,i%2?bk2:wh2);if(i<7){FG.box(i*.42,i*.42+.42,-.03,.03,.3,.38,wh2);FG.box(i*.42,i*.42+.42,-.03,.03,.86,.94,bk2);}}
    if(A.wall){const g=FG.W(3,0);A.wall(gx[0],gx[1],g[0],g[1]);}
    /* 철쭉 화단(작은 길 쪽 벽 앞, 분홍) */
    {const T=A.T||window.THREE,SP=new T.SphereGeometry(1,7,5),az=['#c2447e','#d2608f','#4d7a3c'].map(C);for(let i=5;i<16;i++){const a=CW0+(i-5)*1.02;const w=Fe.W(a,-1.1-((i*7)%3)*.35);PN.shape(SP,w[0],.28,w[1],.62,.42,.62,az[i%3]);}for(let i=0;i<4;i++){const w=Fe.W(8+i*.8,-1.2-(i%2)*.4);PN.shape(SP,w[0],.28,w[1],.58,.4,.58,az[(i+1)%3]);}}
    fronts.post.back={x:Fe.W((g0+g1)/2,0)[0],z:Fe.W((g0+g1)/2,0)[1],nx:-vi[0],nz:-vi[1],ux:u0[0],uz:u0[1],w:g1-g0};const bk3=fronts.post.back;bk3.dr=reach(A,bk3.x,bk3.z,bk3.nx,bk3.nz,24);bk3.rd=Array.from({length:9},(_,i)=>{const o=((i+.5)/9-.5)*bk3.w;return reachRoad(A,bk3.x+bk3.ux*o,bk3.z+bk3.uz*o,bk3.nx,bk3.nz,24);});
    if(A.clear)A.clear.push({x:bk3.x,z:bk3.z,ux:bk3.ux,uz:bk3.uz,nx:bk3.nx,nz:bk3.nz,hw:(g1-g0)/2,d:Math.max((bk3.dr||6)+2.9,...bk3.rd)+.6});}
  /* 북쪽 면(지구대 쪽 마당): 좁고 긴 창 셋씩과 뒷문(어림: 이 면은 사진으로 보지 못했다) */
  {const L=Fn.L;for(const[y0,y1]of[[4.7,6.4],[8,9.7]])for(let a=DS+1.5;a<L-4;a+=6)for(let i=0;i<3;i++)Fn.win('S',a+i*1.05,a+i*1.05+.5,0,y0,y1,dk,.08);Fn.box(L/2-1.1,L/2+1.1,-.05,.2,0,2.5,dk);}
  return true;}

/* ---------- 동탄3지구대 ----------
   로드뷰(2026년 9월): 정면은 북쪽(앞 주차장 쪽). 2층, 흰색~연회색 큰 네모 판 벽, 오른쪽(서쪽)에 짙은 숯색 세로 줄 금속 상자와 그 아래 열린 주차 자리,
   가운데에서 조금 오른쪽의 검은 상자 문틀과 그 위 파란 띠 간판(금색 경찰 마크), 문 왼쪽 앞 깃대 셋, 들머리의 기둥 간판.
   순찰차는 로드뷰에서 보지 못했다(여기 둔 차는 꾸밈). 띠 간판 글자는 흐려서 어림. */
function police(b,G,A){const F=frontFrame(b,G,A,[0,-1]);if(!F)return false;const C=A.C,L=F.L,Dp=Math.min(F.Dp,15),H=7.5,wl=C('#e7e6e1'),ch=C('#55595e'),bl=C('#23479f'),dk=C('#1e2125'),wf=C('#f3f2ee'),st=C('#85847f'),mt=C('#5a6067'),m0=L-7.5;
  /* 본체: 1층이 조금 앞으로, 2층이 조금 뒤로 */
  F.box(0,m0,0,Dp,0,3.6,wl);F.box(0,m0,.7,Dp,3.6,H,wl);F.slab('S',0,m0,0,0,.5,.08,st);F.slab('S',0,m0,0,3.5,3.7,.12,wf);for(let a=3.4;a<m0;a+=3.4){F.box(a-.02,a+.02,-.02,0,.5,3.5,st);F.box(a-.02,a+.02,.68,.7,3.7,H,st);}
  /* 정문: 검은 상자 문틀, 유리 양여닫이문, 위에 파란 띠 간판 */
  const e0=m0*.56;F.box(e0,e0+3.8,-1,0,0,3.05,dk);F.glass('S',e0+.5,e0+3.3,-1,.1,2.7,1.4,2.6,[205,222,236]);
  F.pattern('S',e0-.6,e0+4.4,-1.03,3.05,3.9,(q,w,h)=>{q.fillStyle='#23479f';q.fillRect(0,0,w,h);q.fillStyle='#e2b93a';q.beginPath();q.arc(h*.6,h/2,h*.32,0,6.3);q.fill();q.fillStyle='#fff';q.textBaseline='middle';q.font='bold '+Math.round(h*.56)+'px '+FONT;q.fillText('경찰 POLICE',h*1.25,h/2+2);},512,88);
  /* 1층: 문 왼쪽 창살 있는 창, 오른쪽 작은 창. 2층: 짙은 틀 네모 창 셋 */
  F.win('S',e0-5.2,e0-2.6,0,1.1,2.8,dk,.1);for(let i=0;i<5;i++)F.box(e0-5.1+i*.6,e0-5.05+i*.6,-.2,-.16,1.1,2.8,C('#c9ccd0'));F.win('S',e0+5,e0+7,0,1.1,2.8,dk,.1);for(let i=0;i<4;i++)F.box(e0+5.1+i*.6,e0+5.15+i*.6,-.2,-.16,1.1,2.8,C('#c9ccd0'));      /* 39판(조사 답 G8): 문 양옆 모두 창살 창 */
  for(const a of[e0-3.2,m0*.84])F.win('S',a,a+1.9,.7,4.7,6.4,dk,.1);      /* 39판(조사 답 G8): 2층 창은 둘(문 위 왼쪽과 오른쪽, 사이가 넓다) */
  /* 오른쪽(서쪽): 숯색 세로 줄 금속 상자, 아래는 흰 기둥만 있는 열린 주차 자리 */
  F.box(m0,L,0,Dp,3.5,H+.4,ch);for(let a=m0+.3;a<L;a+=.6)F.box(a,a+.08,-.05,0,3.5,H+.4,C('#3c4044'));for(const[a,d]of[[m0+.3,.4],[L-.4,.4],[L-.4,Dp-.4],[m0+.3,Dp-.4]])F.box(a-.2,a+.2,d-.2,d+.2,0,3.5,wf);
  F.car(m0+3.7,6,Math.PI/2,'police');
  /* 39판: 앞 블록 주차장과 찻길로 나가는 길(바닥은 ground에서 깐다) */
  {const f=fronts.police,o=F.W(0,0);f.ox=o[0];f.oz=o[1];f.m0=m0;f.Dp=Dp;f.da=5.5;f.dr=reach(A,o[0]+f.ux*f.da,o[1]+f.uz*f.da,f.nx,f.nz,45);
    if(A.clear){A.clear.push({x:f.x,z:f.z,ux:f.ux,uz:f.uz,nx:f.nx,nz:f.nz,hw:L/2+2,d:14});if(f.dr){const w=F.W(f.da,0);A.clear.push({x:w[0],z:w[1],ux:f.ux,uz:f.uz,nx:f.nx,nz:f.nz,hw:3.4,d:f.dr+.5});}}}
  F.rows('W',1.5,Dp-1.5,0,[[1.1,2.9],[4.7,6.4]],3.6,2,dk);F.rows('N',1.5,m0-1.5,Dp,[[1.1,2.9],[4.7,6.4]],3.8,2,dk);
  /* 39판(조사 답 G8): 뒤로 물러난 3층 회색 덩어리(좁은 창 둘), 옥상의 갈색 살 기계 가림 상자와 가는 깃대. 크기와 자리는 어림 */
  F.parapet(0,m0,.7,Dp,H,.4,wl);F.box(m0*.36,m0*.92,Dp*.42,Dp*.92,H,H+3.1,C('#a9acae'));for(const a of[m0*.5,m0*.74])F.win('S',a,a+.7,Dp*.42,H+1,H+2.6,dk,.08);
  F.box(m0*.06,m0*.28,Dp*.5,Dp*.82,H,H+1.3,C('#7a5a43'));for(let a=m0*.06+.3;a<m0*.28;a+=.45)F.box(a-.03,a+.03,Dp*.5-.03,Dp*.5,H,H+1.3,C('#5e4332'));for(let i=0;i<3;i++)F.cyl(m0*.3+1+i*1.1,2.2,H,.04,4.2,C('#c9ccd0'),6);
  /* 들머리의 기둥 간판(39판: 땅 위 깃대 셋은 조사에서 보이지 않아 옥상으로 옮겼다) */
  F.box(1.6,2.3,-13.2,-13,0,3.2,bl);F.box(1.6,2.3,-13.22,-12.98,3.2,3.9,C('#2f8f5b'));
  return true;}
/* ---------- 39.3판: 다이소가 있는 상가 빌딩(목동 큰 네거리 남서쪽, 높은 상가 건물의 남쪽 옆) ----------
   선생님이 주신 건물 사진 1장과 공원에서 본 사진 2장(눈으로만 보고 저장소에 넣지 않음). 본 것: 밝은 회색 판 벽의 7층쯤 건물, 큰길 쪽(서쪽) 면은
   1층이 짙은 가게 줄, 2층은 유리 띠, 그 위로 층마다 긴 가로 간판 띠(붉은 띠 둘, 보라 띠 둘), 맨 위층은 유리 띠. 지붕 선은 북쪽이 낮고 남쪽으로 비스듬히 올라가며
   남서 모퉁이 덩어리가 한 층쯤 더 높고 위에 파란 유리와 빨간 네모 'daiso' 판이 있다. 아래층 모퉁이에도 다이소 간판.
   간판 띠에는 글자를 쓰지 않았다(다른 가게·학원 이름은 옮기지 않음. 다이소만 우리 글씨로). 띠의 수와 높이, 모퉁이 덩어리의 크기, 뒷면·옆면의 창은 어림. 모퉁이의 둥글린 면은 만들지 못했다 */
function signtower(b,G,A){const o=b.o||{},F=frontFrame(b,G,A,o.front||[-1,0]);if(!F)return false;const C=A.C,L=F.L,Dp=F.Dp,H=b.h,P=F.P,gy=C('#c9cbcc'),g2=C('#b4b7ba'),dk=C('#2b2d31'),wh=C('#eef0f1'),rd=C('#b3202c'),pu=C('#5a3f9a'),nv=C('#26323a'),cw=13,cd=14,HC=H+5.2,a1=L-cw,gt=[196,210,224];
  F.box(0,L,0,Dp,0,4.4,dk);F.box(0,L,0,Dp,4.4,H,gy);F.box(a1,L,0,cd,H,HC,gy);F.parapet(0,L,0,Dp,H,.6,g2);F.box(L*.2,L*.45,Dp*.5,Dp*.8,H,H+2.8,g2);
  /* 큰길 쪽 면의 비스듬한 윗선: 북쪽 끝은 지붕보다 조금, 모퉁이 덩어리 쪽은 한 층 가까이 높다 */
  {const W=F.W,p0=W(0,0),p1=W(a1,0),q0=W(0,.5),q1=W(a1,.5),ya=H+.6,yb=HC-.3,n=[-F.W(0,1)[0]+p0[0],0,-F.W(0,1)[1]+p0[1]];
    quad4(P,[[p0[0],H,p0[1]],[p1[0],H,p1[1]],[p1[0],yb,p1[1]],[p0[0],ya,p0[1]]],n,gy);quad4(P,[[q0[0],H,q0[1]],[q1[0],H,q1[1]],[q1[0],yb,q1[1]],[q0[0],ya,q0[1]]],[-n[0],0,-n[2]],g2);
    quad4(P,[[p0[0],ya,p0[1]],[p1[0],yb,p1[1]],[q1[0],yb,q1[1]],[q0[0],ya,q0[1]]],[0,1,0],g2);quad4(P,[[p0[0],H,p0[1]],[q0[0],H,q0[1]],[q0[0],ya,q0[1]],[p0[0],ya,p0[1]]],[p0[0]-p1[0],0,p0[1]-p1[1]],g2);}
  const bands=[[8.8,11.4],[12.6,15.2],[16.4,19],[20.2,22.8]],bc=[rd,rd,pu,pu],cc=[wh,wh,pu,nv],sc=['#2f6f9f','#c9772e','#3c7a54','#8b3f6f'].map(C);
  /* 큰길 쪽(앞) */
  F.glass('S',.8,L-.8,0,.5,3.6,2.4,3.1,gt);{const aw=['#c9a227','#7a4b2a','#2f7f86'].map(C);for(let i=0;i<3;i++)F.slab('S',3+i*8,7.5+i*8,0,3.7,4.25,.6,aw[i]);}
  F.glass('S',1,a1-.6,0,5,8.1,1.5,3.1,[188,206,224]);F.glass('S',1,a1-.6,0,24.2,27.2,1.5,3,[168,198,226]);
  for(let i=0;i<4;i++){F.slab('S',1.2,a1-.8,0,bands[i][0],bands[i][1],.14,bc[i]);F.slab('S',a1+.4,L-.4,0,bands[i][0],bands[i][1],.14,cc[i]);}
  F.glass('S',a1+.6,L-.6,0,24.2,HC-1.5,1.3,2.6,[150,190,232]);F.slab('S',a1,L,0,HC-1.25,HC-.1,.1,wh);
  F.text('daiso','S',a1+2.4,-.18,HC-3.3,3.6,3.6,'#ffffff','#d6001c','Arial,Helvetica,sans-serif');F.text('다이소','S',a1+cw/2,-.18,6.5,cw-3,1.7,'#ffffff','#d6001c');
  /* 남쪽 옆길 쪽(오른쪽 옆면): 모퉁이 덩어리에는 같은 띠가 돌아가고, 그 뒤로는 여러 색 띠 */
  F.glass('E',.8,Dp-.8,L,.5,3.6,2.4,3.1,gt);F.glass('E',1,Dp-1,L,5,8.1,1.5,3.1,[188,206,224]);F.glass('E',cd+.6,Dp-1,L,24.2,27.2,1.5,3,[168,198,226]);F.glass('E',.6,cd-.6,L,24.2,HC-1.5,1.3,2.6,[150,190,232]);F.slab('E',0,cd,L,HC-1.25,HC-.1,.1,wh);
  for(let i=0;i<4;i++){F.slab('E',.4,cd-.4,L,bands[i][0],bands[i][1],.14,cc[i]);F.slab('E',cd+.5,Dp-1,L,bands[i][0],bands[i][1],.14,sc[i]);}
  F.text('daiso','E',2.4,L+.18,HC-3.3,3.6,3.6,'#ffffff','#d6001c','Arial,Helvetica,sans-serif');
  /* 북쪽 옆면과 뒷면: 층마다 유리 띠(어림) */
  for(let y=5;y<H-2;y+=4.1){F.glass('W',1.5,Dp-1.5,0,y,y+2.4,1.6,2.4,gt);F.glass('N',1.5,L-1.5,Dp,y,y+2.4,1.6,2.4,gt);}F.glass('N',1,L-1,Dp,.5,3.6,2.4,3.1,gt);
  return true;}

/* ---------- 39.3판: 렉서스 매장(신리천 공원 북쪽 윗단, 동탄신리천로 남쪽) ----------
   선생님이 주신 건물 사진 1장과 지도 화면(빨간 동그라미). 본 것: 4~5층 높이의 흰 상자 건물. 공원 쪽(남남서) 면은 오른쪽 위에 큰 파란 유리 판, 그 왼쪽에 청록 네모 창 둘(위아래),
   가운데 층에 작은 네모 창 다섯, 1층에 청록 유리문 둘. 왼쪽 옆면은 회색 벽에 세로로 긴 유리 둘. 건물 앞은 잔디 비탈.
   찻길 쪽 면과 오른쪽 옆면은 사진에 없어 어림(찻길 쪽 1층을 유리로). 간판은 사진에 보이지 않아 벽에 글자를 만들지 않았다 */
function whitebox(b,G,A){const o=b.o||{},F=frontFrame(b,G,A,o.front||[0,1]);if(!F)return false;const C=A.C,L=F.L,Dp=F.Dp,H=b.h,wh=C('#f1f1ee'),gy=C('#b3b7bc'),dk=C('#2a2e33'),bl=[120,165,225],tq=[110,200,200];
  F.box(0,L,0,Dp,0,H,wh);F.parapet(0,L,0,Dp,H,.5,wh);F.box(L*.3,L*.6,Dp*.4,Dp*.7,H,H+1.8,gy);
  F.glass('S',L*.56,L*.9,0,H*.42,H*.93,1.5,1.5,bl);F.slab('S',L*.56-.12,L*.9+.12,0,H*.42-.14,H*.42,.08,dk);
  for(const[y0,y1]of[[H*.5,H*.62],[H*.72,H*.84]]){F.glass('S',L*.36,L*.46,-.02,y0,y1,1.4,y1-y0,tq);F.slab('S',L*.36-.1,L*.46+.1,0,y0-.12,y0,.1,dk);F.slab('S',L*.36-.1,L*.46+.1,0,y1,y1+.1,.1,dk);}
  for(let i=0;i<5;i++){const a=L*.58+i*L*.066;F.win('S',a,a+L*.032,0,H*.31,H*.365,dk,.06);}
  F.glass('S',L*.37,L*.45,-.02,.1,H*.2,1.1,H*.2,tq);F.glass('S',L*.5,L*.68,-.02,.1,H*.2,1.2,H*.2,tq);F.slab('S',L*.36,L*.69,0,H*.2,H*.2+.14,.12,dk);
  F.quad('plain','W',0,Dp,-.02,0,H,gy);F.glass('W',Dp*.15,Dp*.4,-.03,H*.25,H*.95,1.3,1.6,bl);F.glass('W',Dp*.55,Dp*.72,-.03,H*.25,H*.95,1.3,1.6,bl);F.glass('W',Dp*.6,Dp*.95,-.03,.2,H*.2,1.4,1.6,[90,110,130]);
  /* 39.4판(선생님이 주신 앞모습 사진 1장, 말씀 "렉서스 건물 앞모습. 렉서스 상호 표시 해줘"): 찻길 쪽 면. 길에서 볼 때 왼쪽 4분의 1은 밝은 벽 덩어리(가운데에 세로로 긴 짙은 판, 1층은 들어간 들머리),
     나머지는 1층 위부터 지붕까지 파란 유리벽, 1층 위에 짙은 띠, 옥상 오른쪽 끝에 짙은 판. 이름은 우리 글씨로만 적는다(상표 그림은 넣지 않음). 나눈 비율과 높이는 어림 */
  {const g1=L*.73,pn=C('#4b4844');F.glass('N',.3,g1,Dp,4.9,H-.25,1.5,1.7,bl);F.glass('N',.5,g1-.4,Dp,.2,4.15,2.2,3.95,[150,186,226]);F.slab('N',0,g1,Dp,4.2,4.95,.35,dk);
    F.text('렉서스 LEXUS','N',g1-4.6,Dp+.36,4.58,7.6,.58,'#f2f2f0','#2a2e33');F.slab('N',0,8.4,Dp,H-.25,H+1.5,.3,dk);F.text('LEXUS','N',4.2,Dp+.31,H+.62,6.4,.95,'#f2f2f0','#2a2e33','Arial,Helvetica,sans-serif');
    F.box(g1,L,Dp,Dp+.7,4.3,H+.9,wh);F.slab('N',g1+(L-g1)*.3,g1+(L-g1)*.76,Dp+.7,6.2,H-1.3,.06,pn);F.box(g1,g1+.5,Dp,Dp+.7,0,4.3,wh);F.box(L-.5,L,Dp,Dp+.7,0,4.3,wh);F.slab('N',g1+.5,L-.5,Dp,0,3.9,.03,C('#d6d3cc'));F.slab('N',g1+1.4,g1+3.6,Dp,0,2.6,.06,C('#8b8d90'));}
  for(const[y0,y1]of[[6.5,8.5],[11,13]])for(let d=4;d<Dp-4;d+=6)F.win('E',d,d+1.6,L,y0,y1,dk,.08);
  return true;}

/* ---------- 39.4판: 아파트 지하 주차장 들머리(파크아너스 정문 뒤) ----------
   선생님이 주신 로드뷰 화면에서 본 것: 문주 뒤에 낮고 넓은 콘크리트 들머리, 안쪽 천장에 밝은 등. 크기와 자리는 어림. 안으로 들어갈 수는 없다(겉모습만) */
/* ---------- 39.5판: 파크릭스 큰길 쪽의 낮은 건물(지붕이 연두 잔디밭) ----------
   선생님이 주신 조감도 네 장을 눈으로 보고 지었다. 본 것: 1층 높이의 길고 낮은 건물, 짙은 유리 앞면, 지붕 위 연두 잔디(밝고 짙은 띠가 번갈아)와 뒤쪽 관목 줄. 어림: 자리·크기·기둥 간격 */
function greenroof(b,G,A){const o=b.o||{},F=frontFrame(b,G,A,o.front||[0,1]);if(!F)return false;const C=A.C,L=F.L,Dp=F.Dp,H=b.h,w=C('#8d8b86'),dk=C('#4a4d52'),ed=C('#dcd9d1'),g1=C('#93b93f'),g2=C('#7fa636'),hd=C('#4f7a3a');
  F.box(0,L,0,Dp,0,H-.35,w);F.box(-.45,L+.45,-.9,Dp+.3,H-.35,H,ed);
  const n=Math.max(2,Math.round(L/4.2)),u=L/n;for(let i=0;i<n;i++)F.glass('S',i*u+.3,(i+1)*u-.02,0,.25,H-.75,1.5,1.7,[170,190,205]);
  F.slab('S',0,L,0,0,.25,.08,dk);F.slab('S',0,L,0,H-.75,H-.36,.1,dk);for(let i=0;i<=n;i++){const a=Math.min(L-.16,Math.max(.16,i*u));F.box(a-.16,a+.16,-.75,-.45,0,H-.36,ed);}
  const m=Math.max(2,Math.round(L/6.5)),v=(L-.6)/m;for(let i=0;i<m;i++)F.box(.3+i*v,.3+(i+1)*v,-.5,Dp-.5,H,H+.16+(i%2)*.03,i%2?g1:g2);
  for(let a=.9;a<L-.9;a+=1.5)F.box(a,a+1.25,Dp-1.3,Dp-.55,H+.14,H+.75+.2*((a*7)%1),hd);
  return true;}
function ugpark(b,G,A){const o=b.o||{},F=frontFrame(b,G,A,o.front||[0,1]);if(!F)return false;const C=A.C,L=F.L,Dp=F.Dp,H=b.h,cn=C('#a9aaa6'),dk=C('#4a4d51');
  F.box(-.2,L+.2,-.3,Dp,H-.55,H,cn);F.box(0,.55,0,Dp,0,H-.55,cn);F.box(L-.55,L,0,Dp,0,H-.55,cn);F.box(.55,L-.55,Dp-.4,Dp,0,H-.55,dk);F.box(.55,L-.55,.4,Dp-.4,0,.06,C('#5b5e62'));
  F.box(1.2,L-1.2,1.2,Dp-1,H-.62,H-.55,C('#f6f5ee'));F.box(.55,L-.55,-.06,.06,H-1.0,H-.78,C('#e2b21f'));F.box(L/2-.12,L/2+.12,.6,Dp-.4,0,.5,C('#d8d6cf'));
  return true;}

/* ---------- 39.5판: 단지 안의 낮은 부속 건물(어린이집, 경로당, 카페, 커뮤니티 시설) ----------
   배치도와 조감도에서 자리와 지붕 색만 알 수 있는 건물들이라 겉모습은 어림이다. opts: wall 벽 색, roof grey|green|brown, acc 포인트 색, floors 층수, front 앞면 */
function annex(b,G,A){const o=b.o||{},F=frontFrame(b,G,A,o.front||[0,1]);if(!F)return false;const C=A.C,L=F.L,Dp=F.Dp,H=b.h,fl=o.floors||1,fh=(H-.7)/fl,w=C(o.wall||'#d8d4cb'),ac=C(o.acc||'#8a8d90'),dk=C('#2f3439'),rf=C(o.roof==='brown'?'#8a6a55':o.roof==='dark'?'#44474c':'#b9b8b3'),g1=C('#93b93f'),g2=C('#7fa636'),wh=C('#e9e6df');
  F.box(0,L,0,Dp,0,H-.35,w);F.box(-.3,L+.3,-.6,Dp+.3,H-.45,H,wh);F.slab('S',0,L,0,0,.3,.06,C('#8b8a86'));
  const n=Math.max(2,Math.round(L/4.4)),u=L/n,door=Math.floor(n/2);
  for(let k=0;k<fl;k++)for(let i=0;i<n;i++){const a0=i*u+.45,a1=(i+1)*u-.45,y0=k*fh+(k?.9:.35),y1=(k+1)*fh-.45;if(k===0&&i===door){stoop(F,A,b,(a0+a1)/2,(a1-a0)/2,C('#b5b2aa'));F.box(a0-.1,a1+.1,-.1,0,0,2.75,dk);for(let q=0;q<2;q++)F.glass('S',a0+q*(a1-a0)/2+.05,a0+(q+1)*(a1-a0)/2-.05,-.1,.06,2.6,1.1,2.5,[205,222,232]);F.box(a0-.6,a1+.6,-1.7,0,2.8,2.98,ac);continue;}
    if((i+k)%4===3&&n>3){F.slab('S',a0-.3,a1+.3,0,k*fh+.3,(k+1)*fh-.2,.1,ac);continue;}F.slab('S',a0-.1,a1+.1,0,y0-.1,y1+.1,.05,dk);F.quad('glassw','S',a0,a1,-.08,y0,y1,[176,198,210],Math.max(2,Math.round((a1-a0)/1.3)),1);}
  const m=Math.max(1,Math.round(Dp/5));for(const sd of['W','E'])for(let k=0;k<fl;k++)for(let i=0;i<m;i++){const c=(i+.5)*Dp/m;F.win(sd,c-1.1,c+1.1,sd==='W'?0:L,k*fh+1,(k+1)*fh-.6,dk,.08);}
  for(let k=0;k<fl;k++)for(let i=0;i<n;i++){const c=(i+.5)*u;F.win('N',c-1,c+1,Dp,k*fh+1,(k+1)*fh-.6,dk,.08);}
  if(o.roof==='green'){const q=Math.max(2,Math.round(L/4)),v=(L-.6)/q;for(let i=0;i<q;i++)F.box(.3+i*v,.3+(i+1)*v,-.3,Dp,H,H+.14+(i%2)*.03,i%2?g1:g2);}
  else if(o.roof==='dark'){const n2=4,h2=1.5;for(let i=0;i<n2;i++)F.box(-.5,L+.5,-.8+i*(Dp+1.2)/(2*n2),Dp+.4-i*(Dp+1.2)/(2*n2),H+i*h2/n2,H+(i+1)*h2/n2,rf);}      /* 짙은 지붕(가운데가 높은 지붕을 낮은 단으로 어림) */
  else{F.parapet(-.2,L+.2,-.5,Dp+.2,H,.4,wh,.25);F.box(.1,L-.1,-.2,Dp-.1,H,H+.05,rf);if(o.roof==='grey2'){F.box(L*.6,L-.1,-.2,Dp-.1,H+.05,H+.1,C('#4a4c51'));F.box(.4,L*.58,Dp*.2,Dp*.55,H+.05,H+.5,C('#cfd2d4'));}F.box(L*.62,L*.62+2.6,Dp*.45,Dp*.45+2,H+.05,H+1.3,C('#a7a9aa'));if(fl>1)F.box(L*.08,L*.4,Dp*.2,Dp*.8,H+.05,H+.12,C('#a67f5f'));}
  return true;}
/* 지하주차장 들머리를 덮은 지붕(앞이 트이고 옆은 낮은 벽과 유리, 안쪽은 어둡게 내려간다). opts.roof 지붕 색 */
function rampcover(b,G,A){const o=b.o||{},F=frontFrame(b,G,A,o.front||[0,1]);if(!F)return false;const C=A.C,L=F.L,Dp=F.Dp,H=b.h,rc=C(o.roof||'#7a6458'),r2=C(o.roof||'#7a6458').map(v=>v*.86),cn=C('#c6c5bf'),dk=C('#33373b');
  F.box(0,L,0,.3,0,1.1,cn);F.box(0,L,Dp-.3,Dp,0,1.1,cn);F.box(L-.4,L,0,Dp,0,H-.3,cn);F.box(L*.45,L-.4,.3,Dp-.3,.02,H-.35,dk);F.box(0,L*.45,.3,Dp-.3,0,.05,C('#5b5e62'));
  for(const s of['S','N'])F.glass(s,.2,L-.4,s==='S'?.12:Dp-.12,1.1,H-.35,1.6,1.4,[196,212,220]);
  const n=Math.max(4,Math.round(L/1.6)),u=(L+.8)/n;for(let i=0;i<n;i++)F.box(-.4+i*u,-.4+(i+1)*u,-.35,Dp+.35,H-.3,H-(i%2?.06:0),i%2?r2:rc);
  for(const a of[.2,L*.45])for(const d of[.15,Dp-.15])F.box(a-.12,a+.12,d-.12,d+.12,0,H-.3,dk);F.box(-.02,.06,.3,Dp-.3,H-.95,H-.7,C('#e2b21f'));F.box(.02,L*.45,Dp/2-.1,Dp/2+.1,.05,.45,C('#d8d6cf'));return true;}

/* ---------- 39.4판: 로렌하우스(테라스형 주택) ----------
   선생님이 주신 사진 3장·하늘 사진 1장·단지 배치도 1장, 말씀 "로렌하우스는 테라스형 주택이야.", "건물 색깔이 조금씩 다름".
   본 것: 3층. 1층은 짙은 벽돌(짙은 회색 또는 붉은 갈색)에 큰 유리문과 현관, 그 위 짙은 차양. 2층은 밝은 크림색 벽에 짙은 틀의 가로 창, 창 사이에 붉은 갈색(또는 노랑) 판.
   3층은 뒤로 물러나 앞이 테라스(짙은 난간)이고 집 사이에 벽이 서 있다. 지붕은 짙은 남색에 태양광 판. 집마다 포인트 색이 조금씩 다르다.
   어림: 한 집의 너비(줄 길이를 7.2m 로 나눔), 층 높이, 테라스 깊이, 테라스가 보는 쪽(비탈 아래인 남쪽으로 봄), 뒷면 창. 지붕은 평평하게 했다(실제는 한쪽으로 기운 지붕) */
/* 40판: 비탈에 선 건물의 문 앞 디딤 계단. 문 바닥이 앞 땅보다 0.22~1.3m 높으면 그만큼 단을 놓는다(지형 검사에서 '출입구가 땅에서 뜸'으로 나온 자리: 벽 밑단은 땅까지 닿는데 문만 단 위에 떠 있었다).
   1.3m 보다 높으면 비탈 쪽 면이라 문을 두지 않는다(false). 땅이 맞으면 아무것도 놓지 않는다 */
function stoop(F,A,b,a,hw,col){const y0=b.y0!==undefined?b.y0:F.base,w=F.W(a,-1.1),h=y0-A.hillAt(w[0],w[1]);if(h>1.3)return false;if(h<.22)return true;const n=Math.max(1,Math.round(h/.17)),st=h/n;F.box(a-hw,a+hw,-.75,0,-h-.3,-.02,col);for(let i=1;i<n;i++)F.box(a-hw,a+hw,-.75-i*.3,-.75-(i-1)*.3,-h-.35,-i*st,col);return true;}
function terrace(b,G,A){const o=b.o||{},F=frontFrame(b,G,A,o.front||[.15,1]);if(!F)return false;const C=A.C,L=F.L,Dp=F.Dp,H=b.h,f1=3.1,f2=6.1,f3=Math.max(8.6,H-.4),tv=o.tv||0;
  const BR=['#5f5b57','#6d3f33','#55514d','#7a4a3a'],PR=['#6d3f33','#55585c','#7a3b2e','#4c4f54'],AC=['#a5553c','#c9a53a','#a5553c','#8a8d90','#9c4f36','#c2a03a'],cr=C(['#ebe6d9','#e6e2d8','#efe9da'][tv%3]),dk=C('#2f3338'),sp=C('#b5b2aa'),br=C(BR[tv%4]),pr=C(PR[(tv>>2)%4]);
  const n=Math.max(1,Math.round(L/7.2)),uw=L/n,sb=Math.min(Dp*.38,4.2);
  F.box(0,L,0,Dp,0,f1,br);F.box(0,L,0,Dp,f1,f2,cr);F.box(0,L,sb,Dp,f2,f3,cr);F.box(-.3,L+.3,sb-.5,Dp+.3,f3,f3+.22,C('#2c3340'));F.box(.6,L-.6,sb+.5,Dp-.9,f3+.22,f3+.3,C('#17233c'));F.box(0,L,0,.12,f2,f2+.14,dk);F.box(0,L,0,.06,f2+.98,f2+1.05,dk);F.box(0,L,0,.05,f2+.52,f2+.57,dk);F.box(L-.25,L+.06,-.15,sb+.3,0,f3,pr);
  for(let i=0;i<n;i++){const a=i*uw,ac=C(AC[(tv+i)%6]),w0=a+1.25,w1=a+uw-.7,m=(w0+w1)/2,pw=Math.min(1.5,(w1-w0)*.3);
    F.box(i?a:-.06,a+.55,-.15,sb+.3,0,f3,pr);      /* 줄의 양 끝 벽은 옆벽보다 6cm 나오게(같은 면에 겹치면 깜박인다) */
    F.glass('S',w0,w1,0,f1+.95,f1+2.2,(w1-w0)/2,1.25,[120,140,160]);F.slab('S',m-pw/2,m+pw/2,0,f1+.95,f1+2.2,.07,ac);F.slab('S',w0-.1,w1+.1,0,f1+2.2,f1+2.32,.16,dk);F.slab('S',w0-.1,w1+.1,0,f1+.83,f1+.95,.2,dk);
    F.glass('S',a+uw*.46,a+uw-.6,0,.2,2.5,1.4,2.3,[70,80,92]);if(stoop(F,A,b,a+1.5,.8,sp))F.slab('S',a+1,a+2,0,0,2.25,.05,dk);F.slab('S',a+.7,a+uw-.35,0,2.68,2.82,.75,dk);
    F.glass('S',a+1.5,a+uw-1.1,sb,f2+.15,f2+2.2,1.3,2.05,[95,112,132]);
    for(const y of[f1+.95,f2+.9])F.glass('N',a+uw*.25,a+uw*.75,Dp,y,y+1.25,1.2,1.25,[120,140,160]);}
  return true;}

/* ---------- 40판: 신리천 공원 동쪽 끝의 카페 건물(아직 열지 않음) ----------
   선생님 말씀 "카페 건물 모습"과 새 사진 1장, 공원 드론 사진(눈으로만 봄). 본 것: 비탈 밑 넓은 길 높이에서 바로 올라가는 건물. 모서리가 크게 둥글고, 아래쪽(세 층 높이쯤)은
   하늘이 비치는 짙은 파란 유리벽(네모 줄눈)과 그 앞의 굵고 둥근 흰 기둥, 그 위를 두른 흰 처마 띠, 위쪽은 파란 유리에 촘촘한 흰 세로 살, 앞면 오른쪽에 지붕 위까지 솟은 흰 날개벽 둘,
   유리문 넷, 왼쪽 둥근 모서리의 낮은 흰 돌벽, 초록 옥상과 옥탑. 어림: 크기(34m x 30m), 층 높이, 살·기둥 간격, 뒷면(보지 못함). 이름·간판은 만들지 않았다.
   opts.front = [앞면 왼쪽 끝 x, z, 앞면 방향 x, z, 앞면 길이] */
function roundfin(b,G,A){const p=b.g[0],n=p.length/2,o=b.o||{};if(n<8||!o.front)return false;const C=A.C,F=frame(b,G,A,o.front[0],o.front[1],o.front[2],o.front[3]),P=F.P,Lf=o.front[4],wh=C('#e9e9e6'),wh2=C('#d3d4d3'),dk=C('#23272d'),rf=C('#3fae76'),cap=C('#dfe1e2'),pts=[];
  let cx=0,cz=0,ar=0;for(let i=0;i<n;i++){pts.push([p[i*2],p[i*2+1]]);cx+=p[i*2];cz+=p[i*2+1];}cx/=n;cz/=n;for(let i=0;i<n;i++){const a=pts[i],c=pts[(i+1)%n];ar+=a[0]*c[1]-c[0]*a[1];}const sg=ar>0?1:-1;
  /* 앞면 틀의 a(오른쪽), d(안쪽). frame 은 d 가 바깥이거나 안쪽일 수 있어 건물 가운데 쪽으로 맞춘다 */
  const ux=o.front[2],uz=o.front[3],k0=(cx-o.front[0])*uz-(cz-o.front[1])*ux>0?1:-1,B=(a0,a1,d0,d1,y0,y1,col)=>F.box(a0,a1,d0*k0,d1*k0,y0,y1,col),loc=q=>[(q[0]-o.front[0])*ux+(q[1]-o.front[1])*uz,((q[0]-o.front[0])*uz-(q[1]-o.front[1])*ux)*k0];
  const nor=pts.map((q,i)=>{const a=pts[(i+n-1)%n],c=pts[(i+1)%n],x=c[0]-a[0],z=c[1]-a[1],l=Math.hypot(x,z)||1;return[z/l*sg,-x/l*sg];}),inset=t=>pts.map((q,i)=>[q[0]-nor[i][0]*t,q[1]-nor[i][1]*t]);
  const Y=A.hillAt(o.front[0]+ux*Lf/2-(cx-o.front[0]-ux*Lf/2)*.12,o.front[1]+uz*Lf/2-(cz-o.front[1]-uz*Lf/2)*.12)-F.base,ys=Y+11.8,yb=ys+.55,yt=Y+19.7,H=yt+.55;
  prism(P,inset(1.35),Y-1,ys,dk,{noTop:1});gring(F,inset(1.25),Y+.15,ys-.7,1.5,1.4,[92,128,186]);prism(P,inset(1.1),ys-.7,ys,dk,{noTop:1});prism(P,inset(1.1),Y-1,Y+.2,wh2,{noTop:1});
  /* 처마 띠(밑면까지)와 위층 */
  prism(P,pts,ys,yb,wh,{top:wh});{const q=inset(1.1);for(let i=0;i<n;i++){const j=(i+1)%n,k=P.p.length/3;for(const v of[pts[i],pts[j],q[j],q[i]])P.v(v[0],ys,v[1],0,-1,0,0,0,wh2);P.i.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2);}}
  gring(F,inset(.42),yb,yt,1.25,1.9,[104,142,200]);prism(P,pts,yt,H,cap);
  {const f=[],q=inset(.9);for(const v of(ar>0?q:q.slice().reverse()))f.push(v[0],v[1]);P.flat([f],H+.03,rf);}
  /* 기둥, 세로 살, 왼쪽 모서리의 낮은 돌벽 */
  let acf=0,acc=0;const colAt=[];
  for(let i=0;i<n;i++){const a=pts[i],c=pts[(i+1)%n],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<.01)continue;const ex=(c[0]-a[0])/l,ez=(c[1]-a[1])/l,ox=ez*sg,oz=-ex*sg,yaw=-Math.atan2(ez,ex);
    for(let t=(1.25-acf%1.25)%1.25;t<l;t+=1.25)P.box(a[0]+ex*t-ox*.16,yb,a[1]+ez*t-oz*.16,.13,yt-yb,.52,wh,yaw);acf+=l;
    const m=loc([(a[0]+c[0])/2,(a[1]+c[1])/2]);if(m[1]<.6&&m[0]>0&&m[0]<Lf){acc+=l;continue;}
    for(let t=(8.2-acc%8.2)%8.2;t<l;t+=8.2)colAt.push([a[0]+ex*t-ox*.62,a[1]+ez*t-oz*.62]);acc+=l;
    if(m[0]<-.5&&m[1]<16){const q=[[a[0]-ox*.5,a[1]-oz*.5],[c[0]-ox*.5,c[1]-oz*.5]],w=Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]);P.box((q[0][0]+q[1][0])/2,Y-1,(q[0][1]+q[1][1])/2,w+.1,6.4,.7,wh,yaw);}}
  const W=(a,d)=>F.W(a,d*k0);for(const a of[.4,8.2,Lf*.8])colAt.push(W(a,.62));
  for(const q of colAt)P.shape(new A.T.CylinderGeometry(1,1,1,12),q[0],(Y-1+ys)/2,q[1],.56,ys-Y+1,.56,wh);
  /* 앞면 오른쪽의 흰 날개벽 둘과 그 사이의 어두운 유리 칸 */
  const w0=Lf-1.6;B(w0,w0+.5,-1.5,1.3,Y-1,H+2.2,wh);B(w0+2.1,w0+2.6,-1.5,1.3,Y-1,H+1.2,wh);B(w0+.5,w0+2.1,.2,.4,Y-1,H-.2,dk);for(let y=Y+3.6;y<H-1;y+=3.8)B(w0+.5,w0+2.1,.05,.25,y,y+.5,wh);
  /* 유리문 넷 */
  for(let i=0;i<4;i++){const a=9.6+i*1.3;B(a,a+1.16,1.02,1.2,Y+.1,Y+3,C('#14181d'));B(a-.07,a+.07,.98,1.2,Y+.1,Y+3.1,wh);}B(9.5,14.9,.98,1.2,Y+3,Y+3.16,wh);
  /* 옥탑 */
  {const c=W(Lf*.45,15),q=C('#d9dbdb');P.box(c[0],H,c[1],9.5,2.6,5.2,q,F.yaw);P.box(c[0],H+2.6,c[1],9.9,.2,5.6,rf,F.yaw);const e=W(Lf*.45-7.5,17);P.box(e[0],H,e[1],3.4,3.6,4.2,q,F.yaw);}
  return true;}

/* ---------- 40판: 현민초등학교, 화성신동초등학교, 화성신동중학교 ----------
   선생님 말씀 "현민초 모습", "신동초 모습", "신동중 모습"과 로드뷰 화면 한 장씩(눈으로만 보고 저장소에 넣지 않았다). 건물 윤곽은 지도 자료 그대로다.
   현민초(남쪽 모퉁이에서 본 남서 면): 왼쪽 흰 벽(맨 위에 파란 학교 이름, 창 밑의 빨강·주황·초록 판), 가운데 갈색 벽돌 벽과 짙은 초록 문틀 모양 기둥 둘, 그 사이 세로 유리, 오른쪽 끝은 3·4층이 앞으로 나온 흰 상자.
   신동초(남쪽 공원에서 본 면): 왼쪽 창 없는 흰 강당(남색 학교 이름, 큰 주황빛 노란 판과 회색 네모), 그 앞의 회색 벽돌 낮은 벽(js 의 brickramp), 가운데 살구색 벽과 창 밑 붉은 판, 오른쪽 앞으로 나온 흰 상자와 창 사이의 주황·노랑·초록 세로 판, 1층 회색 벽돌, 짙은 태양광 지붕, 무지개색 띠를 두른 낮은 지붕 길.
   신동중(남쪽 공원에서 본 면): 왼쪽 긴 동은 황금색 굵은 틀 안의 흰 벽·살구색 벽, 위쪽에 학교 이름, 창 사이 빨강·파랑 판, 가운데 청록 유리 계단실, 오른쪽 동은 1층이 기둥으로 떠 있는 흰 상자.
   어림: 칸 폭·층 높이·판의 정확한 자리. 사진에 안 보이는 면(북쪽과 안마당)은 같은 색과 창으로 이어 그렸다(보지 못함) */
function schoolKit(b,G,A){const p=b.g[0],n=p.length/2,E=[],C=A.C,FR=C('#e8ebed'),GT=[205,215,228];let first=1;
  for(let i=0;i<n;i++){const j=(i+1)%n,a=[p[i*2],p[i*2+1]],c=[p[j*2],p[j*2+1]],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<.4)continue;const F=edgeFrame(b,G,A,c,a,first?0:1);first=0;E.push({F,L:l,nx:(c[1]-a[1])/l,nz:-(c[0]-a[0])/l,x:(a[0]+c[0])/2,z:(a[1]+c[1])/2});}
  const pts=[];for(let i=0;i<n;i++)pts.push([p[i*2],p[i*2+1]]);
  /* 창 하나: 흰 틀 판 위에 유리 한 장(면 수를 아낀다). k 는 벽이 앞으로 나온 만큼. 유리는 틀보다 6cm 앞(2cm 이면 멀리서 깜박일 수 있다) */
  const win=(F,a0,a1,y0,y1,k,cols)=>{k=k||0;F.box(a0-.09,a1+.09,-k-.05,-k+.02,y0-.09,y1+.09,FR);F.quad('glassw','S',a0,a1,-k-.11,y0,y1,GT,cols||Math.max(1,Math.round((a1-a0)/.9)),1);};
  /* 벽에 붙인 색 판 */
  const pan=(F,a0,a1,y0,y1,t,col)=>F.box(a0,a1,-t,.02,y0,y1,typeof col==='string'?C(col):col);
  /* 층마다 창이 줄지은 벽. pc(칸, 층) 이 색을 주면 창 밑에 판을 붙인다 */
  const rows=(F,a0,a1,o)=>{const m=Math.max(1,Math.round((a1-a0)/(o.bay||4.2))),bw=(a1-a0)/m,ww=Math.min(o.ww||2.5,bw-.7),k=o.k||0;for(const f of o.fl||[0,1,2,3])for(let i=0;i<m;i++){if(o.skip&&o.skip(i,f))continue;const c=a0+(i+.5)*bw,y=(o.y0===undefined?1:o.y0)+f*(o.fh||3.7);win(F,c-ww/2,c+ww/2,y,y+(o.wh||1.9),k);const q=o.pc&&o.pc(i,f,m);if(q)pan(F,c-ww/2-.09,c+ww/2+.09,y-1.05,y-.09,k+.06,q);}};
  const near=(x,z)=>{let be=null,m=1e9;for(const e of E){const d=Math.hypot(e.x-x,e.z-z);if(d<m){m=d;be=e;}}return be;};
  const roof=(H,cap,rf,q)=>{const P=E[0].F.P;for(const e of E){const F=e.F;F.box(-.12,e.L+.12,-.12,.22,H,H+.75,cap);}const c=[];for(const v of pts)c.push(v[0],v[1]);P.flat([c],H+.02,rf);};
  /* 태양광 판 줄: 세상 자리 네모(틀 F 의 a0~a1, d0~d1) */
  const solar=(F,a0,a1,d0,d1,y)=>{F.g('solar').flat([[...F.W(a0,d0),...F.W(a1,d0),...F.W(a1,d1),...F.W(a0,d1)]],y+.5,[205,212,235],.5);F.box(a0,a1,d0,d0+.12,y-.25,y+.46,C('#3c4566'));F.box(a0,a1,d1-.12,d1,y-.25,y+.46,C('#3c4566'));F.box(a0,a0+.12,d0,d1,y-.25,y+.46,C('#3c4566'));F.box(a1-.12,a1,d0,d1,y-.25,y+.46,C('#3c4566'));};
  /* 현관: 유리문 네 짝과 얇은 지붕, 기둥 둘(자리는 어림) */
  const door=(F,a,col)=>{F.box(a-3.2,a+3.2,-.14,.02,0,3,C('#2a2f36'));F.quad('glassw','S',a-3,a+3,-.17,.08,2.85,[120,135,150],4,1);F.box(a-4,a+4,-3.2,0,3.15,3.45,C(col||'#e9ebec'));for(const u of[a-3.6,a+3.4])F.box(u,u+.2,-3,-2.8,0,3.15,C('#8d9298'));F.box(a-4,a+4,-3.4,-.1,-.4,.1,C('#c9c6bf'));};
  return{E,pts,C,win,pan,rows,near,roof,solar,door,P:E[0].F.P,H:b.h};}

function hyeonmin(b,G,A){const K=schoolKit(b,G,A),{C,win,pan,rows,near,P,H}=K,wh=C('#e3e6ea'),br=C('#9c8b7f'),gn=C('#2c5b49'),cap=C('#c9ccd0'),rd='#c8402e',og='#d98b52',gr='#3d6b56',o=b.o||{};
  if(o.part==='annex'){/* 서쪽의 작은 동(강당으로 어림. 사진에는 나오지 않는다) */
    prism(P,K.pts,0,H,wh,{noTop:1});K.roof(H,cap,C('#a9adb0'));for(const e of K.E){const F=e.F;if(e.L<6)continue;pan(F,0,e.L,0,3.6,.05,br);rows(F,.8,e.L-.8,{fl:[0,2],fh:3.9,y0:1,pc:(i,f)=>f===2&&(i%4===1?rd:i%4===3?gr:0)});}return true;}
  prism(P,K.pts,0,H,br,{noTop:1});K.roof(H,cap,C('#a9adb0'));
  const S=near(-819.4,-54.3),SE=near(-773,-40.7),RE=near(-754.2,-71.9);
  for(const e of K.E){const F=e.F,L=e.L;if(L<5)continue;
    if(e===S){const a1=L*.41,a2=L*.81;
      /* 왼쪽 흰 벽과 학교 이름 */
      pan(F,-.05,a1,0,H,.1,wh);const PC=[[0,0,0,og,0,rd,0,0],[0,0,0,og,gr,rd,0,0],[0,0,gr,rd,og,0,0,rd]];rows(F,.8,a1-.4,{bay:a1/8.3,k:.1,pc:(i,f)=>f?PC[f-1][i]:0});
      F.text('현 민 초 등 학 교','S',a1*.52,-.13,H-1.15,21,2.1,'#3f55a0','#e3e6ea');
      /* 가운데 갈색 벽돌: 짙은 초록 문틀 둘과 그 사이의 세로 유리 */
      const w=(a2-a1)/9,B=i=>a1+i*w;rows(F,a1,a2,{bay:w,ww:2.2,skip:(i,f)=>i===4||!f&&(i===3||i===5)});win(F,B(4)+.7,B(5)-.7,4.2,14.6,0,2);for(let f=1;f<4;f++)F.box(B(4)+.7,B(5)-.7,-.16,0,3.7*f+.1,3.7*f+.5,gn);
      for(const[u,v]of[[1,3],[5,7]]){const a=B(u)-.15,c=B(v)+.15;for(const q of[a,c-1])F.box(q,q+1,-.6,.02,0,H+.9,gn);F.box(a+1,c-1,-.6,.02,H-.9,H+.9,gn);F.box(B(u+1)-.45,B(u+1)+.45,-.3,.02,0,H-.9,gn);}K.door(F,B(4)+w/2);
      /* 오른쪽: 3·4층이 앞으로 나온 흰 상자 */
      F.box(a2,L+.12,-1.5,.02,7.25,H+.3,wh);rows(F,a2+.6,L-.6,{bay:4.3,k:1.5,fl:[2,3]});rows(F,a2+.6,L-.6,{bay:4.3,fl:[0,1],pc:(i,f)=>0});for(let i=0;i<4;i++)pan(F,a2+1+i*(L-a2-1.6)/4,a2+2.4+i*(L-a2-1.6)/4,6.05,7.2,.06,i%2?rd:og);}
    else if(e===SE){/* 길 쪽 끝 벽: 위는 흰 벽, 북쪽 끝은 갈색 세로 띠 */pan(F,-.05,L*.72,7.25,H,.1,wh);rows(F,L*.74,L,{bay:L*.26,ww:1.6});rows(F,1,L*.72,{bay:5,ww:2.2,fl:[0,1]});}
    else if(e===RE){pan(F,-.05,L+.05,0,H,.08,wh);rows(F,.6,L-.6,{bay:4.6,k:.08,pc:(i,f)=>f===1?gr:f===2&&i===1?rd:0});}
    else{const q=e.nx*.5-e.nz*.86>.8;/* 북쪽 긴 면은 흰 벽과 갈색 벽을 번갈아 */if(q&&L>60){pan(F,-.05,L*.3,0,H,.08,wh);pan(F,L*.7,L+.05,0,H,.08,wh);rows(F,.6,L*.3-.3,{k:.08,pc:(i,f)=>(i*3+f*5)%7===2?og:(i*3+f*5)%7===5?gr:0});rows(F,L*.3,L*.7,{});rows(F,L*.7+.3,L-.6,{k:.08,pc:(i,f)=>(i*5+f*3)%7===1?rd:(i*5+f*3)%7===4?og:0});}
      else rows(F,.5,L-.5,{pc:(i,f)=>L>18&&(i*3+f*5)%9===4?og:0});}}
  /* 옥상 계단실 */
  {const F=S.F;F.box(S.L*.6,S.L*.6+7,6,12,H,H+2.9,br);F.box(S.L*.6-.2,S.L*.6+7.2,5.8,12.2,H+2.9,H+3.15,cap);F.box(S.L*.2,S.L*.2+6,8,13,H,H+2.6,wh);}
  return true;}

function sindongE(b,G,A){const K=schoolKit(b,G,A),{C,win,pan,rows,near,P,H}=K,pc=C('#eccfb0'),wh=C('#f4f4f2'),bk=C('#8d8c8b'),cap=C('#ded8cc'),rd='#e25a3c',og='#f09a3e',yl='#f2d330',gn='#3f8a50',gy=C('#b7bac4');
  prism(P,K.pts,0,H,pc,{noTop:1});K.roof(H,cap,C('#a9adb0'));
  const S=near(-793.2,853.9),GY=near(-831,868.2),W=near(-842,848.8),GE=near(-817.9,860.6);
  /* 강당: 다른 동보다 높은 흰 상자 */
  const HG=18,q=[[-843.4,867.2],[-818.5,869.1],[-816.1,834.2],[-840.8,832.4]],gc=[0,0];for(const v of q){gc[0]+=v[0]/4;gc[1]+=v[1]/4;}const gp=q.map(v=>{const l=Math.hypot(v[0]-gc[0],v[1]-gc[1]);return[v[0]+(v[0]-gc[0])/l*.12,v[1]+(v[1]-gc[1])/l*.12];});
  prism(P,gp,0,HG,wh,{top:C('#c9ccce')});
  if(GY){const F=GY.F,L=GY.L;pan(F,0,L,0,5.4,.12,bk);pan(F,0,L*.77,6.7,12.8,.16,'#f0b25a');pan(F,0,L*.265,7.8,10.4,.2,gy);F.text('화 성 신 동 초 등 학 교','S',L*.52,-.13,15.6,L*.8,1.9,'#3a3f7a','#f4f4f2');}
  for(const e of K.E){const F=e.F,L=e.L;if(L<4||e===GY)continue;
    if(e===S){const s=L*.355;/* 왼쪽 끝(a=0)이 강당 쪽 */
      rows(F,.4,s,{bay:s/4.6,fl:[1,2,3],pc:(i,f)=>f>=2&&i>=2?rd:0});
      /* 앞으로 나온 흰 상자와 색 판 */
      const k=.9,a0=s+.2,w=(L-a0)/9;F.box(a0,L+.14,-k,.02,7.45,H-1.1,wh);F.box(a0+.6,a0+w*7,-k-.05,-k+.02,8.05,14.05,gy);rows(F,a0,L,{bay:w,k:k+.03,ww:2.1,fl:[2,3]});const V=[og,yl,gn,yl,og,gn];for(let i=0;i<6;i++){const a=a0+(i+1)*w;pan(F,a-.5,a+.5,8.05,14.05,k+.14,V[i]);}
      rows(F,a0,L,{bay:w,ww:2.1,fl:[1]});pan(F,0,L+.05,0,3.75,.08,bk);rows(F,a0,L,{bay:w,k:.08,ww:2.1,fl:[0],y0:.9,wh:1.7});
      K.door(F,s*.42,'#e9d9c4');K.solar(F,s*.35,L*.42,2.5,16,H+1.3);K.solar(F,L*.47,L-3.5,2.5,16,H+1.3);
      /* 무지개색 띠를 두른 낮은 지붕 길 */
      const R=['#d8453a','#3f9a55','#f0c630','#3c5fb8','#8a5aa8','#f08a3c','#7cc04a'],x0=s*.72,x1=L+13,n=Math.round((x1-x0)/2.6);F.box(x0,x1,-5.4,-2.9,2.75,2.86,C('#d9dbdc'));for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,c=x0+(x1-x0)*(i+1)/n,cc=C(R[(i*3)%7]);F.box(a+.03,c-.03,-5.5,-5.4,2.5,3.05,cc);F.box(a+.03,c-.03,-2.9,-2.8,2.5,3.05,cc);if(i%2===0){F.box(a,a+.12,-5.3,-5.18,0,2.75,C('#8d9298'));F.box(a,a+.12,-3.1,-2.98,0,2.75,C('#8d9298'));}}}
    else if(e===W)rows(F,2,L-2,{bay:7,ww:3,fl:[0,3],k:.12});
    else if(e===GE)pan(F,0,L,0,5.4,.12,bk);
    else{pan(F,0,L,0,3.6,.05,bk);const t=e.nz<-.8&&L>40;if(t){pan(F,L*.35,L*.75,3.7,H-.6,.08,wh);}rows(F,.4,L-.4,{k:t?.08:.05,pc:(i,f)=>f>=1&&L>10&&(i*3+f*5)%7===3?rd:0});}}
  return true;}

/* 신동초 강당 앞의 회색 벽돌 낮은 벽: 왼쪽은 높고 비스듬히 내려가는 계단 길의 지붕에 무지개색 띠 */
function brickramp(b,G,A){const o=b.o||{},F=frontFrame(b,G,A,o.front||[0,1]);if(!F)return false;const C=A.C,P=F.P,L=F.L,D=F.Dp,bk=C('#8d8c8b'),b2=C('#7d7c7b'),wh=C('#e9e8e4'),dk=C('#35322f'),A1=L*.26,A2=L*.5,h0=7,h1=3,Y=a=>a<A1?h0:a<A2?h0+(h1-h0)*(a-A1)/(A2-A1):h1,n=[...F.W(0,-1),...F.W(0,0)],nr=[n[0]-n[2],0,n[1]-n[3]],
  V=(a,d,y)=>{const c=F.W(a,d);return[c[0],y,c[1]];},SQ=(a0,a1,d,ya0,ya1,yb0,yb1,col)=>quad4(P,[V(a0,d,ya0),V(a1,d,ya1),V(a1,d,yb1),V(a0,d,yb0)],nr,col),UP=(a0,a1,d0,d1,y0,y1,col,s)=>quad4(P,[V(a0,d0,y0),V(a1,d0,y1),V(a1,d1,y1),V(a0,d1,y0)],[0,s||1,0],col);
  for(const[a0,a1]of[[0,A1],[A1,A2],[A2,L]]){SQ(a0,a1,0,-1,-1,Y(a0),Y(a1),bk);SQ(a0,a1,-.06,Y(a0)-.02,Y(a1)-.02,Y(a0)+.2,Y(a1)+.2,wh);UP(a0,a1,-.06,D,Y(a0)+.2,Y(a1)+.2,wh);
    /* 40.2판: 앞벽의 뒷면과 지붕 밑면(운동장 쪽에서 보면 비어 있었다) */quad4(P,[V(a0,.25,-1),V(a1,.25,-1),V(a1,.25,Y(a1)),V(a0,.25,Y(a0))],[-nr[0],0,-nr[2]],b2);UP(a0,a1,0,D,Y(a0)+.18,Y(a1)+.18,b2,-1);
    SQ(a0,a1,1.6,Y(a0)+.2,Y(a1)+.2,Y(a0)+1.5,Y(a1)+1.5,dk);}
  F.box(A1+2,L*.93,D-.4,D,0,6.5,b2);F.box(0,.3,0,D,-1,h0,bk);F.box(L-.3,L,0,D,-1,h1,bk);F.box(A1+1.9,L*.93+.1,D-.5,D,6.5,6.68,wh);
  /* 무지개색 띠 */
  const R=[[0,A1*.4,'#3c5fb8'],[A1*.4,A1*.72,'#f0c630'],[A1*.72,A1,'#7cc04a'],[A1,A1+(A2-A1)*.33,'#e2664a'],[A1+(A2-A1)*.33,A1+(A2-A1)*.66,'#a47cc0'],[A1+(A2-A1)*.66,A2,'#3c5fb8'],[A2,A2+(L-A2)*.25,'#f0c630'],[A2+(L-A2)*.25,A2+(L-A2)*.5,'#7cc04a'],[A2+(L-A2)*.5,A2+(L-A2)*.75,'#e2664a'],[A2+(L-A2)*.75,L*.96,'#a47cc0']];
  for(const[a0,a1,c]of R){const cc=C(c),y0=Y(a0)+1.5,y1=Y(a1)+1.5;SQ(a0,a1,-.12,y0,y1,y0+.75,y1+.75,cc);UP(a0,a1,-.12,1.8,y0+.75,y1+.75,cc);UP(a0,a1,-.12,1.8,y0,y1,dk,-1);}
  /* 오른쪽 끝의 가로 색 띠와 왼쪽 작은 창 */
  ['#e2664a','#7cc04a','#f0c630','#4a55a8'].forEach((c,i)=>F.box(L-1.2,L+2.2,-.3,.1,2.75-i*.75,3.4-i*.75,C(c)));F.box(4.6,7.6,-.08,0,2.6,4,C('#e8ebed'));F.quad('glassw','S',4.7,6.4,-.1,2.7,3.9,[205,215,228],2,1);
  return true;}

function sindongM(b,G,A){const K=schoolKit(b,G,A),{C,win,pan,rows,near,P,H}=K,bk=C('#e2a688'),wh=C('#f3f3f1'),gd=C('#c9a03e'),gy=C('#b9c0ca'),cap=C('#d4c8b8'),dk=C('#4a4d55'),rd='#d2364a',bl='#6b82b4';
  prism(P,K.pts,0,H,bk,{noTop:1});K.roof(H,cap,C('#a9adb0'));
  const S=near(-686.5,856.6),W=near(-727.9,843.2),fh=3.8,ly=f=>1+f*fh;
  for(const e of K.E){const F=e.F,L=e.L;if(L<4)continue;
    if(e===S){const m=L*.565,g1=L*.618,s=m/47.8,X=v=>v*s;
      /* 왼쪽 동: 황금색 틀(1층과 2층 사이의 가로 띠, 세로 띠 넷, 오른쪽 큰 틀) */
      const wz=(a0,a1,y0,y1)=>pan(F,X(a0),X(a1),y0,y1,.08,wh);wz(1.4,6.4,4.3,H);wz(10.7,20.4,4.3,H);wz(25.2,47.2,4.3,H-1.9);
      const B=(a0,a1,y0,y1)=>pan(F,X(a0),X(a1),y0,y1,.34,gd);B(0,47.8,3.2,4.3);B(0,1.4,4.3,H+.4);B(10,10.8,4.3,H+.4);B(20.3,21.1,4.3,H+.4);B(24.4,25.3,4.3,H+.4);B(47,47.8,4.3,H+.4);B(25.3,47,H-1.9,H+.4);
      for(const[a0,a1]of[[6.5,10],[21.2,24.4]]){F.box(X(a0),X(a1),-.1,.02,H-1.5,H-.3,dk);for(let y=H-1.4;y<H-.35;y+=.26)F.box(X(a0),X(a1),-.16,0,y,y+.08,gy);}
      const cols=[[2,5.7],[6.7,9.8],[11.4,14.9],[15.9,19.4],[21.4,24.2],[25.9,29.2],[30.2,33.6],[34.6,38],[39,42.4],[43.4,46.6]];
      cols.forEach(([a0,a1],i)=>{for(let f=0;f<4;f++){const w=i!==1&&i!==4,k=f&&w?.08:0;win(F,X(a0),X(a1),ly(f),ly(f)+1.75,k,4);if(f&&w)pan(F,X(a0)-.1,X(a1)+.1,ly(f)-1,ly(f)-.1,.12,bk);}});
      /* 창 사이의 색 판: 이름 밑은 파랑·빨강, 큰 틀 안 3층은 파랑·빨강·빨강·파랑, 나머지는 회색 */
      const z=(a0,a1,f,c)=>pan(F,X(a0),X(a1),ly(f)-1,ly(f)+1.85,.16,c);z(15.05,15.75,3,bl);z(15.05,15.75,2,rd);z(15.05,15.75,1,gy);[29.35,33.75,38.15,42.55].forEach((a,i)=>{z(a,a+.75,2,[bl,rd,rd,bl][i]);z(a,a+.75,3,gy);z(a,a+.75,1,gy);});
      F.text('화성신동중학교','S',X(15.6),-.12,H-1.5,X(8.8),1.7,'#4b4f5c','#f3f3f1');
      /* 가운데 유리 계단실 */
      const tl=C('#2f9b95');F.box(m,g1,-.02,.1,0,H-1.4,C('#2a3038'));F.quad('glassw','S',m+.1,g1-.1,-.06,0,H-1.4,[150,190,205],3,8);for(let f=1;f<=4;f++)F.box(m,g1,-.14,0,fh*f-.55,fh*f+.45,tl);for(const a of[m+(g1-m)/3,m+(g1-m)*2/3])F.box(a-.06,a+.06,-.2,0,0,H-1.4,C('#d7dde0'));F.box(m-.1,g1+.1,-.1,.1,H-1.4,H+.4,gy);K.door(F,(m+g1)/2,'#d9dee2');
      /* 오른쪽 동: 기둥 위에 뜬 흰 상자 */
      const k=2.4,T=C('#e6eaee'),r0=g1,r1=L+.12,R=v=>r0+(r1-r0)*v;F.box(r0,r1,-k,.02,fh+.15,H+.4,wh);F.box(r0-.05,r0,-k,0,fh+.15,H+.42,C('#9fb0bd'));pan(F,r0,R(.62),H-1.3,H+.45,k+.05,T);pan(F,R(.79),r1,H-1.3,H+.45,k+.05,T);
      F.box(r0,r1,-.06,0,0,fh,C('#a9705c'));F.box(r0+.4,r1-.4,-.1,0,.3,fh-.5,C('#2b3038'));F.quad('glassw','S',r0+.5,r1-.5,-.14,.35,fh-.55,[110,125,140],14,1);for(let i=0;i<=5;i++){const a=r0+.5+(r1-r0-1.3)*i/5;F.box(a-.35,a+.35,-k+.1,-k+.8,-.6,fh+.15,wh);}
      pan(F,R(.62),R(.79),fh+.9,H-.9,k+.07,bk);F.box(R(.62),R(.79),-k-.1,-k,H-.9,H+.2,dk);
      const wc=[[.055,.185,4],[.235,.285,2],[.335,.385,2],[.44,.565,4],[.64,.69,2],[.73,.775,2],[.83,.945,4]];for(let f=1;f<4;f++)wc.forEach(([u,v,c],i)=>{const kk=i===4||i===5?k+.07:k;win(F,R(u),R(v),ly(f)+.15,ly(f)+1.85,kk,c);if(i!==4&&i!==5)pan(F,R(u)-.1,R(v)+.1,ly(f)-.75,ly(f)+.03,k+.06,bk);});
      const zz=(u,f,c)=>pan(F,R(u),R(u)+.6,ly(f)-.75,ly(f)+1.95,k+.12,c);zz(.2,3,rd);zz(.573,3,bl);zz(.2,1,bl);zz(.4,1,rd);zz(.2,2,gy);zz(.4,2,gy);for(const f of[1,2,3]){pan(F,R(.965),r1,ly(f)-.4,ly(f)+1.4,k+.1,gd);pan(F,R(.6),R(.618),ly(f)-.6,ly(f)+1.2,k+.1,gd);pan(F,R(.79),R(.806),ly(f)-1.6,ly(f)+.2,k+.1,gd);pan(F,r0,r0+.6,ly(f)-.9,ly(f)+.5,k+.1,gd);}pan(F,R(.965),r1,fh+.2,ly(1)-.5,k+.11,rd);}
    else if(e===W){/* 서쪽 끝 벽: 황금색 틀 안의 흰 벽 */pan(F,2,L-2.2,3.8,H-.8,.08,wh);pan(F,2,L-2.2,H-.8,H+.4,.3,gd);pan(F,2,3,3.2,H-.8,.3,gd);pan(F,L-3.2,L-2.2,3.2,H-.8,.3,gd);pan(F,2,L-2.2,3.2,4.1,.3,gd);rows(F,4,L-4.2,{bay:5,ww:2,fh,fl:[1,2,3],k:.08});rows(F,3,L-3,{bay:5,fh,fl:[0]});}
    else{const t=L>30;if(t){pan(F,L*.1,L*.45,4.2,H-.4,.08,wh);pan(F,L*.6,L*.95,4.2,H-.4,.08,wh);for(const u of[.09,.45,.59,.95])pan(F,L*u,L*u+.8,3.4,H+.4,.3,gd);}pan(F,0,L,3.3,4.1,.2,gd);rows(F,.5,L-.5,{fh,k:t?.08:0,ww:2.4,skip:(i,f)=>false});}}
  /* 옥상 계단실 */
  {const F=S.F;F.box(S.L*.36,S.L*.36+9,7,13,H,H+2.6,cap);F.box(S.L*.78,S.L*.78+7,9,15,H,H+3,wh);}
  return true;}

/* ---------- 39.3판: 신리천 공원 참여형 어린이놀이터의 화장실 ----------
   선생님이 주신 사진 1장. 본 것: 낮고 긴 1층 건물, 흰 테두리의 납작한 지붕. 가운데는 회색 골판 벽이 앞으로 나와 있고 'Toilet' 검은 글자, 양쪽은 밝은 콘크리트 판 벽에 갈색 나뭇가지 그림과 흰 사람 그림,
   왼쪽 끝에 '샤워장 SHOWER' 글자와 청록 문 둘, 오른쪽 끝에 갈색 나무 판. 크기(15m x 5.5m), 높이(3.3m)는 어림 */
function toilet(b,G,A){const o=b.o||{},F=frontFrame(b,G,A,o.front||[0,1]);if(!F)return false;const C=A.C,L=F.L,Dp=F.Dp,H=b.h,cc=C('#b9b3a7'),br=C('#6b4a35'),mt=C('#9a9da1'),wh=C('#f1f0ec'),tl=C('#3f8f8a'),m0=L*.42,m1=L*.72,yt=H-.35;
  F.box(0,L,.5,Dp,0,yt,cc);F.box(m0,m1,-.5,.5,0,yt,mt);for(let a=m0+.15;a<m1;a+=.3)F.box(a,a+.06,-.54,-.5,0,yt,C('#85888c'));F.box(-.4,L+.4,-.9,Dp+.3,yt,H,wh);F.box(-.3,L+.3,-.8,Dp+.2,H,H+.05,C('#8d8f92'));
  F.text('Toilet','S',m0+1.7,-.57,yt-.6,2.6,.75,'#16181b','#9a9da1','Arial,Helvetica,sans-serif');F.text('샤워장 SHOWER','S',2.2,.43,yt-.45,3.2,.42,'#2a2c30','#b9b3a7');for(const a of[1.1,2.6])F.box(a,a+1.1,.42,.5,0,2.2,tl);
  const man=(q,x,y,hh,w)=>{q.fillStyle='#f4f3ee';q.beginPath();q.arc(x,y,hh*.13,0,7);q.fill();if(w){q.beginPath();q.moveTo(x,y+hh*.16);q.lineTo(x+hh*.26,y+hh*.72);q.lineTo(x-hh*.26,y+hh*.72);q.fill();q.fillRect(x-hh*.1,y+hh*.7,hh*.07,hh*.28);q.fillRect(x+hh*.03,y+hh*.7,hh*.07,hh*.28);}else{q.fillRect(x-hh*.16,y+hh*.16,hh*.32,hh*.45);q.fillRect(x-hh*.13,y+hh*.6,hh*.1,hh*.38);q.fillRect(x+hh*.03,y+hh*.6,hh*.1,hh*.38);}},
    twig=(q,w,h,x0)=>{q.strokeStyle='#6b4a35';q.lineCap='round';q.lineWidth=h*.07;q.beginPath();q.moveTo(x0,h);q.lineTo(x0+w*.06,h*.05);q.stroke();q.lineWidth=h*.045;for(const[a,c,d]of[[.75,.14,.42],[.55,-.12,.28],[.35,.16,.1]]){q.beginPath();q.moveTo(x0+w*.06*(1-a),h*a);q.lineTo(x0+w*c,h*d);q.stroke();}};
  F.pattern('S',4.3,m0-.05,.5,0,yt,(q,w,h)=>{q.fillStyle='#b9b3a7';q.fillRect(0,0,w,h);q.fillStyle='#6b4a35';q.fillRect(w*.42,0,w*.18,h);man(q,w*.2,h*.2,h*.62,1);twig(q,w,h,w*.78);man(q,w*.68,h*.2,h*.62,0);},512,256);
  F.pattern('S',m1+.05,L-1.2,.5,0,yt,(q,w,h)=>{q.fillStyle='#b9b3a7';q.fillRect(0,0,w,h);twig(q,w,h,w*.3);man(q,w*.78,h*.2,h*.62,1);},512,256);F.box(L-1.2,L,.44,.5,0,yt,br);
  return true;}
/* 39.4판(선생님이 주신 하늘 사진 화면: 농구장 옆의 흰 지붕 '게이트볼장'): 낮은 벽 위에 기둥과 밝은 판 벽, 가운데가 조금 높은 흰 지붕. 옆모습은 보지 못해 어림 */
function hall(b,G,A){const o=b.o||{},F=frontFrame(b,G,A,o.front||[0,1]);if(!F)return false;const C=A.C,L=F.L,Dp=F.Dp,H=b.h,wh=C('#f3f3f0'),gy=C('#c5c8cc'),dk=C('#8b9197'),yt=H-1.5;
  F.box(0,L,0,Dp,0,1.1,gy);F.box(.25,L-.25,.25,Dp-.25,1.1,yt,C('#e4e7ea'));
  for(let i=0;i<=6;i++){const a=L*i/6;for(const d of[.02,Dp-.32])F.box(Math.max(0,a-.15),Math.min(L,a+.15),d,d+.3,1.1,yt,dk);}
  for(let i=0;i<=6;i++){const d=Dp*i/6;for(const a of[.02,L-.32])F.box(a,a+.3,Math.max(0,d-.15),Math.min(Dp,d+.15),1.1,yt,dk);}
  F.box(L/2-1.4,L/2+1.4,-.06,.25,0,2.4,C('#59636b'));
  F.box(-.7,L+.7,-.7,Dp+.7,yt,yt+.45,wh);F.box(L*.12,L*.88,-.7,Dp+.7,yt+.45,yt+.95,wh);F.box(L*.3,L*.7,-.7,Dp+.7,yt+.95,H,wh);return true;}
/* 39.4판(선생님이 주신 하늘 사진 화면: 테니스장 옆의 작은 건물 둘): 베이지 벽의 낮은 집, 조금 튀어나온 납작 지붕. 쓰임새는 확인하지 못함 */
function hut(b,G,A){const o=b.o||{},F=frontFrame(b,G,A,o.front||[0,1]);if(!F)return false;const C=A.C,L=F.L,Dp=F.Dp,H=b.h;
  F.box(0,L,0,Dp,0,H-.3,C('#d8cdb8'));F.box(-.45,L+.45,-.45,Dp+.45,H-.3,H,C('#8b9096'));F.box(L*.2,L*.2+1,-.05,0,0,2.1,C('#5a646c'));F.glass('S',L*.5,L*.5+2,0,1,2.1,1,1.1);return true;}
/* 39.5판: 동탄목동이음터(선생님이 주신 건물 사진과 로드뷰 화면을 눈으로만 보고 만든 것).
   a = 큰길(서쪽) 앞면을 따라 북쪽에서 남쪽으로, d = 동쪽 안으로. 북쪽 18m 는 깊이 전체(약 31m), 나머지는 약 21m.
   본 것: 큰길 면의 유리벽·엇갈린 좁은 창·맨 위 띠와 이름, 북쪽 면의 액자 같은 큰 유리·왼쪽 짙은 판·이름, 옥상의 갈색 덩어리, 초등학교와 잇는 다리. 동쪽·남쪽 면과 치수는 어림 */
function ieumteo(b,G,A){const o=b.o||{},F=frontFrame(b,G,A,o.front);if(!F)return false;const C=A.C,L=F.L,D=F.Dp,Ds=Math.min(21,D),Ln=18.4,H=b.h,wh=C('#d3d6d8'),pn=C('#dfe1e2'),dk=C('#767b82'),mid=C('#a4a9ae'),ft=C('#5c6167'),tint=[150,196,206],fr=C('#e9ebec'),T=H-2.9;
  F.box(0,L,0,Ds,0,H-.4,wh);F.box(0,Ln,Ds-.2,D-1,0,H-.4,mid);F.box(0,L,.2,Ds,H-.4,H-.1,C('#e4e6e6'));F.box(.2,Ln,Ds-.2,D-1.2,H-.4,H-.1,C('#eceeee'));
  /* 맨 위 판 띠와 옥상 턱 */
  F.box(-.5,L+.1,-.35,.25,T,H+.7,pn);F.box(L-.25,L+.1,0,Ds,T,H+.7,pn);F.box(Ln,L,Ds-.25,Ds+.1,H-.4,H+.5,mid);F.box(-.1,Ln,D-1.3,D-.9,H-.4,H+.5,mid);
  /* 큰길 면: 북쪽 유리벽 */
  F.glass('S',2.2,25,0,6.4,T,1.55,1.5,tint);for(let a=2.2;a<=25.01;a+=4.56)F.box(a-.07,a+.07,-.16,0,6.4,T,fr);for(const y of[6.4,9.8,13.6])F.box(2.2,25,-.14,0,y-.12,y+.12,fr);F.box(0,2.2,-.2,0,0,T,pn);
  /* 좁고 긴 창과 짙은 판이 층마다 엇갈린 벽 */
  const fl=[[6.6,9.2],[10.4,13],[14.2,T-.5]];for(let j=0;j<3;j++){const[y0,y1]=fl[j];F.box(25,L,-.1,0,y1+.3,y1+.46,mid);for(let i=0,a=26.4+(j%2)*1.7;a<L-2.6;i++,a+=3.5){const s=(i+j)%3;F.win('S',a,a+.85,0,y0,y1,fr,.12);if(s===0)F.slab('S',a+.95,a+1.9,0,y0,y1,.09,dk);else if(s===1)F.win('S',a+1.05,a+1.9,0,y0,y1,fr,.12);else F.slab('S',a-1,a-.12,0,y0,y1,.09,dk);}}
  /* 아래층: 짙은 받침 벽과 낮은 창 */
  F.slab('S',2.2,L,0,0,5.6,.12,ft);for(let a=4;a<L-4;a+=5.2)F.glass('S',a,a+3.6,-.12,1.1,4.3,1.2,3.2,[170,195,205]);F.box(2.2,L,-.24,0,5.4,5.75,pn);
  /* 북쪽 면: 왼쪽(동쪽)의 짙은 판과 모퉁이 유리, 오른쪽의 액자 */
  const Dn=D-1,fe=Dn-7.4;F.box(-.12,0,fe,Dn,4.4,H+.5,dk);F.glass('W',Dn-3,Dn-.1,-.22,6,T-1,1,1.25,tint);F.glass('N',.2,3,Dn+.1,6,T-1,1,1.25,tint);
  F.box(-.9,0,-.35,fe,T-.3,H+.7,pn);F.box(-.9,0,-.35,8.2,4.6,T,pn);F.box(-.9,0,fe-1.6,fe,4.6,T,pn);F.box(-.9,0,8.2,fe-1.6,4.6,5.8,pn);
  F.glass('W',8.2,fe-1.6,-.1,5.8,T-.3,1.25,1.3,tint);for(let d=8.2;d<=fe-1.5;d+=(fe-9.8)/4)F.box(-.2,-.05,d-.05,d+.05,5.8,T-.3,mid);
  /* 북쪽 아래: 움푹 들어간 들머리와 기둥 */
  F.box(-.1,0,0,Dn,0,4.6,ft);F.glass('W',9,fe-2,-.1,.1,3.7,1.4,3.6,[175,200,208]);for(const d of[.5,8,fe-1,Dn-.5])F.box(-.85,-.25,d-.3,d+.3,0,4.6,C('#d8d3c6'));F.box(-2.4,-.1,9.4,fe-2.4,3.8,4.05,C('#8e949a'));
  /* 동쪽과 남쪽 면(사진 없음, 어림) */
  F.rows('N',Ln+1.5,L-1.5,Ds,[[1.2,3.8],[6.4,8.8],[10.4,12.8],[14.4,16.8]],4.4,2.4,fr);F.rows('N',4,Ln-1.5,Dn,[[1.2,3.8],[6.4,8.8]],4.4,2.4,fr);F.rows('E',1.5,Ds-1.5,L,[[1.2,3.8],[6.4,8.8],[10.4,12.8],[14.4,16.8]],4.4,2.4,fr);
  /* 옥상의 갈색 덩어리와 설비 */
  F.box(Ln+4,Ln+17,5,15,H-.1,H+3,C('#7a5138'));F.box(Ln+3.7,Ln+17.3,4.7,15.3,H+3,H+3.25,C('#5f3f2c'));F.box(Ln+22,Ln+27,7,12,H-.1,H+1.6,C('#9aa0a5'));
  /* 이름: 큰길 면 북쪽 위, 북쪽 면 오른쪽 위 */
  F.text('동탄목동이음터','S',7.6,-.35,H-1.05,11,1.5,'#3b4148','#dfe1e2');F.text('동탄목동이음터','W',5,-.9,H-1.05,8.6,1.2,'#3b4148','#dfe1e2');
  /* 초등학교와 잇는 다리(밑으로 지나갈 수 있다) */
  if(o.bridge){const[p,q]=o.bridge,l=Math.hypot(q[0]-p[0],q[1]-p[1]),y=-Math.atan2(q[1]-p[1],q[0]-p[0]),mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2,P=F.P;P.box(mx,4.6,mz,l,.5,4.6,pn,y);P.box(mx,8,mz,l,.5,4.6,pn,y);P.box(mx,5.1,mz,l,2.9,4,C('#7f9fb0'),y);
    for(let i=0;i<=5;i++){const t=i/5;P.box(p[0]+(q[0]-p[0])*t,5.1,p[1]+(q[1]-p[1])*t,.22,2.9,4.3,fr,y);}P.box(mx,0,mz,.7,4.6,.7,C('#c9ccce'),y);}
  return true;}
/* ---------- 39.5판: 목동 네거리 둘레의 큰 상가 빌딩 아홉 채(위층 벽면) ----------
   선생님이 주신 건물 사진과 로드뷰 화면(눈으로만 보고 저장소에 넣지 않음), 말씀("다이소 왼쪽 빌딩 모습도 좀 수정해줘." "여기 두 빌딩도 수정해주고" "우성스타시티 AB 건물도 수정해줘" "여기 상가도 수정" "여기 건물도 수정" 두 번).
   본 것: 아홉 채 모두 7층. 층마다 색이 다른 긴 간판 판이 유리 띠 위에 붙어 있다.
     corner(다이소 북쪽 옆) 베이지 회색 판 벽, 네거리 모퉁이 쪽 절반이 한 층쯤 더 높고 맨 위가 청록 유리. busw(그 동쪽) 흰 테두리, 가운데 두 층 높이의 큰 남색 판, 노란 줄, 주황 띠, 아래 서쪽은 짙은 회색 벽.
     buse(그 동쪽) 진회색 판 벽, 왼쪽에 네 층 높이 파란 유리벽, 오른쪽에 층마다 띠창. starb·stara(우성스타시티 B·A) 청록 유리벽과 흰 층 띠, 맨 위 은백색 판 띠에 건물 이름, 아래 짙은 갈색 벽.
     pent(정류장 건너편 서쪽) 흰 판 벽, 맨 위 유리 난간. curve(그 동쪽) 앞면이 안으로 굽고 가운데 두 층 높이 남색 판과 노란 줄. park1(신리천로1길 모퉁이) 은백색 판과 청록 유리, 비스듬한 모퉁이. park2(그 북쪽) 노란 테두리의 큰 남색 판.
   어림: 층 높이(4m), 나눈 비율, 색 값, 사진에 없는 면(GEN). 간판 판에는 글자를 쓰지 않았다(가게·학원·병원 이름은 옮기지 않음. 건물 이름은 선생님이 넣으라고 하신 우성스타시티A·B만).
   1층 가게와 옥상은 상가 그리기(js/world.js 의 comm)를 그대로 쓰고, 여기서는 1층 위(s)부터 옥상(h)까지의 벽면만 붙인다.
   면 값 n 바깥 방향, min 벽의 가장 짧은 길이(굽은 앞면은 여러 벽을 이어 한 면으로 본다), r 칸 목록: [왼쪽, 오른쪽(면 폭의 비율, 밖에서 볼 때), 아래 높이, 위 높이, 종류, 색]
   종류 g 유리, d 둥근 무늬, p 얇은 벽판, s 간판 판(안쪽에 가는 테두리), l 앞으로 나온 띠, f 테두리 줄만, b 앞으로 내민 세로 간판, a 색 차양(아래 높이는 앞 끝, 위 높이는 벽 쪽), c 발코니(난간 판과 어두운 안쪽) */
const TQ=[128,176,184],BQ=[96,140,196],TG=[150,205,205],LN=(c,a=0,b=1)=>[24,20,16,12].map(y=>[a,b,y,y+.32,'l',c]),
  GEN=(base,w)=>[[.02,.98,24.7,27.2,'g'],[.02,.98,20.7,23.2,'g'],[.02,.98,16.7,19.2,'g'],[.02,.98,12.7,15.2,'g'],[.02,.98,8.7,11.2,'g'],[0,1,4.5,8.2,'p',base],[.04,.96,4.9,7.3,'g'],[.08,.3,25.1,26.9,'s','#e9ebea'],[.55,.8,21,22.9,'s',w||'#2f5f96'],[.12,.4,17,18.9,'s','#d8c04a'],[.6,.9,12.9,15,'s','#eceeec'],[.1,.34,8.9,10.9,'s','#7a3344'],[.5,.78,5.1,7.1,'s','#26303c']];
/* 40판: 안쪽 길 쪽에서 되풀이되는 모습. BACK 뒤로 물러난 위층(회색 판 벽, 긴 청록 창, 베이지 난간 발코니. q=1 이면 발코니 없이 작은 색 판), TOWER 모퉁이의 흰 테 기둥꼴(층마다 색 판), POD 앞으로 나온 2층(갈색 돌과 청록 유리 띠),
   WN 창 여러 개, STK 층마다 색 판을 세로로 쌓은 줄, SQ 모래색 돌 벽의 네모 창 */
const WN=(a,b,y0,y1,n,f)=>Array.from({length:n},(_,i)=>{const u=(b-a)/n,c=a+(i+.5)*u;return[c-u*f/2,c+u*f/2,y0,y1,'g'];}),
  STK=(a,b,cs)=>cs.map((c,i)=>[a,b,8.8+i*4,11.5+i*4,'s',c]),
  BACK=(a,b,q)=>{const m=t=>a+(b-a)*t,F5=[9.4,13.2,17,20.8,24.6];return[[a,b,4.5,29.4,'p','#a7a6a6'],...F5.flatMap((y,i)=>q?[[m(.06),m(.3),y+.3,y+1.9,'g'],[m(.7),m(.92),y+.3,y+1.9,'g'],[m(i%2?.36:.42),m(i%2?.6:.64),y+.2,y+1.7,'s',['#31407a','#e9d04a','#eef0f0','#2f7fb0','#b4573a'][i]]]:[[m(.02),m(.32),y-.4,y+.65,'c','#d9d2bf'],[m(.38),m(.6),y+.2,y+1.9,'g'],[m(.66),m(.93),y+.2,y+1.9,'g']])];},
  TOWER=(a,b,cs)=>{const w=(b-a)*.06;return[[a,b,4.3,29.45,'p','#f1f2f1'],[a+w,b-w,4.9,7.7,'g'],[a,b,7.8,8.6,'l','#6b5f57'],...cs.map((c,i)=>[a+w,b-w,8.95+i*4.05,11.9+i*4.05,'s',c])];},
  POD=[[0,1,4.3,8.95,'p','#6b5f57'],[.01,.99,4.7,7.7,'g']],
  SQ=[...[13,17,21,25].flatMap(y=>WN(.04,.96,y,y+2.2,5,.62)),[.03,.97,12.1,12.9,'s','#eceeec'],...WN(.04,.96,8.8,11.6,5,.74),[0,1,4.3,7.6,'p','#2c2b2e'],[.04,.96,4.7,7.2,'g'],[.02,.3,3,4.2,'s','#e6b93a'],[.32,.62,3,4.2,'s','#232022'],[.64,.98,3,4.2,'s','#26345c'],[.02,.3,2.35,2.95,'a','#e6b93a'],[.64,.98,2.35,2.95,'a','#c1322d']];
/* 40.1판 mart 의 되풀이: MGRID 층마다 짙은 유리와 흰 격자 줄(n 칸), MPANEL 2층 회색 돌 띠와 칸마다 흰 그림판(bl 에 든 칸에는 파란 동그라미 무늬) */
const MGRID=n=>[...[8.6,12.6,16.6,20.6,24.6].map(y=>[.002,.998,y+.1,y+3.95,'g']),...[8.6,12.6,16.6,20.6,24.6,28.45].map(y=>[0,1,y-.08,y+.1,'l','#e6e9ec']),...Array.from({length:n+1},(_,i)=>{const c=Math.min(1-.05/n,Math.max(.05/n,i/n)),h=.016/n;return[c-h,c+h,8.7,28.4,'l','#e6e9ec'];})],
  MPANEL=(n,bl)=>[[0,1,4.5,8.5,'p','#55565a'],[0,1,4.22,4.42,'b','#b8322c'],...Array.from({length:n},(_,i)=>[(i+.07)/n,(i+.93)/n,5.1,7.9,'s','#f1f3f5']),...bl.flatMap(i=>[[(i+.14)/n,(i+.42)/n,5.35,7.65,'d','#2f62b8'],[(i+.46)/n,(i+.62)/n,5.6,6.9,'d','#a9c8ea']])];
const WE=[.97,.24],MALLS={
  /* 40.1판(선생님 말씀 "여기 상가 모습" + 게임 화면 1장·하늘 사진 2장, 눈으로만 봄): 동탄3지구대 쪽 길 건너의 긴 상가 빌딩. 본 것: 7층, 짙은 남색 유리와 흰 격자 줄, 맨 위층의 긴 노란 간판 줄, 4층의 노랑·초록 간판,
     5층의 흰 띠 간판, 2층 회색 돌 띠와 칸마다 흰 그림판, 1층 위 붉은 줄, 깎인 모퉁이에 층마다 쌓인 색 간판과 붉은 들머리. 어림: 칸 수(8), 층 높이, 보이지 않는 북쪽·동쪽 면. 간판 글자·전화번호·가게 이름은 옮기지 않았다 */
  mart:{wall:'#4c5058',tint:[74,98,136],faces:{
    S:{n:[-.22,.97],min:20,r:[...MGRID(8),...MPANEL(8,[0,1,3,5,6]),
      [.008,.118,24.95,28.1,'s','#f0cd1e'],[.132,.243,27.1,28.1,'s','#b8322c'],[.257,.5,24.95,28.1,'s','#f0cd1e'],[.507,.745,24.95,28.1,'s','#f0cd1e'],[.757,.992,24.95,28.1,'s','#f0cd1e'],
      [.26,.45,23.6,24.35,'s','#22252b'],[.12,.49,19.5,20.35,'s','#eef0f1'],[.008,.49,16.95,17.95,'s','#eef0f1'],[.632,.742,17.1,20,'s','#c1362f'],
      [.008,.036,12.95,16.3,'s','#f0cd1e'],[.257,.368,12.95,16.3,'s','#f0cd1e'],[.382,.493,12.95,16.3,'s','#f0cd1e'],[.507,.618,12.95,16.3,'s','#2f9c5c'],[.632,.743,12.95,16.3,'s','#2f9c5c'],
      [.008,.1,8.95,12.3,'s','#3a2f58'],[.257,.36,11.75,12.35,'s','#eef0f1'],[.507,.6,11.75,12.35,'s','#22252b']]},
    C:{n:[-.84,.54],min:5,r:[...MGRID(1),[0,1,4.5,8.6,'p','#55565a'],[.04,.96,24.95,28.1,'s','#eef0f1'],[.04,.96,20.95,24.2,'s','#eef3f4'],[.3,.7,21.4,23.8,'d','#58b4c8'],[.04,.96,18.7,20.2,'s','#eef0f1'],[.04,.96,16.9,18.3,'s','#eef0f1'],[.04,.96,12.95,16.3,'s','#f0cd1e'],[.04,.96,8.95,12.3,'s','#3a2f58'],
      [.1,.9,7.5,8.35,'s','#22252b'],[.06,.94,5,7.2,'s','#f1f3f5'],[.2,.45,5.2,7,'d','#2f62b8'],[.5,.8,5.4,6.8,'d','#9cc0e8'],[0,1,4.22,4.44,'b','#b8322c'],[.03,.97,3.05,4.15,'s','#c42a2e'],[.03,.13,0,3.05,'l','#c42a2e'],[.87,.97,0,3.05,'l','#c42a2e']]},
    W:{n:[-.97,-.23],min:20,r:[...MGRID(5),...MPANEL(5,[0,2,4]),[.61,.795,24.95,28.1,'s','#eef0f1'],[.81,.992,24.95,28.1,'s','#c1362f'],[.81,.992,20.95,24.2,'s','#eef3f4'],[.61,.992,16.95,17.95,'s','#eef0f1'],[.41,.592,12.95,16.3,'s','#f0cd1e'],[.81,.992,8.95,12.3,'s','#eadfe8'],[.61,.79,3.1,4.1,'s','#2c7a4a']]},
    N:{n:[.23,-.97],min:20,r:[...MGRID(8),...MPANEL(8,[2,5]),[.257,.49,24.95,28.1,'s','#f0cd1e'],[.632,.74,16.95,17.95,'s','#eef0f1'],[.132,.243,12.95,16.3,'s','#eef0f1'],[.757,.868,12.95,16.3,'s','#2f9c5c']]},
    E:{n:[.97,.23],min:20,r:[...MGRID(5),...MPANEL(5,[1,3]),[.21,.592,24.95,28.1,'s','#f0cd1e'],[.61,.79,16.95,17.95,'s','#eef0f1'],[.41,.592,12.95,16.3,'s','#3a5f98']]}}},
  corner:{wall:'#b9b1a6',tint:TQ,crown:{n:.47,w:.47,top:32.2},faces:{
    N:{n:[.24,-.97],min:20,r:[[.03,.455,24.5,27.5,'s','#31308a'],[.03,.42,20.7,23,'s','#1f2c66'],[.03,.47,16.9,19.3,'s','#e0c44c'],[.03,.43,12.9,15.7,'g'],[.03,.44,11,11.9,'p','#3a3428'],[.03,.44,8.5,10.9,'s','#4f9db5'],[.005,.45,4.6,8.1,'s','#1d2340'],
       [.49,.87,24.5,27.6,'s','#2d2a4a'],[.885,.995,24.5,27.6,'s','#f1dfe6'],[.44,.995,23.25,24.3,'p','#8a1f33'],[.44,.995,20.7,23.1,'s','#eceeec'],[.5,.995,16.8,19.3,'s','#e0c44c'],[.5,.995,19.5,20.5,'g'],[.45,.995,12.6,16.1,'s','#1f3fae'],[.45,.72,16.15,16.7,'p','#c1322d'],[.46,.86,8.7,11.8,'s','#2f6aa0'],[.875,.99,8.6,11.8,'g'],
       [.46,.995,4.5,8.3,'p','#2c2a30'],[.475,.6,4.9,7.9,'g'],[.63,.975,4.9,7.7,'s','#4b2a86']]},
    C:{n:[-.47,-.88],min:5,r:[[.02,.98,24.6,27.7,'s','#c2387a'],[0,1,23.25,24.3,'p','#8a1f33'],[.02,.98,20.7,23.1,'s','#eceeec'],[.02,.98,18.3,20.2,'g'],[.02,.98,16.5,18.1,'s','#e0c44c'],[0,1,12.6,16.1,'s','#1f3fae'],[.02,.98,10.6,12.2,'p','#2a2740'],[.02,.98,8.5,10.5,'g'],[0,1,4.5,8.3,'p','#2c2a30'],[.05,.95,4.9,7.7,'s','#3d2a78']]},
    W:{n:[-.98,-.21],min:20,r:[[.005,.17,24.6,27.7,'s','#f1dfe6'],[.2,.31,24.8,27.6,'g'],[.33,.79,24.6,27.6,'s','#b3242f'],[.8,.97,24.6,27.6,'s','#eceeec'],[0,.2,23.25,24.3,'p','#8a1f33'],[.01,.2,20.7,23.1,'s','#eceeec'],[.22,.46,20.6,23.6,'g'],[.52,.62,20.7,23,'g'],[.63,.735,20.8,22.9,'s','#d9d36a'],[.745,.96,20.8,22.9,'s','#f0f1f0'],[.01,.47,16.7,19.4,'s','#e0c44c'],[.01,.47,19.6,20.5,'g'],[.51,.97,16.8,19.2,'s','#e6e0a0'],
       [0,.62,12.6,16.1,'s','#1f3fae'],[.625,.8,12.6,16.1,'s','#c1322d'],[.805,.975,12.6,16.1,'s','#1f3fae'],[.01,.26,8.6,12,'g'],[.28,.985,8.7,11.9,'s','#3b6a7c'],[0,.498,4.5,8.3,'p','#2c2a30'],[.03,.47,4.9,7.7,'s','#4b2a86'],[.5,1,4.5,8.3,'p','#37383c'],[.53,.97,4.8,6.7,'g'],[.53,.75,7,8,'s','#eceeec'],[.78,.97,7,8,'s','#d8cfc0']]},
    E:{n:WE,min:20,r:[[.03,.6,24.9,27,'g'],[.63,.97,24.6,27.4,'s','#4a3a9a'],[.03,.97,20.8,23.2,'g'],[.5,.97,16.8,19.2,'s','#e0c44c'],[.03,.47,16.9,19.2,'g'],[.03,.97,12.8,15.4,'g'],[.35,.97,8.7,11.4,'s','#d5d8d6'],[.03,.32,8.7,11.4,'g'],[.03,.45,4.8,7.4,'g'],[.5,.98,4.7,7.8,'s','#1d2340']]}}},
  busw:{wall:'#d9d9d5',tint:BQ,faces:{
    N:{n:[.22,-.97],min:20,r:[[0,.018,4.5,29.3,'l','#f0f0ed'],[.982,1,4.5,29.3,'l','#f0f0ed'],[.02,.24,24.9,28.4,'g'],[.26,.49,24.9,28.4,'g'],[.51,.74,24.9,28.4,'g'],[.76,.98,24.9,28.4,'g'],[.05,.22,27.2,28.1,'s','#3f5d78'],[.78,.95,25.2,26.7,'s','#d9b98c'],
       [.02,.655,18.1,24.5,'s','#2a2744'],[.66,.98,18.1,24.5,'s','#4a3d55'],[.02,.98,17.45,17.9,'l','#e0b92e'],[.02,.2,14.2,16.9,'g'],[.215,.4,14.2,16.9,'g'],[.415,.63,14.2,16.9,'g'],[.645,.98,14.2,16.9,'g'],
       [.02,.78,12.3,13.8,'s','#c98a4a'],[.79,.98,12.2,14,'s','#1d1f24'],[.03,.38,9,11.5,'g'],[.022,.39,8.75,11.8,'f','#f4f4f1'],[.41,.655,9,10.9,'s','#e9ebee'],[.41,.655,11,12,'g'],[.67,.98,4.5,11.9,'p','#3c3d42'],[.69,.97,9.8,11.7,'g'],
       [.02,.655,7.15,8.5,'p','#3a3b40'],[.025,.175,7.3,8.35,'s','#ece7da'],[.2,.37,7.3,8.35,'s','#26272b'],[.03,.175,4.8,7,'g'],[.2,.37,4.8,7,'s','#e9e2d6'],[.39,.5,4.7,8.2,'s','#ecd02a'],[.515,.655,4.8,7,'g'],[.69,.83,4.8,7.6,'g'],[.845,.975,4.8,7.6,'s','#eef0f0'],[.68,.81,8.1,9.1,'s','#14332c'],[.84,.975,8.1,9.1,'s','#1c4a40'],
       [.955,.97,24.9,27.4,'b','#e0b92e'],[.955,.97,19.4,22.6,'b','#a8242c'],[.955,.97,14.6,17,'b','#1f2024']]}}},
  buse:{wall:'#8f8b89',tint:BQ,faces:{
    N:{n:[.22,-.97],min:20,r:[[.05,.62,12.6,26,'g'],[.05,.35,23.6,25.6,'s','#5b4a86'],[.05,.36,20.5,23,'s','#e3bf55'],[.37,.6,20.5,23.1,'s','#eff0ee'],[.07,.31,17.4,18.5,'s','#a04a4f'],[.38,.54,17.2,18.6,'s','#2d5f58'],[.05,.28,12.8,14.8,'s','#e6b7c6'],[.05,.62,16,16.3,'l','#c9ccce'],[.05,.62,19.7,20,'l','#c9ccce'],
       [.68,.97,24.6,26,'g'],[.68,.97,23.9,24.5,'p','#e9eaea'],[.68,.97,20.6,22.7,'s','#1f4f4a'],[.7,.95,23,23.6,'p','#2a2c30'],[.68,.82,16.7,19.1,'s','#dfe6f2'],[.83,.97,16.7,19.1,'s','#eff0ee'],[.68,.97,12.8,14.7,'g'],[.7,.96,15,15.6,'p','#7a2a2e'],
       [.04,.25,8.7,10.8,'g'],[.29,.45,8.7,10.8,'g'],[.49,.62,8.7,10.8,'g'],[.08,.27,11,11.8,'p','#3a3a3c'],[.33,.58,11,11.8,'p','#3a3a3c'],[.67,.79,8.7,11.7,'s','#1f3f7a'],[.8,.97,8.7,11.1,'g'],
       [0,1,4.5,8.3,'p','#34363b'],[.04,.3,4.8,6.9,'g'],[.34,.62,4.8,6.9,'g'],[.66,.97,4.8,6.9,'g'],[.65,.985,7.15,8.15,'s','#e6deb6'],[.05,.24,7.2,8.1,'s','#24262a'],[.36,.6,7.2,8.1,'s','#2f4a35'],
       [.012,.026,20.6,23.4,'b','#e9e9e6'],[.012,.026,17,20.2,'b','#34363b'],[.012,.026,13.6,16.6,'b','#e9e9e6']]},
    E:{n:WE,min:20,r:GEN('#34363b')}}},
  starb:{wall:'#dfe3e3',tint:TG,name:[['W',.74]],faces:{
    W:{n:[-.97,-.25],min:20,r:[[.005,.995,8.4,27.5,'g'],[0,1,27.6,29.4,'p','#dde0e1'],...LN('#e6eaea'),[.2,.44,24.8,27,'s','#eef0f2'],[.45,.66,24.7,27.1,'s','#c2477f'],[.68,.82,24.8,27,'s','#cfe4e2'],[.84,.985,24.6,27.2,'s','#e4e9f1'],[.01,.36,20.6,21.3,'s','#e8d3dc'],[.01,.2,16.6,18,'s','#d98fb0'],[.22,.45,16.6,18.8,'s','#1d2a35'],
       [.005,.47,12.6,15.5,'s','#2b2a55'],[.49,.68,12.6,13.4,'s','#c7cf3f'],[.7,.985,12.6,15.5,'s','#eff0f1'],[.005,.22,8.7,11.6,'s','#2f74b8'],[.23,.37,8.7,11.6,'s','#dfe8d2'],[.38,.53,8.7,11.6,'s','#3a3524'],[.54,.72,8.7,11.6,'s','#2f3d44'],[.73,.985,8.7,11.6,'s','#ecebe6'],
       [0,1,4.5,8.3,'p','#4b423c'],[.04,.27,4.9,7.4,'g'],[.3,.49,4.9,7.6,'s','#2a2a5a'],[.51,.7,4.9,7.6,'s','#eef0ec'],[.71,.98,4.9,7.6,'s','#e9a9c4']]},
    C:{n:[-.42,-.91],min:5,r:[[.01,.99,8.4,27.5,'g'],[0,1,27.6,29.4,'p','#dde0e1'],...LN('#e6eaea'),[.03,.97,20.6,22.6,'s','#e9e2e8'],[.03,.97,16.6,18.6,'s','#d98fb0'],[.01,.99,12.6,15.5,'s','#2b2a55'],[.01,.99,8.7,11.6,'s','#2f74b8'],[0,1,4.5,8.3,'p','#4b423c'],[.06,.94,4.9,7.4,'g']]},
    N:{n:[.26,-.97],min:15,r:GEN('#4b423c')},E:{n:WE,min:5,r:[...BACK(0,.715),...TOWER(.715,1,['#2b2f6a','#a83a68','#e9edf2','#f0e6e9','#3a4ea0'])]},D:{n:[.845,-.535],min:5,r:TOWER(0,1,['#2b2f6a','#a83a68','#e9edf2','#f0e6e9','#3a4ea0'])},S:{n:[-.21,.977],min:5,r:BACK(0,1,1)}}},
  stara:{wall:'#dfe3e3',tint:TG,name:[['C',.5]],faces:{
    W:{n:[-.98,-.2],min:20,r:[[.005,.995,8.4,27.5,'g'],[0,1,27.6,29.4,'p','#dde0e1'],...LN('#e6eaea'),[.03,.88,24.8,27.2,'s','#eadfe8'],[.02,.38,16.7,19.4,'s','#d6cdd4'],[.41,.95,16.7,19.6,'s','#2a3f9a'],[.4,.96,16.5,19.8,'f','#e6c23a'],[.02,.4,12.7,14.6,'s','#2f7fa0'],[.42,.99,12.6,15.7,'s','#b4573a'],
       [.02,.21,8.7,11.6,'s','#eceef0'],[.225,.42,8.7,11.6,'s','#dcb73c'],[.44,.68,8.7,11.6,'s','#22423c'],[.69,.99,8.7,11.6,'s','#a8203c'],[0,1,4.5,8.3,'p','#4b423c'],[.05,.68,4.9,7.4,'g'],[.72,.98,4.9,7.6,'s','#dfe8f0']]},
    C:{n:[-.85,.53],min:8,r:[[.01,.99,8.4,27.5,'g'],[0,1,27.6,29.4,'p','#dde0e1'],...LN('#e6eaea'),[.02,.98,24.4,25.4,'s','#e9ebea'],[.02,.98,19.3,19.95,'s','#6a4438'],[.01,.05,16.4,19.25,'s','#6a4438'],[.95,.99,16.4,19.25,'s','#6a4438'],[.02,.98,12.6,15.7,'s','#b4573a'],[.4,.98,10.9,11.8,'s','#e6dcc0'],[.3,.95,8.5,9.4,'s','#8a7436'],
       [0,1,4.5,8.3,'p','#4b423c'],[.05,.95,4.9,7.6,'s','#5b3a9c']]},
    S:{n:[-.24,.97],min:18,r:[[.005,.915,8.4,27.5,'g'],[0,1,27.6,29.4,'p','#dde0e1'],...LN('#e6eaea'),[.22,.9,24.8,27,'s','#e2e2f0'],[.02,.9,16.7,19.4,'s','#f1f2f3'],[.02,.6,12.7,14,'s','#eef0ee'],[.63,.9,12.7,15.2,'s','#2a55a5'],[.15,.5,14.9,15.7,'s','#3a2f45'],[.02,.545,8.7,11.4,'s','#a8b83a'],[.555,.9,8.7,11.4,'s','#3c5a34'],
       [0,1,4.5,8.3,'p','#4b423c'],[.02,.23,4.9,7.6,'s','#5b3a9c'],[.25,.55,4.9,7.6,'s','#eef0ee'],[.57,.9,4.9,7.6,'s','#e9d04a']]},
    N:{n:[.25,-.97],min:18,r:BACK(0,1,1)},E:{n:WE,min:8,r:[[0,.415,4.5,29.4,'p','#b3b4b5'],[.01,.4,8.7,27.4,'g'],...LN('#dfe3e3',0,.415),[.03,.2,24.8,27,'s','#eadfe8'],[.22,.4,20.7,23,'s','#2a55a5'],[.02,.24,16.7,19.2,'s','#d6cdd4'],[.25,.4,12.7,15,'s','#e9d04a'],[.02,.4,8.8,11.4,'s','#b4573a'],[0,.415,4.5,8.3,'l','#4b423c'],[.02,.4,4.9,7.4,'s','#5f8f96'],...BACK(.415,1)]}}},
  /* 40판: 안쪽 길(파란 길) 쪽으로 앞으로 나온 낮은 층들과 가운데 건물. 선생님 로드뷰 화면 14장(2026년 6월)·하늘 사진(눈으로만 봄): 2층(갈색 돌·청록 유리·색 차양·유리 난간), 3층(큰 색 판), 5층(흰 큰 판과 청록 유리) */
  starbP:{wall:'#6b5f57',tint:TG,rail:1,tag:[['E',.925,3.62,2.5,.62,'#e0bf73','#232022','우성스타시티B']],faces:{E:{n:WE,min:12,r:[...POD,[.01,.29,4.7,7.75,'s','#e87fb0'],[.3,.43,7.75,8.7,'s','#efece6'],[.5,.75,4.72,5.6,'s','#c9a2dc'],[.8,.835,5,7.6,'s','#2f7fb0'],[.875,.91,5,7.6,'s','#2f7fb0'],[.945,.98,5,7.6,'s','#2f7fb0'],
      [.01,.19,3,4.2,'s','#f1efea'],[.2,.4,3,4.2,'s','#eceae5'],[.41,.61,3,4.2,'s','#f3e8c4'],[.62,.83,3,4.2,'s','#2a2628'],[.01,.19,2.35,2.95,'a','#a8353a'],[.2,.4,2.35,2.95,'a','#3a62b0'],[.41,.61,2.35,2.95,'a','#ecc440'],[.62,.83,2.35,2.95,'a','#e0508a'],[.845,1,0,4.25,'p','#232022'],[.845,.995,2.95,4.3,'s','#232022'],[.88,.965,.1,2.9,'g']]},S:{n:[-.26,.965],min:8,r:POD}}},
  staraP:{wall:'#6b5f57',tint:TG,rail:1,faces:{E:{n:WE,min:12,r:[...POD,[.02,.2,5,7.6,'s','#e9d04a'],[.55,.8,7.75,8.7,'s','#eceae4'],[.3,.5,4.72,5.6,'s','#dfe6ea'],[.02,.24,3,4.2,'s','#2a2628'],[.26,.48,3,4.2,'s','#b4573a'],[.5,.72,3,4.2,'s','#eceae5'],[.74,.98,3,4.2,'s','#2f4a35'],[.26,.48,2.35,2.95,'a','#8a3a2c'],[.74,.98,2.35,2.95,'a','#3f5f48']]},N:{n:[.25,-.97],min:8,r:[...POD,[.1,.5,4.9,7.4,'s','#d9b43a']]}}},
  park1P:{wall:'#5d4c43',tint:TG,rail:1,faces:{W:{n:[-.97,-.24],min:12,r:[...POD,[.05,.4,7.75,8.7,'s','#3a3437'],[.6,.95,5.2,7.7,'s','#2f3a5e'],[.03,.3,3,4.2,'s','#f1efea'],[.34,.62,3,4.2,'s','#e9cf5a'],[.66,.97,3,4.2,'s','#c58a34'],[.03,.3,2.35,2.95,'a','#7a5a4c'],[.34,.62,2.35,2.95,'a','#d9b43a'],[.66,.97,2.35,2.95,'a','#a8562c']]},N:{n:[.24,-.97],min:8,r:[...POD,[.03,.95,5,7.6,'s','#2b2a40'],[.05,.45,3,4.2,'s','#f1efea'],[.5,.95,3,4.2,'s','#d9b43a'],[.05,.45,2.35,2.95,'a','#e9e6df']]}}},
  park2P:{wall:'#5d4c43',tint:TG,rail:1,faces:{W:{n:[-.97,-.22],min:12,r:[...POD,[.03,.3,7.75,8.7,'s','#e6d25a'],[.42,.7,7.75,8.7,'s','#3f5a3c'],[.955,.99,4.9,8.6,'b','#3f63b8'],[.02,.18,3,4.2,'s','#e0508a'],[.2,.4,3,4.2,'s','#f1efea'],[.42,.6,3,4.2,'s','#e6b93a'],[.62,.78,3,4.2,'s','#3a2e2a'],[.8,.98,3,4.2,'s','#3a2e2a'],[.2,.4,2.35,2.95,'a','#c5283c'],[.42,.6,2.35,2.95,'a','#e6b93a'],[.8,.98,2.35,2.95,'a','#c5283c']]},S:{n:[-.22,.975],min:8,r:[...POD,[.08,.34,.6,3.8,'s','#2a2628'],[.4,.66,.6,3.8,'s','#7a2f24'],[.72,.94,.6,3.8,'s','#2a2628']]}}},
  pentP:{wall:'#4a484c',tint:TG,faces:{N:{n:[.25,-.97],min:20,r:[[0,1,4.5,8.6,'p','#55555b'],[.02,.53,5.7,8.2,'s','#f1f3f5'],[.02,.53,4.6,5.6,'s','#24357a'],[.55,.98,4.7,8.2,'g'],[.56,.63,4.8,8,'s','#e6b93a'],[.64,.96,5.4,8,'s','#eef0f0'],[0,1,8.65,9.05,'l','#c9ccce'],[.005,.995,9.1,20.2,'g'],[0,1,12.85,13.1,'l','#c9ccce'],[0,1,16.75,17,'l','#c9ccce'],
      [.02,.2,17.2,18,'s','#e9d04a'],[.21,.38,17.2,18,'s','#e9d04a'],[.02,.2,13.4,14.3,'s','#e6c53a'],[.21,.38,13.4,14.3,'s','#efe6b0'],[.02,.38,14.5,15.4,'s','#dcb52f'],[.4,.56,13.3,14.4,'s','#c2477f'],[.58,.96,14.2,17.4,'s','#f1f3f5'],[.58,.96,13.2,14.1,'s','#5b4a9a'],[.58,.96,9.6,12.5,'s','#e9e6ef'],[.4,.56,9.5,11,'s','#eef0f0'],[.02,.24,18.9,20.2,'s','#9a4a55'],[.25,.47,18.9,20.2,'s','#c9cdd4'],[.48,.7,18.9,20.2,'s','#31407a'],[.71,.97,18.9,20.2,'s','#4a4a5c'],
      [0,1,4.2,4.5,'l','#2f2f33'],[.02,.26,3,4.1,'s','#3b3330'],[.02,.26,2.35,2.95,'a','#b98f6a'],[.3,.42,3,4.1,'s','#232022'],[.45,.6,3,4.1,'s','#a8242c'],[.45,.6,2.35,2.95,'a','#c1322d'],[.62,.8,3,4.1,'s','#1f4f3a'],[.82,.98,3,4.1,'s','#1f2b56']]},W:{n:[-.97,-.25],min:6,r:[[.05,.95,9.1,20,'g'],[.1,.9,13.2,15.4,'s','#eef0f0'],[0,1,4.5,8.6,'p','#55555b'],[.08,.92,5,8,'g']]},E:{n:WE,min:6,r:[[.05,.95,9.1,20,'g'],[.1,.9,17.2,19.4,'s','#e9d04a'],[.1,.9,13.2,15.4,'s','#2f5f96'],[0,1,4.5,8.6,'p','#55555b'],[.08,.92,5,8,'s','#f1f3f5']]}}},
  curveP:{wall:'#4a484c',tint:TG,rail:1,garden:1,faces:{N:{n:[.24,-.97],min:20,r:[[0,1,4.5,12.6,'p','#77787d'],[.005,.995,4.7,7.9,'g'],[0,1,8,8.7,'l','#3c3a3e'],[.12,.3,4.75,5.7,'s','#f1f3f5'],[.32,.44,4.75,5.7,'s','#e6c53a'],[.45,.62,4.75,5.7,'s','#f1f3f5'],[.7,.86,4.75,7.8,'s','#d5dde2'],[.01,.14,8.8,12.3,'s','#e6b93a'],[.15,.34,9.78,12.3,'s','#f1f1ef'],[.15,.34,8.8,9.7,'s','#b3243a'],[.35,.52,8.8,12.3,'s','#6a4a3c'],[.53,.74,9.78,12.3,'s','#f1f1ef'],[.53,.74,8.8,9.7,'s','#b3243a'],[.75,.86,8.8,12.3,'s','#cf3a44'],[.87,.99,8.8,12.3,'s','#28304f'],
      [.01,.13,3,4.1,'s','#f1efea'],[.14,.27,3,4.1,'s','#b3243a'],[.28,.4,3,4.1,'s','#e6c53a'],[.41,.53,3,4.1,'s','#3b3330'],[.545,.63,0,4.25,'p','#232022'],[.565,.61,.1,3,'g'],[.65,.76,3,4.1,'s','#1f2b56'],[.77,.88,3,4.1,'s','#f1efea'],[.89,.99,3,4.1,'s','#7a3344'],[.01,.13,2.35,2.95,'a','#c1322d'],[.14,.27,2.35,2.95,'a','#a8353a'],[.28,.4,2.35,2.95,'a','#d9b43a'],[.65,.76,2.35,2.95,'a','#2f4a8f'],[.77,.88,2.35,2.95,'a','#7a2f4f'],[.89,.99,2.35,2.95,'a','#8a3a2c']]},
    W:{n:[-.925,-.38],min:8,r:[[0,1,4.5,12.6,'p','#77787d'],[.04,.96,5,7.8,'g'],[.05,.95,8.9,12.2,'s','#3a86a8']]}}},
  center:{wall:'#cbb48c',tint:[150,176,186],faces:{
    W:{n:[-.97,-.245],min:10,r:[[0,.41,4.5,29.4,'p','#bcb9b4'],...[8.6,12.6,16.6,20.6,24.6].map(y=>[.13,.4,y,y+1.05,'c','#cfcac0']),...[8.9,12.9,16.9,20.9,24.9].map(y=>[.02,.1,y,y+1.9,'g']),[.41,1,4.5,29.4,'p','#aeb0b1'],...[8.9,12.9,16.9,20.9,24.9].flatMap(y=>WN(.44,.8,y+.2,y+1.5,3,.34)),[.83,1,4.5,29.4,'p','#cbb48c'],...STK(.85,.985,['#7a3344','#eef0ee','#7a4a9a','#26282c','#eac9d4']),[.43,.8,.4,4,'p','#9b9d9f']]},
    N:{n:[.23,-.97],min:15,r:[...[8.9,12.9,16.9,20.9,24.9].flatMap(y=>WN(.03,.55,y,y+2.1,5,.6)),...STK(.6,.975,['#2b3a7a','#31407a','#4a2f2c','#c2407f','#eceeec']),[.6,.975,4.6,7.9,'s','#e6b93a'],[.03,.55,4.9,7.6,'g']]},
    S:{n:[-.23,.97],min:14,r:SQ},E:{n:WE,min:18,r:SQ},SW:{n:[-.85,.52],min:3,r:SQ},SE:{n:[.55,.83],min:3,r:SQ},NE:{n:[.83,-.55],min:3,r:SQ}}},
  pent:{wall:'#e4e6e4',tint:TG,faces:{
    S:{n:[-.25,.97],min:20,r:[[.005,.995,27.6,29.45,'g'],[.03,.97,24.4,27.4,'s','#f1f3f2'],[0,1,24,24.25,'l','#c43a4a'],[.01,.44,21.6,23.7,'g'],[.01,.42,20.5,21.4,'s','#f1f3f2'],[.45,.59,20.6,23.6,'s','#7fa3a3'],[.6,.97,20.6,23.6,'s','#1f3f42'],[.01,.25,16.4,19.6,'g'],[.27,.47,16.7,19.3,'s','#e6ebf5'],[.48,.76,16.6,19.4,'s','#cf3f45'],[.77,.98,16.6,19.3,'s','#f0efe9'],[.79,.98,19.45,20.1,'p','#25262a'],
       [.01,.05,12.6,15.6,'s','#e6b7c6'],[.06,.44,14,15.8,'g'],[.06,.44,12.6,13.7,'s','#eef0ee'],[.46,.73,12.6,15.6,'s','#e8c52e'],[.75,.98,12.6,15.5,'s','#dfe6f4'],[.02,.46,8.7,11.4,'s','#dbe6f2'],[.47,.57,8.7,11.6,'s','#dcb99a'],[.58,.98,8.7,11.7,'s','#f6f4f1'],[0,.62,4.6,8.1,'s','#1f2b66'],[.66,.97,7.1,8.1,'s','#f1f3f5'],[.66,.97,4.7,6.9,'g']]},
    N:{n:[.25,-.97],min:20,r:[[0,.56,20.6,29.4,'p','#9a9ba3'],...WN(.1,.5,22,23.2,3,.3),...WN(.1,.5,26,27.2,3,.3),[.57,.995,20.7,29.2,'g'],[.57,.995,24.5,24.8,'l','#c9ccce'],[.62,.97,25.4,28.2,'s','#eef0f2']]},E:{n:WE,min:10,r:[...LN('#d5d8d8'),[.05,.95,8.7,27.2,'g'],[.1,.6,20.8,23,'s','#eef0f0'],[0,1,4.5,8.3,'p','#4b4a4e']]}}},
  curve:{wall:'#c9ccd0',tint:TQ,faces:{
    S:{n:[-.33,.94],min:5,r:[[0,1,27.6,29.4,'p','#d8dbdd'],[.005,.985,24.3,27.4,'g'],[.01,.09,24.6,27,'s','#d9b93f'],[.1,.19,24.6,27,'s','#35524d'],[.2,.25,24.6,27,'s','#2b3a66'],[.34,.5,24.6,27.2,'s','#dfe7ef'],[.51,.57,24.6,27.2,'s','#3f6f62'],[.59,.8,24.45,27.5,'s','#cfa63a'],[.005,.6,22.9,23.9,'s','#b3303c'],[.005,.6,20.6,22.7,'g'],[.62,.68,20.7,23.8,'s','#cf3a44'],[.7,.82,20.7,23.6,'s','#dfe6ea'],[.83,.98,20.7,23.6,'s','#e9ecee'],
       [0,1,20.15,20.45,'l','#c9b23a'],[0,.775,12.8,20.05,'s','#28304f'],[.78,1,12.8,20.05,'s','#343c60'],[0,1,12.4,12.7,'l','#c9b23a'],[0,.04,8.7,12.2,'s','#d9a93a'],[.05,.56,8.7,12.2,'s','#b08f74'],[.58,.75,8.7,11.9,'s','#6f8f6a'],[.77,.97,8.7,11.6,'s','#e6e8ea'],
       [0,1,4.5,8.3,'p','#3d3a3c'],[.02,.26,4.8,7.8,'g'],[.28,.97,4.8,7.8,'g'],[.05,.22,4.7,5.5,'s','#e9e2dc']]},
    E:{n:WE,min:20,r:GEN('#3d3a3c')},
    N:{n:[.25,-.97],min:10,r:[...TOWER(0,.203,['#ecc92e','#28304f','#f1f3f5','#e9d04a','#f1f3f5']),[.203,1,4.5,29.4,'p','#b7bec7'],...[13.2,17.2,21.2,25.2].flatMap(y=>WN(.46,.95,y+.3,y+1.7,7,.45)),...[12.9,16.9,20.9,24.9].map(y=>[.225,.42,y,y+1.05,'c','#c3cad1'])]},W:{n:[-.97,-.25],min:12,r:BACK(0,1,1)}}},
  park1:{wall:'#d8dadb',tint:TG,faces:{
    S:{n:[-.22,.98],min:20,r:[[0,1,27.4,29.4,'p','#e1e3e4'],[.02,.66,24.5,26.9,'s','#e9dfcf'],[.68,.99,24.5,27.1,'s','#b3243a'],[.01,.39,20.5,23.7,'g'],[.4,.66,20.6,23.6,'s','#8e2430'],[.68,.995,20.6,23.1,'s','#c5283c'],[.01,.64,16.7,19.4,'s','#3a86a8'],[.003,.647,16.5,19.6,'f','#e6c23a'],[.66,.995,16.7,19.3,'s','#edeff0'],[.4,.98,15.2,16,'s','#44506a'],[.01,.99,12.5,15,'g'],
       [.01,.2,8.8,11.4,'s','#dfe3d2'],[.22,.42,8.8,11.4,'s','#f1f2f0'],[.43,.64,8.7,11.5,'s','#d9a86a'],[.66,.995,9.95,11.7,'s','#dfe7ea'],[.66,.995,8.6,9.8,'s','#d98f3f'],[0,1,4.5,8.3,'p','#5b4a42'],[.01,.16,4.8,7.6,'s','#d6457f'],[.18,.34,4.9,7.6,'g'],[.36,.66,4.9,7.7,'s','#d9c22f'],[.68,.99,4.8,6.9,'g'],[.68,.99,7.1,8.1,'s','#dbe8ec']]},
    C:{n:[.48,.88],min:5,r:[[0,1,27.4,29.4,'p','#e1e3e4'],[.05,.95,24.5,27,'s','#e3e8ee'],[.005,.995,20.6,23.1,'s','#c5283c'],[.02,.98,16.7,19.3,'s','#edeff0'],[.02,.98,12.5,16,'g'],[.01,.99,9.95,11.7,'s','#31407a'],[.01,.99,8.6,9.8,'s','#d98f3f'],[0,1,4.5,8.3,'p','#b9b3ab'],[.04,.96,4.8,6.9,'g'],[.04,.96,7.1,8.1,'s','#dbe8ec']]},
    E:{n:WE,min:20,r:[[.005,.97,8.4,27.3,'g'],[0,1,27.4,29.4,'p','#e1e3e4'],...LN('#e6eaea',0,.972),[.973,1,4.5,29.45,'l','#eef0f0'],[.05,.24,24.7,27,'s','#e3e8ee'],[.26,.5,24.7,27,'s','#eceef0'],[.52,.79,24.6,27.1,'s','#c2406f'],[.05,.28,20.6,23.1,'s','#edeff0'],[.3,.54,20.6,23.1,'s','#c5283c'],[.56,.73,20.6,22.7,'s','#dfe6ea'],[.05,.28,16.6,19,'s','#3a86a8'],[.45,.965,16.6,18.8,'s','#6fb0be'],[.62,.86,19.2,19.9,'s','#2a2c30'],
       [.05,.34,12.6,15,'s','#eef0ee'],[.36,.74,12.6,15.6,'s','#4a4a5c'],[.75,.965,12.6,15.6,'s','#e0a040'],[.05,.17,8.7,11.4,'s','#d98f3f'],[.2,.56,8.7,11.4,'s','#2d2f5e'],[.58,.965,8.7,11.4,'s','#8cc4cf'],[0,.97,4.5,8.3,'p','#5b4a42'],[.04,.42,4.9,7.3,'g'],[.5,.965,7.05,8.15,'s','#223a8a'],[.5,.965,5.5,6.95,'g'],[.5,.965,4.6,5.4,'s','#2a55a5'],
       [.012,.026,20.6,23.6,'b','#7a3a86'],[.012,.026,16.6,19.8,'b','#e9ebea'],[.012,.026,12.4,15.6,'b','#d9a93a']]},
    W:{n:[-.97,-.25],min:12,r:BACK(0,1)},N:{n:[.24,-.97],min:8,r:BACK(0,1,1)}}},
  park2:{wall:'#d8dadb',tint:TG,faces:{
    E:{n:WE,min:20,r:[[.022,.995,8.4,27.3,'g'],[0,1,27.4,29.4,'p','#e1e3e4'],[.022,1,24,24.32,'l','#e6eaea'],[.52,1,20,20.32,'l','#e6eaea'],[.52,1,16,16.32,'l','#e6eaea'],[.022,1,12,12.32,'l','#e6eaea'],[0,.02,4.5,29.45,'l','#eef0f0'],[.03,.16,20.7,23.4,'s','#e8d3dc'],[.17,.31,20.7,23.4,'s','#e6dc9a'],[.51,.62,20.7,23.4,'s','#eceef0'],[.63,.96,20.7,23.4,'s','#e4e9f1'],
       [.03,.17,12.8,19.7,'s','#2b2350'],[.18,.62,17.2,19.7,'s','#2b2350'],[.18,.62,16.45,17.1,'s','#ecc92e'],[.18,.49,13.5,16.35,'s','#2b2350'],[.18,.49,12.8,13.4,'s','#ecc92e'],[.022,.17,12.55,19.95,'f','#ecc92e'],[.64,.96,16.6,18.9,'s','#7fb4bd'],[.52,.94,12.7,15.6,'s','#b9c4c9'],[.03,.14,8.7,11.4,'s','#d9dcd9'],[.15,.5,8.7,11.4,'s','#3f86d0'],[.52,.73,8.7,11.6,'s','#2b2a5a'],[.75,.985,8.7,11.6,'s','#e6b93a'],
       [.02,1,4.5,8.3,'p','#5a504a'],[.05,.18,4.9,7.4,'g'],[.2,.46,4.9,7.4,'s','#2a55a5'],[.54,.95,4.9,7.6,'g']]},
    C:{n:[.86,-.51],min:8,r:[[.02,.98,8.4,27.3,'g'],[0,1,27.4,29.4,'p','#e1e3e4'],...LN('#e6eaea'),[0,1,4.5,8.3,'p','#5a504a'],[.05,.95,4.9,7.6,'g'],[.1,.9,20.7,23,'s','#e4e9f1'],[.1,.9,8.7,11.4,'s','#e6b93a']]},
    N:{n:[.22,-.98],min:15,r:GEN('#5a504a','#2b2350')},W:{n:[-.97,-.22],min:5,r:[...TOWER(0,.335,['#2b3a7a','#ecc92e','#c9dfe6','#d9e6ea','#bcd6de']),...BACK(.335,1)]},NW:{n:[-.52,-.855],min:4,r:TOWER(0,1,['#e6b93a','#2b2a5a','#dfe6ea','#c9dfe6','#bcd6de'])},S:{n:[-.22,.975],min:8,r:BACK(0,1,1)}}}};
/* edges: 상가 그리기가 만든 벽 목록 [왼쪽 x, 왼쪽 z, 오른쪽 x, 오른쪽 z, 길이, 바깥 x, 바깥 z, 바깥 테두리 번호(안마당은 -1)]. 돌려주는 값: 건물 이름 글자를 달 자리 */
function mall(b,edges,s,h,G,A){const M=MALLS[b.o.mall],names=[];if(!M)return names;const C=A.C,cx=(b.b[0]+b.b[2])/2,cz=(b.b[1]+b.b[3])/2,g=n=>G(n,cx,cz),P=g('plain'),N=g('plainN'),gl=g('glassw'),wc=C(M.wall),H=h+.9;
  const at=(e,t,d)=>[e[0]+(e[2]-e[0])*t+e[5]*d,e[1]+(e[3]-e[1])*t+e[6]*d],
    quad=(m,e,t0,t1,y0,y1,d,col,u=1,v=1)=>{const a=at(e,t0,d),c=at(e,t1,d);m.wall(a[0],a[1],c[0],c[1],y0,y1,e[5],e[6],0,u,0,v,col);},
    slab=(e,t0,t1,y0,y1,d,col)=>{const c=at(e,(t0+t1)/2,d/2);P.box(c[0],y0,c[1],(t1-t0)*e[4],y1-y0,d,col,-Math.atan2(e[3]-e[1],e[2]-e[0]));},
    rim=(m,e,t0,t1,y0,y1,d,w,col)=>{const k=w/e[4];quad(m,e,t0,t1,y0,y0+w,d,col);quad(m,e,t0,t1,y1-w,y1,d,col);quad(m,e,t0,t0+k,y0+w,y1-w,d,col);quad(m,e,t1-k,t1,y0+w,y1-w,d,col);};
  /* 면마다 벽을 왼쪽에서 오른쪽으로 모은다 */
  const runs={},used=new Set();for(const k in M.faces){const f=M.faces[k],q=edges.filter(e=>e[7]>=0&&e[4]>=f.min&&e[5]*f.n[0]+e[6]*f.n[1]>.95);q.sort((a,c)=>(a[0]-c[0])*-f.n[1]*-1+(a[1]-c[1])*-f.n[0]);let L=0;runs[k]={e:q.map(e=>{const r=[L,L+e[4],e];L+=e[4];used.add(e);return r;}),L};}
  for(const e of edges){quad(P,e,0,1,s,h,0,wc);if(used.has(e)||e[4]<=6)continue;for(let y=s+1;y<h-2;y+=4)quad(gl,e,1/e[4],1-1/e[4],y,y+2.1,.16,M.tint,Math.max(1,Math.round(e[4]/1.7)),1);}
  for(const key in runs){const R=runs[key];for(const[a0,a1,y0,y1,k,hex]of M.faces[key].r)for(const[l0,l1,e]of R.e){const t0=Math.max(0,(a0*R.L-l0)/e[4]),t1=Math.min(1,(a1*R.L-l0)/e[4]);if((t1-t0)*e[4]<.12)continue;let c=hex?C(hex):M.tint;if(hex&&k!=='g'&&(c[0]+c[1]+c[2])/3<85)c=c.map(v=>v*1.12+20);      /* 짙은 남색·남보라 판이 화면에서 까맣게만 보이지 않게 조금 밝힌다 */
      if(k==='g')quad(gl,e,t0,t1,y0,y1,.16,c,Math.max(1,Math.round((t1-t0)*e[4]/1.6)),Math.max(1,Math.round((y1-y0)/2)));
      else if(k==='p')slab(e,t0,t1,y0,y1,.1,c);
      else if(k==='l')slab(e,t0,t1,y0,y1,.22,c);
      else if(k==='f')rim(P,e,t0,t1,y0,y1,.34,.2,c);
      else if(k==='b')slab(e,t0,t1,y0,y1,1.1,c);
      else if(k==='d'){const r=Math.min((t1-t0)*e[4],y1-y0)/2,tm=(t0+t1)/2,ym=(y0+y1)/2,n=16,pt=i=>{const h=i/n*Math.PI*2,p=at(e,tm+Math.cos(h)*r/e[4],.315);return N.v(p[0],ym+Math.sin(h)*r,p[1],e[5],0,e[6],0,0,c);},o=at(e,tm,.315),k0=N.v(o[0],ym,o[1],e[5],0,e[6],0,0,c);for(let i=0;i<n;i++)pt(i);for(let i=0;i<n;i++)N.i.push(k0,k0+1+i,k0+1+(i+1)%n);}      /* 40.1판: 판 위의 둥근 무늬 */
      else if(k==='a'){const p=at(e,t0,.2),q=at(e,t1,.2),r=at(e,t1,1.45),o=at(e,t0,1.45),v=(w,y,d)=>N.v(w[0],y,w[1],e[5]*.4*d,.9*d,e[6]*.4*d,0,0,d<0?c.map(z=>z*.7):c),i=v(p,y1,1);v(q,y1,1);v(r,y0,1);v(o,y0,1);N.i.push(i,i+2,i+1,i,i+3,i+2);const j=v(p,y1,-1);v(q,y1,-1);v(r,y0,-1);v(o,y0,-1);N.i.push(j,j+1,j+2,j,j+2,j+3);quad(N,e,t0,t1,y0-.28,y0,1.45,c.map(z=>z*.86));}
      else if(k==='c'){quad(P,e,t0,t1,y0+.05,y0+2.9,.13,C('#4a5054'));quad(gl,e,t0+.01,t1-.01,y0+.4,y0+2.6,.17,M.tint,Math.max(1,Math.round((t1-t0)*e[4]/1.8)),1);slab(e,t0,t1,y0-.12,y0+.04,1.3,c.map(z=>z*.8));const w=at(e,(t0+t1)/2,1.24);P.box(w[0],y0+.04,w[1],(t1-t0)*e[4],y1-y0,.1,c,-Math.atan2(e[3]-e[1],e[2]-e[0]));}
      else{const dk=(c[0]+c[1]+c[2])/3<130;slab(e,t0,t1,y0,y1,.28,c);if(y1-y0>.9&&(t1-t0)*e[4]>1.2)rim(N,e,t0+.22/e[4],t1-.22/e[4],y0+.22,y1-.22,.305,.07,c.map(v=>dk?v+(255-v)*.35:v*.72));}}}
  /* 40판: 앞으로 나온 낮은 층의 옥상 유리 난간(rail)과 화단의 둥근 나무(garden). 난간은 큰 건물과 맞닿은 벽(faces 에 없는 벽)에는 세우지 않는다 */
  if(M.rail){const rl=C('#dfe8ea');for(const k in runs)for(const[,,e]of runs[k].e){quad(gl,e,0,1,H,H+1.05,-.12,rl,Math.max(1,Math.round(e[4]/1.5)),1);const f=[e[2],e[3],e[0],e[1],e[4],-e[5],-e[6]];quad(gl,f,0,1,H,H+1.05,.16,rl,Math.max(1,Math.round(e[4]/1.5)),1);const n=Math.max(1,Math.round(e[4]/1.5));for(let i=0;i<=n;i++){const p=at(e,i/n,-.14);N.box(p[0],H,p[1],.05,1.1,.05,C('#b9bec2'),0);}}}
  if(M.garden&&runs.N&&runs.N.e[0]){const T=A.T||window.THREE,e=runs.N.e[0][2],SP=new T.SphereGeometry(1,8,6);for(let i=0;i<7;i++){const p=at(e,.08+i*.14,-2.4-(i%2)*1.1);P.shape(SP,p[0],h+.7+(i%3)*.12,p[1],.85,.8,.85,C(i%2?'#4f7d3c':'#5f8f46'));}}
  for(const[k,t,y,w,th,fg,bg,str]of M.tag||[]){const r=runs[k]&&runs[k].e[0];if(r){const e=r[2],p=at(e,t,.33);names.push({x:p[0],z:p[1],y:(P.base||0)+y,w,th,nx:e[5],nz:e[6],s:str,bg,fg});}}
  /* 모퉁이 쪽이 한 층쯤 더 높은 덩어리(corner): 바깥 세 면은 청록 유리, 안쪽 두 면은 벽 */
  if(M.crown){const f=k=>runs[k].e[0]&&runs[k].e[0][2],n=f('N'),w=f('W'),q=f('C');if(n&&w&&q){const Y=M.crown.top,a=at(w,M.crown.w,0),c=at(n,M.crown.n,0),i=[a[0]+(c[0]-q[0]),a[1]+(c[1]-q[1])],cap=C('#a59f96'),top=C('#a9aaa6');
    for(const[e,t0,t1]of[[n,M.crown.n,1],[q,0,1],[w,0,M.crown.w]]){quad(P,e,t0,t1,H,Y,0,wc);quad(gl,e,t0+.004,t1-.004,h-.1,Y-.45,.16,M.tint,Math.max(1,Math.round((t1-t0)*e[4]/1.5)),2);slab(e,t0,t1,Y-.45,Y+.05,.3,cap);}
    const inn=(p,r)=>{const l=Math.hypot(r[0]-p[0],r[1]-p[1]);P.wall(p[0],p[1],r[0],r[1],h,Y,-(r[1]-p[1])/l,(r[0]-p[0])/l,0,1,0,1,wc);};inn(a,i);inn(i,c);
    P.flat([[a[0],a[1],w[0],w[1],q[0],q[1],c[0],c[1],i[0],i[1]]],Y,top);}}
  for(const[k,t]of M.name||[]){const r=runs[k]&&runs[k].e[0];if(r){const e=r[2],p=at(e,t,.13);names.push({x:p[0],z:p[1],y:(P.base||0)+28.5,w:Math.min(9.5,e[4]*.7),nx:e[5],nz:e[6]});}}
  return names;}
/* ---------- 39.5판: 네거리 모퉁이의 글자 조형물 '#동탄9동' ----------
   선생님이 주신 사진 1장(눈으로만 보고 저장소에 넣지 않음)과 게임 화면, 말씀("#동탄9동 조형물 넣어주고 나무들을 좀 더 심어주고."). 본 것: 동탄신리천로 네거리 모퉁이 화단에 서 있는 흰 입체 글자, 낮은 흰 받침, 뒤에 소나무 무리.
   어림: 글자 높이(1.45m)와 폭, 두께, 자리. 글자는 네모 막대와 둥근 고리로 새로 만든 우리 글씨다. 칸 값: 막대 [왼쪽, 오른쪽, 아래, 위], 고리 {c:[가운데 x, y], r:[반지름 x, y]} (글자 한 칸을 1 x 1 로 봄) */
const GLYPH={'#':[.86,[[.26,.41,0,1],[.58,.73,0,1],[.04,.94,.24,.38],[.04,.94,.61,.75]]],
  '동':[1,[[.14,.86,.87,1],[.14,.28,.6,.87],[.14,.86,.6,.72],[.43,.57,.47,.6],[.03,.97,.36,.475],{c:[.5,.155],r:[.27,.155]}]],
  '탄':[1,[[.05,.18,.4,1],[.18,.56,.88,1],[.18,.53,.645,.755],[.18,.6,.4,.51],[.7,.84,.33,1],[.84,1,.62,.75],[.16,.3,.13,.3],[.16,.9,0,.13]]],
  '9':[.84,[{c:[.42,.67],r:[.36,.33]},[.63,.78,.14,.67],[.16,.78,0,.14]]],
  /* 40.1판: 신리천공원 조형물의 글자. {l:[x0, y0, x1, y1, 굵기]} 는 빗금 */
  '신':[1,[{l:[.36,1,.36,.8,.14]},{l:[.36,.86,.09,.5,.14]},{l:[.36,.86,.62,.5,.14]},[.75,.89,.3,1],[.2,.34,.04,.36],[.2,.92,0,.13]]],
  '리':[1,[[.06,.6,.87,1],[.46,.6,.5,.88],[.06,.6,.44,.57],[.06,.2,.06,.5],[.06,.64,0,.13],[.77,.91,0,1]]],
  '천':[1,[[.2,.5,.89,1],[.07,.62,.72,.83],{l:[.35,.74,.09,.42,.13]},{l:[.35,.74,.61,.42,.13]},[.78,.91,.27,1],[.62,.8,.55,.67],[.2,.33,.04,.32],[.2,.92,0,.13]]],
  '공':[1,[[.16,.84,.87,1],[.7,.84,.64,.9],[.43,.57,.48,.68],[.03,.97,.38,.5],{c:[.5,.165],r:[.28,.165]}]],
  '원':[1,[{c:[.34,.8],r:[.25,.2]},[.04,.68,.43,.54],[.28,.41,.26,.45],[.79,.92,.2,1],[.56,.8,.31,.41],[.18,.31,.04,.24],[.18,.93,0,.12]]]};
/* 글자 하나를 자리틀 F 의 앞면(d0~d1, d0 이 앞)에 붙인다. 왼쪽 아래 (a,y), 크기 u */
function glyph3(F,ch,a,y,u,d0,d1,col,sd){const G9=GLYPH[ch];if(!G9)return;const P=F.g('plainN'),W=F.W,o0=W(0,0),o1=W(1,0),od=W(0,1),fx=[o0[0]-od[0],0,o0[1]-od[1]],rx=[o1[0]-o0[0],o1[1]-o0[1]],pt=(q,d)=>{const w=W(a+q[0]*u,d);return[w[0],y+q[1]*u,w[1]];},plate=(Q)=>{quad4(P,Q.map(q=>pt(q,d0)),fx,col);for(let i=0;i<4;i++){const p=Q[i],r=Q[(i+1)%4],mx=(p[0]+r[0]-Q[0][0]-Q[2][0])/2,my=(p[1]+r[1]-Q[0][1]-Q[2][1])/2;quad4(P,[pt(p,d0),pt(r,d0),pt(r,d1),pt(p,d1)],[rx[0]*mx,my,rx[1]*mx],sd);}};
  for(const q of G9[1]){if(Array.isArray(q))plate([[q[0],q[2]],[q[1],q[2]],[q[1],q[3]],[q[0],q[3]]]);
    else if(q.l){const[x0,y0,x1,y1,w]=q.l,l=Math.hypot(x1-x0,y1-y0),nx=-(y1-y0)/l*w/2,ny=(x1-x0)/l*w/2;plate([[x0+nx,y0+ny],[x1+nx,y1+ny],[x1-nx,y1-ny],[x0-nx,y0-ny]]);}
    else{const n=18,t=.125,e=(i,k)=>{const h=i/n*Math.PI*2;return[q.c[0]+Math.cos(h)*(q.r[0]-k),q.c[1]+Math.sin(h)*(q.r[1]-k*.85)];};for(let i=0;i<n;i++){const h=(i+.5)/n*Math.PI*2,m=e(i,0),f=e(i+1,0),g=e(i+1,t),k=e(i,t),N=[rx[0]*Math.cos(h),Math.sin(h),rx[1]*Math.cos(h)];quad4(P,[pt(m,d0),pt(f,d0),pt(g,d0),pt(k,d0)],fx,col);quad4(P,[pt(m,d0),pt(f,d0),pt(f,d1),pt(m,d1)],N,sd);quad4(P,[pt(k,d0),pt(g,d0),pt(g,d1),pt(k,d1)],[-N[0],-N[1],-N[2]],sd);}}}}
/* ---------- 40.1판: 동탄 신리천공원 조형물 ----------
   선생님이 주신 로드뷰 화면 1장·밤 사진 1장(눈으로만 보고 저장소에 넣지 않음)과 말씀("동탄 신리천공원 조형물 만들어주기."). 본 것: 녹슨 주황 벽돌색 상자를 조금씩 비틀고 어긋나게 쌓은 탑,
   맨 위 작은 상자 둘에 '동'·'탄', 그 아래 큰 상자 다섯에 '신리천공원' 흰 입체 글자. 어림: 상자 크기(0.78m), 비튼 각, 어긋난 정도. 글자는 우리 글씨 */
function parktower(b,G,A){const o=b.o||{},F0=frontFrame(b,G,A,o.front||[1,0]);if(!F0)return false;const C=A.C,L=F0.L,Dp=F0.Dp,wh=C('#fbfbf8'),sd=C('#d9d9d4'),cs=['#bd6f45','#b1643c','#c47850','#b86a41','#ad6039'].map(C),c0=F0.W(L/2,Dp/2),e0=F0.W(1,0),z0=F0.W(0,0),yaw0=Math.atan2(e0[1]-z0[1],e0[0]-z0[0]);
  const bx=(y,w,h,tw,da,dd,col,ch,cu)=>{const t=yaw0+tw,ux=Math.cos(t),uz=Math.sin(t),bx0=F0.W(1,0)[0]-z0[0],bz0=F0.W(1,0)[1]-z0[1],vx=F0.W(0,1)[0]-z0[0],vz=F0.W(0,1)[1]-z0[1],m=[c0[0]+bx0*da+vx*dd,c0[1]+bz0*da+vz*dd],F=frame(b,G,A,m[0]-ux*w/2-uz*w/2,m[1]-uz*w/2+ux*w/2,ux,uz,1);F.box(0,w,0,w,y,y+h-.015,col);if(ch)glyph3(F,ch,(w-cu)/2,y+(h-cu)/2,cu,-.055,.005,wh,sd);};
  const H=b.h,top=.46,u=(H-top*1.55-.06)/5,tw=[.05,-.07,.04,-.05,.07],da=[0,.03,-.03,.02,-.02],T=[...(o.text||'')];F0.box(-.05,L+.05,-.05,Dp+.05,0,.06,C('#8d8f8c'));
  for(let i=0;i<5;i++)bx(.06+(4-i)*u,.8,u,tw[i],da[i],-da[(i+2)%5],cs[i],T[i],Math.min(.66,u*.84));
  const y1=.06+5*u,TT=[...(o.top||'')];bx(y1,.42,top,-.08,.19,.02,cs[2],TT[1],.33);bx(y1+top*.5,.42,top,.09,-.2,-.04,cs[0],TT[0],.33);F0.box(L/2-.4,L/2-.02,Dp/2-.2,Dp/2+.2,y1,y1+top*.5,cs[3]);
  return true;}
function lettersign(b,G,A){const o=b.o||{},F=frontFrame(b,G,A,o.front||[0,1]);if(!F)return false;const C=A.C,P=F.P,L=F.L,Dp=F.Dp,wh=C('#f6f6f3'),sd=C('#dfe0dc'),txt=[...(o.text||'')].filter(c=>GLYPH[c]),gap=.09,sum=txt.reduce((a,c)=>a+GLYPH[c][0],0)+gap*(txt.length-1),y0=.32,u=Math.min((L-.3)/sum,b.h-y0),d0=Dp/2-.17,d1=Dp/2+.17;
  F.box(0,L,.06,Dp-.06,0,y0,sd);
  /* 두 쪽에서 다 보이는 네모: 점 넷은 [a, y, d] */
  const quad=(q,n,col)=>{const v=q.map(t=>{const w=F.W(t[0],t[2]);return P.v(w[0],t[1],w[1],n[0],n[1],n[2],0,0,col);}),k=v[0];P.i.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2);},o0=F.W(0,0),o1=F.W(1,0),od=F.W(0,1),ax=[o1[0]-o0[0],o1[1]-o0[1]],dx=[od[0]-o0[0],od[1]-o0[1]];
  let a=(L-sum*u)/2;for(const c of txt){const[w,S]=GLYPH[c];for(const q of S){if(Array.isArray(q)){F.box(a+q[0]*u,a+q[1]*u,d0,d1,y0+q[2]*u,y0+q[3]*u,wh);continue;}
      const n=20,t=.13,pt=(i,k)=>{const h=i/n*Math.PI*2;return[a+(q.c[0]+Math.cos(h)*(q.r[0]-k))*u,y0+(q.c[1]+Math.sin(h)*(q.r[1]-k*.82))*u];};
      for(let i=0;i<n;i++){const m=pt(i,0),e=pt(i+1,0),f=pt(i+1,t),g=pt(i,t),h=(i+.5)/n*Math.PI*2,nx=Math.cos(h),ny=Math.sin(h);quad([[...m,d0],[...e,d0],[...f,d0],[...g,d0]],[-dx[0],0,-dx[1]],wh);quad([[...m,d1],[...e,d1],[...f,d1],[...g,d1]],[dx[0],0,dx[1]],wh);quad([[...m,d0],[...e,d0],[...e,d1],[...m,d1]],[ax[0]*nx,ny,ax[1]*nx],wh);quad([[...g,d0],[...f,d0],[...f,d1],[...g,d1]],[-ax[0]*nx,-ny,-ax[1]*nx],sd);}}
    a+=(w+gap)*u;}
  return true;}
/* ---------- 40판: 지하주차장 들머리(목동 상가 안쪽) ----------
   선생님이 주신 로드뷰 화면 2장(2026년 6월, 눈으로만 봄): 갈색 띠를 두른 낮은 들머리, 어두운 안쪽, 바닥의 노랑·검정 줄, 위에 둥글고 뾰족한 상록수가 빽빽한 화단. 안쪽은 만들지 않고 어두운 벽으로 막았다(크기는 어림) */
function rampbox(b,G,A){const o=b.o||{},F=frontFrame(b,G,A,o.front||[0,1]);if(!F)return false;const C=A.C,P=F.P,L=F.L,Dp=F.Dp,H=b.h,br=C('#5f4a40'),cn=C('#9a9791'),dk=C('#17191b');
  F.box(0,.35,0,Dp,0,H,cn);F.box(L-.35,L,0,Dp,0,H,cn);F.box(.35,L-.35,2.6,Dp,0,H-.9,dk);F.box(.35,L-.35,.05,2.6,H-1,H-.9,C('#3a3a3b'));F.box(-.1,L+.1,-.12,Dp+.05,H-.9,H,br);F.box(.35,L-.35,.05,2.6,0,.03,C('#4a4c4f'));
  F.slab('S',.6,L-.6,-.12,H-.72,H-.2,.04,C('#7a6458'));for(let i=0;i<8;i++){const u=(L-.7)/8;F.box(.35+i*u,.35+(i+1)*u,-.25,.05,0,.07,C(i%2?'#26282b':'#e2b21f'));}
  F.box(.1,L-.1,.25,Dp-.2,H,H+.4,C('#8a7a6c'));const T=A.T||window.THREE,CN=new T.ConeGeometry(1,1,7),SP=new T.SphereGeometry(1,7,5);
  for(let i=0,a=.8;a<L-.5;a+=1.05)for(let d=.9;d<Dp-.6;d+=1.5,i++){const w=F.W(a+((i*7)%5-2)*.07,d),k=1.1+((i*13)%7)*.13;if(i%3)P.shape(CN,w[0],H+.35+k*.75,w[1],.55,k*1.5,.55,C(i%2?'#3f6b3a':'#4a7a42'));else P.shape(SP,w[0],H+.75,w[1],.6,.55,.6,C('#5a8a48'));}
  return true;}
/* ---------- 40.2판: 동탄목동초등학교·동탄목동중학교·한율초등학교 ----------
   선생님이 주신 사진(목동초 로드뷰 2장, 목동중 운동장 사진·하늘 사진·정문 로드뷰, 한율초 로드뷰 4장)을 눈으로만 보고 만들었다(사진은 저장소에 넣지 않음).
   본 것과 어림한 것은 data/overrides/buildings.json 의 mokdong-elem, mokdong-mid, hanyul-elem 에 나눠 적었다. 윤곽은 지도 자료 그대로다 */
/* 윤곽을 따라 두른 옥상 턱: pts 의 각 변에 높이 y0~y1, 두께 th 의 띠를 두른다. skip 은 두르지 않을 변 번호 */
function rim(P,pts,y0,y1,th,col,skip){for(let i=0;i<pts.length;i++){if(skip&&skip.indexOf(i)>=0)continue;const a=pts[i],b=pts[(i+1)%pts.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.2)continue;P.box((a[0]+b[0])/2,y0,(a[1]+b[1])/2,l+th*.7,y1-y0,th,col,-Math.atan2(b[1]-a[1],b[0]-a[0]));
  /* 밑면(상자는 밑면을 그리지 않아, 아래에서 올려다보면 턱 밑으로 하늘이 샌다) */const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,e=th*.35,q=th/2;quad4(P,[[a[0]-ux*e-uz*q,y0,a[1]-uz*e+ux*q],[b[0]+ux*e-uz*q,y0,b[1]+uz*e+ux*q],[b[0]+ux*e+uz*q,y0,b[1]+uz*e-ux*q],[a[0]-ux*e+uz*q,y0,a[1]-uz*e-ux*q]],[0,-1,0],col);}}
const flatRoof=(P,pts,y,col)=>{const c=[];for(const v of pts)c.push(v[0],v[1]);P.flat([c],y,col);};
/* 옥상의 기울어진 태양광 판: 앞쪽(d0)이 낮고 뒤쪽(d1)이 높다. 받침 기둥과 아랫면까지 */
function tiltsolar(P,C,F,H,a0,a1,d0,d1,h0,h1){const y=[H+h0,H+h0,H+h1,H+h1],q=[F.W(a0,d0),F.W(a1,d0),F.W(a1,d1),F.W(a0,d1)].map((v,i)=>[v[0],y[i],v[1]]),dl=d1-d0,n=Math.hypot(dl,h1-h0),o=F.W(0,0),v=F.W(0,1),vx=v[0]-o[0],vz=v[1]-o[1],nn=[-vx*(h1-h0)/n,dl/n,-vz*(h1-h0)/n],k=F.g('solar'),s=k.p.length/3,U=(a1-a0)*.5,V=n*.5;
  q.forEach((p,i)=>k.v(p[0],p[1],p[2],nn[0],nn[1],nn[2],i===1||i===2?U:0,i>1?V:0,[205,212,235]));{const a=q[0],b=q[1],c=q[3],ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);if(ny>0)k.i.push(s,s+1,s+2,s,s+2,s+3);else k.i.push(s,s+2,s+1,s,s+3,s+2);}
  quad4(P,q.map(p=>[p[0],p[1]-.08,p[2]]),nn.map(p=>-p),C('#5a616b'));const st=C('#6c737c'),m=Math.max(2,Math.round((a1-a0)/8));for(let i=0;i<=m;i++){const a=a0+.2+(a1-a0-.4)*i/m;F.box(a-.07,a+.07,d0+.1,d0+.24,H,H+h0,st);F.box(a-.07,a+.07,d1-.24,d1-.1,H,H+h1-.08,st);}}
/* 벽시계: 둥근 판과 바늘(늘 10시 10분) */
function wallclock(F,a,y,r,k){F.pattern('S',a-r,a+r,-(k||0)-.04,y-r,y+r,(q,w,h)=>{q.fillStyle='#4b5160';q.fillRect(0,0,w,h);q.fillStyle='#2c3f6e';q.beginPath();q.arc(w/2,h/2,w*.49,0,7);q.fill();q.fillStyle='#f6f6f2';q.beginPath();q.arc(w/2,h/2,w*.4,0,7);q.fill();q.strokeStyle='#20242a';q.lineCap='round';
  for(let i=0;i<12;i++){const t=i*Math.PI/6;q.lineWidth=i%3?w*.015:w*.035;q.beginPath();q.moveTo(w/2+Math.sin(t)*w*.33,h/2-Math.cos(t)*h*.33);q.lineTo(w/2+Math.sin(t)*w*.37,h/2-Math.cos(t)*h*.37);q.stroke();}
  for(const[t,l,b]of[[-Math.PI/3,.2,.045],[Math.PI/3,.29,.03]]){q.lineWidth=w*b;q.beginPath();q.moveTo(w/2,h/2);q.lineTo(w/2+Math.sin(t)*w*l,h/2-Math.cos(t)*h*l);q.stroke();}},128,128);}

/* 목동초: 북쪽 동(붉은 벽돌 덩어리, 유리 세로띠, 빗금 무늬 체육관 벽)과 동쪽·가운데·남쪽 본관(연갈색과 분홍빛 갈색을 번갈아 쌓은 벽, 흰 가로줄, 색 판) */
function mokdongE(b,G,A){const K=schoolKit(b,G,A),{C,win,pan,rows,near,P,H,pts}=K,be=C('#c2a48f'),dk=C('#a88679'),rb=C('#b38474'),wl=C('#eee9e2'),cap=C('#cfc6bb'),mt=C('#b7c9c5'),gy=C('#c3c4c4'),gr='#7dac90',yl='#dfd28c',bl='#7f95c2',rd='#cf7c74',fh=3.7;
  prism(P,pts,0,H,be,{noTop:1});K.roof(H,cap,C('#a9adb0'));
  const N=near(-1320.9,-862),NE=near(-1295.2,-861),NS=near(-1321.3,-839.8),NW=near(-1341.2,-843),NJ=near(-1295,-849.9),E=near(-1278.2,-817.6),EC=near(-1296.3,-842.6),S=near(-1297.7,-778.2),SE1=near(-1270.1,-793.5),SE2=near(-1271.6,-789.4);
  /* 층마다: 창 위의 흰 줄, 창 밑의 짙은 띠 */
  const bands=(F,a0,a1,k)=>{for(let f=0;f<4;f++){if(f)pan(F,a0,a1,fh*f-.5,fh*f+.92,.05+(k||0),dk);pan(F,a0,a1,fh*f+3.02,fh*f+3.2,.12+(k||0),wl);}pan(F,a0,a1,0,.85,.06+(k||0),dk);};
  const PC=[gr,yl,bl,rd];
  /* 본관의 창 줄: 넓은 창 사이사이에 좁은 색 판 */
  const line=(F,a0,a1,o)=>{o=o||{};const m=Math.max(1,Math.round((a1-a0)/4.4)),bw=(a1-a0)/m;for(let f=o.f0||0;f<(o.f1||4);f++)for(let i=0;i<m;i++){const a=a0+i*bw,y=fh*f+1.05;win(F,a+.45,a+bw-1.15,y,y+1.9,o.k||0);const h=(i*7+f*5+(o.s||0))%6;if(h<4&&!o.plain)pan(F,a+bw-.95,a+bw-.2,y-.05,y+1.95,.1+(o.k||0),PC[h]);}};
  for(const e of K.E){const F=e.F,L=e.L;if(e===N){
      /* 북쪽 면(길 쪽): 왼쪽(동쪽) 벽돌 덩어리 → 유리 세로띠 → 빗금 무늬 벽. 1층은 줄곧 붉은 벽돌 */
      pan(F,-.06,9.9,0,H+.3,.18,rb);for(const f of[1,2,3])win(F,5.2,8.2,fh*f+1.75,fh*f+3.05,.18,4);
      F.box(9.9,13.6,-.1,.02,5.5,H,C('#c7cccd'));F.quad('glassw','S',10.05,13.45,-.16,5.6,H-1.5,[165,200,196],3,8);for(const y of[7.1,9.9,11.3,14.1])F.box(9.9,13.6,-.2,0,y,y+.16,wl);for(const a of[11.15,12.3])F.box(a-.05,a+.05,-.2,0,5.6,H-1.4,wl);F.box(9.9,13.6,-.2,0,H-1.5,H,C('#c3c4c4'));
      pan(F,9.9,L+.06,0,5.4,.12,rb);F.box(13.6,L+.06,-.14,.02,5.4,7.05,wl);F.quad('glassw','S',13.8,L-.2,-.2,5.55,6.85,[185,195,205],26,1);
      F.pattern('S',13.6,L+.06,-.16,7.05,H+.3,(q,w,h)=>{const sx=w/34.1,sy=h/(H+.3-7.05),X=a=>a*sx,Y=y=>h-(y-7.05)*sy;q.fillStyle='#c6c5c2';q.fillRect(0,0,w,h);
        q.strokeStyle='#aeadaa';q.lineWidth=2;for(let a=0;a<34.1;a+=1.18){q.beginPath();q.moveTo(X(a),0);q.lineTo(X(a),h);q.stroke();}for(let y=7.05;y<18;y+=2.3){q.beginPath();q.moveTo(0,Y(y));q.lineTo(w,Y(y));q.stroke();}
        /* 오른쪽(서쪽)의 조금 짙은 벽 */q.fillStyle='#b3b2b0';q.beginPath();q.moveTo(X(18.3),h);q.lineTo(w,Y(17.8));q.lineTo(w,h);q.fill();
        /* 붉은 가로줄 무늬 네모 */const st=()=>{q.fillStyle='#e0c6ba';q.fillRect(0,Y(14),X(16.1),Y(8.8)-Y(14));q.fillStyle='#bd6d62';for(let y=8.8;y<14;y+=.45)q.fillRect(0,Y(y+.27),X(16.1),sy*.24);};st();
        /* 왼쪽 아래에서 오른쪽 위로 오르는 넓은 벽돌색 띠 */const band=()=>{q.beginPath();q.moveTo(X(4.5),h);q.lineTo(X(26.4),0);q.lineTo(w,0);q.lineTo(X(18.3),h);q.closePath();};
        q.save();band();q.clip();q.fillStyle='#c2a093';q.fillRect(0,0,w,h);q.fillStyle='#a58171';q.beginPath();q.moveTo(X(16.1),Y(14.4));q.lineTo(X(20),Y(14.8));q.lineTo(X(23.9),Y(10.8));q.lineTo(X(16.1),Y(6));q.fill();q.fillStyle='#b17267';q.beginPath();q.moveTo(X(7),Y(8.2));q.lineTo(X(16.1),Y(12.7));q.lineTo(X(16.1),Y(8.8));q.fill();
        q.strokeStyle='rgba(90,60,52,.22)';q.lineWidth=1.5;for(let y=7.05;y<18;y+=.22){q.beginPath();q.moveTo(0,Y(y));q.lineTo(w,Y(y));q.stroke();}q.restore();
        const ln=(c,...p)=>{q.strokeStyle=c;q.lineWidth=sy*.17;q.lineCap='butt';for(let i=0;i+3<p.length;i+=4){q.beginPath();q.moveTo(X(p[i]),Y(p[i+1]));q.lineTo(X(p[i+2]),Y(p[i+3]));q.stroke();}};
        ln('#5a5553',4.5,7.05,26.4,17.6,18.3,7.05,33.6,17.6);ln('#b8383a',8.1,17.5,5.9,13.9,17.2,17.5,20.1,14.6,3.8,8.4,4.7,7.1,23.8,10.9,27.3,7.7);ln('#3f4246',9.4,17.5,10.8,14.9,26.4,17.6,15.9,13.8,33.4,17.5,27.4,11.6,26.2,10.4,23,7.4,.9,7.2,3.7,8.4);
        q.fillStyle='#6f6d6a';for(const[a,y]of[[4.1,14.7],[7.1,14.7],[24.9,15],[27.9,15]]){q.fillRect(X(a),Y(y+.5),X(.75),sy*.5);q.fillStyle='#4e4c4a';for(let i=0;i<3;i++)q.fillRect(X(a),Y(y+.42-i*.17),X(.75),sy*.06);q.fillStyle='#6f6d6a';}
        q.fillStyle='#8d2f33';q.fillRect(X(2.5),Y(10.25),X(6.5),sy*.95);q.fillStyle='#39405a';for(let i=0;i<6;i++)q.fillRect(X(2.65+i*1.06),Y(10.12),X(.9),sy*.7);
        for(const[a,y,ww,hh]of[[26.1,10.5,1.1,1.1],[28.7,9.3,2.2,1.5]]){q.fillStyle='#e8e9e8';q.fillRect(X(a-.08),Y(y+hh+.08),X(ww+.16),sy*(hh+.16));q.fillStyle='#4d5560';const n=ww>2?4:2;for(let i=0;i<n;i++)q.fillRect(X(a+i*ww/n+.04),Y(y+hh),X(ww/n-.08),sy*hh);}},2048,640);
      /* 1층: 급식실 쪽 흰 문, 창, 노란 판, 초록·주황·노랑·회색 줄무늬 차양 */
      F.box(9.8,11.4,-.2,0,.05,2.4,C('#d9dad6'));F.box(10.57,10.63,-.23,-.2,.05,2.4,C('#9aa0a2'));win(F,12.5,13.9,1.3,2.7,.12,2);pan(F,14.3,15.2,1.2,2.8,.17,'#d6cfc6');for(const[a,c]of[[16.4,19.2],[20.5,23.3],[25.9,28.7],[30.5,33.3],[35,37.8],[39.5,42.3],[43.6,46.4]])win(F,a,c,1.4,2.7,.12,3);pan(F,19.35,20.4,1.4,2.7,.2,'#e2c62e');F.box(16.2,23.6,-.3,0,2.86,2.98,wl);
      {const cs=['#4f9a4f','#4f9a4f','#4f9a4f','#d8743a','#d8743a','#d8743a','#e2c63a','#e2c63a','#e2c63a','#b9bcbc','#b9bcbc','#b9bcbc'].map(C);for(let i=0;i<12;i++)F.box(7.2+i*.76,7.2+(i+1)*.76,-1.5,-.1,3.02,3.14,cs[i]);for(const a of[7.3,11.8,16.2])F.box(a,a+.08,-1.4,-1.32,0,3.02,C('#8d9298'));}}
    else if(e===NE){/* 북쪽 동의 동쪽 끝: 붉은 벽돌과 좁은 유리 세로띠 */pan(F,-.06,L+.18,0,H+.3,.18,rb);F.box(L*.34,L*.34+1.9,-.26,0,2.4,H-.2,C('#c7cccd'));F.quad('glassw','S',L*.34+.12,L*.34+1.78,-.32,2.5,H-.4,[150,190,196],2,9);}
    else if(e===NJ){F.box(0,L,-.12,.02,2.4,H,C('#c7cccd'));F.quad('glassw','S',.2,L-.2,-.18,2.5,H-1.2,[165,200,200],5,8);for(let f=1;f<4;f++)F.box(0,L,-.22,0,fh*f+.6,fh*f+.8,wl);pan(F,0,L,0,2.4,.1,rb);}
    else if(e===NS||e===NW){pan(F,-.06,L+.06,0,H,.12,rb);if(e===NS)rows(F,1,L-1,{fh,k:.12,bay:4.8,fl:[0,1,2,3]});else rows(F,2,L-2,{fh,k:.12,bay:8,ww:2,fl:[1,2,3]});}
    else if(e===E){/* 동쪽 면(운동장 쪽): 학교 이름, 시계, 왼쪽(남쪽) 끝은 한 층 낮은 민트빛 덩어리 */
      const m0=13.4;bands(F,m0,L);line(F,m0+.4,L-.4,{s:1});pan(F,-.05,m0,fh*3+3.02,fh*3+3.2,.12,wl);line(F,.3,m0,{f0:3});
      F.box(-.3,m0,-.5,.02,0,fh*3+.7,mt);F.box(-.3,m0+.1,-.6,.02,fh*3+.7,fh*3+.95,C('#dfe6e3'));pan(F,m0-2.6,m0,0,fh*3+.7,.6,'#a3b8b2');rows(F,.4,m0-2.8,{fh,k:.5,bay:3.4,ww:1.7,fl:[0,1,2]});rows(F,m0-2.6,m0-.1,{fh,k:.6,bay:2.5,ww:1.5,fl:[0,1,2]});
      F.text('동 탄 목 동 초 등 학 교','S',L*.55,-.06,H-1.3,20,1.75,'#5a2f27','#c2a48f');wallclock(F,m0+2.2,fh*3+.05,.75,.06);}
    else if(e===SE1||e===SE2){pan(F,-.3,L+.3,0,fh*3+.7,.45,mt);}
    else if(e===S){const m0=L-14;bands(F,0,m0);line(F,.4,m0-.3,{s:3});pan(F,m0,L+.3,0,fh*3+.7,.45,mt);rows(F,m0+.5,L-.4,{fh,k:.45,bay:3.4,ww:1.8,fl:[0,1,2]});line(F,m0,L-.3,{f0:3});K.door(F,m0*.45);}
    else{if(L<2.5)continue;bands(F,0,L);if(L>6)line(F,.3,L-.3,{plain:L<16,s:2});if(e===EC)win(F,L*.5-1.6,L*.5+1.6,4.4,H-2,0,3);}}
  /* 옥상: 동쪽 본관 북쪽 끝의 기울어진 태양광 틀, 남쪽의 실외기, 계단실 */
  {const F=E.F,L=E.L;tiltsolar(P,C,F,H,L-17,L-1.5,1,11,1.4,4.2);
    const w1=C('#e4e6e6'),w2=C('#4e545c');[[3,3,2.6],[6.5,3.2,3.2],[9.6,4,2.4],[13,3,4],[16.5,3.4,2.2],[4,8,2.2],[8,8.4,2.6]].forEach(([a,d,h],i)=>{F.box(a,a+2.4,d,d+1.6,H,H+h,i%3===1?w2:w1);F.box(a+.2,a+2.2,d-.05,d,H+.4,H+h-.4,w2);});F.box(19,25,6,12,H,H+2.7,be);}
  {const F=N.F;F.box(1.5,8.4,4,10,H+.02,H+2.4,rb);}
  return true;}

/* 목동중: 긴 본관 둘(주황 벽돌, 창 사이 회갈색 벽돌, 흰 가로줄, 밝은 회색 아래층), 노란 테두리, 시계가 있는 회색 유리 탑, 구름 모양 현관 지붕, 북동쪽 체육관 */
function mokdongM(b,G,A){const K=schoolKit(b,G,A),{C,win,pan,rows,near,P,pts}=K,H=b.h,og=C('#b9795a'),br=C('#aa948a'),lg=C('#d3d2cf'),dk=C('#7b8087'),wl=C('#efece6'),yl=C('#e3bf22'),tl=C('#2f8f8c'),cap=C('#d9d6d0'),fh=3.65,HG=13.4;
  /* 체육관(지도 윤곽의 북동쪽 끝)은 따로 낮게 세운다 */
  const near2=(x,z)=>{let k=0,m=1e9;pts.forEach((v,i)=>{const d=Math.hypot(v[0]-x,v[1]-z);if(d<m){m=d;k=i;}});return k;},i11=near2(-1172.8,-765.5),i12=near2(-1090.8,-747.5),i13=near2(-1096.3,-723.1),i14=near2(-1131.3,-729.4),p11=pts[i11],p12=pts[i12],p14=pts[i14],l=Math.hypot(p12[0]-p11[0],p12[1]-p11[1]),t=((p14[0]-p11[0])*(p12[0]-p11[0])+(p14[1]-p11[1])*(p12[1]-p11[1]))/l,PN=[p11[0]+(p12[0]-p11[0])*t/l,p11[1]+(p12[1]-p11[1])*t/l];
  const main=[],gym=[PN,p12,pts[i13],p14];pts.forEach((v,i)=>{if(i===i12){main.push(PN);return;}if(i===i13)return;main.push(v);});
  prism(P,main,0,H,og,{noTop:1});rim(P,main,H,H+.8,.32,cap);flatRoof(P,main,H+.02,C('#c4c1ba'));
  prism(P,gym,0,HG,C('#bdb6ad'),{noTop:1,skip:[3]});rim(P,gym,HG-.1,HG+.9,.5,C('#c9cbcc'),[3]);flatRoof(P,gym,HG+.02,C('#cfd1d2'));
  const S=near(-1145.3,-702.9),EE=near(-1105.2,-702.7),W=near(-1181.9,-718.6),N=near(-1131.8,-756.5),NS=near(-1159.5,-741.6),NW=near(-1175.1,-755.9),GE=near(-1093.5,-735.3),GS=near(-1113.8,-726.2),CO=near(-1133.2,-723);
  const y0=f=>fh*f+1.15,sill=(F,a0,a1,f,k)=>{pan(F,a0,a1,y0(f)-.22,y0(f)-.06,.14+(k||0),wl);};
  /* 창 한 줄: 창 여덟아홉 개와 그 사이 벽(회갈색 벽돌) */
  const row=(F,a0,a1,n,f,k,mid)=>{const w=(a1-a0)/n;if(mid)pan(F,a0,a1,y0(f)-.05,y0(f)+1.75,.05+(k||0),mid);for(let i=0;i<n;i++){const c=a0+(i+.5)*w;win(F,c-w*.34,c+w*.34,y0(f),y0(f)+1.7,(k||0)+.05,3);}sill(F,a0,a1,f,k);};
  const base=(F,L)=>{pan(F,-.04,L+.04,0,fh+.6,.1,lg);pan(F,-.04,L+.04,0,2.6,.14,'#92959a');pan(F,-.04,L+.04,fh+.55,fh+.72,.2,wl);};
  const plain=(F,L)=>{base(F,L);if(L<5)return;const n=Math.max(1,Math.round(L/4.2));for(let f=1;f<5;f++)row(F,.5,L-.5,n,f,0,br);rows(F,.6,L-.6,{fh,fl:[0],y0:.75,wh:1.5,k:.14,bay:4.6,ww:1.6});};
  for(const e of K.E){const F=e.F,L=e.L;
    if(e===S){/* 남쪽 면(운동장 쪽) */
      const a1=L*.5,a2=L*.578;base(F,L);
      for(let i=0;i<9;i++)win(F,2+i*4.1,3.5+i*4.1,.75,2.2,.14,2);for(let i=0;i<8;i++)win(F,a2+2+i*3.9,a2+3.5+i*3.9,.75,2.2,.14,2);
      /* 왼쪽 동: 2층은 회갈색, 3·4층은 노란 테두리 안, 5층은 주황 벽돌 사이 */
      row(F,.5,a1-.5,10,1,0,br);row(F,1.3,a1-1.5,10,2,.1,br);row(F,1.3,a1-1.5,10,3,.1,br);row(F,.5,a1-1,10,4,0,br);pan(F,1.2,a1-1.4,y0(2)+1.75,y0(3)-.22,.14,br);
      const Y0=y0(2)-.75,Y1=y0(3)+2.45;F.box(-.35,a1,-.55,0,Y0,Y0+.62,yl);F.box(-.35,a1,-.55,0,Y1-.62,Y1,yl);F.box(-.35,1.05,-.55,0,Y0+.62,Y1-.62,yl);F.box(a1-1.3,a1,-.55,0,Y0+.62,Y1-.62,yl);
      F.text('동 탄 목 동 중 학 교','S',a1*.5,-.06,H-.95,15.5,1.55,'#2b3f86','#b9795a');F.pattern('S',a1*.5-9.6,a1*.5-8.1,-.06,H-1.7,H-.2,(q,w,h)=>{q.fillStyle='#b9795a';q.fillRect(0,0,w,h);q.fillStyle='#e9eaec';q.beginPath();q.arc(w/2,h/2,w*.47,0,7);q.fill();q.strokeStyle='#2b3f86';q.lineWidth=w*.09;q.beginPath();q.arc(w/2,h/2,w*.36,0,7);q.stroke();},64,64);
      /* 가운데: 짙은 회색 탑, 흰 틀 유리, 시계, 청록 현관 */
      pan(F,a1,a2,2.6,H+.8,.22,dk);for(let f=1;f<5;f++){const y=y0(f)-.15;F.box(a1+.35,a2-.35,-.3,0,y,y+2.05,C('#e6e9ea'));F.quad('glassw','S',a1+.45,a2-.45,-.36,y+.1,y+1.95,[165,195,198],5,2);}wallclock(F,(a1+a2)/2,H-.35,.8,.22);
      {const m=(a1+a2)/2;F.box(a1-.1,a2+.1,-1.3,0,3,4.5,tl);F.box(a1+.3,a2-.3,-.2,0,0,3,C('#22272d'));F.quad('glassw','S',a1+.5,a2-.5,-.24,.08,2.9,[95,115,125],5,1);
        /* 흰 구름(조개) 모양 지붕과 청록 기둥 둘 */
        const r=[],wh=C('#f0f0ec');for(let i=0;i<60;i++){const u=i/60*Math.PI*2,k=.9+.2*Math.abs(Math.sin(u*2.5));r.push(F.W(m+Math.cos(u)*5.6*k,-6.6+Math.sin(u)*2.5*k));}
        {const ar=r.reduce((s,v,i)=>{const w=r[(i+1)%60];return s+v[0]*w[1]-w[0]*v[1];},0),R=ar>0?r:r.slice().reverse(),c=F.W(m,-6.6),n=R.length,k0=P.p.length/3;P.v(c[0],5.05,c[1],0,1,0,0,0,wh);for(const v of R)P.v(v[0],4.45,v[1],0,.96,0,0,0,wh);for(let i=0;i<n;i++)P.i.push(k0,k0+1+(i+1)%n,k0+1+i);
          const k1=P.p.length/3,sh=C('#cfd2d0');P.v(c[0],4.02,c[1],0,-1,0,0,0,sh);for(const v of R)P.v(v[0],4.25,v[1],0,-1,0,0,0,sh);for(let i=0;i<n;i++)P.i.push(k1,k1+1+i,k1+1+(i+1)%n);prism(P,R,4.25,4.45,wh,{noTop:1});}
        for(const s of[-1,1])F.cyl?F.cyl(m+s*2.4,-6.6,-2,.42,6.1,tl):F.box(m+s*2.4-.4,m+s*2.4+.4,-7,-6.2,-2,4.1,tl);for(const s of[-1,1]){F.box(m+s*2.4-.05,m+s*2.4+.05,-6.65,-6.55,5,6.1,wh);}}
      /* 오른쪽 동: 주황 벽돌에 회갈색 세로 칸, 오른쪽은 회갈색 큰 판 */
      const w=(L-a2-1)/8,X=i=>a2+.5+i*w;row(F,X(0),X(8),8,1,0,br);for(let f=2;f<5;f++){row(F,X(0),X(8),8,f,0,0);}
      for(let f=2;f<4;f++)for(let i=0;i<8;i++){if(i===3)continue;if(i<3)pan(F,X(i)+w*.14,X(i+1)-w*.14,y0(f)+1.8,y0(f+1)-.24,.06,br);}
      pan(F,X(4)+w*.1,X(8)-w*.12,y0(2)+1.8,y0(3)-.24,.06,br);pan(F,X(4)+w*.1,X(8)-w*.12,y0(3)+1.8,y0(4)-.24,.06,br);for(let f=2;f<5;f++)for(let i=4;i<8;i++){pan(F,X(i)-(i===4?-w*.1:w*.12),X(i)+w*.13,y0(f)-.1,y0(f)+1.8,.045,br);}}
    else if(e===EE){/* 동쪽 끝(정문 쪽): 학교 이름, 세로 살, 회색 유리 모퉁이 계단실 */
      base(F,L);pan(F,-.04,L+.04,fh+.7,fh+3,.06,'#9a958f');F.text('동 탄 목 동 중 학 교','S',L*.42,-.08,H-.95,11,1.45,'#2b3f86','#b9795a');
      F.box(1.8,L*.62,-.1,.02,fh+3.2,H-2.3,C('#8f9194'));for(let a=1.95;a<L*.62-.3;a+=.55)F.box(a,a+.24,-.42,-.1,fh+3.2,H-2.3,C('#b5b6b4'));F.box(L*.5,L*.62,-.46,0,fh+3.2,H-2.3,C('#dfe2e2'));F.quad('glassw','S',L*.5+.1,L*.62-.1,-.52,fh+3.3,H-2.4,[150,180,190],2,7);
      F.box(L*.78,L+.12,-.2,.02,2.4,H+.8,dk);F.quad('glassw','S',L*.78+.25,L-.1,-.27,2.8,H-1.6,[150,175,190],3,11);for(let f=1;f<5;f++)F.box(L*.78+.2,L+.02,-.33,0,fh*f+.75,fh*f+.95,wl);}
    else if(e===GE){/* 체육관 동쪽 벽: 위쪽 띠창, V 자 살, 아래 벽돌 띠, 1층 유리 */
      F.box(-.2,L+.2,-.3,.02,HG-2.6,HG-.5,C('#8f979d'));F.quad('glassw','S',.2,L-.2,-.36,HG-2.4,HG-.7,[90,105,122],14,1);for(let i=1;i<9;i++)F.box(L*i/9-.08,L*i/9+.08,-.42,0,HG-2.5,HG-.6,C('#d9dcdc'));
      pan(F,-.04,L+.04,4.6,HG-2.6,.06,'#bcb6ae');const n=6,w=L/n;for(let i=0;i<n;i++)for(const s of[-1,1]){const m=w*(i+.5),u=m+s*w*.42,v=m+s*w*.08,q=[[v-.13,4.7],[v+.13,4.7],[u+.13,HG-2.6],[u-.13,HG-2.6]].map(([a,y])=>{const c=F.W(a,-.16);return[c[0],y,c[1]];});quad4(P,q,[e.nx,0,e.nz],C('#e3e2de'));}
      pan(F,-.04,L+.04,2.9,4.6,.12,'#b08272');F.box(-.04,L+.04,-.1,.02,0,2.9,C('#3b4046'));F.quad('glassw','S',.3,L-.3,-.16,.2,2.75,[100,118,132],9,1);}
    else if(e===GS){pan(F,-.04,L-.04,2.9,4.6,.12,'#b08272');rows(F,.8,L-1,{fl:[0],y0:.8,k:.02,bay:5});F.box(.3,L-.6,-.12,.02,HG-2.6,HG-.5,C('#8f979d'));F.quad('glassw','S',.5,L-.8,-.18,HG-2.4,HG-.7,[90,105,122],18,1);}
    else if(e===CO){/* 두 동을 잇는 유리 통로 */base(F,L);F.box(.2,L-.2,-.14,.02,fh+.8,H-1.6,C('#39404a'));F.quad('glassw','S',.35,L-.35,-.2,fh+.9,H-1.7,[95,135,190],8,8);}
    else if(e===N){/* 북쪽 긴 면: 서쪽은 교실, 동쪽 끝은 체육관(보지 못해 어림) */const x=(F.L-t);/* 밖에서 볼 때 왼쪽이 동쪽 */F.box(.3,x-.4,-.12,.02,HG-2.6,HG-.5,C('#8f979d'));F.quad('glassw','S',.5,x-.6,-.18,HG-2.4,HG-.7,[90,105,122],16,1);pan(F,-.04,x,2.9,4.6,.12,'#b08272');
      pan(F,x,L+.04,0,fh+.6,.1,lg);pan(F,x,L+.04,fh+.55,fh+.72,.2,wl);for(let f=1;f<5;f++)row(F,x+.6,L-.5,Math.round((L-x)/4.2),f,0,br);rows(F,x+.6,L-.6,{fh,fl:[0],y0:.75,wh:1.5,k:.1,bay:4.6,ww:1.8});}
    else plain(F,L);}
  /* 지붕의 태양광 판(하늘 사진: 남쪽 동 둘, 북쪽 동 하나)과 실외기 */
  const tilt=(F,a0,a1,d0,d1)=>tiltsolar(P,C,F,H,a0,a1,d0,d1,1.1,3.6);
  {const F=S.F,L=S.L;tilt(F,1,L*.5-1.2,1.2,11.8);tilt(F,L*.6,L-1.2,1.2,11.8);const w1=C('#e6e8e8'),w2=C('#7d848a');for(let i=0;i<4;i++)for(let j=0;j<2;j++){F.box(L*.505+i*2,L*.505+i*2+1.6,8+j*2.2,9.4+j*2.2,H,H+1.9,w1);F.box(L*.505+i*2+.2,L*.505+i*2+1.4,7.94+j*2.2,8+j*2.2,H+.3,H+1.5,w2);}}
  {const F=NS.F;tilt(F,1,NS.L-1,2,15);}
  return true;}

/* 한율초: 굵고 둥근 짙은 회색 테를 두른 체육관 동, 서쪽에 붙은 색 띠 무늬 낮은 동(아래는 기둥 사이 주차장), 주황 벽돌 5층 본관과 색 창틀 */
function hanyul(b,G,A){const K=schoolKit(b,G,A),{C,win,pan,rows,near,P,pts}=K,H=b.h,og=C('#c69a7d'),og2=C('#ae846d'),fr=C('#98a1ab'),wl=C('#e6ddd0'),cap=C('#c9b7a4'),bk=C('#948e8a'),fh=3.5,HG=19;
  const near2=(x,z)=>{let k=0,m=1e9;pts.forEach((v,i)=>{const d=Math.hypot(v[0]-x,v[1]-z);if(d<m){m=d;k=i;}});return pts[k];};
  const S=near(-1499.6,-430.6),GE=near(-1482.5,-445),SW=near(-1508,-451.5),F=S.F,L=S.L,a0=6.5,GD=GE.L,pE=near2(-1486.9,-427.2),pNE=near2(-1478.1,-462.9),p7=near2(-1503.7,-469),p6=near2(-1512.3,-434);
  /* 본관: 지도 윤곽에서 체육관 동을 뺀 나머지 */
  const main=pts.filter(v=>v!==pE&&v!==pNE&&v!==p7&&v!==p6);prism(P,main,0,H,og,{noTop:1});rim(P,main,H,H+.7,.3,cap);flatRoof(P,main,H+.02,C('#b4b1aa'));
  const y0=f=>fh*f+1.1,line=(e,a,c,o)=>{o=o||{};const m=Math.max(1,Math.round((c-a)/(o.bay||4))),w=(c-a)/m;for(let f=o.f0||0;f<5;f++){for(let i=0;i<m;i++){if(o.skip&&o.skip(i,f))continue;win(e.F,a+i*w+w*.14,a+(i+1)*w-w*.14,y0(f),y0(f)+1.55,o.k||0,4);}pan(e.F,a,c,y0(f)-.24,y0(f)-.09,.12+(o.k||0),wl);}};
  const SF=near(-1450.2,-504),CE=near(-1475.5,-488.6);
  for(const e of K.E){const L2=e.L;if(e===S||e===GE||e===SW||L2<4.5)continue;if(e.x>-1501&&e.x<-1481&&e.z>-469&&e.z<-463)continue;
    if(e===SF){/* 남쪽 면(운동장 쪽): 학교 이름, 짙은 회색 띠, 노랑·초록·파랑·빨강 창틀 */
      const G2=e.F,w=L2/11,dg=C('#6f757d'),fm=(i0,i1,f,h,col)=>{const x0=w*i0+.1,x1=w*i1-.1,yb=y0(f)-.55,yt=y0(f)+h,c=C(col);G2.box(x0,x1,-.34,0,yt-.36,yt,c);G2.box(x0,x1,-.34,0,yb,yb+.36,c);G2.box(x0,x0+.4,-.34,0,yb+.36,yt-.36,c);G2.box(x1-.4,x1,-.34,0,yb+.36,yt-.36,c);};
      line(e,.2,L2-.2,{bay:w,skip:(i,f)=>f===4&&i<8});for(let f=1;f<5;f++)pan(G2,0,L2+.05,fh*f-.02,fh*f+.42,.06,f>2?dg:og2);
      G2.text('한 율 초 등 학 교','S',w*4.6,-.06,H-1.75,16.5,1.75,'#33406f','#c69a7d');G2.pattern('S',w*4.6-10.6,w*4.6-9,-.06,H-2.55,H-.95,(q,wd,h)=>{q.fillStyle='#c69a7d';q.fillRect(0,0,wd,h);q.fillStyle='#f1efe9';q.beginPath();q.arc(wd/2,h/2,wd*.46,0,7);q.fill();q.strokeStyle='#8a93a5';q.lineWidth=wd*.05;q.beginPath();q.arc(wd/2,h/2,wd*.36,0,7);q.stroke();},64,64);
      fm(4,6,3,2,'#d9b32e');fm(6,8,3,2,'#3f7f56');fm(9,11,3,2,'#33479a');fm(1,4,2,2,'#c23f33');}
    else{const lng=L2>12;line(e,.4,L2-.4,{bay:4.1,skip:(i,f)=>lng&&!f&&e===CE&&i===3});if(lng)for(let f=1;f<5;f++)pan(e.F,0,L2,fh*f+.12,fh*f+.3,.08,wl);}
    pan(e.F,-.02,L2+.02,0,.7,.06,og2);}
  {/* 본관 현관(안쪽 모퉁이): 하늘색 날개 모양 지붕 */const e=CE,G2=e.F,bl=C('#8cc4d8'),b2=C('#6fb0c9'),m=e.L-7;G2.box(m-2.6,m+2.6,-.16,.02,0,2.9,C('#2a2f36'));G2.quad('glassw','S',m-2.4,m+2.4,-.2,.08,2.8,[120,135,150],4,1);G2.box(m-4.2,m+4.2,-4.2,0,3.2,3.5,bl);G2.box(m-5.4,m+2.6,-3.1,-1.7,3.5,3.95,b2);G2.box(m-1.2,m+4.8,-4.6,-3.6,3.5,3.8,bl);for(const u of[m-3.6,m+3.4])G2.cyl?G2.cyl(u,-3.7,-1,.16,4.2,wl):G2.box(u,u+.24,-3.8,-3.6,-1,3.2,wl);}
  /* 체육관: 둥근 모서리의 굵은 테를 길게 뽑는다. a 는 서쪽에서 동쪽, d 는 북쪽(안쪽)으로 */
  const prof=(x0,x1,yb,yt,r)=>{const q=[];const arc=(cx,cy,t0)=>{for(let i=0;i<=5;i++){const t=(t0+i*18)*Math.PI/180;q.push([cx+Math.cos(t)*r,cy+Math.sin(t)*r]);}};arc(x1-r,yb+r,-90);arc(x1-r,yt-r,0);arc(x0+r,yt-r,90);arc(x0+r,yb+r,180);return q;},n3=(da,dy)=>{const u=F.W(1,0),v=F.W(0,0),l=Math.hypot(da,dy)||1;return[(u[0]-v[0])*da/l,dy/l,(u[1]-v[1])*da/l];},sk=(()=>{const o=F.W(0,0),u=F.W(1,0),v=F.W(0,1),x=pNE[0]-o[0],z=pNE[1]-o[1];return(x*(u[0]-o[0])+z*(u[1]-o[1])-L)/(x*(v[0]-o[0])+z*(v[1]-o[1]));})(),W3=(a,y,d)=>{const c=F.W(a+Math.max(0,d)*sk,d);return[c[0],y,c[1]];},vN=F.W(0,1),v0=F.W(0,0),fw=[-(vN[0]-v0[0]),0,-(vN[1]-v0[1])];
  const yb=4.2,D0=-.95,out=prof(a0,L+.1,yb,HG,1.5),inn=prof(a0+1.05,L-1,yb+1.05,HG-1.05,.55),n=out.length;
  for(let i=0;i<n;i++){const p=out[i],q=out[(i+1)%n],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l>.01)quad4(P,[W3(p[0],p[1],D0),W3(q[0],q[1],D0),W3(q[0],q[1],GD-.05),W3(p[0],p[1],GD-.05)],n3(q[1]-p[1],-(q[0]-p[0])),fr);
    const r=inn[i],s=inn[(i+1)%n];quad4(P,[W3(p[0],p[1],D0),W3(q[0],q[1],D0),W3(s[0],s[1],D0),W3(r[0],r[1],D0)],fw,C('#a7afb8'));if(Math.hypot(s[0]-r[0],s[1]-r[1])>.01)quad4(P,[W3(r[0],r[1],D0),W3(s[0],s[1],D0),W3(s[0],s[1],.02),W3(r[0],r[1],.02)],n3(-(s[1]-r[1]),s[0]-r[0]),fr);}
  {const c=(L+a0)/2;/* 북쪽 끝 벽 */const k=P.p.length/3,q=out.map(p=>W3(p[0],p[1],GD-.05)),nb=fw.map(v=>-v);q.forEach(v=>P.v(v[0],v[1],v[2],nb[0],0,nb[2],0,0,C('#8d949b')));for(let i=1;i<n-1;i++)P.i.push(k,k+i+1,k+i);
    /* 끝 벽 안쪽: 붉은 벽돌 → 짙은 벽돌, 색 판 띠, 세로 살 판 */const x0=a0+1,x1=L-.95,xb=x0+3.1;F.box(x0,xb,0,.3,yb+1,HG-1,C('#bd8a75'));F.box(xb,x1,.05,.3,yb+1,HG-1,bk);
    F.box(xb,x1,-.06,.05,yb+1,8.6,C('#6a7078'));for(let a=xb+.1;a<x1-.1;a+=.42)F.box(a,a+.08,-.12,-.06,yb+1,8.6,C('#858b93'));F.box(xb,x1,-.16,.05,8.6,8.85,wl);win(F,xb+4.2,x1-1,6.1,7.7,.12,7);win(F,xb+2.2,xb+4,6.1,7.7,.12,2);
    F.box(xb,x1,-.16,.05,10.1,10.28,wl);F.quad('glassw','S',xb+.3,x1-.3,-.04,10.35,11.7,[190,200,212],15,1);F.quad('glassw','S',xb+.3,x1-.3,-.04,13.5,14.9,[190,200,212],15,1);F.box(xb,x1,-.16,.05,14.95,15.12,wl);
    const cs=['#c4433c','#7a828a','#e2c22c','#7a828a','#33519a','#7a828a','#e2c22c','#7a828a','#7a828a','#33519a','#7a828a','#e2c22c','#c4433c','#7a828a','#7a828a','#2f7a55'],wd=(x1-xb-.2)/cs.length;cs.forEach((s,i)=>F.box(xb+.1+i*wd,xb+.1+(i+1)*wd,-.1-(i%3)*.05,.05,11.75,13.45,C(s)));
    /* 아래층: 기둥과 색 벽(기둥 사이로 들여다보인다) */
    const E2=GE.F,LE=GE.L;F.box(a0+1.5,L-3.2,7,GD-.3,-.5,yb,C('#6b7178'));F.box(L-1.1,L-.15,.1,1.1,-1,yb,wl);F.box(a0+.2,a0+1.2,.1,1.1,-1,yb,C('#bd8a75'));F.box((a0+L)/2-.4,(a0+L)/2+.4,.2,1,-1,yb,wl);
    /* 동쪽 아래층의 색 판: 초록·회색·빨강, 노란 틀 속 빨강·회색·파랑 판과 창 */
    const px=[[0,3,'#2f6b4f'],[3,5.6,'#6b7178'],[5.6,9.2,'#c0392f'],[9.2,10.6,'#e2c22c'],[10.6,12.4,'#c0392f'],[12.4,14.2,'#8d949b'],[14.2,16,'#e2c22c'],[16,18.6,'#c0392f'],[18.6,20,'#33519a'],[20,23,'#8d949b'],[23,26,'#c0392f'],[26,LE-.4,'#2f6b4f']];
    for(const[u,v,s]of px)E2.box(u+.5,v+.5,u<9.2?3.2:.25,u<9.2?3.5:.6,-.5,yb,C(s));E2.box(9.6,10,.25,3.4,-.5,yb,C('#e2c22c'));for(const u of[12,15.4,20.6,24.6])E2.quad('glassw','S',u,u+2,.2,1.2,2.8,[140,155,170],2,1);
    /* 동쪽 옆벽: 은회색 골판, 붉은 벽돌, 색 띠 무늬가 든 둥근 판 */
    E2.pattern('S',1.6,LE-.6,-.26,yb+1.3,HG-1.6,(q,w,h)=>{const sx=w/(LE-2.2),sy=h/(HG-2.9-yb),X=a=>(a-1.6)*sx,Y=y=>h-(y-yb-1.3)*sy;q.fillStyle='#bcc1c6';q.fillRect(0,0,w,h);q.fillStyle='rgba(86,94,102,.42)';for(let y=0;y<HG;y+=.24)q.fillRect(0,h-y*sy,w,sy*.07);
      q.fillStyle='#c49680';q.beginPath();q.moveTo(X(7),h);q.lineTo(X(7),Y(16.6));q.lineTo(X(24.6),Y(16.6));q.lineTo(X(31),Y(12.4));q.lineTo(X(31),h);q.fill();q.save();q.clip();q.fillStyle='rgba(105,58,40,.25)';for(let y=0;y<HG;y+=.2)q.fillRect(0,h-y*sy,w,sy*.05);q.restore();
      q.beginPath();q.moveTo(X(16),Y(8.7));q.lineTo(X(18.4),Y(12.6));q.quadraticCurveTo(X(19),Y(13.2),X(20),Y(13.1));q.lineTo(X(LE-.6),Y(11));q.lineTo(X(LE-.6),Y(8.7));q.closePath();q.save();q.clip();q.fillStyle='#d8d4bd';q.fillRect(0,0,w,h);
      const cs=['#c9543a','#8fb98e','#d9bb35','#7c8a99','#c9543a','#d9bb35','#8fb98e'];let k=0;for(let r=0;r<10;r++)for(let c=0;c<8;c++){if((r*5+c*3)%7<3){q.fillStyle=cs[(k++)%7];q.fillRect(X(16+c*2.6),Y(13.2-r*.46),2.6*sx,.44*sy);}q.strokeStyle='rgba(120,116,100,.5)';q.lineWidth=1.5;q.strokeRect(X(16+c*2.6),Y(13.2-r*.46),2.6*sx,.46*sy);}q.restore();q.strokeStyle='#eceae0';q.lineWidth=4;q.stroke();
      const wn=(a,y,ww,hh,m)=>{q.fillStyle='#e4e2dc';q.fillRect(X(a-.1),Y(y+hh+.1),(ww+.2)*sx,(hh+.2)*sy);q.fillStyle='#46505c';for(let i=0;i<m;i++)q.fillRect(X(a+i*ww/m+.05),Y(y+hh),(ww/m-.1)*sx,hh*sy);};
      for(const a of[7.6,8.9,11.6,12.4,13.2])wn(a,14.6,.5,1.35,1);wn(18.4,14.5,6,1.3,6);wn(7.5,10,3.2,1.6,3);wn(12,10,3,1.6,3);wn(7.2,6.1,3.6,1.6,4);wn(12,6.1,3,1.6,3);wn(17,6.1,3.2,1.6,3);wn(22,6.1,3.2,1.6,3);wn(27,6.1,3.2,1.6,3);},2048,768);
    /* 서쪽 옆벽(낮은 동 위로 보이는 부분): 회색 판에 흰색·연회색 세로 판, 작은 색 네모 */
    const W2=SW.F,LW=SW.L,kd=a0-.02;/* 틀 SW 의 a: 밖(서쪽)에서 볼 때 왼쪽(북쪽) → 오른쪽(남쪽), 낮은 동 너비만큼 안쪽 */
    W2.box(1.4,LW-1.4,kd-.12,kd+.1,10.6,HG-1.6,C('#a9b0b8'));for(let y=11.4;y<HG-1.7;y+=.62)W2.box(1.4,LW-1.4,kd-.16,kd-.12,y,y+.08,C('#979fa7'));
    const vs=['#d6d3cb','#7f8790','#c9b9ad','#d6d3cb','#7f8790','#d6d3cb','#c9b9ad','#7f8790'];for(let i=0;i<15;i++){const a=5+i*1.75,h=i%5===4?4.4:2.6+(i%3)*.5;W2.box(a,a+.95,kd-.2,kd,10.7,10.7+h,C(vs[i%8]));}[[8.5,'#c4433c'],[12,'#33519a'],[17.2,'#c4433c'],[22.5,'#e2c22c'],[27.8,'#c4433c'],[30.2,'#2f7a55']].forEach(([a,s],i)=>W2.box(a+.05,a+.95,kd-.24,kd,11.6+(i%3)*.7+(i===5?2.2:0),12.7+(i%3)*.7+(i===5?2.2:0),C(s)));
    /* 낮은 동: 크림색 판에 빨강·노랑·초록·남회색 가로 띠, 아래는 기둥 사이 주차장 */
    const yA=3.35,yT=10.7,cr=C('#d3d0c0');W2.box(.3,LW-.7,0,a0,yA,yT,cr);W2.box(.2,LW-.55,-.15,a0,yT,yT+.35,C('#6a7078'));W2.box(.25,LW-.6,-.1,a0,yA-.3,yA,wl);W2.box(.4,LW-6,3.4,a0+1.6,-.5,yA,C('#7b8087'));for(let i=0;i<6;i++)W2.box(LW-1.65-i*6.7,LW-1-i*6.7,.2,.85,-1.2,yA,wl);for(let i=0;i<2;i++)W2.box(LW-1.5-i*4.2,LW-.9-i*4.2,5,5.6,-1.2,yA,wl);
    const cs2=['#c9543a','#d9bb35','#8fb98e','#6f7d8d'],boards=(q,w,h,LL)=>{const sx=w/LL,sy=h/(yT-yA);q.fillStyle='#d3d0c0';q.fillRect(0,0,w,h);const rn=16,rh=h/rn,cw=2.45*sx;let k=0;for(let r=0;r<rn;r++)for(let c=0;c*cw<w;c++){const t=(r*11+c*7+((r*c)%5)*3)%13;if(t<3||(!r&&t<8)){q.fillStyle=cs2[(k++*3+c)%4];q.fillRect(c*cw,r*rh,cw,rh*.94);}q.fillStyle='rgba(110,106,92,.35)';q.fillRect(c*cw,r*rh+rh*.94,cw,rh*.06);if(!r)q.fillRect(c*cw,0,2,h);}};
    W2.pattern('S',.3,LW-.7,-.04,yA,yT,(q,w,h)=>boards(q,w,h,LW-1),2048,512);F.pattern('S',0,a0,.62,yA,yT,(q,w,h)=>boards(q,w,h,a0),512,512);
    for(const[u,v]of[[1.2,2.4],[3,4.2],[4.9,6.1],[7,8.2],[9.4,12.4],[14,16.6],[18.2,21.2],[23,26],[28,31],[32.6,34.8]])win(W2,u,v,6.2,7.9,.1,Math.max(1,Math.round((v-u)/1)));F.box(2,5,.5,.7,6.1,8,C('#e8ebed'));F.quad('glassw','S',2.1,4.9,.46,6.2,7.9,[205,215,228],3,1);
    /* 낮은 동 지붕의 기계와 은색 통 */F.box(3,5.6,14,17.5,yT+.35,yT+1.9,C('#aeb6bd'));F.box(1.2,2.4,20,21.4,yT-.6,yT+1.5,C('#c3c9cd'));F.box(2,5,28,33,yT+.35,yT+1.2,C('#9fb0bd'));}
  /* 본관 옥상 계단실 */
  {const G2=SF.F;G2.box(SF.L*.7,SF.L*.7+6,6,11,H,H+2.6,og);G2.box(-9,-3,4,9,H,H+2.6,C('#8d949b'));}
  return true;}
/* ---------- 40.2판: 학교 문 ----------
   u 는 밖에서 볼 때 왼쪽→오른쪽, v 는 안쪽. 0 한율초(굽은 회색 테 문기둥 둘과 접이문), 1 목동중(높낮이 다른 기둥 묶음, 경비실), 2 목동초 북쪽 문(낮은 기둥, 접이문, 말뚝).
   로드뷰에서 본 모양이고 치수는 어림이다. 안내문·현수막 글씨는 옮기지 않았다 */
function schoolgate(g,x,z,yaw,k,T,C,solid){const c=Math.cos(yaw),s=Math.sin(yaw),W=(u,v)=>[x+u*c+v*s,z+u*s-v*c],B=(u0,u1,v0,v1,y0,y1,col)=>{const p=W((u0+u1)/2,(v0+v1)/2);g.box(p[0],y0,p[1],Math.abs(u1-u0),y1-y0,Math.abs(v1-v0),typeof col==='string'?C(col):col,-yaw);};
  const n3=(u,y,v)=>[u*c+v*s,y,u*s-v*c],P3=(u,y,v)=>{const p=W(u,v);return[p[0],y,p[1]];};
  /* 비스듬한 막대: (u,y) 두 점 사이, 두께 th, 깊이 v0~v1 */
  const bar=(u0,y0,u1,y1,th,v0,v1,col)=>{const l=Math.hypot(u1-u0,y1-y0)||1,nu=-(y1-y0)/l*th/2,ny=(u1-u0)/l*th/2,A=[u0+nu,y0+ny],D=[u0-nu,y0-ny],B2=[u1+nu,y1+ny],E=[u1-nu,y1-ny],q=typeof col==='string'?C(col):col;
    quad4(g,[P3(A[0],A[1],v0),P3(B2[0],B2[1],v0),P3(E[0],E[1],v0),P3(D[0],D[1],v0)],n3(0,0,-1),q);quad4(g,[P3(A[0],A[1],v1),P3(B2[0],B2[1],v1),P3(E[0],E[1],v1),P3(D[0],D[1],v1)],n3(0,0,1),q);
    quad4(g,[P3(A[0],A[1],v0),P3(B2[0],B2[1],v0),P3(B2[0],B2[1],v1),P3(A[0],A[1],v1)],n3(nu/th*2,ny/th*2,0),q);quad4(g,[P3(D[0],D[1],v0),P3(E[0],E[1],v0),P3(E[0],E[1],v1),P3(D[0],D[1],v1)],n3(-nu/th*2,-ny/th*2,0),q);};
  const path=(p,th,v0,v1,col)=>{for(let i=0;i+1<p.length;i++){const a=p[i],b=p[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,e=th*.2/l,ux=(b[0]-a[0])*e,uy=(b[1]-a[1])*e;bar(a[0]-(i?ux:0),a[1]-(i?uy:0),b[0]+(i+2<p.length?ux:0),b[1]+(i+2<p.length?uy:0),th,v0-(i%2)*.004,v1+(i%2)*.004,col);}};/* 꺾이는 자리에 틈이 없게 조금씩 겹친다 */
  /* 접이문: 엇갈린 흰 살과 세로대, 바퀴 */
  const fold=(u0,u1,h)=>{const n=Math.max(2,Math.round(Math.abs(u1-u0)/.42)),w=(u1-u0)/n,wt=C('#e6e8e9'),gy=C('#a9afb4');for(let i=0;i<=n;i++){B(u0+i*w-.025,u0+i*w+.025,-.03,.03,.05,i%2?h:h-.08,i%2?wt:gy);if(i<n){bar(u0+i*w,.12,u0+(i+1)*w,h-.12,.05,-.05,-.02,wt);bar(u0+i*w,h-.12,u0+(i+1)*w,.12,.05,.02,.05,gy);}}solid((u0+u1)/2,0,Math.abs(u1-u0),.3,h);};
  const cyl=(u,v,y,r,h,col,r2)=>{const p=W(u,v);g.shape(new T.CylinderGeometry(r2===undefined?r:r2,r,h,10),p[0],y+h/2,p[1],1,1,1,C(col));};
  if(k===0){/* 한율초 */
    const post=(m,o,sc)=>{const U=u=>o+m*u*sc,Y=y=>y*sc,fr='#8f9aa6',gs='#cbc6bf',dk='#5b6068',gd='#c9b26a',lo=(a,b)=>[Math.min(U(a),U(b)),Math.max(U(a),U(b))];
      /* 돌 몸통(안쪽)과 짙은 네모 무늬 */const[b0,b1]=lo(0,2.5);B(b0,b1,-.45,.45,-1,Y(2.55),gs);for(let i=0;i<8;i++)for(let j=0;j<4;j++)if((i*3+j*5)%7<3){const[a,b]=lo(.12+i*.3,.12+i*.3+.2);B(a,b,-.48,.48,Y(.25+j*.58),Y(.25+j*.58+.46),dk);}
      /* 굽은 테: 바깥 다리가 비스듬히 올라가 위를 덮고 안쪽에서 아래로 꺾인다 */path([[U(4.6),-.9],[U(3.55),Y(3.2)],[U(3.3),Y(3.75)],[U(2.9),Y(4)],[U(.35),Y(4)],[U(.02),Y(3.8)],[U(-.1),Y(3.4)],[U(-.1),Y(2.9)],[U(.15),Y(2.72)],[U(2.6),Y(2.72)]],.42*sc,-.62,.62,fr);
      const[p0,p1]=lo(2.5,3.6);B(p0,p1,-.12,.12,-1,Y(3.1),'#b9b7b3');for(let i=0;i<7;i++){const[a,b]=lo(1.15+i*.24,1.15+i*.24+.12);B(a,b,-.3,.3,Y(2.85),Y(3.85),gd);}for(const u of[2.62,2.86]){const[a,b]=lo(u,u+.1);B(a,b,-.34,.34,.3,Y(3.8),gd);}
      const[c0,c1]=lo(2.5,4.5);B(c0,c1,-.62,.62,-1,.45,fr);const[a0,a1]=lo(-.05,1.2);B(a0,a1,-.62,-.45,Y(1.95),Y(2.06),fr);solid((U(-.1)+U(4.6))/2,0,4.7*sc,1.2,3);};
    post(-1,-2.7,.85);post(1,2.7,1.18);{const p=[.35,.75];B(2.7+p[0],2.7+p[1],-.5,-.44,1.15,1.6,'#c9a94e');}fold(-2.6,1.4,1.25);
    for(const u of[-6.4,-4,-.8,2.2,5])for(const v of[-5.2]){cyl(u,v,0,.26,.06,'#2a2c30');cyl(u,v,.06,.17,.68,'#2f3236',.05);cyl(u,v,.3,.125,.1,'#f0f0ee',.108);cyl(u,v,.52,.085,.08,'#f0f0ee',.07);}
    for(const[u,v]of[[-5.2,-5.2],[3.6,-5.2]])B(u-1.2,u+1.2,v-.02,v+.02,.6,.64,'#e9e9e6');}
  else if(k===1){/* 목동중: 왼쪽 기둥 묶음, 접이문, 경비실, 차 드나드는 곳, 오른쪽 기둥 묶음 */
    const gs='#cdc8c0',gl='#dedad3',rb='#bd8370',br='#b98b6c';
    B(-8.8,-7.9,-.4,.4,-1,2.4,gs);B(-7.9,-7.2,-.45,.3,-1,2.75,rb);B(-7.2,-6.3,-.4,.4,-1,3.2,gl);B(-8.9,-6.5,-.75,-.45,-1,1.55,gs);B(-8.75,-6.75,-.79,-.75,.6,1.45,'#eef1f4');B(-8.75,-6.75,-.8,-.75,1.33,1.45,'#4a6fb5');solid(-7.6,-.1,2.6,1.1,3);fold(-6.2,-3.1,1.2);
    B(-3,-2.6,-.7,.9,-1,2.45,gs);B(-2.6,-2.1,-.78,.8,-1,2.45,rb);B(-2.1,-1.5,-.7,.8,-1,2.45,br);B(-1.5,.1,-.6,1.2,-1,2.45,gl);B(-1.42,-1.05,-.64,-.6,0,2.1,'#7d8f8a');B(-.75,.02,-.66,-.6,.85,1.9,'#39424c');B(-.95,.35,-1.05,-.55,2,2.14,'#d8623a');B(-3.1,.2,-.9,1.3,2.45,2.62,'#6b7076');B(-3,.15,-.95,-.75,2.62,3.2,'#3c78bd');solid(-1.45,.2,3.2,2.1,2.6);
    B(.35,.6,-.2,.1,0,1.05,'#e2b21f');bar(.5,.95,1.6,3.6,.1,-.1,-.02,'#f0f0ec');
    B(3.3,4.1,-.4,.5,-1,2.9,gl);B(4.1,4.7,-.45,.35,-1,2.45,rb);B(4.7,5.3,-.4,.4,-1,2.6,gs);B(3.35,5.6,-.75,-.45,-1,1.45,gs);B(4.5,5.1,-.79,-.75,.55,1.3,'#eac83a');solid(4.45,-.1,2.4,1.1,3);
    for(const[u,v]of[[-1.4,-2.6],[-.1,-1.9],[.9,-1.5],[3.6,-1.5],[4.6,-1.6],[6.6,-2.6],[8.6,-3.4]]){cyl(u,v,0,.085,.8,'#2f3338');cyl(u,v,.28,.09,.12,'#e2c02c');cyl(u,v,.56,.09,.12,'#e2c02c');}}
  else{/* 목동초 북쪽 문 */
    const gs='#cbc7c1';B(-5.3,-4.85,-.25,.25,-1,1.5,gs);B(-5.42,-4.75,-.32,.32,1.5,1.6,'#b9b4ac');solid(-5.08,0,.5,.5,1.6);for(let i=0;i<7;i++)B(-4.6+i*.14,-4.54+i*.14,-.05,.05,.05,1.15,i%2?'#e6e8e9':'#a9afb4');fold(-.4,3.2,1.25);
    B(3.3,5.3,-.3,.3,-1,1.5,gs);for(const u of[3.95,4.45])B(u,u+.22,-.34,-.3,.45,1.25,'#4b4f55');solid(4.3,0,2.1,.6,1.6);
    for(const[u,v]of[[4.6,-1.6],[5.4,-2.4],[6.6,-3.4],[8.4,-4.2]]){cyl(u,v,0,.085,.8,'#2f3338');cyl(u,v,.28,.09,.12,'#e2c02c');cyl(u,v,.56,.09,.12,'#e2c02c');}for(const[u,v]of[[-7.4,-3.6],[-9.4,-4.2]])cyl(u,v,0,.075,.85,'#e2b21f');}}
return{parktower,schoolgate,mokdongE,mokdongM,hanyul,hyeonmin,sindongE,sindongM,brickramp,rampbox,mall,ieumteo,greenroof,annex,rampcover,lettersign,terrace,ugpark,civic,fire,post,police,podium,emart,slatbox,brick3,lawnroof,signtower,whitebox,roundfin,toilet,hall,hut,ground,fronts,frontFrame};
})();
