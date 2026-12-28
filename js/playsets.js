/* 38판(5차): 다올공원 놀이터의 놀이기구. 선생님이 주신 사진(숲놀이터, 모험놀이터, 물놀이터, 물놀이터 북서쪽 놀이터)을 눈으로 보고
   종류와 색을 맞춘 것이다. 사진은 저장소에 넣지 않았다. 크기와 자리는 어림이다(data/overrides 가 아니라 tools/build_data.py 의 놀이터 대목에 자리가 있다).
   world.js 의 playground() 가 놀이기구 하나마다 PlaySets.draw(종류 번호, 도구 묶음)을 부른다. 여기서 그렸으면 true 를 돌려준다. */
(()=>{'use strict';
window.PlaySets={draw(t,k){const f=SET[t];if(!f)return false;f(mk(k));return true;}};
/* 가볍게 그리기: 기둥과 통 미끄럼틀의 공은 면이 적은 도형을 쓴다(멀리서 보는 놀이기구라 차이가 거의 없다) */
const SPL=new THREE.SphereGeometry(1,8,6),CYL=new THREE.CylinderGeometry(1,1,1,7),NUB=new THREE.SphereGeometry(1,5,3);      /* NUB: 암벽 손잡이처럼 아주 작은 것(면 20개) */
/* 도구: L(u,y,v) = 놀이기구 안쪽 자리를 세상 자리로. beam = 두 점을 잇는 네모 막대(기울어진 것도 됨). */
function mk(k){const{g,x,z,yaw,at,C}=k,L=(u,y,v)=>{const q=at(u,v);return[q[0],y,q[1]];};
  const quad=(P,n,col)=>{const i0=g.v(P[0][0],P[0][1],P[0][2],n[0],n[1],n[2],0,0,col);for(let i=1;i<4;i++)g.v(P[i][0],P[i][1],P[i][2],n[0],n[1],n[2],0,0,col);
    const ax=P[1][0]-P[0][0],ay=P[1][1]-P[0][1],az=P[1][2]-P[0][2],bx=P[3][0]-P[0][0],by=P[3][1]-P[0][1],bz=P[3][2]-P[0][2];
    if((ay*bz-az*by)*n[0]+(az*bx-ax*bz)*n[1]+(ax*by-ay*bx)*n[2]>0)g.i.push(i0,i0+1,i0+2,i0,i0+2,i0+3);else g.i.push(i0,i0+2,i0+1,i0,i0+3,i0+2);};
  const beam=(a,b,w,col,h)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(d[0],d[1],d[2])||1;d[0]/=l;d[1]/=l;d[2]/=l;const r=Math.abs(d[1])>.97?[1,0,0]:[0,1,0];
    let s=[d[1]*r[2]-d[2]*r[1],d[2]*r[0]-d[0]*r[2],d[0]*r[1]-d[1]*r[0]];const sl=Math.hypot(s[0],s[1],s[2])||1;s=[s[0]/sl,s[1]/sl,s[2]/sl];
    const u=[s[1]*d[2]-s[2]*d[1],s[2]*d[0]-s[0]*d[2],s[0]*d[1]-s[1]*d[0]],hw=w/2,hh=(h||w)/2,c=(p,i,j)=>[p[0]+s[0]*hw*i+u[0]*hh*j,p[1]+s[1]*hw*i+u[1]*hh*j,p[2]+s[2]*hw*i+u[2]*hh*j],ng=v=>[-v[0],-v[1],-v[2]];
    quad([c(a,1,-1),c(a,1,1),c(b,1,1),c(b,1,-1)],s,col);quad([c(a,-1,-1),c(a,-1,1),c(b,-1,1),c(b,-1,-1)],ng(s),col);
    quad([c(a,-1,1),c(a,1,1),c(b,1,1),c(b,-1,1)],u,col);quad([c(a,-1,-1),c(a,1,-1),c(b,1,-1),c(b,-1,-1)],ng(u),col);
    if(Math.min(w,h||w)>=.14){quad([c(a,-1,-1),c(a,1,-1),c(a,1,1),c(a,-1,1)],ng(d),col);quad([c(b,-1,-1),c(b,1,-1),c(b,1,1),c(b,-1,1)],d,col);}};      /* 가는 막대는 끝 면을 생략 */
  const lb=(u0,y0,v0,u1,y1,v1,w,col,h)=>beam(L(u0,y0,v0),L(u1,y1,v1),w,col,h);      /* 안쪽 자리로 쓰는 막대 */
  const post=(u,v,h,r,col,y0)=>{const q=at(u,v);g.shape(r>.3?k.CY:CYL,q[0],(y0||0)+h/2,q[1],r,h,r,col);};
  const bx=(u,y,v,w,h,d,col,dy)=>{const q=at(u,v);g.box(q[0],y,q[1],w,h,d,col,yaw+(dy||0));};
  const ball=(u,y,v,rx,ry,rz,col)=>{const q=at(u,v);g.shape(SPL,q[0],y,q[1],rx,ry,rz,col,yaw);};
  /* 통 미끄럼틀: 점들을 따라 공을 이어 놓는다. 색을 번갈아 써서 마디진 통처럼 보이게 한다 */
  const tube=(pts,r,cols,n)=>{let tot=0;const sg=[];for(let i=0;i+1<pts.length;i++){const l=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1],pts[i+1][2]-pts[i][2]);sg.push(l);tot+=l;}
    const m=n||Math.max(4,Math.round(tot/(r*.9)));for(let j=0;j<m;j++){let d=(j+.5)/m*tot,i=0;while(i<sg.length-1&&d>sg[i]){d-=sg[i];i++;}const f=d/sg[i],a=pts[i],b=pts[i+1],q=at(a[0]+(b[0]-a[0])*f,a[2]+(b[2]-a[2])*f);
      g.shape(SPL,q[0],a[1]+(b[1]-a[1])*f,q[1],r,r,r,cols[Math.floor(j*cols.length*2/m)%cols.length]);}};
  /* 난간 달린 다리나 비탈길: 바닥 널, 양쪽 살과 손잡이 */
  const walk=(u0,y0,v0,u1,y1,v1,w,fc,rc,hc)=>{const du=u1-u0,dv=v1-v0,l=Math.hypot(du,dv)||1,nu=-dv/l,nv=du/l;lb(u0,y0,v0,u1,y1,v1,w,fc,.1);
    for(const sd of[-1,1]){const o=sd*w/2;lb(u0+nu*o,y0+.95,v0+nv*o,u1+nu*o,y1+.95,v1+nv*o,.07,hc||rc);const n=Math.max(2,Math.round(l/.6));for(let i=0;i<=n;i++){const f=i/n;post(u0+du*f+nu*o,v0+dv*f+nv*o,.92,.035,rc,y0+(y1-y0)*f);}}};
  /* 세모 천: 세상 자리 세 점(양쪽에서 보인다) */
  const sail=(P,col)=>{for(const f of[1,-1]){const i0=g.v(P[0][0],P[0][1],P[0][2],0,f,0,0,0,col);g.v(P[1][0],P[1][1],P[1][2],0,f,0,0,0,col);g.v(P[2][0],P[2][1],P[2][2],0,f,0,0,0,col);const cy=(P[1][2]-P[0][2])*(P[2][0]-P[0][0])-(P[1][0]-P[0][0])*(P[2][2]-P[0][2]);if(cy*f>0)g.i.push(i0,i0+1,i0+2);else g.i.push(i0,i0+2,i0+1);}};
  return Object.assign({},k,{L,quad,beam,lb,post,bx,ball,tube,walk,sail});}

const SET={};
/* ───────── 숲놀이터 ───────── */
/* 30: 기울어진 나무 집 놀이대와 갈색 통 미끄럼틀(색색 널 벽, 갈색 널 지붕, 울타리 두른 마루, 초록 고깔 기둥) */
SET[30]=o=>{const{g,C,lb,post,bx,tube,hillAt,x,z}=o,wd=C('#6f4a33'),wd2=C('#8a5f40'),rf=C('#6a4630'),st=['#f0e2a8','#e7b94a','#c96a3a','#8a5a3a','#f0e2a8','#d98a3c'].map(C);
  g.base=hillAt(x,z);
  for(const[u,v]of[[-1.3,-1.2],[1.3,-1.2],[1.3,1.2],[-1.3,1.2]])post(u,v,1.8,.12,wd);bx(0,1.7,0,3.1,.12,2.9,wd2);
  /* 몸통: 위로 갈수록 한쪽으로 밀려 기울어져 보인다. 앞뒤 벽은 색색 널 */
  for(let i=0;i<5;i++){const s=i*.1;bx(s,1.82+i*.48,0,2.6,.48,2.4,wd2);for(const sd of[-1,1])for(let j=0;j<7;j++)bx(-1.11+j*.37+s,1.82+i*.48,sd*1.22,.35,.48,.05,st[(j+((i/2)|0))%6]);}
  for(const sd of[-1,1])bx(.3,2.7,sd*1.26,.8,.65,.04,C('#3b3f45'));      /* 창 */
  lb(-1.8,4.05,0,.5,5.35,0,3.2,rf,.13);lb(.5,5.35,0,2.3,4.3,0,3.2,rf,.13);      /* 지붕 두 장(한쪽이 더 길어 기울어져 보인다) */
  bx(2.85,1.7,0,2.6,.12,2.3,wd2);for(const v of[-1,1])for(let i=0;i<9;i++)bx(1.7+i*.29,1.82,v*1.12,.1,.9,.05,wd);for(const v of[-1,1])bx(2.85,2.7,v*1.12,2.6,.07,.07,wd);
  for(const[u,v]of[[1.65,-1.15],[4.1,-1.15],[4.1,1.15],[1.65,1.15]])post(u,v,2.85,.1,wd);
  {const q=o.at(4.1,-1.15);g.shape(o.CO,q[0],3.35,q[1],.34,1,.34,C('#3f9a5a'));}      /* 초록 고깔 */
  for(const[u,v,h]of[[-2.5,-1.7,3.5],[4.9,1.8,3.1]]){post(u,v,h,.1,C('#7a5236'));bx(u+.2,h-.15,v,.75,.16,.2,C('#7a5236'),.4);}      /* 새 모양 머리의 통나무 기둥 */
  tube([[4.3,2.1,.2],[5.9,1.5,.9],[7.2,.8,1.5],[8,.48,1.85]],.44,[C('#6a3f2c'),C('#6a3f2c'),C('#aebcc2'),C('#6a3f2c')]);
  for(let i=0;i<7;i++)bx(-1.9-i*.36,1.45-i*.24,0,.4,.1,1.2,wd2);      /* 뒤쪽 계단 */
  bx(1.1,.9,-1.45,.16,1.6,.05,C('#e0b23c'));g.base=null;};
/* 31: 새싹 모양 초록 기둥 무리 */
SET[31]=o=>{const{g,C,post,ball,bx,hillAt,moundAt,at,rand,x,z}=o,gr=C('#5fb347');
  for(let i=0;i<9;i++){const a=i*2.4,r=.6+rand(x+i,z)*2.6,u=Math.cos(a)*r,v=Math.sin(a)*r,h=1.4+rand(z,x+i)*1.1,q=at(u,v);g.base=hillAt(q[0],q[1])+moundAt(q[0],q[1]);post(u,v,h,.07,gr);ball(u+.14,h+.02,v,.2,.11,.11,gr);ball(u+.3,h-.08,v,.1,.1,.1,gr);}g.base=null;};
/* 32: 색 기둥 숲(초록·연두·갈색 기둥이 둥글게 서 있다) */
SET[32]=o=>{const{g,C,post,hillAt,moundAt,at,rand,x,z}=o,cs=['#3f9a4a','#a9c93a','#8a5a3a','#2f7f45','#c6d84a'].map(C);
  for(let i=0;i<18;i++){const a=i/18*6.283+rand(x,i)*.2,r=2.9+rand(i,z)*1.1,u=Math.cos(a)*r,v=Math.sin(a)*r,q=at(u,v);g.base=hillAt(q[0],q[1])+moundAt(q[0],q[1]);post(u,v,1.3+rand(x+i,z+i)*1.1,.11,cs[i%5]);}g.base=null;};
/* 33: 초록 고깔 의자와 공 의자(붉은 받침) */
SET[33]=o=>{const{g,C,at,hillAt,x,z}=o,rd=C('#a8433a'),g1=C('#3f9a5a'),g2=C('#2a5f3d');g.base=hillAt(x,z);
  {const q=at(-.8,0);g.shape(o.CY,q[0],.11,q[1],.24,.22,.24,rd);[[.4,g1],[.34,g2],[.27,g1],[.2,g1]].forEach(([r,c],i)=>g.shape(o.CY,q[0],.31+i*.17,q[1],r,.17,r,c));}
  {const q=at(.8,.3);g.shape(o.CY,q[0],.11,q[1],.2,.22,.2,rd);g.shape(o.SP,q[0],.55,q[1],.38,.36,.38,g1);g.shape(o.SP,q[0]+.1,.82,q[1],.16,.12,.16,g1);}g.base=null;};
/* 34: 통나무 그물 오르기 틀(주황빛 통나무 두 짝과 가로 통나무, 밧줄 그물) */
SET[34]=o=>{const{g,C,lb,hillAt,x,z}=o,lg=C('#b5733f'),lg2=C('#c98a4a'),rp=C('#d8c08a');g.base=hillAt(x,z);
  for(const u of[-2,2]){lb(u,0,-1.5,u,2.7,0,.2,lg);lb(u,0,1.5,u,2.7,0,.2,lg);lb(u,1.2,-.84,u,1.2,.84,.14,lg2);}
  lb(-2.3,2.7,0,2.3,2.7,0,.2,lg);lb(-2.6,0,.2,-2,2.9,0,.16,lg2);lb(2.7,0,-.3,2,3,0,.16,lg2);
  for(let i=0;i<=8;i++)lb(-1.8+i*.45,0,-1.45,-1.8+i*.45,2.65,-.03,.04,rp);for(let j=1;j<6;j++){const f=j/6;lb(-1.9,2.7*f,-1.5*(1-f),1.9,2.7*f,-1.5*(1-f),.04,rp);}
  lb(-2,.5,1.2,2,.5,1.2,.14,lg2);lb(-2,1.5,.68,2,1.5,.68,.14,lg2);g.base=null;};
/* 35: 통나무 그루터기 둥근 자리(노란 바닥 위, 가운데 키 큰 통나무) */
SET[35]=o=>{const{g,C,post,at,hillAt,rand,x,z}=o,lg=C('#8a5a36'),tp=C('#c79a62');g.base=hillAt(x,z);
  const st=(u,v,h)=>{post(u,v,h,.23,lg);const q=at(u,v);g.shape(CYL,q[0],h+.02,q[1],.21,.04,.21,tp);};
  for(let i=0;i<22;i++){const a=i/22*6.283;st(Math.cos(a)*3.7,Math.sin(a)*3.7,.3+rand(x+i,z)*.3);}for(let i=0;i<7;i++){const a=i/7*6.283+.3;st(Math.cos(a)*1.5,Math.sin(a)*1.5,.28+rand(z,i)*.25);}
  post(0,0,3,.17,lg);o.lb(0,2.5,0,.7,2.9,.2,.1,lg);g.base=null;};
