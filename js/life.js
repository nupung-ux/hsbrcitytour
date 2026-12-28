/* 풀 포기와 꽃, 길을 걷는 사람들. 모두 꾸민 것이다(실제 사람이나 꽃밭 자리가 아니다).
   38판: 심을 자리 판정을 plantAt 하나로 모았다(갈대는 진짜 물가에만). 걷는 사람은 js/avatars.js 풍의 둥근 모형으로 바꿨다 */
(function(){
const T=THREE;let W,grass,reed,flower,GN=3000,RN=500,FN=420,lx=1e9,lz=1e9;
const rnd=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);};
/* ---- 땅 종류 찾기 ---- */
const CELL=100,grid=new Map();
const inRing=(p,x,z)=>{let o=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])o=!o;return o;};
function kindAt(x,z){const l=grid.get(Math.floor(x/CELL)+','+Math.floor(z/CELL));if(!l)return'';let k='';
  for(const a of l){if(x<a.b[0]||x>a.b[2]||z<a.b[1]||z>a.b[3]||!inRing(a.g[0],x,z))continue;let hole=false;for(let i=1;i<a.g.length;i++)if(inRing(a.g[i],x,z)){hole=true;break;}if(!hole)k=a.k;}return k;}
function card(tex,w,h,n){const P=[],U=[],N=[],I=[];for(const a of[0,1.05,2.09]){const c=Math.cos(a)*w/2,s=Math.sin(a)*w/2,k=P.length/3;P.push(-c,0,-s,c,0,s,c,h,s,-c,h,-s);U.push(0,0,1,0,1,1,0,1);for(let i=0;i<4;i++)N.push(0,1,0);I.push(k,k+1,k+2,k,k+2,k+3);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);
  const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({map:tex,alphaTest:.45,side:T.DoubleSide,color:0xb9c4a4}),n);m.frustumCulled=false;m.count=0;return m;}
/* 풀 포기: 판 세 장을 엇갈려 세우고 장마다 그림의 다른 칸(다른 포기)을 쓴다. 뿌리 쪽은 어둡게 해서 땅에 붙어 보이게 한다 */
function tuftCard(tex,w,h,cols,n,color){const P=[],U=[],N=[],Cc=[],I=[];[0,1.05,2.09].forEach((a,q)=>{const c=Math.cos(a)*w/2,s=Math.sin(a)*w/2,k=P.length/3,u0=cols[q]/4+.004,u1=(cols[q]+1)/4-.004;P.push(-c,0,-s,c,0,s,c,h,s,-c,h,-s);U.push(u0,0,u1,0,u1,1,u0,1);for(let i=0;i<4;i++)N.push(0,1,0);Cc.push(.55,.55,.55,.55,.55,.55,1,1,1,1,1,1);I.push(k,k+1,k+2,k,k+2,k+3);});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(Cc,3));g.setIndex(I);
  const m=new T.InstancedMesh(g,Gfx.foliage(new T.MeshLambertMaterial({map:tex,alphaTest:.4,side:T.DoubleSide,vertexColors:true,color}),false,40),n);m.frustumCulled=false;m.count=0;m.receiveShadow=true;return m;}
/* 부드러운 잡음: 풀이 무리 지어 나게 한다 */
const vn=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);return(rnd(i,j)*(1-u)+rnd(i+1,j)*u)*(1-v)+(rnd(i,j+1)*(1-u)+rnd(i+1,j+1)*u)*v;};
function canvasTex(draw){const cv=document.createElement('canvas');cv.width=cv.height=128;draw(cv.getContext('2d'));const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;return t;}
/* ---- 사람 ---- */
const NP=26,people=[];let paths=[],walks=[],ends=new Map();
const ek=(x,z)=>Math.round(x/2)+','+Math.round(z/2);
function prep(r){if(r.cum)return;r.cum=[0];for(let i=0;i+3<r.p.length;i+=2)r.cum.push(r.cum[r.cum.length-1]+Math.hypot(r.p[i+2]-r.p[i],r.p[i+3]-r.p[i+1]));r.len=r.cum[r.cum.length-1];}
/* 38판(3차): 다리 밑으로 지나는 산책길을 걷는 사람은 골짜기 바닥을, 다리 위의 길을 걷는 사람은 다리 바닥을 딛는다 */
const HY=(r,x,z)=>{if(!r||r.span||r.top||!W.groundAt)return W.hillAt(x,z);const g=W.groundAt(x,z),s=W.spanAt&&W.spanAt(x,z);return s!==undefined&&s-g<2?W.hillAt(x,z):g;};      /* 40판: 다리 끝처럼 밑이 2m 도 안 되는 자리에서는 다리 위를 걷는다 */
function at(r,s,o){const c=r.cum;let i=1;while(i<c.length-1&&c[i]<s)i++;const a=(i-1)*2,l=c[i]-c[i-1]||1,t=Math.max(0,Math.min(1,(s-c[i-1])/l)),p=r.p;o.x=p[a]+(p[a+2]-p[a])*t;o.z=p[a+1]+(p[a+3]-p[a+1])*t;o.dx=(p[a+2]-p[a])/l;o.dz=(p[a+3]-p[a+1])/l;return o;}
/* 43판(선생님 말씀: "사람들 걸을 때 한번 씩 뚝 뚝 끊기는 느낌이 들어"): 걷는 자리를 셈할 때 쓰는 at. 길이 꺾이는 점의 앞뒤 1.4m 에서 방향을 조금씩 돌려,
   길 가운데에서 비켜 걷는 사람이 꺾이는 점에서 옆으로 뛰지 않게 한다. k 는 굽은 정도(안쪽으로 비켜 걸으면 짧게, 바깥쪽이면 길게 걷는 것을 맞추는 데 쓴다) */