/* 36: 통나무 균형 놀이(통나무 다리, 초록 디딤판, 밧줄 사다리, 높은 기둥) */
SET[36]=o=>{const{g,C,lb,post,at,hillAt,x,z}=o,lg=C('#b5733f'),gn=C('#4fae5a'),rp=C('#d8c08a');g.base=hillAt(x,z);
  post(-5.2,0,1.5,.12,lg);lb(-5.2,.35,0,-2.6,.35,.5,.2,lg);for(const u of[-4.4,-3.2])post(u,(u+5.2)/2.6*.5,.3,.09,lg);
  for(let i=0;i<4;i++){const u=-2+i*.8,v=.6-(i%2)*.7,h=.3+i*.14;post(u,v,h,.08,lg);const q=at(u,v);g.shape(o.CY,q[0],h+.04,q[1],.26,.08,.26,gn);}
  for(const u of[1.4,4.2])for(const v of[-.5,.5])post(u,v,2.2,.1,lg);for(const v of[-.5,.5])lb(1.4,2.1,v,4.2,2.1,v,.12,lg);
  for(let i=0;i<7;i++)lb(1.6+i*.4,.75,-.45,1.6+i*.4,.75,.45,.07,rp);for(const v of[-.45,.45])lb(1.4,.75,v,4.2,.75,v,.05,rp);for(let i=0;i<7;i++)for(const v of[-.45,.45])lb(1.6+i*.4,.75,v,1.6+i*.4,2.1,v,.025,rp);
  lb(4.2,.9,0,6,0,.4,.16,lg);g.base=null;};
/* 37: 통나무 틀 두 짝(그물 침대가 걸린 틀, 초록 층층 디딤판이 달린 틀) */
SET[37]=o=>{const{g,C,lb,post,bx,hillAt,x,z}=o,lg=C('#8f5b34'),gn=C('#63b548'),rp=C('#d8c08a');g.base=hillAt(x,z);
  for(const[u,v]of[[-3.6,-.9],[-1.6,-.9],[-1.6,.9],[-3.6,.9]])post(u,v,2.7,.11,lg);lb(-3.6,2.3,-.9,-1.6,2.3,-.9,.12,lg);lb(-3.6,2.3,.9,-1.6,2.3,.9,.12,lg);lb(-3.6,1.2,-.9,-3.6,1.2,.9,.12,lg);lb(-1.6,1.2,-.9,-1.6,1.2,.9,.12,lg);
  lb(-3.5,1.15,0,-1.7,1.15,0,1.5,rp,.04);lb(-3.9,2.75,-.9,-3.3,3,-1,.1,lg);bx(-1.6,2.7,.9,.3,.34,.3,C('#a8754a'));
  for(const[u,v]of[[1.6,-.8],[3.6,-.8],[2.6,.9]])post(u,v,2.9,.11,lg);lb(1.6,2.5,-.8,3.6,2.5,-.8,.12,lg);lb(3.6,2.3,-.8,2.6,2.3,.9,.12,lg);lb(1.3,2.9,-.9,2,3.2,-.7,.1,lg);
  [[2,.3,.5],[2.9,.6,0],[3.5,.9,.6]].forEach(([u,y,v])=>{post(u,v,y,.07,lg);bx(u,y,v,1.1,.1,.8,gn,u);});g.base=null;};
/* 38: 두 사람이 타는 그네(갈색 다리, 회색 가로대, 초록 앉을 자리) */
SET[38]=o=>{const{g,C,lb,bx,hillAt,x,z}=o,br=C('#7a4a36'),gy=C('#c9ccd0'),gn=C('#3f9a5a'),ch=C('#6b7076');g.base=hillAt(x,z);
  for(const u of[-2,2])for(const v of[-1.1,1.1]){lb(u,0,v,u,2.55,0,.15,br);o.post(u,v,.4,.09,gy);}lb(-2.1,2.6,0,2.1,2.6,0,.12,gy);
  for(const u of[-.9,.9]){for(const d of[-.24,.24])lb(u+d,2.55,0,u+d,.62,0,.025,ch);bx(u,.5,0,.62,.12,.3,gn);}g.base=null;};
/* 39: 데크 위의 검은 정자(검은 기둥과 평평한 검은 지붕, 안에 긴 의자) */
SET[39]=o=>{const{g,C,post,bx,hillAt,x,z}=o,bk=C('#2b2d31'),wd=C('#b08a5a');g.base=hillAt(x,z)+.1;
  for(const[u,v]of[[-2,-2],[2,-2],[2,2],[-2,2]]){post(u,v,2.8,.1,bk);post(u,v,.9,.16,bk);}bx(0,2.8,0,4.7,.2,4.7,bk);bx(0,2.55,0,4.3,.25,4.3,C('#3a3d42'));
  for(const v of[-1.7,1.7])bx(0,.42,v,3,.08,.5,wd);g.base=null;};
/* 77: 숲놀이터 서쪽 데크 한 칸(갈색 널 바닥, 놀이터 쪽은 흰·베이지 널 난간) · 78: 놀이터 가장자리의 나무 울타리 한 칸(갈색 세로 널과 손잡이) */
SET[77]=o=>{const{g,C,bx,post,rand,hillAt,x,z}=o,wt=['#f1efe8','#e9e2d0','#f6f5f1','#d9cdb2'].map(C),br=C('#6b4a36');g.base=hillAt(x,z);bx(0,.02,0,5.5,.1,2.2,C('#8a5c4a'));
  for(let i=0;i<13;i++)bx(-2.5+i*.42,.12,-1.05,.34,.8+rand(x+i,z)*.12,.06,wt[(i*3+(rand(z,i)*4|0))%4]);bx(0,.98,-1.05,5.5,.06,.12,br);for(const u of[-2.6,0])post(u,1.05,1,.05,br,.1);bx(0,1.05,1.05,5.4,.05,.06,br);g.base=null;};
SET[78]=o=>{const{g,C,bx,hillAt,x,z}=o,br=C('#7a4f38'),b2=C('#8c5e43');g.base=hillAt(x,z);for(let i=0;i<9;i++)bx(-1.42+i*.355,0,0,.22,.92,.05,i%2?br:b2);bx(0,.86,0,3.25,.09,.12,br);bx(-1.6,0,0,.14,1.1,.14,br);g.base=null;};
/* ───────── 물놀이터 ───────── */
/* 20: 배 모양 조합놀이대. 큰 탑(검은 기둥, 돌무늬 아랫벽, 청록 문, 분홍 격자 난간, 꼭대기의 검은 깔때기와 무지개 줄무늬 굴뚝),
   작은 탑(얼굴 그림 판, 붉은 미끄럼틀), 둘을 잇는 밧줄 그물다리, 갈색·회색 마디 통 미끄럼틀 */
SET[20]=o=>{const{g,C,lb,post,bx,tube,at,hillAt,rain,x,z,yaw}=o,bk=C('#1d1f22'),pk=C('#d9437a'),tq=C('#2f8f94'),stn=C('#8f968a'),stn2=C('#a6ab9c'),yl=C('#f0c232'),fl=C('#8a6a4a');g.base=hillAt(x,z);
  const R=1.95,P8=i=>[Math.cos(i*Math.PI/4+.393)*R,Math.sin(i*Math.PI/4+.393)*R];
  for(let i=0;i<8;i++){const a=P8(i),b=P8(i+1),mu=(a[0]+b[0])/2,mv=(a[1]+b[1])/2,ph=Math.atan2(b[1]-a[1],b[0]-a[0]),l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    post(a[0],a[1],4,.08,bk);bx(mu,0,mv,l,1.05,.1,i%2?stn:stn2,-ph);if(i===5||i===6)bx(mu,1.05,mv,l*.9,1.35,.08,tq,-ph);      /* 돌무늬 아랫벽, 앞쪽 두 칸은 청록 문 */
    lb(a[0],3.05,a[1],b[0],3.05,b[1],.07,pk);lb(a[0],3.75,a[1],b[0],3.75,b[1],.07,pk);for(let j=1;j<5;j++){const f=j/5;lb(a[0]+(b[0]-a[0])*f,3.05,a[1]+(b[1]-a[1])*f,a[0]+(b[0]-a[0])*(f+.2),3.75,a[1]+(b[1]-a[1])*(f+.2),.035,pk);lb(a[0]+(b[0]-a[0])*f,3.75,a[1]+(b[1]-a[1])*f,a[0]+(b[0]-a[0])*(f+.2),3.05,a[1]+(b[1]-a[1])*(f+.2),.035,pk);}}
  {const q=at(0,0);g.shape(o.CY,q[0],1.6,q[1],1.85,.12,1.85,fl);g.shape(o.CY,q[0],3,q[1],1.85,.1,1.85,fl);g.shape(o.CY,q[0],4.02,q[1],2.05,.12,2.05,C('#7a2f4a'));
    [.2,.28,.36,.44,.5].forEach((r,i)=>g.shape(o.CY,q[0],4.21+i*.26,q[1],r,.26,r,bk));      /* 위로 벌어지는 검은 깔때기 */
    ['#f4f4f0','#3f9a4a','#f0c232','#d9372f','#2f5fc0','#1d1f22'].forEach((c,i)=>g.shape(o.CY,q[0],5.56+i*.3,q[1],.5,.3,.5,C(c)));}
  /* 작은 탑과 얼굴 판 */
  for(const[u,v]of[[-5.2,-.8],[-3.7,-.8],[-3.7,.8],[-5.2,.8]])post(u,v,3,.08,bk);bx(-4.45,1.3,0,1.6,.12,1.7,fl);
  bx(-4.45,1.45,-.86,1.7,1.7,.08,C('#6a4636'));bx(-4.45,3.15,-.86,1.1,.4,.1,C('#2f6f8f'));bx(-4.45,3.5,-.86,.5,.3,.1,C('#2f6f8f'));
  for(const u of[-4.85,-4.05]){const q=at(u,-.92);g.shape(o.SP,q[0],2.6,q[1],.24,.24,.05,C('#f2df9a'),yaw);}bx(-4.45,1.95,-.92,.55,.3,.05,C('#e58aa6'));
  lb(-4.45,1.3,-.9,-4.45,.12,-3.3,.8,C('#d9372f'),.08);for(const d of[-.42,.42])lb(-4.45+d,1.5,-.9,-4.45+d,.3,-3.3,.06,C('#d9372f'),.3);      /* 붉은 미끄럼틀 */
  /* 밧줄 그물다리 */
  for(let i=0;i<7;i++){const f=i/6;bx(-3.6+f*1.75,1.3+f*.3,0,.2,.06,1.2,yl);}for(const v of[-.62,.62]){lb(-3.7,2.2,v,-1.85,2.5,v,.05,yl);for(let i=0;i<6;i++){const f=(i+.5)/6;lb(-3.7+f*1.85,1.33+f*.3,v,-3.7+f*1.85,2.23+f*.3,v,.03,C('#d9372f'));}}
  /* 마디 통 미끄럼틀: 큰 탑에서 돌아 내려온다 */
  {const pts=[];for(let i=0;i<=10;i++){const a=-1.2+i/10*4.6,r=1.25;pts.push([3.15+Math.cos(a)*r,3.1-i*.27,.4+Math.sin(a)*r]);}tube(pts,.5,[C('#6a3f2c'),C('#b7b9bd')]);}
  post(2.6,-2.3,3.3,.07,yl);{const q=at(2.6,-2.3);g.shape(o.CY,q[0],3.5,q[1],.22,.45,.22,yl);}g.base=null;};
/* 40: 하늘색 틀에 매단 나무 통 악기 */
SET[40]=o=>{const{g,C,lb,post,at,hillAt,x,z}=o,bl=C('#8ec3e6'),wd=C('#d9a24a'),dk=C('#3a3d42');g.base=hillAt(x,z);
  for(const u of[-1.6,1.6]){post(u,0,1.9,.07,bl);lb(u,.55,0,u+(u<0?-.3:.3),.55,0,.12,bl);post(u+(u<0?-.3:.3),0,.55,.06,bl);}
  lb(-1.6,1.9,0,-.7,2.15,0,.13,bl);lb(-.7,2.15,0,.7,2.15,0,.13,bl);lb(.7,2.15,0,1.6,1.9,0,.13,bl);
  for(const u of[-1,-.34,.34,1]){post(u,0,2.05,.025,dk);const q=at(u,0);g.shape(o.CY,q[0],1.25,q[1],.17,.75,.17,wd);}g.base=null;};
/* 42: 지붕 달린 흔들 의자(짙은 회색 틀, 살로 된 평평한 지붕, 짙은 나무 의자) */
SET[42]=o=>{const{g,C,lb,bx,hillAt,x,z}=o,dg=C('#4a4d52'),wd=C('#5e4636');g.base=hillAt(x,z);
  for(const u of[-1.25,1.25]){lb(u,0,.75,u,2.3,.25,.1,dg);lb(u,0,-.75,u,2.3,-.25,.1,dg);}bx(0,2.3,0,3,.1,1.9,C('#3a3d42'));for(let i=0;i<6;i++)bx(0,2.4,-.75+i*.3,2.9,.05,.12,wd);
  bx(0,.45,.05,2.3,.08,.55,wd);bx(0,.55,-.28,2.3,.6,.07,wd);g.base=null;};
/* 43: 바위 위의 물 뿜는 기둥(초록, 검정) */
SET[43]=o=>{const{g,C,post,ball,hillAt,x,z}=o;g.base=hillAt(x,z);ball(0,.22,0,.75,.38,.6,C('#8b8a86'));ball(.7,.18,.3,.5,.3,.45,C('#9a9892'));post(0,0,1.9,.05,C('#3f9a4a'));ball(0,1.95,0,.1,.14,.1,C('#3f9a4a'));post(.7,.3,1.6,.05,C('#2b2d31'));ball(.7,1.65,.3,.1,.14,.1,C('#2b2d31'));g.base=null;};
/* ───────── 물놀이터 북서쪽 놀이터(붉은 탄성 바닥 위의 나무 조합놀이대) ───────── */
/* 44: 비탈길로 이어진 나무 조합놀이대. 초록 지붕 탑 둘, 노란 지붕 탑, 버섯 갓 기둥, 초록 통 미끄럼틀, 붉은 밧줄 그물,
   바람개비·과녁 놀이판, 꽃 장식. 휠체어도 오를 수 있게 계단 대신 긴 비탈길이 많다 */