function atS(r,s,o){const c=r.cum;let i=1;while(i<c.length-1&&c[i]<s)i++;const p=r.p,a=(i-1)*2,l=c[i]-c[i-1]||1,q=s-c[i-1],t=Math.max(0,Math.min(1,q/l)),dx=(p[a+2]-p[a])/l,dz=(p[a+3]-p[a+1])/l;o.x=p[a]+(p[a+2]-p[a])*t;o.z=p[a+1]+(p[a+3]-p[a+1])*t;o.dx=dx;o.dz=dz;o.k=0;
  const e=q>l/2?1:-1,j=i+e;if(j<1||j>=c.length)return o;const l2=c[j]-c[j-1];if(!(l2>.01))return o;const w=Math.min(1.4,l/2,l2/2),d=e>0?l-q:q;if(d>=w)return o;const b=(j-1)*2,ex=(p[b+2]-p[b])/l2,ez=(p[b+3]-p[b+1])/l2,u=.5*(1-Math.max(0,d)/w),x=dx+(ex-dx)*u,z=dz+(ez-dz)*u,m=Math.hypot(x,z);if(m<.3)return o;
  o.dx=x/m;o.dz=z/m;o.k=e*Math.atan2(dx*ez-dz*ex,dx*ex+dz*ez)/(2*w);return o;}
/* ---- 걷는 길 살피기(40판) ----
   길을 1m 칸으로 나누고, 칸마다 무엇인지와 옆으로 비켜 걸을 수 있는 폭을 적어 둔다(처음 쓸 때 한 번만 셈한다).
   t: 0 걸을 수 있는 곳, 1 횡단보도(w 가 그 건널목), 2 횡단보도 표시가 없는 골목길을 건너는 자리(살펴보고 건넌다), 3 못 가는 곳(횡단보도 아닌 찻길, 담, 난간, 건물, 물)
   lo~hi: 길의 진행 방향에서 오른쪽(+)·왼쪽(-)으로 비켜도 되는 거리. 39.5판은 난간이나 건물이 있어도 1.2m 까지 비켜 걸어서 몸이 난간에 겹쳤다 */
const cnt=r=>{if(!r.sn){prep(r);r.sn=Math.max(1,Math.ceil(r.len));r.sm=[];r.sc=[];r.sw=[];}return r.sn;};
let KW=null;
function spot(r,x,z){KW=null;const sp=!r.span&&!r.top&&W.spanAt?W.spanAt(x,z):undefined;
  if(sp!==undefined&&sp-W.groundAt(x,z)>=2)return W.pierAt&&W.pierAt(x,z)?3:0;      /* 다리 밑 */
  if(W.deckAt&&W.deckAt(x,z)!==undefined)return W.atRail(x,z)?3:0;
  const cr=W.carRoad(x,z);if(cr){KW=W.cwAt(x,z);return KW?1:W.crossing(x,z)?2:cr===2?3:2;}
  KW=W.pairAt?W.pairAt(x,z):null;if(KW)return 1;      /* 큰길 횡단보도의 가운데 띠도 건너는 중이다 */
  return W.blocked(x,z)?3:0;}
const o3={};
/* 길 한가운데만 본 종류. 골목길과 16m 넘게 나란히 겹치는 구간은 건너는 자리가 아니라 찻길 위를 걷는 것이므로 3 으로 본다 */
function mid(r,i){const n=cnt(r);i=Math.max(0,Math.min(n,i));if(r.sc[i]!==undefined)return r.sc[i];const raw=j=>{at(r,Math.min(r.len,j),o3);return spot(r,o3.x,o3.z);};let t=raw(i);const w=KW;
  if(t===2){let a=i,b=i;while(a>0&&i-a<17&&raw(a-1)===2)a--;while(b<n&&b-i<17&&raw(b+1)===2)b++;if(b-a>16)t=3;}
  r.sw[i]=w;return r.sc[i]=t;}
function sm(r,i){const n=cnt(r);i=Math.max(0,Math.min(n,i));if(r.sm[i])return r.sm[i];let t=mid(r,i);const w=r.sw[i];at(r,Math.min(r.len,i),o3);const x=o3.x,z=o3.z,nx=-o3.dz,nz=o3.dx,y=HY(r,x,z);
  const ok=(k,t)=>{const a=x+nx*k*.3,b=z+nz*k*.3,q=spot(r,a,b);return(t===1?q===1&&(KW===w||KW.mate===w||w.mate===KW):t===2?q===2||q===0:q===0)&&Math.abs(HY(r,a,b)-y)<.55;};
  /* m 칸까지 비켜 볼 때, 가운데에서 가장 가까운 빈 자리를 찾아 양쪽으로 넓힌다. 몸 폭만큼(0.3m) 안쪽으로 물린다 */
  const run=(m,t)=>{const f=[];for(let k=-m-1;k<=m+1;k++)f[k+m+1]=ok(k,t);let c=null;for(let k=0;k<=m&&c===null;k++)for(const q of k?[k,-k]:[0]){const j=q+m+1;if(f[j]&&f[j-1]&&f[j+1]){c=q;break;}}if(c===null)return null;let a=c,b=c;while(a>-m&&f[a+m])a--;while(b<m&&f[b+m+2])b++;while(a<c&&!f[a+m])a++;while(b>c&&!f[b+m+2])b--;return[a*.3,b*.3];};
  /* 길 가운데가 찻길 끝에 걸쳐 있어도 바로 옆(1.2m 안)이 인도이면 찻길을 건너는 자리가 아니라 인도를 따라 걷는 자리다 */
  const side=l=>{if(l&&l[0]>0)l[1]=Math.min(l[1],l[0]+1.2);else if(l&&l[1]<0)l[0]=Math.max(l[0],l[1]-1.2);return l;};
  let l=t&&run(4,0)?side(run(8,0)):null;if(l)t=0;else if(t!==3)l=run(Math.max(1,Math.min(4,Math.floor((r.w/2-.25)/.3+.01))),t);if(l&&t===0&&(l[0]>0||l[1]<0))l=side(run(8,0))||l;if(!l&&t!==1){l=side(run(8,0));t=l?0:3;}if(!l)l=[0,0];
  return r.sm[i]={t,w,lo:l[0],hi:l[1],y};}
const cap=r=>Math.max(1,Math.round(r.len/20)),many=(r,c)=>{let n=0;for(const q of people)if(q!==c&&q.r===r)n++;return n;};
/* 나타날 자리: 앞뒤로 25m 넘게 걸을 수 있고, 그 길에 사람이 이미 많지 않으며, 다른 사람과 떨어진 곳(39.5판은 짧은 토막이나 외딴길에 스물여섯 명이 몰렸다) */
/* 43판: 길 칸을 처음 살피는 셈이 한 장에 몰리면 화면이 멈칫한다. 그래서 칸을 하나 새로 살필 때마다 쉬어 가며(yield) 여러 장에 나눠 찾는다 */
function* spawn(c,P){const near=paths.filter(r=>P.x>r.b[0]-170&&P.x<r.b[2]+170&&P.z>r.b[1]-170&&P.z<r.b[3]+170);if(!near.length)return;yield;
  for(let k=0;k<10;k++){const r=near[Math.floor(Math.random()*near.length)],s=Math.random()*r.len,q=at(r,s,{}),d=Math.hypot(q.x-P.x,q.z-P.z);if(d<(c.first?12:55)||d>180||many(r,c)>=cap(r))continue;
    const i=Math.round(s);cnt(r);if(r.sc[i]===undefined){mid(r,i);yield;}if(mid(r,i)!==0)continue;if(!r.sm[i]){sm(r,i);yield;}if(sm(r,i).t!==0)continue;let a=i,b=i;
    while(a>0&&i-a<25){if(r.sc[a-1]===undefined){mid(r,a-1);yield;}if(mid(r,a-1)===3)break;a--;}while(b<r.sn&&b-i<25){if(r.sc[b+1]===undefined){mid(r,b+1);yield;}if(mid(r,b+1)===3)break;b++;}if(b-a<25&&!(a===0&&b===r.sn))continue;
    if(Math.hypot(q.x-P.x,q.z-P.z)<(c.first?12:40)||people.some(e=>e!==c&&e.vis&&Math.hypot(e.px-q.x,e.pz-q.z)<4))continue;
    c.r=r;c.s=s;c.dir=Math.random()<.5?1:-1;const m=sm(r,i);c.off=Math.max(m.lo,Math.min(m.hi,c.dir*c.lane));c.first=false;return;}}
/* 길 끝에서 이어지는 길을 고른다. 들어서자마자 막히는 길은 고르지 않는다. 끝점끼리 만나는 길이 없으면 다른 길의 중간에 닿는 자리(ㅜ자 갈림길)도 찾는다.
   갈 곳이 없으면 돌아선다. 39.5판은 끝점만 보아서 갈림길마다 돌아섰다 */
const okWay=(r,i,dir)=>{const n=cnt(r);for(let j=0;j<=10;j++){const k=i+dir*j;if(k<0||k>n)return j>0;if(mid(r,k)===3)return false;}return true;};
function links(r,end){const g=linkG(r,end);let q;do q=g.next();while(!q.done);return q.value;}
function* linkG(r,end){const K=end?'l1':'l0';if(r[K])return r[K];const i=end?r.p.length-2:0,x=r.p[i],z=r.p[i+1],l=[];for(const e of ends.get(ek(x,z))||[])if(e.r!==r||e.end!==(end?1:0)){cnt(e.r);const s=e.end?e.r.len:0;l.push({r:e.r,s,d:e.end?[-1]:[1]});}
  for(const q of walks){if(q===r||l.some(e=>e.r===q)||x<q.b[0]-3||x>q.b[2]+3||z<q.b[1]-3||z>q.b[3]+3)continue;prep(q);let m=2.7,s=-1;for(let j=0;j+3<q.p.length;j+=2){const ax=q.p[j],az=q.p[j+1],ux=q.p[j+2]-ax,uz=q.p[j+3]-az,L2=ux*ux+uz*uz||1,t=Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/L2)),d=Math.hypot(ax+ux*t-x,az+uz*t-z);if(d<m){m=d;s=q.cum[j/2]+Math.sqrt(L2)*t;}}
    if(s>=0)l.push({r:q,s,d:s<3?[1]:s>q.len-3?[-1]:[1,-1]});}
  yield;const o=[];for(const e of l)for(const d of e.d){cnt(e.r);const i=Math.round(e.s);for(let j=0;j<=10;j++){const k=i+d*j;if(k<0||k>e.r.sn)break;if(e.r.sc[k]===undefined){mid(e.r,k);yield;}if(e.r.sc[k]===3)break;}if(okWay(e.r,i,d))o.push({r:e.r,s:e.s,d});}return r[K]=o;}
function next(c){const r=c.r,l=links(r,c.dir>0).filter(e=>many(e.r,c)<cap(e.r)*1.6+1);
  if(!l.length||c.px===undefined){c.dir=-c.dir;c.sp=0;c.s=Math.max(0,Math.min(r.len,c.s));Life.stat.dead++;return;}const e=l[Math.floor(Math.random()*l.length)];c.r=e.r;c.dir=e.d;c.s=e.s;
  /* 43판: 새 길에서는 지금 보이는 자리의 바로 옆에서 이어 걷는다(앞뒤로 밀리거나 당겨지지 않게) */
  at(e.r,c.s,o3);c.s=Math.max(0,Math.min(e.r.len,c.s+Math.max(-1.6,Math.min(1.6,(c.px-o3.x)*o3.dx+(c.pz-o3.z)*o3.dz))));at(e.r,c.s,o3);const k=(c.px-o3.x)*-o3.dz+(c.pz-o3.z)*o3.dx;c.off=Math.max(-1.4,Math.min(1.4,k||0));}