SET[44]=o=>{const{g,C,lb,post,bx,ball,tube,walk,at,hillAt,x,z,yaw}=o,wd=C('#7a5238'),wd2=C('#9a6e48'),gn=C('#3f9a4a'),yl=C('#f0c232'),rd=C('#c2362f');g.base=hillAt(x,z);
  const tower=(u,v,y,s)=>{for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])post(u+a*s,v+b*s,y+2.5,.1,wd);bx(u,y,v,s*2+.2,.12,s*2+.2,wd2);};
  const rail=(u0,v0,u1,v1,y)=>{const l=Math.hypot(u1-u0,v1-v0),n=Math.round(l/.45);lb(u0,y+.95,v0,u1,y+.95,v1,.07,yl);for(let i=0;i<=n;i++){const f=i/n;post(u0+(u1-u0)*f,v0+(v1-v0)*f,.92,.04,wd,y);}};
  tower(-3,0,1.2,1.2);tower(3.6,-1,1.2,1.1);tower(.2,5.2,.9,1.1);tower(8.4,3,.6,1);
  /* 지붕: 큰 초록 외쪽 지붕, 작은 초록 지붕, 노란 지붕 */
  lb(-4.6,3.6,0,-1.3,4.4,0,3,gn,.12);lb(2.3,3.7,-1,4.9,3.3,-1,2.6,gn,.12);lb(-1,3.3,5.2,1.4,3.6,5.2,2.5,yl,.12);
  rail(-4.2,-1.2,-1.8,-1.2,1.2);rail(-4.2,-1.2,-4.2,1.2,1.2);rail(2.5,-2.1,4.7,-2.1,1.2);rail(4.7,-2.1,4.7,.1,1.2);rail(-.9,6.3,1.3,6.3,.9);
  /* 비탈길과 다리 */
  walk(-11.5,.05,0,-8,.62,0,1.5,wd2,wd,yl);bx(-7.25,.6,0,1.5,.1,1.5,wd2);walk(-6.5,.62,0,-4.2,1.2,0,1.5,wd2,wd,yl);      /* 서쪽 긴 비탈길(가운데에 쉬는 자리) */
  walk(-1.8,1.2,0,2.5,1.2,-1,1.4,wd2,wd,yl);walk(-3,1.2,1.2,-.6,.9,4.3,1.4,wd2,wd,yl);walk(4.7,1.2,-.6,7.6,.6,2.4,1.4,wd2,wd,yl);walk(9.4,.6,3,12.6,.05,3,1.4,wd2,wd,yl);walk(1.3,.9,5.2,5,.05,6.4,1.4,wd2,wd,yl);
  /* 초록 통 미끄럼틀(가운데 띠는 크림색), 붉은 밧줄 그물, 계단 */
  tube([[3.6,1.75,-2.3],[3.6,1.2,-3.6],[3.6,.55,-5]],.52,[gn,gn,C('#e8e2c8'),gn]);
  for(let i=0;i<=4;i++)lb(-3.9+i*.45,1.2,-1.25,-3.9+i*.45,0,-2.5,.035,rd);for(let j=1;j<5;j++){const f=j/5;lb(-3.9,1.2*(1-f),-1.25-1.25*f,-2.1,1.2*(1-f),-1.25-1.25*f,.035,rd);}
  for(let i=0;i<5;i++)bx(.2,.72-i*.18,6.6+i*.34,1.3,.1,.36,wd2);
  /* 놀이판: 노란 바람개비, 초록 과녁, 흑백 무늬 판 */
  {const pan=(u,v,c1,c2)=>{bx(u,1.35,v,.9,.9,.06,C('#6a4636'));const q=at(u,v-.05);g.shape(o.SP,q[0],1.8,q[1],.36,.36,.04,c1,yaw);g.shape(o.SP,q[0],1.8,q[1]-.0,.2,.2,.06,c2,yaw);};
    pan(-2.4,1.25,yl,C('#f6f5f0'));pan(-1.3,1.25,gn,yl);bx(-.3,1.35,1.25,.8,.8,.06,C('#2b2d31'));for(let i=0;i<3;i++)bx(-.56+i*.26,1.45,1.21,.12,.6,.04,C('#f6f5f0'));}
  /* 버섯 갓 기둥, 꽃 장식, 둥근 흰 판 */
  for(const[u,v,h]of[[8.4,3,3.3],[7.4,4.3,2.9],[9.5,1.9,3]]){post(u,v,h,.09,wd);ball(u,h,v,.75,.2,.75,C('#a8533a'));}
  post(5.6,-2.4,2.9,.07,wd);{const q=at(5.6,-2.45);g.shape(o.SP,q[0],3,q[1],.42,.42,.05,C('#e0473a'),yaw);g.shape(o.SP,q[0],3,q[1],.16,.16,.08,yl,yaw);}
  post(-5.4,1.5,2.6,.07,wd);{const q=at(-5.4,1.45);g.shape(o.SP,q[0],2.7,q[1],.34,.34,.05,C('#f6f5f0'),yaw);}g.base=null;};
/* 45: 통나무 시소(가운데 기둥에 무당벌레 장식, 양 끝 아래 반쪽 타이어) */
SET[45]=o=>{const{g,C,lb,post,at,hillAt,x,z,yaw}=o,lg=C('#9a6a40'),gn=C('#4fae5a');g.base=hillAt(x,z);
  post(0,0,1.25,.16,lg);lb(-2.7,.42,0,2.7,.68,0,.22,lg);for(const s of[-1,1]){lb(s*2.1,.55+s*.1,0,s*2.1,.95+s*.1,0,.05,gn);lb(s*2.1,.95+s*.1,-.2,s*2.1,.95+s*.1,.2,.05,gn);lb(s*2.75,.48+s*.13,0,s*2.45,.48+s*.13,0,.24,gn);
    const q=at(s*2.55,0);g.shape(o.SP,q[0],.05,q[1],.32,.3,.12,C('#2b2d31'),yaw);}
  {const q=at(0,-.2);g.shape(o.SP,q[0],1.3,q[1],.34,.34,.07,C('#d9372f'),yaw);for(const[a,b]of[[-.14,.1],[.14,.1],[0,-.12],[-.16,-.12],[.16,-.12]]){const p=at(a,-.26);g.shape(o.SP,p[0],1.3+b,p[1],.06,.06,.03,C('#1d1f22'),yaw);}}g.base=null;};
/* ───────── 모험놀이터 ───────── */
/* 46: 고리 나무(검은 기둥 위에 짙은 청록 고리 모양 그늘) */
SET[46]=o=>{const{g,C,lb,post,at,hillAt,x,z}=o,bk=C('#26282c'),tq=C('#1f6f72');g.base=hillAt(x,z);post(0,0,4.5,.09,bk);
  const ring=(r,y,w)=>{for(let i=0;i<16;i++){const a=i/16*6.283,b=(i+1)/16*6.283;lb(Math.cos(a)*r,y,Math.sin(a)*r,Math.cos(b)*r,y,Math.sin(b)*r,w,tq,.07);}};ring(1.55,5,.36);ring(.8,4.85,.2);
  for(let i=0;i<8;i++){const a=i/8*6.283+.2;lb(0,3.9,0,Math.cos(a)*1.5,4.98,Math.sin(a)*1.5,.05,bk);}g.base=null;};
/* 47: 연두 통나무 세모 탑 둘을 잇는 밧줄 그물다리. 탑마다 제 자리 땅(봉우리) 위에 서고, 다리는 그 사이 골 위를 건넌다 */
SET[47]=o=>{const{g,C,lb,at,hillAt}=o,yg=C('#a9c93a'),wd=C('#8a5a36'),rp=C('#d8c08a'),H=4.2;g.base=0;
  const E=[-H,H].map(u=>{const q=at(u,0);return hillAt(q[0],q[1]);});
  [-H,H].forEach((u,i)=>{const b=E[i];for(const v of[-1.5,1.5]){lb(u+(i?.9:-.9),b-.3,v,u,b+3.5,v*.12,.2,yg);lb(u+(i?-.5:.5),b-.3,v*.8,u,b+3.3,v*.1,.16,wd);}lb(u,b+3.45,-.5,u,b+3.45,.5,.16,wd);
    lb(u-.55,b+1.5,0,u+.55,b+1.5,0,1.5,wd,.1);lb(u+(i?.55:-.55),b+1.5,-.7,u+(i?.55:-.55),b+2.3,-.7,.08,wd);lb(u+(i?.55:-.55),b+2.3,-.7,u+(i?.55:-.55),b+2.3,.7,.08,wd);lb(u+(i?.55:-.55),b+1.5,.7,u+(i?.55:-.55),b+2.3,.7,.08,wd);});
  const n=14,Y=f=>E[0]+(E[1]-E[0])*f+1.5-.45*Math.sin(f*Math.PI),U=f=>-H+.55+(2*H-1.1)*f;
  for(let i=0;i<n;i++){const f0=i/n,f1=(i+1)/n;lb(U(f0),Y(f0),0,U(f1),Y(f1),0,.9,rp,.05);for(const v of[-.5,.5]){lb(U(f0),Y(f0)+.9,v,U(f1),Y(f1)+.9,v,.05,rp);lb(U(f0),Y(f0),v,U(f0),Y(f0)+.9,v,.03,rp);}}g.base=null;};
/* 39.1판(선생님이 주신 하늘 사진): 61 = 달팽이 언덕 꼭대기에 세워 놓은 고리 조형물과 작은 안내판(51, 52는 학교 모퉁이 정원의 관목과 말뚝이 쓴다) */
SET[61]=o=>{const{g,C,lb,bx,hillAt,x,z}=o,st=C('#b4b8bd'),dk=C('#4a4d52');g.base=hillAt(x,z);
  const R=1.05,n=14;for(let i=0;i<n;i++){const a0=i/n*Math.PI*2,a1=(i+1)/n*Math.PI*2;lb(Math.cos(a0)*R,1.3+Math.sin(a0)*R,0,Math.cos(a1)*R,1.3+Math.sin(a1)*R,0,.34,st,.16);}
  bx(0,0,0,1.1,.22,.6,dk);bx(2.2,0,.3,.08,1.05,.08,dk);bx(2.2,.72,.3,.55,.38,.05,dk);g.base=null;};
/* 62: 언덕 비탈에 붙은 미끄럼틀. 등성이(u=0)에서 비탈을 따라 내려간다(땅 모양을 따라 붙는다). 위에는 작은 나무 마루와 손잡이 */
SET[62]=o=>{const{g,C,at,hillAt,x,z,beam,ball}=o,kv=Math.abs(Math.round(x*3+z*7))%3,st=C('#c9cdd2'),gy=C('#b9bcc0'),bn=C('#6f5546'),rc=kv===1?gy:bn,wd=C('#a9764c'),dk=C('#4a4d52');g.base=0;
  const Lg=7.4,n=9,P=[];for(let i=0;i<=n;i++){const u=i/n*Lg,q=at(u,0);P.push([u,hillAt(q[0],q[1])+.16+(i===0?.25:0)]);}
  const W=(u,y,v)=>{const q=at(u,v);return[q[0],y,q[1]];};
  /* 39.3판(선생님 사진): 미끄럼틀은 알록달록하지 않다. 셋에 하나는 회색·갈색 고리가 번갈아 이어진 통 미끄럼틀(아래 끝 가까이에 노란 둥근 판), 나머지는 회색 물결 미끄럼틀 */
  if(kv===0){const m=17;for(let j=0;j<m;j++){const u=.3+(j+.5)/m*(Lg-.9),i=Math.min(n-1,Math.floor(u/Lg*n)),a=P[i],b=P[i+1],y=a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);ball(u,y+.5,0,.6,.6,.6,(j>>1)%2?gy:bn);
      if(j===m-4)ball(u,y+.95,0,.07,.46,.46,C('#f2c230'));}}
  else for(let i=0;i<n;i++){const a=P[i],b=P[i+1],wv=kv===1?Math.sin(i*1.4)*.07:0,wv2=kv===1?Math.sin((i+1)*1.4)*.07:0;beam(W(a[0],a[1]+wv,0),W(b[0],b[1]+wv2,0),.62,st,.06);for(const v of[-.35,.35])beam(W(a[0],a[1]+.12+wv,v),W(b[0],b[1]+.12+wv2,v),.08,rc,.26);}
  const y0=P[0][1];beam(W(-1.1,y0,0),W(0,y0,0),1.0,wd,.08);for(const v of[-.48,.48]){beam(W(-.05,y0,v),W(-.05,y0+.95,v),.07,dk);beam(W(-1.05,y0-.5,v),W(-1.05,y0,v),.1,dk);}beam(W(-.05,y0+.95,-.48),W(-.05,y0+.95,.48),.07,dk);g.base=null;};
/* 63: 낮은 암벽(아이들용 암벽등반). 39.3판(선생님 말씀: "노란색 아이들용 암벽등반(높이는 낮음)"): 전에는 '색 그림 벽'으로만 알고 색 면을 이어 붙였다.
   어른 가슴 높이의 굽은 벽에 색색 손잡이 돌이 박혀 있고 군데군데 색 그림이 있다(실제 그림은 베끼지 않고 색 면만). 손잡이의 수와 자리는 어림 */
SET[63]=o=>{const{g,C,bx,ball,hillAt,x,z}=o,cols=['#e2574c','#f4c84a','#3f9bd8','#57b36a','#f08a3c','#9d8be0','#f6f1e4','#f08fa8'].map(C),k0=Math.abs(Math.round(x*5+z*11));g.base=hillAt(x,z)-.3;
  bx(0,0,0,5.3,1.65,.3,C('#b8946a'));bx(0,1.62,0,5.36,.1,.42,C('#7a5a40'));
  for(let i=0;i<3;i++){const u=-1.7+i*1.7+((k0+i)%3-1)*.2;bx(u,.6,0,1.0,.7,.34,cols[(k0+i*3)%8]);}
  for(let i=0;i<14;i++){const u=-2.4+((i*37+k0*13)%48)/10,y=.45+((i*53+k0*7)%11)/10,c=cols[(i+k0+3)%8];for(const v of[-.2,.2]){const q=o.at(u,v);g.shape(NUB,q[0],y,q[1],.1,.1,.07,c,o.yaw);}}      /* 39.3판: 손잡이는 한 뼘짜리라 면이 적은 공으로(조각마다 28개, 암벽 전체에서 삼각형 2만 개쯤 줄어든다) */
  g.base=null;};
/* 64: 세모 그늘막 아래 작은 나무 성(39.3판, 선생님 사진과 말씀 "위에 케노피 같은거 있고 아래 작은 성같이 있는"): 낮은 모래빛 둔덕 위에
   통나무 널을 세워 두른 작은 성, 높은 나무 기둥 셋에 맨 세모 그늘막, 둘레에 통나무 그루터기와 흰 디딤 널. 크기와 널의 수는 어림 */
SET[64]=o=>{const{g,C,at,post,bx,quad,hillAt,moundAt}=o,wd=C('#b0794a'),wd2=C('#8f5f3a'),pl=C('#9a6a3e'),sl=C('#b39468'),wh=C('#e9e4d8'),H=(u,v)=>{const q=at(u,v);return hillAt(q[0],q[1])+(moundAt?moundAt(q[0],q[1]):0);};
  const PT=[[-3.3,2.6,4.7],[3.5,2.2,4.2],[.4,-3.6,5.0]],top=[];for(const[u,v,h]of PT){g.base=H(u,v);post(u,v,h,.1,pl);const q=at(u,v);top.push([q[0],g.base+h-.15,q[1]]);}
  g.base=0;quad([top[0],top[1],top[2],top[2]],[0,1,0],sl);quad([top[0],top[1],top[2],top[2]],[0,-1,0],sl);
  const wall=(u0,v0,u1,v1,gap)=>{const n=Math.round(Math.hypot(u1-u0,v1-v0)/.26);for(let i=0;i<=n;i++){const f=i/n,u=u0+(u1-u0)*f,v=v0+(v1-v0)*f;if(gap&&Math.abs(f-.5)<.2)continue;const h=(i===0||i===n)?1.9:1.25+((i*7)%3)*.14;g.base=H(u,v);bx(u,0,v,.24,h,.24,(i%2)?wd:wd2);}};
  wall(-1.3,-1,1.3,-1,true);wall(1.3,-1,1.3,1);wall(1.3,1,-1.3,1);wall(-1.3,1,-1.3,-1);
  g.base=H(0,0);bx(0,1.0,0,2.3,.1,1.8,wd2);bx(0,1.45,-1.02,.9,.18,.2,wd2);
  for(let i=0;i<7;i++){const a=.5+i*.55,u=Math.cos(a)*3.2,v=Math.sin(a)*3.0;g.base=H(u,v);post(u,v,.45+(i%3)*.15,.16,pl);}
  for(let i=0;i<4;i++){const u=2.0+i*.5,v=-2.0+i*.35;g.base=H(u,v);bx(u,.02,v,.9,.1,.28,wh,.5);}
  g.base=null;};
/* 65: 길고 굽은 쇠 미끄럼틀(39.3판, 선생님 사진). 등성이 위의 작은 나무 집에서 가운데 바닥까지 살짝 굽으며 길게 내려온다. 가는 다리로 받친다. 길이와 굽은 정도는 어림 */
SET[65]=o=>{const{g,C,at,hillAt,beam,bx,x,z}=o,st=C('#cfd3d7'),st2=C('#a9aeb4'),dk=C('#3f4246'),wd=C('#a9764c'),rf=C('#7a5236');g.base=0;
  const Lg=13,n=13,y0=hillAt(x,z)+1.5,qe=at(Lg,0),ye=hillAt(qe[0],qe[1])+.35,P=[];
  for(let i=0;i<=n;i++){const f=i/n,q=at(f*Lg,Math.sin(f*Math.PI)*1.5),gy=hillAt(q[0],q[1]);P.push([q[0],Math.max(gy+.3,y0+(ye-y0)*f),q[1],gy]);}
  for(let i=0;i<n;i++){const a=P[i],b=P[i+1],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,px=-dz/l*.5,pz=dx/l*.5;beam([a[0],a[1],a[2]],[b[0],b[1],b[2]],.95,st,.05);
    for(const s of[-1,1])beam([a[0]+px*s,a[1]+.14,a[2]+pz*s],[b[0]+px*s,b[1]+.14,b[2]+pz*s],.06,st2,.3);
    if(i%2===1&&a[1]-a[3]>.6)for(const s of[-1,1])beam([a[0]+px*s*.8,a[3],a[2]+pz*s*.8],[a[0]+px*s*.8,a[1],a[2]+pz*s*.8],.07,dk);}
  g.base=hillAt(x,z);for(const[u,v]of[[-1.8,-.8],[-.2,-.8],[-.2,.8],[-1.8,.8]])bx(u,0,v,.12,2.7,.12,dk);bx(-1,1.4,0,1.8,.1,1.8,wd);for(const v of[-.86,.86])bx(-1,1.5,v,1.8,1.1,.07,wd);bx(-1.86,1.5,0,.07,1.1,1.8,wd);
  bx(-1,2.7,0,2.2,.12,2.2,rf);bx(-1,2.82,0,1.4,.22,1.4,rf);g.base=null;};
/* ───────── 신리천 공원의 경사놀이공간과 물 없는 물놀이 마당(39.3판) ─────────
   선생님이 주신 사진 4장과 안내판 그림, 하늘 사진 화면을 눈으로 보고 종류와 색을 맞춘 것이다(사진은 저장소에 넣지 않았다). 크기·수·자리는 어림 */
/* 66: 비탈을 따라 내려오는 통 미끄럼틀(회색·주황·노랑 고리가 번갈아 이어진 통, 위에는 청록 상자 받침과 흰 문틀, 아래 끝에 붉은 띠). u=0 이 비탈 위 */
SET[66]=o=>{const{g,C,at,hillAt,tube,bx,ball}=o,H=u=>{const q=at(u,0);return hillAt(q[0],q[1]);},Lg=9.5,P=[];g.base=0;
  for(let i=0;i<=8;i++){const u=-.6+i/8*Lg;P.push([u,H(u)+.8+(i===0?.45:0),0]);}
  tube(P,.72,['#b9bcc0','#f08a3c','#f2c230'].map(C),26);ball(Lg-1.3,H(Lg-1.3)+.8,0,.24,.82,.82,C('#e2574c'));
  g.base=H(-1.7);bx(-1.7,0,0,2.2,1.0,2.4,C('#2fa58a'));for(const v of[-.8,.8])bx(-.62,1.0,v,.12,1.7,.12,C('#f3f1ea'));bx(-.62,2.6,0,.12,.14,1.72,C('#f3f1ea'));g.base=null;};
/* 67: 비탈을 오르는 계단. 양옆은 위가 물결처럼 오르내리는 벽(색 동그라미 그림), 디딤판은 땅 모양을 따라 놓인다 */
SET[67]=o=>{const{g,C,at,hillAt,bx,ball}=o,st=C('#cfc8b8'),wl=C('#e7d9b5'),ds=['#5bb6e6','#f08fa8','#7cc98a','#f4c84a'].map(C),H=u=>{const q=at(u,0);return hillAt(q[0],q[1]);};
  for(let i=0;i<20;i++){const u=i*.45;g.base=H(u+.2);bx(u,0,0,.47,.18,1.5,st);for(const sd of[-1,1]){const hh=.95+.4*Math.sin(i*.75+(sd>0?0:1.2));bx(u,0,sd*.85,.47,hh,.12,wl);if(i%3===1)ball(u,hh*.55,sd*.93,.16,.16,.03,ds[(i+(sd>0?1:0))%4]);}}
  g.base=null;};
/* 68: 비탈 위 가장자리의 세로 널 울타리(연노랑·연두·하늘색·살구색 널) 5m 한 칸. 셋에 하나는 나비 장식을 단 가는 초록 기둥이 선다 */
SET[68]=o=>{const{g,C,at,hillAt,bx,post,ball,x,z}=o,cs=['#f3e6a0','#bfe08a','#a9d8ee','#f1c9a0'].map(C),k0=Math.abs(Math.round(x+z)),br=C('#b08a5a');
  for(let i=0;i<20;i++){const u=-2.4+i*.25,q=at(u,0);g.base=hillAt(q[0],q[1]);bx(u,.12,0,.2,1.15+(i%2)*.08,.06,cs[(i+k0)%4]);}
  g.base=hillAt(x,z);bx(0,.35,0,5,.07,.09,br);bx(0,.95,0,5,.07,.09,br);
  if(k0%3===0){post(0,-.6,3.6,.05,C('#6fbf4a'));for(const s of[-1,1])ball(s*.3,3.72,-.6,.3,.36,.05,C('#d8343a'));ball(0,3.7,-.6,.06,.32,.06,C('#2c2c30'));}g.base=null;};
/* 69: 통나무 기둥 놀이대 둘(널 울타리 마루, 짙은 네모 지붕)과 그 사이 그물 다리, 오르는 비탈 널 */
SET[69]=o=>{const{g,C,post,bx,walk,lb,hillAt,x,z}=o,lg=C('#8a6a4a'),lt=C('#c9a36a'),dk=C('#5a4636'),rf=C('#4f463c'),nt=C('#7a5a48');g.base=hillAt(x,z);
  for(const[cu,hh]of[[-4,2.0],[4,1.6]]){for(const[a,b]of[[-1.2,-1.2],[1.2,-1.2],[1.2,1.2],[-1.2,1.2]])post(cu+a,b,hh+2.4,.13,lg);bx(cu,hh,0,2.7,.12,2.7,dk);
    for(const sd of[-1,1])for(let j=0;j<9;j++)bx(cu-1.2+j*.3,hh+.12,sd*1.25,.1,.95,.05,j%3?lg:lt);
    bx(cu,hh+2.3,0,3.2,.14,3.2,rf);bx(cu,hh+2.44,0,2.2,.3,2.2,rf);bx(cu,hh+2.74,0,1.1,.3,1.1,rf);}
  walk(-2.65,2.0,0,2.65,1.6,0,1.2,nt,nt,dk);lb(-7.4,.1,0,-5.3,2.0,0,.9,dk,.08);lb(7.2,.1,0,5.3,1.6,0,.9,dk,.08);g.base=null;};
/* 70: 물놀이 마당의 굽은 연두 기둥(머리는 갈색. 물이 나올 때만 쓰는 물 기둥) */
SET[70]=o=>{const{g,C,lb,ball,hillAt,x,z}=o,gr=C('#4fb53a'),bn=C('#6a4a35');g.base=hillAt(x,z);let pu=0,py=0;
  for(let i=1;i<=7;i++){const y=i*.4,u=Math.sin(i*.75)*.28;lb(pu,py,0,u,y,0,.14,gr);pu=u;py=y;}lb(pu,py,0,pu+.25,py+.45,0,.2,bn);ball(0,.04,0,.3,.05,.3,C('#3a3d40'));g.base=null;};
/* 71: 마당 가장자리의 파란 네모 그늘막(기둥 넷)과 그 아래 돌 걸상 */
SET[71]=o=>{const{g,C,post,bx,hillAt,x,z}=o,bl=C('#2f6fb8'),po=C('#d9dcdf');g.base=hillAt(x,z);for(const[a,b]of[[-1.9,-1.9],[1.9,-1.9],[1.9,1.9],[-1.9,1.9]])post(a,b,2.6,.06,po);
  bx(0,2.6,0,4.3,.08,4.3,bl);bx(0,2.68,0,2.6,.18,2.6,bl);bx(0,0,0,1.6,.45,.7,C('#c9c6bd'));g.base=null;};
/* 72: 마당 안의 낮고 긴 돌 걸상 */
SET[72]=o=>{const{g,C,bx,hillAt,x,z}=o;g.base=hillAt(x,z);bx(0,0,0,3.2,.42,1.1,C('#bdb9ae'));bx(0,.42,0,3.3,.06,1.2,C('#d2cec4'));g.base=null;};
/* 73~76: 39.5판 동탄목동공원(선생님이 주신 하늘 사진·지도 화면, 눈으로만 봄). 위에서 본 지붕의 자리와 색만 보았고 높이·기둥·속 모습은 어림 */
/* 73: 하늘색 큰 지붕(가운데가 조금 높다)과 기둥 여섯, 긴 걸상 */
SET[73]=o=>{const{g,C,post,bx,hillAt,x,z}=o,rf=C('#a9c3d6'),r2=C('#bcd2e0'),po=C('#e6e8ea'),wd=C('#a07a55');g.base=hillAt(x,z);for(const u of[-6,0,6])for(const v of[-3.8,3.8])post(u,v,3.5,.13,po);
  bx(0,3.5,0,14,.28,9.4,rf);bx(0,3.78,0,13.4,.24,5.4,r2);bx(0,4.02,0,13,.2,1.6,rf);for(const u of[-4,0,4])bx(u,.02,0,2.6,.42,.6,wd);g.base=null;};
/* 74: 길가의 희고 긴 띠 지붕(기둥 여럿) */
SET[74]=o=>{const{g,C,post,bx,hillAt,at,x,z}=o,wh=C('#eceeed'),po=C('#d2d5d8');g.base=hillAt(x,z);for(let i=0;i<6;i++){const u=-13+i*5.2;post(u,.6,3.1,.09,po);}bx(0,3.1,0,29,.2,2.2,wh);bx(0,2.95,.95,29,.16,.14,po);g.base=null;};
/* 75: 놀이터 옆의 세모 그늘막 셋(빨강, 흰색, 남색) */
SET[75]=o=>{const{g,C,post,hillAt,at,x,z}=o,po=C('#cfd3d6'),cl=[C('#c8473c'),C('#eef0ee'),C('#2b4a68'),C('#d86a5c')];g.base=hillAt(x,z);
  [[-4.2,.6,0],[0,-.6,.5],[3.8,-2.2,1],[4.4,1.5,1.5]].forEach(([u0,v0,rot],i)=>{const q=[0,1,2].map(k=>{const a=rot+k*2.094;return[u0+Math.cos(a)*2.3,v0+Math.sin(a)*2.3,2.6+(k===0?.9:0)];});for(const[u,v,h]of q)post(u,v,h+.1,.055,po);
    const w=q.map(([u,v,h])=>{const p=at(u,v);return[p[0],h,p[1]];});o.sail(w,cl[i]);});g.base=null;};
/* 76: 물길가의 작은 빨간 지붕 쉼터 */
SET[76]=o=>{const{g,C,post,bx,hillAt,x,z}=o,rd=C('#c23a2e'),po=C('#d9dcdf');g.base=hillAt(x,z);for(const u of[-2.1,2.1])for(const v of[-1.2,1.2])post(u,v,2.5,.07,po);bx(0,2.5,0,5,.2,3.2,rd);bx(0,2.7,0,3.4,.18,1.8,rd);bx(0,.02,0,3.4,.42,.55,C('#a07a55'));g.base=null;};
/* 48: 언덕을 오르는 나무 널 길과 양옆 통나무(땅 모양을 따라 붙는다) */
SET[48]=o=>{const{g,C,at,hillAt}=o,pl=C('#6a5446'),lg=C('#c98a4a');
  for(let i=0;i<10;i++){const q=at(-2.2+i*.49,0);g.base=hillAt(q[0],q[1])+.03;o.bx(-2.2+i*.49,0,0,.45,.08,1.7,pl);}
  for(const v of[-1.25,1.25])for(let i=0;i<6;i++){const u=-2+i*.8,q=at(u,v);g.base=hillAt(q[0],q[1]);if(i===0||i===5){o.post(u,v,.5,.2,lg);o.post(u+.35,v,.42,.18,lg);}else{const a=at(u-.38,v),b=at(u+.38,v);o.beam([a[0],.2,a[1]],[b[0],.2+hillAt(b[0],b[1])-hillAt(a[0],a[1]),b[1]],.34,lg);}}g.base=null;};