const mt=new T.Matrix4(),q=new T.Quaternion(),q2=new T.Quaternion(),ps=new T.Vector3(),sc=new T.Vector3(),up=new T.Vector3(0,1,0),col=new T.Color(),o={},o2={},nv=new T.Vector3();
/* ---- 사람의 자세(40판) ----
   (x,z) 는 길에서 셈한 '있어야 할 자리'다(43판부터는 이번 장에 움직인 뒤의 자리). 돌아서거나 다른 길로 갈아타면 이 자리가 옆으로 훌쩍 뛰는데,
   뛴 만큼을 ex,ez 에 담아 두고 걸어서 옮기는 빠르기로 줄인다. 그래서 보이는 자리는 늘 이어지고, 몸은 실제로 나아가는 쪽을 천천히 돌아본다.
   걸음의 바퀴(ph)는 보이는 자리가 나아간 거리로 돌리므로 발이 미끄러지지 않는다 */
const wrap=a=>{a%=2*Math.PI;return a>Math.PI?a-2*Math.PI:a<-Math.PI?a+2*Math.PI:a;};
/* 43판: 보이는 자리(px,pz)는 '있어야 할 자리'를 그대로 베끼지 않고, 속도(vx,vz)를 이어 가며 따라간다(굼뜨지도 튀지도 않는 용수철, FOL 이 클수록 바짝 따라간다).
   전에는 비켜 걷기를 시작하고 멈추는 순간, 길이 꺾이는 점, 길을 갈아타는 순간마다 한 장 사이에 빠르기가 0.5~6m/s 씩 튀었다 */
const FOL=7;
function pose(c,dt,x,z,hx,hz,go,now,P){const fresh=c.tx===undefined,r=c.r;let ux=hx*c.sp,uz=hz*c.sp;if(fresh){c.ex=c.ez=c.eu=0;c.px=x;c.pz=z;c.vx=c.vz=0;c.yaw=Math.atan2(-hx,-hz);c.y=HY(r,x,z);c.gs=c.am=0;c.gL=c.gR=0;c.slope=0;c.hd=0;}
  else{const jx=c.tx-x,jz=c.tz-z,j=Math.hypot(jx,jz);if(j>c.sp*dt*1.9+1.4*dt+.015){c.ex+=jx+ux*dt;c.ez+=jz+uz*dt;}else if(dt>1e-4){ux=-jx/dt;uz=-jz/dt;}}
  c.tx=x;c.tz=z;const l=Math.hypot(c.ex,c.ez);if(l>0){const u=c.eu=Math.min(c.eu+2.5*dt,.9+l*.5,l*3.5+.03),k=Math.max(0,1-u*dt/l);if(dt>1e-4){ux+=c.ex*(k-1)/dt;uz+=c.ez*(k-1)/dt;}c.ex*=k;c.ez*=k;}else c.eu=0;
  const ox=c.px,oz=c.pz;if(dt>1e-4){const a=2*FOL*dt,b=FOL*FOL*dt,m=1/(1+a+b*dt);c.vx=(c.vx+a*ux+b*(x+c.ex-ox))*m;c.vz=(c.vz+a*uz+b*(z+c.ez-oz))*m;c.px+=c.vx*dt;c.pz+=c.vz*dt;}const mx=c.px-ox,mz=c.pz-oz,mv=dt>1e-4?Math.hypot(mx,mz)/dt:0;
  /* 걸음의 빠르기와 시작·멈춤 */
  if(!fresh)c.gs+=(Math.min(4,mv)-c.gs)*Math.min(1,dt*9);const on=mv>(c.mv?.09:.16);if(on&&!c.mv&&c.am<=0)c.ph=2*Math.PI*(c.id&1?.3:.8);c.mv=on;
  c.am=Math.max(0,Math.min(1,c.am+(on?dt/.22:-dt/.34)));
  if(on||c.am>0){const g=Walkers.gait(Math.max(.35,c.gs),c.h,c.ty===3);c.ph+=2*Math.PI*(on?mv*dt:0)/(2*g.step*c.h);}
  /* 몸의 방향: 나아가는 쪽. 서 있으면 길의 방향 */
  {const w=on&&mv>.3?Math.atan2(-mx,-mz):Math.atan2(-hx,-hz),d=wrap(w-c.yaw);c.yaw=wrap(c.yaw+Math.max(-6.5*dt,Math.min(6.5*dt,d*Math.min(1,dt*9))));c.dy=wrap(Math.atan2(-hx,-hz)-c.yaw);}
  /* 고개: 신호 없는 건널목 앞에서는 양쪽을 살핀다 */
  {const w=c.look>0&&!go&&c.lookW?.85*Math.sin((c.look||0)*4.6):!go&&c.am<=0?.3*Math.sin(now*.0007+c.id*2):0;c.hd+=(w-c.hd)*Math.min(1,dt*7);}
  /* 높이: 가까운 사람은 두 발이 놓이는 곳의 땅을 따로 잰다(턱과 비탈에서 발이 묻히거나 뜨지 않게) */
  const y=HY(r,c.px,c.pz);c.y=fresh||Math.abs(y-c.y)>.6?y:c.y+(y-c.y)*Math.min(1,dt*11);
  if(Math.hypot(c.px-P.x,c.pz-P.z)<60){const g=Walkers.gait(c.gs,c.h,c.ty===3),u=((c.ph/(2*Math.PI))%1+1)%1,fx=-Math.sin(c.yaw),fz=-Math.cos(c.yaw),q=.082*c.h;let sl=0;
    for(let k=0;k<2;k++){Walkers.foot((u+k*.5)%1,g);const f=(Walkers.F.x*c.am+.04)*c.h,sd=k?q:-q,gx=c.px+fx*f-fz*sd,gz=c.pz+fz*f+fx*sd,h=HY(r,gx,gz)-c.y,t=Math.max(-.3,Math.min(.3,h));if(k)c.gR+=(t-c.gR)*Math.min(1,dt*15+(fresh?1:0));else c.gL+=(t-c.gL)*Math.min(1,dt*15+(fresh?1:0));}
    sl=Math.atan2(HY(r,c.px+fx*.45,c.pz+fz*.45)-HY(r,c.px-fx*.45,c.pz-fz*.45),.9);c.slope+=((Math.abs(sl)<.3?sl:0)-c.slope)*Math.min(1,dt*6+(fresh?1:0));}
  else{c.gL*=.9;c.gR*=.9;c.slope*=.9;}
  c.vis=true;}