/* 49: 발 씻는 곳(검은 지붕 아래 개수대와 둥근 돌 발판, 걸상, 신발 보관함) */
SET[49]=o=>{const{g,C,post,bx,ball,hillAt,x,z}=o,dg=C('#4a4d52'),wd=C('#8a5a3c'),bk=C('#2b2d31');g.base=hillAt(x,z);
  for(const[u,v]of[[-3.2,-2.2],[3.2,-2.2],[3.2,2.2],[-3.2,2.2]])post(u,v,2.8,.09,bk);bx(0,2.8,0,7,.16,5,bk);
  bx(-.8,0,0,2.4,.95,1,dg);bx(-.8,.95,0,2.5,.07,1.1,wd);bx(-.8,0,1,2.6,.18,1,dg);for(const u of[-1.6,-.8,0]){ball(u,.24,1,.34,.06,.34,C('#a09a8c'));post(u,.55,.5,.025,C('#5f8fd0'),.35);}
  for(const[u,v]of[[-2.9,.6],[-2.6,1.5],[-2.9,-.5],[.9,.3]]){bx(u,0,v,.55,.4,.55,dg);bx(u,.4,v,.58,.06,.58,wd);}
  for(const u of[1.3,3.4])for(const s of[-1,1])bx(u+s*.95,0,-1.6,.07,1.35,.5,dg);for(const u of[1.3,3.4])for(const y of[.25,.75,1.25])bx(u,y,-1.6,1.9,.06,.5,wd);g.base=null;};
/* 50: 황토 체험장의 테두리(두 변은 통나무, 두 변은 낮은 황토색 턱) */
SET[50]=o=>{const{g,C,lb,bx,hillAt,x,z}=o,lg=C('#d8b676'),wl=C('#c79a5c');g.base=hillAt(x,z);
  lb(-5,.16,2.2,5,.16,2.2,.32,lg);lb(-5,.16,-2.2,-5,.16,2.2,.32,lg);bx(0,0,-2.3,10.2,.55,.3,wl);bx(5.1,0,0,.3,.55,4.9,wl);g.base=null;};
/* ───────── 행정복지센터 뒷마당(39.5판, 선생님이 주신 로드뷰 화면) ───────── */
/* 79: 깃대 셋과 낮은 돌 받침 */
SET[79]=o=>{const{g,C,post,bx,hillAt,x,z}=o,sv=C('#dfe2e5'),st=C('#b9b7b0');g.base=hillAt(x,z);bx(0,0,0,7.4,.4,1.6,st);[[-2.4,8.4,'#f4f4f1'],[0,9.4,'#f4f4f1'],[2.4,8.4,'#e9eef4']].forEach(([u,h,c],i)=>{post(u,0,h,.06,sv,.4);o.ball(u,h+.45,0,.1,.1,.1,C('#d9b84a'));bx(u+.12,h-1.7,0,.16,1.7,.9,C(c),.4+i*.25);});g.base=null;};
/* 80: 갈색 세로 살로 둥글게 두른 정자(붉은 벽돌 화단 안) */
SET[80]=o=>{const{g,C,at,bx,hillAt,x,z}=o,br=C('#5c3a30'),bk=C('#a5604e');g.base=hillAt(x,z);const n=34;for(let i=0;i<n;i++){const a=i/n*6.283;if(Math.abs(Math.sin(a))>.93)continue;const q=at(Math.cos(a)*2.4,Math.sin(a)*2.4);g.box(q[0],.45,q[1],.2,2.1,.12,br,o.yaw-a);const r=at(Math.cos(a)*3,Math.sin(a)*3);g.box(r[0],0,r[1],.36,.5,.58,bk,o.yaw-a);}
  for(let i=0;i<20;i++){const a=(i+.5)/20*6.283,q=at(Math.cos(a)*2.4,Math.sin(a)*2.4);for(const y of[2.5,.42])if(y>1||Math.abs(Math.sin(a))<.9)g.box(q[0],y,q[1],.26,.18,.8,br,o.yaw-a);}for(let i=-3;i<=3;i++)bx(i*.66,2.62,0,.12,.14,Math.sqrt(Math.max(.2,5.76-i*i*.4356))*2,br);bx(0,.05,-.9,2.6,.42,.5,C('#a07a55'));bx(0,.05,.9,2.6,.42,.5,C('#a07a55'));g.base=null;};
/* 81: 주차장 들머리의 파란 정산기 둘과 차단기 */
SET[81]=o=>{const{g,C,bx,post,hillAt,x,z}=o,bl=C('#2746b8'),yb=C('#e6c35a');g.base=hillAt(x,z);bx(0,0,0,3.4,.16,1.1,yb);bx(-.8,.16,0,.6,1.35,.5,bl);bx(.6,.16,0,.6,1.15,.5,bl);bx(-.8,1.51,0,.66,.08,.56,C('#e9e9e6'));bx(.6,.98,-2.2,.07,.09,4,C('#efeeea'));for(const v of[-1,-2.4,-3.6])bx(.6,.975,v,.09,.1,.5,C('#c8372d'));g.base=null;};
/* 82: 초록 조개 모양 지붕(로렌하우스 생태연못 옆). 배치도에서 위에서 본 모습(부채꼴 초록 지붕, 앞의 둥근 돌계단)만 보고 어림했다 */
SET[82]=o=>{const{g,C,L,quad,beam,post,hillAt,x,z}=o,a1=C('#7fc79f'),a2=C('#9ad6b3'),wh=C('#f1f2ee');g.base=hillAt(x,z);const n=8,A=i=>-1.05+2.1*i/n,H=[1.9,-0.2],P=(i,r)=>[H[0]-Math.cos(A(i))*r,H[1]+Math.sin(A(i))*r],Y=r=>.35+2.75*Math.sin(Math.min(1,r/5.2)*1.45);
  for(let i=0;i<n;i++){const rs=[0,1.8,3.6,5.2];for(let k=0;k<3;k++){const p0=P(i,rs[k]),p1=P(i,rs[k+1]),p2=P(i+1,rs[k+1]),p3=P(i+1,rs[k]),y0=Y(rs[k]),y1=Y(rs[k+1]),q=[L(p0[0],y0,p0[1]),L(p1[0],y1,p1[1]),L(p2[0],y1,p2[1]),L(p3[0],y0,p3[1])];quad(q,[0,1,0],i%2?a1:a2);quad(q.map(v=>[v[0],v[1]-.09,v[2]]),[0,-1,0],wh);}
    const e0=P(i,5.2),e1=P(i+1,5.2);beam(L(e0[0],Y(5.2)-.04,e0[1]),L(e1[0],Y(5.2)-.04,e1[1]),.16,wh);}
  for(const i of[0,3,5,8]){const p=P(i,4.4);post(p[0],p[1],Y(4.4)-.05,.07,wh);}post(H[0],H[1],.4,.3,wh);g.base=null;};
/* ───────── 그 밖 ───────── */
/* 51: 낮은 둥근 나무(관목) */
SET[51]=o=>{const{g,C,ball,hillAt,rand,x,z}=o,s=.55+rand(x,z)*.3;g.base=hillAt(x,z);ball(0,s*.55,0,s,s*.7,s,C(rand(z,x)>.5?'#4f8a3f':'#5a9646'));g.base=null;};
/* 52: 노란 말뚝(횡단보도 턱의 차 막이) */
SET[52]=o=>{const{g,C,post,hillAt,x,z}=o;g.base=hillAt(x,z);post(0,0,.85,.075,C('#f2c81e'));post(0,0,.1,.08,C('#2b2d31'),.55);post(0,0,.06,.085,C('#d8ae12'),.85);g.base=null;};
/* ───────── 40.1판: 119 소방차 놀이터 · 경사놀이공간 · 다리 밑 놀이터 ─────────
   선생님이 주신 사진(119 놀이터 6장, 경사놀이공간 5장, 다리 밑 3장)을 눈으로만 보고 종류·색·놓인 차례를 맞췄다. 사진은 저장소에 넣지 않았다. 크기와 자리는 어림이다.
   벽에 그려진 캐릭터 그림은 옮기지 않고 색 동그라미로 대신했다. 이 번호(83~)들은 world.js 가 자리마다 따로 묶어 멀리서는 그리지 않는다 */
/* 안쪽 방향 (nu,nv) 를 세상 방향으로 */
const nrm=(o,nu,ny,nv)=>{const a=o.at(0,0),b=o.at(nu,nv);return[b[0]-a[0],ny,b[1]-a[1]];};
/* 세로로 선 얇은 판: 가로 줄마다 [높이, 왼쪽 u, 오른쪽 u]. 앞뒤 두 면 */
const slab=(o,v,rows,col,th=.1)=>{const n1=nrm(o,0,0,1),n2=nrm(o,0,0,-1);for(let i=0;i+1<rows.length;i++){const a=rows[i],b=rows[i+1];o.quad([o.L(a[1],a[0],v+th/2),o.L(a[2],a[0],v+th/2),o.L(b[2],b[0],v+th/2),o.L(b[1],b[0],v+th/2)],n1,col);o.quad([o.L(a[1],a[0],v-th/2),o.L(a[2],a[0],v-th/2),o.L(b[2],b[0],v-th/2),o.L(b[1],b[0],v-th/2)],n2,col);
  for(const k of[1,2])o.quad([o.L(a[k],a[0],v-th/2),o.L(a[k],a[0],v+th/2),o.L(b[k],b[0],v+th/2),o.L(b[k],b[0],v-th/2)],nrm(o,k===1?-1:1,.2,0),col);}};
/* 둥근 지붕: u 쪽으로 활처럼 휜 널을 잇는다 */
const vault=(o,u0,u1,y0,rise,v,w,col,n=9,ed)=>{const P=i=>{const t=i/n;return[u0+(u1-u0)*t,y0+Math.sin(Math.PI*(t*.86+.07))*rise];};for(let i=0;i<n;i++){const a=P(i),b=P(i+1);o.lb(a[0],a[1],v,b[0],b[1],v,w,col,.07);if(ed)for(const s of[-1,1])o.lb(a[0],a[1]+.02,v+s*w/2,b[0],b[1]+.02,v+s*w/2,.1,ed,.14);}};
/* 둥근 테(창틀, 바퀴 테): v 를 보는 면 */
const hoop=(o,u,y,v,r0,r1,col,n=12)=>{const N=nrm(o,0,0,v>0?1:-1);for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,p=(t,r)=>o.L(u+Math.cos(t)*r,y+Math.sin(t)*r,v);o.quad([p(a,r0),p(b,r0),p(b,r1),p(a,r1)],N,col);}};
/* 기울어진 통나무: 아래가 조금 굵은 일곱 모 막대 */
const pipe=(o,a,b,r0,r1,col,n=7)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1;for(let i=0;i<3;i++)d[i]/=l;const t=Math.abs(d[1])>.9?[1,0,0]:[0,1,0],cr=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];let e=cr(d,t);const el=Math.hypot(...e);e=e.map(v=>v/el);const f=cr(d,e),
  P=(c,r,w)=>o.L(c[0]+(e[0]*Math.cos(w)+f[0]*Math.sin(w))*r,c[1]+(e[1]*Math.cos(w)+f[1]*Math.sin(w))*r,c[2]+(e[2]*Math.cos(w)+f[2]*Math.sin(w))*r),up=b[1]>=a[1]?b:a,ur=up===b?r1:r0;
  for(let i=0;i<n;i++){const w0=i/n*6.2832,w1=(i+1)/n*6.2832,m=(w0+w1)/2,N=nrm(o,e[0]*Math.cos(m)+f[0]*Math.sin(m),e[1]*Math.cos(m)+f[1]*Math.sin(m),e[2]*Math.cos(m)+f[2]*Math.sin(m));o.quad([P(a,r0,w0),P(a,r0,w1),P(b,r1,w1),P(b,r1,w0)],N,col);}
  const c4=[0,2,4,6].map(i=>P(up,ur,i/n*6.2832));o.quad(c4,[0,1,0],col.map(v=>v*1.25));};
/* 널을 여러 겹 얹은 여섯 모 지붕 */
const hexRoof=(o,u,y,v,r,h,col,n=5)=>{const p=(k,rr,yy)=>o.L(u+Math.cos(k*1.0472)*rr,yy,v+Math.sin(k*1.0472)*rr);for(let j=0;j<n;j++){const ra=r*(1-j/n),rb=r*(1-(j+1)/n),ya=y+h*j/n,yb=y+h*(j+1)/n-.05;for(let k=0;k<6;k++){const m=(k+.5)*1.0472,c=Math.cos(m),q=Math.sin(m),cc=col.map(t=>t*(j%2?1:1.15));o.quad([p(k,ra,ya),p(k+1,ra,ya),p(k+1,Math.max(.03,rb),yb),p(k,Math.max(.03,rb),yb)],nrm(o,c*.6,.8,q*.6),cc);o.quad([p(k,ra,ya-.06),p(k+1,ra,ya-.06),p(k+1,ra,ya),p(k,ra,ya)],nrm(o,c,0,q),col);if(!j)o.quad([p(k,ra,ya-.06),p(k+1,ra,ya-.06),o.L(u,ya-.06,v),o.L(u,ya-.06,v)],[0,-1,0],col);}}};
/* 83: 소방차 모양 조합 놀이대. u 는 차의 길이(+가 운전석 쪽), +v 는 주황 미끄럼틀 쪽.
   물결 옆벽의 갈색 탑(119 글자, 노란 창틀)과 둥근 지붕, 붉은 차 몸통(둥근 창, 검은 바퀴), 빨강·회색 통 미끄럼틀 */