/* ---- 풀·꽃·갈대를 심을 자리인가(38판: 한 곳에서 판정한다. 개발자 검사 DevTools.plants 도 이 함수를 쓴다) ----
   - 갈대는 진짜 물(하천, 연못)에서 4m 안에만 선다. 예전에는 '지나갈 수 없는 곳' 옆이면 물가로 보아 안전 울타리 옆 인도에도 갈대가 났다.
   - 찻길, 인도, 자전거길, 산책길, 데크, 비워 둘 자리(차 드나드는 앞마당), 건물 바로 앞에는 아무것도 심지 않는다.
   - 풀은 무리 지어 나고(작은 잡음), 넓게 비는 잔디밭이 생기며(큰 잡음), 무리마다 크기와 색이 조금씩 다르다. 길 가장자리 쪽은 낮다 */
function wetAt(x,z){const I=W.inWater;if(!I)return false;for(const[u,v]of[[3.5,0],[-3.5,0],[0,3.5],[0,-3.5],[2,2],[-2,2],[2,-2],[-2,-2]])if(I(x+u,z+v))return true;return false;}
function plantAt(x,z,gx,gz,h){if(W.blocked(x,z))return null;if(W.rawRoad(x,z))return null;if(W.inClear&&W.inClear(x,z))return null;if(W.deckAt&&W.deckAt(x,z)!==undefined)return null;
  const k=kindAt(x,z),wet=reed&&Math.hypot(x,z)<W.D.r-8&&(k===''||k==='resi'||k==='marsh'||k==='park'||k==='grass')&&wetAt(x,z);
  if(k!=='park'&&k!=='grass'&&k!=='wood'&&!wet)return null;
  /* 38판: 가장 가까운 길이 좁은 산책길이어도 그 옆 찻길의 인도 위일 수 있다(다리 위 인도에 갈대가 났다). 찻길은 따로 한 번 더 본다 */
  {const nc=W.nearRoad(x,z,14,r=>r.k<=3);if(nc&&nc.d<nc.r.w/2+Math.max(3.6,Math.max(nc.r.sl||0,nc.r.sr||0)+1.1))return null;}
  const nr=W.nearRoad(x,z,14);let edge=9;if(nr){const r=nr.r,m=r.k<=3?r.w/2+Math.max(3.6,(Math.max(r.sl||0,r.sr||0))+1.1):r.k===4?r.w/2+1.6:r.w/2+.75;if(nr.d<m)return null;edge=nr.d-m;}
  if(W.inBuilding(x,z,1.5))return null;
  if(wet){const cl=vn(x*.21,z*.21);if(h>.25+cl*.6)return null;return{k:'reed',s:(.7+.6*rnd(gz,gx))*(.8+cl*.5),l:.86+.22*rnd(gx,gz+9)};}
  /* 큰 잡음: 탁 트인 잔디밭. 작은 잡음: 풀 무리. 무리 한가운데도 다 채우지 않는다 */
  const open=vn(x*.021+11,z*.021+5),cl=vn(x*.09,z*.09)*.6+vn(x*.31+7,z*.31)*.4,dens=Math.max(0,Math.min(.62,(cl-.34)*2.6))*(open<.42?0:Math.min(1,(open-.42)*5));
  if(h>dens)return null;
  const big=rnd(gx+3,gz+8)>.93?1.5:1,near=Math.min(1,.55+edge*.2),s=(.5+.62*rnd(gz,gx))*(.78+cl*.6)*big*near;
  if(k==='park'&&rnd(Math.floor(gx/6),Math.floor(gz/6))<.2&&h<dens*.6)return{k:'flower',s};
  /* 색: 무리마다 누런 풀, 짙은 풀, 푸른 풀로 조금씩 다르다 */
  const l=.84+.26*rnd(gx,gz+9),tone=vn(x*.047+3,z*.047),dry=tone>.62?.16:0,blue=tone<.3?.08:0;
  return{k:'grass',s,r:l*(1+dry-blue),g:l,b:l*(.9-dry+blue*.6)};}
/* ---- 미리 살피기(43판) ----
   사람마다 앞으로 14m 의 길 칸과 곧 닿을 갈림길을 미리 조금씩 살펴 둔다. 한 장에 쓰는 시간을 0.7ms 로 묶어서 화면이 멈칫하지 않게 한다(새 사람이 나타날 자리를 찾는 일도 여기서 나눠 한다) */
let job=null,lk=null,wi=0;const LAP=.7;
function work(P){const t0=performance.now(),late=()=>performance.now()-t0>LAP;
  if(lk){do{if(lk.next().done){lk=null;break;}}while(!late());if(late())return;}
  for(let n=0;n<NP;n++){const c=people[wi=(wi+1)%NP],r=c.r;if(!r)continue;const N=cnt(r),i=Math.round(c.s);for(let j=0;j<15;j++){const k=i+c.dir*j;if(k<0||k>N){const end=c.dir>0,l=r[end?'l1':'l0'];if(!l){lk=linkG(r,end);wi=(wi+NP-1)%NP;do{if(lk.next().done){lk=null;break;}}while(!late());return;}
        for(const e of l)for(let h=0;h<=5;h++){const q=Math.round(e.s)+e.d*h;if(q<0||q>cnt(e.r))break;if(!e.r.sm[q]){sm(e.r,q);if(late())return;}}break;}
      if(!r.sm[k]){sm(r,k);if(late())return;}}}
  if(job){const c=job.c;for(;;){if(c.r||job.g.next().done){if(!c.r)c.wait=.5+Math.random()*2;job=null;break;}if(late())break;}}}