SET[83]=o=>{const{g,C,lb,post,bx,ball,hillAt,x,z}=o,wd=C('#6b4c3d'),wd2=C('#4e372d'),rd=C('#74302b'),yl=C('#e8c25a'),gy=C('#a9a29a'),og=C('#ea8a35'),wh=C('#f3f1ea'),bk=C('#26282b'),st=C('#8b9298'),gl=C('#3d4d5a');g.base=hillAt(x,z);
  /* 탑 */
  for(const[u,v]of[[-2.1,-1.15],[-2.1,1.15],[.35,-1.15],[.35,1.15]])post(u,v,3.7,.07,wd2);bx(-.9,1.62,0,2.7,.1,2.4,gy);
  const R=[[0,-3.3,-1.75],[.6,-2.85,-1.62],[1.2,-2.5,-1.4],[1.6,-2.3,-.7],[1.95,-2.2,.6],[2.5,-2.2,.62],[3.1,-2.4,.6],[3.6,-2.62,.62],[3.95,-2.3,.35],[4.18,-1.6,-.3]];
  for(const s of[-1,1]){slab(o,s*1.28,R,wd);const v=s*1.35;
    /* 노란 둥근 테 두른 창과 노란 물결 띠 */
    bx(-.25,2.75,v,1,.82,.03,yl);bx(-.25,2.84,v+s*.02,.8,.64,.03,gl);bx(-.25,2.84,v+s*.03,.06,.64,.03,yl);bx(-.25,3.13,v+s*.03,.8,.06,.03,yl);
    lb(-2.05,1.62,v,-1.3,1.72,v,.05,yl,.16);lb(-1.3,1.72,v,-.55,1.62,v,.05,yl,.16);lb(-.75,2.02,v,.05,2.3,v,.05,yl,.17);lb(.05,2.3,v,.6,2.22,v,.05,yl,.17);
    /* 119 (차 이름이 아니라 놀이기구의 숫자 꾸밈) */
    const d=s>0?1:-1,q=(a,b,c,e)=>lb(-1.62+d*a,2.62+b,v+s*.02,-1.62+d*c,2.62+e,v+s*.02,.045,wh,.09);q(-.36,0,-.36,.5);q(-.36,.5,-.45,.42);q(-.13,0,-.13,.5);q(-.13,.5,-.22,.42);q(.12,.28,.12,.44);q(.12,.44,.2,.5);q(.2,.5,.32,.5);q(.32,.5,.4,.42);q(.4,.42,.4,.14);q(.4,.14,.28,0);q(.28,0,.14,.02);q(.12,.28,.2,.22);q(.2,.22,.4,.24);bx(-1.62,2.46,v,.7,.07,.02,C('#e58a80'));}
  vault(o,-2.85,.95,3.55,.75,0,3,gy,10,og);
  /* 차 몸통 */
  o.solid(3.1,0,5,2.3,hillAt(x,z),2.4);o.solid(-.9,0,2.2,2.4,hillAt(x,z),2.4);
  bx(2.5,.55,0,4,.1,2.4,gy);
  for(const s of[-1,1]){bx(2.5,.62,s*1.18,4,.95,.08,rd);bx(2.5,.5,s*1.2,4.1,.14,.1,wd2);bx(2.5,1.55,s*1.2,4.1,.1,.1,yl);
    for(const u of[1.35,2.35,3.35]){hoop(o,u,1.98,s*1.24,.24,.36,yl);}bx(2.4,2.42,s*1.18,3.2,.34,.08,wh);for(let i=0;i<5;i++)bx(1.2+i*.6,2.48,s*1.2,.36,.2,.08,gl);
    for(const u of[.62,1.85,2.85,3.95])bx(u,1.6,s*1.18,.09,.86,.09,wd2);
    for(const u of[1.1,3.7]){const p=o.L(u,.6,s*1.3);hoop(o,u,.6,s*1.36,0,.6,bk,14);hoop(o,u,.6,s*1.37,0,.26,wh,10);hoop(o,u,.6,s*1.38,.05,.12,st,8);for(let i=0;i<12;i++){const a=i/12*6.2832,b=(i+1)/12*6.2832;lb(u+Math.cos(a)*.6,.6+Math.sin(a)*.6,s*1.3,u+Math.cos(b)*.6,.6+Math.sin(b)*.6,s*1.3,.12,bk,.05);}}}
  vault(o,.85,4.05,2.7,.62,0,2.7,gy,8,wd);
  bx(4.55,.55,0,.12,1.05,2.4,rd);bx(5,.55,0,.9,.62,2,rd);bx(5.46,.72,0,.05,.26,1.5,st);for(const s of[-1,1])ball(5.46,.95,s*.75,.05,.15,.15,yl);bx(4.6,1.6,0,.06,.8,2.2,gl);
  bx(4.4,2.95,0,.3,.16,.9,C('#d8322e'));
  /* 앞쪽 처마(활꼴 지붕과 두 기둥), 주황 미끄럼틀, 사다리 */
  for(const u of[.5,2.3])post(u,2.55,2.75,.08,wd2);vault(o,.2,2.6,2.72,.45,2.0,1.5,wd,7,og);bx(1.4,1.2,1.75,1.7,.1,1.1,gy);
  lb(1.0,1.3,2.2,1.0,.28,4.3,.62,C('#c9ced2'),.05);lb(1.0,.28,4.3,1.0,.2,5,.62,C('#c9ced2'),.05);for(const s of[-1,1]){lb(1.0+s*.36,1.52,2.1,1.0+s*.36,.46,4.3,.07,og,.32);lb(1.0+s*.36,.46,4.3,1.0+s*.36,.36,5,.07,og,.3);}
  lb(2.1,1.25,2.35,2.1,.05,4.1,.8,wd,.07);for(const s of[-1,1])lb(2.1+s*.45,2.05,2.35,2.1+s*.45,.85,4.1,.06,yl);for(let i=0;i<5;i++)lb(1.72,1.1-i*.24,2.6+i*.35,2.48,1.1-i*.24,2.6+i*.35,.07,yl);
  /* 옆 마루와 빨강·회색 통 미끄럼틀 */
  bx(-3.2,1.6,-.6,1.7,.1,1.2,gy);for(const[u,v]of[[-3.9,-1.15],[-3.9,-.05],[-2.6,-1.15]])post(u,v,2.7,.08,wd2);for(const v of[-1.18,-.02])for(let i=0;i<7;i++)bx(-3.85+i*.22,1.7,v,.15,.8,.05,wd);
  {const P=[];for(let i=0;i<=16;i++){const a=2.2+i/16*7.2;P.push([-4.9+Math.cos(a)*.95,2.15-i/16*1.7,-1.0+Math.sin(a)*.95]);}P.push([-4.6,.42,.9]);o.tube(P,.46,[C('#c3262b'),C('#b3aca4')],44);post(-4.9,-1.0,2.1,.08,st);}
  g.base=null;};
/* 84: 흰 밧줄을 펼친 오르기 틀. 붉은 머리의 가운데 기둥에서 여섯 갈래로 밧줄이 내려온다 */
SET[84]=o=>{const{g,C,lb,post,ball,hillAt,x,z}=o,wh=C('#e9edf0'),bk=C('#2d3034'),rd=C('#cf2f2b');g.base=hillAt(x,z);post(0,0,3.3,.09,wh);ball(0,3.35,0,.2,.26,.2,rd);const A=[];for(let i=0;i<6;i++){const a=i*1.0472+.3;A.push([Math.cos(a)*2.7,Math.sin(a)*2.7]);}
  for(const[u,v]of A){lb(u*1.08,0,v*1.08,u*.92,1.15,v*.92,.12,bk);lb(0,3,0,u*.95,1.05,v*.95,.045,wh);}
  for(const f of[.38,.68,.95])for(let i=0;i<6;i++){const a=A[i],b=A[(i+1)%6],y=3-(1.95)*f/.95;lb(a[0]*f,y,a[1]*f,b[0]*f,y,b[1]*f,.04,wh);}g.base=null;};
/* 85: 회색 가로살 지붕의 큰 쉼터(긴 쪽 u)와 갈색 탁자 둘 */
SET[85]=o=>{const{g,C,bx,post,lb,hillAt,x,z}=o,dk=C('#3b3f45'),gy=C('#9aa0a6'),wd=C('#7c4c33');g.base=hillAt(x,z);for(const u of[-2.9,2.9])for(const v of[-2.1,2.1])bx(u,0,v,.2,2.9,.2,dk);for(const v of[-2.3,2.3])bx(0,2.85,v,6.9,.24,.14,dk);for(const u of[-3.4,3.4])bx(u,2.85,0,.14,.24,4.7,dk);
  for(let i=0;i<17;i++)bx(-3.2+i*.4,3.02,0,.24,.07,4.6,gy);
  for(const u of[-1.4,1.4]){bx(u,.7,0,1.7,.07,.8,wd);for(const v of[-.75,.75])bx(u,.42,v,1.7,.07,.32,wd);for(const e of[-.6,.6])bx(u+e,0,0,.1,.7,1.3,dk);}g.base=null;};
/* 86: 작은 아이들 자리. 둥근 지붕의 작은 나무 집과 낮은 흰 미끄럼틀 */
SET[86]=o=>{const{g,C,bx,post,lb,hillAt,x,z}=o,wd=C('#8a5a3c'),rd=C('#b5332d'),wh=C('#eef0f0'),yl=C('#e8c25a');g.base=hillAt(x,z);for(const u of[-.8,.8])for(const v of[-.8,.8])post(u,v,2.1,.07,wd);bx(0,.7,0,1.8,.1,1.8,C('#a9a29a'));for(const v of[-.85,.85])bx(0,.8,v,1.6,.6,.06,rd);bx(-.85,.8,0,.06,.6,1.6,wd);vault(o,-1.15,1.15,2.05,.45,0,2.1,C('#9a938b'),7,yl);
  lb(.85,.85,0,2.6,.2,0,.6,wh,.05);lb(2.6,.2,0,3.2,.16,0,.6,wh,.05);for(const s of[-1,1])lb(.85,1.05,s*.34,2.9,.32,s*.34,.06,C('#e0862f'),.24);for(let i=0;i<3;i++)bx(-1.1-i*.3,.5-i*.22,0,.3,.08,.9,wd);g.base=null;};

/* ───── 경사놀이공간(다시 꾸밈) ─────
   가운데(u=0, v=0)는 비탈 위 가장자리의 한가운데. 비탈 아래에서 올려다볼 때 왼쪽이 u 의 -, 오른쪽이 +. +v 는 비탈 아래쪽. H(u,v) 는 그 자리 땅 높이 */
const slope=o=>{const H=(u,v)=>{const q=o.at(u,v);return o.hillAt(q[0],q[1]);};o.g.base=0;return H;};
/* 색 널 울타리 한 줄: 점 [u,v] 들을 잇는다. 널마다 제 자리 땅 높이에 선다 */
const pales=(o,H,P,cs,h=1.05,y0)=>{let k=0;const nt=o.C('#c9a572');for(let i=0;i+1<P.length;i++){const a=P[i],b=P[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/.27)),dy=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);
  for(let j=0;j<n;j++,k++){const t=(j+.5)/n,u=a[0]+(b[0]-a[0])*t,v=a[1]+(b[1]-a[1])*t,y=y0===undefined?H(u,v):y0;o.bx(u,y+.08,v,.17,h+((k*7)%3)*.05,.05,cs[(k*5+(k>>2))%cs.length],dy);}
  const m=Math.max(1,Math.round(l/2.2));for(let j=0;j<m;j++){const p=t=>{const u=a[0]+(b[0]-a[0])*t,v=a[1]+(b[1]-a[1])*t;return[u,(y0===undefined?H(u,v):y0),v];},c=p(j/m),d=p((j+1)/m);for(const r of[.32,.82])o.lb(c[0],c[1]+r,c[2],d[0],d[1]+r,d[2],.05,nt,.08);o.bx(c[0],c[1],c[2],.13,h+.22,.13,nt,dy);}}};
/* 88: 통나무 망루 둘(색 널 벽, 짙은 네모 지붕)과 그 사이 다리, 비탈로 건너가는 갈색 그물 다리, 왼쪽 가장자리를 따라 오르는 통나무 널다리 */
SET[88]=o=>{const{C,lb,bx,post,at}=o,H=slope(o),lg=C('#5f493c'),l2=C('#776353'),dk=C('#4a3a31'),rf=C('#453e38'),pk=C('#8f4f54'),gr=C('#7fb53a'),nt=C('#8a4036'),cs=[l2,lg,l2,gr,lg,pk,l2,lg,gr];
  const log=(u0,y0,v0,u1,y1,v1,w=.24)=>pipe(o,[u0,y0,v0],[u1,y1,v1],w*.58,w*.48,lg);
  const tower=(cu,cv,hd,s)=>{const y=H(cu,cv);for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])log(cu+a*s*1.12,y-.2,cv+b*s*1.12,cu+a*s*.94,y+hd+2.5,cv+b*s*.94,.26);bx(cu,y+hd,cv,s*2.3,.14,s*2.3,dk);
    for(const sd of[-1,1])for(let j=0;j<9;j++){const e=-s+(j+.5)*s*2/9;bx(cu+e,y+hd+.1,cv+sd*s,.16,1.0+(j%3)*.07,.06,cs[j]);bx(cu+sd*s,y+hd+.1,cv+e,.06,1.0+(j%2)*.08,.16,cs[(j+4)%9]);}
    hexRoof(o,cu,y+hd+2.3,cv,s*1.75,1.05,rf);return y+hd;};
  const yA=tower(-12.2,12.4,2.3,1.25),yB=tower(-9.4,7.8,2.3,1.05);
  /* 두 망루를 잇는 낮은 마루와 오르는 계단 */
  {const y=H(-9.6,11.6)+1.75;bx(-9.7,y,11.4,1.9,.13,1.9,dk);for(const[a,b]of[[-.9,-.9],[.9,-.9],[.9,.9],[-.9,.9]])log(-9.7+a,y-2,11.4+b,-9.7+a*.96,y+1.5+(a>0&&b>0?1.6:0),11.4+b*.96,.22);for(let j=0;j<7;j++)bx(-10.5+j*.27,y+.1,12.3,.17,1.05,.06,cs[(j+2)%9]);
    lb(-10.95,yA+.05,12.2,-10.5,y+.1,11.6,1,dk,.1);lb(-9.6,y+.1,10.5,-9.4,yB+.05,8.8,1,dk,.1);for(let i=0;i<7;i++)bx(-8.5+i*.02,y-.2-i*.25,11.6+i*.27,.95,.08,.3,l2);}
  /* 그물 다리: 망루 → 왼쪽 전망 마루 */
  {const a=[-8.4,yB+.05,7.4],b=[-6.9,H(-6.4,4.6)+1.35,5.9];lb(...a,...b,1,dk,.1);for(const s of[-1,1]){lb(a[0]+s*.35,a[1]+1.05,a[2]+s*.4,b[0]+s*.35,b[1]+1.05,b[2]+s*.4,.06,nt);for(let i=0;i<=10;i++){const t=i/10;lb(a[0]+(b[0]-a[0])*t+s*.35,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t+s*.4,a[0]+(b[0]-a[0])*t+s*.35,a[1]+(b[1]-a[1])*t+1.05,a[2]+(b[2]-a[2])*t+s*.4,.03,nt);}for(const h of[.2,.4,.62,.84])lb(a[0]+s*.35,a[1]+h,a[2]+s*.4,b[0]+s*.35,b[1]+h,b[2]+s*.4,.03,nt);}}
  /* 망루 A 에서 왼쪽 통나무 널다리로 가는 그물 다리 */
  {const a=[-13.4,yA+.05,11.6],b=[-15.3,H(-15.6,8)+1.5,8.4];lb(...a,...b,.95,dk,.1);for(const s of[-1,1])for(const h of[.35,.7,1.05])lb(a[0]+s*.4,a[1]+h,a[2]+s*.3,b[0]+s*.4,b[1]+h,b[2]+s*.3,h>1?.06:.03,nt);}
  /* 왼쪽 가장자리의 널다리: 아래에서 비탈 위까지, 비스듬한 통나무 기둥이 양옆에 선다 */
  const W=[[-15.2,14.6,.5],[-15.6,11.2,.9],[-15.6,8,1.3],[-15.5,4.8,.8],[-15.3,1.6,.15]];
  for(let i=0;i+1<W.length;i++){const a=W[i],b=W[i+1],ya=H(a[0],a[1])+a[2],yb=H(b[0],b[1])+b[2];lb(a[0],ya,a[1],b[0],yb,b[1],1.15,dk,.12);for(const s of[-1,1]){lb(a[0]+s*.55,ya+.18,a[1],b[0]+s*.55,yb+.18,b[1],.08,l2,.3);lb(a[0]+s*.75,ya+1.0,a[1],b[0]+s*.75,yb+1.0,b[1],.04,C('#d9d2c4'));}}
  for(let i=0;i<W.length;i++){const a=W[i],y=H(a[0],a[1]);for(const s of[-1,1])log(a[0]+s*.62,y-.3,a[1]-.25,a[0]+s*(1.0+(i%2)*.25),y+a[2]+1.6+((i*3+(s>0?1:0))%3)*.5,a[1]+.35*(i%2?1:-1),.2);}
  o.g.base=null;};
/* 89: 두 단의 색 널 울타리, 청록 받침 전망 마루 둘, 비탈 위 투명판 전망대, 주황 그물 오르기, 위쪽 짧은 통 미끄럼틀 */
SET[89]=o=>{const{C,lb,bx,ball,tube,quad,L}=o,H=slope(o),nt=C('#ddb97e'),bl=C('#3f86c8'),gr=C('#6da844'),tl=C('#2f9a8e'),tb=C('#23907c'),og=C('#f08a35'),bk=C('#2b2f2d'),gl=C('#b9c9c6'),gy=C('#b7b2a8');
  const top=[nt,bl,nt,bl,nt,nt,bl],mid=[nt,gr,nt,tl,nt,gr,bl];
  /* 비탈 위 가장자리: 파랑·나무색 널. 계단이 닿는 자리는 틔운다 */
  pales(o,H,[[-14.4,.4],[.2,.4]],top);pales(o,H,[[2.7,.4],[16.6,.4]],top);
  /* 가운데 단: 초록·청록·나무색 널 */
  pales(o,H,[[-8.8,4.7],[-8.2,4.7]],mid);pales(o,H,[[-4.1,4.7],[-3.4,4.7]],mid);pales(o,H,[[-1.3,4.7],[.1,4.7]],mid);pales(o,H,[[2.8,4.4],[3.9,4.4]],mid);pales(o,H,[[5.7,4.4],[8.3,4.4]],mid);pales(o,H,[[12,4.4],[12.8,4.2]],mid);
  /* 오른쪽 끝: 비탈을 따라 내려가는 울타리 */
  pales(o,H,[[16.6,.4],[16.9,5],[17,9],[16.8,14]],[nt,nt,bl,nt,gr]);
  /* 왼쪽 바깥 울타리 */
  pales(o,H,[[-17,3.5],[-17.2,9],[-17,15]],[bl,nt,bl,nt,nt]);
  /* 청록 받침 위의 전망 마루 */
  for(const[u,w]of[[-6.1,3.9],[10.1,3.6]]){const v0=3.4,v1=6.7,yb=H(u,v1)-.3,yt=H(u,4.6)+1.05,vm=(v0+v1)/2;bx(u,yb,vm,w,yt-yb,v1-v0,tb);o.solid(u,vm+.6,w,v1-v0-1.2,yb,yt-yb);bx(u,yt,vm,w+.16,.12,v1-v0+.16,C('#b98f5c'));for(let i=0;i<Math.round(w/.4);i++)bx(u-w/2+.2+i*.4,yb,v1+.015,.03,yt-yb,.03,C('#1c7a69'));
    pales(o,H,[[u-w/2,v0],[u-w/2,v1],[u+w/2,v1],[u+w/2,v0]],mid,1.05,yt+.05);}
  /* 비탈 위의 투명판 전망대(초록 받침, 나무 틀) */
  for(const[u,w]of[[-10.2,2.6],[9.3,2.6]]){const y=H(u,1.6),v=1.9;bx(u,y-.6,v,w,1.35,1.8,gr);for(const a of[-1,1])for(const b of[-1,1])bx(u+a*w/2,y+.7,v+b*.9,.12,1.7,.12,nt);for(const yy of[1.0,2.3]){for(const b of[-1,1])bx(u,y+yy,v+b*.9,w,.09,.09,nt);for(const a of[-1,1])bx(u+a*w/2,y+yy,v,.09,.09,1.8,nt);}bx(u,y+1.1,v+.9,w-.1,1.2,.03,gl);for(const a of[-1,1])bx(u+a*w/2,y+1.1,v,.03,1.2,1.7,gl);for(let i=0;i<8;i++)bx(u-w/2+.2+i*(w-.4)/7,y+.8,v+.93,.15,.8,.04,[nt,gr,nt,C('#d8776a')][i%4]);}
  /* 주황 그물 오르기 */
  {const u0=-3.3,u1=-1.5,a=11.6,b=4.9,ya=H(-2.4,a)+.25,yb=H(-2.4,b)+.75;for(const u of[u0,u1])lb(u,ya,a,u,yb,b,.12,og);for(let i=0;i<=5;i++){const t=i/5;lb(u0,ya+(yb-ya)*t,a+(b-a)*t,u1,ya+(yb-ya)*t,a+(b-a)*t,.09,og);}for(let i=0;i<=24;i++){const t=i/24;lb(u0,ya+(yb-ya)*t-.03,a+(b-a)*t,u1,ya+(yb-ya)*t-.03,a+(b-a)*t,.035,bk);}for(let i=1;i<8;i++){const u=u0+(u1-u0)*i/8;lb(u,ya-.03,a,u,yb-.03,b,.035,bk);}for(const u of[u0,u1])lb(u,ya-.3,a,u,ya,a,.12,og);}
  /* 위쪽 짧은 통 미끄럼틀(회색·주황) */
  tube([[-2.2,H(-2.2,.6)+1.0,.5],[-2.5,H(-2.5,2.4)+.75,2.4],[-2.9,H(-2.9,4.2)+.6,4.2]],.52,[C('#a9a49b'),og,C('#a9a49b')],10);bx(-2.2,H(-2.2,0),-.2,1.7,1.0,1.2,tb);
  o.g.base=null;};
/* 90: 넓은 나무 계단과 양옆 벽(왼쪽은 나무 살, 오른쪽은 물결 모양 벽에 색 동그라미), 큰 나비가 앉은 굽은 초록 기둥 넷 */
SET[90]=o=>{const{C,lb,bx,ball,L,quad}=o,H=slope(o),st=C('#6f5a4c'),s2=C('#8a7362'),nt=C('#d9b27a'),wl=C('#eccb95'),ds=['#ef8f7c','#7cc6a4','#6a4f6e','#5bb0d8','#f0c45a'].map(C),gr=C('#5cb531'),br=C('#6a2a22'),r2=C('#a8322a'),yl=C('#e8b93a');
  const v0=.6,v1=12.2,N=32,U=1.45,hw=1.15;let py=H(U,v1)+.02;const Y=[];for(let i=0;i<=N;i++){const v=v1+(v0-v1)*i/N;Y.push(Math.max(H(U,v),H(U-hw,v),H(U+hw,v))+.1);}
  for(let i=0;i<N;i++){const v=v1+(v0-v1)*(i+.5)/N,d=(v1-v0)/N;bx(U,Y[i]-.12,v,hw*2,.2,d+.05,i%2?st:s2);}
  /* 난간벽: 왼쪽 나무 살 + 손잡이 */
  for(let i=0;i<34;i++){const v=v1+.2+(v0-v1)*(i+.5)/34,k=Math.min(N,i);bx(U-hw-.12,H(U-hw-.12,v)-.1,v,.07,1.25,.2,i%5===2?C('#c79a62'):nt);}
  for(let i=0;i<N;i+=4)lb(U-hw-.02,Y[i]+.95,v1+(v0-v1)*i/N,U-hw-.02,Y[Math.min(N,i+4)]+.95,v1+(v0-v1)*Math.min(N,i+4)/N,.08,C('#6d747a'));
  /* 오른쪽 물결 벽 */
  {const u=U+hw+.14,n=28,top=t=>1.15+.38*Math.sin(t*9.5+.6)+.25*Math.sin(t*3.1),P=i=>{const t=i/n,v=v1+.5+(v0-v1-.5)*t,y=H(u,v);return[v,y-.15,y+top(t)];};for(let i=0;i<n;i++){const a=P(i),b=P(i+1);for(const s of[-1,1])quad([L(u+s*.07,a[1],a[0]),L(u+s*.07,b[1],b[0]),L(u+s*.07,b[2],b[0]),L(u+s*.07,a[2],a[0])],nrm(o,s,0,0),wl);lb(u,a[2],a[0],u,b[2],b[0],.16,C('#4f8fb0'),.07);}
    for(let i=1;i<n;i+=1){const a=P(i),h=a[2]-a[1],r=.16+((i*5)%4)*.055,y=a[1]+.35+((i*7)%5)/5*(h-.75);for(const s of[-1,1]){const q=(t,k)=>L(u+s*.085,y+Math.sin(t)*k,a[0]+Math.cos(t)*k);for(let j=0;j<5;j++){const t0=j/5*3.1416,t1=(j+1)/5*3.1416;quad([q(t0,r),q(t1,r),q(-t1,r),q(-t0,r)],nrm(o,s,0,0),ds[(i*3+(s>0?1:0))%5]);}}}}
  /* 굽은 초록 줄기 끝의 붉은 나비 */
  for(const[u,v,h,b]of[[-.3,3.2,4.4,.5],[3.5,2.4,4.7,-.45],[4.4,3.4,3.9,.55],[-.9,1.6,4.9,-.4]]){const y=H(u,v);let pu=u,pv=v,pq=y-.2;for(let i=1;i<=7;i++){const t=i/7,nu=u+b*t*t*1.3,nv=v+b*.4*Math.sin(t*3),ny=y+h*t;lb(pu,pq,pv,nu,ny,nv,.13,gr);pu=nu;pv=nv;pq=ny;}
    for(const s of[-1,1]){ball(pu+s*.36,pq+.2,pv+.1,.36,.07,.27,br);ball(pu+s*.36,pq+.23,pv+.1,.27,.07,.19,r2);ball(pu+s*.26,pq+.12,pv-.24,.25,.06,.2,br);ball(pu+s*.26,pq+.15,pv-.24,.17,.06,.13,r2);ball(pu+s*.52,pq+.27,pv+.14,.07,.04,.07,yl);ball(pu+s*.3,pq+.27,pv+.2,.06,.04,.06,yl);}ball(pu,pq+.12,pv,.08,.1,.34,C('#33201c'));}
  o.g.base=null;};
/* 91: 긴 통 미끄럼틀. 회색 통에 주황·노랑·투명한 마디, 위에는 흰 성벽 모양 문, 아래는 벌어진 입구와 붉은 갓 */
SET[91]=o=>{const{C,lb,bx,ball,post}=o,H=slope(o),gy=C('#b5aea4'),og=C('#f07f22'),cl=C('#8f8f8a'),yl=C('#f0b429'),wh=C('#f0efe9'),rd=C('#d8322c');
  const A=[4.75,3.6],B=[7.0,13.2],yA=H(...A)+1.25,yB=H(...B)+.78,ln=Math.hypot(B[0]-A[0],B[1]-A[1]),n=22,P=t=>{const u=A[0]+(B[0]-A[0])*t,v=A[1]+(B[1]-A[1])*t+0,y=Math.max(yA+(yB-yA)*Math.min(1,t*1.06)-.25*Math.sin(t*3.14),H(u,v)+.74);return[u,y,v];};
  const col=t=>t<.1?gy:t<.17?cl:t<.33?og:t<.45?gy:t<.55?cl:t<.7?gy:t<.78?yl:gy,R=.68,m=9;let prev=null;const quad=o.quad;
  for(let i=0;i<=n;i++){const t=i/n,p=P(t),q=P(Math.min(1,t+.02)),r0=P(Math.max(0,t-.02)),d=[q[0]-r0[0],q[1]-r0[1],q[2]-r0[2]],l=Math.hypot(...d);d[0]/=l;d[1]/=l;d[2]/=l;const sl=Math.hypot(d[0],d[2]),s=[-d[2]/sl,0,d[0]/sl],up=[s[1]*d[2]-s[2]*d[1],s[2]*d[0]-s[0]*d[2],s[0]*d[1]-s[1]*d[0]],f=up[1]<0?-1:1,rr=R*(t>.93?1.12:1)*(i%2?1:1.03),ring=[];
    for(let j=0;j<=m;j++){const a=j/m*6.2832,cs=Math.cos(a),sn=Math.sin(a)*f;ring.push([p[0]+(s[0]*cs+up[0]*sn)*rr,p[1]+(up[1]*sn)*rr,p[2]+(s[2]*cs+up[2]*sn)*rr,s[0]*cs+up[0]*sn,up[1]*sn,s[2]*cs+up[2]*sn]);}
    if(prev)for(let j=0;j<m;j++){const a=prev[j],b=prev[j+1],c=ring[j+1],e=ring[j];quad([o.L(a[0],a[1],a[2]),o.L(b[0],b[1],b[2]),o.L(c[0],c[1],c[2]),o.L(e[0],e[1],e[2])],nrm(o,(a[3]+b[3])/2,(a[4]+b[4])/2,(a[5]+b[5])/2),col(t-.5/n));}prev=ring;}
  /* 아래쪽 입구: 벌어진 바닥과 안쪽(어두운 원), 붉은 갓 */
  {const p=P(1),k=o.at(0,0);const yaw=0;hoop(o,p[0],p[1],p[2]+.12,0,.62,C('#4a4540'),12);lb(p[0],H(B[0],B[1])+.12,p[2]-.1,p[0]+.25,H(B[0],B[1])+.1,p[2]+1.1,1.15,gy,.08);for(const s of[-1,1])lb(p[0]+s*.6,p[1]-.25,p[2]-.1,p[0]+.25+s*.55,H(B[0],B[1])+.22,p[2]+1.1,.08,gy,.4);for(let i=0;i<6;i++){const a=i/6*3.1416,b=(i+1)/6*3.1416;lb(p[0]+Math.cos(a)*.78,p[1]+Math.sin(a)*.78,p[2]+.05,p[0]+Math.cos(b)*.78,p[1]+Math.sin(b)*.78,p[2]+.05,.16,rd,.3);}}
  for(const t of[.35,.62]){const p=P(t);lb(p[0],H(p[0],p[2])-.2,p[2],p[0],p[1]-.6,p[2],.1,C('#5a4a40'));}
  /* 위쪽: 흰 성벽 모양 문과 작은 마루 */
  {const y=H(4.6,2.9);bx(4.6,y-.5,2.6,1.9,1.2,1.7,C('#23907c'));for(const s of[-1,1])bx(4.6+s*.86,y+.7,3.4,.18,1.6,.12,wh);bx(4.6,y+2.1,3.4,1.9,.25,.12,wh);for(let i=0;i<4;i++)bx(3.85+i*.5,y+2.35,3.4,.26,.24,.12,wh);}
  o.g.base=null;};