window.Life={
  init(scene,w){W=w;const keys=W.D.groundKeys;for(const a of W.areas){for(let x=Math.floor(a.b[0]/CELL);x<=Math.floor(a.b[2]/CELL);x++)for(let z=Math.floor(a.b[1]/CELL);z<=Math.floor(a.b[3]/CELL);z++){const k=x+','+z;(grid.get(k)||grid.set(k,[]).get(k)).push(a);}}
    for(const l of grid.values())l.sort((a,b)=>keys.indexOf(a.k)-keys.indexOf(b.k));
    const GX=window.Gfx,tuft=GX&&GX.tex('tuft'),rt=GX&&GX.tex('reed');
    if(tuft){grass=tuftCard(tuft,.62,.62,[0,1,3],GN,new T.Color(2.1,2.25,1.55));if(rt)reed=tuftCard(rt,.75,1.5,[0,2,3],RN,new T.Color(1.5,1.5,1.15));}else
    grass=card(canvasTex(g=>{for(let i=0;i<70;i++){const x=10+rnd(i,1)*108,h=40+rnd(i,2)*80,b=rnd(i,3),l=.6+.4*rnd(i,4);g.strokeStyle=`rgb(${Math.round(120*l)},${Math.round(196*l)},${Math.round(78*l)})`;g.lineWidth=3+2*rnd(i,5);g.beginPath();g.moveTo(x,128);g.quadraticCurveTo(x+(b-.5)*10,128-h*.6,x+(b-.5)*46,128-h);g.stroke();}}),.7,.26,GN);
    flower=card(canvasTex(g=>{const cs=['#ffffff','#ffd84a','#ff9fc0','#c9a2f2','#ff7a59'];for(let i=0;i<16;i++){const x=12+rnd(i,6)*104,y=14+rnd(i,7)*62;g.strokeStyle='#4f9a3a';g.lineWidth=3;g.beginPath();g.moveTo(x,128);g.lineTo(x+(rnd(i,8)-.5)*8,y);g.stroke();g.fillStyle=cs[i%5];for(let k=0;k<5;k++){g.beginPath();g.arc(x+Math.cos(k*1.257)*6,y+Math.sin(k*1.257)*6,5.2,0,6.283);g.fill();}g.fillStyle='#f2b31c';g.beginPath();g.arc(x,y,3.4,0,6.283);g.fill();}}),.5,.34,FN);flower.material.color.set(0xa9b49a);
    scene.add(grass);scene.add(flower);if(reed)scene.add(reed);
    paths=W.roads.filter(r=>r.k>=5&&r.k<=7&&!r.br&&r.p.length>=4);for(const r of paths){prep(r);const n=r.p.length;for(const[i,end]of[[0,0],[n-2,1]]){const k=ek(r.p[i],r.p[i+1]);(ends.get(k)||ends.set(k,[]).get(k)).push({r,end});}}
    /* 40판: 걷는 다리(찻길 다리 옆의 인도, 개울을 건너는 다리) 가운데 끝까지 막힘없이 이어지는 것은 갈림길로 쓴다. 전에는 다리 앞에서 모두 돌아섰다 */
    for(const r of W.roads){if(r.k<5||r.k>7||!r.br||r.p.length<4)continue;r.top=1;const n=cnt(r);let ok=true,y0=null;for(let i=0;i<=n&&ok;i++){if(mid(r,i)===3)ok=false;const y=(at(r,Math.min(r.len,i),o3),HY(r,o3.x,o3.z));if(y0!==null&&Math.abs(y-y0)>.6)ok=false;y0=y;}
      if(!ok)continue;paths.push(r);const m=r.p.length;for(const[i,end]of[[0,0],[m-2,1]]){const k=ek(r.p[i],r.p[i+1]);(ends.get(k)||ends.set(k,[]).get(k)).push({r,end});}}
    walks=paths;paths=paths.filter(r=>r.len>25);
    /* 사람 유형: 0 책가방 멘 초등학생, 1 어른, 2 산책하는 주민, 3 운동하는 주민, 4 어르신, 5 책가방 멘 중고등학생(40판). 생김새는 js/walkers.js 가 정한다 */
    /* 걷는 빠르기는 37판과 똑같이 정한다(셋에 하나는 빠른 걸음 1.5~1.85, 나머지 1.15~1.5m/s): 빠르기가 달라지면 차와 신호의 맞물림이 달라진다.
       빠른 걸음은 학생과 운동하는 주민, 나머지는 어른·산책하는 주민·어르신에게 준다 */
    for(let i=0;i<NP;i++){const fast=i%3===0,ty=fast?[0,5,3][(i/3)%3]:[1,2,4,1,2][(i-Math.floor(i/3)-1)%5],v=(fast?1.5:1.15)+Math.random()*.35;
      people.push({r:null,first:true,wait:Math.random()*3,v,ty,h:ty===0?.78+Math.random()*.09:ty===5?.93+Math.random()*.06:ty===4?.93+Math.random()*.05:.98+Math.random()*.08,ph:Math.random()*6,lane:.5+Math.random()*.7});}
    Walkers.init(scene,people);
    this.kindAt=kindAt;this.plantAt=plantAt;},
  update(dt,P,now){
    /* 풀과 꽃: 발밑 둘레에만 심는다. 고르게 깔지 않고 무리 지어 나게 하며, 길과 찻길 가장자리는 비운다.
       포기는 땅 기울기에 맞춰 눕히고 뿌리를 땅속으로 조금 묻는다. 물가에는 갈대를 세운다 */
    if(Math.hypot(P.x-lx,P.z-lz)>8){lx=P.x;lz=P.z;let a=0,b=0,c=0;const S=1.1,R=38,x0=Math.floor((P.x-R)/S),z0=Math.floor((P.z-R)/S),n=Math.ceil(2*R/S),H=W.groundAt||W.hillAt;
      for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const gx=x0+i,gz=z0+j,h=rnd(gx,gz),x=(gx+rnd(gx+.5,gz))*S,z=(gz+rnd(gx,gz+.5))*S,d=Math.hypot(x-P.x,z-P.z);if(d>R||(d>24&&h>.55))continue;
        const pl=plantAt(x,z,gx,gz,h);if(!pl)continue;
        const y=H(x,z),sx=(H(x+.5,z)-H(x-.5,z)),sz=(H(x,z+.5)-H(x,z-.5));if(Math.abs(sx)>.45||Math.abs(sz)>.45)continue;
        nv.set(-sx,1,-sz).normalize();q.setFromUnitVectors(up,nv);q2.setFromAxisAngle(up,h*40+rnd(gz,gx)*6.3);q.multiply(q2);
        const s=pl.s;ps.set(x,y-.035*s,z);sc.set(s*(.85+.35*rnd(gx+5,gz)),s*(.8+.5*rnd(gx+2,gz)),s*(.85+.35*rnd(gx,gz+5)));mt.compose(ps,q,sc);
        if(pl.k==='reed'){if(c<RN){reed.setMatrixAt(c,mt);reed.setColorAt(c++,col.setRGB(pl.l,pl.l,pl.l*.9));}}
        else if(pl.k==='flower'){if(b<FN)flower.setMatrixAt(b++,mt);}else if(a<GN){grass.setMatrixAt(a,mt);grass.setColorAt(a++,col.setRGB(pl.r,pl.g,pl.b));}}
      grass.count=a;flower.count=b;grass.instanceMatrix.needsUpdate=flower.instanceMatrix.needsUpdate=true;if(grass.instanceColor)grass.instanceColor.needsUpdate=true;
      if(reed){reed.count=c;reed.instanceMatrix.needsUpdate=true;if(reed.instanceColor)reed.instanceColor.needsUpdate=true;}}
    work(P);const TR=window.Traffic,CL=window.Cars?Cars.all:[],py=P.y;
    for(let i=0;i<NP;i++){const c=people[i];c.vis=false;c.onRoad=false;const r0=c.r,d0=c.dir;
      if(!c.r){c.tx=undefined;c.sp=0;c.wait-=dt;if(c.wait<=0&&!job){job={c,g:spawn(c,P)};}continue;}
      const r=c.r;atS(r,c.s,o);const kv=o.k,hx=o.dx*c.dir,hz=o.dz*c.dir,nx=-o.dz,nz=o.dx,x=o.x+nx*c.off,z=o.z+nz*c.off;if(Math.hypot(x-P.x,z-P.z)>210){c.r=null;c.tx=undefined;continue;}
      const n=cnt(r),i0=Math.round(c.s),a0=sm(r,i0),fi=Math.round(c.s+c.dir*1.45),a1=fi<0||fi>n?a0:sm(r,fi),fj=Math.round(c.s+c.dir*3.6),a2=fj<0||fj>n?a1:sm(r,fj);
      let go=true,vv=c.v,br=.75;c.onRoad=(a0.t===1||a0.t===2)&&W.carRoad(x,z)>0;
      if(a0.t===1&&TR)TR.occupy(a0.w);
      /* 있으면 안 되는 곳(지도 자료가 겹친 자리)에 서 있게 되면 그대로 지나 나오고, 오래 걸리면 거둔다 */
      if(a0.t===3){c.esc=(c.esc||0)+dt;if(c.esc>4){c.esc=0;c.wait=1;c.r=null;c.tx=undefined;Life.stat.esc++;continue;}}else c.esc=0;
      /* 앞이 못 가는 곳이거나, 땅이 갑자기 꺼지거나(축대), 난간을 가로질러야만 이어지는 자리면 돌아선다 */
      if(a0.t!==3&&(a1.t===3||Math.abs(a1.y-a0.y)>1||(a0.t===0&&a1.t===0&&Math.max(a1.lo-a0.hi,a0.lo-a1.hi)>.7))){c.dir=-c.dir;c.sp=0;go=false;Life.stat.turn++;}
      /* 찻길에 들어서기 전: 신호가 있으면 초록불을 기다리고, 없으면 멈춰 양쪽을 살핀 뒤 차가 없을 때 건넌다 */
      else if((a1.t===1||a1.t===2)&&a0.t!==1&&a0.t!==2){const w=a1.w,key=w||r;at(r,Math.max(0,Math.min(r.len,c.s+c.dir*(w?2:3))),o2);
        if(w&&w.sig){if(TR&&!TR.canEnter(w))go=false;}
        else{if(c.lookW!==key){c.look=(w?1.2:.9)+Math.random()*(w?1:.6);c.lookW=key;}if(w&&TR)TR.want(w);if(c.look>0){c.look-=dt;go=false;}}
        /* 차가 가까이 달려오고 있으면 들어서지 않는다 */
        if(go)for(const q of CL){if(!q.r)continue;const u=w?w.x:o2.x,v=w?w.z:o2.z,al=(u-q.x)*q.hx+(v-q.z)*q.hz,la=Math.abs((v-q.z)*q.hx-(u-q.x)*q.hz);if(w?(q.v>1.5&&Math.hypot(q.x-u,q.z-v)<16&&al>0):(la<5&&al>-3&&al<(q.v>.3?4+q.v*4:3.2))){go=false;break;}}
        /* 43판: 턱까지 남은 거리. 걸음을 빨리한 참에 빨간불이 되어도 턱을 넘어서지 않고 선다 */
        if(!go){const e=sm(r,i0+c.dir).t;br=Math.max(.06,(i0+c.dir*(e===1||e===2?.5:1.5)-c.s)*c.dir-.35);}}
      else if(a0.t===0&&a1.t===0)c.lookW=null;
      if(!go)vv=0;else{
        /* 38판: 신호 횡단보도 위에서는 9초 안에 건너도록 걸음을 재촉한다(보행 초록을 짧게 줄였으므로, 넓은 길에서 차가 오래 기다리지 않게) */
        const w=a0.t===1?a0.w:a1.t===1?a1.w:null;if(w&&w.sig)vv=Math.max(vv,Math.min(3.4,(w.span||w.w)/9));else if(a0.t===2)vv=Math.max(vv,1.7);
        /* 돌아서는 동안에는 제자리에서 몸부터 돌린다(찻길 위에서는 멈추지 않는다) */
        const t=Math.abs(c.dy||0);if(t>1.2&&!c.onRoad)vv*=Math.max(0,1-(t-1.2)/.7);}
      /* 서로 비켜 간다: 앞 2.4m 안에 사람(주인공 포함)이 있으면 옆으로 비키고, 비킬 폭이 없으면 뒤에서 늦춘다 */
      let av=0,bk=false;if(c.vis2&&!c.pass)for(let j=-1;j<NP;j++){const e=j<0?P:people[j];if(e===c||(j>=0&&!e.vis2))continue;const ex=(j<0?P.x:e.px)-c.px,ez=(j<0?P.z:e.pz)-c.pz,f=ex*hx+ez*hz;if(f<0||f>2.4||(f===0&&j>i))continue;const l=-ex*hz+ez*hx;if(Math.abs(l)>.62||Math.abs((j<0?py:e.y)-c.y)>1.5)continue;
          const room=l>0?-1:1,tg=c.off+c.dir*(l+room*.68),lo=Math.min(a0.lo,a1.lo),hi=Math.max(a0.hi,a1.hi),fit=tg>=a1.lo-.05&&tg<=a1.hi+.05;av=c.dir*(l+room*.68);if(!fit){const t2=c.off+c.dir*(l-room*.68);if(t2>=lo-.05&&t2<=hi+.05)av=c.dir*(l-room*.68);}
          const same=j<0?0:(e.hx||0)*hx+(e.hz||0)*hz,lim=same>.3?Math.max(0,(e.sp||0)+(f-.85)*1.4):f<.75?Math.min(vv,.35):vv;if(!c.onRoad){if(lim<.1&&vv>.1&&j>=0)bk=true;vv=Math.min(vv,lim);}break;}
      /* 두 사람이 서로를 앞사람으로 보고 함께 멈추는 일(모퉁이, 좁은 자리)이 있다. 2.5초쯤 막혀 있으면 한 사람이 먼저 지나간다 */
      if(c.pass>0)c.pass=Math.max(0,c.pass-dt);else if(bk){c.bk=(c.bk||0)+dt;if(c.bk>2.5+i*.12){c.bk=0;c.pass=2.5;}}else c.bk=0;
      /* 옆으로 비켜 걷는 자리: 이 칸과 앞 칸에서 걸을 수 있는 폭 안에서 천천히 옮긴다 */
      {const cl=(v,m)=>Math.max(m.lo,Math.min(m.hi,v));let tg=av?c.off+av:c.dir*c.lane;if(a2.t!==3)tg=cl(tg,a2);if(a1.t!==3)tg=cl(tg,a1);if(a0.t!==3&&Math.max(a0.lo,a1.lo)<=Math.min(a0.hi,a1.hi))tg=cl(tg,a0);
        const k=(av||c.off<a0.lo||c.off>a0.hi||c.off<a1.lo||c.off>a1.hi?1.2:.75)*dt*(c.sp>.2?1:.5);c.off+=Math.max(-k,Math.min(k,tg-c.off));
        if(!c.onRoad&&a1.t!==3&&(c.off<a1.lo-.3||c.off>a1.hi+.3))vv=Math.min(vv,.5);}      /* 난간 끝처럼 갑자기 좁아지는 자리에서는 옆으로 다 옮길 때까지 늦춘다 */
      /* 빠르기를 한 번에 바꾸지 않는다. 43판: 0.2초 만에 뚝 서던 것을 0.6초쯤에 걸쳐 서게 했다. 찻길 앞에서는 턱까지 남은 거리(br) 안에 서도록 셈한다 */
      if(c.dir===d0)c.sp+=Math.max(-Math.max(2.4,c.sp*c.sp/(2*br))*dt,Math.min(2.8*dt,vv-c.sp));if(c.sp<.02&&!vv)c.sp=0;
      /* 먼저 움직이고, 움직인 자리를 그린다. 전에는 움직이기 전 자리를 그려서 화면이 한 번 밀리면 사람이 한 장 늦게 따라 뛰었다 */
      c.s+=c.sp*dt*c.dir/Math.max(.55,Math.min(1.7,1-c.off*kv));if(c.s>r.len||c.s<0)next(c);c.hx=hx;c.hz=hz;
      atS(c.r,c.s,o);pose(c,dt,o.x-o.dz*c.off,o.z+o.dx*c.off,o.dx*c.dir,o.dz*c.dir,go,now,P);
      /* 39판: 같은 길에서 5초 안에 세 번 돌아서는 사람은 거둔다(다른 곳에 다시 나타난다). 40판에서는 나타날 때와 길을 고를 때 막힌 토막을 미리 거르므로 거의 쓰이지 않는다 */
      if(c.r===r0&&c.dir!==d0){const t=now/1000;if(t-(c.fT||-99)<5){if((c.fN=(c.fN||0)+1)>=2){c.fN=0;c.fT=-99;c.wait=1+Math.random()*2;c.r=null;c.vis=false;c.tx=undefined;Life.stat.gone++;}}else c.fN=0;if(c.r)c.fT=t;}}
    for(const c of people)c.vis2=c.vis;
    Walkers.frame(people,now/1000,window.Explore&&Explore.cam);},
  people,stat:{turn:0,dead:0,esc:0,gone:0},sm,mid};
})();