/* 92: 밧줄 비탈. 위의 말뚝에서 검은 밧줄이 비탈로 늘어진다 */
SET[92]=o=>{const{C,lb,bx,ball}=o,H=slope(o),bk=C('#26282b'),nt=C('#c9a572');for(let k=0;k<3;k++){const u=13.4+k*1.25;bx(u,H(u,4.4),4.4,.14,.8,.14,nt);let a=[u,H(u,4.4)+.6,4.4];for(let i=1;i<=7;i++){const v=4.4+i*1.15,uu=u+.25*Math.sin(i*1.1+k),b=[uu,H(uu,v)+.07,v];lb(...a,...b,.05,bk);if(i%2)ball(uu,b[1]+.02,v,.08,.08,.08,bk);a=b;}}o.g.base=null;};

/* ───── 동탄순환대로 다리 아래(신리천 북쪽 물가) ─────
   여기의 땅 높이는 다리 바닥이 아니라 다리 밑 땅(groundAt)이다. u 는 물가 길을 따라 동남쪽, -v 가 물가에서 먼 쪽(비탈 쪽) */
/* 94: 짚라인. 통나무 틀과 나무 발판에서 타고 나가 통나무 세 발 틀까지 간다. 옆에 분홍 끈이 걸린 통나무 틀 */
SET[94]=o=>{const{g,C,lb,bx,post,ball,groundAt,at}=o,H=(u,v)=>{const q=at(u,v);return groundAt(q[0],q[1]);},lg=C('#4f3d34'),l2=C('#6d4d3d'),wd=C('#94714f'),cb=C('#3a3d41'),pk=C('#d08a90');g.base=0;const log=(a,b,w=.24)=>{const m=a.map((v,i)=>(v+b[i])/2+(i===1?0:(w>.25?.12:.07)*(i?1:-1)));pipe(o,a,m,w*.62,w*.56,lg);pipe(o,m,b,w*.56,w*.46,lg);};
  const y0=H(0,0),y1=H(21,0);
  const frame=(u,y,w,h)=>{for(const s of[-1,1]){log([u-.75,y-.2,s*(w+.45)],[u+.15,y+h+.35,s*w*.9]);log([u+.85,y-.2,s*(w+.35)],[u-.1,y+h+.2,s*w*.95],.22);}log([u,y+h,-w-.5],[u,y+h,w+.5],.26);};
  frame(0,y0,1.35,3.4);frame(-5.2,H(-5.2,0),1.3,3.1);
  bx(-.6,y0+.02,0,2.6,.62,1.9,C('#8a5c3c'));bx(-.6,y0+.64,0,2.7,.08,2,wd);lb(.7,y0+.66,0,3.1,y0+.06,0,1.9,wd,.08);for(let i=0;i<3;i++)bx(-2.1-i*.32,y0,0,.32,.5-i*.17,1.7,C('#8a5c3c'));
  /* 분홍 끈 */
  for(const f of[.9,1.35,1.8,2.2])lb(-5.2+.3,H(-5.2,0)+f,-1.5,-5.2-.3,H(-5.2,0)+f+.15,1.5,.05,pk,.09);for(const v of[-1.2,1.2])lb(-.6,y0+1.5,v,.5,y0+1.65,v,.04,pk,.08);
  /* 세 발 틀(먼 쪽) */
  log([20.1,y1-.2,-1.9],[21.35,y1+3.75,.5],.3);log([20.6,y1-.2,1.9],[21.1,y1+3.75,-.45],.3);log([22.9,y1-.2,.1],[21.1,y1+3.5,0],.26);log([20.1,y1+3.05,.1],[22.4,y1+3.2,-.1],.24);
  /* 줄과 앉는 자리 */
  let a=[0,y0+3.3,0];for(let i=1;i<=8;i++){const t=i/8,b=[21*t,y0+3.3+(y1+3.05-y0-3.3)*t-.42*Math.sin(t*3.1416),0];lb(...a,...b,.045,cb);a=b;}
  {const u=5.2,y=y0+3.3-.42*Math.sin(5.2/21*3.1416);bx(u,y-.12,0,.3,.14,.1,cb);lb(u,y-.1,0,u,y0+.85,0,.04,cb);o.g.shape(o.CY,at(u,0)[0],y0+.8,at(u,0)[1],.2,.08,.2,C('#1f2124'));}
  o.g.base=null;};
/* 95: 모래놀이 바구니와 삽(색 통 몇 개), 모래 더미 */
SET[95]=o=>{const{g,C,bx,ball,post,groundAt,at,rand,x,z}=o,sd=C('#a48a63'),cs=['#e0452f','#f0b429','#3f86c8','#4fae5a','#f07f22'].map(C);g.base=0;for(let i=0;i<7;i++){const u=(rand(x+i,z)-.5)*12,v=(rand(z,x+i)-.5)*4.2,q=at(u,v),y=groundAt(q[0],q[1]);if(i%2)ball(u,y-.02,v,.7+rand(i,x)*.5,.24,.6,sd);else{post(u,v,.24,.14,cs[i%5],y);bx(u+.35,y+.02,v+.1,.4,.05,.08,cs[(i+2)%5],i);}}g.base=null;};
/* 96: 거울 네모 기둥 조형물 마당. 물가 길보다 한 단 높은 벽돌 마당(높이는 world.js 의 plaza 데크가 준다)에 거울 같은 네모 기둥이 숲처럼 서 있다.
   앞쪽은 회색 살 벽과 난간, 그 앞에 나무 긴 의자. u 길이 26(양 끝 1.2m 는 계단), v 폭 7.6 */
SET[96]=o=>{const{g,C,bx,lb,quad,L,groundAt,at,rand,x,z}=o,Y=groundAt(x,z),h=.75,y0=Y-h,LU=13,W=3.8,bk=['#8d7668','#83695c','#968172','#8a7266'].map(C),dk=C('#4a3c3c'),lt=C('#aaa59b'),gy=C('#aeb4b8'),rs=C('#8a3a22'),wd=C('#6e3626'),bl=C('#3a3e43'),st=C('#c6cbce');g.base=0;
  const flat=(u0,u1,v0,v1,y,c)=>quad([L(u0,y,v0),L(u1,y,v0),L(u1,y,v1),L(u0,y,v1)],[0,1,0],c);
  /* 바닥 벽돌: 줄마다 색을 조금씩 달리하고, 짙은 벽돌과 밝은 벽돌을 드문드문 */
  for(let i=0;i<32;i++)for(let j=0;j<10;j++)flat(-LU+1.2+i*(2*LU-2.4)/32,-LU+1.2+(i+1)*(2*LU-2.4)/32,-W+j*W/5,-W+(j+1)*W/5,Y,bk[(i*3+j*5+((i*j)%3))%4]);
  for(let i=0;i<34;i++){const u=(rand(x+i,z+3)-.5)*(2*LU-4),v=(rand(z+i,x+7)-.5)*(2*W-1);flat(u,u+.42,v,v+.22,Y+.012,i%3?dk:lt);}
  /* 앞 벽(물가 길 쪽, +v): 녹슨 색 바탕에 회색 살 */
  const wall=(v,s)=>{quad([L(-LU+1.2,y0-.3,v),L(LU-1.2,y0-.3,v),L(LU-1.2,Y,v),L(-LU+1.2,Y,v)],nrm(o,0,0,s),s>0?rs:C('#8d8f90'));if(s>0){for(let i=0;i<76;i++)bx(-LU+1.35+i*.31,y0,v+.03,.17,h,.05,gy);bx(0,Y-.06,v+.02,2*LU-2.4,.1,.2,C('#c9c7c0'));}};wall(W,1);wall(-W,-1);
  /* 양 끝 계단 */
  for(const s of[-1,1])for(let i=0;i<4;i++){const u=s*(LU-1.2+.15+i*.3);bx(u,y0-.2,0,.3,h*(1-(i+1)/5)+.2,2*W,C(i%2?'#a9a49a':'#b7b2a8'));}
  /* 난간 */
  const rail=(u0,v0,u1,v1)=>{const l=Math.hypot(u1-u0,v1-v0),n=Math.round(l/2),m=Math.round(l/.16);lb(u0,Y+1.05,v0,u1,Y+1.05,v1,.06,st);lb(u0,Y+.92,v0,u1,Y+.92,v1,.04,st);lb(u0,Y+.16,v0,u1,Y+.16,v1,.04,st);for(let i=0;i<=n;i++)bx(u0+(u1-u0)*i/n,Y,v0+(v1-v0)*i/n,.08,1.08,.08,st);for(let i=0;i<m;i++){const t=(i+.5)/m;lb(u0+(u1-u0)*t,Y+.16,v0+(v1-v0)*t,u0+(u1-u0)*t,Y+.92,v0+(v1-v0)*t,.022,st);}};rail(-LU+1.2,W-.08,LU-1.2,W-.08);
  /* 거울 기둥: 아래는 벽돌이, 위는 바깥 빛이 비치는 것처럼 세로로 색이 바뀐다 */
  const lo=C('#8a6a5c'),md=C('#c8d2d6'),up=C('#e9f1f5'),sky=C('#a9c9da'),mix=(a,b,t)=>a.map((q,i)=>q+(b[i]-q)*t),PL=[];
  for(let i=0;PL.length<34&&i<300;i++){const u=(rand(x+i*3,z)-.5)*(2*LU-5),v=(rand(z+i*3,x)-.5)*(2*W-2.2);if(PL.some(p=>Math.hypot(p[0]-u,p[1]-v)<1.55))continue;PL.push([u,v]);}
  PL.forEach(([u,v],i)=>{o.solid(u,v,.42,.42,Y,2);const w=.34+rand(i,x)*.16,H=1.35+rand(z,i)*1.35,ya=rand(i,z)*.5-.25,c=Math.cos(ya),s=Math.sin(ya),K=[[-w/2,-w/2],[w/2,-w/2],[w/2,w/2],[-w/2,w/2]].map(p=>[u+p[0]*c-p[1]*s,v+p[0]*s+p[1]*c]);
    for(let k=0;k<4;k++){const A=K[k],B=K[(k+1)%4],n=nrm(o,(B[1]-A[1])/w,0,-(B[0]-A[0])/w),cut=.35+rand(i*4+k,x)*.3;
      /* 한 면을 세로로 둘로 나눠, 비친 모습이 어긋나 보이게 한다. 아래는 벽돌 바닥, 가운데는 짙은 나무 살이나 풀빛, 위는 하늘 */
      for(let e=0;e<2;e++){const m=[A[0]+(B[0]-A[0])*cut,A[1]+(B[1]-A[1])*cut],a=e?m:A,b=e?B:m,t=rand(i*9+k*2+e,z),mid=[C('#5d463c'),C('#7f9a74'),C('#8a9298'),C('#4b5357')][Math.floor(rand(k+e*7,i)*4)],cs=[mix(lo,md,.1+t*.25),mix(mid,md,.25+t*.35),mix(mid,sky,.55+t*.3),mix(sky,up,.3+t*.7)],f=[0,.28+t*.1,.6+t*.12,1];
        for(let j=0;j<3;j++){const ql=[L(a[0],Y+H*f[j],a[1]),L(b[0],Y+H*f[j],b[1]),L(b[0],Y+H*f[j+1],b[1]),L(a[0],Y+H*f[j+1],a[1])],i0=o.g.p.length/3;quad(ql,n,cs[j]);
          /* 위 두 꼭짓점은 다음 칸 색으로(부드럽게 바뀌게) */
          for(const e2 of[2,3]){const q4=(i0+e2)*4;for(let r=0;r<3;r++)o.g.c[q4+r]=cs[j+1][r];}}}}
    quad(K.map(p=>L(p[0],Y+H,p[1])),[0,1,0],up);});
  /* 긴 의자 다섯(물가 길 쪽) */
  for(let k=0;k<5;k++){const u=-10+k*4.6,v=W+.62,y=y0;for(let i=0;i<4;i++)bx(u,y+.42,v-.18+i*.13,1.9,.05,.11,wd);for(let i=0;i<4;i++)bx(u,y+.52+i*.12,v-.3,1.9,.09,.04,wd);for(const s of[-1,1]){bx(u+s*.9,y,v-.28,.07,.95,.07,bl);bx(u+s*.9,y,v+.24,.07,.62,.07,bl);bx(u+s*.9,y+.6,v,.07,.05,.56,bl);}}
  g.base=null;};
/* 97: 흰 살과 갈색 살이 번갈아 선 나무 벽. 아래는 곧고 위는 앞으로 기울어 물결처럼 높낮이가 바뀐다. u 길이는 34 */
SET[97]=o=>{const{g,C,lb,bx,groundAt,at}=o,wh=C('#e6e0d6'),br=C('#5e4335'),b2=C('#745443'),H=(u,v)=>{const q=at(u,v);return groundAt(q[0],q[1]);};g.base=0;const n=112,LU=17;o.solid(0,0,2*LU,.3,H(0,0),2.6);
  for(let i=0;i<n;i++){const u=-LU+(i+.5)*2*LU/n,y=H(u,0),w=2.15+.35*Math.sin(u*.42+1)+.2*Math.sin(u*1.1),t=.75+.3*Math.sin(u*.33);lb(u,y-.3,0,u,y+w,0,.17,i%2?wh:br,.1);lb(u,y+w,0,u,y+w+.62,t,.17,i%2?b2:br,.1);}
  for(let i=0;i<12;i++){const u0=-LU+i*2*LU/12,u1=u0+2*LU/12;lb(u0,H(u0,0)+.3,-.1,u1,H(u1,0)+.3,-.1,.08,br,.1);lb(u0,H(u0,0)+1.7,-.1,u1,H(u1,0)+1.7,-.1,.08,br,.1);}g.base=null;};
/* 98(40.2판): 진분홍 철쭉 화단. u 길이는 4, 둥근 포기 다섯(목동중 운동장 돌 계단 자리 위, 운동장 사진). 포기 셋 가운데 하나쯤은 잎이 더 보인다 */
SET[98]=o=>{const{g,C,ball,hillAt,rand,x,z,at}=o,az=['#d0407f','#dc5f97','#c93a76','#5f8f45'].map(C);g.base=0;for(let i=0;i<5;i++){const u=-1.6+i*.8,v=(rand(x+i,z)-.5)*.5,q=at(u,v),r=.5+rand(z,x+i)*.16;ball(u,hillAt(q[0],q[1])+r*.45,v,r,r*.72,r,az[Math.floor(rand(x+i*3,z+i)*4)]);}g.base=null;};
})();
