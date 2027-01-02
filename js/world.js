/* 동네 만들기: 지도 데이터(window.TOWN)를 3D 모양으로 바꾼다. 단위 m, x는 동쪽, z는 남쪽 */
(function(){
'use strict';
const T=THREE,D=window.TOWN,CH=1250;
const rand=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s);};
/* 데이터 풀기: 이전 점과의 차이(0.1m 단위)로 저장되어 있다 */
const dec=a=>{const r=new Float32Array(a.length);let x=0,z=0;for(let i=0;i<a.length;i+=2){x+=a[i];z+=a[i+1];r[i]=x/10;r[i+1]=z/10;}return r;};
const box=p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<p.length;i+=2){a=Math.min(a,p[i]);c=Math.max(c,p[i]);b=Math.min(b,p[i+1]);d=Math.max(d,p[i+1]);}return[a,b,c,d];};
/* 33판: 차로 수(nl), 왼쪽·오른쪽 인도 폭(sl, sr), 표시(fl: 1 자전거길, 2 어린이보호구역, 4 울타리, 8·16 왼쪽·오른쪽이 중앙분리대), 마주 보는 길과의 거리(gap) */
const roads=D.roads.map(r=>{const p=dec(r[4]),s=r[2]?2.9:0;return{k:r[0],w:r[1]/10,side:r[2],name:r[3]<0?'':D.names[r[3]],br:r[5],one:r[6],nl:r[7]||0,sl:r[8]===undefined?s:r[8]/10,sr:r[9]===undefined?s:r[9]/10,fl:r[10]||0,gap:(r[11]||0)/10,p,b:box(p)};});
const wl=D.wl.map(w=>({w:w[0]/10,p:dec(w[1])}));
/* 단지 꾸미기: data/overrides/apartments.json 에서 확인해 적은 값이 js/styles.js 의 표보다 먼저 */
const STYLES=(D.aptOv||[]).concat(window.COMPLEX_STYLES||[]),ROOFSIGNS=[];
const blds=D.blds.map(b=>{const g=b[4].map(dec);const cn=b[5]>=0?D.complex[b[5]]:(typeof b[3]==='string'?b[3]:''),st0=cn?STYLES.find(q=>cn.includes(q.match)):null,st=st0&&st0.lowrise&&b[1]/10<st0.lowrise.below_m?Object.assign({},st0,{walls:null},st0.lowrise):st0;      /* 39.1판: lowrise = 같은 단지의 낮은 동(높이 below_m 아래)만 다르게 꾸민다 */
  return{t:D.types[b[0]],h:st&&st.floors?st.floors*3.2:b[1]/10,c:b[2],n:b[3]||'',cn,st,g,b:box(g[0]),lm:b[6]||'',o:b[7]||null};});
/* 40판: 넓은 상가 건물 위에 선 아파트 동(지도에서 두 건물의 벽 선이 똑같이 겹친다: 2339, 2340동)은 벽이 같은 자리에 두 번 그려져 어른거린다. 동의 벽을 1.3m 들여 아래층은 상가 속에 가려지고 위층만 보이게 한다. 이런 동은 땅에 닿지 않으므로 공동현관과 산울타리(decor.js)를 두지 않는다 */
for(const b of blds){if(b.t!=='apt')continue;const p=b.g[0],n=p.length;let q=null;
  for(const c of blds){if(c===b||c.t==='apt'||c.h>b.h-6||c.b[0]>b.b[0]+1||c.b[1]>b.b[1]+1||c.b[2]<b.b[2]-1||c.b[3]<b.b[3]-1)continue;const r=c.g[0];let L=0;
    for(let i=0;i<n;i+=2){const j=(i+2)%n,l=Math.hypot(p[j]-p[i],p[j+1]-p[i+1]);if(l<2)continue;const ux=(p[j]-p[i])/l,uz=(p[j+1]-p[i+1])/l;
      for(let k=0;k<r.length;k+=2){const m=(k+2)%r.length,a=r[k]-p[i],d=r[k+1]-p[i+1],e=r[m]-p[i],f=r[m+1]-p[i+1];if(Math.abs(d*ux-a*uz)>.15||Math.abs(f*ux-e*uz)>.15)continue;const u=a*ux+d*uz,v=e*ux+f*uz;L+=Math.max(0,Math.min(l,Math.max(u,v))-Math.max(0,Math.min(u,v)));}}
    if(L>8){q=c;break;}}
  if(!q)continue;b.pod=q;let ar=0;for(let i=0;i<n;i+=2){const j=(i+2)%n;ar+=p[i]*p[j+1]-p[j]*p[i+1];}const s=ar>0?1.3:-1.3,o=[];
  for(let i=0;i<n;i+=2){const h=(i+n-2)%n,j=(i+2)%n,l0=Math.hypot(p[i]-p[h],p[i+1]-p[h+1])||1,l1=Math.hypot(p[j]-p[i],p[j+1]-p[i+1])||1,ax=-(p[i+1]-p[h+1])/l0,az=(p[i]-p[h])/l0,bx=-(p[j+1]-p[i+1])/l1,bz=(p[j]-p[i])/l1,k=s/Math.max(.35,1+ax*bx+az*bz);o.push(p[i]+(ax+bx)*k,p[i+1]+(az+bz)*k);}
  b.g=[o,...b.g.slice(1)];b.b=box(o);}
/* 우리 학교는 학교 탐방의 평면으로 따로 짓는다: 부딪히는 자리도 그 모양에 맞추고 병설유치원을 더한다 */
const SC=window.SCHOOL||null;
if(SC){const m=blds.find(b=>b.t==='mine');if(m){m.g=SC.foot;m.b=box(SC.foot[0]);}blds.push({t:'mine',h:4.4,c:0,n:'',cn:'',st:null,g:[SC.kinder],b:box(SC.kinder)});
  {const q=[26.7,-26.5,31.6,-26.5,31.6,-23.3,26.7,-23.3];blds.push({t:'mine',h:4.4,c:0,n:'',cn:'',st:null,g:[q],b:box(q)});}}
const areas=[];D.ground.forEach(([k,ps])=>ps.forEach(q=>{const g=q.map(dec);areas.push({k:D.groundKeys[k],g,b:box(g[0])});}));
const fence=Array.from(dec(D.fence)),gate={x:D.gate[0],z:D.gate[1]};
/* 38판(3차): 학교 동쪽 계단 들머리(building-sites.json 의 side_entrance). 돌담에 폭 w 의 틈을 내고 안쪽으로 d 만큼 계단을 넣는다.
   sgUV: 들머리 가운데에서 잰 (담을 따라, 안쪽으로) 거리 */
const SGT=D.sideGate||null,sgUV=(x,z)=>SGT?[(x-SGT.x)*SGT.ux+(z-SGT.z)*SGT.uz,(x-SGT.x)*SGT.nx+(z-SGT.z)*SGT.nz]:[1e9,1e9],
  inMouth=(x,z,m=0)=>{if(!SGT)return false;const[t,n]=sgUV(x,z);return Math.abs(t)<SGT.w/2+m&&n>-1.5&&n<SGT.d+1;};

/* ---------- 칸 나누기: 가까운 것만 빨리 찾기 ---------- */
class Grid{constructor(s){this.s=s;this.m=new Map();this.q=new Map();}
  key(i,j){return i*4096+j;}
  add(b,v){const s=this.s;if(this.q.size)this.q.clear();for(let i=Math.floor(b[0]/s);i<=Math.floor(b[2]/s);i++)for(let j=Math.floor(b[1]/s);j<=Math.floor(b[3]/s);j++){const k=this.key(i,j);let a=this.m.get(k);if(!a)this.m.set(k,a=[]);a.push(v);}}
  at(x,z){return this.m.get(this.key(Math.floor(x/this.s),Math.floor(z/this.s)))||[];}
  /* 40판: 같은 칸 묶음을 되풀이해 묻는 일이 많아(땅 격자를 한 칸씩 훑을 때) 답을 적어 두고 다시 쓴다. 받은 쪽에서 고치지 않는다 */
  near(x,z,r){const s=this.s,i0=Math.floor((x-r)/s),i1=Math.floor((x+r)/s),j0=Math.floor((z-r)/s),j1=Math.floor((z+r)/s),k=i1-i0<64&&j1-j0<64?(((i0+4096)*8192+j0+4096)*64+i1-i0)*64+j1-j0:-1;if(k>=0){const q=this.q.get(k);if(q)return q;}
    const o=new Set();for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const a=this.m.get(this.key(i,j));if(a)for(const v of a)o.add(v);}if(k>=0){if(this.q.size>3000)this.q.clear();this.q.set(k,o);}return o;}}
const inRing=(p,x,z)=>{let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c;}return c;};
const inPoly=(g,x,z)=>{if(!inRing(g[0],x,z))return false;for(let i=1;i<g.length;i++)if(inRing(g[i],x,z))return false;return true;};
const segD=(x,z,a,b,c,d)=>{const u=c-a,v=d-b,l=u*u+v*v;let t=l?((x-a)*u+(z-b)*v)/l:0;t=Math.max(0,Math.min(1,t));const px=a+u*t,pz=b+v*t,dx=x-px,dz=z-pz;return[Math.sqrt(dx*dx+dz*dz),px,pz];};      /* 40판: Math.hypot 은 느려서(수백만 번 부른다) 제곱근으로 */
const gB=new Grid(50),gR=new Grid(50),gW=new Grid(100);
const grow=(b,r)=>[b[0]-r,b[1]-r,b[2]+r,b[3]+r];
blds.forEach(b=>gB.add(grow(b.b,1),b));
roads.forEach(r=>{const p=r.p;for(let i=0;i+3<p.length;i+=2){const s={r,a:p[i],b:p[i+1],c:p[i+2],d:p[i+3]};gR.add(grow([Math.min(s.a,s.c),Math.min(s.b,s.d),Math.max(s.a,s.c),Math.max(s.b,s.d)],1),s);}});
areas.forEach(a=>{if(a.k==='water')gW.add(a.b,a);});
/* 37판: 낮은 땅(data/overrides/terrain.json 의 lowlands). 원본 높이 자료에는 하천과 공원이 찻길과 같은 높이로 들어 있어,
   테두리(zone) 안의 땅을 drop 만큼 내린다. 찻길 가장자리에서 sh 까지는 길 높이 그대로, 그다음 sl 에 걸쳐 비탈.
   lowAt: 그 자리가 낮아지는 정도 f(0~1), 찻길 때문에 덜 낮아지는 정도 fr(1이면 다 낮아짐), 낮추는 깊이 drop */
const LOW=(D.low||[]).map(q=>{const P=[];for(const v of q.zone)P.push(v[0],v[1]);return{P,z:q.zone,b:box(P),drop:q.drop,sh:q.shoulder,sl:q.slope,lv:q.level===undefined?null:q.level,both:!!q.both,over:!!q.over,after:!!q.after};}),LOWA=LOW.filter(q=>q.after);LOW.splice(0,LOW.length,...LOW.filter(q=>!q.after));      /* 45판: LOWA(after_sites) = 건물 바닥 높이를 다 정한 뒤에 맞추는 구역(건물 한쪽만 한 층 높은 안마당) */
const sst=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
/* 한 구역에서 그 자리가 낮아지는 정도: [테두리에서 안쪽으로 서서히(0~1), 찻길 때문에 덜 낮아지는 정도(1이면 다 낮아짐)]. 구역 밖이면 null */
const zoneF=(L,x,z)=>{if(x<L.b[0]||x>L.b[2]||z<L.b[1]||z>L.b[3]||!inRing(L.P,x,z))return null;let e=1;const n=L.z.length;
    for(let i=0;i<n&&e>0;i++){const a=L.z[i],b=L.z[(i+1)%n];if(!a[2])continue;const d=segD(x,z,a[0],a[1],b[0],b[1])[0];if(d<a[2])e=Math.min(e,sst(d/a[2]));}
    let dr=1e9;for(const q of gR.near(x,z,L.sh+L.sl+14)){const r=q.r;if(r.k>4||r.fl&256)continue;const d=segD(x,z,q.a,q.b,q.c,q.d)[0]-r.w/2;if(d<dr)dr=d;}
    return[e,sst((dr-L.sh)/L.sl)];};
/* 39.5판: 건물 터 고르기와 골짜기 둑보다 앞서는 구역(terrain.json 의 over_sites: 단지 안 놀이터·운동장·물가 마당)의 무게(0~1) */
const OVER=LOW.filter(L=>L.over),overF=(x,z)=>{let w=0;for(const L of OVER){const q=zoneF(L,x,z);if(q&&q[0]>w)w=q[0];}return w;};
/* 39.3판: 구역에 level(정해 둔 높이)이 있으면 깊이(drop) 대신 그 높이까지 내린다(both 면 낮은 곳은 올리기도 한다). 여기서는 내리는 깊이만 어림해 돌려준다 */
const lowAt=(x,z)=>{let f=0,fr=1,drop=0;for(const L of LOW){const q=zoneF(L,x,z);if(!q)continue;const e=q[0],r2=q[1],dp=L.lv===null?L.drop:Math.max(0,rawHill0(x,z)-L.lv);
    if(!drop||e*r2*dp>f*drop){f=e*r2;fr=r2;drop=dp;}}return{f,fr,drop};};
let GPZ=null;      /* 45판: 정문 앞 파크릭스의 마당과 계단(js/gateplaza.js). 기둥으로 띄운 자리는 건물 안으로 치지 않는다 */
const inBuilding=(x,z,m=.55)=>{if(GPZ&&GPZ.open(x,z))return null;for(const b of gB.at(x,z)){if(x<b.b[0]-m||x>b.b[2]+m||z<b.b[1]-m||z>b.b[3]+m)continue;if(inPoly(b.g,x,z))return b;
  for(const p of b.g)for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if(segD(x,z,p[j],p[j+1],p[i],p[i+1])[0]<m)return b;}return null;};
const nearRoad=(x,z,r,f)=>{let best=null;for(const s of gR.near(x,z,r)){if(f&&!f(s.r))continue;const q=segD(x,z,s.a,s.b,s.c,s.d);if(q[0]<r&&(!best||q[0]<best.d))best={d:q[0],x:q[1],z:q[2],r:s.r};}return best;};
const inWater=(x,z)=>{let wet=false;for(const a of gW.at(x,z))if(inPoly(a.g,x,z)){wet=true;break;}if(!wet)for(const s of gL.at(x,z))if(segD(x,z,s.a,s.b,s.c,s.d)[0]<s.w/2-.3){wet=true;break;}if(!wet)return false;const r=nearRoad(x,z,14);return!(r&&r.d<r.r.w/2+2.2);};
const wetLow=(x,z)=>{for(const a of gW.at(x,z))if(inPoly(a.g,x,z))return true;for(const s of gL.at(x,z))if(segD(x,z,s.a,s.b,s.c,s.d)[0]<s.w/2-.3)return true;return false;};      /* 38판(3차): 다리 밑에서 쓰는 물 검사(길 가까이라도 봐주지 않는다) */
/* 교문의 방향(38판): u 밖에서 볼 때 오른쪽, n 학교 바깥쪽. P 기둥 셋(오른쪽, 가운데, 왼쪽). 가운데 기둥은 지나갈 수 없다 */
const GATE=(()=>{let ux=1,uz=0;for(let i=0;i+3<fence.length;i+=2){const a=fence[i],b=fence[i+1],c=fence[i+2],d=fence[i+3];if(segD(gate.x,gate.z,a,b,c,d)[0]<.5){const l=Math.hypot(c-a,d-b)||1;ux=(c-a)/l;uz=(d-b)/l;}}
  let nx=-uz,nz=ux;if(nx*gate.x+nz*gate.z<0){nx=-nx;nz=-nz;}ux=nz;uz=-nx;      /* gu: 밖에서 교문을 바라볼 때 오른쪽 */
  return{ux,uz,nx,nz,P:[5,-2,-5].map(t=>[gate.x+ux*t,gate.z+uz*t])};})();
const atFence=(x,z)=>{if(Math.abs(x)>80||z<-70||z>120)return false;if(inMouth(x,z,-.15))return false;if(Math.hypot(x-GATE.P[1][0],z-GATE.P[1][1])<.85)return true;if(Math.hypot(x-gate.x,z-gate.z)<4.6)return false;for(let i=0;i+3<fence.length;i+=2)if(segD(x,z,fence[i],fence[i+1],fence[i+2],fence[i+3])[0]<.5)return true;return false;};
/* 가장 가까운 물길(하천)과 그 물 높이 */
const waterNear=(x,z,r)=>{let b=null;for(const s of gL.near(x,z,r)){const q=segD(x,z,s.a,s.b,s.c,s.d);if(q[0]<r&&(!b||q[0]<b.d))b={d:q[0],x:q[1],z:q[2]};}if(b)b.y=hillAt(b.x,b.z);return b;};
/* 38판: 비워 둘 자리(차가 드나드는 앞마당 같은 곳). 가로수, 가로등, 풀을 놓지 않는다. 정밀 건물이 지어질 때 적어 넣는다 */
const CLEAR=[],inClear=(x,z)=>{for(const c of CLEAR){const dx=x-c.x,dz=z-c.z,a=dx*c.ux+dz*c.uz,d=dx*c.nx+dz*c.nz;if(Math.abs(a)<c.hw&&d>-1&&d<c.d)return true;}return false;};
let atRail=()=>false;
const blocked=(x,z)=>x*x+z*z>D.r*D.r||!!inBuilding(x,z)||atFence(x,z)||atRail(x,z)||inWater(x,z);
/* 땅 높이: 80m 격자를 세모꼴로 나눠 그대로 잇는다(바닥 그림과 한 치도 어긋나지 않게) */
const DEM=window.DEM||{s:40,n:2,x0:0,h:[0,0,0,0]},DS=DEM.s,DN=DEM.n,DX=DEM.x0,DH=DEM.h;
const rawHill0=(x,z)=>{const u=(x-DX)/DS,v=(z-DX)/DS;if(u<0||v<0||u>=DN-1||v>=DN-1)return 0;const i=Math.floor(u),j=Math.floor(v),fx=u-i,fz=v-j,k=j*DN+i,a=DH[k],b=DH[k+1],c=DH[k+DN],d=DH[k+DN+1];
  return(fx+fz<=1?a+(b-a)*fx+(c-a)*fz:d+(c-d)*(1-fx)+(b-d)*(1-fz))/10;};
/* 37판: 길 높이 보정(data/overrides/terrain.json 의 road_grades). 원본 높이 자료는 80m 간격이라 담 앞 길처럼 좁은 곳의 높이를 따로 적는다.
   선 가까이(half)는 적은 높이로, 그 밖(blend)은 원래 땅으로 이어진다. 5m 격자에 미리 셈해 둔다 */
const GRADE=(()=>{const L=D.grade||[],MB=D.mounds||[],VAL=D.valley||[];if(!L.length&&!LOW.length&&!MB.length&&!VAL.length)return null;const GS=5;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of LOW){x0=Math.min(x0,q.b[0]);z0=Math.min(z0,q.b[1]);x1=Math.max(x1,q.b[2]);z1=Math.max(z1,q.b[3]);}
  for(const[mx,mz,mr]of MB){x0=Math.min(x0,mx-mr-GS);x1=Math.max(x1,mx+mr+GS);z0=Math.min(z0,mz-mr-GS);z1=Math.max(z1,mz+mr+GS);}      /* 38판: 둥글게 올린 땅(data/overrides/terrain.json 의 mounds) */
  for(const V of VAL)for(const a of V.P){const m=Math.max(a[3]+a[5],a[4]+a[6])+GS;x0=Math.min(x0,a[0]-m);x1=Math.max(x1,a[0]+m);z0=Math.min(z0,a[1]-m);z1=Math.max(z1,a[1]+m);}      /* 38판(3차): 골짜기 */
  /* 골짜기는 찻길을 깎지 않는다: 찻길 가장자리에서 sh 까지는 그대로, 그다음 sl 에 걸쳐 비탈. 다리 구간은 빼고(그 밑은 판다), 다리와 만나는 길 끝에서는 eh, el 로 좁게(다리 받침) */
  const BE=[];for(const r of roads)if(r.br&&r.k<=4){const p=r.p;BE.push(p[0],p[1],p[p.length-2],p[p.length-1]);}
  const atBE=(x,z)=>{for(let i=0;i<BE.length;i+=2)if(Math.abs(BE[i]-x)<2.5&&Math.abs(BE[i+1]-z)<2.5)return true;return false;};
  const vGuard=(x,z,V)=>{let g=1;for(const q of gR.near(x,z,V.sh+V.sl+14)){const r=q.r;if(r.k>4||r.br||r.fl&256)continue;      /* 39.4판: 256 = 낮은 땅 바닥을 따라가는 길(주차장으로 내려가는 비탈길)은 둑으로 남기지 않는다 */const u=q.c-q.a,v=q.d-q.b,l2=u*u+v*v||1,t=((x-q.a)*u+(z-q.b)*v)/l2,m=r.p.length;let e;
      if(t<0&&q.a===r.p[0]&&q.b===r.p[1]&&atBE(q.a,q.b))e=(Math.hypot(x-q.a,z-q.b)-V.eh)/V.el;
      else if(t>1&&q.c===r.p[m-2]&&q.d===r.p[m-1]&&atBE(q.c,q.d))e=(Math.hypot(x-q.c,z-q.d)-V.eh)/V.el;
      else e=(segD(x,z,q.a,q.b,q.c,q.d)[0]-r.w/2-V.sh)/V.sl;
      e=sst(e);if(e<g)g=e;if(!g)break;}return g;};
  const LATE=L.filter(q=>q[3]).map(([half,blend,f])=>{const m=half+blend;let a0=1e9,b0=1e9,a1=-1e9,b1=-1e9;for(let i=0;i<f.length;i+=3){a0=Math.min(a0,f[i]-m);a1=Math.max(a1,f[i]+m);b0=Math.min(b0,f[i+1]-m);b1=Math.max(b1,f[i+1]+m);}return[half,blend,f,a0,b0,a1,b1];});const LS=L.filter(q=>!q[3]).map(([half,blend,f])=>{const P=[],bb=[1e9,1e9,-1e9,-1e9],hb=half+blend;for(let i=0;i<f.length;i+=3){const d=f[i+2]==null?0:f[i+2]-rawHill0(f[i],f[i+1]);P.push([f[i],f[i+1],d]);bb[0]=Math.min(bb[0],f[i]-hb);bb[1]=Math.min(bb[1],f[i+1]-hb);bb[2]=Math.max(bb[2],f[i]+hb);bb[3]=Math.max(bb[3],f[i+1]+hb);x0=Math.min(x0,f[i]-half-blend);x1=Math.max(x1,f[i]+half+blend);z0=Math.min(z0,f[i+1]-half-blend);z1=Math.max(z1,f[i+1]+half+blend);}return{half,blend,P,bb};});
  /* 39.3판: 격자가 넓어져(터널 언덕, 인라인 연습장) 처음 여는 시간이 늘었다. 길 높이 보정·언덕·골짜기마다 '닿을 수 있는 상자'를 먼저 보고, 그 밖의 칸은 셈하지 않는다.
     상자 밖에서는 어차피 무게가 0 이라 결과는 전과 같다 */
  const VB=VAL.map(V=>{let a0=1e9,b0=1e9,a1=-1e9,b1=-1e9,m=0;for(const a of V.P){m=Math.max(m,a[3]+a[5],a[4]+a[6]);a0=Math.min(a0,a[0]);b0=Math.min(b0,a[1]);a1=Math.max(a1,a[0]);b1=Math.max(b1,a[1]);}return[a0-m,b0-m,a1+m,b1+m];});
  x0=DX+Math.floor((x0-DX)/GS)*GS;z0=DX+Math.floor((z0-DX)/GS)*GS;const nx=Math.ceil((x1-x0)/GS)+2,nz=Math.ceil((z1-z0)/GS)+2,G=new Float32Array(nx*nz),VC=new Float32Array(nx*nz),nodes=[];
  /* 40판: 한 줄(z)마다 그 줄에 닿는 것만 골라 두고 셈한다(차례와 결과는 같다) */
  for(let j=0;j<nz;j++){const z=z0+j*GS,ls=LS.filter(l=>z>=l.bb[1]&&z<=l.bb[3]),lw=LOW.filter(q=>z>=q.b[1]&&z<=q.b[3]),lt=LATE.filter(q=>z>=q[4]&&z<=q[6]),mbs=MB.filter(m=>Math.abs(z-m[1])<m[2]),vv=[];VAL.forEach((V,k)=>{if(z>=VB[k][1]&&z<=VB[k][3])vv.push(k);});if(!ls.length&&!lw.length&&!lt.length&&!mbs.length&&!vv.length)continue;
   for(let i=0;i<nx;i++){const x=x0+i*GS;let best=0;for(const l of ls){if(x<l.bb[0]||x>l.bb[2]||z<l.bb[1]||z>l.bb[3])continue;let bd=1e9,dv=0;for(let k=0;k+1<l.P.length;k++){const a=l.P[k],b=l.P[k+1],q=segD(x,z,a[0],a[1],b[0],b[1]);if(q[0]<bd){bd=q[0];const len=Math.hypot(b[0]-a[0],b[1]-a[1])||1,t=Math.max(0,Math.min(1,((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/(len*len)));dv=a[2]+(b[2]-a[2])*t;}}
      let f=bd<=l.half?1:1-(bd-l.half)/l.blend;if(f<=0)continue;f=f*f*(3-2*f);if(Math.abs(dv*f)>Math.abs(best))best=dv*f;}
    if(lw.length){let f=0,drop=0;for(const Z of lw){if(Z.lv!==null)continue;const q=zoneF(Z,x,z);if(!q)continue;if(!drop||q[0]*q[1]*Z.drop>f*drop){f=q[0]*q[1];drop=Z.drop;}}if(f>0)best-=f*drop;
      /* 39.3판: 정해 둔 높이로 맞추는 구역. 적힌 차례대로, 그때까지의 높이에서 그 높이 쪽으로 옮긴다(both 가 아니면 높은 곳만 내린다) */
      for(const Z of lw){if(Z.lv===null)continue;const q=zoneF(Z,x,z);if(!q)continue;const d=rawHill0(x,z)+best-Z.lv;if(Z.both||d>0)best-=q[0]*q[1]*d;}}
    /* 40판: 낮은 땅(LOW) 안의 비탈길(road_grades 의 over_low). 낮춘 다음에 적은 높이로 맞춘다. 차례대로, 그때까지의 높이에서 그 높이 쪽으로 옮긴다 */
    for(const[half,blend,f,a0,b0,a1,b1]of lt){if(x<a0||x>a1||z<b0||z>b1)continue;let bd=1e9,lv=0;for(let k=0;k+5<f.length;k+=3){const u=f[k+3]-f[k],v=f[k+4]-f[k+1],t=Math.max(0,Math.min(1,((x-f[k])*u+(z-f[k+1])*v)/(u*u+v*v||1))),d=Math.hypot(x-f[k]-u*t,z-f[k+1]-v*t);if(d<bd){bd=d;lv=f[k+2]+(f[k+5]-f[k+2])*t;}}
      const w=bd<=half?1:sst(1-(bd-half)/blend);if(w>0)best+=w*(lv-rawHill0(x,z)-best);}
    if(mbs.length){let mb=0;for(const[mx,mz,mr,mh]of mbs){const ux=x-mx,uz=z-mz;if(ux>=mr||ux<=-mr||uz>=mr||uz<=-mr)continue;const d=Math.hypot(ux,uz)/mr;if(d<1){const f=1-d*d;mb=Math.max(mb,mh*f*f);}}best+=mb;}
    if(vv.length){let cut=0;for(const vi of vv){const vb=VB[vi];if(x<vb[0]||x>vb[2]||z<vb[1]||z>vb[3])continue;const V=VAL[vi];let bd=1e9,bk=0,bt=0;for(let k=0;k+1<V.P.length;k++){const a=V.P[k],b=V.P[k+1],u=b[0]-a[0],v=b[1]-a[1],l2=u*u+v*v||1,t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/l2)),d=Math.hypot(x-a[0]-u*t,z-a[1]-v*t);if(d<bd){bd=d;bk=k;bt=t;}}
        const a=V.P[bk],b=V.P[bk+1],rt=(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])>0?1:0,Lp=i=>a[i]+(b[i]-a[i])*bt,half=Lp(3+rt),bank=Lp(5+rt);let f=bd<=half?1:1-(bd-half)/bank;if(f<=0)continue;
        const dep=rawHill0(x,z)+best-Lp(2);if(dep<=0)continue;f=sst(f)*vGuard(x,z,V);if(f*dep>cut)cut=f*dep;}
      if(cut>.004&&OVER.length)cut*=1-overF(x,z);if(cut>.004){best-=cut;VC[j*nx+i]=cut;}}
    if(Math.abs(best)>.004){G[j*nx+i]=best;nodes.push(x,z);}}}
  const at=(x,z)=>{const u=(x-x0)/GS,v=(z-z0)/GS;if(u<0||v<0||u>=nx-1||v>=nz-1)return 0;const i=Math.floor(u),j=Math.floor(v),k=j*nx+i,a=G[k],b=G[k+1],c=G[k+nx],d=G[k+nx+1];if(!a&&!b&&!c&&!d)return 0;const fx=u-i,fz=v-j;return fx+fz<=1?a+(b-a)*fx+(c-a)*fz:d+(c-d)*(1-fx)+(b-d)*(1-fz);};
  at.nodes=nodes;
  /* 골짜기로 깎은 깊이(같은 격자, 같은 세모꼴) */
  at.cut=(x,z)=>{const u=(x-x0)/GS,v=(z-z0)/GS;if(u<0||v<0||u>=nx-1||v>=nz-1)return 0;const i=Math.floor(u),j=Math.floor(v),k=j*nx+i,a=VC[k],b=VC[k+1],c=VC[k+nx],d=VC[k+nx+1];if(!a&&!b&&!c&&!d)return 0;const fx=u-i,fz=v-j;return fx+fz<=1?a+(b-a)*fx+(c-a)*fz:d+(c-d)*(1-fx)+(b-d)*(1-fz);};
  return at;})();
const rawHill=GRADE?(x,z)=>rawHill0(x,z)+GRADE(x,z):rawHill0;
const inValley=(x,z)=>{for(const V of D.valley||[])for(let k=0;k+1<V.P.length;k++){const a=V.P[k],b=V.P[k+1];if(segD(x,z,a[0],a[1],b[0],b[1])[0]<Math.min(a[3],a[4],b[3],b[4]))return true;}return false;};      /* 38판(3차): 골짜기 바닥(평평한 폭 안)인가 */
/* 낮은 땅 안에서 찻길 둑(비탈)에 걸리는 물길은 끊는다: 물이 둑을 타고 오르내리지 않게. 끊긴 자리(CULV)에는 물 나오는 문을 세운다 */
const CULV=[];
if(LOW.length){const out=[],inZ=(x,z)=>{for(const L of LOW)if(x>=L.b[0]&&x<=L.b[2]&&z>=L.b[1]&&z<=L.b[3]&&inRing(L.P,x,z))return true;return false;};
  for(const o of wl){const p=o.p,bb=box(p);if(!LOW.some(L=>bb[0]<=L.b[2]&&bb[2]>=L.b[0]&&bb[1]<=L.b[3]&&bb[3]>=L.b[1])){out.push(o);continue;}
    let run=[],prev=null;const flush=()=>{if(run.length>=4)out.push({w:o.w,p:new Float32Array(run)});run=[];};
    for(let i=0;i+3<p.length;i+=2){const l=Math.hypot(p[i+2]-p[i],p[i+3]-p[i+1]),near=LOW.some(L=>Math.min(p[i],p[i+2])<=L.b[2]+5&&Math.max(p[i],p[i+2])>=L.b[0]-5&&Math.min(p[i+1],p[i+3])<=L.b[3]+5&&Math.max(p[i+1],p[i+3])>=L.b[1]-5),n=near?Math.max(1,Math.ceil(l/3)):1;
      for(let k=(i?1:0);k<=n;k++){const x=p[i]+(p[i+2]-p[i])*k/n,z=p[i+1]+(p[i+3]-p[i+1])*k/n,cut=inZ(x,z)&&lowAt(x,z).fr<.97&&!inValley(x,z);      /* 38판(3차): 골짜기가 다리 밑으로 지나는 곳은 끊지 않는다 */
        if(cut){if(run.length>=4){const m=run.length,ex=run[m-2],ez=run[m-1];if(lowAt(ex,ez).f>.5)CULV.push({x:ex,z:ez,dx:x-ex,dz:z-ez,w:o.w});}flush();prev=[x,z];}
        else{if(!run.length&&prev&&lowAt(x,z).f>.5)CULV.push({x,z,dx:prev[0]-x,dz:prev[1]-z,w:o.w});run.push(x,z);prev=null;}}}
    flush();}
  wl.splice(0,wl.length,...out);}
const gL=new Grid(50);wl.forEach(o=>{const p=o.p;for(let i=0;i+3<p.length;i+=2)gL.add(grow([Math.min(p[i],p[i+2]),Math.min(p[i+1],p[i+3]),Math.max(p[i],p[i+2]),Math.max(p[i+1],p[i+3])],o.w/2),{w:o.w,a:p[i],b:p[i+1],c:p[i+2],d:p[i+3]});});
/* ---------- 38판(3차): 골짜기 위의 다리 — '위'(다리 바닥)와 '밑'(골짜기 바닥)을 따로 걷는다 ----------
   골짜기(data/overrides/terrain.json 의 valleys)를 파기 전의 땅 높이 preAt 이 곧 다리 바닥의 높이다(전에는 둑이었다).
   지도 자료에 다리로 적힌 길 가운데 밑의 땅이 1.5m 넘게 깎인 것만 다리(SPANS)로 삼는다. L, R 은 길 가운데에서 왼쪽·오른쪽 끝까지의 폭.
   spanAt: 그 자리가 다리 위이고 밑이 비어 있으면 다리 바닥의 높이, 아니면 undefined. hillAt 은 다리 위를, groundAt 은 다리 밑 땅을 돌려준다 */
/* 39.3판: 다리(SPANS)와 다리 들머리 띠(APR)를 20m 칸에 나눠 담는다. 다리가 서쪽 끝(인라인 연습장)과 다올공원 통로에도 생겨 '모든 다리를 감싼 상자'가 넓어졌고,
   그 안의 자리마다 다리를 하나씩 다 견주느라 처음 여는 시간이 늘었다. 이제 그 칸에 걸친 것만 견준다(견주는 차례와 결과는 전과 같다) */
const bucket=(arr,pad)=>{if(!arr.length)return()=>null;const CS=20;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const S of arr){x0=Math.min(x0,S.b[0]-pad);z0=Math.min(z0,S.b[1]-pad);x1=Math.max(x1,S.b[2]+pad);z1=Math.max(z1,S.b[3]+pad);}
  const nx=Math.floor((x1-x0)/CS)+1,nz=Math.floor((z1-z0)/CS)+1,G=new Array(nx*nz).fill(null);
  for(const S of arr)for(let j=Math.floor((S.b[1]-pad-z0)/CS);j<=Math.floor((S.b[3]+pad-z0)/CS);j++)for(let i=Math.floor((S.b[0]-pad-x0)/CS);i<=Math.floor((S.b[2]+pad-x0)/CS);i++){const k=j*nx+i;(G[k]||(G[k]=[])).push(S);}
  return(x,z)=>{const i=Math.floor((x-x0)/CS),j=Math.floor((z-z0)/CS);return i<0||j<0||i>=nx||j>=nz?null:G[j*nx+i];};};
/* 40판: 밑을 지나가는 고속도로(D.fly 의 st 'hw')의 차로 자리. 다리의 다릿발을 여기에 세우지 않는다(두 방향 사이의 띠에는 세운다) */
const hwOn=(x,z)=>{for(const q of D.fly||[]){if(q.st!=='hw')continue;const L=q.line;for(let i=1;i<L.length;i++){const d=segD(x,z,L[i-1][0],L[i-1][1],L[i][0],L[i][1]);if(d[0]<q.hw+.9&&!(q.hw>10&&d[0]<.9))return true;}}return false;};
const SPC=D.spanCfg||{T:1,clear:2.3,pier:[],pt:.9},SPANS=[],SRAIL=[],PIERS=[];let SPB=null;
if(GRADE&&(D.valley||[]).length)for(const r of roads){if(!r.br)continue;const p=r.p;let mx=0;for(let i=0;i+3<p.length;i+=2){const l=Math.hypot(p[i+2]-p[i],p[i+3]-p[i+1]),n=Math.max(1,Math.ceil(l/2));for(let k=0;k<=n;k++)mx=Math.max(mx,GRADE.cut(p[i]+(p[i+2]-p[i])*k/n,p[i+1]+(p[i+3]-p[i+1])*k/n));}
  if(mx<1.5)continue;const h=r.w/2;let L,R;if(r.k<=4&&r.side){const ml=r.fl&8,mr=r.fl&16,mg=Math.max(.3,(r.gap-r.w)/2+.3);L=ml?h+mg+.1:h+(r.sl>0?r.sl+.35:.35);R=mr?h+mg+.1:h+(r.sr>0?r.sr+.35:.35);}else L=R=h+.45;
  const m=Math.max(L,R)+1,b=box(p);r.span={L,R};SPANS.push({r,L,R,foot:!!(r.fl&1024),b:[b[0]-m,b[1]-m,b[2]+m,b[3]+m]});}
if(SPANS.length){SPB=[1e9,1e9,-1e9,-1e9];for(const S of SPANS){SPB[0]=Math.min(SPB[0],S.b[0]);SPB[1]=Math.min(SPB[1],S.b[1]);SPB[2]=Math.max(SPB[2],S.b[2]);SPB[3]=Math.max(SPB[3],S.b[3]);}}
const spanG=bucket(SPANS,0);
const inSpan=(x,z,m=0,not)=>{if(!SPB||x<SPB[0]||x>SPB[2]||z<SPB[1]||z>SPB[3])return null;const B=spanG(x,z);if(!B)return null;for(const S of B){if(S===not||x<S.b[0]||x>S.b[2]||z<S.b[1]||z>S.b[3])continue;const p=S.r.p;
    for(let i=0;i+3<p.length;i+=2){const u=p[i+2]-p[i],v=p[i+3]-p[i+1],l=Math.hypot(u,v)||1,t=((x-p[i])*u+(z-p[i+1])*v)/l,o=((z-p[i+1])*u-(x-p[i])*v)/l;if(t>=-.3&&t<=l+.3&&o>=-S.L-m&&o<=S.R+m)return S;}}return null;};
/* 39.4판: 물가의 낮은 단에서 단으로 건너는 걷는 다리(roads.json add_ways 의 deck:'ends' → fl 1024). 넓게 판 골짜기에서는 '파기 전 높이'가 물가 단보다 훨씬 높아
   다리가 공중에 뜬다. 이런 다리(S.foot)는 양 끝 땅 높이를 곧게 이은 높이에 바닥을 둔다 */
const footY=(S,x,z)=>{const p=S.r.p,n=p.length;if(S.yA===undefined){S.yA=hillB(p[0],p[1]);S.yB=hillB(p[n-2],p[n-1]);let L=0;for(let i=0;i+3<n;i+=2)L+=Math.hypot(p[i+2]-p[i],p[i+3]-p[i+1]);S.len=L||1;}
  let bs=0,bd=1e9,acc=0;for(let i=0;i+3<n;i+=2){const u=p[i+2]-p[i],v=p[i+3]-p[i+1],l=Math.hypot(u,v)||1,tt=Math.max(0,Math.min(l,((x-p[i])*u+(z-p[i+1])*v)/l)),d=Math.hypot(x-p[i]-u*tt/l,z-p[i+1]-v*tt/l);if(d<bd){bd=d;bs=acc+tt;}acc+=l;}
  return S.yA+(S.yB-S.yA)*bs/S.len+.12;};
const spanAt=(x,z)=>{const S=inSpan(x,z);if(!S)return undefined;const c=GRADE.cut(x,z);if(c<.05)return undefined;if(S.foot){const y=footY(S,x,z);return y-hillB(x,z)<.3?undefined:y;}return hillB(x,z)+c;};
const preAt=(x,z)=>{const S=SPANS.length?inSpan(x,z,2):null;if(S&&S.foot)return footY(S,x,z);return hillB(x,z)+(GRADE&&GRADE.cut?GRADE.cut(x,z):0);};
/* 다리와 이어지는 길의 끝 12m(다리 들머리): 골짜기 비탈이 5m 격자 때문에 길 끝을 살짝(한 뼘쯤) 파먹는다. 그 자리의 땅은 파기 전 높이로 둔다 */
const APR=[];let APB=null;
if(SPANS.length){const ends=[];for(const S of SPANS){if(S.foot)continue;const p=S.r.p;ends.push([p[0],p[1]],[p[p.length-2],p[p.length-1]]);}
  for(const r of roads){if(r.br||r.k===8||r.p.length<4)continue;const p=r.p,m=p.length;
    for(const hd of[0,1]){const ex=hd?p[m-2]:p[0],ez=hd?p[m-1]:p[1];if(!ends.some(e=>Math.hypot(e[0]-ex,e[1]-ez)<2.5))continue;
      const q=[ex,ez];let acc=0;for(let i=hd?m-4:2;hd?i>=0:i<m;i+=hd?-2:2){const px=q[q.length-2],pz=q[q.length-1],l=Math.hypot(p[i]-px,p[i+1]-pz);if(acc+l>=12){const t=(12-acc)/l;q.push(px+(p[i]-px)*t,pz+(p[i+1]-pz)*t);break;}q.push(p[i],p[i+1]);acc+=l;}
      if(q.length<4)continue;const h=r.w/2;let L,R;if(r.k<=4&&r.side){const ml=r.fl&8,mr=r.fl&16,mg=Math.max(.3,(r.gap-r.w)/2+.3);L=ml?h+mg+.1:h+(r.sl>0?r.sl+.35:.35);R=mr?h+mg+.1:h+(r.sr>0?r.sr+.35:.35);}else L=R=h+.15;
      if(hd){const t=L;L=R;R=t;}const mm=Math.max(L,R)+1.5,b=box(q);APR.push({p:q,L:L+.5,R:R+.5,b:[b[0]-mm,b[1]-mm,b[2]+mm,b[3]+mm]});}}
  if(APR.length){APB=[1e9,1e9,-1e9,-1e9];for(const S of APR){APB[0]=Math.min(APB[0],S.b[0]);APB[1]=Math.min(APB[1],S.b[1]);APB[2]=Math.max(APB[2],S.b[2]);APB[3]=Math.max(APB[3],S.b[3]);}}}
const aprG=bucket(APR,0),aprGW=bucket(APR,3);      /* aprGW 의 3 은 아래 APBL(띠 밖 비탈 폭)과 같아야 한다 */
const inApr=(x,z)=>{if(!APB||x<APB[0]||x>APB[2]||z<APB[1]||z>APB[3])return false;const B=aprG(x,z);if(!B)return false;for(const S of B){if(x<S.b[0]||x>S.b[2]||z<S.b[1]||z>S.b[3])continue;const p=S.p;
    for(let i=0;i+3<p.length;i+=2){const u=p[i+2]-p[i],v=p[i+3]-p[i+1],l=Math.hypot(u,v)||1,t=((x-p[i])*u+(z-p[i+1])*v)/l,o=((z-p[i+1])*u-(x-p[i])*v)/l;if(t>=-1&&t<=l+.3&&o>=-S.L&&o<=S.R)return true;}}return false;};
/* 39판: 다리 들머리 띠의 가장자리를 비탈로 잇는다. 전에는 띠 안은 파기 전 높이, 띠 밖은 판 높이라서 가장자리에서 땅이 한 번에(많게는 1.9m) 바뀌었다.
   풀밭에서 길 끝으로 걸어 들어가면 몸이 튀어 올랐고, 5m 풀밭 조각은 그 턱을 따라가지 못해 땅과 어긋났다(38판 검증에 남은 17조각).
   띠 밖 APBL m 까지(다리 쪽 끝에서는 APBE m 까지) 무게를 1 → 0 으로 줄인다. 그 둘레의 바닥 조각은 APF m 까지 잘게 자른다(aprNear, refPoly) */
const APBL=3,APBE=2.5,APF=.625,apS=t=>t>=1?1:t<=0?0:t*t*(3-2*t);      /* apS: 꺾이는 데 없이 부드럽게 줄어드는 무게 */
const aprW=(x,z)=>{if(!APB||x<APB[0]-APBL||x>APB[2]+APBL||z<APB[1]-APBL||z>APB[3]+APBL)return 0;const B=aprGW(x,z);if(!B)return 0;let w=0;
  for(const S of B){if(x<S.b[0]-APBL||x>S.b[2]+APBL||z<S.b[1]-APBL||z>S.b[3]+APBL)continue;const p=S.p,last=p.length-4;
    for(let i=0;i+3<p.length;i+=2){const u=p[i+2]-p[i],v=p[i+3]-p[i+1],l=Math.hypot(u,v)||1,t=((x-p[i])*u+(z-p[i+1])*v)/l,o=((z-p[i+1])*u-(x-p[i])*v)/l;
      const wo=o<-S.L?1-(-S.L-o)/APBL:o>S.R?1-(o-S.R)/APBL:1;if(wo<=0)continue;
      const wt=t<-1?1-(-1-t)/(i?APBL:APBE):t>l+.3?1-(t-l-.3)/APBL:1;if(wt<=0)continue;const q=apS(wo)*apS(wt);if(q>w){w=q;if(w>=1)return 1;}}}
  return w;};
/* 조각이 그 비탈(무게가 0과 1 사이인 곳)에 걸쳐 있는가. 큰 조각은 상자만 보고, 5m 이하 조각은 꼭짓점·변의 가운데·한가운데의 무게를 본다 */
const aprNear=(poly,x0,z0,x1,z1)=>{if(!APB||x1<APB[0]-APBL||x0>APB[2]+APBL||z1<APB[1]-APBL||z0>APB[3]+APBL)return false;
  let hit=false;
  if(x1-x0<=20&&z1-z0<=20){for(let c=0;c<4&&!hit;c++){const B=aprGW(c&1?x1:x0,c&2?z1:z0);if(B)for(const S of B){if(x1<S.b[0]-APBL||x0>S.b[2]+APBL||z1<S.b[1]-APBL||z0>S.b[3]+APBL)continue;hit=true;break;}}}      /* 39.3판: 20m 칸보다 작은 조각은 네 귀가 든 칸만 본다(조각이 걸칠 수 있는 칸은 그 넷뿐이다) */
  else for(const S of APR){if(x1<S.b[0]-APBL||x0>S.b[2]+APBL||z1<S.b[1]-APBL||z0>S.b[3]+APBL)continue;hit=true;break;}
  if(!hit)return false;
  if(x1-x0>5.01||z1-z0>5.01)return true;
  let a=0,b=0,cx=0,cz=0;const n=poly.length;for(let i=0;i<n;i++){const p=poly[i],q=poly[(i+1)%n];cx+=p[0];cz+=p[2];
    let w=aprW(p[0],p[2]);if(w<=0)a++;else if(w>=1)b++;else return true;w=aprW((p[0]+q[0])/2,(p[2]+q[2])/2);if(w<=0)a++;else if(w>=1)b++;else return true;}
  const w=aprW(cx/n,cz/n);if(w>0&&w<1)return true;if(w<=0)a++;else b++;return a>0&&b>0;};
/* 다리 가장자리(난간 자리): 위에서는 넘어가지 못한다. 밑이 0.6m 넘게 빈 곳에만 둔다. 다른 다리와 맞닿은 쪽은 뺀다 */
for(const S of SPANS){const p=S.r.p;for(let i=0;i+3<p.length;i+=2){const a=p[i],b=p[i+1],l=Math.hypot(p[i+2]-a,p[i+3]-b);if(l<.3)continue;const ux=(p[i+2]-a)/l,uz=(p[i+3]-b)/l,n=Math.max(1,Math.round(l/2.5));
    for(const sd of[-1,1]){const o=sd<0?-S.L:S.R;for(let k=0;k<n;k++){const d0=l*k/n,d1=l*(k+1)/n,x0=a+ux*d0-uz*o,z0=b+uz*d0+ux*o,x1=a+ux*d1-uz*o,z1=b+uz*d1+ux*o,mx=(x0+x1)/2,mz=(z0+z1)/2;
        if(inSpan(mx-uz*sd*.6,mz+ux*sd*.6,0,S))continue;const c=GRADE.cut(mx,mz);if(c<.3)continue;SRAIL.push([x0,z0,x1,z1,c,S,sd]);}}}}
const spanRail=(x,z)=>{if(!SPB||x<SPB[0]||x>SPB[2]||z<SPB[1]||z>SPB[3])return false;for(const q of SRAIL)if(q[4]>.6&&Math.abs(x-q[0])<4&&Math.abs(z-q[1])<4&&segD(x,z,q[0],q[1],q[2],q[3])[0]<.3)return true;return false;};
/* 다릿발(어림): 찻길 다리마다 물길 양옆에 둥근 기둥을 세 개씩. 골짜기 선이 다리 가운데 선과 만나는 자리에서 다리를 따라 왼쪽·오른쪽으로 비켜 세운다 */
if(SPANS.length&&SPC.pier&&SPC.pier.length)for(const S of SPANS){if(S.r.k>4)continue;const p=S.r.p;for(const V of D.valley){const P=V.P;for(let i=0;i+3<p.length;i+=2)for(let k=0;k+1<P.length;k++){
      const ax=p[i],az=p[i+1],bx=p[i+2],bz=p[i+3],cx=P[k][0],cz=P[k][1],dx=P[k+1][0],dz=P[k+1][1],den=(bx-ax)*(dz-cz)-(bz-az)*(dx-cx);if(Math.abs(den)<1e-6)continue;
      const t=((cx-ax)*(dz-cz)-(cz-az)*(dx-cx))/den,u=((cx-ax)*(bz-az)-(cz-az)*(bx-ax))/den;if(t<0||t>1||u<0||u>=1)continue;
      const la=Math.hypot(bx-ax,bz-az),ex=(bx-ax)/la,ez=(bz-az)/la,lv=Math.hypot(dx-cx,dz-cz),vx=(dx-cx)/lv,vz=(dz-cz)/lv,sg=vx*ez-vz*ex>0?1:-1,X=ax+(bx-ax)*t,Z=az+(bz-az)*t,sn=Math.abs(vx*-ez+vz*ex)||1,mid=(S.R-S.L)/2,wd=(S.L+S.R)/2-2.6;
      for(const off of SPC.pier)for(const c of[-1,0,1]){const x=X+ex*sg*off-ez*mid+vx*c*wd/sn,z=Z+ez*sg*off+ex*mid+vz*c*wd/sn;if(!hwOn(x,z))PIERS.push({x,z,r:SPC.pt/2,S});}}}}
const pierAt=(x,z)=>{for(const q of PIERS){const dx=x-q.x,dz=z-q.z;if(dx*dx+dz*dz<(q.r+.4)*(q.r+.4))return true;}return false;};
/* ---------- 건물 터 고르기(35판) ----------
   원본 땅 높이(rawHill)는 그대로 두고, 건물 터마다 "얼마나 올리고 내릴지"를 5m 격자(FD)에 따로 적는다.
   마지막 땅 높이 hillAt = rawHill + FD. 바닥 그림, 길, 나무, 사람, 차가 모두 hillAt 하나만 본다.
   터 안과 둘레(SITE.margin)는 터 높이로 평평하게, 그 밖(blend)은 원래 땅으로 부드럽게 이어진다.
   찻길은 제 높이를 지킨다(prot): 찻길 가까이에서는 터 고르기가 약해지고, 그래서 남는 높이 차는 건물 기단이 메운다. */
const LODF=170,TILE=1000,FS=5,FN=Math.round((DN-1)*DS/FS)+1,FD=new Float32Array(FN*FN);
const fineAt=(x,z)=>{const u=(x-DX)/FS,v=(z-DX)/FS;if(u<0||v<0||u>=FN-1||v>=FN-1)return 0;const i=Math.floor(u),j=Math.floor(v),k=j*FN+i,a=FD[k],b=FD[k+1],c=FD[k+FN],d=FD[k+FN+1];if(!a&&!b&&!c&&!d)return 0;const fx=u-i,fz=v-j;
  return fx+fz<=1?a+(b-a)*fx+(c-a)*fz:d+(c-d)*(1-fx)+(b-d)*(1-fz);};
let PLAT=null;      /* 36판: 축대 위(터 높이로 평평한 자리)인가. 아래 '축대' 참고 */
let deckAt=()=>undefined;      /* 37판: 나무 데크 길 위인가(그 자리의 데크 높이). 아래 '나무 데크' 참고 */
const hillB=(x,z)=>rawHill(x,z)+fineAt(x,z),hillG=APR.length?(x,z)=>{const w=aprW(x,z);return rawHill(x,z)+fineAt(x,z)+(w>0?w*GRADE.cut(x,z):0);}:hillB,groundAt=(x,z,y)=>{{const v=deckAt(x,z,y);if(v!==undefined)return v;}if(PLAT){const v=PLAT(x,z);if(v!==undefined)return v;}return hillG(x,z);},
  hillAt=SPANS.length?(x,z,y)=>{const v=spanAt(x,z);return v!==undefined?v:groundAt(x,z,y);}:groundAt;      /* 38판(3차): 다리 위에서는 다리 바닥의 높이 */
/* 38판(5차): 놀이터의 작은 탄성 언덕(D.smounds: [x, z, 반지름, 높이, 색]). 5m 격자보다 작아서 땅 높이 자료에 넣지 않고 식으로 더한다.
   사람(World.hillAt)과 놀이터 그림만 이 높이를 쓰고, 땅 그물은 평평한 그대로다(그 위에 둥근 언덕 모양을 덮어 그린다) */
const SMB=D.smounds||[],moundAt=SMB.length?(x,z)=>{let v=0;for(const m of SMB){const dx=x-m[0],dz=z-m[1],d2=dx*dx+dz*dz,r2=m[2]*m[2];if(d2<r2){const h=m[3]*(1-d2/r2);if(h>v)v=h;}}return v;}:()=>0;
const SITE={margin:7.2,blend:9,tol:.22,gap:2.5,list:[]};
{const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  const polyD=(g,x,z)=>{if(inPoly(g,x,z))return 0;let m=1e9;for(const p of g)for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){const q=segD(x,z,p[j],p[j+1],p[i],p[i+1])[0];if(q<m)m=q;}return m;};
  /* 찻길에서 얼마나 떨어졌나: 찻길과 인도 위는 0, 인도 뒤 3.5m에 걸쳐 1이 된다(찻길과 인도는 제 높이를 지킨다) */
  const roadF=(x,z)=>{let m=1e9;for(const s of gR.near(x,z,24)){if(s.r.k>3)continue;const q=segD(x,z,s.a,s.b,s.c,s.d)[0]-s.r.w/2-Math.max(s.r.sl,s.r.sr)-.3;if(q<m)m=q;}return smooth(m/3.5);};
  const samples=g=>{const o=[];for(const p of g)for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){const l=Math.hypot(p[i]-p[j],p[i+1]-p[j+1]),n=Math.max(1,Math.ceil(l/3));for(let k=0;k<n;k++)o.push(p[j]+(p[i]-p[j])*k/n,p[j+1]+(p[i+1]-p[j+1])*k/n);}return o;};
  /* 1) 따로 정한 터(data/overrides/building-sites.json) */
  const taken=new Set();
  for(const q of D.sites||[]){const g=[q.poly],s={id:q.id,name:q.name||'',g:[g],b:box(q.poly),bl:[],prot:q.keep_road===false?0:1,fix:q.level,anchor:q.anchor,margin:q.margin_m,blend:q.blend_m,manual:true,sunk:!!q.sunk};
    for(const b of blds){if(taken.has(b))continue;const cx=(b.b[0]+b.b[2])/2,cz=(b.b[1]+b.b[3])/2;if(inRing(q.poly,cx,cz)){s.bl.push(b);taken.add(b);}}SITE.list.push(s);}
  /* 2) 나머지 건물: 가까이 붙은 것끼리 한 터로 묶는다 */
  const par=new Map(),find=b=>{let r=b;while(par.get(r)!==r)r=par.get(r);while(par.get(b)!==r){const n=par.get(b);par.set(b,r);b=n;}return r;};
  const rest=blds.filter(b=>!taken.has(b));rest.forEach(b=>{par.set(b,b);b._s=samples(b.g);});
  const gS=new Grid(50);rest.forEach(b=>gS.add(grow(b.b,SITE.gap),b));
  for(const a of rest){const seen=new Set();for(let i=Math.floor(a.b[0]/50);i<=Math.floor(a.b[2]/50);i++)for(let j=Math.floor(a.b[1]/50);j<=Math.floor(a.b[3]/50);j++)for(const c of gS.m.get(gS.key(i,j))||[]){if(c===a||seen.has(c)||find(a)===find(c))continue;seen.add(c);
      if(a.b[0]>c.b[2]+SITE.gap||a.b[2]<c.b[0]-SITE.gap||a.b[1]>c.b[3]+SITE.gap||a.b[3]<c.b[1]-SITE.gap)continue;let near=false;
      for(let k=0;k<a._s.length&&!near;k+=2)if(polyD(c.g,a._s[k],a._s[k+1])<SITE.gap)near=true;for(let k=0;k<c._s.length&&!near;k+=2)if(polyD(a.g,c._s[k],c._s[k+1])<SITE.gap)near=true;
      if(near)par.set(find(a),find(c));}}
  const grp=new Map();for(const b of rest){const r=find(b);let s=grp.get(r);if(!s){s={id:'',name:'',g:[],b:[1e9,1e9,-1e9,-1e9],bl:[],prot:1};grp.set(r,s);SITE.list.push(s);}s.bl.push(b);s.g.push(b.g);s.b=[Math.min(s.b[0],b.b[0]),Math.min(s.b[1],b.b[1]),Math.max(s.b[2],b.b[2]),Math.max(s.b[3],b.b[3])];}
  /* 3) 터 높이: 둘레 땅의 평균. 다만 찻길 쪽 땅이 더 높으면 건물이 묻히지 않게 거기에 맞춘다 */
  for(const s of SITE.list){const pts=[];for(const g of s.g)pts.push(...samples(g));for(const b of s.bl)if(s.manual)pts.push(...samples(b.g));let sum=0,n=0,need=-1e9,lo=1e9,hi=-1e9;
    for(let i=0;i<pts.length;i+=2){const y=rawHill(pts[i],pts[i+1]),w=s.prot?roadF(pts[i],pts[i+1]):1;sum+=y;n++;if(y<lo)lo=y;if(y>hi)hi=y;if(w<.999)need=Math.max(need,y-SITE.tol/(1-w));}
    s.y=typeof s.fix==='number'?s.fix:s.anchor?rawHill(s.anchor[0],s.anchor[1]):Math.max(sum/n,Math.min(need,hi));s.lo=lo;s.hi=hi;s.M=s.margin||SITE.margin;s.B=s.blend||Math.min(24,Math.max(SITE.blend,(hi-lo)*2.2));
    for(const b of s.bl){b.site=s;b.y0=s.y;delete b._s;}}
  /* 38판(2차): 축대는 터의 테두리 바로 위에 선다. 전에는 인도 뒤까지(최대 10m) 밀었는데, 터 밖으로 담과 울타리가 나가고 인도를 먹어서 되돌렸다.
     어느 변에 축대가 서는가: 인도가 max_push_m 안에 있거나 zones(building-sites.json)에 든 변 가운데, 바로 밖의 본디 땅이 터보다 min_drop_m 넘게 낮은 곳.
     그런 변의 바깥 땅은 터 고르기의 비탈을 만들지 않고 본디 땅(길 높이) 그대로 둔다(아래 4의 ws.cut) */
  {const swOut=(x,z)=>{let m=1e9;for(const s of gR.near(x,z,22)){const r=s.r;if(r.k>3||r.br)continue;const sd=-(x-s.a)*(s.d-s.b)+(z-s.b)*(s.c-s.a),sw=r.side?((r.sl===r.sr?r.sl:sd>0?r.sr:r.sl)||0)+.3:0,e=segD(x,z,s.a,s.b,s.c,s.d)[0]-r.w/2-sw;if(e<m)m=e;}return m;};
    for(const q of D.sites||[]){if(!q.wall)continue;const s=SITE.list.find(o=>o.id===q.id);if(!s)continue;const top=s.y,cf=q.wall,MP=cf.max_push_m||6,MD=cf.min_drop_m||.5,p=[];
      for(let i=0;i<q.poly.length;i+=2){const j=(i+2)%q.poly.length;if(Math.hypot(q.poly[j]-q.poly[i],q.poly[j+1]-q.poly[i+1])>=2.5)p.push(q.poly[i],q.poly[i+1]);}      /* 아주 짧은 변(테두리의 작은 턱)은 뺀다 */
      let A=0;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)A+=p[j]*p[i+1]-p[i]*p[j+1];const sg=A>0?1:-1,S=[];
      for(let j=0;j<p.length;j+=2){const i=(j+2)%p.length,dx=p[i]-p[j],dz=p[i+1]-p[j+1],l=Math.hypot(dx,dz);if(l<.2)continue;const nx=sg*dz/l,nz=-sg*dx/l,n=Math.max(1,Math.ceil(l/1.5));
        for(let k=0;k<n;k++){const x=p[j]+dx*k/n,z=p[j+1]+dz*k/n;let near=(cf.zones||[]).some(b=>x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3]);for(let d=0;d<=MP&&!near;d+=.25)if(swOut(x+nx*d,z+nz*d)<=.3)near=true;
          S.push({x,z,nx,nz,w:near&&top-rawHill(x+nx*3,z+nz*3)>=MD});}}
      const N=S.length,cnt=i=>{let c=0;for(let k=-3;k<=3;k++)if(S[(i+k+N)%N].w)c++;return c;},w2=S.map((a,i)=>a.w&&cnt(i)>=4);S.forEach((a,i)=>{a.w=w2[i];});
      s.ws={p,sg,S,near:(x,z)=>{let m=1e9,b=null;for(const a of S){const d=(a.x-x)*(a.x-x)+(a.z-z)*(a.z-z);if(d<m){m=d;b=a;}}return b;}};}}
  /* 4) 5m 격자에 적기. 두 터의 둘레가 겹치는 자리는 낮은 터를 따른다(높은 터 쪽에 축대처럼 기단이 드러난다) */
  const SU=new Float32Array(FN*FN),SY=new Float32Array(FN*FN),MW=new Float32Array(FN*FN),FM=new Float32Array(FN*FN),PR=new Uint8Array(FN*FN);
  for(const s of SITE.list){const R=s.M+s.B,i0=Math.max(0,Math.ceil((s.b[0]-R-DX)/FS)),i1=Math.min(FN-1,Math.floor((s.b[2]+R-DX)/FS)),j0=Math.max(0,Math.ceil((s.b[1]-R-DX)/FS)),j1=Math.min(FN-1,Math.floor((s.b[3]+R-DX)/FS));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=DX+i*FS,z=DX+j*FS;let d=1e9;for(const g of s.g){if(s.g.length>1){const bb=g._b||(g._b=box(g[0]));if(x<bb[0]-R||x>bb[2]+R||z<bb[1]-R||z>bb[3]+R)continue;}const q=polyD(g,x,z);if(q<d)d=q;if(!d)break;}
      if(d>=R)continue;if(d>0&&s.ws&&s.ws.near(x,z).w)continue;const k=j*FN+i;if(d<=s.M){if(!(PR[k]&2)||s.y<FM[k]){FM[k]=s.y;PR[k]=2|s.prot;}continue;}
      const w=smooth(1-(d-s.M)/s.B),u=w/(1.002-w);SU[k]+=u;SY[k]+=u*s.y;if(w>MW[k]){MW[k]=w;if(!(PR[k]&2))PR[k]=s.prot;}}}
  /* 39.5판: 단지 안 놀이터·운동장·물가 마당(terrain.json 의 over_sites 구역)은 건물 터 고르기보다 앞선다. 안 그러면 둘레 건물 터의 비탈이 놀이터를 다시 기울인다 */
  for(let k=0;k<FD.length;k++){if(!SU[k]&&!PR[k])continue;const x=DX+(k%FN)*FS,z=DX+Math.floor(k/FN)*FS;const full=PR[k]&2,w=(full?1:MW[k])*(PR[k]&1?roadF(x,z):1)*(1-overF(x,z));if(w>.002)FD[k]=((full?FM[k]:SY[k]/SU[k])-rawHill(x,z))*w;}
  /* 37판: 길 높이를 보정한 자리도 5m 격자로 촘촘히 그리도록 표시해 둔다 */
  if(GRADE)for(let i=0;i<GRADE.nodes.length;i+=2){const k=Math.round((GRADE.nodes[i+1]-DX)/FS)*FN+Math.round((GRADE.nodes[i]-DX)/FS);if(k>=0&&k<FD.length&&!FD[k])FD[k]=1e-5;}
  /* 5) 그래도 묻히는 건물은 그만큼만 바닥을 올린다(올린 만큼은 기단이 받친다) */
  for(const s of SITE.list)for(const b of s.bl){const p=samples(b.g);let hi=-1e9,lo=1e9;for(let i=0;i<p.length;i+=2){const y=hillAt(p[i],p[i+1]);if(y>hi)hi=y;if(y<lo)lo=y;}b.gl=lo;b.gh=hi;if(s.sunk)b.sunk=true;else if(hi-b.y0>SITE.tol)b.y0=hi-SITE.tol;}
  /* 6) 45판: 한쪽만 한 층 높은 안마당(terrain.json 의 after_sites). 건물 바닥 높이는 그대로 두고 땅만 적은 높이로 맞춘다 */
  for(const Z of LOWA)for(let j=Math.ceil((Z.b[1]-DX)/FS);j<=Math.floor((Z.b[3]-DX)/FS);j++)for(let i=Math.ceil((Z.b[0]-DX)/FS);i<=Math.floor((Z.b[2]-DX)/FS);i++){const x=DX+i*FS,z=DX+j*FS,q=zoneF(Z,x,z);if(!q)continue;const k=j*FN+i,w=q[0]*q[1];if(w>.002)FD[k]+=w*(Z.lv-rawHill(x,z)-FD[k]);}
}
/* ---------- 36판: 축대 ----------
   조사(로드뷰 2026-09): 학교 터는 남쪽·남동쪽 찻길보다 어른 키의 2~3배 높고, 그 사이는 잔디 비탈이 아니라 돌무늬 블록 축대다.
   축대가 있는 터(building-sites.json 의 wall)는 가장자리를 인도 바로 뒤까지 밀고 그 자리에 수직 벽을 세운다. 벽 안쪽은 터 높이로 평평하다(hillAt).
   바닥 그림은 예전처럼 이어진 땅(hillG)에 깔리고, 벽 안쪽의 꺼진 자리는 덮개가 가린다(build 의 retain). */
const WALLS=[],wallG=new Map(),wk=(x,z)=>Math.floor(x/40)+","+Math.floor(z/40);
const addWall=(ax,az,bx,bz)=>{for(const key of new Set([wk(ax,az),wk(bx,bz),wk(ax-.6,az-.6),wk(bx+.6,bz+.6),wk(ax+.6,az-.6),wk(bx-.6,bz+.6)]))(wallG.get(key)||wallG.set(key,[]).get(key)).push([ax,az,bx,bz]);};
{for(const q of D.sites||[]){if(!q.wall)continue;const s=SITE.list.find(o=>o.id===q.id);if(!s||!s.ws)continue;const top=s.y,cf=q.wall,{p,sg}=s.ws,R=p.slice(),rb=box(R);
    /* 테두리 바로 안쪽의 격자점(5m)은, 한 칸 옆의 바깥 격자점 가운데 가장 낮은 높이로 먼저 내려 둔다(0.3m 넘게 낮을 때만).
       그래야 벽 바로 밖의 땅이 안쪽 높이에 끌려 올라가지 않아서, 벽 발치를 바로 잴 수 있고 벽 앞에 흙더미가 생기지 않는다 */
    {const i0=Math.max(1,Math.floor((rb[0]-DX)/FS)),i1=Math.min(FN-2,Math.ceil((rb[2]-DX)/FS)),j0=Math.max(1,Math.floor((rb[1]-DX)/FS)),j1=Math.min(FN-2,Math.ceil((rb[3]-DX)/FS)),set=[];
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=DX+i*FS,z=DX+j*FS;if(!inRing(R,x,z))continue;let m=1e9;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ox=x+di*FS,oz=z+dj*FS;if(!inRing(R,ox,oz))m=Math.min(m,hillG(ox,oz));}
        if(m<1e8&&hillG(x,z)-m>.3)set.push(j*FN+i,m-rawHill(x,z));}
      for(let k=0;k<set.length;k+=2)FD[set[k]]=set[k+1]||1e-5;}
    const segs=[],near=new Map();
    for(let j=0;j<R.length;j+=2){const i=(j+2)%R.length,dx=R[i]-R[j],dz=R[i+1]-R[j+1],l=Math.hypot(dx,dz);if(l<.05)continue;const nx=sg*dz/l,nz=-sg*dx/l,n=Math.max(1,Math.ceil(l/1.5));
      for(let k=0;k<n;k++){let ax=R[j]+dx*k/n,az=R[j+1]+dz*k/n,bx=R[j]+dx*(k+1)/n,bz=R[j+1]+dz*(k+1)/n,sl=l/n;
        if(SGT&&q.id==='school'){const[ta,na]=sgUV(ax,az),[tb,nb]=sgUV(bx,bz),h=SGT.w/2;      /* 계단 들머리: 그 폭만큼 벽을 비운다 */
          if(Math.abs(na)<.6&&Math.abs(nb)<.6){const ia=Math.abs(ta)<h,ib=Math.abs(tb)<h;if(ia&&ib)continue;
            if(ia||ib){const e=ia?(tb>0?h:-h):(ta>0?h:-h),f=(e-ta)/(tb-ta),mx=ax+(bx-ax)*f,mz=az+(bz-az)*f;if(ia){ax=mx;az=mz;}else{bx=mx;bz=mz;}sl=Math.hypot(bx-ax,bz-az);if(sl<.05)continue;}}}
        if(top-hillG((ax+bx)/2+nx*.6,(az+bz)/2+nz*.6)<.3)continue;
        if(SITE.list.some(o=>o.ws&&o!==s&&o.y>top-.3&&inRing(o.ws.p,(ax+bx)/2+nx*.6,(az+bz)/2+nz*.6)))continue;      /* 바로 옆이 더 높은 다른 터의 안쪽이면 벽을 세우지 않는다(그쪽 벽이 선다) */
        const f=(x,z)=>Math.min(hillG(x+nx*.3,z+nz*.3),hillG(x+nx*1.2,z+nz*1.2))-.4,g={ax,az,bx,bz,nx,nz,ya:f(ax,az),yb:f(bx,bz),l:sl},key=Math.floor((ax+bx)/24)+','+Math.floor((az+bz)/24);
        segs.push(g);(near.get(key)||near.set(key,[]).get(key)).push(g);}}
    if(!segs.length)continue;
    /* 터 안쪽을 세모꼴들로 나눠 둔다(바닥 그림을 테두리에서 자를 때 쓴다. 아래 wallSplit). e: 세 변 [x, z, 바깥쪽 법선 x, z] */
    const V=[];for(let i=0;i<R.length;i+=2)V.push(new T.Vector2(R[i],R[i+1]));
    const tris=T.ShapeUtils.triangulateShape(V,[]).map(fc=>{const P=fc.map(i=>[R[i*2],R[i*2+1]]),e=[];for(let a=0;a<3;a++){const A=P[a],B=P[(a+1)%3],Cc=P[(a+2)%3];let nx=B[1]-A[1],nz=-(B[0]-A[0]);const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;if((Cc[0]-A[0])*nx+(Cc[1]-A[1])*nz>0){nx=-nx;nz=-nz;}e.push([A[0],A[1],nx,nz]);}
      return{e,b:[Math.min(P[0][0],P[1][0],P[2][0]),Math.min(P[0][1],P[1][1],P[2][1]),Math.max(P[0][0],P[1][0],P[2][0]),Math.max(P[0][1],P[1][1],P[2][1])]};});
    const w={id:q.id,top,R,b:rb,segs,near,cf,school:q.id==='school',tris};WALLS.push(w);
    if(w.school){fence.length=0;for(const v of R)fence.push(v);fence.push(R[0],R[1]);}      /* 학교 울타리는 터의 테두리(축대 꼭대기)를 따른다 */
    else for(const g of segs)for(const key of new Set([wk(g.ax-.5,g.az-.5),wk(g.ax+.5,g.az+.5),wk(g.bx-.5,g.bz-.5),wk(g.bx+.5,g.bz+.5),wk(g.ax-.5,g.az+.5),wk(g.ax+.5,g.az-.5)]))(wallG.get(key)||wallG.set(key,[]).get(key)).push([g.ax,g.az,g.bx,g.bz]);}
  /* 37판: 벽 바로 안쪽의 땅(5m 격자)을 벽 발치 높이로 내려 둔다. 그러지 않으면 벽을 가로지르는 땅 세모꼴이 벽 앞으로 삐죽 나온다.
     38판: 안쪽 바닥 그림은 터 높이로 따로 깔므로(wallSplit) 꺼진 자리가 보이지 않는다 */
  for(const w of WALLS){const b=w.b,i0=Math.max(0,Math.floor((b[0]-DX)/FS)),i1=Math.min(FN-1,Math.ceil((b[2]-DX)/FS)),j0=Math.max(0,Math.floor((b[1]-DX)/FS)),j1=Math.min(FN-1,Math.ceil((b[3]-DX)/FS));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=DX+i*FS,z=DX+j*FS;if(!inRing(w.R,x,z))continue;let dm=7,best=null;for(const g of w.segs){const d=segD(x,z,g.ax,g.az,g.bx,g.bz)[0];if(d<dm){dm=d;best=g;}}
      if(best)FD[j*FN+i]=((best.ya+best.yb)/2+.4-rawHill(x,z))||1e-5;}
    for(const g of w.segs){const f=(x,z)=>Math.min(hillG(x+g.nx*.3,z+g.nz*.3),hillG(x+g.nx*1.2,z+g.nz*1.2))-.4;g.ya=Math.min(g.ya,f(g.ax,g.az));g.yb=Math.min(g.yb,f(g.bx,g.bz));}}
  /* 축대 안쪽(터 안)의 땅 높이: 벽에서 12m까지는 터 높이로 평평하고, 15.5m까지에 걸쳐 이어진 땅 높이로 돌아간다 */
  if(WALLS.length)PLAT=(x,z)=>{for(const w of WALLS){const b=w.b;if(x<b[0]||x>b[2]||z<b[1]||z>b[3]||!inRing(w.R,x,z))continue;if(wallDist(w,x,z)<15.5)return platY(w,x,z);}return undefined;};
}
/* 38판(2차): 축대가 선 터의 바닥. 바닥 그림(세모꼴)을 터의 테두리에서 잘라, 안쪽은 터 높이(platY)로 바깥쪽은 이어진 땅 높이(hillG)로 따로 깐다.
   그래서 축대 위에 덮개를 씌우지 않아도 운동장 바닥 그림이 축대 끝까지 그대로 이어지고, 벽 밖의 땅은 길 높이 그대로다 */
/* 계단 들머리가 차지하는 네모(안쪽으로 d): 네 변 [x, z, 바깥쪽 법선] */
const SLOT=SGT?(()=>{const g=SGT,h=g.w/2,P=(t,n)=>[g.x+g.ux*t+g.nx*n,g.z+g.uz*t+g.nz*n],a=P(-h,-.02),b=P(h,-.02),c=P(h,g.d),d=P(-h,g.d);
  return{e:[[a[0],a[1],-g.nx,-g.nz],[b[0],b[1],g.ux,g.uz],[c[0],c[1],g.nx,g.nz],[d[0],d[1],-g.ux,-g.uz]],b:[Math.min(a[0],b[0],c[0],d[0]),Math.min(a[1],b[1],c[1],d[1]),Math.max(a[0],b[0],c[0],d[0]),Math.max(a[1],b[1],c[1],d[1])],P};})():null;
function wallDist(w,x,z){let dm=1e9;const i0=Math.floor(x/12),j0=Math.floor(z/12);for(let i=i0-2;i<=i0+2;i++)for(let j=j0-2;j<=j0+2;j++){const l=w.near.get(i+','+j);if(l)for(const g of l){const d=segD(x,z,g.ax,g.az,g.bx,g.bz)[0];if(d<dm)dm=d;}}return dm;}
function platY(w,x,z){const dm=wallDist(w,x,z);if(dm<12)return w.top;if(dm>=15.5)return hillG(x,z);const t=(dm-12)/3.5;return w.top+(hillG(x,z)-w.top)*t*t*(3-2*t);}
function wallSplit(tri){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const v of tri){if(v[0]<x0)x0=v[0];if(v[0]>x1)x1=v[0];if(v[2]<z0)z0=v[2];if(v[2]>z1)z1=v[2];}
  let hit=false;for(const w of WALLS)if(!(x1<=w.b[0]||x0>=w.b[2]||z1<=w.b[1]||z0>=w.b[3]))hit=true;if(!hit)return null;
  const area=q=>{let a=0;for(let i=1;i+1<q.length;i++)a+=(q[i][0]-q[0][0])*(q[i+1][2]-q[0][2])-(q[i+1][0]-q[0][0])*(q[i][2]-q[0][2]);return Math.abs(a)/2;},
    half=(poly,e)=>{const A=[],B=[];for(let i=0;i<poly.length;i++){const p0=poly[i],p1=poly[(i+1)%poly.length];let d0=(p0[0]-e[0])*e[2]+(p0[2]-e[1])*e[3],d1=(p1[0]-e[0])*e[2]+(p1[2]-e[1])*e[3];
        if(d0<1e-7&&d0>-1e-7)d0=0;if(d1<1e-7&&d1>-1e-7)d1=0;      /* 선 위의 점은 양쪽에 다 넣는다(앞서 같은 선으로 잘린 조각의 꼭짓점이 한쪽에서 빠지지 않게) */
        if(d0<=0)A.push(p0);if(d0>=0)B.push(p0);if((d0<0&&d1>0)||(d0>0&&d1<0)){const m=lerpV(p0,p1,d0/(d0-d1));A.push(m);B.push(m);}}
      return[A.length>2&&area(A)>1e-4?A:null,B.length>2&&area(B)>1e-4?B:null];},
    grid=(poly,h)=>{let ps=[poly];for(let f=0;f<3;f++){const fn=FAM[f],nx=[];for(const q of ps){let lo=1e9,hi=-1e9;for(const v of q){const t=fn(v);if(t<lo)lo=t;if(t>hi)hi=t;}
          let rest=q;for(let k=Math.ceil((lo+1e-5)/h);k<=Math.floor((hi-1e-5)/h)&&rest.length>2;k++){const c=k*h,A=[],B=[];for(let i=0;i<rest.length;i++){const p0=rest[i],p1=rest[(i+1)%rest.length],d0=fn(p0)-c,d1=fn(p1)-c;if(d0<=0)A.push(p0);if(d0>=0)B.push(p0);if((d0<0&&d1>0)||(d0>0&&d1<0)){const m=lerpV(p0,p1,d0/(d0-d1));A.push(m);B.push(m);}}
            if(A.length>2)nx.push(A);rest=B;}
          if(rest.length>2)nx.push(rest);}ps=nx;}return ps;};
  let rest=[tri];const fine=[];
  for(const w of WALLS){const b=w.b,nx=[];
    /* 안쪽 조각: 벽에서 먼 것은 여느 땅처럼(hillG), 가까운 것은 5m 칸까지 잘라 터 높이로 */
    const sub=(poly,s)=>{let cx=0,cz=0;for(const v of poly){cx+=v[0];cz+=v[2];}cx/=poly.length;cz/=poly.length;let rad=0;for(const v of poly)rad=Math.max(rad,Math.hypot(v[0]-cx,v[2]-cz));
      let dm=1e9;for(const g of w.segs){const d=segD(cx,cz,g.ax,g.az,g.bx,g.bz)[0];if(d<dm)dm=d;}
      if(dm-rad>15.6){nx.push(poly);return;}if(s<=FS){poly.w=w;fine.push(poly);return;}for(const q of grid(poly,s/2))if(area(q)>1e-4)sub(q,s/2);};
    for(const q of rest){let a0=1e9,a1=-1e9,c0=1e9,c1=-1e9;for(const v of q){if(v[0]<a0)a0=v[0];if(v[0]>a1)a1=v[0];if(v[2]<c0)c0=v[2];if(v[2]>c1)c1=v[2];}
      if(a1<=b[0]||a0>=b[2]||c1<=b[1]||c0>=b[3]){nx.push(q);continue;}
      let outs=[q];const ins=[];
      for(const t of w.tris){const no=[];for(const o of outs){
          /* 이 세모꼴과 아예 겹치지 않으면(어느 한 변의 바깥에 통째로 있으면) 자르지 않는다 */
          let apart=false;for(let e=0;e<3&&!apart;e++){const E=t.e[e];let all=true;for(const v of o)if((v[0]-E[0])*E[2]+(v[2]-E[1])*E[3]<1e-6){all=false;break;}apart=all;}
          if(apart){no.push(o);continue;}
          let cur=o;for(let e=0;e<3&&cur;e++){const h=half(cur,t.e[e]);if(h[1])no.push(h[1]);cur=h[0];}if(cur)ins.push(cur);}
        outs=no;if(!outs.length)break;}
      for(const o of outs)nx.push(o);for(const o of ins)sub(o,DS);}
    rest=nx;}
  /* 38판(3차): 계단 들머리 자리의 바닥은 그리지 않는다(그 자리에 계단이 놓인다) */
  if(SLOT&&fine.length&&!(x1<=SLOT.b[0]||x0>=SLOT.b[2]||z1<=SLOT.b[1]||z0>=SLOT.b[3])){const out=[];
    for(const q of fine){let cur=q;const keep=[];for(let e=0;e<4&&cur;e++){const h=half(cur,SLOT.e[e]);if(h[1])keep.push(h[1]);cur=h[0];}
      if(!cur){out.push(q);continue;}for(const o of keep){o.w=q.w;out.push(o);}}
    return[rest,out];}
  return[rest,fine];}
/* 이 조각이 놓인 자리의 땅이 한 장의 평면인가(바닥 그림을 꼭 필요한 데서만 잘게 자르려고).
   조각과 겹치는 5m 세모꼴들이 모두 조각과 같은 평면 위에 있으면 참 */
let HG=null;
function flatOver(poly){if(!HG){HG=new Float32Array(FN*FN);HG.fill(NaN);}
  /* 38판(7차): 같은 꼭짓점이 잇달아 두 번 든 조각(격자 선 위의 점은 자를 때 양쪽 조각에 다 들어가 겹칠 수 있다)은 길이 0인 변이 생겨,
     아래 '가르는 축 찾기'가 늘 "안 겹친다"고 답했다. 그래서 꺾이는 땅 위의 조각을 평평하다고 잘못 보아 자르지 않았고,
     풀밭 조각이 찻길·인도 위로 뜨거나 인도 조각이 땅에 묻혔다(35판부터 있던 잘못). 겹친 꼭짓점을 먼저 뺀다 */
  {let d=null;for(let i=0,n=poly.length;i<n;i++){const a=poly[i],b=poly[(i+1)%n];if(Math.abs(a[0]-b[0])<1e-7&&Math.abs(a[2]-b[2])<1e-7){if(!d)d=poly.slice(0,i);}else if(d)d.push(a);}
    if(d){if(d.length<3)return true;poly=d;}}
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const v of poly){if(v[0]<x0)x0=v[0];if(v[0]>x1)x1=v[0];if(v[2]<z0)z0=v[2];if(v[2]>z1)z1=v[2];}
  if(APR.length&&aprNear(poly,x0,z0,x1,z1))return false;      /* 39판: 다리 들머리의 비탈에 걸친 조각 */
  const i0=Math.floor((x0-DX+1e-4)/FS),i1=Math.ceil((x1-DX-1e-4)/FS),j0=Math.floor((z0-DX+1e-4)/FS),j1=Math.ceil((z1-DX-1e-4)/FS);if(i0<0||j0<0||i1>=FN||j1>=FN||i1<=i0||j1<=j0)return true;
  let any=false;for(let j=j0;j<=j1&&!any;j++){const r=j*FN;for(let i=i0;i<=i1;i++)if(FD[r+i]){any=true;break;}}if(!any)return true;
  /* 조각의 평면: 가장 넓게 벌어진 세 꼭짓점으로 */
  const n=poly.length,A=poly[0];let B=null,Cc=null,best=0;for(let p=1;p<n;p++)for(let q=p+1;q<n;q++){const ar=Math.abs((poly[p][0]-A[0])*(poly[q][2]-A[2])-(poly[q][0]-A[0])*(poly[p][2]-A[2]));if(ar>best){best=ar;B=poly[p];Cc=poly[q];}}if(best<.02)return true;
  const ya=vH(A),ux=B[0]-A[0],uz=B[2]-A[2],uy=vH(B)-ya,wx=Cc[0]-A[0],wz=Cc[2]-A[2],wy=vH(Cc)-ya,det=ux*wz-uz*wx,gx=(uy*wz-uz*wy)/det,gz=(ux*wy-uy*wx)/det;
  /* 격자점의 땅 높이는 한 번만 셈해 적어 둔다(여러 조각이 같은 점을 되풀이해 묻는다) */
  const off=(i,j)=>{const k=j*FN+i;let y=HG[k];if(y!==y)y=HG[k]=hillG(DX+i*FS,DX+j*FS);return Math.abs(y-ya-gx*(DX+i*FS-A[0])-gz*(DX+j*FS-A[2]))>.004;};
  /* 볼록한 두 도형이 넓이를 두고 겹치는가(가르는 축 찾기) */
  const m=poly.length,hit=(ax,az,bx,bz,cx,cz)=>{
      /* 40판: 세모꼴의 세 변을 먼저 본다(가로·세로·빗금이라 셈이 쉽고, 떨어져 있으면 대개 여기서 갈린다). 답은 차례와 상관없이 같다 */
      for(let e3=0;e3<3;e3++){const sx=e3===0?ax:e3===1?bx:cx,sz=e3===0?az:e3===1?bz:cz,ex=e3===0?bx:e3===1?cx:ax,ez=e3===0?bz:e3===1?cz:az,nx=ez-sz,nz=-(ex-sx);if(!nx&&!nz)continue;const d0=ax*nx+az*nz,d1=bx*nx+bz*nz,d2=cx*nx+cz*nz,p0=Math.min(d0,d1,d2),p1=Math.max(d0,d1,d2);let q0=1e9,q1=-1e9;
        for(let i=0;i<m;i++){const v=poly[i],d=v[0]*nx+v[2]*nz;if(d<q0)q0=d;if(d>q1)q1=d;}const e=1e-4*Math.sqrt(nx*nx+nz*nz);if(p1<=q0+e||q1<=p0+e)return false;}
      for(let i=0;i<m;i++){const a=poly[i],b=poly[i+1<m?i+1:0],nx=b[2]-a[2],nz=-(b[0]-a[0]);if(!nx&&!nz)continue;let p0=1e9,p1=-1e9;for(let k=0;k<m;k++){const v=poly[k],d=v[0]*nx+v[2]*nz;if(d<p0)p0=d;if(d>p1)p1=d;}
        const d0=ax*nx+az*nz,d1=bx*nx+bz*nz,d2=cx*nx+cz*nz,q0=Math.min(d0,d1,d2),q1=Math.max(d0,d1,d2),e=1e-4*Math.sqrt(nx*nx+nz*nz);if(p1<=q0+e||q1<=p0+e)return false;}
      return true;};
  for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){const x=DX+i*FS,z=DX+j*FS,o00=off(i,j),o10=off(i+1,j),o01=off(i,j+1),o11=off(i+1,j+1);if(!(o00||o10||o01||o11))continue;
    if((o00||o10||o01)&&hit(x,z,x+FS,z,x,z+FS))return false;if((o11||o10||o01)&&hit(x+FS,z+FS,x,z+FS,x+FS,z))return false;}
  return true;}
D.hills=[];
/* 바닥 세모꼴을 격자 선(가로, 세로, 빗금)으로 잘라 땅 높이에 딱 붙인다 */
function drape(G){let fineN=0;const lp=[],lu=[],lc=[],li=[];const P=G.p,U=G.u,Cc=G.c,I=G.i,np=[],nu=[],nc=[],ni=[],lim=-DX,fam=[v=>v[0],v=>v[2],v=>v[0]+v[2]];
  const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t,a[4]+(b[4]-a[4])*t,a[5]+(b[5]-a[5])*t,a[6]+(b[6]-a[6])*t,a[7]+(b[7]-a[7])*t,a[8]+(b[8]-a[8])*t];
  for(let t=0;t<I.length;t+=3){let polys=[[0,1,2].map(o=>{const k=I[t+o];return[P[k*3],P[k*3+1],P[k*3+2],U[k*2],U[k*2+1],Cc[k*4],Cc[k*4+1],Cc[k*4+2],Cc[k*4+3]];})];
    /* 38판(2차): 축대가 선 터 안쪽의 조각은 터 높이로 바로 적는다 */
    if(WALLS.length){const ws=wallSplit(polys[0]);if(ws){for(const q of ws[1])for(const o of[[np,nu,nc,ni],[lp,lu,lc,li]]){const k=o[0].length/3;for(const v of q){o[0].push(v[0],v[1]+platY(q.w,v[0],v[2]),v[2]);o[1].push(v[3],v[4]);o[2].push(v[5],v[6],v[7],Math.round(v[8]));}for(let i=1;i+1<q.length;i++)o[3].push(k,k+i,k+i+1);}polys=ws[0];if(!polys.length)continue;}}
    for(let f=0;f<3;f++){const fn=fam[f],L=f===2?lim*2:lim,out=[];for(const poly of polys){let lo=1e9,hi=-1e9;for(const v of poly){const q=fn(v);if(q<lo)lo=q;if(q>hi)hi=q;}
        let k0=Math.floor(Math.max(lo,-L)/DS)+1,k1=Math.ceil(Math.min(hi,L)/DS)-1;if(lo>=L||hi<=-L||k0>k1){if(lo<-L&&hi>-L||lo<L&&hi>L){}else{out.push(poly);continue;}}
        if(lo<-L&&hi>-L)k0=Math.round(-L/DS);if(lo<L&&hi>L)k1=Math.round(L/DS);
        let rest=poly;for(let k=k0;k<=k1&&rest.length>2;k++){const c=k*DS,A=[],B=[];for(let i=0;i<rest.length;i++){const p0=rest[i],p1=rest[(i+1)%rest.length],d0=fn(p0)-c,d1=fn(p1)-c;if(d0<=0)A.push(p0);if(d0>=0)B.push(p0);if((d0<0&&d1>0)||(d0>0&&d1<0)){const m=lerp(p0,p1,d0/(d0-d1));A.push(m);B.push(m);}}
          if(A.length>2)out.push(A);rest=B;}
        if(rest.length>2)out.push(rest);}polys=out;}
    /* 35판: 터를 고른 데서는 땅이 5m마다 꺾일 수 있다. 꺾이는 데만 40, 20, 10, 5m로 더 자른다.
       먼 데서 쓸 성긴 모양(20m까지만 자른 것)도 함께 만든다 */
    {const ref=(poly,s,stop,out,known)=>{if(!known&&flatOver(poly)){poly.fl=1;out.push(poly);return;}if(s<=stop){poly.s=s;out.push(poly);return;}
        const h=s/2;let ps=[poly];for(let f=0;f<3;f++){const fn=fam[f],nx=[];for(const q of ps){let lo=1e9,hi=-1e9;for(const v of q){const t=fn(v);if(t<lo)lo=t;if(t>hi)hi=t;}
            let rest=q;for(let k=Math.ceil((lo+1e-5)/h);k<=Math.floor((hi-1e-5)/h)&&rest.length>2;k++){const c=k*h,A=[],B=[];for(let i=0;i<rest.length;i++){const p0=rest[i],p1=rest[(i+1)%rest.length],d0=fn(p0)-c,d1=fn(p1)-c;if(d0<=0)A.push(p0);if(d0>=0)B.push(p0);if((d0<0&&d1>0)||(d0>0&&d1<0)){const m=lerp(p0,p1,d0/(d0-d1));A.push(m);B.push(m);}}
              if(A.length>2)nx.push(A);rest=B;}
            if(rest.length>2)nx.push(rest);}ps=nx;}
        for(const q of ps)ref(q,h,stop,out);};
      const lo=[];for(const poly of polys)ref(poly,DS,20,lo);polys=[];for(const q of lo){if(q.fl)polys.push(q);else{fineN++;ref(q,q.s,FS,polys,true);}}
      for(const poly of lo){const k=lp.length/3;for(const v of poly){lp.push(v[0],v[1]+hillG(v[0],v[2]),v[2]);lu.push(v[3],v[4]);lc.push(v[5],v[6],v[7],Math.round(v[8]));}for(let i=1;i+1<poly.length;i++)li.push(k,k+i,k+i+1);}}
    for(const poly of polys){const k=np.length/3;for(const v of poly){np.push(v[0],v[1]+hillG(v[0],v[2]),v[2]);nu.push(v[3],v[4]);nc.push(v[5],v[6],v[7],Math.round(v[8]));}for(let i=1;i+1<poly.length;i++)ni.push(k,k+i,k+i+1);}}
  G.p=np;G.u=nu;G.c=nc;G.i=ni;G.n=new Array(np.length);for(let i=0;i<np.length;i+=3){G.n[i]=0;G.n[i+1]=127;G.n[i+2]=0;}
  G.lo=fineN&&li.length<ni.length*.8?{p:lp,u:lu,c:lc,i:li}:null;}

/* 38판(3차): 다리 위의 바닥 그림. 세모꼴을 5m 격자 선(가로, 세로, 빗금)으로 잘라, 골짜기를 파기 전의 땅 높이(preAt = 다리 바닥)에 붙인다 */
function spanDrape(G,dy){const P=G.p,U=G.u,Cc=G.c,I=G.i,np=[],nu=[],nc=[],ni=[];
  for(let t=0;t<I.length;t+=3){let polys=[[0,1,2].map(o=>{const k=I[t+o];return[P[k*3],P[k*3+1],P[k*3+2],U[k*2],U[k*2+1],Cc[k*4],Cc[k*4+1],Cc[k*4+2],Cc[k*4+3]];})];
    for(let f=0;f<3;f++){const fn=FAM[f],out=[];for(const poly of polys){let lo=1e9,hi=-1e9;for(const v of poly){const q=fn(v);if(q<lo)lo=q;if(q>hi)hi=q;}
        let rest=poly;for(let k=Math.ceil((lo+1e-5)/FS);k<=Math.floor((hi-1e-5)/FS)&&rest.length>2;k++){const c=k*FS,A=[],B=[];for(let i=0;i<rest.length;i++){const p0=rest[i],p1=rest[(i+1)%rest.length],d0=fn(p0)-c,d1=fn(p1)-c;if(d0<=0)A.push(p0);if(d0>=0)B.push(p0);if((d0<0&&d1>0)||(d0>0&&d1<0)){const m=lerpV(p0,p1,d0/(d0-d1));A.push(m);B.push(m);}}
          if(A.length>2)out.push(A);rest=B;}
        if(rest.length>2)out.push(rest);}polys=out;}
    for(const poly of polys){const k=np.length/3;for(const v of poly){np.push(v[0],v[1]+preAt(v[0],v[2])+dy,v[2]);nu.push(v[3],v[4]);nc.push(v[5],v[6],v[7],Math.round(v[8]));}for(let i=1;i+1<poly.length;i++)ni.push(k,k+i,k+i+1);}}
  G.p=np;G.u=nu;G.c=nc;G.i=ni;G.n=new Array(np.length);for(let i=0;i<np.length;i+=3){G.n[i]=0;G.n[i+1]=127;G.n[i+2]=0;}G.f=new Array(np.length/3).fill(1);G.done=true;}
/* 35판: 넓은 바닥은 처음에는 성긴 모양(20m까지만 자른 것)만 만들고, 잘게 자른 모양은 가까이 간 칸만 그때 만든다(시작이 빨라지고 메모리를 덜 쓴다).
   칸마다: 평평한 조각(더 자를 필요 없음)을 앞에, 꺾이는 조각(성긴 모양)을 뒤에 둔다. 꺾이는 조각은 따로 적어 두었다가 나중에 5m까지 자른다 */
const FAM=[v=>v[0],v=>v[2],v=>v[0]+v[2]],lerpV=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t,a[4]+(b[4]-a[4])*t,a[5]+(b[5]-a[5])*t,a[6]+(b[6]-a[6])*t,a[7]+(b[7]-a[7])*t,a[8]+(b[8]-a[8])*t,NaN];
/* 40판: 꼭짓점(배열)의 열 번째 칸에 그 자리의 땅 높이를 한 번만 셈해 적어 둔다. 자른 조각들이 같은 꼭짓점을 나눠 쓰므로 같은 높이를 여러 번 셈하지 않는다 */
const vH=v=>{const y=v[9];return y===y&&y!==undefined?y:v[9]=hillG(v[0],v[2]);};
function refPoly(poly,s,stop,out,known){if(!known&&flatOver(poly)){poly.fl=1;out.push(poly);return;}
  if(s<=stop){let more=false;if(stop===FS&&s>APF&&APR.length){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const v of poly){if(v[0]<x0)x0=v[0];if(v[0]>x1)x1=v[0];if(v[2]<z0)z0=v[2];if(v[2]>z1)z1=v[2];}more=aprNear(poly,x0,z0,x1,z1);}      /* 39판 */
    if(!more){poly.s=s;out.push(poly);return;}}
  const h=s/2;let ps=[poly];for(let f=0;f<3;f++){const fn=FAM[f],nx=[];for(const q of ps){let lo=1e9,hi=-1e9;for(const v of q){const t=fn(v);if(t<lo)lo=t;if(t>hi)hi=t;}
      let rest=q;for(let k=Math.ceil((lo+1e-5)/h);k<=Math.floor((hi-1e-5)/h)&&rest.length>2;k++){const c=k*h,A=[],B=[];for(let i=0;i<rest.length;i++){const p0=rest[i],p1=rest[(i+1)%rest.length],d0=fn(p0)-c,d1=fn(p1)-c;if(d0<=0)A.push(p0);if(d0>=0)B.push(p0);if((d0<0&&d1>0)||(d0>0&&d1<0)){const m=lerpV(p0,p1,d0/(d0-d1));A.push(m);B.push(m);}}
        if(A.length>2)nx.push(A);rest=B;}
      if(rest.length>2)nx.push(rest);}ps=nx;}
  for(const q of ps)refPoly(q,h,stop,out);}
/* 40판: 큰 칸(1km) 하나가 통째로 '가까운 칸'이 되어, 170m 안의 땅 때문에 1km 밖까지 잘게 그렸다. 이제 큰 칸 안을 작은 칸(sub m, 땅 격자 40m의 배수)으로 다시 나눈다.
   성긴 모양은 전처럼 큰 칸 한 덩어리로 그리고(그리는 횟수를 아낀다), 가까워진 작은 칸만 거기서 빼고 잘게 자른 모양을 따로 그린다 */
function drapeLazy(G,size,sub){const P=G.p,U=G.u,Cc=G.c,I=G.i,lim=-DX,B=new Map();
  const put=(o,poly)=>{const k=o.p.length/3;for(const v of poly){o.p.push(v[0],v[1]+(poly.w?platY(poly.w,v[0],v[2]):vH(v)),v[2]);o.u.push(v[3],v[4]);o.c.push(v[5],v[6],v[7],Math.round(v[8]));}for(let i=1;i+1<poly.length;i++)o.i.push(k,k+i,k+i+1);};
  /* 39.4판: 조각을 넣은 차례(seq = [0 평평한 것 | 1 꺾이는 것, 세모꼴 번호가 시작하는 자리, 개수]...)를 적어 둔다. 전에는 칸마다 평평한 조각을 모두 앞에, 꺾이는 조각을 모두 뒤에 그려서,
     아래층(공원 풀)의 꺾이는 조각이 위층(주차장 포장)의 평평한 조각보다 나중에 그려져 포장 위에 풀색 세모가 비쳤다. 이제 원래 차례(아래층 먼저, 위층 나중)대로 그린다 */
  const note=(b,kind,o,i0)=>{const S=b.seq,n=o.i.length-i0;if(!n)return;b.b.ord.push(b.k,kind,i0,n);const L=S.length;if(kind===0&&L&&S[L-3]===0&&S[L-2]+S[L-1]===i0)S[L-1]+=n;else S.push(kind,i0,n);};
  const cell=q=>{let cx=0,cz=0;for(const v of q){cx+=v[0];cz+=v[2];}cx/=q.length;cz/=q.length;const S1=size&&Math.max(Math.abs(cx),Math.abs(cz))>2500?6000:size,key=S1?Math.floor(cx/S1)*4096+Math.floor(cz/S1)+(S1>size?.5:0):0;      /* 40판: 걸어갈 수 없는 바깥 땅은 6km 칸으로 크게 묶는다(그리는 횟수를 아낀다) */let b=B.get(key);if(!b)B.set(key,b={ch:new Map(),list:[],ord:[]});const sk=sub?Math.floor(cx/sub)*4096+Math.floor(cz/sub):0;let c=b.ch.get(sk);if(!c){b.ch.set(sk,c={b,sk,k:b.list.length,F:{p:[],u:[],c:[],i:[]},N:{p:[],u:[],c:[],i:[]},pend:[],seq:[]});b.list.push(c);}return c;};
  for(let t=0;t<I.length;t+=3){let polys=[[0,1,2].map(o=>{const k=I[t+o];return[P[k*3],P[k*3+1],P[k*3+2],U[k*2],U[k*2+1],Cc[k*4],Cc[k*4+1],Cc[k*4+2],Cc[k*4+3],NaN];})];
    if(WALLS.length){const ws=wallSplit(polys[0]);if(ws){for(const q of ws[1]){const b=cell(q),i0=b.F.i.length;put(b.F,q);note(b,0,b.F,i0);}polys=ws[0];if(!polys.length)continue;}}      /* 38판(2차): 축대가 선 터 안쪽의 조각은 터 높이로 바로 적는다 */
    for(let f=0;f<3;f++){const fn=FAM[f],L=f===2?lim*2:lim,out=[];for(const poly of polys){let lo=1e9,hi=-1e9;for(const v of poly){const q=fn(v);if(q<lo)lo=q;if(q>hi)hi=q;}
        let k0=Math.floor(Math.max(lo,-L)/DS)+1,k1=Math.ceil(Math.min(hi,L)/DS)-1;if(lo>=L||hi<=-L||k0>k1){if(lo<-L&&hi>-L||lo<L&&hi>L){}else{out.push(poly);continue;}}
        if(lo<-L&&hi>-L)k0=Math.round(-L/DS);if(lo<L&&hi>L)k1=Math.round(L/DS);
        let rest=poly;for(let k=k0;k<=k1&&rest.length>2;k++){const c=k*DS,A=[],Bq=[];for(let i=0;i<rest.length;i++){const p0=rest[i],p1=rest[(i+1)%rest.length],d0=fn(p0)-c,d1=fn(p1)-c;if(d0<=0)A.push(p0);if(d0>=0)Bq.push(p0);if((d0<0&&d1>0)||(d0>0&&d1<0)){const m=lerpV(p0,p1,d0/(d0-d1));A.push(m);Bq.push(m);}}
          if(A.length>2)out.push(A);rest=Bq;}
        if(rest.length>2)out.push(rest);}polys=out;}
    const lo=[];for(const poly of polys)refPoly(poly,DS,20,lo);
    for(const q of lo){const b=cell(q);
      if(q.fl){const i0=b.F.i.length;put(b.F,q);note(b,0,b.F,i0);}else{const i0=b.N.i.length;put(b.N,q);note(b,1,b.N,i0);b.pend.push(q.length,q.s);for(const v of q)for(let e=0;e<9;e++)b.pend.push(v[e]);}}}
  return B;}
/* 작은 칸 c 의 잘게 자른 모양을 만든다: 평평한 조각은 큰 칸(m)의 것을 그대로 쓰고, 꺾이는 조각만 5m까지 자른다 */
function buildHi(m,c0){const at=m.geometry.attributes,nF=c0.nF,v0=c0.vF,Pn=c0.pend,S=c0.seq,fi=c0.fi,np=[],nu=[],nc=[],ni=[];
  /* 39.4판: 평평한 조각과 잘게 자른 조각을 원래 차례대로 섞어 그린다(위의 drapeLazy 참고) */
  for(let s=0,k=0;s<S.length;s+=3){if(S[s]===0){for(let j=S[s+1],e=j+S[s+2];j<e;j++)ni.push(fi[j]);continue;}
    const n=Pn[k],sz=Pn[k+1];k+=2;const poly=[];for(let i=0;i<n;i++,k+=9)poly.push([Pn[k],Pn[k+1],Pn[k+2],Pn[k+3],Pn[k+4],Pn[k+5],Pn[k+6],Pn[k+7],Pn[k+8],NaN]);
    const out=[];refPoly(poly,sz,FS,out,true);for(const q of out){const b=nF+np.length/3;for(const v of q){np.push(v[0],v[1]+vH(v),v[2]);nu.push(v[3],v[4]);nc.push(v[5],v[6],v[7],Math.round(v[8]));}for(let i=1;i+1<q.length;i++)ni.push(b,b+i,b+i+1);}}
  const nv=nF+np.length/3,p=new Float32Array(nv*3),uv=new Float32Array(nv*2),c=new Uint8Array(nv*4),nr=new Int8Array(nv*3),ix=nv>65535?new Uint32Array(ni):new Uint16Array(ni);
  p.set(at.position.array.subarray(v0*3,(v0+nF)*3));p.set(np,nF*3);uv.set(at.uv.array.subarray(v0*2,(v0+nF)*2));uv.set(nu,nF*2);c.set(at.color.array.subarray(v0*4,(v0+nF)*4));c.set(nc,nF*4);for(let i=1;i<nr.length;i+=3)nr[i]=127;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(nr,3,true));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(c,4,true));g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();return g;}

/* ---------- 모양 모으개: 같은 재료끼리 한 덩어리로 ---------- */
class Geo{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];this.f=[];this.base=null;}
  v(x,y,z,nx,ny,nz,u,w,c){const P=this.p,N=this.n,U=this.u,K=this.c,k=P.length,e=k/3,j=e*2,q=e*4,b=this.base;P[k]=x;P[k+1]=b===null?y:y+b;P[k+2]=z;this.f[e]=b===null?0:1;N[k]=nx*127;N[k+1]=ny*127;N[k+2]=nz*127;U[j]=u;U[j+1]=w;K[q]=c[0];K[q+1]=c[1];K[q+2]=c[2];K[q+3]=c.length>3?c[3]:255;return e;}
  wall(a,b,c,d,y0,y1,nx,nz,u0,u1,v0,v1,col){const k=this.v(a,y0,b,nx,0,nz,u0,v0,col);this.v(c,y0,d,nx,0,nz,u1,v0,col);this.v(c,y1,d,nx,0,nz,u1,v1,col);this.v(a,y1,b,nx,0,nz,u0,v1,col);this.i.push(k,k+1,k+2,k,k+2,k+3);}
  flat(g,y,col,us=.1){const f=tri(g);if(!f)return;const k=this.p.length/3;for(const p of g)for(let i=0;i<p.length;i+=2)this.v(p[i],y,p[i+1],0,1,0,p[i]*us,p[i+1]*us,col);for(const t of f)this.i.push(k+t[0],k+t[2],k+t[1]);}
  box(x,y,z,w,h,d,col,yaw=0){const c=Math.cos(yaw),s=Math.sin(yaw),q=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(a=>[x+a[0]*c+a[1]*s,z-a[0]*s+a[1]*c]);
    for(let i=0;i<4;i++){const a=q[(i+1)%4],b=q[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;this.wall(a[0],a[1],b[0],b[1],y,y+h,-(b[1]-a[1])/l,(b[0]-a[0])/l,0,1,0,1,col);}
    const k=this.v(q[0][0],y+h,q[0][1],0,1,0,0,0,col);for(let i=1;i<4;i++)this.v(q[i][0],y+h,q[i][1],0,1,0,0,0,col);this.i.push(k,k+2,k+1,k,k+3,k+2);}
  /* 40판: 가는 살이 촘촘한 난간의 먼 모습. 가는 살 다섯 개 대신 다섯 배 굵은 판 하나(양면)를, 살을 뺀 거리에서만 그린다. 가리는 넓이가 같아 멀리서 같은 진하기로 보인다 */
  swap(a,b,c,d,y0,y1,nx,nz,col){const k=this.p.length/3;this.wall(a,b,c,d,y0,y1,nx,nz,0,1,0,1,col);this.wall(c,d,a,b,y0,y1,-nx,-nz,0,1,0,1,col);(this.sw||(this.sw=[])).push(k,k+8);}
  /* three.js 도형(공, 원기둥, 원뿔)을 자리와 크기를 정해 넣는다 */
  shape(geo,x,y,z,sx,sy,sz,col,yaw=0){if(!geo.boundingBox)geo.computeBoundingBox();const bb=geo.boundingBox,dm=[(bb.max.x-bb.min.x)*Math.abs(sx),(bb.max.y-bb.min.y)*Math.abs(sy),(bb.max.z-bb.min.z)*Math.abs(sz)].sort((a,b)=>a-b);const p=geo.attributes.position,n=geo.attributes.normal,ix=geo.index,k=this.p.length/3,c=Math.cos(yaw),s=Math.sin(yaw);
    for(let i=0;i<p.count;i++){const a=p.getX(i)*sx,b=p.getY(i)*sy,d=p.getZ(i)*sz,na=n.getX(i),nd=n.getZ(i);this.v(x+a*c+d*s,y+b,z-a*s+d*c,na*c+nd*s,n.getY(i),-na*s+nd*c,0,0,col);}
    if(ix)for(let i=0;i<ix.count;i++)this.i.push(k+ix.getX(i));else for(let i=0;i<p.count;i++)this.i.push(k+i);
    (this.sz||(this.sz=[])).push(k,k+p.count,dm[1]);}
  /* 바닥은 땅 모양대로 잘라 붙이고, 그 밖의 것은 꼭짓점마다 땅 높이만큼 올린다(건물은 지을 때 이미 올렸다) */
  mesh(mat,raw){if(!this.i.length)return null;if(!raw&&!this.done){this.done=true;if(mat.userData&&mat.userData.floor)drape(this);else for(let i=0;i<this.f.length;i++)if(!this.f[i])this.p[i*3+1]+=hillAt(this.p[i*3],this.p[i*3+2]);}
    const m=new T.Mesh(Geo.bg(this.p,this.n,this.u,this.c,this.i),mat);m.matrixAutoUpdate=false;if(this.lo){m.userData.hi=m.geometry;m.userData.lo=Geo.bg(this.lo.p,null,this.lo.u,this.lo.c,this.lo.i);}return m;}
  static bg(p,n,u,c,i){const g=new T.BufferGeometry();if(!n){n=new Int8Array(p.length);for(let k=1;k<n.length;k+=3)n[k]=127;}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n instanceof Int8Array?n:new Int8Array(n),3,true));
    g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('color',new T.BufferAttribute(new Uint8Array(c),4,true));g.setIndex(p.length/3>65535?new T.Uint32BufferAttribute(i,1):new T.Uint16BufferAttribute(i,1));g.computeBoundingSphere();return g;}
  /* 넓은 바닥 한 장을 칸(size m)으로 나눠 여러 덩어리로 만든다: 안 보이는 칸은 그리지 않고, 먼 칸은 성긴 모양을 쓴다 */
  tiles(mat,size,sub=0){if(!this.i.length)return[];this.done=true;const out=[];
    for(const b of drapeLazy(this,size,sub).values()){const L=b.list,O=b.ord;let nv=0,ni=0;for(const c of L){c.vF=nv;nv+=c.F.p.length/3;c.vN=nv;nv+=c.N.p.length/3;ni+=c.F.i.length+c.N.i.length;}if(!ni)continue;
      const p=new Float32Array(nv*3),u=new Float32Array(nv*2),c4=new Uint8Array(nv*4),nr=new Int8Array(nv*3);for(let i=1;i<nr.length;i+=3)nr[i]=127;
      for(const c of L)for(const[o,v]of[[c.F,c.vF],[c.N,c.vN]]){p.set(o.p,v*3);u.set(o.u,v*2);c4.set(o.c,v*4);}
      /* 39.4판: 원래 차례대로. runs = [작은 칸 번호, 꼭짓점 번호 개수]... */
      const full=new(nv>65535?Uint32Array:Uint16Array)(ni),runs=[];let n=0;
      for(let k=0;k<O.length;k+=4){const c=L[O[k]],A=O[k+1]?c.N.i:c.F.i,d=O[k+1]?c.vN:c.vF;for(let j=O[k+2],e=j+O[k+3];j<e;j++)full[n++]=A[j]+d;const r=runs.length;if(r&&runs[r-2]===O[k])runs[r-1]+=O[k+3];else runs.push(O[k],O[k+3]);}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(nr,3,true));g.setAttribute('uv',new T.BufferAttribute(u,2));g.setAttribute('color',new T.BufferAttribute(c4,4,true));
      const ch=[];for(const c of L){if(!c.pend.length)continue;
        ch.push({k:c.k,sk:c.sk,vF:c.vF,nF:c.F.p.length/3,pend:new Float32Array(c.pend),seq:new Int32Array(c.seq),fi:new Uint32Array(c.F.i),hi:null,m:null,near:false});}
      g.setIndex(new T.BufferAttribute(ch.length?full.slice():full,1));g.computeBoundingSphere();
      const m=new T.Mesh(g,mat);m.matrixAutoUpdate=false;if(ch.length)m.userData.lod={full,runs:new Int32Array(runs),ch};out.push(m);}
    return out;}}

/* ---------- 40판: 큰 덩어리를 작은 칸으로 나눠 담기 ----------
   전에는 도시 곳곳의 놀이터·데크·울타리·다리 난간·건물 부품이 1.25km 칸(또는 도시 전체) 한 덩어리라, 1km 넘게 떨어진 난간 살까지 늘 그렸다.
   이제 이어진 조각(판 한 장, 기둥 하나)마다 굵기를 재서
     굵은 것(40cm 넘음)은 전처럼 큰 칸에 담아 늘 그리고,
     가는 것은 250m 칸에 담아 화면에서 반 화소도 안 되는 거리(FARS)에서만 뺀다. 한 칸의 가는 것은 굵은 차례로 늘어놓아, 그릴 개수만 바꾼다(그리는 횟수가 늘지 않는다).
   모양·색·자리는 그대로이고 부딪힘 판정과도 상관없다 */
const FARS=[[.4,760],[.2,480],[.12,340],[.06,220]],FC=250,POUR=new Map(),FINE=[];
function pour(g,mat,raw,cast,recv,far=0){const P=g.p,I=g.i,nv=P.length/3,nt=I.length/3;if(!nt)return;
  if(!raw&&!g.done)for(let i=0;i<nv;i++)if(!g.f[i])P[i*3+1]+=hillAt(P[i*3],P[i*3+2]);g.done=true;
  /* 이어진 조각 찾기 */
  const R=new Int32Array(nv);for(let i=0;i<nv;i++)R[i]=i;const root=a=>{while(R[a]!==a)a=R[a]=R[R[a]];return a;},join=(a,b)=>{a=root(a);b=root(b);if(a<b)R[b]=a;else if(b<a)R[a]=b;};
  for(let i=0;i<I.length;i+=3){join(I[i],I[i+1]);join(I[i],I[i+2]);}
  const S=g.sz||[];for(let k=0;k<S.length;k+=3)for(let v=S[k]+1;v<S[k+1];v++)join(S[k],v);
  const N=new Int32Array(nv),W=new Float32Array(nv),B=new Float32Array(nv*6);
  for(let v=0;v<nv;v++){const r=root(v);R[v]=r;if(r===v)for(let a=0;a<3;a++)B[v*6+a]=B[v*6+3+a]=P[v*3+a];else for(let a=0;a<3;a++){const q=P[v*3+a];if(q<B[r*6+a])B[r*6+a]=q;if(q>B[r*6+3+a])B[r*6+3+a]=q;}}
  for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ax=P[b]-P[a],ay=P[b+1]-P[a+1],az=P[b+2]-P[a+2],bx=P[c]-P[a],by=P[c+1]-P[a+1],bz=P[c+2]-P[a+2],r=R[I[i]],
      nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,cx=ax-bx,cy=ay-by,cz=az-bz,L=Math.max(ax*ax+ay*ay+az*az,bx*bx+by*by+bz*bz,cx*cx+cy*cy+cz*cz),w=L>0?Math.sqrt((nx*nx+ny*ny+nz*nz)/L):0;N[r]++;if(w>W[r])W[r]=w;}
  for(let k=0;k<S.length;k+=3){const r=R[S[k]];W[r]=S[k+2];N[r]=-1;}
  if(g.sw)for(let k=0;k<g.sw.length;k+=2)for(let v=g.sw[k];v<g.sw[k+1];v++)N[v]=N[v]?-9:0;      /* 먼 모습 띠 */
  /* 조각마다 담을 칸과 굵기 */
  const Z=new Array(nv),t0=new Uint8Array(nv),mp=new Int32Array(nv),kb=mat.uuid+(cast?1:0)+(recv?1:0)+far+'|',KM=new Map(),gn=g.n,gu=g.u,gc=g.c;
  for(let v=0;v<nv;v++){const r=R[v];if(r===v){if(!N[v])continue;const x=(B[v*6]+B[v*6+3])/2,z=(B[v*6+2]+B[v*6+5])/2;let w=W[v];if(N[v]>2){const d0=B[v*6+3]-B[v*6],d1=B[v*6+4]-B[v*6+1],d2=B[v*6+5]-B[v*6+2];w=Math.max(w,Math.max(Math.min(d0,d1),Math.min(Math.max(d0,d1),d2)));}
      else if(Math.hypot(B[v*6+3]-B[v*6],B[v*6+5]-B[v*6+2])>1.2&&B[v*6+4]-B[v*6+1]<.3)w*=6;      /* 가로로 긴 살은 가늘어도 멀리서 선으로 보인다: 더 멀리까지 남긴다 */
      let t=0;while(t<4&&w<FARS[t][0])t++;if(N[v]===-9)t=5;t0[v]=t;const big=!t&&!far,c=big?CH:FC,i=Math.floor(x/c),j=Math.floor(z/c),nk=((i+2048)*4096+j+2048)*2+(big?1:0);let q=KM.get(nk);
      if(!q){const key=kb+big+i+','+j;q=POUR.get(key);if(!q)POUR.set(key,q={mat,cast,recv,far,big,nv:0,p:new Float32Array(768),n:new Int8Array(768),u:new Float32Array(512),c:new Uint8Array(1024),i:[[],[],[],[],[],[]]});KM.set(nk,q);}Z[v]=q;}
    const q=Z[r];if(!q)continue;const e=q.nv++;mp[v]=e;if(e*3+3>q.p.length){const up=(T0,a)=>{const b=new T0(a.length*2);b.set(a);return b;};q.p=up(Float32Array,q.p);q.n=up(Int8Array,q.n);q.u=up(Float32Array,q.u);q.c=up(Uint8Array,q.c);}
    const a3=e*3,b3=v*3,a2=e*2,b2=v*2,a4=e*4,b4=v*4;q.p[a3]=P[b3];q.p[a3+1]=P[b3+1];q.p[a3+2]=P[b3+2];q.n[a3]=gn[b3];q.n[a3+1]=gn[b3+1];q.n[a3+2]=gn[b3+2];q.u[a2]=gu[b2];q.u[a2+1]=gu[b2+1];q.c[a4]=gc[b4];q.c[a4+1]=gc[b4+1];q.c[a4+2]=gc[b4+2];q.c[a4+3]=gc[b4+3];}
  for(let i=0;i<I.length;i+=3){const r=R[I[i]];Z[r].i[t0[r]].push(mp[I[i]],mp[I[i+1]],mp[I[i+2]]);}
  g.p=g.n=g.u=g.c=g.i=[];}
function pourOut(scene){for(const q of POUR.values()){const nv=q.nv,n=[],I6=q.i.pop(),sw=I6.length;let k=sw;for(const a of q.i){k+=a.length;n.push(k);}const ix=new(nv>65535?Uint32Array:Uint16Array)(k);ix.set(I6);k=sw;for(const a of q.i){ix.set(a,k);k+=a.length;}
    const bg=new T.BufferGeometry();bg.setAttribute('position',new T.BufferAttribute(q.p.slice(0,nv*3),3));bg.setAttribute('normal',new T.BufferAttribute(q.n.slice(0,nv*3),3,true));bg.setAttribute('uv',new T.BufferAttribute(q.u.slice(0,nv*2),2));bg.setAttribute('color',new T.BufferAttribute(q.c.slice(0,nv*4),4,true));bg.setIndex(new T.BufferAttribute(ix,1));bg.computeBoundingSphere();const m=new T.Mesh(bg,q.mat);m.matrixAutoUpdate=false;m.castShadow=q.cast;m.receiveShadow=q.recv;scene.add(m);
    if(!q.big){FINE.push({m,c:m.geometry.boundingSphere,n,sw,far:q.far||1e9,k:4});m.geometry.setDrawRange(sw,1e9);}}POUR.clear();}
/* 카메라에서 칸까지의 거리(높이 포함)에 따라 그릴 굵기를 정한다 */
function fineCull(x,z,up){const s=1/(1+Math.min(1.2,up/70));for(const q of FINE){const d=(Math.hypot(q.c.center.x-x,q.c.center.z-z,up)-q.c.radius)*(q.far<1e8?1:s);      /* 하늘에서는 더 멀리까지 */let k=-1;if(d<q.far){k=0;while(k<4&&d<FARS[k][1])k++;}if(k!==q.k){q.k=k;const a=k>0&&k<4?0:q.sw,n=k<0?0:q.n[k]-a;q.m.visible=n>0;q.m.geometry.setDrawRange(a,n);}}}
const v2=p=>{const a=[];for(let i=0;i<p.length;i+=2)a.push(new T.Vector2(p[i],p[i+1]));return a;};
/* 화면 방향을 맞추려고 위에서 볼 때 앞면이 되도록 순서를 고른다 */
function tri(g){try{const c=v2(g[0]),h=g.slice(1).map(v2),f=T.ShapeUtils.triangulateShape(c,h),all=c.concat(...h);
  return f.map(t=>{const[a,b,d]=t.map(i=>all[i]);return(b.x-a.x)*(d.y-a.y)-(b.y-a.y)*(d.x-a.x)>0?t:[t[0],t[2],t[1]];});}catch(e){return null;}}
const lin=new T.Color(),C=h=>{lin.set(h);return[lin.r*255,lin.g*255,lin.b*255];};  /* 정점 색은 선형 값으로 */

/* ---------- 그림(텍스처): 전부 코드로 그린다 ---------- */
let maxAni=4;
function tex(w,h,draw,rep=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=maxAni;return t;}
const cells=(g,w,h,nx,ny,f)=>{for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){g.save();g.translate(i*w/nx,j*h/ny);f(w/nx,h/ny,i,j,rand(i+3,j*7+nx));g.restore();}};
/* 유리 표시: 유리인 곳은 그림의 투명도를 낮춰 둔다(낮을수록 잘 비친다). 벽은 불투명 재질이라 투명도는 색에 영향이 없고, 반사 셰이더만 이 값을 읽는다 */
const punch=(g,x,y,w,h,a)=>{g.save();g.globalCompositeOperation='destination-out';g.fillStyle='rgba(0,0,0,'+a.toFixed(2)+')';g.fillRect(x,y,w,h);g.restore();};
/* 유리창: 하늘이 비치는 유리, 창틀, 커튼, 불 켜진 방. 창마다 비치는 정도가 조금씩 다르다 */
const glass=(g,x,y,w,h,r)=>{const lit=r>.55&&r<.67,q=g.createLinearGradient(x,y,x+w*.25,y+h);
  const a=lit?['#ffe9b0','#f3c877']:r>.8?['#b9cddc','#7f9ab0']:r>.4?['#8aa5bb','#4f6a84']:['#6f8aa3','#3d5670'];q.addColorStop(0,a[0]);q.addColorStop(1,a[1]);g.fillStyle=q;g.fillRect(x,y,w,h);
  if(!lit){g.fillStyle='rgba(255,255,255,.13)';g.beginPath();g.moveTo(x+w*.12,y);g.lineTo(x+w*.42,y);g.lineTo(x+w*.2,y+h);g.lineTo(x,y+h);g.lineTo(x,y+h*.5);g.fill();}
  const c=(r*97)%1;if(c>.3&&c<.42){const k=lit?'rgba(255,246,225,.82)':['rgba(226,220,206,.8)','rgba(205,214,222,.8)','rgba(232,222,200,.8)'][Math.floor(c*50)%3];g.fillStyle=k;g.fillRect(x,y,w*.2,h);g.fillRect(x+w*.8,y,w*.2,h);}else if(c>.74&&c<=.86){g.fillStyle=lit?'rgba(255,240,205,.6)':'rgba(214,218,214,.72)';g.fillRect(x,y,w,h*.62);g.fillStyle='rgba(0,0,0,.08)';for(let k=3;k<h*.62;k+=4)g.fillRect(x,y+k,w,1);}
  if(c<.3){g.fillStyle=lit?'rgba(255,250,235,.8)':'rgba(238,234,224,.82)';const cw=w*(.18+.3*c);g.fillRect(c<.15?x:x+w-cw,y,cw,h);g.fillStyle='rgba(0,0,0,.07)';for(let k=3;k<cw;k+=5)g.fillRect((c<.15?x:x+w-cw)+k,y,1,h);}
  else if(c>.86){g.fillStyle='rgba(230,232,228,.75)';g.fillRect(x,y,w,h*(.25+.4*(c-.86)*5));}
  g.fillStyle='rgba(20,30,40,.35)';g.fillRect(x,y,w,2.5);g.fillRect(x,y,1.5,h);g.fillStyle='rgba(255,255,255,.28)';g.fillRect(x,y+h-1.5,w,1.5);punch(g,x,y,w,h,lit?.1:.3+.24*((r*53)%1));};
/* 벽 그림은 곱빼기 크기로 그려서 가까이서도 또렷하게 한다 */
const texH=draw=>tex(1024,1024,(g,w,h)=>{g.scale(2,2);draw(g,512,512);});
const slab=(g,a,b)=>{g.fillStyle='rgba(0,0,0,.16)';g.fillRect(0,b-5,a,3);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(0,b-2,a,2);};
function textures(){return{
  /* 앞면: 넓은 거실 창, 유리 난간, 층마다 바닥 띠, 실외기 칸 */
  aptF:texH((g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);cells(g,w,h,4,4,(a,b,i,j,r)=>{g.fillStyle='#d9dcde';g.fillRect(5,16,a-10,b-36);glass(g,8,19,a-16,b-42,r);
    g.fillStyle='#f3f4f4';g.fillRect(a/2-2,19,4,b-42);g.fillRect(a*.27,19,2.5,b-42);g.fillRect(a*.74,19,2.5,b-42);g.fillRect(8,b*.36,a-16,2);
    g.fillStyle='rgba(205,228,240,.5)';g.fillRect(8,b-52,a-16,29);g.fillStyle='#eef1f2';g.fillRect(6,b-54,a-12,3);g.fillStyle='rgba(40,55,70,.4)';g.fillRect(8,b-51,a-16,1.5);for(let k=1;k<4;k++)g.fillRect(8+(a-16)*k/4,b-51,1,28);
    if(i%4===3){g.fillStyle='#c9cdd0';g.fillRect(a*.76,b-50,a*.24-8,27);g.fillStyle='rgba(0,0,0,.22)';for(let y=b-47;y<b-25;y+=4)g.fillRect(a*.76+2,y,a*.24-12,1.6);}
    slab(g,a,b);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(5,16,a-10,4);if(i%2){g.fillStyle='#dfe2e4';g.fillRect(a-7,0,7,b);g.fillStyle='rgba(0,0,0,.1)';g.fillRect(a-8,0,1.5,b);}});}),
  /* 격자무늬 벽: 흰 틀 안에 어두운 창 */
  aptGrid:texH((g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);cells(g,w,h,4,4,(a,b,i,j,r)=>{g.fillStyle='rgba(0,0,0,.12)';g.fillRect(9,12,a-16,b-22);g.fillStyle='#5f6368';g.fillRect(9,12,a-18,b-24);glass(g,14,17,a-28,b-56,r);
    g.fillStyle='#7b8085';g.fillRect(14,b-37,a-28,22);g.fillStyle='rgba(0,0,0,.25)';for(let k=0;k<5;k++)g.fillRect(14,b-34+k*4,a-28,1.3);g.fillStyle='#fff';g.fillRect(a/2-2,12,4,b-24);g.fillStyle='rgba(0,0,0,.1)';g.fillRect(a/2+2,12,1.5,b-24);
    g.fillStyle='rgba(0,0,0,.05)';g.fillRect(0,b-1.5,a,1.5);g.fillRect(a-1.5,0,1.5,b);});}),
  /* 바둑판무늬 벽: 창 옆에 회색 판이 한 칸씩 엇갈린다 */
  aptCheck:texH((g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);cells(g,w,h,4,4,(a,b,i,j,r)=>{const k=(i+j)%2,px=k?a*.6:6;g.fillStyle='#a3a6a9';g.fillRect(px,22,a*.4-6,b-48);g.fillStyle='rgba(0,0,0,.1)';g.fillRect(px,22+(b-48)/2,a*.4-6,1.5);g.fillRect(px,22,a*.4-6,2.5);
    g.fillStyle='#e3e6e8';g.fillRect((k?8:a*.42)-3,21,a*.5+6,b-46);glass(g,k?8:a*.42,24,a*.5,b-52,r);g.fillStyle='#f3f4f4';g.fillRect((k?8:a*.42)+a*.25-1.5,24,3,b-52);g.fillStyle='rgba(205,228,240,.45)';g.fillRect(k?8:a*.42,b-56,a*.5,28);g.fillStyle='#eef1f2';g.fillRect((k?8:a*.42)-2,b-58,a*.5+4,2.5);slab(g,a,b);});}),
  /* 45판: 정문 앞 파크릭스의 돌벽(로드뷰·모형 사진). 구멍처럼 뚫린 창: 좁은 창 둘, 넓은 창 하나가 번갈아 놓이고 창 밑에 짙은 난간 판이 있다 */
  aptP:texH((g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.045)';for(let y=0;y<h;y+=16)g.fillRect(0,y,w,1);for(let x=0;x<w;x+=32)g.fillRect(x,0,1,h);
    cells(g,w,h,4,4,(a,b,i,j,r)=>{for(const[x,k,lv]of i%2?[[8,102,0]]:[[16,28,1],[72,36,0]]){const y=20,H=b-44;g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x-3,y-4,k+6,H+7);g.fillStyle='#34373b';g.fillRect(x-1,y-1,k+2,H+2);
      if(lv){g.fillStyle='#565b60';g.fillRect(x+2,y+15,k-4,H-17);g.fillStyle='rgba(0,0,0,.3)';for(let q=y+18;q<y+H-3;q+=4)g.fillRect(x+2,q,k-4,1.4);g.fillStyle='#7c8288';g.fillRect(x+2,y+2,k-4,10);}
      else{glass(g,x+3,y+4,k-6,H-8,r);g.fillStyle='#34373b';g.fillRect(x+k/2-1.5,y,3,H);g.fillStyle='rgba(38,41,45,.42)';g.fillRect(x+3,y+H*.6,k-6,H*.4-3);g.fillStyle='#26292d';g.fillRect(x+1,y+H*.6-2,k-2,2.6);for(let q=x+6;q<x+k-4;q+=4.6)g.fillRect(q,y+H*.6,1.1,H*.4-3);}
      g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x-3,y+H+2,k+6,1.6);}});}),
  stW:tex(256,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let j=0;j<4;j++)for(let i=0;i<4;i++){const v=242+Math.floor(13*(((i*7+j*13)*37)%11)/11);g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(i*64,j*64,64,64);}g.fillStyle='rgba(0,0,0,.13)';for(let i=0;i<4;i++){g.fillRect(i*64,0,1.5,h);g.fillRect(0,i*64,w,1.5);}}),
  /* 뒷면: 작은 창과 창턱, 가스 배관 */
  aptB:texH((g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);cells(g,w,h,4,4,(a,b,i,j,r)=>{const s=i%2?.32:.55,x=a*(1-s)/2;g.fillStyle='#dfe2e4';g.fillRect(x-3,31,a*s+6,b-68);glass(g,x,34,a*s,b-74,r);g.fillStyle='#f1f2f2';g.fillRect(a/2-1.5,34,3,b-74);
    g.fillStyle='#e9ebec';g.fillRect(x-6,b-39,a*s+12,4);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(x-6,b-35,a*s+12,2.5);if(i%2){g.fillStyle='#c6cacd';g.fillRect(a-9,0,3,b);g.fillStyle='rgba(0,0,0,.12)';g.fillRect(a-6,0,1.5,b);}g.fillStyle='rgba(0,0,0,.07)';g.fillRect(0,b-2,a,2);});}),
  comm:texH((g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);cells(g,w,h,4,4,(a,b,i,j,r)=>{glass(g,5,26,a-10,b-58,r);g.fillStyle='#e9ebec';g.fillRect(a/2-2,26,4,b-58);g.fillStyle='rgba(0,0,0,.12)';g.fillRect(0,b-5,a,5);
    if((i+j)%3===0){g.fillStyle=['#c9503f','#3b74b5','#3f9160','#d59b32'][(i+2*j)%4];g.fillRect(9,b-28,a-18,19);g.fillStyle='rgba(255,255,255,.85)';for(let q=0;q<4;q++)g.fillRect(22+q*22,b-23,14,9);}});}),
  /* 38판 간판 판: 가로 8칸, 세로 4줄(32칸). 38판(7차)부터 가게 이름은 쓰지 않는다(data/overrides/shop-signs.json 의 use 가 false). 아래 글자 그리기는 use 를 true 로 되돌릴 때만 쓰인다.
     같은 이름을 바탕색 두 가지로 한 번씩 그린다. 글자 왼쪽의 작은 동그라미·네모는 꾸밈 */
  sign:tex(2048,256,(g,w,h)=>{const N=window.TOWN&&TOWN.fakeShops||[],BG=[['#c8473a','#fff'],['#2f6fb0','#fff'],['#f4f1e8','#2b3550'],['#3b8a5a','#fff'],['#e8b02c','#2a2418'],['#33404f','#ffe9a8'],['#f2f2ee','#b8352b'],['#d9683a','#fff'],['#6b4fa0','#fff'],['#2b9aa3','#fff'],['#fffdf5','#1f6f4a'],['#8a4a2f','#ffe9c8']],cw=w/8,ch=h/4;
    for(let i=0;i<32;i++){const x=(i%8)*cw,y=Math.floor(i/8)*ch,NL=N.length||16,nm=N.length?N[i%NL]:'',c=BG[(i*5+Math.floor(i/NL)*3)%BG.length];g.fillStyle=c[0];g.fillRect(x,y,cw,ch);g.fillStyle='rgba(0,0,0,.16)';g.fillRect(x,y+ch-5,cw,5);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x,y,cw,3);
      /* 38판(7차, 선생님 말씀): 실제와 다른 가게 이름은 헷갈리므로 쓰지 않는다. 이름이 없으면 글자 없는 색 판에 가는 안쪽 테두리만 그린다 */
      if(!N.length){g.save();g.globalAlpha=.3;g.strokeStyle=c[1];g.lineWidth=3;g.strokeRect(x+9.5,y+8.5,cw-19,ch-19);g.restore();continue;}
      g.fillStyle=c[1];const ic=i%3;if(ic===0){g.beginPath();g.arc(x+30,y+ch/2,13,0,7);g.fill();g.fillStyle=c[0];g.beginPath();g.arc(x+30,y+ch/2,6,0,7);g.fill();}else if(ic===1){g.fillRect(x+18,y+ch/2-13,24,26);g.fillStyle=c[0];g.fillRect(x+27,y+ch/2-13,6,26);}
      g.fillStyle=c[1];g.font='800 '+(nm.length>5?33:38)+'px "Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';g.textAlign='center';g.textBaseline='middle';const tx=ic===2?x+cw/2:x+cw/2+18;g.fillText(nm,tx,y+ch/2+1,ic===2?cw-28:cw-66);}}),
  shop:tex(1024,128,(g,w,h)=>{g.fillStyle='#e8e6e1';g.fillRect(0,0,w,h);cells(g,w,h,8,1,(a,b,i,j,r)=>{g.fillStyle=['#c8473a','#2f6fb0','#3b8a5a','#e0a02c','#6b4fa0','#33404f','#d9683a','#2b9aa3'][i];g.fillRect(3,6,a-6,34);g.fillStyle='rgba(255,255,255,.92)';for(let q=0;q<3+i%3;q++)g.fillRect(18+q*19,15,13,15);
    glass(g,5,44,a-10,b-52,.3+.5*r);g.fillStyle='rgba(255,226,160,.35)';g.fillRect(5,44,a-10,b-52);g.fillStyle='#50565c';g.fillRect(a*.62,44,3,b-52);g.fillRect(a*.93,44,3,b-52);});}),
  /* 33판: 유리벽(창틀 사이 유리 한 칸). 정밀 건물의 창과 유리 면에 쓴다 */
  glassw:tex(256,256,(g,w,h)=>{g.fillStyle='#343b42';g.fillRect(0,0,w,h);glass(g,7,7,w-14,h-14,.22);g.fillStyle='rgba(255,255,255,.05)';g.fillRect(7,7,w-14,(h-14)*.3);}),
  office:texH((g,w,h)=>{g.fillStyle='#dfe4e7';g.fillRect(0,0,w,h);cells(g,w,h,8,4,(a,b,i,j,r)=>{glass(g,2,4,a-4,b-34,r*.7);g.fillStyle='#bcc6cd';g.fillRect(0,b-28,a,24);});}),
  school:texH((g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);cells(g,w,h,4,4,(a,b,i,j,r)=>{g.fillStyle='#d9dcde';g.fillRect(2,21,a-4,b-62);glass(g,5,24,a-10,b-68,r);g.fillStyle='#e9ebec';g.fillRect(1,b-41,a-2,4);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(1,b-37,a-2,2.5);g.fillStyle='#f3f4f4';g.fillRect(5,24+(b-68)*.35,a-10,3);g.fillRect(a*.33,24,3,b-68);g.fillRect(a*.66,24,3,b-68);g.fillStyle='rgba(0,0,0,.1)';g.fillRect(0,b-4,a,4);
    if((i*3+j)%5===0){g.fillStyle=['#eab54a','#7fb27a','#e08a5b'][(i+j)%3];g.fillRect(5,b-42,a-10,30);}});}),
  mine:tex(512,512,(g,w,h)=>{g.fillStyle='#b3aea8';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=8)for(let x=0;x<w;x+=22){const r=rand(x,y);g.fillStyle=r>.6?'#aaa49d':r>.3?'#bdb8b1':'#b1aba4';g.fillRect(x+(y/8%2)*11,y,21,7);}
    cells(g,w,h,4,4,(a,b,i,j,r)=>{glass(g,8,22,a-16,b-62,r);g.fillStyle='#f4f4f2';g.fillRect(a*.33,22,4,b-62);g.fillRect(a*.66,22,4,b-62);g.strokeStyle='#e9e9e6';g.lineWidth=4;g.strokeRect(8,22,a-16,b-62);if((i+2*j)%4===1){g.fillStyle=['#e7b13e','#6fa971','#d97b4a','#5b93bd'][j];g.fillRect(a*.7,22,a*.3-10,b-62);}});}),
  /* 39.2판: 상가주택(1층 가게 + 위는 원룸·투룸) 위층 벽. 한 칸에 창 하나: 짙은 틀의 두 짝 창, 칸 몇은 좁은 창, 몇은 작은 검은 난간. 벽 색은 건물마다 곱한다.
     선생님이 주신 로드뷰 화면(2026년 6월 촬영분)의 모습을 따랐다. 창의 크기와 자리는 어림 */
  shh:texH((g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.055)';for(let y=0;y<h;y+=16)g.fillRect(0,y,w,1.5);for(let x=0;x<w;x+=32)g.fillRect(x,0,1.2,h);
    cells(g,w,h,4,4,(a,b,i,j,r)=>{const k=(i+j*3)%8,ww=a*(k%3!==1?.5:.3),x=(a-ww)/2+(k%2?a*.07:-a*.05),y0=b*.2,hh=b*(k===5?.3:.5);
      g.fillStyle='#3b4046';g.fillRect(x-4,y0-4,ww+8,hh+8);glass(g,x,y0,ww,hh,r);g.fillStyle='#3b4046';g.fillRect(x+ww/2-1.5,y0,3,hh);g.fillStyle='rgba(0,0,0,.22)';g.fillRect(x-6,y0+hh+4,ww+12,3);
      if(k%4===0||k===3){g.strokeStyle='#1f2226';g.lineWidth=2;const ry=y0+hh*.5,rh=hh*.5+6;g.strokeRect(x-6,ry,ww+12,rh);for(let q=x;q<x+ww+6;q+=7){g.beginPath();g.moveTo(q,ry);g.lineTo(q,ry+rh);g.stroke();}}
      g.fillStyle='rgba(0,0,0,.1)';g.fillRect(0,b-3,a,3);});}),
  house:texH((g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.05)';for(let y=0;y<h;y+=8)g.fillRect(0,y,w,1.5);cells(g,w,h,4,4,(a,b,i,j,r)=>{if((i+j)%4===3)return;const s=i%2?.36:.58,x=a*(1-s)/2;glass(g,x,34,a*s,b-72,r);g.strokeStyle='#f6f6f4';g.lineWidth=5;g.strokeRect(x,34,a*s,b-72);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x-4,b-36,a*s+8,4);});}),
  solar:tex(128,128,(g,w,h)=>{g.fillStyle='#39414b';g.fillRect(0,0,w,h);for(let j=0;j<2;j++)for(let i=0;i<2;i++){const q=g.createLinearGradient(0,j*64,64,j*64+64);q.addColorStop(0,'#3d5f95');q.addColorStop(1,'#24406e');g.fillStyle=q;g.fillRect(i*64+4,j*64+4,56,56);g.strokeStyle='rgba(190,210,235,.5)';g.lineWidth=1;for(let k=1;k<4;k++){g.beginPath();g.moveTo(i*64+4+k*14,j*64+4);g.lineTo(i*64+4+k*14,j*64+60);g.stroke();}g.beginPath();g.moveTo(i*64+4,j*64+32);g.lineTo(i*64+60,j*64+32);g.stroke();}}),
  indus:tex(256,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=16){g.fillStyle='rgba(0,0,0,.1)';g.fillRect(x,0,3,h);g.fillStyle='rgba(0,0,0,.04)';g.fillRect(x+3,0,5,h);}glass(g,24,34,86,34,.6);glass(g,146,34,86,34,.2);}),
  digit:tex(1024,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#fff';g.font='bold 118px sans-serif';g.textAlign='center';g.textBaseline='middle';for(let i=0;i<10;i++)g.fillText(i,i*102.4+51.2,68);},false),
  noise:tex(256,256,(g,w,h)=>{g.fillStyle='#eeeeee';g.fillRect(0,0,w,h);for(let i=0;i<7000;i++){const r=rand(i,1),v=204+Math.floor(51*rand(i,4));g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(rand(i,2)*w,rand(i,3)*h,1+r*3,1+r*3);}}),
  block:tex(128,128,(g,w,h)=>{g.fillStyle='#d9d9d9';g.fillRect(0,0,w,h);for(let y=0;y<8;y++)for(let x=-1;x<4;x++){const v=228+Math.floor(27*rand(x+9,y));g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x*32+(y%2)*16+1,y*16+1,30,14);}})
};}

/* ---------- 만들기 ---------- */
const ACC=['#5d7f9c','#a9745a','#7c8f6a','#8a7a9b','#4f6f8f','#b08a52','#6e8b8d','#99665f'],WHT=['#f3f1ec','#efece4','#f4f3f0','#ece9e2','#f0eeea','#f2ece0','#eef0f0','#f1ebe4'],STN=['#a39c92','#8f8a84','#b0a797','#97938f','#a89f98','#9a9184','#8c9093','#a5978c'];
const HOU=['#e9dfce','#c98f72','#d9d5cc','#b5745a','#efe9dd','#cfc2ae','#a9a49c','#e2cfae'],ROF=['#6d5a52','#59646e','#8a5246','#4f5559'],COM=['#ece8e0','#d8d3ca','#c9b9a6','#e3e5e6','#bfc5ca','#dcc8ae','#cfcac3','#e9e2d4'],IND=['#cfd6da','#b9c7d2','#d8d4c9','#a9bdb4'];
const GC={indus:'#b4b1a9',comm:'#bdb8ad',resi:'#73905a',farm:'#a59a5c',dirt:'#b09770',grass:'#5f8742',school:'#c6bb9f',park:'#547e3b',wood:'#40672f',parking:'#a3a5a6',plaza:'#dcd8cf',pave:'#c39a88',paveD:'#8b8e92',rubber:'#63bde6',rubberD:'#2f93d0',rubberR:'#b9604a',rubberG:'#2f9a72',turf:'#3f8f45',turfD:'#3f7038',teal:'#2e9a96',rubberK:'#565b61',sandD:'#b79a70',courtB:'#2f6fb5',rubberY:'#e3b23a',rubberO:'#d9743f',clay:'#b86a45',chip:'#7d6350',rubberM:'#8a3a36',sand:'#e6d2b8',deck:'#8a5c4a',marsh:'#71876a',isle:'#a89c70',rubber2:'#5fb7a2',play:'#dd9b74',asph:'#6a6d72',tar:'#6b6b6a',rubberV:'#8a82a3',cream:'#e3d6bf',tan:'#c4a47e',stepA:'#d9d7d0',stepB:'#8d9194',lawn:'#8fae45',pitch:'#c78f62',water:'#2f7fa8'};

function build(scene,ani,onStep){
  maxAni=ani;const X=textures(),mats={},chunks=[];LMAPI.scene=scene;
  const lam=(m,o={})=>new T.MeshLambertMaterial(Object.assign({map:m||null,vertexColors:true},o));
  for(const k of['glassw','aptF','aptB','aptGrid','aptCheck','aptP','comm','shop','office','school','mine','house','shh','indus','solar'])mats[k]=window.Gfx&&k!=='solar'?Gfx.glassy(lam(X[k])):lam(X[k]);mats.plain=lam(null);mats.plainN=mats.plain;mats.stW=lam(X.stW);
  /* 37판: 벽 바로 앞(3~16cm)에 덧댄 색칠 판은 멀리서 벽과 깊이가 겹쳐 깜빡였다. 덧댄 판만 따로 모아 깊이를 조금 앞으로 당겨 그린다(겹쳐 덧댄 판은 단계별로 더) */
  for(let i=1;i<=4;i++)mats['plainO'+i]=lam(null,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3*i});mats.solar.polygonOffset=true;mats.solar.polygonOffsetFactor=-1;mats.solar.polygonOffsetUnits=-3;mats.shopN=mats.shop;mats.signN=lam(X.sign);
  mats.digit=new T.MeshBasicMaterial({map:X.digit,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  /* 바닥은 겹치는 순서대로 깊이 없이 칠한다: 번쩍거림이 생기지 않는다 */
  /* 40판: 보이지 않을 바닥은 칠하지 않는다(그림은 그대로). 전에는 맨 아래 풀밭 → 지형 → 물가 → 길 → 차선을 모두 칠하고 그 위에 건물을 덮어서, 교문 앞에서는 한 장 그리는 시간의 절반 넘게가 바닥 칠하기였다.
     이제 1) 땅의 깊이만 먼저 적고(-50) 2) 길·물 같은 위층을 칠하며 칠한 자리를 표시하고(스텐실 2) 3) 지형은 표시가 없는 자리만 칠하며 표시하고(4) 4) 맨 아래 풀밭은 아무 표시도 없는 자리만 칠한다.
     건물 그늘(fShade)은 1번 표시를 따로 쓴다 */
  const SUB=200,SO={depth:-50,area:-36.7,base:-36.6,wall:-60};
  const FL={depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,stencilWrite:true,stencilRef:2,stencilWriteMask:2,stencilZPass:T.ReplaceStencilOp};
  const fl=(m,o={})=>{const q=new T.MeshLambertMaterial(Object.assign({map:m,vertexColors:true},FL,o));q.userData.floor=true;return q;};
  const fNoise=fl(X.noise),fBlock=fl(X.block),fPlain=fl(null),GX=window.Gfx,pt=(n,rep)=>GX&&GX.tex(n,rep);
  /* 사진 재질(있을 때): 풀·숲 바닥·모래·포장을 한 재료에서 골라 쓰고, 찻길과 인도는 따로 */
  const fGround=pt('grass')?GX.ground(fl(pt('grass')),[pt('forest'),pt('sand'),pt('pavers')]):fNoise,fRoad=pt('asphalt')?GX.ground(fl(pt('asphalt',1.6))):fNoise,fPave=pt('pavers')?GX.ground(fl(pt('pavers',2.4))):fBlock;
  const CLS={wood:191,farm:128,dirt:128,sandD:128,school:128,sand:128,isle:128,play:128,pitch:128,indus:64,comm:64,parking:64,plaza:64,pave:64,paveD:64,rubber:20,rubberD:20,rubberR:20,rubber2:20,rubberG:20,turf:20,turfD:20,teal:20,rubberK:20,courtB:20,rubberY:20,rubberO:20,rubberM:20,clay:128,chip:191,deck:64,asph:64,tar:20,rubberV:20,cream:64,tan:64,stepA:64,stepB:64},K=(c,k)=>[c[0],c[1],c[2],CLS[k]||255];
  const fArea=pt('grass')?GX.ground(fl(pt('grass'),{stencilRef:4,stencilWriteMask:4,stencilFuncMask:2,stencilFunc:T.EqualStencilFunc}),[pt('forest'),pt('sand'),pt('pavers')]):fl(X.noise,{stencilRef:4,stencilWriteMask:4,stencilFuncMask:2,stencilFunc:T.EqualStencilFunc});
  const fShade=new T.MeshBasicMaterial({color:0xaab4c0,blending:T.MultiplyBlending,fog:false,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,side:T.DoubleSide,stencilWrite:true,stencilRef:1,stencilWriteMask:1,stencilFuncMask:1,stencilFunc:T.NotEqualStencilFunc,stencilZPass:T.ReplaceStencilOp});fShade.userData.floor=true;
  for(const k in mats){const m=mats[k];if(m.map&&!m.transparent&&!m.polygonOffset&&k!=='signN')m.userData.wall=true;}      /* 40판: 그림 붙은 큰 벽은 바닥보다 먼저 그린다(벽에 가려질 바닥을 칠하지 않는다). 땅에서 볼 때만: 바닥은 깊이를 조금 앞으로 당겨 칠하므로, 하늘에서 1km 넘게 먼 건물의 맨 아래를 두세 화소 덮었다 */
  const cells=new Map(),walls=[];let wallHi=null,seams=null;
  const add=(m,o,far)=>{if(!m)return;m.renderOrder=o;m.receiveShadow=true;if(o>=0)m.castShadow=true;if(m.material.userData.wall)walls.push(m);scene.add(m);if(far)chunks.push({m,far,c:m.geometry.boundingSphere});if(m.userData.lod){for(const c of m.userData.lod.ch){let q=cells.get(c.sk);if(!q){const i=Math.round(c.sk/4096),j=c.sk-i*4096;cells.set(c.sk,q={x:i*SUB,z:j*SUB,parts:[],near:false,done:0});}q.parts.push({m,c});}}if(m.userData.depthMat)depthTwin(m);return m;};
  /* 깊이만 적는 짝(맨 아래 풀밭): 같은 모양을 함께 쓴다 */
  const depthTwin=m=>{const z=new T.Mesh(m.geometry,m.userData.depthMat);z.matrixAutoUpdate=false;z.renderOrder=SO.depth;m.userData.tw=z;scene.add(z);return z;};
  /* 작은 칸의 자세한 모양을 켜고 끈다. 켠 칸은 큰 칸의 성긴 모양에서 뺀다 */
  const lodIndex=m=>{const l=m.userData.lod,on=new Set();for(const c of l.ch)if(c.near)on.add(c.k);const a=m.geometry.index,A=a.array,F=l.full,R=l.runs;let n=0;for(let k=0,i=0;k<R.length;k+=2){const e=i+R[k+1];if(!on.has(R[k])){A.set(F.subarray(i,e),n);n+=e-i;}i=e;}a.needsUpdate=true;m.geometry.setDrawRange(0,n);};
  const lodShow=(m,c,v)=>{c.near=v;if(c.m){c.m.visible=v;if(c.m.userData.tw)c.m.userData.tw.visible=v;}if(v&&!c.m){const q=c.m=new T.Mesh(c.hi,m.material);q.matrixAutoUpdate=false;q.renderOrder=m.renderOrder+.001;q.receiveShadow=m.receiveShadow;q.userData.part=m;scene.add(q);if(m.userData.depthMat){q.userData.depthMat=m.userData.depthMat;depthTwin(q);}}};
  const lodDrop=c=>{if(c.m){scene.remove(c.m);if(c.m.userData.tw)scene.remove(c.m.userData.tw);c.m=null;}if(c.hi){c.hi.dispose();c.hi=null;}};
  {const g=new Geo(),r=7500;g.flat([[-r,-r,r,-r,r,r,-r,r]],0,C('#6b8a52'),.25);const o={polygonOffsetFactor:-.5,polygonOffsetUnits:-1,stencilRef:0,stencilFuncMask:6,stencilFunc:T.EqualStencilFunc,stencilZPass:T.KeepStencilOp},mz=new T.MeshBasicMaterial({colorWrite:false}),mzd=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
    for(const m of g.tiles(pt('grass')?GX.ground(fl(pt('grass'),o)):fl(X.noise,o),TILE,SUB)){m.userData.depthMat=mz;add(m,SO.base);}
    /* 자세한 칸과 성긴 칸이 맞닿는 줄에서는 두 모양의 높이가 달라 틈으로 하늘이 비친다. 그 줄에만 두 높이 사이를 막는 띠를 세운다(칸이 바뀔 때만 다시 만든다) */
    const o2=Object.assign({},o,{side:T.DoubleSide}),mb=pt('grass')?GX.ground(fl(pt('grass'),o2)):fl(X.noise,o2),col=C('#6b8a52'),L20=(a,b,t)=>a+(b-a)*t;let zip=null;
    seams=()=>{if(zip){scene.remove(zip.userData.tw);scene.remove(zip);zip.geometry.dispose();zip=null;}const q=new Geo();q.base=0;const key=(i,j)=>i*4096+j;
      for(const[k,c]of cells){if(!c.near)continue;const i=Math.round(c.x/SUB),j=Math.round(c.z/SUB);
        for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const e=cells.get(key(i+di,j+dj));if(e&&e.near)continue;const x0=c.x+(di===1?SUB:0),z0=c.z+(dj===1?SUB:0),ux=dj?1:0,uz=di?1:0;let ph=0,pl=0;
          for(let t=0;t<=SUB;t+=5){const h=hillG(x0+ux*t,z0+uz*t),b=Math.floor(t/20)*20,f=(t-b)/20,l=f?L20(hillG(x0+ux*b,z0+uz*b),hillG(x0+ux*(b+20),z0+uz*(b+20)),f):h;
            if(t&&(Math.abs(h-l)>.02||Math.abs(ph-pl)>.02)){const ax=x0+ux*(t-5),az=z0+uz*(t-5),bx=x0+ux*t,bz=z0+uz*t,v=q.v(ax,Math.min(ph,pl)-.05,az,0,1,0,ax*.25,az*.25,col);q.v(bx,Math.min(h,l)-.05,bz,0,1,0,bx*.25,bz*.25,col);q.v(bx,Math.max(h,l),bz,0,1,0,bx*.25,bz*.25,col);q.v(ax,Math.max(ph,pl),az,0,1,0,ax*.25,az*.25,col);q.i.push(v,v+1,v+2,v,v+2,v+3);}ph=h;pl=l;}}}
      if(!q.i.length)return;zip=q.mesh(mb,true);zip.renderOrder=SO.base;zip.receiveShadow=true;zip.userData.depthMat=mzd;scene.add(zip);depthTwin(zip);};}
  {const g=new Geo();for(const a of areas)g.flat(a.g,0,K(C(GC[a.k]),a.k),.25);for(const m of g.tiles(fArea,TILE,SUB))add(m,SO.area);}
  /* 물: 잔물결이 움직이고 햇빛이 반짝인다 */
  const wU={value:0},wMat=new T.MeshBasicMaterial(Object.assign({vertexColors:true},FL));wMat.userData.floor=true;scene.userData.waterMat=wMat;scene.userData.waterU=wU;
  /* 물: 크기가 다른 잔물결 세 겹이 물길을 따라 흐른다. 가장자리는 얕아 바닥 자갈색이 비치고 가운데로 갈수록 짙은 청록이 된다.
     비스듬히 볼수록 하늘이 비치고, 높은 화질에서는 가까운 물길에 둘레의 나무와 건물도 비친다(gfx.js의 수면 반사) */
  wMat.onBeforeCompile=h=>{const U=h.uniforms,R=GX&&GX.refU;U.uT=wU;U.uEnv={value:scene.userData.env||null};U.uSun={value:scene.userData.sunDir||new T.Vector3(0,1,0)};U.uSunC={value:scene.userData.sunCol||new T.Color(1,1,1)};U.uLit={value:scene.userData.litCol||new T.Color(1,1,1)};U.uEnvI={value:1};U.tN={value:GX?GX.waterN():null};
    U.tRef=R?R.tRef:{value:null};U.uRefM=R?R.uRefM:{value:new T.Matrix4()};U.uRefOn=R?R.uRefOn:{value:0};U.uPlaneY=R?R.uPlaneY:{value:0};
    h.vertexShader=h.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    h.fragmentShader=h.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;uniform float uT,uEnvI,uRefOn,uPlaneY;uniform sampler2D uEnv,tN,tRef;uniform vec3 uSun,uSunC,uLit;uniform mat4 uRefM;').replace('#include <color_fragment>',`
      float e=smoothstep(0.,1.,vColor.a);vec2 p=vWp.xz,fd=vec2(-.25,.97);float dC=distance(cameraPosition,vWp);
      vec2 n1=texture2D(tN,p*.043+fd*uT*.011).xy*2.-1.,n2=texture2D(tN,p*.127+vec2(.31,.17)+fd*uT*.027+vec2(uT*.004,0.)).xy*2.-1.,n3=texture2D(tN,p*.39+vec2(.7,.2)+fd*uT*.05-vec2(0.,uT*.012)).xy*2.-1.;
      vec2 sl=(n1*.5+n2*.34+n3*.2)*(.1+.2*e)/(1.+dC*.012);
      vec3 wn=normalize(vec3(sl.x,1.,sl.y)),V=normalize(cameraPosition-vWp),Rf=reflect(-V,wn);Rf.y=abs(Rf.y);
      float cv=max(dot(V,wn),0.),fr=min(.02+.98*pow(1.-cv,5.),.85);
      vec3 bed=vec3(.33,.31,.24),deep=mix(vec3(.05,.2,.19),vec3(.015,.1,.115),cv),base=mix(mix(bed,vec3(.1,.27,.24),.55),deep,e)*uLit;
      vec3 sky=texture2D(uEnv,vec2(atan(Rf.z,Rf.x)*.15915494+.5,asin(clamp(Rf.y,-1.,1.))*.31830989+.5)).rgb*uEnvI;
      if(uRefOn>.5){vec4 pc=uRefM*vec4(vWp.x,uPlaneY,vWp.z,1.);vec2 ru=pc.xy/pc.w+sl*.22;float rw=(1.-smoothstep(.5,1.3,abs(vWp.y-uPlaneY)))*step(0.,pc.w)*smoothstep(0.,.04,min(min(ru.x,1.-ru.x),min(ru.y,1.-ru.y)));sky=mix(sky,texture2D(tRef,clamp(ru,.001,.999)).rgb,rw);}
      float sd=max(dot(Rf,normalize(uSun)),0.);
      diffuseColor.rgb=mix(base,sky*.9,fr*(.55+.45*e))+uSunC*(pow(sd,420.)*1.6+pow(sd,48.)*.09)*e;`);};
  {const g=new Geo();for(const a of areas)if(a.k==='water')g.flat(a.g,0,[255,255,255],.25);for(const m of g.tiles(wMat,TILE,SUB))add(m,-48.96);}
  {const g=new Geo();for(const a of areas)if(a.k==='marsh'||a.k==='isle')g.flat(a.g,0,K(C(GC[a.k]),a.k),.25);for(const m of g.tiles(fGround,TILE,SUB))add(m,-48.93);}
  const ck=(x,z)=>Math.floor((x+6000)/CH)*100+Math.floor((z+6000)/CH),sets={};
  /* 38판(3차): 다리(SPANS) 위의 길 바닥은 이름 뒤에 '@b' 를 붙인 묶음에 따로 모아, 땅이 아니라 다리 바닥 높이에 깐다(SPN 이 켜져 있는 동안) */
  let SPN=0;const SPL={curb:1,side:1,sidec:1,foot:1,road:1,redp:1,medc:1,medg:1,medl:1,mark:1};
  const spanEnd=(x,z)=>{for(const F of FLYS)if(!F.q.st)for(const s of[0,F.len]){const p=F.P(s,0);if(Math.hypot(p[0]-x,p[1]-z)<F.q.hw)return true;}if(!SPB||x<SPB[0]||x>SPB[2]||z<SPB[1]||z>SPB[3])return false;for(const S of SPANS){const p=S.r.p,m=p.length;if(Math.hypot(p[0]-x,p[1]-z)<2.5||Math.hypot(p[m-2]-x,p[m-1]-z)<2.5)return true;}return false;};
  const spanP=p=>{if(!SPANS.length)return 0;const m=p.length>>1;for(let i=0;i<m;i++)if(!inSpan(p[i*2],p[i*2+1],1.2))return 0;return 1;};
  const G=(n0,x,z)=>{const n=SPN&&SPL[n0]?n0+'@b':n0,s=sets[n]||(sets[n]=new Map()),k=ck(x,z);let g=s.get(k);if(!g)s.set(k,g=new Geo());return g;};
  /* 길 */
  const ribbon=(n,p,w,col,us,cap)=>{const m=p.length/2;if(m<2)return;const nx=[],nz=[];
    for(let i=0;i<m-1;i++){const a=p[i*2+2]-p[i*2],b=p[i*2+3]-p[i*2+1],l=Math.hypot(a,b)||1;nx.push(-b/l);nz.push(a/l);}
    const off=i=>{if(i===0)return[nx[0],nz[0]];if(i===m-1)return[nx[m-2],nz[m-2]];let a=nx[i-1]+nx[i],b=nz[i-1]+nz[i],l=Math.hypot(a,b)||1;a/=l;b/=l;const c=Math.max(.5,a*nx[i]+b*nz[i]);return[a/c,b/c];};
    let o0=off(0);for(let i=0;i<m-1;i++){const o1=off(i+1),x=p[i*2],z=p[i*2+1],X1=p[i*2+2],Z1=p[i*2+3],g=G(n,x,z),h=w/2,q=[[x+o0[0]*h,z+o0[1]*h],[x-o0[0]*h,z-o0[1]*h],[X1-o1[0]*h,Z1-o1[1]*h],[X1+o1[0]*h,Z1+o1[1]*h]];
      const k=g.p.length/3;for(const a of q)g.v(a[0],0,a[1],0,1,0,a[0]*us,a[1]*us,col);g.i.push(k,k+2,k+1,k,k+3,k+2);o0=o1;}
    if(cap)for(const e of[0,m-1]){const x=p[e*2],z=p[e*2+1];if(!SPN&&spanEnd(x,z))continue;const g=G(n,x,z),k=g.v(x,0,z,0,1,0,x*us,z*us,col);for(let a=0;a<10;a++){const t=a*Math.PI/5,u=x+Math.cos(t)*w/2,v=z+Math.sin(t)*w/2;g.v(u,0,v,0,1,0,u*us,v*us,col);}for(let a=0;a<10;a++)g.i.push(k,k+1+(a+1)%10,k+1+a);}};
  /* 물길 띠: 가로로 네 줄(가장자리 0, 안쪽 255)을 두어 셰이더가 얕은 가장자리를 알게 한다 */
  const wribbon=(p,w)=>{const m=p.length/2;if(m<2)return;const nx=[],nz=[];for(let i=0;i<m-1;i++){const a=p[i*2+2]-p[i*2],b=p[i*2+3]-p[i*2+1],l=Math.hypot(a,b)||1;nx.push(-b/l);nz.push(a/l);}
    const off=i=>{if(i===0)return[nx[0],nz[0]];if(i===m-1)return[nx[m-2],nz[m-2]];let a=nx[i-1]+nx[i],b=nz[i-1]+nz[i],l=Math.hypot(a,b)||1;a/=l;b/=l;const c=Math.max(.5,a*nx[i]+b*nz[i]);return[a/c,b/c];};
    const F=[1,.45,-.45,-1],A=[0,255,255,0],h=w/2;let o0=off(0);for(let i=0;i<m-1;i++){const o1=off(i+1),x=p[i*2],z=p[i*2+1],X1=p[i*2+2],Z1=p[i*2+3],g=G('wline',x,z),k=g.p.length/3;
      for(let c=0;c<4;c++)g.v(x+o0[0]*h*F[c],0,z+o0[1]*h*F[c],0,1,0,0,0,[255,255,255,A[c]]);for(let c=0;c<4;c++)g.v(X1+o1[0]*h*F[c],0,Z1+o1[1]*h*F[c],0,1,0,0,0,[255,255,255,A[c]]);
      for(let c=0;c<3;c++)g.i.push(k+c,k+4+c,k+c+1,k+c+1,k+4+c,k+5+c);o0=o1;}
    for(const e of[0,m-1]){const x=p[e*2],z=p[e*2+1],g=G('wline',x,z),k=g.v(x,0,z,0,1,0,0,0,[255,255,255,255]);for(let a=0;a<10;a++){const t=a*Math.PI/5;g.v(x+Math.cos(t)*h,0,z+Math.sin(t)*h,0,1,0,0,0,[255,255,255,0]);}for(let a=0;a<10;a++)g.i.push(k,k+1+(a+1)%10,k+1+a);}};
  const cw=C('#f6f6f2'),cyl=C('#f0bd3a');
  const cs=C('#d8cfc4'),cs0=cs,ca=C('#70747a'),cb=C('#7c7f83'),cf=C('#dcc9b4'),cy=C('#c98771'),cp=C('#c8b48a'),cu=C('#efece6');
  /* 길 옆으로 치우친 띠(oa~ob, +가 길 방향의 오른쪽)와 둥근 마개 */
  const band=(n,p,oa,ob,col,us)=>{const m=p.length/2;if(m<2||ob-oa<.05)return;const nx=[],nz=[];
    for(let i=0;i<m-1;i++){const a=p[i*2+2]-p[i*2],b=p[i*2+3]-p[i*2+1],l=Math.hypot(a,b)||1;nx.push(-b/l);nz.push(a/l);}
    const off=i=>{if(i===0)return[nx[0],nz[0]];if(i===m-1)return[nx[m-2],nz[m-2]];let a=nx[i-1]+nx[i],b=nz[i-1]+nz[i],l=Math.hypot(a,b)||1;a/=l;b/=l;const c=Math.max(.5,a*nx[i]+b*nz[i]);return[a/c,b/c];};
    let o0=off(0);for(let i=0;i<m-1;i++){const o1=off(i+1),x=p[i*2],z=p[i*2+1],X1=p[i*2+2],Z1=p[i*2+3],g=G(n,x,z),q=[[x+o0[0]*ob,z+o0[1]*ob],[x+o0[0]*oa,z+o0[1]*oa],[X1+o1[0]*oa,Z1+o1[1]*oa],[X1+o1[0]*ob,Z1+o1[1]*ob]];
      const k=g.p.length/3;for(const a of q)g.v(a[0],0,a[1],0,1,0,a[0]*us,a[1]*us,col);g.i.push(k,k+2,k+1,k,k+3,k+2);o0=o1;}};
  const disc=(n,x,z,rad,col,us)=>{if(!SPN&&SPL[n]&&spanEnd(x,z))return;const g=G(n,x,z),k=g.v(x,0,z,0,1,0,x*us,z*us,col);for(let a=0;a<10;a++){const t=a*Math.PI/5,u=x+Math.cos(t)*rad,v=z+Math.sin(t)*rad;g.v(u,0,v,0,1,0,u*us,v*us,col);}for(let a=0;a<10;a++)g.i.push(k,k+1+(a+1)%10,k+1+a);};
  /* 인도: 길마다 왼쪽과 오른쪽 폭이 다를 수 있다. 마주 보는 큰길 사이(중앙분리대 쪽)에는 인도를 두지 않고 아스팔트로 메운다 */
  const cbk=C('#b98f7c'),cbg=C('#c6c5c0');
  /* 38판(4차): 어떤 자리가 찻길 인도에 붙어 있는지(sideLook). 붙어 있으면 그 인도의 포장(묶음 이름, 색, 무늬 크기)을 가리키는 열쇠를 돌려준다 */
  const SLK={sg:['side',cs0,.5],sb:['side',cbk,.5],sw:['side',cbg,.5],sd:['road',C('#8b8e93'),.4]},SLG=new Map(),slk=(x,z)=>Math.floor(x/24)+','+Math.floor(z/24);
  for(const R of roads){if(!R.side||R.k>3)continue;const p=R.p;for(let i=0;i+3<p.length;i+=2){const l=Math.hypot(p[i+2]-p[i],p[i+3]-p[i+1]),n=Math.max(1,Math.ceil(l/12)),seen=new Set();
    for(let k=0;k<=n;k++){const x=p[i]+(p[i+2]-p[i])*k/n,z=p[i+1]+(p[i+3]-p[i+1])*k/n;for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){const key=slk(x+dx*24,z+dz*24);if(seen.has(key))continue;seen.add(key);(SLG.get(key)||SLG.set(key,[]).get(key)).push([p[i],p[i+1],p[i+2],p[i+3],R]);}}}}
  const sideLook=(x,z,pw)=>{const L=SLG.get(slk(x,z));if(!L)return null;let best=null,bd=1e9,bx=0,bz=0;
    for(const q of L){const ax=q[0],az=q[1],dx=q[2]-ax,dz=q[3]-az,l2=dx*dx+dz*dz;if(!l2)continue;const t=((x-ax)*dx+(z-az)*dz)/l2;if(t<-.02||t>1.02)continue;const px=ax+dx*t,pz=az+dz*t,d=Math.hypot(x-px,z-pz);if(d<bd){bd=d;best=q;bx=px;bz=pz;}}
    if(!best)return null;const R=best[4],h=R.w/2,right=((x-best[0])*-(best[3]-best[1])+(z-best[1])*(best[2]-best[0]))>0,s=right?(R.fl&16?0:R.sr):(R.fl&8?0:R.sl);
    if(!(s>0)||bd<h-.2||bd>h+s+pw/2+1.6)return null;
    return{k:(right?R.fl&128:R.fl&64)?'sd':R.br&&Math.hypot(R.p[0],R.p[1])<900?'sw':R.fl&32?'sb':'sg',g:bd-pw/2-(h+s),x:bx,z:bz};};
  /* 38판(7차, 선생님 화면 '바닥이 이상한 곳'): 큰길 가운데(중앙분리대 자리)를 건너지르는 짧은 연결 찻길 찾기.
     이름이 없고, 다리가 아니고, 한쪽이 중앙분리대 쪽이며, 45m보다 짧고, 양 끝이 모두 더 긴 찻길의 찻길 폭 안에 놓였고, 그 찻길을 가로지르는 방향인 길이다.
     이런 길에는 실제로 인도가 없는데 전에는 밝은 인도 띠를 그려서, 큰길의 벽돌 인도 위에 밝은 쐐기 조각이 겹쳐 보였다. 인도 띠를 그리지 않는다 */
  const rlen=R=>{if(R._L===undefined){let L=0;for(let i=0;i+3<R.p.length;i+=2)L+=Math.hypot(R.p[i+2]-R.p[i],R.p[i+3]-R.p[i+1]);R._L=L;}return R._L;};      /* 길의 길이(이때는 아직 r.len 이 없다) */
  const onCar=(x,z,r)=>{const L=SLG.get(slk(x,z));if(L)for(const q of L){const R=q[4];if(R===r)continue;const ax=q[0],az=q[1],dx=q[2]-ax,dz=q[3]-az,l2=dx*dx+dz*dz;if(!l2)continue;const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2));
      if(Math.hypot(x-ax-dx*t,z-az-dz*t)<R.w/2+.5&&rlen(R)>rlen(r)){const l=Math.sqrt(l2);return[dx/l,dz/l];}}return null;};
  /* 양 끝에서 그 큰길과 엇갈리게(곧게 이어지지 않고 가로질러) 놓인 길만 고른다. 큰길을 따라 곧게 이어지는 짧은 토막(다리 위 찻길 따위)은 인도가 있는 진짜 찻길이라 뺀다 */
  const isLink=r=>{if(!(r.fl&24)||r.name||r.br||r.k>3||rlen(r)>=45)return false;const n=r.p.length,cx=r.p[n-2]-r.p[0],cz=r.p[n-1]-r.p[1],cl=Math.hypot(cx,cz)||1,A=onCar(r.p[0],r.p[1],r),B=onCar(r.p[n-2],r.p[n-1],r);
    return!!A&&!!B&&Math.abs(A[0]*cx+A[1]*cz)/cl<.5&&Math.abs(B[0]*cx+B[1]*cz)/cl<.5;};
  /* 인도에 붙은 길 한 줄을 그린다. 꼭짓점마다 인도 쪽 가장자리를 인도 끝까지 넓혀서, 인도의 흰 테두리와 풀이 사이 틈으로 드러나지 않게 한다(선생님 화면의 '풀밭 위 흰 줄') */
  const vrib=(n,P,w,col,us)=>{const m=P.length;if(m<2)return;const nx=[],nz=[];
    for(let i=0;i<m-1;i++){const a=P[i+1][0]-P[i][0],b=P[i+1][1]-P[i][1],l=Math.hypot(a,b)||1;nx.push(-b/l);nz.push(a/l);}
    const off=i=>{if(i===0)return[nx[0],nz[0]];if(i===m-1)return[nx[m-2],nz[m-2]];let a=nx[i-1]+nx[i],b=nz[i-1]+nz[i],l=Math.hypot(a,b)||1;a/=l;b/=l;const c=Math.max(.5,a*nx[i]+b*nz[i]);return[a/c,b/c];};
    const E=[];for(let i=0;i<m;i++){const o=off(i),x=P[i][0],z=P[i][1],S=sideLook(x,z,w);let a=-w/2,b=w/2;
      if(S&&S.g>-.4){const e=S.g+.12;if((S.x-x)*o[0]+(S.z-z)*o[1]>0)b+=e;else a-=e;}E.push([x+o[0]*b,z+o[1]*b,x+o[0]*a,z+o[1]*a]);}
    for(let i=0;i<m-1;i++){const A=E[i],B=E[i+1],g=G(n,P[i][0],P[i][1]),k=g.p.length/3;
      for(const q of[[A[0],A[1]],[A[2],A[3]],[B[2],B[3]],[B[0],B[1]]])g.v(q[0],0,q[1],0,1,0,q[0]*us,q[1]*us,col);g.i.push(k,k+2,k+1,k,k+3,k+2);}};
  /* 40판(선생님 말씀 "신리천 공원에는 양방향 자전거도로(일반 도로처럼 보이는 곳)과 그 옆에 주황색의 산책로길이 기본 구조야"): 길의 모습(roads.json ways 의 look)을 따로 정한 산책길.
     fl 4096 ochre = 황토색 산책로, 8192 bike2 = 회색 두 줄과 그 사이 풀 띠의 양방향 자전거길, 둘 다 켜지면 bike1 = 가운데 노란 점선이 있는 한 줄 자전거길.
     포장 조각(D.pave 의 세 번째 값이 1)이 덮는 자리에서는 끊어서, 길과 길이 만나는 밝은 돌 포장이 위에 보이게 한다 */
  const PCUT=(D.pave||[]).filter(q=>q[2]).map(q=>q[1].map(v=>v/10)),inCut=(x,z)=>{for(const P of PCUT)if(inRing(P,x,z))return true;return false;};
  /* 바닥의 흰 자전거 그림(바퀴 둘과 몸틀)과 그 앞의 화살표. (ux,uz) 는 가는 방향 */
  const bikeMark=(x,z,ux,uz,c,arrow=true)=>{const at=(a,f)=>[x-uz*a+ux*f,z+ux*a+uz*f],ln=(a,f,b,g,w=.07)=>ribbon('mark',[...at(a,f),...at(b,g)],w,c,1,false);
    for(const s of[-1,1]){const q=[];for(let i=0;i<=10;i++){const t=i*Math.PI/5;q.push(...at(s*.46+Math.cos(t)*.27,Math.sin(t)*.42));}ribbon('mark',q,.07,c,1,false);}
    ln(-.46,0,-.2,.55);ln(-.2,.55,.28,.62);ln(-.2,.55,0,0);ln(0,0,.28,.62);ln(-.46,0,0,0);ln(.46,0,.24,.86);ln(.24,.86,.42,.86);ln(-.3,.7,-.08,.7,.09);
    if(arrow){ln(0,1.7,0,2.5,.16);const g=G('mark',x,z),A=[at(0,3.2),at(.34,2.45),at(-.34,2.45)],k0=g.p.length/3;for(const p of A)g.v(p[0],0,p[1],0,1,0,p[0],p[1],c);const cr=(A[1][0]-A[0][0])*(A[2][1]-A[0][1])-(A[1][1]-A[0][1])*(A[2][0]-A[0][0]);if(cr>0)g.i.push(k0,k0+2,k0+1);else g.i.push(k0,k0+1,k0+2);}};
  const PCUT2=(D.pave||[]).filter(q=>q[2]===2).map(q=>q[1].map(v=>v/10)),inCut2=(x,z)=>{for(const P of PCUT2)if(inRing(P,x,z))return true;return false;};      /* 40.1판: 값이 2 면 보통 보행길도 이 조각 안에서 끊는다 */
  const lookPath=r=>{const gy=C('#7b7e83'),oc=C('#dba06c'),wl=C('#eceae2'),yl=C('#e8c04a'),h=r.w/2,k=r.fl&12288,run=[],out=[];let q=[];
    const p=r.p;for(let i=0;i+3<p.length;i+=2){const a=p[i],b=p[i+1],l=Math.hypot(p[i+2]-a,p[i+3]-b),n=PCUT.length&&Math.hypot(a,b)<4000?Math.max(1,Math.ceil(l/.5)):1;for(let j=0;j<=n;j++){if(j===0&&i>0)continue;const x=a+(p[i+2]-a)*j/n,z=b+(p[i+3]-b)*j/n,c=inCut(x,z);if(c){if(q.length>2)run.push(q);q=[];}else q.push(x,z);}}
    if(q.length>2)run.push(q);
    for(const u of run){const v=[u[0],u[1]];for(let i=2;i+3<u.length;i+=2){const ax=u[i]-v[v.length-2],az=u[i+1]-v[v.length-1],bx=u[i+2]-u[i],bz=u[i+3]-u[i+1];if(Math.abs(ax*bz-az*bx)>1e-4*(Math.hypot(ax,az)*Math.hypot(bx,bz)+1e-9)||Math.hypot(ax,az)>24)v.push(u[i],u[i+1]);}v.push(u[u.length-2],u[u.length-1]);out.push(v);}
    for(const v of out){if(k===4096){ribbon('road',v,r.w,oc,.4,false);continue;}
      if(k===8192){const mg=r.w>7?.8:.55;for(const s of[-1,1]){band('road',v,s<0?-h:mg,s<0?-mg:h,gy,.4);band('mark',v,s*(h-.1)-.07,s*(h-.1)+.07,wl,1);band('mark',v,s*(mg+.11)-.07,s*(mg+.11)+.07,wl,1);}
        /* 40.1판(선생님 말씀 "자전거 도로로 양쪽 방향으로 되어 있는거야" + 로드뷰·밤 사진): 줄마다 흰 자전거 그림과 화살표. 오른쪽 줄은 앞으로, 왼쪽 줄은 뒤로 간다. 놓는 간격(32m)은 어림 */
        let L=0;const cu2=[0];for(let i=0;i+3<v.length;i+=2)cu2.push(L+=Math.hypot(v[i+2]-v[i],v[i+3]-v[i+1]));const m=Math.max(1,Math.round((L-12)/32)),c0=(mg+h)/2;
        if(L>14)for(let j=0;j<=m;j++){const t=Math.min(L-6,6+(L-12)*j/m);let i=0;while(i<cu2.length-2&&cu2[i+1]<t)i++;const l=cu2[i+1]-cu2[i]||1,ux=(v[i*2+2]-v[i*2])/l,uz=(v[i*2+3]-v[i*2+1])/l,x=v[i*2]+ux*(t-cu2[i]),z=v[i*2+1]+uz*(t-cu2[i]);bikeMark(x-uz*c0,z+ux*c0,ux,uz,wl);bikeMark(x+uz*c0,z-ux*c0,-ux,-uz,wl);}
        continue;}
      band('road',v,-h,h,gy,.4);for(const s of[-1,1])band('mark',v,s*(h-.12)-.06,s*(h-.12)+.06,wl,1);
      let on=0;for(let i=0;i+3<v.length;i+=2){const a=v[i],b=v[i+1],l=Math.hypot(v[i+2]-a,v[i+3]-b),ux=(v[i+2]-a)/l,uz=(v[i+3]-b)/l;for(let s=0;s+2<l;s+=5)ribbon('mark',[a+ux*s,b+uz*s,a+ux*(s+2.4),b+uz*(s+2.4)],.12,yl,1,false);}}};
  for(const r of roads){SPN=r.span?1:0;
    if(r.side){const ml=r.fl&8,mr=r.fl&16,h=r.w/2,cs=r.br&&r.k<=3&&Math.hypot(r.p[0],r.p[1])<900?cbg:r.fl&32?cbk:cs0;      /* 38판: 가까운 찻길 다리 위의 인도는 회색(로드뷰) */
      const cdk=C('#8b8e93');      /* 38판(3차): 한쪽 인도만 짙은 회색 포장인 길(roads.json 의 sidewalk_left_color, sidewalk_right_color). 아스팔트 재질로 그린다 */
      /* 38판(7차): 인도 끝의 둥근 마개는 인도 띠보다 한 층 아래('sidec')에 그린다. 전에는 같은 층이어서, 다른 길의 마개가 이 길의 인도 띠 위에 다른 색으로 겹쳐 보이는 곳이 있었다 */
      const lk=isLink(r);
      if(r.sl===r.sr&&!ml&&!mr&&!(r.fl&192)){ribbon('curb',r.p,r.w+2*r.sl+.6,cu,.5,true);ribbon('side',r.p,r.w+2*r.sl,cs,.5,false);for(const e of[0,r.p.length-2])disc('sidec',r.p[e],r.p[e+1],r.w/2+r.sl,cs,.5);}
      else{const mg=Math.max(.3,(r.gap-r.w)/2+.3),a=ml?0:r.sl,b=mr?0:r.sr,c=Math.min(a||b,b||a)||2.9,m=r.p.length/2;
        if(a>0&&!lk){if(r.fl&64)band('road',r.p,-h-a-.7,-h,cdk,.4);else{band('curb',r.p,-h-a-.3,-h,cu,.5);band('side',r.p,-h-a,-h,cs,.5);}}if(b>0&&!lk){if(r.fl&128)band('road',r.p,h,h+b+.7,cdk,.4);else{band('curb',r.p,h,h+b+.3,cu,.5);band('side',r.p,h,h+b,cs,.5);}}      /* 짙은 회색 쪽은 뒤의 겸용길과 한 띠로 이어지게 0.7m 더 넓힌다 */
        if(ml)band('road',r.p,-h-mg,-h+.1,ca,.4);if(mr)band('road',r.p,h-.1,h+mg,ca,.4);
        for(const e of[0,m-1]){disc('curb',r.p[e*2],r.p[e*2+1],h+c+.3,cu,.5);disc('sidec',r.p[e*2],r.p[e*2+1],h+c,cs,.5);}}
      /* 자전거길: 가로수 띠 바깥에 붉은 갈색 띠 */
      if(r.fl&1){const h2=r.w/2;if(!ml&&r.sl>=4)band('foot',r.p,-h2-3.4,-h2-1.8,cy,.5);if(!mr&&r.sr>=4)band('foot',r.p,h2+1.8,h2+3.4,cy,.5);}}
    if(r.k<=4&&!(r.fl&16384))ribbon('road',r.p,r.w,r.k===4?cb:ca,.4,true);else if(r.fl&16384){/* 40판: 단지 마당(yards)이 바닥을 그리는 길 */}else if(!r.deck&&r.fl&12288){lookPath(r);}else if(!r.deck){const col=r.k===6?cy:r.k===7?cp:cf,PD=D.pathDark;
      /* 38판(4차, 선생님 말씀 '길들이 중간중간 다른 질감이 나옴'): 인도 바로 옆에 붙어 가는 보행길·자전거길은 그 인도와 같은 포장으로 그린다.
         전에는 인도(블록)와 그 옆의 길(다른 색·다른 무늬)이 겹쳤다 떨어졌다 하면서 한 길 안에서 질감이 바뀌어 보였다.
         길을 5m 토막으로 나누어 토막마다 정하고, 짧게(15m 안쪽) 끊긴 곳은 앞뒤와 같게 메운다. 구역(roads.json 의 path_looks) 안은 전처럼 짙은 회색 */
      const pts=[],cls=[],cdk2=C('#8b8e93');
      for(let i=0;i+3<r.p.length;i+=2){const ax=r.p[i],az=r.p[i+1],bx=r.p[i+2],bz=r.p[i+3],l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(l/(PCUT2.length&&Math.hypot(ax-PCUT2[0][0],az-PCUT2[0][1])<60?1:5)));
        for(let k=0;k<n;k++){const mx=ax+(bx-ax)*(k+.5)/n,mz=az+(bz-az)*(k+.5)/n;let c='f';
          if(PCUT2.length&&inCut2(mx,mz))c='x';else if(PD&&PD.some(q=>mx>=q[0]&&mx<=q[2]&&mz>=q[1]&&mz<=q[3]))c='d';else{const S=sideLook(mx,mz,r.w);if(S)c=S.k;}
          pts.push([ax+(bx-ax)*k/n,az+(bz-az)*k/n,l/n]);cls.push(c);}}
      pts.push([r.p[r.p.length-2],r.p[r.p.length-1],0]);
      for(let a=0;a<cls.length;){let b=a;while(b+1<cls.length&&cls[b+1]===cls[a])b++;      /* 짧은 '보통' 토막이 인도 포장 사이에 끼어 있으면 메운다 */
        if(cls[a]==='f'&&a>0&&b<cls.length-1&&cls[a-1]===cls[b+1]&&cls[a-1]!=='d'){let L=0;for(let k=a;k<=b;k++)L+=pts[k][2];if(L<15)for(let k=a;k<=b;k++)cls[k]=cls[a-1];}a=b+1;}
      for(let a=0;a<cls.length;){let b=a;while(b+1<cls.length&&cls[b+1]===cls[a])b++;const c=cls[a];
        if(c==='x'){a=b+1;continue;}
        if(c==='f'){const q=[];for(let k=a;k<=b+1;k++){const P0=pts[k];if(k>a&&k<=b){const A=pts[k-1],B=pts[k+1];if(Math.abs((P0[0]-A[0])*(B[1]-P0[1])-(P0[1]-A[1])*(B[0]-P0[0]))<1e-6)continue;}q.push(P0[0],P0[1]);}      /* 곧은 줄의 가운데 점은 뺀다 */
          ribbon('foot',q,r.w,col,.5,false);}
        else{const K=c==='d'?['road',cdk2,.4]:SLK[c];vrib(K[0],pts.slice(a,b+2),r.w,K[1],K[2]);}a=b+1;}}}
  SPN=0;
  /* 중앙분리대: 경계석 안에 풀과 낮은 나무 울타리 */
  /* 39.1판: 가운데 화단을 끊은 자리(횡단보도 둘레와 교차로 안쪽)는 찻길 바닥으로 메운다 */
  for(const m of D.medFill||[]){const p=dec(m[1]);SPN=spanP(p);ribbon('road',p,m[0]/10,ca,.4,false);}SPN=0;
  {const gc=C(GC.grass),hc=C('#4d7a3a'),py=C('#e2b21d'),pk=C('#1e2023'),rp=C('#d8d9d6');for(const m of D.medians||[]){const p=dec(m[1]),w=m[0]/10;SPN=spanP(p);
    if(m[2]===1){/* 화단이 없는 구간: 아스팔트 위에 노란 겹선과 줄 울타리(검정·노랑 기둥에 줄 세 가닥) */
      ribbon('medc',p,w+.4,ca,.4,true);band('medl',p,-.2,-.05,cyl,1);band('medl',p,.05,.2,cyl,1);
      for(let i=0;i+3<p.length;i+=2){const a=p[i],b=p[i+1],l=Math.hypot(p[i+2]-a,p[i+3]-b);if(l<.5)continue;const ux=(p[i+2]-a)/l,uz=(p[i+3]-b)/l,yaw=-Math.atan2(uz,ux),n=Math.max(1,Math.round(l/3));
        for(let k=0;k<n;k++){const d0=k*l/n,sl=l/n,x0=a+ux*d0,z0=b+uz*d0,mx=x0+ux*sl/2,mz=z0+uz*sl/2,g=G('plain',mx,mz);if(crossing(mx,mz)||crossing(x0,z0)||crossing(x0+ux*sl,z0+uz*sl))continue;g.box(x0,0,z0,.1,.34,.1,pk,yaw);g.box(x0,.34,z0,.1,.3,.1,py,yaw);g.box(x0,.64,z0,.1,.3,.1,pk,yaw);for(const y of[.42,.66,.88])g.box(mx,y,mz,sl,.022,.022,rp,yaw);}}
      continue;}
    ribbon('medc',p,w,cu,.5,true);if(w>.9)ribbon('medg',p,w-.5,gc,.25,true);
    if(w>=1.3)for(let i=0;i+3<p.length;i+=2){const a=p[i],b=p[i+1],l=Math.hypot(p[i+2]-a,p[i+3]-b);if(l<.5)continue;const ux=(p[i+2]-a)/l,uz=(p[i+3]-b)/l,yaw=-Math.atan2(uz,ux),n=Math.max(1,Math.round(l/6));
      for(let k=0;k<n;k++){const d=(k+.5)*l/n,mx=a+ux*d,mz=b+uz*d;G('plain',mx,mz).box(mx,0,mz,l/n+.02,.42+.1*rand(mx,mz),w-.95,hc.map(v=>v*(.9+.2*rand(mz,mx))),yaw);}}}SPN=0;}
  /* 물길과 물가, 연못 테두리 */
  {const wc=C(GC.water),bk=C('#8fae6a'),st=C('#cfc8b8');const gv=[150,146,128,128];for(const o of wl){ribbon('bank',o.p,o.w+5,bk,.25,true);ribbon('shore',o.p,o.w+2.2,gv,.5,true);wribbon(o.p,o.w);}
    for(const a of areas)if(a.k==='water'&&(a.b[2]-a.b[0])<400)for(const g of a.g){const q=Array.from(g);q.push(g[0],g[1]);ribbon('rim',q,1.4,st,.5,false);}}
  /* 다리: 양쪽 난간.
     38판(로드뷰 2026년 9월, 큰길 다리와 동탄신리천로 다리 두 곳): 인도 바깥쪽은 짙은 녹회색 쇠 난간(가는 세로 살과 위 손잡이대),
     찻길과 인도 사이는 콘크리트 받침 위 흰색 가로 두 줄 가드레일. 학교에서 900m 안의 찻길 다리는 모두 이 모양으로 맞췄다(두 곳 말고는 어림).
     난간은 실제 인도 폭의 바깥 끝에 세운다(전에는 인도 폭과 상관없이 2.9m 자리에 서 있었다). 먼 다리와 보행 다리는 전과 같은 회색 두 줄 난간 */
  {const rc=C('#8d949a'),pc=C('#6f767c'),gn=C('#3d4b46'),gn2=C('#323e3a'),wt=C('#eef0f0'),cb=C('#c4c3bd');for(const r of roads){if(!r.br||r.deck)continue;const p=r.p,car=r.k<=3&&r.side,ml=r.fl&8,mr=r.fl&16,fine=car&&Math.hypot(p[0],p[1])<900,
      /* 39.1판(선생님이 주신 로드뷰 화면): 다리마다 다른 모습(roads.json 의 bridge_looks). white2 = 양쪽 흰 쇠 난간(가로대 두 줄), walk_band = 붉게 칠한 걷는 띠, hoops = 검은 ∩ 모양 말뚝 줄 */
      LK=(D.brLook||[]).find(q=>Math.hypot((p[0]+p[p.length-2])/2-q.near[0],(p[1]+p[p.length-1])/2-q.near[1])<q.radius_m);
    for(let i=0;i+3<p.length;i+=2){const a=p[i],b=p[i+1],l=Math.hypot(p[i+2]-a,p[i+3]-b);if(l<.5)continue;const ux=(p[i+2]-a)/l,uz=(p[i+3]-b)/l,yaw=-Math.atan2(uz,ux),g=G('plain',a,b);
      for(const s of[-1,1]){const sw=car?(s<0?(ml?0:r.sl):(mr?0:r.sr)):0,h=r.w/2+(car?(sw>0?sw:2.9):0)+.15,at=(d,o)=>[a+ux*d-uz*o*s,b+uz*d+ux*o*s],m=at(l/2,h);
        if(LK&&LK.rail){const W2=C(LK.rail==='grey2'?'#9ba1a6':'#f1f2f1'),W3=C(LK.rail==='grey2'?'#858b90':'#d9dbdb'),sd=s<0?'left':'right';for(const y of[1.05,.62])g.box(m[0],y,m[1],l,.09,.09,W2,yaw);for(let d=.2;d<=l;d+=2){const q=at(d,h);g.box(q[0],0,q[1],.11,1.1,.11,W3,yaw);}
          if(sw>0&&LK.walk_band===sd){const o=r.w/2+sw/2,q=at(l/2,o);g.box(q[0],.118,q[1],l,.012,sw-.5,C('#b8453a'),yaw);}
          if(sw>0&&LK.hoops===sd){const BK=C('#26282b'),YL=C('#e8c53a');for(let d=1.2;d<l-.8;d+=2.4){const q0=at(d,r.w/2+.2),q1=at(d+1.3,r.w/2+.2),qm=at(d+.65,r.w/2+.2);g.box(q0[0],.11,q0[1],.09,.72,.09,BK,yaw);g.box(q1[0],.11,q1[1],.09,.72,.09,BK,yaw);g.box(qm[0],.78,qm[1],1.39,.09,.09,BK,yaw);g.box(q0[0],.5,q0[1],.1,.12,.1,YL,yaw);g.box(q1[0],.5,q1[1],.1,.12,.1,YL,yaw);}}}
        else if(fine&&sw>0){g.box(m[0],1.16,m[1],l,.07,.1,gn,yaw);g.box(m[0],.1,m[1],l,.05,.05,gn,yaw);for(let d=0;d<=l;d+=2.4){const q=at(d,h);g.box(q[0],0,q[1],.09,1.23,.09,gn2,yaw);}for(let d=.3;d<l;d+=.3){const q=at(d,h);g.box(q[0],.1,q[1],.032,1.06,.032,gn,yaw);}for(let d=.9;d<l;d+=1.5){const A=at(d-.08,h),B=at(d+.08,h);g.swap(A[0],A[1],B[0],B[1],.1,1.16,-uz,ux,gn);}
          const hi=r.w/2+.32,mi=at(l/2,hi);g.box(mi[0],0,mi[1],l,.3,.36,cb,yaw);g.box(mi[0],.56,mi[1],l,.1,.07,wt,yaw);g.box(mi[0],.86,mi[1],l,.1,.07,wt,yaw);for(let d=.6;d<l;d+=2){const q=at(d,hi);g.box(q[0],.3,q[1],.09,.72,.09,wt,yaw);}}
        else{g.box(m[0],.95,m[1],l,.1,.1,rc,yaw);g.box(m[0],.5,m[1],l,.06,.06,rc,yaw);for(let d=0;d<=l;d+=2.2){const q=at(d,h);g.box(q[0],0,q[1],.1,1,.1,pc,yaw);}}}}}}
  /* 38판: 입체 경계석. 찻길과 인도 사이에 밝은 회색 돌 턱(높이 11cm)을 세운다. 찻길 쪽은 곧게 서고 인도 쪽은 비스듬히 내려가 인도 바닥에 닿는다.
     횡단보도 앞, 차 드나드는 앞마당(CLEAR), 다른 찻길과 만나는 자리, 다리 위(가드레일 받침이 있다)에는 세우지 않는다. 가까이(380m 안)에서만 그린다.
     경계석의 색(밝은 회색)과 낮다는 것은 조사에서 본 것이고, 치수와 횡단보도 앞에서 끊는 길이는 어림이다 */
  /* 40판: 전에는 '막는 찻길' 표(rawRoad)로 다른 찻길과 만나는 자리를 가렸는데, 자유롭게 건너는 동네 골목은 그 표에 없어서 골목끼리 만나는 곳마다 턱이 찻길을 가로질렀다. 그려진 찻길(k 1~3)로 바로 재고, 만나는 곳은 토막을 잘게 나눠 끝을 맞춘다.
     40.1판: 잘게 재는 폭을 0.8m 에서 0.2m 로 줄이고 이어지는 토막은 하나로 합친다. 앞마당(CLEAR) 둘레도 잘게 잰다. 전에는 모퉁이마다 끝이 0.5m 쯤 엇갈려 십자로 보였고, 폭 4m 들머리에는 턱이 가로질러 남았다 */
  const onDrawn=(x,z)=>{for(const q of gR.near(x,z,16)){const r=q.r;if(r.k<=3&&segD(x,z,q.a,q.b,q.c,q.d)[0]<r.w/2-.02)return true;}return false;};
  const RCOR=D.rcor||[],inCor=(x,z)=>{for(const q of RCOR)if(Math.hypot(x-q[0],z-q[1])<q[6]+.06)return true;return false;};
  /* 40.1판: 둥근 모퉁이(roads.json 의 round_corners). 뾰족한 인도 끝을 찻길 아스팔트로 덮고, 활꼴 경계석을 세운다. 두 길의 경계석은 이 안에서 끊는다(전에는 십자로 엇갈려 튀어나왔다) */
  for(const q of RCOR){const[cx,cz,ax,az,bx,bz,r]=q,ox=cx+(ax+bx)*r,oz=cz+(az+bz)*r,n=10,pt=(i,d)=>{const t=i/n*Math.PI/2,x=-bx*Math.cos(t)-ax*Math.sin(t),z=-bz*Math.cos(t)-az*Math.sin(t);return[ox+x*(r+d),oz+z*(r+d),x,z];},g=G('road',cx,cz),e=[cx-(ax+bx)*.45,cz-(az+bz)*.45],k0=g.v(e[0],0,e[1],0,1,0,e[0]*.4,e[1]*.4,ca),F=[[cx+ax*r-bx*.45,cz+az*r-bz*.45]];
    for(let i=0;i<=n;i++)F.push(pt(i,0));F.push([cx+bx*r-ax*.45,cz+bz*r-az*.45]);for(const p of F)g.v(p[0],0,p[1],0,1,0,p[0]*.4,p[1]*.4,ca);
    const kc=C('#cfcdc6'),kc2=C('#b5b3ac'),H=.11,P=G('plainN',cx,cz),tri3=(m,a,b,c)=>{const p=m.p,X=(b*3),Y=(c*3),A=a*3;const cr=(p[X]-p[A])*(p[Y+2]-p[A+2])-(p[X+2]-p[A+2])*(p[Y]-p[A]);if(cr>0)m.i.push(a,c,b);else m.i.push(a,b,c);};
    for(let i=0;i<F.length-1;i++)tri3(g,k0,k0+1+i,k0+2+i);
    for(let i=0;i<n;i++){const a=pt(i,0),b=pt(i+1,0),c=pt(i+1,-.14),d=pt(i,-.14),f=pt(i+1,-.36),h=pt(i,-.36);let k=P.v(a[0],0,a[1],a[2],0,a[3],0,0,kc2);P.v(b[0],0,b[1],b[2],0,b[3],0,0,kc2);P.v(b[0],H,b[1],b[2],0,b[3],0,0,kc2);P.v(a[0],H,a[1],a[2],0,a[3],0,0,kc2);
      const nx=(b[1]-a[1])*H*-1,nz=(b[0]-a[0])*H;if(nx*a[2]+nz*a[3]>0)P.i.push(k,k+1,k+2,k,k+2,k+3);else P.i.push(k,k+2,k+1,k,k+3,k+2);
      k=P.v(a[0],H,a[1],0,1,0,0,0,kc);P.v(b[0],H,b[1],0,1,0,0,0,kc);P.v(c[0],H,c[1],0,1,0,0,0,kc);P.v(d[0],H,d[1],0,1,0,0,0,kc);P.v(f[0],.005,f[1],-a[2]*.4,.9,-a[3]*.4,0,0,kc);P.v(h[0],.005,h[1],-a[2]*.4,.9,-a[3]*.4,0,0,kc);
      tri3(P,k,k+1,k+2);tri3(P,k,k+2,k+3);tri3(P,k+3,k+2,k+4);tri3(P,k+3,k+4,k+5);}}
  /* 38판: 맨홀 뚜껑(꾸밈). 찻길 위에 45m쯤마다 어두운 쇠 뚜껑 하나. 실제 자리가 아니다 */
  {const m1=C('#4b4c4e'),m2=C('#5d5e60');for(const r of roads){if(r.k>3||r.br)continue;const p=r.p;let acc=18+rand(p[0],p[1])*30;
      for(let i=0;i+3<p.length;i+=2){const a=p[i],b=p[i+1],l=Math.hypot(p[i+2]-a,p[i+3]-b);if(l<.5)continue;const ux=(p[i+2]-a)/l,uz=(p[i+3]-b)/l;
        for(;acc<l;acc+=38+rand(a+acc,b)*16){const off=(rand(b+acc,a)<.5?-1:1)*Math.min(r.w/2-1.1,r.w*.22),x=a+ux*acc-uz*off,z=b+uz*acc+ux*off;if(x*x+z*z>810000||cwAt(x,z)||!rawRoad(x,z))continue;disc('mark',x,z,.36,m1,1);disc('mark',x,z,.26,m2,1);}
        acc-=l;}}}
  /* 어린이보호구역 붉은 포장: 조사해서 적어 둔 구간(data/overrides/roads.json)에만 깐다 */
  /* 어린이보호구역 붉은 포장(38판): 민짜 빨강 대신 아스팔트 결이 비치는 층 'redp' 에 깐다(차선·횡단보도 줄보다 아래) */
  {const red=C('#c9594b');for(const m of D.red||[])ribbon('redp',dec(m[1]),m[0]/10,red,1,false);}
  /* 차선: 0 노란 가운데선, 1 흰 점선, 2 정지선 */
  for(const m of D.marks){const p=dec(m[1]);SPN=spanP(p);if(m[0]===0){ribbon('mark',p,.17,cyl,1,false);continue;}if(m[0]===2){ribbon('mark',p,.5,cw,1,false);continue;}
    let left=0,on=true;for(let i=0;i+3<p.length;i+=2){const a=p[i],b=p[i+1],l=Math.hypot(p[i+2]-a,p[i+3]-b);if(!l)continue;const ux=(p[i+2]-a)/l,uz=(p[i+3]-b)/l;let s=0;while(s<l){if(left<=0){left=on?3:5;}const e=Math.min(l,s+left);if(on)ribbon('mark',[a+ux*s,b+uz*s,a+ux*e,b+uz*e],.15,cw,1,false);left-=e-s;s=e;if(left<=1e-6){left=0;on=!on;}}}}
  SPN=0;
  /* 건널목: 어린이보호구역 안은 노란 줄(표시 2) */
  /* 36판: 과속방지턱(조사한 자리만). 노랑·흰 빗금 */
  {const by=C('#eab93a');for(const b of D.bumps||[]){const x=b[0]/10,z=b[1]/10,a=b[2]*Math.PI/180,w=b[3]/10,ux=Math.cos(a),uz=Math.sin(a);let k=0;for(let o=-w/2+.35;o<w/2-.3;o+=.62,k++){const px=x-uz*o,pz=z+ux*o;ribbon('mark',[px-ux*1.6+uz*.45,pz-uz*1.6-ux*.45,px+ux*1.6-uz*.45,pz+uz*1.6+ux*.45],.46,k%2?cw:by,1,false);}}}
  /* 38판 점자블록(꾸밈): 횡단보도 양 끝의 인도에 노란 띠. 끝 자리가 찻길이거나(가운데 섬) 막힌 곳이면 놓지 않는다. 실제 자리를 확인한 것은 아니다 */
  {const ty=C('#e0b62e'),td=C('#c79d1f');for(const c of D.cross){const x=c[0]/10,z=c[1]/10,a=c[2]*Math.PI/180,w=c[3]/10,ux=Math.cos(a),uz=Math.sin(a),dp=Math.min((c[5]||40)/20,2.4)-.25;if(dp<.6||Math.hypot(x,z)>D.r+20)continue;
      for(const sg of[-1,1]){const o=sg*(w/2+.62),px=x-uz*o,pz=z+ux*o;if(rawRoad(px,pz)||inBuilding(px,pz,0)||inWater(px,pz))continue;ribbon('mark',[px-ux*dp,pz-uz*dp,px+ux*dp,pz+uz*dp],.62,ty,1,false);ribbon('mark',[px-ux*dp,pz-uz*dp,px+ux*dp,pz+uz*dp],.08,td,1,false);}}}
  /* 40.1판: 사진으로 모양을 만든 정류장(D.stops 의 9번째 값 2·3) 앞 인도 끝의 노란 점자 띠(길이 22m 는 어림) */
  {const ty=C('#e0b62e'),td=C('#c79d1f');for(const s of D.stops||[]){if((s[8]||0)<2)continue;const E=stopEdge(s);if(!E)continue;const P=(a,d)=>[E.x+E.ux*a-E.nx*d,E.z+E.uz*a-E.nz*d];for(const[a,b]of[s[8]===4?[-6,7]:[-11,11]]){ribbon('mark',[...P(a,.78),...P(b,.78)],.6,ty,1,false);ribbon('mark',[...P(a,.78),...P(b,.78)],.07,td,1,false);}}}
  {const cx2=C('#eab93a');for(const c of D.cross){const x=c[0]/10,z=c[1]/10,a=c[2]*Math.PI/180,w=c[3]/10,ux=Math.cos(a),uz=Math.sin(a),dp=(c[5]||40)/20,col=c[4]&2?cx2:cw;for(let o=-w/2+.45;o<w/2-.25;o+=1){const px=x-uz*o,pz=z+ux*o;ribbon('mark',[px-ux*dp,pz-uz*dp,px+ux*dp,pz+uz*dp],.5,col,1,false);}
      /* 37판: 마주 보는 토막과의 사이(가운데 띠)에도 찻길 바닥과 줄무늬를 이어 그린다 */
      if(c[9]>D.cross.indexOf(c)){const b=D.cross[c[9]],bx=b[0]/10,bz=b[1]/10,bw=b[3]/10,dx=bx-x,dz=bz-z,sg=(-dx*uz+dz*ux)>0?1:-1,ac=Math.abs(-dx*uz+dz*ux),e0=w/2-.3,e1=ac-bw/2+.3,dq=Math.max(dp,(b[5]||40)/20);
        if(e1>e0){ribbon('road',[x-uz*e0*sg,z+ux*e0*sg,x-uz*e1*sg,z+ux*e1*sg],dq*2+1.6,ca,.4,false);
          for(let o=w/2+.45-.2;o<e1-.1;o+=1){const px=x-uz*o*sg,pz=z+ux*o*sg;ribbon('mark',[px-ux*dp,pz-uz*dp,px+ux*dp,pz+uz*dp],.5,col,1,false);}}}
      if(c[8]){const o=(dp+.35+.8)*c[8],bx=x+ux*o,bz=z+uz*o;ribbon('mark',[bx+uz*(w/2-.3),bz-ux*(w/2-.3),bx-uz*(w/2-.3),bz+ux*(w/2-.3)],1.6,C('#b5473a'),1,false);if(w>9)for(const s of[-1,1])bikeMark(bx-uz*(w/2-1.5)*s,bz+ux*(w/2-1.5)*s,uz*s,-ux*s,cw,false);}}}      /* 36판: 옆에 붙은 붉은 자전거 횡단도 */
  /* 보행자 울타리(검은 난간): 조사해서 적어 둔 길에만 */
  {const fcB=C('#2e2724'),fcW=C('#eef0ef'),fy=C('#f0c52a'),RPS=new Set();for(const q of rails){const fc=q[5]===2?fcW:fcB;      /* 40.1판: 셋째 갈래(D.fences3)는 흰 세로살 난간 */const sl=Math.hypot(q[2]-q[0],q[3]-q[1]),ux=(q[2]-q[0])/sl,uz=(q[3]-q[1])/sl,yaw=-Math.atan2(uz,ux),mx=(q[0]+q[2])/2,mz=(q[1]+q[3])/2,g=G('plain',mx,mz);
    /* 38판(5차): 가볍게 그린다. 기둥은 자리마다 한 번만(이웃 마디와 겹치던 것), 살은 위아래 면 없이 옆면 둘만(위는 가로대에 가려 안 보인다) */
    g.box(mx,1.02,mz,sl,.06,.05,fc,yaw);g.wall(q[0],q[1],q[2],q[3],.18,.23,-uz,ux,0,1,0,1,fc);g.wall(q[2],q[3],q[0],q[1],.18,.23,uz,-ux,0,1,0,1,fc);for(const e of[0,2]){const pk=Math.round(q[e]*10)+','+Math.round(q[e+1]*10);if(!RPS.has(pk)){RPS.add(pk);g.box(q[e],0,q[e+1],.07,1.1,.07,fc,yaw);}}
    if(q[4]%4===1&&!q[5])g.box(mx,.5,mz,.9,.34,.07,fy,yaw);g.swap(mx-ux*.08,mz-uz*.08,mx+ux*.08,mz+uz*.08,.2,1.02,-uz,ux,fc);
    for(let v=1;v<5;v++){const bx=q[0]+ux*sl*v/5,bz=q[1]+uz*sl*v/5,ex=ux*.02,ez=uz*.02;g.wall(bx-ex,bz-ez,bx+ex,bz+ez,.2,1.02,-uz,ux,0,1,0,1,fc);g.wall(bx+ex,bz+ez,bx-ex,bz-ez,.2,1.02,uz,-ux,0,1,0,1,fc);}}}
  /* 다올공원 들머리의 나무 바닥 쉼 자리(로드뷰에서 본 것): 인도 높이의 갈색 나무 바닥과 난간, 동쪽으로 계단이 내려간다. 크기는 어림 */
  {const wd=C('#8a6240'),wd2=C('#6f4d31'),x0=-30.2,x1=-24,z0=238.6,z1=246.8,g=G('plain',-27,242),y=hillAt(-27,238.6)+.1;g.base=y;
    for(let x=x0+.31;x<x1;x+=.62)g.box(x,-.5,(z0+z1)/2,.58,.5,z1-z0,(Math.round(x*10)%3)?wd:wd2);
    const rail=(ax,az,bx,bz)=>{const l=Math.hypot(bx-ax,bz-az),yaw=-Math.atan2(bz-az,bx-ax),n=Math.max(1,Math.round(l/1.4));g.box((ax+bx)/2,1.02,(az+bz)/2,l,.08,.1,wd2,yaw);g.box((ax+bx)/2,.5,(az+bz)/2,l,.06,.06,wd2,yaw);for(let k=0;k<=n;k++)g.box(ax+(bx-ax)*k/n,0,az+(bz-az)*k/n,.1,1.06,.1,wd2,yaw);};
    rail(x0,z0,x0,z1);rail(x0,z1,x1,z1);rail(x1,z0,x1,244);g.base=null;}
  /* 건물 */
  for(const b of blds)if(!(SC&&b.t==='mine'))building(b,G);
  /* 입체 경계석(위의 onDrawn, RCOR 설명 참고). 40.1판: 건물 뒤에 그린다. 앞마당 자리(CLEAR)는 건물을 지을 때 적히는데, 전에는 경계석을 먼저 그려서 앞마당 앞에서 끊기지 않았다 */
  {const kc=C('#cfcdc6'),kc2=C('#b5b3ac'),H=.11,nearCW=(x,z)=>{for(const c of CW){const dx=x-c.x,dz=z-c.z;if(dx*dx+dz*dz>900)continue;const a=Math.abs(dx*c.ux+dz*c.uz),b=Math.abs(dz*c.ux-dx*c.uz),hw=c.w/2+1.4,hd=c.dep/2+1.1;if((a<=hw&&b<=hd)||(a<=hd&&b<=hw))return true;}return false;};
    for(const r of roads){if(r.k>3||!r.side||r.br)continue;const p=r.p,ml=r.fl&8,mr=r.fl&16,o=r.w/2;
      for(const sd of[-1,1]){if((sd<0?(ml?0:r.sl):(mr?0:r.sr))<=0)continue;
        for(let i=0;i+3<p.length;i+=2){const a=p[i],b=p[i+1],l=Math.hypot(p[i+2]-a,p[i+3]-b);if(l<.6)continue;const ux=(p[i+2]-a)/l,uz=(p[i+3]-b)/l,nx=-uz*sd,nz=ux*sd,n=Math.ceil(l/4);
          const hit=d=>onDrawn(a+ux*d+nx*(o+.1),b+uz*d+nz*(o+.1)),cut=[];for(let k=0;k<n;k++){const d0=l*k/n,d1=l*(k+1)/n,h=hit(d0)+hit((d0+d1)/2)+hit(d1),nc=RCOR.length&&RCOR.some(q=>Math.hypot(a+ux*(d0+d1)/2-q[0],b+uz*(d0+d1)/2-q[1])<q[6]+14)||CLEAR.some(q=>Math.hypot(a+ux*(d0+d1)/2-q.x,b+uz*(d0+d1)/2-q.z)<q.d+q.hw+4);if(h===3)continue;if(!h&&!nc)cut.push([d0,d1]);else{const m=Math.max(2,Math.ceil((d1-d0)/.2));let s0=-1;for(let j=0;j<=m;j++){const e0=d0+(d1-d0)*j/m,e=e0+(d1-d0)/m/2,X=a+ux*e+nx*(o+.1),Z=b+uz*e+nz*(o+.1),ok=j<m&&!hit(e)&&!inClear(X,Z)&&!nearCW(X,Z)&&!(RCOR.length&&inCor(X,Z));if(ok&&s0<0)s0=e0;else if(!ok&&s0>=0){if(e0-s0>.15)cut.push([s0,e0]);s0=-1;}}}}
          /* 43판: 길이 꺾이는 점에서는 바깥쪽 턱이 벌어지고(0.3~0.6m 틈) 안쪽은 겹쳤다. 꺾인 만큼 끝을 늘이거나 줄여 맞물리게 한다 */
          const miter=(vx,vz,s)=>{const t=Math.atan2((ux*vz-uz*vx)*s,ux*vx+uz*vz);return Math.abs(t)<.6?Math.max(-l*.4,-sd*o*Math.tan(t/2)):0;};
          if(cut.length){const c0=cut[0],c1=cut[cut.length-1];if(i>0&&c0[0]<1e-6)c0[0]-=miter(a-p[i-2],b-p[i-1],-1);if(i+5<p.length&&c1[1]>l-1e-6)c1[1]+=miter(p[i+4]-p[i+2],p[i+5]-p[i+3],1);}
          for(const[d0,d1]of cut){const dm=(d0+d1)/2,mx=a+ux*dm+nx*(o+.1),mz=b+uz*dm+nz*(o+.1);if(inClear(mx,mz)||nearCW(mx,mz)||RCOR.length&&inCor(mx,mz))continue;
            const g=G('plainN',mx,mz),P=(d,off)=>[a+ux*d+nx*off,b+uz*d+nz*off],A0=P(d0,o),B0=P(d1,o),A1=P(d0,o+.14),B1=P(d1,o+.14),A2=P(d0,o+.36),B2=P(d1,o+.36);
            let q=g.v(A0[0],0,A0[1],-nx,0,-nz,0,0,kc2);g.v(B0[0],0,B0[1],-nx,0,-nz,0,0,kc2);g.v(B0[0],H,B0[1],-nx,0,-nz,0,0,kc2);g.v(A0[0],H,A0[1],-nx,0,-nz,0,0,kc2);if(sd<0)g.i.push(q,q+1,q+2,q,q+2,q+3);else g.i.push(q,q+2,q+1,q,q+3,q+2);      /* 한쪽 면만 그린다(길의 왼쪽·오른쪽에 따라 도는 방향이 반대) */
            q=g.v(A0[0],H,A0[1],0,1,0,0,0,kc);g.v(B0[0],H,B0[1],0,1,0,0,0,kc);g.v(B1[0],H,B1[1],0,1,0,0,0,kc);g.v(A1[0],H,A1[1],0,1,0,0,0,kc);g.v(B2[0],.005,B2[1],nx*.4,.9,nz*.4,0,0,kc);g.v(A2[0],.005,A2[1],nx*.4,.9,nz*.4,0,0,kc);
            if(sd<0)g.i.push(q,q+1,q+2,q,q+2,q+3,q+3,q+2,q+4,q+3,q+4,q+5);else g.i.push(q,q+2,q+1,q,q+3,q+2,q+3,q+4,q+2,q+3,q+5,q+4);}}}}}
  if(SC)schoolModel(SC,G,mats,lam);
  /* 39판: 상가·사무 건물 앞. 인도와 건물 사이에 남아 있던 잔디 띠(가게 문 앞까지 잔디였다)를 블록 포장으로 바꾼다.
     찻길 쪽을 보는 벽에서 인도 가장자리까지 10m 안일 때만 깐다(벽의 세 군데에서 재어 가장 먼 곳까지). 포장의 실제 재질과 색은 보지 못해 어림 */
  {const fc=C('#c9c5bb'),sideW=r=>r.w/2+Math.max(r.sl||0,r.sr||0),gap=(x,z,nx,nz)=>{for(let t=.5;t<=10;t+=.5){const px=x+nx*t,pz=z+nz*t;if(inBuilding(px,pz,0)||inWater(px,pz))return-1;const nr=nearRoad(px,pz,16,r=>r.k<=3);if(nr&&nr.d<sideW(nr.r)+.1)return t;}return-1;};
    for(const b of blds){if((b.t!=='comm'&&b.t!=='office')||b.lm)continue;const p=b.g[0],n=p.length/2;
      for(let i=0;i<n;i++){const j=(i+1)%n,ax=p[i*2],az=p[i*2+1],bx=p[j*2],bz=p[j*2+1],l=Math.hypot(bx-ax,bz-az);if(l<6)continue;const ux=(bx-ax)/l,uz=(bz-az)/l,nx=uz,nz=-ux;
        let g=0,ok=true;for(const t of[.15,.5,.85]){const q=gap(ax+ux*l*t,az+uz*l*t,nx,nz);if(q<0){ok=false;break;}g=Math.max(g,q);}if(!ok||g<.9)continue;
        const mx=(ax+bx)/2,mz=(az+bz)/2;ribbon('side',[mx-nx*.6,mz-nz*.6,mx+nx*(g+.15),mz+nz*(g+.15)],l-.3,fc,.5,false);b.fc=(b.fc||0)+1;}}}
  /* 공공기관 둘레 바닥(건물을 지은 뒤라야 건물 앞면 자리를 안다) */
  /* 39.1판: 손으로 넣은 포장 조각(roads.json 의 paved_patches). 인도 두 줄과 굽은 겸용길 사이에 남은 풀 조각(흰 테두리)을 인도와 같은 포장으로 덮는다.
     볼록한 여러모꼴만. 인도 띠와 같은 층('side')에 같은 무늬 크기로 그려 이음매가 보이지 않는다 */
  for(const q of D.pave||[]){const P=q[1],m=P.length/2,col=q[0]==='brick'?cbk:q[0]==='asphalt'?C('#85878b'):q[0]==='red'?C('#b0584f'):q[0]==='block'?C('#d5d1c8'):cs0,g=G('side',P[0]/10,P[1]/10),k=g.p.length/3;for(let i=0;i<m;i++){const x=P[i*2]/10,z=P[i*2+1]/10;g.v(x,0,z,0,1,0,x*.5,z*.5,col);}for(let i=1;i<m-1;i++)g.i.push(k,k+i+1,k+i,k,k+i,k+i+1);}
  if(window.Landmarks&&Landmarks.ground)Landmarks.ground({ribbon,band,disc,C});
  /* 39.4판: 운동장·주차장의 바닥 선(D.extra.glines: [색 번호, 폭, [x, z, ...]]). 차선과 같은 층에 그린다 */
  {const LC=[C('#f4f4ef'),C('#f0cf3a')];SPN=0;for(const q of(D.extra&&D.extra.glines)||[])ribbon('mark',q[2],q[1],LC[q[0]]||LC[0],1,false);}
  /* 덩어리로 묶기 */
  /* 40판: 같은 재료로 이어서 칠하는 층은 차례를 지켜 한 덩어리로 잇는다(그리는 횟수가 줄고 그림은 같다). 다리 위의 것('@b')은 칸마다 따로 */
  const putAll=(names,m,o,far)=>{const add2=(o2,g)=>{const k=o2.p.length/3;for(const a of['p','n','u','c','f']){const s2=g[a],d=o2[a];for(let i=0;i<s2.length;i++)d.push(s2[i]);g[a]=[];}for(const v of g.i)o2.i.push(v+k);g.i=[];},A=new Geo(),B=new Map();
    for(const n of names){if(sets[n])for(const g of sets[n].values())add2(A,g);if(sets[n+'@b'])for(const[k,g]of sets[n+'@b']){let q=B.get(k);if(!q)B.set(k,q=new Geo());add2(q,g);}}
    for(const g of B.values())if(g.i.length){spanDrape(g,0);add(g.mesh(m),o,far);}for(const q of A.tiles(m,TILE,SUB))add(q,o,far);};
  const put=(n,m,o,far)=>{const s=sets[n];if(s)for(const g of s.values()){if(m.userData&&m.userData.floor&&!g.done&&g.i.length){for(const q of g.tiles(m,g.i.length>3000?TILE:0,SUB))add(q,o,far);continue;}add(g.mesh(m),o,far);}
    const sb=sets[n+'@b'];if(sb)for(const g of sb.values()){if(!g.i.length)continue;spanDrape(g,0);add(g.mesh(m),o,far);}};
  /* 38판(3차): 다리 몸통. 바닥판(길 그림 밑에 깔리는 판, 깊이를 적는다), 밑면, 옆면(밝은 회색 콘크리트 판), 다릿발(어림) */
  if(SPANS.length){const T0=SPC.T,gb=new Geo(),gu=new Geo(),cA=C('#70747a'),cU=C('#8d9092'),cF=C('#c9c8c2'),cP=C('#b3b3ad');
    for(const S of SPANS){const p=S.r.p,m=p.length/2,nx=[],nz=[];for(let i=0;i<m-1;i++){const a=p[i*2+2]-p[i*2],b=p[i*2+3]-p[i*2+1],l=Math.hypot(a,b)||1;nx.push(-b/l);nz.push(a/l);}
      const off=i=>{if(i===0)return[nx[0],nz[0]];if(i===m-1)return[nx[m-2],nz[m-2]];let a=nx[i-1]+nx[i],b=nz[i-1]+nz[i],l=Math.hypot(a,b)||1;a/=l;b/=l;const c=Math.max(.5,a*nx[i]+b*nz[i]);return[a/c,b/c];};
      let o0=off(0);for(let i=0;i<m-1;i++){const o1=off(i+1),x=p[i*2],z=p[i*2+1],X1=p[i*2+2],Z1=p[i*2+3],q=[[x+o0[0]*S.R,z+o0[1]*S.R],[x-o0[0]*S.L,z-o0[1]*S.L],[X1-o1[0]*S.L,Z1-o1[1]*S.L],[X1+o1[0]*S.R,Z1+o1[1]*S.R]];
        for(const g of[gb,gu]){const k=g.p.length/3;for(const a of q)g.v(a[0],0,a[1],0,1,0,a[0]*.4,a[1]*.4,g===gb?cA:cU);g.i.push(k,k+2,k+1,k,k+3,k+2);}o0=o1;}}
    spanDrape(gb,0);add(gb.mesh(fl(null,{depthWrite:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})),-45);
    /* 밑면: 밑이 판 두께보다 넉넉히 빈 조각만, 아래를 보게 뒤집어서 */
    spanDrape(gu,-T0);{const I=gu.i,P=gu.p,ni=[];for(let t=0;t<I.length;t+=3){let ok=true;for(let e=0;e<3;e++){const k=I[t+e];if(GRADE.cut(P[k*3],P[k*3+2])<T0+.12)ok=false;}if(ok)ni.push(I[t],I[t+2],I[t+1]);}gu.i=ni;for(let i=1;i<gu.n.length;i+=3)gu.n[i]=-127;}
    {const m=gu.mesh(new T.MeshBasicMaterial({vertexColors:true}),true);if(m){add(m,0);m.castShadow=true;m.receiveShadow=false;}}
    /* 옆면과 다릿발: 높이를 바로 적는다(g.base=0) */
    const g=new Geo();g.base=0;
    for(const q of SRAIL){const S=q[5],mx=(q[0]+q[2])/2,mz=(q[1]+q[3])/2,l=Math.hypot(q[2]-q[0],q[3]-q[1]),yaw=-Math.atan2(q[3]-q[1],q[2]-q[0]),top=preAt(mx,mz)+(S.r.k<=4?.3:.14),bot=Math.max(preAt(mx,mz)-T0,hillG(mx,mz)-.2);if(top-bot<.1)continue;
      g.box(mx,bot,mz,l+.04,top-bot,.24,cF,yaw);}
    {const CYL=new T.CylinderGeometry(1,1,1,12);for(const q of PIERS){if(q.hid)continue;const top=preAt(q.x,q.z)-T0+.05,bot=hillG(q.x,q.z)-.5;if(top-bot<1)continue;g.shape(CYL,q.x,(top+bot)/2,q.z,q.r,top-bot,q.r,cP);g.shape(CYL,q.x,top-.3,q.z,q.r+.22,.6,q.r+.22,cF);}}
    pour(g,mats.plain,true,true,true);}
  if(FLYS.length)flyovers(scene,{slab:fl(null,{depthWrite:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),road:fRoad,mark:fPlain,plain:mats.plain},add);
  if(FLYS.some(F=>F.q.st==='hw'))highway(scene,{slab:fl(null,{depthWrite:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),road:fRoad,mark:fPlain,plain:mats.plain,lam},add);
  putAll(['bank','shore'],fGround,-48.6,1500);putAll(['wline'],wMat,-48.4,0);putAll(['rim'],fPave,-48.2,900);
  putAll(['curb'],fPlain,-41,1300);putAll(['sidec','side','foot'],fPave,-40,4200);putAll(['road','redp'],fRoad,-38,0);putAll(['medc'],fPlain,-37.6,1600);putAll(['medg'],fGround,-37.5,1600);putAll(['medl','mark'],fPlain,-37,650);putAll(['shade'],fShade,-36,1300);
  const pourSet=(k,far)=>{const q=sets[k];if(q)for(const g of q.values())pour(g,mats[k],false,true,true,far);};
  for(const k in mats)if(k==='plain'||k==='plainN'||k==='shopN'||k==='signN')pourSet(k,k==='plain'?0:380);else put(k,mats[k],k==='digit'?5:0,k==='digit'?500:0);
  /* 산 */
  {const g=new Geo(),a=C('#6f9a54'),c=C('#5d8848');for(const h of D.hills){const R=12,S=30,k=g.p.length/3;for(let i=0;i<=R;i++)for(let j=0;j<=S;j++){const r=h[2]*i/R,t=j/S*6.2832,x=h[0]+Math.cos(t)*r,z=h[1]+Math.sin(t)*r,e=4,y=hillAt(x,z),nx=hillAt(x-e,z)-hillAt(x+e,z),nz=hillAt(x,z-e)-hillAt(x,z+e),l=Math.hypot(nx,2*e,nz);g.v(x,i===R?-.5:y,z,nx/l,2*e/l,nz/l,x*.1,z*.1,rand(i,j)>.5?a:c);}
    for(let i=0;i<R;i++)for(let j=0;j<S;j++){const q=k+i*(S+1)+j;g.i.push(q,q+1,q+S+2,q,q+S+2,q+S+1);}}add(g.mesh(lam(X.noise)),0);}
  yardShrubs(scene);schoolGate(scene,mats.plain);playground(scene,mats.plain);underpasses(scene,mats.plain);roadTunnels(scene,mats.plain);retain(scene,lam,pt('grass')?GX.ground(fl(pt('grass'),{depthWrite:true,polygonOffset:false}),[pt('forest'),pt('sand'),pt('pavers')]):null,K(C(GC.school),'school'));skyBridges(scene,lam,mats.plain);aptGates(scene,mats.plain);deckBuild(scene,mats.plain);pourOut(scene);
  /* 46판: 모양을 다 넘겼으므로 모을 때 쓴 숫자들은 비운다(메모리) */
  for(const k in sets){for(const g of sets[k].values())g.p=g.n=g.u=g.c=g.i=g.f=[];delete sets[k];}
  if(window.Street)Street.init(scene,window.World);
  /* 40판: 이름판·간판처럼 그림이 저마다 다른 작은 판은 하나씩 따로 그려진다(그리는 횟수를 잡아먹는다). 크기의 400배보다 멀면 화면에서 두세 화소도 안 되므로 그리지 않는다 */
  {const own=new Set([...FINE.map(q=>q.m),...chunks.map(c=>c.m)]);for(const m of scene.children){if(!m.isMesh||m.isInstancedMesh||own.has(m)||Array.isArray(m.material)||!m.material.map||m.material.userData.wall||m.renderOrder<0||m.renderOrder>900)continue;if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();m.updateMatrixWorld();const b=m.geometry.boundingSphere.clone().applyMatrix4(m.matrixWorld);if(b.radius<12)chunks.push({m,far:Math.max(250,b.radius*400),c:b});}}
  /* 40판: 칸마다 성긴 모양(20m)과 실제 땅의 높이 차가 가장 큰 값. 차이가 화면에서 한 화소쯤 되는 거리까지만 자세히 그린다: 평평한 칸은 가까이에서만, 둑이나 계단 비탈이 있는 칸은 멀리까지 */
  const cellErr=(x0,z0)=>{let m=0;const g=[];for(let i=0;i<=SUB/20;i++){g[i]=[];for(let j=0;j<=SUB/20;j++)g[i][j]=hillG(x0+i*20,z0+j*20);}
    for(let i=0;i<SUB/20;i++)for(let j=0;j<SUB/20;j++){const a=g[i][j],b=g[i+1][j],c=g[i][j+1],d=g[i+1][j+1];for(const[u,v]of CEP){const l=u+v<=1?a+u*(b-a)+v*(c-a):d+(1-u)*(c-d)+(1-v)*(b-d),e=Math.abs(hillG(x0+(i+u)*20,z0+(j+v)*20)-l);if(e>m)m=e;}}return m;},CEP=[[.25,.25],[.5,.25],[.25,.5],[.5,.5],[.75,.5],[.5,.75],[.75,.75],[.5,0],[0,.5]];
  let lodX=1e9,lodZ=1e9;
  return{update:scenery(scene,X),cull(x,z,h=0){if(window.Street)Street.cull(x,z);{const w=h<40;if(w!==wallHi){wallHi=w;for(const m of walls)m.renderOrder=w?SO.wall:0;}}fineCull(x,z,Math.max(0,h-30));if(SHR)SHR(x,z,h);for(const c of chunks){const d=Math.hypot(c.c.center.x-x,c.c.center.z-z)-c.c.radius;c.m.visible=d<c.far&&!(c.min>0&&d<c.min)&&!(scene.userData.realShadow&&c.m.material===fShade);}
      /* 35판: 가까운 바닥만 잘게 자른 모양으로(멀어지면 성긴 모양). 40판: 200m 칸마다 따로 바꾼다. 풀밭·지형·길·차선이 한 칸에서는 꼭 같이 바뀌어야 한다(한쪽만 성기면 길이 풀밭에 묻힌다).
         하늘에서 볼 때는 앞쪽 먼 땅까지 내려다보므로 높이를 거리에 넣는 대신 자세히 그리는 거리를 늘린다. 돌려주는 값: 아직 만들 것이 남았으면 참(main.js 가 곧 다시 부른다) */
      const jump=Math.hypot(x-lodX,z-lodZ)>60,up=Math.max(0,h-30),MX=up>10?640:440,t0=performance.now();lodX=x;lodZ=z;let left=false;const redo=new Set();
      for(const q of cells.values()){const d=Math.hypot(Math.max(q.x-x,0,x-q.x-SUB),Math.max(q.z-z,0,z-q.z-SUB),up);if(d>MX+90&&!q.done)continue;if(q.err===undefined)q.err=cellErr(q.x,q.z);
        const F=Math.min(MX,Math.max(70,q.err*520));
        /* 잘게 자른 모양은 가까워질 때 미리 만든다(한 번에 5ms 안에서. 멀리 뛰어 옮겼을 때는 한꺼번에). 아주 멀어지면 버린다 */
        if(d<F+80)while(q.done<q.parts.length){if(!jump&&performance.now()-t0>5){left=true;break;}const o=q.parts[q.done++];o.c.hi=buildHi(o.m,o.c);}
        const near=q.done===q.parts.length&&d<(q.near?F+40:F);
        if(near!==q.near){q.near=near;for(const{m,c}of q.parts){lodShow(m,c,near);redo.add(m);}}
        if(near)for(const{m,c}of q.parts){c.m.visible=m.visible;if(c.m.userData.tw)c.m.userData.tw.visible=m.visible;}
        else if(q.done&&d>F+450){for(const{c}of q.parts)lodDrop(c);q.done=0;}}
      for(const m of redo)lodIndex(m);if(redo.size&&seams)seams();return left;}};
}

/* ---------- 우리 학교: 학교 탐방(hsbrmap)의 층별 평면과 바깥벽 무늬를 그대로 옮겼다 ---------- */
function schoolModel(SC,G,mats,lam){
  const rnd=s=>()=>(s=(s*16807)%2147483647)/2147483647,PANEL=['#2d8fd6','#e3622b','#2e7d4f','#e2a878','#7a2e2a','#2d8fd6','#e2a878','#e3622b'];
  const ft=(base,mortar,o={})=>tex(1024,256,(g,w,h)=>{const R=rnd(o.seed||7);g.fillStyle=base;g.fillRect(0,0,w,h);const bh=o.block||8,bw=o.blockW||26,ca=o.contrast||.1;
    for(let y=0;y<h;y+=bh){const s=(y/bh%2)*bw/2;for(let x=-bw;x<w;x+=bw){const t=R();g.fillStyle=t<.33?'rgba(0,0,0,'+ca+')':t<.66?'rgba(255,255,255,'+ca+')':'rgba(0,0,0,0.02)';g.fillRect(x+s,y,bw-1,bh-1);}}
    g.fillStyle=mortar;for(let y=0;y<h;y+=bh)g.fillRect(0,y+bh-1,w,1);
    if(o.windows!==false){const mw=w/8;for(let m=0;m<8;m++){const x=m*mw;if(o.sparse&&m%2)continue;
      let wy=o.high?h*.18:h*.28,wh=o.high?h*.32:h*.44,wx=x+mw*.12,ww=mw*.56;if(o.small){wy=h*.3;wh=h*.36;wx=x+mw*.32;ww=mw*.36;}
      g.fillStyle=o.frame||'#f4f4f1';g.fillRect(wx-3,wy-3,ww+6,wh+6);
      const gr=g.createLinearGradient(0,wy,0,wy+wh);gr.addColorStop(0,'#5d8db6');gr.addColorStop(.55,'#8fb8d6');gr.addColorStop(1,'#b9d6e8');g.fillStyle=gr;g.fillRect(wx,wy,ww,wh);
      g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.moveTo(wx+ww*.1,wy+wh);g.lineTo(wx+ww*.45,wy);g.lineTo(wx+ww*.62,wy);g.lineTo(wx+ww*.27,wy+wh);g.fill();punch(g,wx,wy,ww,wh,.36+.14*R());
      g.fillStyle=o.frame||'#f4f4f1';g.fillRect(wx+ww/2-1.5,wy,3,wh);g.fillRect(wx,wy+wh*.36,ww,3);g.fillStyle='rgba(0,0,0,.22)';g.fillRect(wx-3,wy+wh+3,ww+6,3);
      if(o.panels){g.fillStyle=PANEL[m%8];g.fillRect(wx+ww+3,wy-3,mw*.2,wh+6);}}}
    g.fillStyle='rgba(0,0,0,0.22)';g.fillRect(0,0,w,3);});
  const RED=['#9c6452','rgba(80,45,36,0.5)'],MET=['#d2d6d9','rgba(120,126,132,0.55)'];
  const DEF={base:['#9a9b9d','rgba(70,70,72,0.35)',{block:32,blockW:64,seed:5}],gst:['#7c7d80','rgba(50,50,54,0.35)',{block:64,blockW:192,seed:93,contrast:.05,windows:false}],
    gstw:['#7c7d80','rgba(50,50,54,0.35)',{block:64,blockW:192,seed:93,contrast:.05}],twr:['#6a6b6f','rgba(40,40,44,0.32)',{windows:false,seed:71,contrast:.11}],
    plain:['#a8604c','rgba(90,50,40,0.5)',{sparse:true,high:true,seed:31}],gsm:['#808186','rgba(50,50,54,0.55)',{small:true,seed:13,contrast:.2}],rbr:[...RED,{windows:false,seed:29,contrast:.16}],
    stone:['#a3a4a6','rgba(70,70,72,0.3)',{block:64,blockW:96,seed:91,contrast:.12,frame:'#5f8f5a'}],grey:['#8d8e92','rgba(60,60,64,0.55)',{panels:true,seed:11}],
    spk:['#a3a3a2','rgba(70,70,72,0.4)',{seed:41,contrast:.3}],gbk:['#7f7f84','rgba(50,50,54,0.5)',{windows:false,seed:17,contrast:.24}],gbkw:['#7f7f84','rgba(50,50,54,0.5)',{seed:17,contrast:.24}],
    bge:['#d5b483','rgba(150,120,80,0.5)',{seed:81,block:64,blockW:128,contrast:.04,panels:true}],met0:[...MET,{seed:53,block:64,blockW:128,contrast:.03,windows:false}],
    metal:[...MET,{seed:53,block:64,blockW:128,contrast:.03,panels:true}],red:[...RED,{panels:true,seed:23}],redn:[...RED,{seed:23}],yel:['#dfc12c','rgba(120,100,10,0.5)',{seed:61,block:64,blockW:128,contrast:.03}],
    glass:['#9cc3de'],gpan:['#d5b483']};
  const TX={glass:()=>tex(256,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#5f93bf');gr.addColorStop(1,'#a9cde6');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.moveTo(20,h);g.lineTo(150,0);g.lineTo(200,0);g.lineTo(70,h);g.fill();g.fillStyle='#e9eef2';for(let x=0;x<w;x+=64)g.fillRect(x,0,4,h);g.fillRect(0,0,w,6);g.fillRect(0,h/2,w,4);}),
    gpan:()=>tex(1024,256,(g,w,h)=>{const R=rnd(97),mw=w/8,CL=['#2f3d6b','#9c4a30','#e0a92e','#7fa04a','#9a9a9a','#2f3d6b','#c06a3a','#9a9a9a'];g.fillStyle='#d5b483';g.fillRect(0,0,w,h);g.strokeStyle='rgba(150,120,80,0.45)';g.lineWidth=1.5;
      for(let y=0;y<=h;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}for(let x=0;x<=w;x+=mw/3){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
      for(let m=0;m<8;m++){const x=m*mw;g.fillStyle='#cfd3d6';g.fillRect(x,0,mw*.2,h);g.strokeStyle='rgba(120,126,132,0.6)';g.strokeRect(x+.5,0,mw*.2-1,h);for(let y=0;y<h;y+=64){g.fillStyle='rgba(120,126,132,0.5)';g.fillRect(x,y,mw*.2,1.5);}
        if(R()<.7){const y=Math.floor(R()*6)*32+16;g.fillStyle=CL[m];g.fillRect(x+mw*.2,y,mw*.8,22);}}}),
    /* 노란 상자의 안뜰 쪽 면: 큰 유리벽, 주황 판, 맨 위 학교 이름 */
    yt:()=>tex(1024,512,(c,w,h)=>{c.fillStyle='#e9b61f';c.fillRect(0,0,w,h);c.strokeStyle='rgba(120,90,0,0.35)';c.lineWidth=2;for(let i=0;i<=16;i++){c.beginPath();c.moveTo(i*64,0);c.lineTo(i*64,h);c.stroke();}[40,80,470].forEach(y=>{c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();});
      const gr=c.createLinearGradient(0,80,0,428);gr.addColorStop(0,'#6f9fca');gr.addColorStop(1,'#b3d0e6');c.fillStyle=gr;c.fillRect(50,80,500,348);c.strokeStyle='#eef1f3';c.lineWidth=4;for(let i=0;i<=8;i++){c.beginPath();c.moveTo(50+i*62.5,80);c.lineTo(50+i*62.5,428);c.stroke();}for(let i=0;i<=6;i++){c.beginPath();c.moveTo(50,80+i*58);c.lineTo(550,80+i*58);c.stroke();}
      c.fillStyle='#b5603a';c.fillRect(552,102,413,326);
      [[590,150,92,62],[709,150,96,118],[866,154,56,62]].forEach(p=>{c.fillStyle='#bcd6ea';c.fillRect(p[0],p[1],p[2],p[3]);c.strokeStyle='#e0895a';c.lineWidth=6;c.strokeRect(p[0]-3,p[1]-3,p[2]+6,p[3]+6);c.strokeStyle='#eef1f3';c.lineWidth=3;c.beginPath();c.moveTo(p[0]+p[2]/2,p[1]);c.lineTo(p[0]+p[2]/2,p[1]+p[3]);c.moveTo(p[0],p[1]+p[3]*.45);c.lineTo(p[0]+p[2],p[1]+p[3]*.45);c.stroke();});
      c.fillStyle='#e0895a';c.fillRect(552,316,413,6);const g2=c.createLinearGradient(0,326,0,426);g2.addColorStop(0,'#86b0d2');g2.addColorStop(1,'#c4dcea');c.fillStyle=g2;c.fillRect(588,326,374,100);c.strokeStyle='#eef1f3';c.lineWidth=4;c.strokeRect(588,326,374,100);for(let i=1;i<9;i++){c.beginPath();c.moveTo(588+i*41.6,326);c.lineTo(588+i*41.6,426);c.stroke();}c.beginPath();c.moveTo(588,362);c.lineTo(962,362);c.stroke();
      c.fillStyle='#d9dcdf';c.fillRect(978,70,7,442);c.fillStyle='#1c2f5a';c.beginPath();c.arc(694,62,22,0,7);c.fill();c.fillStyle='#f2c230';c.beginPath();c.arc(694,62,11,0,7);c.fill();c.fillStyle='#1c2f5a';c.font='700 40px "Noto Sans KR","Malgun Gothic",sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillText('화성바른초등학교',724,64);},false),
    kin:()=>tex(512,88,(c,w,h)=>{c.fillStyle='#f0703a';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='700 58px "Noto Sans KR","Malgun Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('병설유치원',w/2,h/2+3);},false),
    /* 글자 탑 옆면: 짙은 회색 섞임 벽돌(가로 세로 4m를 되풀이) */
    twb:()=>tex(512,512,(c,w,h)=>{const R=rnd(71),P=['#5a5a60','#66666c','#6c6c72','#727278','#7e7e84','#8c8c92','#4e4e54','#9a9aa0','#6c6c72','#66666c'];c.fillStyle='#515156';c.fillRect(0,0,w,h);
      for(let y=0,j=0;y<h;y+=8,j++)for(let x=(j%2?-16:0);x<w;x+=32){c.fillStyle=P[Math.floor(R()*P.length)];c.fillRect(x+1,y+1,30,6.4);}}),
    /* 글자 탑 앞면(선생님이 주신 사진 참고): 왼쪽 세로 유리, 둥근 학교 표지, 세로 글자, 맨 아래 회색 돌판과 문 */
    twf:()=>tex(512,2048,(c,w,h)=>{const R=rnd(73),P=['#5a5a60','#66666c','#6c6c72','#727278','#7e7e84','#8c8c92','#4e4e54','#9a9aa0','#6c6c72','#66666c'],SB=1686;c.fillStyle='#515156';c.fillRect(0,0,w,h);
      for(let y=0,j=0;y<SB;y+=7.5,j++)for(let x=(j%2?-11:0);x<w;x+=22){c.fillStyle=P[Math.floor(R()*P.length)];c.fillRect(x+1,y+1,20.4,6);}
      c.fillStyle='#b9bcc0';c.fillRect(0,0,w,16);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(0,16,w,4);
      /* 돌판 아랫단 */
      c.fillStyle='#8d8e91';c.fillRect(0,SB,w,h-SB);c.strokeStyle='rgba(60,60,64,.45)';c.lineWidth=2;for(let y=SB;y<h;y+=90){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}for(let x=0;x<w;x+=128){c.beginPath();c.moveTo(x,SB);c.lineTo(x,h);c.stroke();}c.fillStyle='rgba(0,0,0,.28)';c.fillRect(0,SB-5,w,5);
      c.fillStyle='#55585d';c.fillRect(300,1812,150,236);c.fillStyle='#e9ebed';c.fillRect(308,1820,134,228);c.fillStyle='#55585d';c.fillRect(373,1820,4,228);c.fillStyle='#2b62b3';c.fillRect(462,1850,34,46);
      /* 세로 유리: 밝은 금속 틀, 가로 살, 한 칸 걸러 가운데 세로 살 */
      const gx=14,gw=124,gy=330,gh=1690;c.fillStyle='#c3c6ca';c.fillRect(gx-7,gy-7,gw+14,gh+14);const gr=c.createLinearGradient(0,gy,0,gy+gh);gr.addColorStop(0,'#7389a6');gr.addColorStop(.5,'#4a5c76');gr.addColorStop(1,'#62788f');c.fillStyle=gr;c.fillRect(gx,gy,gw,gh);
      c.fillStyle='rgba(255,255,255,.13)';for(let y=gy+40;y<gy+gh;y+=330){c.beginPath();c.moveTo(gx,y+150);c.lineTo(gx+gw,y);c.lineTo(gx+gw,y+70);c.lineTo(gx,y+220);c.fill();}punch(c,gx,gy,gw,gh,.42);
      c.fillStyle='#c3c6ca';for(let y=gy,j=0;y<gy+gh;y+=94,j++){c.fillRect(gx,y-3,gw,6);if(j%2)c.fillRect(gx+gw/2-3,y,6,94);}
      /* 둥근 학교 표지와 세로 글자 */
      const tx=326;c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.arc(tx+3,394,44,0,7);c.fill();c.fillStyle='#f1f1ee';c.beginPath();c.arc(tx,390,44,0,7);c.fill();c.fillStyle='#27356a';c.beginPath();c.arc(tx,390,38,0,7);c.fill();c.strokeStyle='#f1f1ee';c.lineWidth=3;c.beginPath();c.arc(tx,390,28,0,7);c.stroke();
      c.fillStyle='#f1f1ee';for(let i=0;i<5;i++){const a=i*1.2566-1.5708;c.beginPath();c.arc(tx+Math.cos(a)*10,386+Math.sin(a)*10,7,0,7);c.fill();}c.fillStyle='#e9c84a';c.beginPath();c.arc(tx,386,6,0,7);c.fill();c.fillStyle='#4f9a5a';c.fillRect(tx-2,396,4,14);
      c.font='700 104px "Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';c.textAlign='center';c.textBaseline='middle';[...'화성바른초등학교'].forEach((t,i)=>{const y=520+i*119;c.fillStyle='rgba(0,0,0,.38)';c.fillText(t,tx+4,y+4);c.fillStyle='#f3f3f0';c.fillText(t,tx,y);});},false),
    twr:()=>tex(128,1024,(c,w,h)=>{c.fillStyle='#6a6b6f';c.fillRect(0,0,w,h);c.fillStyle='#f4f1e6';c.font='700 92px "Noto Sans KR","Malgun Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';[...'화성바른초등학교'].forEach((t,i)=>c.fillText(t,w/2,70+i*126));},false)};
  const FH=SC.fh,W=[255,255,255],used=new Set();let cx=0,cz=0,n=0,lo=1e9,hi=-1e9;
  for(const w of SC.walls){if(w[0])continue;cx+=w[1];cz+=w[2];n++;const y=hillAt(w[1],w[2]);lo=Math.min(lo,y);hi=Math.max(hi,y);}cx/=n;cz/=n;const mine=blds.find(b=>b.t==='mine'&&b.y0!==undefined),yb=mine?mine.y0:lo+(hi-lo)*.7;
  const g=k=>{if(k!=='plain'&&!mats[k]){const d=k.slice(3);mats[k]=lam(TX[d]?TX[d]():ft(...DEF[d]));if(window.Gfx&&d!=='kin'&&d!=='twr')Gfx.glassy(mats[k]);}const q=G(k,cx,cz);q.base=yb;used.add(q);return q;};
  /* 바깥쪽이 (dz,-dx)인 선분 a→b에 벽을 세운다: 밖에서 볼 때 그림이 왼쪽에서 오른쪽으로 놓인다 */
  const wall=(k,a,b,c,d,y0,y1,u,col,off=0)=>{const l=Math.hypot(c-a,d-b)||1,nx=(d-b)/l,nz=-(c-a)/l;g(k).wall(c+nx*off,d+nz*off,a+nx*off,b+nz*off,y0,y1,nx,nz,0,u,0,1,col||W);};
  const quad=(q,y,col,ny=1)=>{const P=g('plain'),k=P.v(q[0],y,q[1],0,ny,0,0,0,col);P.v(q[2],y,q[3],0,ny,0,0,0,col);P.v(q[4],y,q[5],0,ny,0,0,0,col);P.v(q[6],y,q[7],0,ny,0,0,0,col);P.i.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2);};
  /* 점들을 바깥쪽이 (dz,-dx)가 되는 차례로 돌려놓는다 */
  const turn=p=>{let s=0;for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length;s+=p[i]*p[j+1]-p[j]*p[i+1];}if(s>0)return p;const o=[];for(let i=p.length-2;i>=0;i-=2)o.push(p[i],p[i+1]);return o;};
  const NOW={gst:1,twr:1,rbr:1,gbk:1,met0:1,gpan:1},CAP=C('#c4c7cb'),ROOF=C('#8b9196');
  if(yb-lo>.2)for(const w of SC.walls)if(!w[0])wall('plain',w[1],w[2],w[3],w[4],lo-yb-.6,0,1,[141,138,132]);
  for(const w of SC.walls){const f=w[0],k=SC.kinds[w[5]],l=Math.hypot(w[3]-w[1],w[4]-w[2]),y0=f*FH,y1=y0+FH;
    if(k==='glass')wall('sk_glass',w[1],w[2],w[3],w[4],y0,y1,l/4.5);
    else if(!NOW[k]&&l<1.6)wall('plain',w[1],w[2],w[3],w[4],y0,y1,1,C(DEF[k][0]));
    else wall('sk_'+k,w[1],w[2],w[3],w[4],y0,y1,NOW[k]?l/17:Math.max(1,Math.round(l/2.125))/8);}
  for(const w of SC.caps){const y=(w[0]+1)*FH,l=Math.hypot(w[3]-w[1],w[4]-w[2])||1,nx=(w[4]-w[2])/l,nz=-(w[3]-w[1])/l,t=.22;
    wall('plainO1',w[1],w[2],w[3],w[4],y,y+.9,1,CAP,.03);wall('plain',w[3]-nx*t,w[4]-nz*t,w[1]-nx*t,w[2]-nz*t,y,y+.9,1,CAP.map(v=>v*.8));
    quad([w[1]+nx*.03,w[2]+nz*.03,w[3]+nx*.03,w[4]+nz*.03,w[3]-nx*t,w[4]-nz*t,w[1]-nx*t,w[2]-nz*t],y+.9,CAP);}
  for(const r of SC.roofs)quad(r.slice(1),(r[0]+1)*FH+.02,ROOF);
  /* 노란 상자(도서관 쪽): 기둥 위에 떠 있고, 안뜰 쪽 면에 유리벽과 학교 이름 */
  {const p=SC.yellow,YT=FH*3.15,YC=C('#e9b61f'),m=p.length/2,o=turn(p);let far=-1e9,fi=0;
    for(let i=0;i<m;i++){const j=(i+1)%m,l=Math.hypot(o[j*2]-o[i*2],o[j*2+1]-o[i*2+1]),e=(o[i*2]+o[j*2])/2;if(l>15&&e>far){far=e;fi=i;}}
    for(let i=0;i<m;i++){const j=(i+1)%m,a=o[i*2],b=o[i*2+1],c=o[j*2],d=o[j*2+1];if(i===fi)wall('sk_yt',a,b,c,d,FH,YT,1);else wall('plain',a,b,c,d,FH,YT,1,YC);}
    quad(p,YT,C('#d9a81a'));quad(p,FH,C('#55585e'),-1);const cy=new T.CylinderGeometry(.42,.42,1,12);for(let i=0;i<SC.ycol.length;i+=2)g('plain').shape(cy,SC.ycol[i],FH/2,SC.ycol[i+1],1,FH,1,C('#f2c230'));}
  /* 병설유치원: 붉은 벽돌 낮은 건물과 주황 이름판 */
  {const o=turn(SC.kinder),m=4;let si=0,sz=-1e9;for(let i=0;i<m;i++){const j=(i+1)%m,a=o[i*2],b=o[i*2+1],c=o[j*2],d=o[j*2+1],l=Math.hypot(c-a,d-b);wall('sk_plain',a,b,c,d,0,4.4,Math.max(1,Math.round(l/2.125))/8);wall('plain',a,b,c,d,lo-yb-.6,0,1,[141,138,132]);if(b+d>sz){sz=b+d;si=i;}}
    quad(SC.kinder,4.42,C('#8c9096'));const j=(si+1)%m,a=o[si*2],b=o[si*2+1],c=o[j*2],d=o[j*2+1],l=Math.hypot(c-a,d-b),t0=.12,t1=t0+6.4/l;wall('sk_kin',a+(c-a)*t0,b+(d-b)*t0,a+(c-a)*t1,b+(d-b)*t1,3,4.1,1,W,.08);}
  /* 정문 쪽 글자 탑(선생님이 주신 사진 참고): 본관보다 높이 솟은 짙은 회색 벽돌 탑.
     앞면 왼쪽에 세로로 긴 유리, 오른쪽에 둥근 학교 표지와 세로 글자, 맨 아래는 회색 돌판과 작은 차양. 높이와 깊이는 사진을 보고 어림했다 */
  {const tw=SC.walls.find(w=>w[0]===4&&SC.kinds[w[5]]==='twr')||[4,26.74,-26.37,31.4,-26.44],xw=Math.min(tw[1],tw[3])-.07,xe=Math.max(tw[1],tw[3])+.2,zn=Math.min(tw[2],tw[4])-.08,zs=zn+7.9,zr=zn+2.02,HT=FH*5.65,ST=C('#8d8e91');
    /* 벽돌 면: 4m마다 무늬를 되풀이한다 */
    const bw=(a,b,c,d,y0,y1)=>{const l=Math.hypot(c-a,d-b)||1,nx=(d-b)/l,nz=-(c-a)/l;g('sk_twb').wall(c,d,a,b,y0,y1,nx,nz,0,l/4,y0/4,y1/4,W);};
    wall('sk_twf',xw,zn,xe,zn,0,HT,1);
    wall('plain',xe,zn,xe,zs,0,FH,1,ST);bw(xe,zn,xe,zs,FH,HT);
    wall('plain',xw,zr,xw,zn,0,FH,1,ST);bw(xw,zr,xw,zn,FH,FH*4);bw(xw,zs,xw,zn,FH*4,HT);bw(xe,zs,xw,zs,FH*5,HT);
    /* 꼭대기 덮개와 지붕 */
    for(const[a,b,c,d]of[[xw,zn,xe,zn],[xe,zn,xe,zs],[xe,zs,xw,zs],[xw,zs,xw,zn]])wall('plainO1',a,b,c,d,HT-.16,HT+.06,1,CAP,.05);quad([xw-.05,zn-.05,xe+.05,zn-.05,xe+.05,zs+.05,xw-.05,zs+.05],HT+.06,ROOF);
    /* 문 위 작은 차양과 옆면의 빗물관 */
    g('plain').box(xw+1.35,2.86,zn-.62,2.3,.2,1.25,C('#9da1a6'));g('plain').box(xw+1.35,2.8,zn-.62,2.1,.06,1.05,C('#6f7378'));
    for(const z of[zn+2.6,zn+5.6])g('plain').box(xe+.09,0,z,.12,HT-.3,.12,C('#b3b6ba'));}
  for(const q of used)q.base=null;
}

/* 건물은 바닥을 평평하게 두고 통째로 땅 높이에 올린다. 비탈진 쪽은 아래로 기초 벽을 내린다 */
function building(b,G){let lo=1e9,hi=-1e9;const p=b.g[0];for(let i=0;i<p.length;i+=2){const y=hillAt(p[i],p[i+1]);if(y<lo)lo=y;if(y>hi)hi=y;}if(b.gl!==undefined)lo=Math.min(lo,b.gl);
  /* 35판: 바닥 높이는 터 높이(b.y0). 터를 고르면서 정한 값이라 땅과 맞는다 */
  const yb=b.y0!==undefined?b.y0:(lo+hi)/2,touched=new Set(),G2=(n,x,z)=>{const q=G(n,x,z);if(n!=='shade'){q.base=yb;touched.add(q);}return q;};
  try{if(yb-lo>.12){const P=G2('plain',(b.b[0]+b.b[2])/2,(b.b[1]+b.b[3])/2),d=yb-lo+.6,col=[141,138,132];for(const r of b.g){const m=r.length/2;for(let i=0;i<m;i++){const j=(i+1)%m,a=r[i*2],c=r[i*2+1],e=r[j*2],f=r[j*2+1],l=Math.hypot(e-a,f-c);if(l>.05)P.wall(e,f,a,c,-d,0,(f-c)/l,-(e-a)/l,0,1,0,1,col);}}}
    building0(b,G2);}finally{for(const q of touched)q.base=null;}}
function building0(b,G){
  /* 33판: 따로 지은 정밀 건물(js/landmarks.js)이 있으면 그것으로 짓는다 */
  if(b.lm&&window.Landmarks&&Landmarks[b.lm]&&Landmarks[b.lm](b,G,LMAPI)!==false)return;
  const p=b.g[0],cx=(b.b[0]+b.b[2])/2,cz=(b.b[1]+b.b[3])/2,g=n=>G(n,cx,cz),h=b.h,c=b.c,n=p.length/2;let P=g('plain');let par=false;      /* 38판(4차): 건물 종류별 코드가 난간 벽을 이미 그렸으면 참. 맨 아래 '옥상과 난간'이 같은 자리에 한 장을 더 그리지 않게 한다(겹쳐서 깜박이던 것) */
  const PO=k=>k>0?g('plainO'+(k<.065?1:k<.105?2:k<.145?3:4)):P;      /* 벽 앞에 k 미터 띄워 덧대는 판이 들어갈 묶음 */
  /* 바닥 그림자 */
  {const s=g('shade'),k=Math.min(h,60)*.42,sx=-k*.62,sz=-k*.78;for(let i=0;i<n;i++){const j=(i+1)%n,a=p[i*2],d=p[i*2+1],e=p[j*2],f=p[j*2+1],q=s.v(a,0,d,0,1,0,0,0,[0,0,0]);s.v(e,0,f,0,1,0,0,0,[0,0,0]);s.v(e+sx,0,f+sz,0,1,0,0,0,[0,0,0]);s.v(a+sx,0,d+sz,0,1,0,0,0,[0,0,0]);s.i.push(q,q+1,q+2,q,q+2,q+3);}
    s.flat([p.map((v,i)=>v+(i%2?sz:sx))],0,[0,0,0]);}
  const edges=[];let mx=0;
  for(const r of b.g){const m=r.length/2;for(let i=0;i<m;i++){const j=(i+1)%m,a=r[i*2],d=r[i*2+1],e=r[j*2],f=r[j*2+1],l=Math.hypot(e-a,f-d);if(l<.05)continue;mx=Math.max(mx,l);
    /* 데이터는 x-z 평면에서 양의 방향으로 돈다: 바깥쪽은 (dz,-dx). 앞면이 바깥을 보도록 끝점을 바꿔 넣는다 */
    edges.push([e,f,a,d,l,(f-d)/l,-(e-a)/l,r===p?i:-1]);}}
  const W=(m,e,y0,y1,bay,fh,col)=>{const u=Math.max(1,Math.round(e[4]/bay));g(m).wall(e[0],e[1],e[2],e[3],y0,y1,e[5],e[6],0,u/4,y0/fh/4,y1/fh/4,col);};
  const sty=b.st&&b.st.type!=='town'?b.st:null,sac=sty&&sty.accents,w=C(sty&&(sty.walls?sty.walls[Math.floor(rand(cx*1.31+7.7,cz*.73+3.1)*sty.walls.length)]:sty.wall)||WHT[c]),      /* 39판: walls = 동마다 벽 색을 섞는 단지(조사 답 A4) */
    ac=C(sac?sac[Math.floor(rand(cx,cz)*sac.length)]:ACC[c]),st=C(sty&&sty.base||STN[c]),mix=(a,k)=>a.map(v=>v+(255-v)*k),acw=mix(ac,.3),stw=mix(st,sty&&sty.baseMix!==undefined?sty.baseMix:.35);let roof=C('#a9aaa6');      /* 39.1판: baseMix = 아래층 색을 얼마나 밝게 섞을지 */
  /* 벽에서 튀어나온 덩어리(기둥, 처마, 간판): 앞면과 양옆, 위아래를 만든다 */
  const Q4=(pts,y,ny,col)=>{const k=P.v(pts[0],y,pts[1],0,ny,0,0,0,col);P.v(pts[2],y,pts[3],0,ny,0,0,0,col);P.v(pts[4],y,pts[5],0,ny,0,0,0,col);P.v(pts[6],y,pts[7],0,ny,0,0,0,col);P.i.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2);};
  const OUT=(e,t0,t1,y0,y1,d,cf,cs)=>{cs=cs||cf.map(v=>v*.82);const dx=(e[2]-e[0])/e[4],dz=(e[3]-e[1])/e[4],ax=e[0]+(e[2]-e[0])*t0,az=e[1]+(e[3]-e[1])*t0,bx=e[0]+(e[2]-e[0])*t1,bz=e[1]+(e[3]-e[1])*t1,fx=e[5]*d,fz=e[6]*d;
    P.wall(ax+fx,az+fz,bx+fx,bz+fz,y0,y1,e[5],e[6],0,1,0,1,cf);P.wall(ax,az,ax+fx,az+fz,y0,y1,-dx,-dz,0,1,0,1,cs);P.wall(bx+fx,bz+fz,bx,bz,y0,y1,dx,dz,0,1,0,1,cs);
    Q4([ax,az,bx,bz,bx+fx,bz+fz,ax+fx,az+fz],y1,1,cf);Q4([ax,az,bx,bz,bx+fx,bz+fz,ax+fx,az+fz],y0,-1,cs);};
  if(b.st&&['fire','police','post'].includes(b.st.type)){
    /* 소방서, 지구대, 우체국: 찻길에 가장 가까운 긴 벽을 앞면으로 삼아 간판과 문을 단다 */
    const ty=b.st.type,wl=C(b.st.wall),dk=C('#2c2e33'),gl=C('#3d4650'),red=C('#c8322b');let fr=null,fd=1e9;
    for(const e of edges){if(e[4]<mx*.55)continue;const qx=(e[0]+e[2])/2+e[5]*8,qz=(e[1]+e[3])/2+e[6]*8;let d=1e9;for(const rd of roads){if(rd.k>4||qx<rd.b[0]-60||qx>rd.b[2]+60||qz<rd.b[1]-60||qz>rd.b[3]+60)continue;for(let i=0;i+3<rd.p.length;i+=2)d=Math.min(d,segD(qx,qz,rd.p[i],rd.p[i+1],rd.p[i+2],rd.p[i+3])[0]);}if(d<fd){fd=d;fr=e;}}
    for(const e of edges){const cut=(t0,t1)=>[e[0]+(e[2]-e[0])*t0,e[1]+(e[3]-e[1])*t0,e[0]+(e[2]-e[0])*t1,e[1]+(e[3]-e[1])*t1],pw=(t0,t1,y0,y1,c2,k=.05)=>{const q=cut(t0,t1);PO(k).wall(q[0]+e[5]*k,q[1]+e[6]*k,q[2]+e[5]*k,q[3]+e[6]*k,y0,y1,e[5],e[6],0,1,0,1,c2);};
      pw(0,1,0,h,wl,0);const nw=Math.max(1,Math.round(e[4]/3.2)),fl=Math.round(h/3.6);
      if(e!==fr){if(e[4]>4)for(let f=0;f<fl;f++)for(let i=0;i<nw;i++)pw((i+.3)/nw,(i+.7)/nw,f*3.6+1.1,f*3.6+2.5,gl);continue;}
      if(ty==='fire'){const G2=C('#505358');pw(0,.6,0,h+.6,G2,.06);for(let i=0;i<3;i++){const a=.1+i*.165;pw(a,a+.13,0,3.7,dk,.09);pw(a+.02,a+.11,.5,2.6,red,.11);pw(a+.03,a+.1,1.7,2.4,C('#a8c4d8'),.13);}
        pw(.6,1,3.6,h,C('#3a3d42'),.06);for(let i=0;i<4;i++)pw(.78+i*.05,.81+i*.05,.9,2.7,gl);pw(.68,.75,0,h+.3,red,.12);pw(.695,.735,0,2.4,gl,.14);
        const dg=g('digit'),o=.14,x=t=>e[0]+(e[2]-e[0])*t+e[5]*o,z=t=>e[1]+(e[3]-e[1])*t+e[6]*o;[1,1,9].forEach((d,i)=>{const t0=.03+i*1.5/e[4],t1=t0+1.5/e[4];dg.wall(x(t0),z(t0),x(t1),z(t1),h-2.4,h-.4,e[5],e[6],(d+.08)/10,(d+.92)/10,0,1,red);});}
      else if(ty==='police'){pw(.62,1,2.6,h+.5,dk,.08);for(let i=0;i<nw;i++){pw((i+.3)/nw,(i+.7)/nw,4.7,6,gl,.1);if(i/nw<.25||i/nw>.55)pw((i+.3)/nw,(i+.7)/nw,1.1,2.5,gl,.1);}
        pw(.3,.52,0,2.6,dk,.08);pw(.27,.55,2.6,3.5,C('#2748b0'),.14);pw(.3,.33,2.8,3.3,[255,255,255],.16);}
      else{/* 우체국: 연두와 흰색 마름모 판, 유리 띠, 붉은 간판 */const ya=C('#d3d5a2'),yb=C('#ecebe4');pw(0,1,0,3.6,gl,.05);const nx=Math.max(4,Math.round(e[4]*.62/3)),ny=Math.max(2,Math.round((h-3.9)/3));
        for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const a=.36+i*.64/nx,y0=3.9+j*(h-3.9)/ny;pw(a,a+.64/nx,y0,y0+(h-3.9)/ny,(i+j)%2?ya:yb,.08);if(j%2===0&&i%2)pw(a+.2/nx,a+.38/nx,y0+.7,y0+2.2,gl,.11);}
        pw(.28,.36,0,h-.6,C('#6f9fc8'),.07);pw(.06,.2,h-3.6,h-1.6,red,.1);pw(.6,.76,2.7,3.5,red,.14);}}
    P.flat(b.g,h,C('#b9b6ae'));
    if(ty==='fire'){const q=inner(b)||[cx,cz,0];for(const u of[-3,3]){P.box(q[0]+u,h,q[1],3,4.5,3,C('#34373b'),q[2]);}g('solar').flat([[cx-5,cz-3,cx+5,cz-3,cx+5,cz+3,cx-5,cz+3]],h+.15,[255,255,255],.5);}
    else{const q=inner(b);if(q)P.box(q[0],h,q[1],Math.min(8,mx*.3),3,5,wl,q[2]);}
    return;}
  if(b.st&&b.st.type==='civic'){
    /* 관공서: 밝은 판 벽, 갈색 나무 살 판, 붉은 포인트 벽, 어두운 띠창 */
    const s2=b.st,wl=C(s2.wall),wd=C(s2.wood||'#6b4636'),rd=C(s2.accents[0]),dk=C('#3d4650'),big=edges.reduce((a,e)=>e[4]>a[4]?e:a);
    for(const e of edges){const cut=(t0,t1)=>[e[0]+(e[2]-e[0])*t0,e[1]+(e[3]-e[1])*t0,e[0]+(e[2]-e[0])*t1,e[1]+(e[3]-e[1])*t1],pw=(q,y0,y1,c2,k=.05)=>PO(k).wall(q[0]+e[5]*k,q[1]+e[6]*k,q[2]+e[5]*k,q[3]+e[6]*k,y0,y1,e[5],e[6],0,1,0,1,c2);
      pw(cut(0,1),0,h,wl,0);
      if(e[4]>6){const fl=Math.round(h/3.6);for(let f=0;f<fl;f++)pw(cut(.06,.94),f*3.6+1.1,f*3.6+2.6,dk);
        if(e[4]>12){pw(cut(.18,.42),3.4,h-.2,wd,.1);if(e[4]>30)pw(cut(.7,.86),3.4,h-.2,wd,.1);}
        if(e===big){pw(cut(.5,.58),0,h+1.2,rd,.14);pw(cut(.52,.56),1,h-.6,dk,.17);}}}
    P.flat(b.g,h,C('#b9b6ae'));return;}
  if(b.t==='park'){
    /* 공원 건물: 밝은 회색 벽에 나무색 판, 평평한 지붕 */
    const wl=C('#dcdad3'),wd=C('#7a5a44'),dk=C('#55585c');
    for(const e of edges){const cut=(t0,t1)=>[e[0]+(e[2]-e[0])*t0,e[1]+(e[3]-e[1])*t0,e[0]+(e[2]-e[0])*t1,e[1]+(e[3]-e[1])*t1];const pw=(q,y0,y1,c2,o=0)=>PO(o).wall(q[0]+e[5]*o,q[1]+e[6]*o,q[2]+e[5]*o,q[3]+e[6]*o,y0,y1,e[5],e[6],0,1,0,1,c2);
      pw(cut(0,1),0,h,wl);if(e[4]>7){pw(cut(.3,.55),0,h-.5,wd,.04);pw(cut(.38,.47),0,2.2,dk,.07);}pw(cut(0,1),h-.4,h+.3,dk,.05);}
    P.flat(b.g,h+.3,C(b.c?'#4f8fd0':'#c9c1ae'));return;}
  if(b.st&&b.st.type==='town'){
    /* 연립주택: 밝은 벽, 벽돌 1층과 기둥, 태양광 지붕 */
    const st=b.st,wl=C(st.wall),acs=st.accents,k0=Math.floor(rand(cx,cz)*acs.length),ac1=C(acs[k0]),dk=C('#4a4d52');
    for(const e of edges){const cut=(t0,t1)=>[e[0]+(e[2]-e[0])*t0,e[1]+(e[3]-e[1])*t0,e[0]+(e[2]-e[0])*t1,e[1]+(e[3]-e[1])*t1,e[4]*(t1-t0),e[5],e[6]];
      if(e[4]<5){W('house',e,0,h,3.4,3.2,wl);continue;}
      /* 집마다: 1층은 벽돌, 위는 밝은 벽, 집 사이에 벽돌 기둥, 3층에 테라스 난간 */
      const n=Math.max(1,Math.round(e[4]/6.5)),bk=C(st.brick||acs[0]),o=.05,pw=(q,y0,y1,c2,k=o)=>PO(k).wall(q[0]+e[5]*k,q[1]+e[6]*k,q[2]+e[5]*k,q[3]+e[6]*k,y0,y1,e[5],e[6],0,1,0,1,c2);
      W('house',e,0,3.2,3.4,3.2,bk);W('house',e,3.2,h,3.4,3.2,wl);
      for(let i=0;i<n;i++){const a=i/n,z=(i+1)/n,pz=.9/e[4];pw(cut(z-pz,z),0,h-2.2,bk);pw(cut(a+.3/n,z-pz-.3/n),h-3.15,h-2.4,dk,.12);
        if(rand(cx+i,cz)<.3)pw(cut(a+.1/n,a+.3/n),3.4,6.2,ac1);}
      PO(.03).wall(e[0]+e[5]*.03,e[1]+e[6]*.03,e[2]+e[5]*.03,e[3]+e[6]*.03,h-.35,h+.25,e[5],e[6],0,1,0,1,dk);}
    if(st.roof==='solar')g('solar').flat(b.g,h+.25,[255,255,255],.5);else P.flat(b.g,h+.25,C('#5a5f66'));
    return;}
  if(b.t==='apt'&&b.o&&b.o.al&&window.AptLooks){AptLooks.draw({b,g,C,edges,P});return;}      /* 46판: 벽마다 무늬를 정해 준 동(js/aptlooks.js) */
  if(b.t==='apt'){
    const fh=2.9,base=Math.min(fh*(sty&&sty.baseF||2),h*.3),faceC=e=>sty&&sty.faces?C(sty.faces[Math.abs(e[5])>Math.abs(e[6])?0:1]):w,      /* 39.1판: baseF = 아래층 색을 칠할 층 수, faces = 동서 면과 남북 면의 벽 색 */
      tp=h>30?h-fh*3:h,no=(b.n.match(/^(?:제)?(\d{3,4})동?$/)||[])[1];let best=null;
    /* 긴 방향을 찾아 앞뒤에는 창문, 양 끝에는 민무늬 벽을 둔다 */
    let sx=0,sy=0;for(const e of edges){const t=2*Math.atan2(e[3]-e[1],e[2]-e[0]);sx+=e[4]*e[4]*Math.cos(t);sy+=e[4]*e[4]*Math.sin(t);}
    const ax=Math.atan2(sy,sx)/2,ux=Math.cos(ax),uz=Math.sin(ax);let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(let i=0;i<p.length;i+=2){const q=p[i]*ux+p[i+1]*uz,r=p[i+1]*ux-p[i]*uz;a0=Math.min(a0,q);a1=Math.max(a1,q);b0=Math.min(b0,r);b1=Math.max(b1,r);}
    /* 40판: ㄱ자·V자 동의 날개 끝(짧은 벽)은 창 없는 옆면으로 두고 동 번호를 붙인다(단지 꾸미기 표의 vends. 39판 로드뷰 조사 '옆 벽은 흰 큰 판, 꼭대기 가까이 짙은 숫자') */
    const VE=new Set();if(sty&&sty.vends){let ar=0;for(let i=0;i<n;i++){const j=(i+1)%n;ar+=p[i*2]*p[j*2+1]-p[j*2]*p[i*2+1];}const cv=i=>{const a=(i+n-1)%n,j=(i+1)%n;return((p[i*2]-p[a*2])*(p[j*2+1]-p[i*2+1])-(p[i*2+1]-p[a*2+1])*(p[j*2]-p[i*2]))*ar>0;};for(const e of edges)if(e[7]>=0&&e[4]>7&&e[4]<16&&cv(e[7])&&cv((e[7]+1)%n))VE.add(e);}
    const slab=(a1-a0)>(b1-b0)*1.3,isWin=e=>VE.has(e)?false:slab&&Math.abs(e[5]*ux+e[6]*uz)>.75?e[4]>18:e[4]>(slab?2.4:5),ends=[];
    const endc=sty&&sty.end?C(sty.end):w,split=sty&&sty.split&&h>fh*7?Math.max(2,Math.round(h*sty.split/fh))*fh:0,low=sty&&sty.low?C(sty.low):stw,
      foot=split&&sty.foot?Math.min(sty.foot*fh,split-fh):0,stf=mix(st,.24),ste=mix(st,.12);      /* 38판: foot = 맨 아래 몇 층을 아래층 색(base)으로 칠할지(로드뷰에서 본 짙은 회색 저층부) */
    /* 입체: 두 칸씩 앞으로 튀어나온 발코니 기둥(앞면은 창 그림, 옆과 위아래는 민무늬) */
    const BD=.85,sd=w.map(v=>v*.84),quad=(pts,y,ny,col)=>{const k=P.v(pts[0],y,pts[1],0,ny,0,0,0,col);P.v(pts[2],y,pts[3],0,ny,0,0,0,col);P.v(pts[4],y,pts[5],0,ny,0,0,0,col);P.v(pts[6],y,pts[7],0,ny,0,0,0,col);P.i.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2);};
    const sw=(e,ax2,az2,bx2,bz2,mx2,mz2,y0,y1,col)=>{const cr=(e[2]-e[0])*e[6]-(e[3]-e[1])*e[5],c2=(bx2-ax2)*mz2-(bz2-az2)*mx2;if(cr*c2>0)P.wall(ax2,az2,bx2,bz2,y0,y1,mx2,mz2,0,1,0,1,col);else P.wall(bx2,bz2,ax2,az2,y0,y1,mx2,mz2,0,1,0,1,col);};
    const bayCols=(e,mat,y0)=>{const bays=Math.max(1,Math.round(e[4]/4.2));if(bays<3||h-y0<fh*3)return;const dx=(e[2]-e[0])/e[4],dz=(e[3]-e[1])/e[4],y1=h-fh;
      for(let k=0;k+2<=bays;k+=3){const t0=k/bays,t1=(k+2)/bays,ax2=e[0]+(e[2]-e[0])*t0,az2=e[1]+(e[3]-e[1])*t0,bx2=e[0]+(e[2]-e[0])*t1,bz2=e[1]+(e[3]-e[1])*t1,fx=e[5]*BD,fz=e[6]*BD;
        const w=sty&&sty.bay?C(sty.bay):faceC(e);      /* 39.1판: bay = 발코니 기둥 색(붉은 벽돌 동의 흰 발코니) */
        g(mat).wall(ax2+fx,az2+fz,bx2+fx,bz2+fz,y0,y1,e[5],e[6],k/4,(k+2)/4,y0/fh/4,y1/fh/4,w);
        sw(e,ax2,az2,ax2+fx,az2+fz,-dx,-dz,y0,y1,sd);sw(e,bx2,bz2,bx2+fx,bz2+fz,dx,dz,y0,y1,sd);
        quad([ax2,az2,bx2,bz2,bx2+fx,bz2+fz,ax2+fx,az2+fz],y1,1,w);quad([ax2,az2,bx2,bz2,bx2+fx,bz2+fz,ax2+fx,az2+fz],y0,-1,sd);}};
    if(b.gp)GPZ.apt({P,g,C,h,edges,o:b.gp});      /* 45판: 정문 앞 세 동(js/gateplaza.js) */
    else for(const e of edges){const win=isWin(e),mat=sty&&sty.tex?'apt'+sty.tex:e[6]>-.35?'aptF':'aptB';
      if(win&&split){if(foot)W(mat,e,0,foot,4.2,fh,stf);W(mat,e,foot,split,4.2,fh,low);P.wall(e[0],e[1],e[2],e[3],split,split+fh,e[5],e[6],0,1,0,1,st);W(mat,e,split+fh,h,4.2,fh,w);}
      else if(win){const w=faceC(e);W(mat,e,0,base,4.2,fh,stw);W(mat,e,base,tp,4.2,fh,w);if(tp<h)W(mat,e,tp,h,4.2,fh,sty?w:acw);}
      if(win){
        /* 단지 꾸미기 표의 세로 띠 */
        if(sty&&sty.stripe){const bays=Math.max(1,Math.round(e[4]/4.2)),hw=(sty.stripeW||1)/2/e[4],o=.06,x=t=>e[0]+(e[2]-e[0])*t+e[5]*o,z=t=>e[1]+(e[3]-e[1])*t+e[6]*o;
          for(let k=bays>sty.stripe?sty.stripe:bays>1?1:9;k<bays;k+=sty.stripe){const o2=bays>=3&&k%3===1?BD:0,X=t=>x(t)+e[5]*o2,Z=t=>z(t)+e[6]*o2;PO(o).wall(X(k/bays-hw),Z(k/bays-hw),X(k/bays+hw),Z(k/bays+hw),split?split+fh:base,h,e[5],e[6],0,1,0,1,ac);}}
        bayCols(e,mat,split?split+fh:base);
        /* 40판(숨마데시앙 조감도): 정해진 쪽 벽의 발코니 기둥 앞에만 두는 색 세로 띠(buildings.json 의 opts.bands [바깥 방향 x, z, 색]). 자리와 너비는 어림 */
        for(const q of b.o&&b.o.bands||[]){const bays=Math.round(e[4]/4.2);if(e[5]*q[0]+e[6]*q[1]<.9||bays<5)continue;const cc=C(q[2]),o=.07+BD,k0=bays>8?3:0;
          for(const d of[.14,.7,1.3,1.86]){const t0=(k0+d)/bays-.27/e[4],t1=t0+.54/e[4],X=t=>e[0]+(e[2]-e[0])*t+e[5]*o,Z=t=>e[1]+(e[3]-e[1])*t+e[6]*o;PO(.07).wall(X(t0),Z(t0),X(t1),Z(t1),base,h-fh,e[5],e[6],0,1,0,1,cc);}}}
      else if(split){if(foot)P.wall(e[0],e[1],e[2],e[3],0,foot,e[5],e[6],0,1,0,1,ste);P.wall(e[0],e[1],e[2],e[3],foot,split,e[5],e[6],0,1,0,1,low);P.wall(e[0],e[1],e[2],e[3],split,split+fh,e[5],e[6],0,1,0,1,st);P.wall(e[0],e[1],e[2],e[3],split+fh,h,e[5],e[6],0,1,0,1,endc);if(e[4]>5){ends.push(e);best=e;}}
      else{P.wall(e[0],e[1],e[2],e[3],0,base,e[5],e[6],0,1,0,1,st);P.wall(e[0],e[1],e[2],e[3],base,h,e[5],e[6],0,1,0,1,endc);
        if(e[4]>5){const a=.34,q=.05,x=t=>e[0]+(e[2]-e[0])*t+e[5]*q,z=t=>e[1]+(e[3]-e[1])*t+e[6]*q;if(!(sty&&sty.vends))PO(q).wall(x(a),z(a),x(1-a),z(1-a),base,h-2,e[5],e[6],0,1,0,1,ac);ends.push(e);best=e;}}}
    /* 39.1판(선생님이 주신 로드뷰 화면): 탑 모양 동의 모서리에 층마다 엇갈려 튀어나온 흰 발코니 상자(cornerBox). 어느 모서리인지와 크기는 어림 */
    if(sty&&sty.cornerBox){const cb=C(sty.cornerBox),vs=[];for(let i=0;i<n;i++){const j=(i+1)%n,k=(i+n-1)%n;if(Math.hypot(p[i*2]-p[k*2],p[i*2+1]-p[k*2+1])<4||Math.hypot(p[j*2]-p[i*2],p[j*2+1]-p[i*2+1])<4)continue;const dx=p[i*2]-cx,dz=p[i*2+1]-cz;vs.push([Math.hypot(dx,dz),p[i*2],p[i*2+1],dx,dz]);}
      vs.sort((a,b)=>b[0]-a[0]);vs.slice(0,4).forEach((v,ci)=>{const l=v[0]||1,bx=v[1]+v[3]/l*.5,bz=v[2]+v[4]/l*.5;for(let y=fh*3+(ci%2)*fh;y<h-fh*2;y+=fh*2)P.box(bx,y,bz,3.3,fh*.92,3.3,cb,-ax);});}
    /* 1층 공동현관(꾸민 것): 창이 있는 가장 긴 벽 가운데에 차양과 기둥, 유리문을 단다. 자리는 decor.js가 화단을 놓을 때도 쓴다 */
    {let fr=null;for(const e of edges)if(isWin(e)&&e[4]>12&&(!fr||e[4]>fr[4]))fr=e;
      if(fr&&h>9&&!b.pod&&!(b.gp&&b.gp.gap)){const e=fr,L=e[4],mx2=(e[0]+e[2])/2,mz2=(e[1]+e[3])/2,dx=(e[2]-e[0])/L,dz=(e[3]-e[1])/L,yw=-Math.atan2(dz,dx),gy=C('#e6e3dc');
        OUT(e,.5-2.5/L,.5+2.5/L,2.75,3.02,2.3,gy);OUT(e,.5-2.5/L,.5+2.5/L,3.02,3.12,2.36,ac);OUT(e,.5-1.7/L,.5+1.7/L,0,2.55,.14,C('#26323c'));OUT(e,.5-.05/L,.5+.05/L,0,2.55,.17,C('#aeb6bc'));OUT(e,.5-1.8/L,.5+1.8/L,2.55,2.75,.16,gy);
        for(const s2 of[-2.2,2.2])P.box(mx2+dx*s2+e[5]*2,0,mz2+dz*s2+e[6]*2,.3,2.75,.3,gy,yw);b.ent=[mx2,mz2,e[5],e[6],e[7]];}}
    /* 옆면이 없는 탑 모양 아파트는 가장 넓은 면에 동 번호를 붙인다 */
    if(no&&h>15){const list=best?ends.sort((a,b)=>b[4]-a[4]).slice(0,2):[edges.reduce((a,e)=>e[4]>a[4]?e:a)];
      for(const e of list){const s=split?Math.min(2,e[4]*.9/no.length):Math.min(4.6,e[4]*.9/no.length),L=s*no.length*.8,y=split?split+.25:h-fh*4-s,dg=g('digit'),col=sty&&sty.vends?C('#4b4e53'):best?[255,255,255]:ac;for(let i=0;i<no.length;i++){const t0=.5+(i*s*.8-L/2)/e[4],t1=t0+s*.8/e[4],d=+no[i],o=.12,x=t=>e[0]+(e[2]-e[0])*t+e[5]*o,z=t=>e[1]+(e[3]-e[1])*t+e[6]*o;dg.wall(x(t0),z(t0),x(t1),z(t1),y,y+s*1.25,e[5],e[6],(d+.08)/10,(d+.92)/10,0,1,col);}}}
    roof=C(sty&&sty.roofC||'#b7b6b0');if(sty&&sty.roof==='solar'){const q=b.b,mx2=(q[0]+q[2])/2,mz2=(q[1]+q[3])/2;g('solar').flat(b.g.map(r=>r.map((v,i)=>(i%2?mz2:mx2)+(v-(i%2?mz2:mx2))*(sty.solarK||.72))),h+.12,[255,255,255],.5);}
    /* 40판(숨마데시앙 조감도): 한쪽 날개 옥상의 태양광 판과 그 둘레의 흰 뼈대(단지 꾸미기 표의 wing [바깥 방향 x, z]). 크기와 자리는 어림 */
    if(sty&&sty.wing)for(const e of edges){if(e[4]<18||e[5]*sty.wing[0]+e[6]*sty.wing[1]<.9)continue;const L=e[4],dx=(e[2]-e[0])/L,dz=(e[3]-e[1])/L,yw=-Math.atan2(dz,dx),fc=C('#efeeea'),AT=(s,d)=>[e[0]+dx*s-e[5]*d,e[1]+dz*s-e[6]*d],nw=dz*1<0?1:0,s0=nw?L*.46:1.2,s1=nw?L-1.2:L*.54,c4=[AT(s0,1.2),AT(s1,1.2),AT(s1,6.4),AT(s0,6.4)];
      g('solar').flat([c4.flat()],h+.14,[255,255,255],.5);
      const n2=Math.max(2,Math.round((s1-s0)/4.5));for(let i=0;i<=n2;i++){const s=s0+(s1-s0)*i/n2;for(const d of[.9,6.8]){const q=AT(s,d);P.box(q[0],h,q[1],.2,2.9,.2,fc,yw);}const m=AT(s,3.85);P.box(m[0],h+2.9,m[1],.2,.2,6.1,fc,yw);}
      for(const d of[.9,6.8]){const m=AT((s0+s1)/2,d);P.box(m[0],h+2.9,m[1],s1-s0+.2,.2,.2,fc,yw);}}
    /* 옥상: 둘레 난간 벽, 기계실과 계단실, 물탱크 */
    /* 38판(4차): 바깥 난간 벽은 여기서 한 번만 그린다. 전에는 아래 '옥상과 난간'에서도 같은 자리에 다른 색(강조색)으로 한 장을 더 그려, 두 장이 겹쳐 건물 위쪽이 깜박였다 */
    par=true;for(const e of edges){P.wall(e[0],e[1],e[2],e[3],h,h+1.15,e[5],e[6],0,1,0,1,b.gp?C('#dfdfdc'):ac);P.wall(e[2]-e[5]*.25,e[3]-e[6]*.25,e[0]-e[5]*.25,e[1]-e[6]*.25,h,h+1.15,-e[5],-e[6],0,1,0,1,sd);}
    const q=inner(b),inP=(x,z)=>{let o=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])o=!o;return o;};
    const hut=(x,z,bw,bd,yaw)=>{P.box(x,h,z,bw,4.2,bd,w,yaw);P.box(x,h+4.2,z,bw+.5,.3,bd+.5,sd,yaw);P.box(x+Math.cos(yaw)*bw*.18,h+4.5,z-Math.sin(yaw)*bw*.18,bw*.4,1.5,bd*.5,C('#9aa1a6'),yaw);};
    if(q)hut(q[0],q[1],Math.min(9,mx*.35),6,q[2]);
    /* 39판(조사 답 A2·A7·A9, 로드뷰 2026년 9월): 옥상에 뼈대만 있는 네모 틀(한 층 높이쯤). 단지 꾸미기 표의 crown:'frame'. 틀의 크기와 자리는 어림 */
    if(q&&sty&&sty.crown==='frame'){const bw=Math.min(9,mx*.35)+2.6,bd=8.6,cs=Math.cos(q[2]),sn=Math.sin(q[2]),fc=C('#efeeea'),Y=h+5.3;
      for(const[a,d]of[[-1,-1],[1,-1],[1,1],[-1,1]])P.box(q[0]+cs*a*bw/2+sn*d*bd/2,h,q[1]-sn*a*bw/2+cs*d*bd/2,.34,5.3,.34,fc,q[2]);
      for(const d of[-1,1])P.box(q[0]+sn*d*bd/2,Y,q[1]+cs*d*bd/2,bw+.34,.34,.34,fc,q[2]);for(const a of[-1,1])P.box(q[0]+cs*a*bw/2,Y,q[1]-sn*a*bw/2,.34,.34,bd+.34,fc,q[2]);}
    if(slab&&a1-a0>42){const bm=(b0+b1)/2;for(const t of[.2,.8]){const qq=a0+(a1-a0)*t,x=qq*ux-bm*uz,z=qq*uz+bm*ux;if(inP(x,z)&&(!q||Math.hypot(x-q[0],z-q[1])>12))hut(x,z,6,5,-ax);}}
  }else if(b.t==='house'){
    const col=C(HOU[c]);for(const e of edges)W('house',e,0,h,3.4,3,col);
    roof=C(ROF[c%4]);if(n===4&&b.g.length===1&&h<13){hip(P,p,h,roof);return;}
  }else if(b.t==='comm'){
    /* 39.1판(선생님이 주신 로드뷰 화면): 목동 네거리의 큰 상가 빌딩은 청록빛 유리벽이다(buildings.json 의 opts.glass) */
    /* 39.2판(선생님 말씀·로드뷰 화면): 목동 상가주택 동네(buildings.json 의 districts → opts.sh = 겉모습 갈래 1~6). 1층은 가게(지금의 가게 그리기 그대로, 높이 3.6m),
       위층은 타일·벽돌 벽에 짙은 틀 창(shh), 맨 위 1m 는 갈래에 따라 짙은 다락 띠(1·2·5)나 같은 색 난간(3·6), 네모 건물의 4번은 맞배지붕. 층마다 붙는 간판과 세로 간판은 없다.
       벽 색: 1 흰 타일, 2 베이지, 3 분홍빛 돌판, 4 붉은 벽돌, 5 짙은 회색 벽돌, 6 갈색 타일 */
    const SH=b.o&&b.o.sh||0,SHW=['#e9e7e1','#dccfb4','#dcc8c1','#9a5542','#5d5f63','#8f7462'],hw=SH?Math.max(4.6,h-1):h,nfS=Math.max(1,Math.round((hw-3.6)/3)),shD=C('#3a3d42');
    /* 39.5판: opts.mall = 위층 벽면을 js/landmarks.js 의 mall 이 붙이는 큰 상가 빌딩(1층 가게와 옥상은 그대로) */
    const ML=b.o&&b.o.mall&&window.Landmarks&&Landmarks.mall,tealG=b.o&&b.o.glass==='teal',col=C(SH?SHW[(SH-1)%6]:ML?b.o.wall||'#b9b1a6':tealG?'#9fd6d0':COM[c]),s=SH?Math.min(h,3.6):h>7?4.2:h;for(const e of edges){if(e[4]>4){const u=Math.max(1,Math.round(e[4]/4.5));g('shop').wall(e[0],e[1],e[2],e[3],0,s,e[5],e[6],c/8,c/8+u/8,0,1,[255,255,255]);}else P.wall(e[0],e[1],e[2],e[3],0,s,e[5],e[6],0,1,0,1,col);
      if(SH&&s<h){if(e[4]>2.4){const u=Math.max(1,Math.round(e[4]/3.3)),u0=((SH+c)%4)/4,v0=(c%4)/4;g('shh').wall(e[0],e[1],e[2],e[3],s,hw,e[5],e[6],u0,u0+u/4,v0,v0+nfS/4,col);}else P.wall(e[0],e[1],e[2],e[3],s,hw,e[5],e[6],0,1,0,1,col);
        const band=SH===1||SH===2||SH===5;if(!(SH===4&&n===4&&b.g.length===1)){if(band)OUT(e,0,1,hw,h+.12,.14,shD);else{P.wall(e[0],e[1],e[2],e[3],hw,h,e[5],e[6],0,1,0,1,col);OUT(e,0,1,h-.1,h+.08,.12,shD);}}
        if(e[4]<=4)par=true;}
      else if(s<h&&!ML){if(e[4]>3)g(tealG||(c>5&&h>18)?'office':'comm').wall(e[0],e[1],e[2],e[3],s,h,e[5],e[6],0,Math.max(1,Math.round(e[4]/3.6))/4,0,Math.max(1,Math.round((h-s)/3.9))/4,col);else P.wall(e[0],e[1],e[2],e[3],s,h,e[5],e[6],0,1,0,1,col);}}
    /* 입체(35판에서 다듬음): 1층은 칸마다 기둥과 턱이 앞으로 나오고 유리는 그만큼 들어가 보인다. 간판은 두께가 있는 판, 문에는 틀과 발판과 작은 지붕.
       간판 색은 꾸민 것(실제 가게 간판이 아니다. 38판 7차부터 가게 이름은 쓰지 않는다). 차양과 세로 간판은 건물마다 한 가지로 정해 어지럽지 않게 했다 */
    const dk=col.map(v=>v*.8),AW=['#b5483c','#2f5f96','#2f7d55','#c98f2c','#5d5f66','#a8562c'],SG=['#c9473d','#2b62b3','#e0a81a','#23875a','#f2f1ec','#d9701f'],bh=rand(cx*1.7,cz*.9),awn=bh<.42&&!(ML&&/^(center|mart|.*P)$/.test(b.o.mall))?C(AW[Math.floor(bh*97)%6]):null,stone=C('#b9b6ae'),fr=C('#2b3138'),gl2=C('#6f8796');
    for(const e of edges){if(e[4]<=4)continue;const u=Math.max(1,Math.round(e[4]/4.5)),L=e[4],s1=Math.min(s,4.2),PF=P;
      if(SH&&s<h)OUT(e,0,1,s-.1,s+.18,.32,shD);
      else if(ML)OUT(e,0,1,s-.12,s+.2,.5,dk);
      else if(s<h){OUT(e,0,1,s-.12,s+.2,.5,C('#d9d7d1'));for(let k=0;k<=u;k++){const t=Math.min(1-.2/e[4],Math.max(0,k/u-.2/e[4]));OUT(e,t,t+.4/e[4],s+.2,h,.22,dk);}
        /* 세로로 내민 간판과 층마다 붙는 간판(38판, 로드뷰 2026년 9월): 뒷골목의 3~4층 상가는 1층 위 한 줄뿐이고 위층에는 간판이 없다.
           큰길가의 5층 넘는 상가는 층마다 간판이 빽빽하다. 그래서 둘 다 5층 넘는 건물(높이 17m 넘음)에만 단다. 어느 칸에 붙는지는 꾸밈 */
        if(h>17&&L>8){const nf=Math.max(1,Math.round((h-s)/3.9)),fhh=(h-s)/nf,sg=g('signN');for(let j=0;j<nf;j++)for(let k=0;k<u;k++){const rr=rand(cx*.31+k*5.3+j*1.7,cz*.47+L+j*3.1);if(rr>.72)continue;
            const t0=(k+.1)/u,t1=(k+.9)/u,d=.07,y0=s+j*fhh+.16,y1=y0+.86,si=Math.floor(rr*997+c*3+k+j*5)%32,su=si%8,sv=si>>3;
            sg.wall(e[0]+(e[2]-e[0])*t0+e[5]*d,e[1]+(e[3]-e[1])*t0+e[6]*d,e[0]+(e[2]-e[0])*t1+e[5]*d,e[1]+(e[3]-e[1])*t1+e[6]*d,y0,y1,e[5],e[6],su/8+.003,(su+1)/8-.003,1-(sv+1)/4+.012,1-sv/4-.012,[255,255,255]);}}
        if(h>17)for(let k=1;k<u;k+=3){const rr=rand(cx+k*3.1,cz+e[4]);if(rr<.6&&h-s>3.4){const t=k/u,y=s+.7+rr*Math.max(0,h-s-3.6);OUT(e,t-.09/e[4],t+.09/e[4],y,y+2.3,.9,C(SG[Math.floor(rr*15+c)%6]));}}}
      /* 1층: 칸 사이 기둥, 창 아래 턱, 두께가 있는 간판 판(앞면에는 가게 그림의 간판 줄을 붙인다) */
      P=g('plainN');      /* 여기부터의 잔 모양은 가까이(380m 안)에서만 그린다 */
      for(let k=0;k<=u;k++){const t=Math.min(1-.17/L,Math.max(0,k/u-.17/L));OUT(e,t,t+.34/L,0,s1-.12,.18,dk);}
      const door=u>=2?Math.floor(u/2):-1;
      for(let k=0;k<u;k++){const t0=(k+.07)/u,t1=(k+.93)/u,ax=e[0]+(e[2]-e[0])*t0,az=e[1]+(e[3]-e[1])*t0,bx=e[0]+(e[2]-e[0])*t1,bz=e[1]+(e[3]-e[1])*t1,d=.2,y0=s1-1.2,y1=s1-.28,sc2=C(SG[(c+k*5)%6]).map(v=>v*.92);
        {const si=(c*5+k*7+Math.floor(rand(cx*.7+e[4],cz*1.3)*32))%32,su=si%8,sv=si>>3;g('signN').wall(ax+e[5]*d,az+e[6]*d,bx+e[5]*d,bz+e[6]*d,y0,y1,e[5],e[6],su/8+.003,(su+1)/8-.003,1-(sv+1)/4+.012,1-sv/4-.012,[255,255,255]);}
        Q4([ax,az,bx,bz,bx+e[5]*d,bz+e[6]*d,ax+e[5]*d,az+e[6]*d],y1,1,sc2);Q4([ax,az,bx,bz,bx+e[5]*d,bz+e[6]*d,ax+e[5]*d,az+e[6]*d],y0,-1,sc2.map(v=>v*.7));
        if(k===door){const tm=(k+.5)/u,hw=.95/L;OUT(e,tm-hw-.09/L,tm+hw+.09/L,0,2.5,.09,fr);OUT(e,tm-hw,tm-.03/L,.06,2.38,.12,gl2);OUT(e,tm+.03/L,tm+hw,.06,2.38,.12,gl2);OUT(e,tm-.012/L-.18/L,tm-.012/L-.14/L,.9,1.5,.17,stone);OUT(e,tm+.14/L,tm+.18/L,.9,1.5,.17,stone);
          OUT(e,tm-hw-.25/L,tm+hw+.25/L,0,.1,.7,stone);OUT(e,tm-hw-.3/L,tm+hw+.3/L,2.5,2.62,.85,fr);
          /* 38판: 낮은 상가는 문 옆에 작은 세움 간판 하나쯤(로드뷰). 건물 둘에 하나꼴, 자리는 꾸밈 */
          if(h<=17&&bh>.5){const ts=tm+hw+.75/L;if(ts+.3/L<1){OUT(e,ts-.27/L,ts+.27/L,.08,1.25,.36,C(SG[Math.floor(bh*31+c)%6]));OUT(e,ts-.3/L,ts+.3/L,0,.08,.5,fr);}}}
        else OUT(e,t0,t1,0,.42,.13,stone);
        if(awn&&k!==door){const dA=.95,yA=y0-.05,q0=P.v(ax,yA+.38,az,e[5]*.4,.9,e[6]*.4,0,0,awn);P.v(bx,yA+.38,bz,e[5]*.4,.9,e[6]*.4,0,0,awn);P.v(bx+e[5]*dA,yA,bz+e[6]*dA,e[5]*.4,.9,e[6]*.4,0,0,awn);P.v(ax+e[5]*dA,yA,az+e[6]*dA,e[5]*.4,.9,e[6]*.4,0,0,awn);P.i.push(q0,q0+1,q0+2,q0,q0+2,q0+3,q0,q0+2,q0+1,q0,q0+3,q0+2);
          P.wall(ax+e[5]*dA,az+e[6]*dA,bx+e[5]*dA,bz+e[6]*dA,yA-.2,yA,e[5],e[6],0,1,0,1,awn.map(v=>v*.85));}}
      P=PF;
      par=true;if(!SH){P.wall(e[0],e[1],e[2],e[3],h,h+.9,e[5],e[6],0,1,0,1,dk);P.wall(e[2]-e[5]*.25,e[3]-e[6]*.25,e[0]-e[5]*.25,e[1]-e[6]*.25,h,h+.9,-e[5],-e[6],0,1,0,1,dk.map(v=>v*.85));}}
    if(ML)for(const q of Landmarks.mall(b,edges,s,h,G,LMAPI))ROOFSIGNS.push({s:b.n,bg:'#dde0e1',fg:'#2b3140',...q});
    if(SH){roof=C('#8d8f92');if(SH===4&&n===4&&b.g.length===1&&s<h){hip(P,p,hw,C(ROF[c%4]));return;}}
    /* 39.2판(선생님 말씀: 다이소 건물의 다이소도 표시): 옥상 가장자리 벽에 붙는 네모 글자 판(buildings.json 의 opts.tag). near 에 가장 가까운 벽의 그 자리 위쪽에 단다. 글자는 우리 글씨 */
    if(b.o&&b.o.tag){const t=b.o.tag,sz=t.size_m||4;let be=null,bd=1e9,bt=.5;for(const e of edges){const q=segD(t.near[0],t.near[1],e[0],e[1],e[2],e[3]);if(q[0]<bd){bd=q[0];be=e;bt=((t.near[0]-e[0])*(e[2]-e[0])+(t.near[1]-e[1])*(e[3]-e[1]))/(e[4]*e[4]);}}
      if(be){const tm=Math.min(1-sz/2/be[4],Math.max(sz/2/be[4],bt));ROOFSIGNS.push({x:be[0]+(be[2]-be[0])*tm+be[5]*.2,z:be[1]+(be[3]-be[1])*tm+be[6]*.2,y:(P.base||0)+h+.9-sz/2,w:sz,th:sz,nx:be[5],nz:be[6],s:t.text,bg:t.bg,fg:t.fg});OUT(be,tm-sz/2/be[4],tm+sz/2/be[4],h+.9-sz,h+.9,.18,C(t.bg||'#5f6771'));}}
    if(h>9&&!SH){const q=inner(b);if(q){P.box(q[0],h,q[1],5,2.8,4,col,q[2]);for(let k=0;k<3;k++)P.box(q[0]+Math.cos(q[2])*(3.6+k*1.3),h,q[1]-Math.sin(q[2])*(3.6+k*1.3),.9,.8,.9,C('#c9cdd0'),q[2]);}}
    /* 39.1판(선생님 말씀: 상가 빌딩 이름은 건물에 표시): 이름이 있는 상가는 옥상 테두리의 긴 벽 두 곳에 이름 글자를 단다. 글자는 우리 글씨이고 간판 그림은 베끼지 않았다 */
    if(!ML&&typeof b.n==='string'&&b.n&&!/^\d/.test(b.n)&&h>4){const rd=e=>{const qx=(e[0]+e[2])/2+e[5]*10,qz=(e[1]+e[3])/2+e[6]*10;let m=1e9;for(const r of roads){if(r.k>3||qx<r.b[0]-40||qx>r.b[2]+40||qz<r.b[1]-40||qz>r.b[3]+40)continue;for(let k=0;k+3<r.p.length;k+=2)m=Math.min(m,segD(qx,qz,r.p[k],r.p[k+1],r.p[k+2],r.p[k+3])[0]);}return m;},
        es=edges.filter(e=>e[4]>9&&e[7]>=0).map(e=>[rd(e),e]).sort((a,b)=>a[0]-b[0]).slice(0,2).map(q=>q[1]);      /* 찻길을 바라보는 벽 둘 */for(const e of es)ROOFSIGNS.push({x:(e[0]+e[2])/2+e[5]*.09,z:(e[1]+e[3])/2+e[6]*.09,y:(P.base||0)+h+.36,w:Math.min(e[4]*.86,b.n.length*1.55+1.6),nx:e[5],nz:e[6],s:b.n});}
  }else if(b.t==='green'){for(const e of edges)P.wall(e[0],e[1],e[2],e[3],0,h,e[5],e[6],0,1,0,1,C('#e6ecec'));roof=C('#eef3f3');}
  else{const m={office:'office',school:'school',mine:'mine',indus:'indus'}[b.t],col=b.t==='mine'?[255,255,255]:b.t==='school'?C(sty&&sty.wall||b.o&&b.o.wall||['#f0dfc2','#ecd2ae','#f2e9d8','#dcc6a8'][c%4]):b.t==='indus'?C(b.o&&b.o.wall||IND[c%4]):C(COM[c]);if(b.t==='mine'){
      /* 우리 학교: 사진처럼 한쪽 끝은 노란 벽, 가운데는 붉은 벽돌, 길 쪽 끝은 흰 벽(어느 끝이 어느 색인지는 어림) */
      let lo=1e9,hi=-1e9;for(let i=0;i<p.length;i+=2){const q=p[i]-p[i+1];lo=Math.min(lo,q);hi=Math.max(hi,q);}const T3=[[0,1/3,'school',C('#f1f0ec')],[1/3,2/3,'mine',C('#f38b72')],[2/3,1,'school',C('#f3c623')]],pr=(x,z)=>(x-z-lo)/(hi-lo||1);
      for(const e of edges){const ta=pr(e[0],e[1]),tb=pr(e[2],e[3]);for(const[u0,u1,mm,cc]of T3){let s0,s1;if(Math.abs(tb-ta)<1e-6){if((ta+tb)/2<u0||(ta+tb)/2>=u1+(u1===1?1:0))continue;s0=0;s1=1;}else{s0=(u0-ta)/(tb-ta);s1=(u1-ta)/(tb-ta);if(s0>s1){const t=s0;s0=s1;s1=t;}s0=Math.max(0,s0);s1=Math.min(1,s1);if(s1-s0<1e-4)continue;}
        const L=e[4]*(s1-s0);if(L<.05)continue;W(mm,[e[0]+(e[2]-e[0])*s0,e[1]+(e[3]-e[1])*s0,e[0]+(e[2]-e[0])*s1,e[1]+(e[3]-e[1])*s1,L,e[5],e[6]],0,h,3.6,3.7,cc);}}}
    else for(const e of edges)W(m,e,0,h,b.t==='indus'?5:3.6,b.t==='indus'?h/4:3.7,col);
    if(b.t==='school'||b.t==='mine'){
      /* 학교: 교실 세 칸마다 기둥, 층 사이 띠, 지붕 처마와 난간, 가장 긴 벽 가운데에 현관 지붕과 기둥, 옥상 계단실 */
      const sa=sty&&sty.accents?sty.accents.map(C):b.o&&b.o.accents?b.o.accents.map(C):[col.map(v=>v*.82)],tr=C(sty&&sty.trim||b.o&&b.o.trim||'#f4f1ea');let big=null;
      /* 39.4판: 학교 이름 글자(buildings.json 의 opts.sign). opts.front 쪽을 보는 긴 벽의 맨 위에 벽 색 바탕, 흰 글자로 */
      if(b.o&&b.o.sign){const fr=b.o.front||[0,1];let be=null,bs=-1e9;for(const e of edges){const s=(e[5]*fr[0]+e[6]*fr[1])*e[4];if(s>bs){bs=s;be=e;}}
        if(be){const w=Math.min(be[4]*.6,b.o.sign.length*1.5+1.4);ROOFSIGNS.push({x:(be[0]+be[2])/2+be[5]*.32,z:(be[1]+be[3])/2+be[6]*.32,y:(P.base||0)+h-1.15,w,nx:be[5],nz:be[6],s:b.o.sign,bg:b.o.wall||'#a5604a',fg:'#ffffff'});}}
      for(const e of edges){if(e[4]<6)continue;if(!big||e[4]>big[4])big=e;const u=Math.max(1,Math.round(e[4]/3.6));
        for(let k=0,i=0;k<=u;k+=3,i++){const t=Math.min(1-.5/e[4],Math.max(0,k/u-.25/e[4]));OUT(e,t,t+.5/e[4],0,h,.28,sa[i%sa.length]);}
        for(let y=3.7;y<h-1;y+=3.7)OUT(e,0,1,y-.12,y+.12,.16,tr);OUT(e,0,1,h-.2,h+.35,.4,tr);}
      par=true;for(const e of edges){P.wall(e[0],e[1],e[2],e[3],h,h+.9,e[5],e[6],0,1,0,1,tr);P.wall(e[2]-e[5]*.25,e[3]-e[6]*.25,e[0]-e[5]*.25,e[1]-e[6]*.25,h,h+.9,-e[5],-e[6],0,1,0,1,tr.map(v=>v*.85));}
      if(big&&big[4]>24&&h>6){const e=big,hw=4.5/e[4];OUT(e,.5-hw,.5+hw,3.5,3.95,3.2,tr);for(const t of[.5-hw+.25/e[4],.5+hw-.65/e[4]]){const x=e[0]+(e[2]-e[0])*t+e[5]*2.7,z=e[1]+(e[3]-e[1])*t+e[6]*2.7;P.box(x,0,z,.4,3.5,.4,sa[0],-Math.atan2(e[3]-e[1],e[2]-e[0]));}
        OUT(e,.5-hw*.8,.5+hw*.8,0,3.4,.12,C('#39424c'));}
      const q=inner(b);if(q&&h>6){P.box(q[0],h,q[1],7,3.2,5,col,q[2]);P.box(q[0],h+3.2,q[1],7.5,.3,5.5,tr,q[2]);}}
    if(b.t==='indus')roof=C('#8fa3b0');if(b.t==='mine')roof=C('#8b9196');}
  /* 옥상과 난간 */
  P.flat(b.g,h,roof);
  /* 38판(3차): 아파트 1층 가게 줄(apartments.json 의 shop_rows, 로드뷰: 들머리 남쪽 동 1층에 차양과 간판이 달린 가게 줄).
     어느 벽에 얼마나 붙는지, 칸 수와 색은 어림. 간판은 글자 없는 색 판(가게 이름은 쓰지 않는다) */
  if(b.t==='apt'&&D.aptShops)for(const R of D.aptShops){if(R[0]<b.b[0]-3||R[0]>b.b[2]+3||R[1]<b.b[1]-3||R[1]>b.b[3]+3)continue;
    let be=null,bd=3;for(const e of edges){if(e[4]<6)continue;const q=segD(R[0],R[1],e[0],e[1],e[2],e[3]);if(q[0]<bd){bd=q[0];be=e;}}if(!be)continue;
    const tC=((R[0]-be[0])*(be[2]-be[0])+(R[1]-be[1])*(be[3]-be[1]))/(be[4]*be[4]),hl=R[2]/2/be[4],t0=Math.max(0,tC-hl),t1=Math.min(1,tC+hl),L=(t1-t0)*be[4];if(L<4)continue;
    const d0=.16,e=[be[0]+(be[2]-be[0])*t0+be[5]*d0,be[1]+(be[3]-be[1])*t0+be[6]*d0,be[0]+(be[2]-be[0])*t1+be[5]*d0,be[1]+(be[3]-be[1])*t1+be[6]*d0,L,be[5],be[6]],u=Math.max(1,Math.round(L/4.5)),s1=3.9,PF=P,
      awn=C(['#5d5f66','#2f5f96','#b5483c'][Math.floor(rand(R[0],R[1])*3)]),stone=C('#b9b6ae'),lip=C('#d9d7d1'),SGc=['#c9473d','#2b62b3','#e0a81a','#23875a','#f2f1ec','#d9701f'];
    g('shop').wall(e[0],e[1],e[2],e[3],0,s1,e[5],e[6],c/8,c/8+u/8,0,1,[255,255,255]);
    OUT(e,0,1,s1-.1,s1+.18,.34,lip);OUT(e,0,.2/L,0,s1-.1,.2,stone);OUT(e,1-.2/L,1,0,s1-.1,.2,stone);
    P=g('plainN');
    for(let k=0;k<u;k++){const ta=(k+.07)/u,tb=(k+.93)/u,ax=e[0]+(e[2]-e[0])*ta,az=e[1]+(e[3]-e[1])*ta,bx=e[0]+(e[2]-e[0])*tb,bz=e[1]+(e[3]-e[1])*tb,d=.2,y0=s1-1.15,y1=s1-.26,sc2=C(SGc[(c+k*5)%6]).map(v=>v*.92);
      {const si=(c*5+k*7+Math.floor(rand(cx*.7+L,cz*1.3)*32))%32,su=si%8,sv=si>>3;g('signN').wall(ax+e[5]*d,az+e[6]*d,bx+e[5]*d,bz+e[6]*d,y0,y1,e[5],e[6],su/8+.003,(su+1)/8-.003,1-(sv+1)/4+.012,1-sv/4-.012,[255,255,255]);}
      Q4([ax,az,bx,bz,bx+e[5]*d,bz+e[6]*d,ax+e[5]*d,az+e[6]*d],y1,1,sc2);Q4([ax,az,bx,bz,bx+e[5]*d,bz+e[6]*d,ax+e[5]*d,az+e[6]*d],y0,-1,sc2.map(v=>v*.7));
      if(k>0)OUT(e,k/u-.15/L,k/u+.15/L,0,s1-.1,.18,stone);
      {const dA=.95,yA=y0-.05,q0=P.v(ax,yA+.38,az,e[5]*.4,.9,e[6]*.4,0,0,awn);P.v(bx,yA+.38,bz,e[5]*.4,.9,e[6]*.4,0,0,awn);P.v(bx+e[5]*dA,yA,bz+e[6]*dA,e[5]*.4,.9,e[6]*.4,0,0,awn);P.v(ax+e[5]*dA,yA,az+e[6]*dA,e[5]*.4,.9,e[6]*.4,0,0,awn);P.i.push(q0,q0+1,q0+2,q0,q0+2,q0+3,q0,q0+2,q0+1,q0,q0+3,q0+2);
        P.wall(ax+e[5]*dA,az+e[6]*dA,bx+e[5]*dA,bz+e[6]*dA,yA-.2,yA,e[5],e[6],0,1,0,1,awn.map(v=>v*.85));}}
    P=PF;}
  if(h>8&&b.t!=='indus'&&!par)for(const e of edges)if(e[4]>1){P.wall(e[0],e[1],e[2],e[3],h,h+1,e[5],e[6],0,1,0,1,roof);P.wall(e[2],e[3],e[0],e[1],h,h+1,-e[5],-e[6],0,1,0,1,roof);}
}
/* 옥상 구조물을 놓을 안쪽 점과 방향 */
function inner(b){const p=b.g[0];let L=0,yaw=0;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){const l=Math.hypot(p[i]-p[j],p[i+1]-p[j+1]);if(l>L){L=l;yaw=-Math.atan2(p[i+1]-p[j+1],p[i]-p[j]);}}
  const x=(b.b[0]+b.b[2])/2,z=(b.b[1]+b.b[3])/2;for(const[a,d]of[[0,0],[.2,0],[-.2,0],[0,.2],[0,-.2],[.2,.2],[-.2,-.2],[.2,-.2],[-.2,.2]]){const u=x+a*(b.b[2]-b.b[0]),v=z+d*(b.b[3]-b.b[1]);if([[0,0],[4,0],[-4,0],[0,4],[0,-4]].every(o=>inPoly(b.g,u+o[0],v+o[1])))return[u,v,yaw];}return null;}
/* 네모난 집의 지붕 */
function hip(P,p,h,col){const q=[0,1,2,3].map(i=>[p[i*2],p[i*2+1]]),d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);if(d(q[0],q[1])<d(q[1],q[2]))q.push(q.shift());
  const cx=(q[0][0]+q[2][0])/2,cz=(q[0][1]+q[2][1])/2,o=q.map(a=>[cx+(a[0]-cx)*1.09,cz+(a[1]-cz)*1.09]),m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],A=m(o[3],o[0]),B=m(o[1],o[2]),s=Math.min(d(o[1],o[2]),d(o[0],o[1]))/2/d(A,B),r0=[A[0]+(B[0]-A[0])*s,A[1]+(B[1]-A[1])*s],r1=[B[0]+(A[0]-B[0])*s,B[1]+(A[1]-B[1])*s],top=h+Math.min(2.8,d(o[1],o[2])*.28);
  const f=(...v)=>{const a=v[0],b=v[1],c=v[2],u=[b[0]-a[0],b[2]-a[2],b[1]-a[1]],w=[c[0]-a[0],c[2]-a[2],c[1]-a[1]];let nx=u[1]*w[2]-u[2]*w[1],ny=u[2]*w[0]-u[0]*w[2],nz=u[0]*w[1]-u[1]*w[0];const l=Math.hypot(nx,ny,nz)||1,s=ny<0?-1:1;const k=P.p.length/3;for(const e of v)P.v(e[0],e[2],e[1],s*nx/l,s*ny/l,s*nz/l,0,0,col);for(let i=1;i<v.length-1;i++)s>0?P.i.push(k,k+i,k+i+1):P.i.push(k,k+i+1,k+i);};
  const L=(a,y)=>[a[0],a[1],y];f(L(o[0],h),L(o[1],h),L(r1,top),L(r0,top));f(L(o[2],h),L(o[3],h),L(r0,top),L(r1,top));f(L(o[1],h),L(o[2],h),L(r1,top));f(L(o[3],h),L(o[0],h),L(r0,top));}

/* 놀이터: 그늘막과 놀이 기구. 자리는 항공사진, 모양은 드론 사진을 보고 만든 것 */
/* 40.1판: 놀이터의 단단한 물건(거울 기둥, 소방차 몸통, 나무 벽, 전망 마루 받침). 벽(WALLS)은 높이를 따지지 않아 다리 밑에 세우면 다리 위를 걷는 사람까지 막으므로, 내 높이를 함께 따지는 네모로 따로 둔다.
   [가운데 x, z, 반 길이, 반 폭, cos, sin, 바닥 높이, 꼭대기 높이] */
const SOLID=[],solidAt=(x,z,y)=>{for(const s of SOLID){const dx=x-s[0],dz=z-s[1];if(dx>30||dx<-30||dz>30||dz<-30||y<s[6]-1.5||y>s[7]-.3)continue;if(Math.abs(dx*s[4]-dz*s[5])<s[2]&&Math.abs(dx*s[5]+dz*s[4])<s[3])return true;}return false;};
function playground(scene,mat){const E=D.extra;if(!E)return;const g=new Geo(),wh=C('#f6f5f0'),po=C('#9aa3aa'),wood=C('#b08a5a'),dk=C('#6b5140');
  const SP=new T.SphereGeometry(1,14,10),CY=new T.CylinderGeometry(1,1,1,12),CO=new T.ConeGeometry(1,1,12),HX=new T.ConeGeometry(1,1,6);
  const GX=window.Gfx,PH=!!(GX&&GX.tex('leaf_pine')&&window.TREES),ST={pine:[],zel:[]};
  /* 흰 천막 그늘막: 납작한 둥근 지붕과 기둥 */
  /* 39.4판: 운동 시설에 세운 물건(E.sport: [종류, x, z, 도, ...]). 0 테니스 그물, 1 축구 골대, 2 농구 골대, 3 배드민턴 그물, 4 높은 그물 울타리(보기만), 6 관람석, 7 방음벽(지나갈 수 없음).
     E.parked: 세워 둔 차 [x, z, 도, 차 종류, 색] (움직이지 않는다) */
  {const wh=C('#f4f4f0'),dk=C('#2c3136'),gn=C('#2f5a45'),po2=C('#7d848b'),og=C('#e06a2a'),st=C('#b9bcc0'),rf=C('#5b6268');
    /* 이 물건들은 자리(260m 칸)마다 따로 묶어, 멀리 있을 때는 그리지 않는다(차는 420m, 그물·골대·관람석은 750m 밖). 한 덩어리로 묶으면 지도 어디에서나 늘 그려진다. 방음벽은 커서 늘 그린다 */
    const NETS=[],GOALS=[],g0=g,SG=new Map(),gs=(x,z,far)=>{const k=far+','+Math.round(x/260)+','+Math.round(z/260);let q=SG.get(k);if(!q){q=new Geo();q.cx=q.cz=q.nn=0;q.far=far;SG.set(k,q);}q.cx+=x;q.cz+=z;q.nn++;return q;};
    for(const q of E.sport||[]){const t=q[0],x=q[1],z=q[2],yaw=q[3]*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw),yb=-yaw,at=(u,v)=>[x+u*c-v*s,z+u*s+v*c],g=t===7?g0:gs(x,z,750);
      if(t===0||t===3){const w=t===0?12.8:6.1,h0=t===0?.15:.76,h1=t===0?.93:1.5;g.box(x,h0,z,w,h1-h0,.04,dk,yb);g.box(x,h1,z,w,.07,.06,wh,yb);for(const u of[-w/2-.05,w/2+.05]){const p=at(u,0);g.box(p[0],0,p[1],.1,h1+.12,.1,po2,yb);}}
      else if(t===1){/* 45판: 축구 골대(7.32 x 2.44m). 둥근 흰 기둥과 가로대, 위에서 뒤로 0.9m 나갔다가 땅으로 비스듬히 내려오는 받침, 땅에 닿은 틀, 그 위에 씌운 흰 그물 */
        const D2=q[4],W2=3.66,HT=2.44,a1=.9,a2=2,P3=(u,y,v)=>{const p=at(D2*u,v);return[p[0],y,p[1]];},
          rod=(A,B,r)=>{const d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],l=Math.hypot(...d),t3=d.map(v=>v/l),up=Math.abs(t3[1])>.9?[1,0,0]:[0,1,0],cr=(m,n)=>[m[1]*n[2]-m[2]*n[1],m[2]*n[0]-m[0]*n[2],m[0]*n[1]-m[1]*n[0]],e=cr(t3,up),el=Math.hypot(...e),e1=e.map(v=>v/el),e2=cr(t3,e1),N=8,k0=g.p.length/3;
            for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,n=[0,1,2].map(k=>e1[k]*Math.cos(a)+e2[k]*Math.sin(a));for(const Q of[A,B])g.v(Q[0]+n[0]*r,Q[1]+n[1]*r,Q[2]+n[2]*r,n[0],n[1],n[2],0,0,wh);}
            for(let i=0;i<N;i++){const k=k0+i*2;g.i.push(k,k+1,k+2,k+1,k+3,k+2);}};
        for(const v of[-W2,W2]){rod(P3(0,-.05,v),P3(0,HT+.06,v),.06);rod(P3(0,HT,v),P3(a1,HT,v),.03);rod(P3(a1,HT,v),P3(a2,.05,v),.03);rod(P3(0,.05,v),P3(a2,.05,v),.035);}
        rod(P3(0,HT,-W2),P3(0,HT,W2),.06);rod(P3(a1,HT,-W2),P3(a1,HT,W2),.025);rod(P3(a2,.05,-W2),P3(a2,.05,W2),.035);GOALS.push([P3,W2,HT,a1,a2]);}
      else if(t===2){const dir=q[4],p=at(0,-dir*1.25),a=at(0,-dir*.6),b=at(0,-dir*.02),r=at(0,dir*.3);g.box(p[0],0,p[1],.16,3.3,.16,po2,yb);g.box(a[0],3.16,a[1],.12,.12,1.3,po2,yb);g.box(b[0],2.75,b[1],1.8,1.05,.05,wh,yb);g.box(r[0],3.02,r[1],.5,.04,.5,og,yb);}
      else if(t===4){const dx=q[4]-x,dz=q[5]-z,l=Math.hypot(dx,dz),h=q[6],ys=-Math.atan2(dz,dx),n=Math.max(1,Math.round(l/4));for(let i=0;i<=n;i++)g.box(x+dx*i/n,0,z+dz*i/n,.08,h,.08,gn,ys);for(const y of[.08,h/2,h-.06])g.box(x+dx/2,y,z+dz/2,l,.05,.05,gn,ys);}
      else if(t===7){const dx=q[4]-x,dz=q[5]-z,l=Math.hypot(dx,dz),h=q[6],ys=-Math.atan2(dz,dx),n=Math.max(1,Math.round(l/3)),pn=C('#dfe7ea'),bl=C('#3f7fc4'),tl=C('#49a59b'),cap=C('#6d757c');      /* 방음벽: 밝은 판에 파란 띠와 청록 띠 */
        for(let i=0;i<=n;i++)g.box(x+dx*i/n,0,z+dz*i/n,.16,h+.1,.2,cap,ys);const mx=x+dx/2,mz=z+dz/2;g.box(mx,0,mz,l,.5,.14,C('#9aa0a5'),ys);g.box(mx,.5,mz,l,h-.5,.06,pn,ys);g.box(mx,.9,mz,l,.75,.09,bl,ys);g.box(mx,2.2,mz,l,.6,.09,tl,ys);g.box(mx,h-.9,mz,l,.5,.09,bl,ys);g.box(mx,h,mz,l,.1,.2,cap,ys);}
      else if(t===8){/* 39.5판: 축구장 옆의 알록달록한 낮은 계단 자리(지붕 없음) */const w=q[4],pc=['#d8574a','#e8b53c','#4f8fc4','#ece8dc','#5aa66f','#e58a4a'],n=Math.round(w/2);
        for(let i=0;i<3;i++){const a=at(0,i*.85);g.box(a[0],0,a[1],w,.4*(i+1),.85,st,yb);for(let k=0;k<n;k++){const p=at(-w/2+(k+.5)*w/n,i*.85);g.box(p[0],.4*(i+1),p[1],w/n-.12,.07,.6,C(pc[(k*5+i*3)%6]),yb);}}}
      else if(t===9){/* 40판: 야구장의 공 막이 그물(초록 기둥 9m 마다, 아래 1.2m 는 푹신한 초록 판) */const dx=q[4]-x,dz=q[5]-z,l=Math.hypot(dx,dz),h=q[6],ys=-Math.atan2(dz,dx),n=Math.max(1,Math.round(l/9));for(let i=0;i<=n;i++)g.box(x+dx*i/n,0,z+dz*i/n,.2,h,.2,gn,ys);for(const y of[h/2,h-.08])g.box(x+dx/2,y,z+dz/2,l,.07,.07,gn,ys);g.box(x+dx/2,.05,z+dz/2,l,1.15,.1,C('#35604c'),ys);NETS.push(q);}
      else if(t===10){/* 40판: 더그아웃·기록실·작은 건물. 지붕 색 0 파랑, 1 노랑, 2 회색(벽이 막힌 작은 건물) */const w=q[4],d=q[5],k=q[6],rc=C(['#2f6fc0','#e3cf7a','#8d9298'][k]);
        if(k===2){g.box(x,0,z,w,2.9,d,C('#c9c6be'),yb);const p=at(w/2+.02,0);g.box(p[0],.1,p[1],.06,2.2,1.1,dk,yb);}
        else{for(const u of[-w/2+.1,0,w/2-.1])for(const v of[-d/2+.1,d/2-.1]){const p=at(u,v);g.box(p[0],0,p[1],.1,2.5,.1,po2,yb);}const p=at(0,k?d/2-.05:(q[3]>45?1:-1)*0+d/2-.05);g.box(p[0],.1,p[1],w,k?1.2:2.2,.06,k?C('#cfd3d6'):C('#7f97ab'),yb);const r=at(0,0);g.box(r[0],.42,r[1],w-.5,.07,.42,C('#9a7a52'),yb);}
        g.box(x,k===2?2.9:2.5,z,w+.5,.16,d+.6,rc,yb);}
      /* 40판: 목동 공영주차장과 상가 안쪽 길의 물건. 11 전기차 충전기(0 흰 몸통 파란 머리, 1 검은 몸통 흰 지붕), 12 청록 반투명 둥근 지붕 자전거 보관대, 13 들머리 차단기와 파란 정산기, 14 초록·노랑 줄 말뚝, 15 주황 탄력봉, 16 높은 가로등 */
      else if(t===11){const k=q[4];if(k){g.box(x,0,z,.6,1.9,.6,C('#2b2e33'),yb);const p=at(.25,0);for(const v of[-1.1,1.1]){const r=at(-.35,v);g.box(r[0],0,r[1],.12,2.6,.12,wh,yb);}g.box(p[0],2.6,p[1],2,.12,2.8,wh,yb);}else{g.box(x,0,z,.7,2.1,1.1,wh,yb);g.box(x,2.1,z,.78,.45,1.2,C('#2f7fc4'),yb);const p=at(.37,0);g.box(p[0],1.2,p[1],.04,.5,.6,dk,yb);}}
      else if(t===12){const L=q[4],w=1.05,N=9,tl=C('#4f9f98'),fr=C('#c9ced2'),bk=C('#5b6268'),arc=(u0,u1,r,col)=>{for(let i=0;i<N;i++){const a0=i/N*Math.PI,a1=(i+1)/N*Math.PI,m=(a0+a1)/2,A=[[Math.cos(a0)*r,Math.sin(a0)*(r+.2)+.7],[Math.cos(a1)*r,Math.sin(a1)*(r+.2)+.7]],nx=-Math.cos(m)*s,nz=Math.cos(m)*c,k0=g.p.length/3;
          for(const d of[1,-1])for(const[u,j]of[[u0,0],[u1,0],[u1,1],[u0,1]]){const p=at(u,A[j][0]);g.v(p[0],A[j][1],p[1],nx*d,Math.sin(m)*d,nz*d,0,0,col.map(v=>v*(i%2?1:1.06)));}g.i.push(k0,k0+2,k0+1,k0,k0+3,k0+2,k0+4,k0+5,k0+6,k0+4,k0+6,k0+7);}};
        arc(-L/2,L/2,w,tl);for(const u of[-L/2,-L/6,L/6,L/2]){arc(u-.05,u+.05,w+.02,fr);arc(u-.05,u+.05,w-.03,fr);}
        for(const u of[-L/2,0,L/2])for(const v of[-w,w]){const r=at(u,v);g.box(r[0],0,r[1],.08,.75,.08,fr,yb);}for(let i=0;i<5;i++){const r=at(-L/2+.6+i*(L-1.2)/4,0);g.box(r[0],0,r[1],.05,.75,.9,bk,yb);}}
      else if(t===13){const L=q[4];for(const sd of[-1,1]){const p=at(sd*.45,0);g.box(p[0],0,p[1],.34,1.05,.4,C('#e2b21f'),yb);const a=at(sd*(.45+L/2),0);g.box(a[0],.86,a[1],L,.1,.07,wh,yb);for(let i=1;i<5;i+=2){const r=at(sd*(.45+L*i/5),0);g.box(r[0],.855,r[1],L/6,.11,.08,C('#d23b34'),yb);}}const b=at(0,1.5);g.box(b[0],0,b[1],.6,1.55,.7,C('#2a62b8'),yb);const d=at(0,1.86);g.box(d[0],1,d[1],.42,.36,.03,wh,yb);}
      else if(t===14){for(let i=0;i<4;i++)g.shape(CY,x,.1+i*.2,z,.075,.2,.075,C(i%2?'#e0b92e':'#2f6b45'));g.shape(CY,x,.84,z,.08,.06,.08,C('#2f6b45'));}
      else if(t===15){g.shape(CY,x,.025,z,.13,.05,.13,C('#b8452c'));g.shape(CY,x,.4,z,.045,.75,.045,C('#e2562a'));g.shape(CY,x,.6,z,.05,.09,.05,wh);}
      else if(t===19){/* 40판: 신동초·신동중 남쪽(공원 쪽) 테두리의 낮은 크림색 담. 판마다 노란 둥근 무늬가 있고 위에 노란 갓을 씌웠다(지나갈 수 없다) */
        const dx=q[4]-x,dz=q[5]-z,l=Math.hypot(dx,dz),h=q[6],ys=-Math.atan2(dz,dx),n=Math.max(1,Math.round(l/3.2)),w=l/n,cr=C('#f1ead6'),yl=C('#e6bf62'),bs=C('#dcdad4'),nx=-dz/l,nz=dx/l;
        for(let i=0;i<n;i++){const u=(i+.5)/n,mx=x+dx*u,mz=z+dz*u,y0=hillAt(mx,mz);g.box(mx,-.5,mz,w+.02,.95,.24,bs,ys);g.box(mx,.45,mz,w-.1,h-.45,.12,cr,ys);g.box(mx,h,mz,w+.02,.1,.2,yl,ys);
          const b0=g.base;g.base=0;for(const d of[1,-1]){const k=g.p.length/3,ox=mx+nx*d*.075,oz=mz+nz*d*.075;g.v(ox,y0+.5,oz,nx*d,0,nz*d,0,0,yl);for(let j=0;j<=6;j++){const a=j/6*Math.PI,e=Math.cos(a)*w*.4;g.v(ox+dx/l*e,y0+.5+Math.sin(a)*(h-.62),oz+dz/l*e,nx*d,0,nz*d,0,0,yl);}for(let j=1;j<7;j++)g.i.push(k,k+j,k+j+1,k,k+j+1,k+j);}g.base=b0;}}
      /* 40.2판: 학교 둘레. 20 울타리(갈래 0 돌 담 위의 짙은 갈색 살, 1 찻길가의 노란 난간, 2 짙은 살 울타리), 21 학교 문(landmarks.js), 22 지붕 있는 통로(0 파란 지붕, 1 색색 지붕, 2 회색 지붕), 23 돌 계단 자리 */
      else if(t===20){const dx=q[4]-x,dz=q[5]-z,l=Math.hypot(dx,dz),k=q[6],ys=-Math.atan2(dz,dx),n=Math.max(1,Math.round(l/2.6)),w=l/n,ux=dx/l,uz=dz/l,bn=C(k===1?'#e6bb2e':k?'#4a4f55':'#6a5148'),tp=C(k===1?'#dd9a6a':k?'#5a6067':'#7a6056'),b0=g.base;
        for(let i=0;i<n;i++){const mx=x+dx*(i+.5)/n,mz=z+dz*(i+.5)/n;g.base=hillAt(mx,mz);const bx=(u,y0,y1,ww,d,col)=>g.box(mx+ux*u,y0,mz+uz*u,ww,y1-y0,d,col,ys);
          if(k===1){bx(-w/2,0,1,.09,.09,bn);bx(0,.94,1.02,w,.1,tp);bx(0,.76,.8,w,.05,bn);bx(0,.1,.14,w,.05,bn);for(let a=-w/2+.2;a<w/2-.05;a+=.2)bx(a,.12,.78,.025,.025,bn);if(i%3===1)bx(0,.42,.68,w*.6,.06,C('#5b6a60'));}
          else{const h0=k?.12:.72,h1=k?1.7:1.95;if(!k){bx(0,-.7,.66,w+.02,.42,C(i%2?'#bdb8af':'#b2ada4'));bx(0,.66,.74,w+.02,.5,C('#cfcac1'));}bx(-w/2,k?-.3:.7,h1+.08,.12,.12,tp);for(const y of[h0+.18,h1-.32])bx(0,y,y+.07,w,.05,tp);for(let a=-w/2+.24;a<w/2-.08;a+=.24)bx(a,h0+.05,h1,.07,.03,bn);}}
        g.base=b0;}
      else if(t===21){const b0=g.base;g.base=hillAt(x,z);Landmarks.schoolgate(g,x,z,yaw,q[4],T,C,(u,v,w,d,h)=>{const p=at(u,-v);SOLID.push([p[0],p[1],w/2+.25,d/2+.25,c,-s,g.base,g.base+h]);});g.base=b0;}
      else if(t===22){const dx=q[4]-x,dz=q[5]-z,l=Math.hypot(dx,dz),w=q[6],k=q[7],ys=-Math.atan2(dz,dx),ux=dx/l,uz=dz/l,n=Math.max(1,Math.round(l/3)),b0=g.base,rs=(k===1?['#5c79c0','#79b58a','#e0c749','#d8655a','#9b7fc0','#8fc0a0','#e0c749','#d98a4e']:k===2?['#a9b0b5']:['#4f8fd0','#4a86c8','#5a97d6','#6a7fd0']).map(C),po=C(k?'#8a5a4e':'#7c5a55');
        for(let i=0;i<n;i++){const u=(i+.5)/n,mx=x+dx*u,mz=z+dz*u;g.base=hillAt(mx,mz);const m=k===1?3:2;for(let j=0;j<m;j++){const a=(j+.5)/m*l/n-l/n/2;g.box(mx+ux*a,2.5,mz+uz*a,l/n/m+.01,.08,w,rs[(i*m+j)%rs.length],ys);}g.box(mx,2.4,mz,l/n+.02,.1,.12,po,ys);for(const v of k?[-w*.36,w*.36]:[w*.3])g.box(mx-uz*v,-.3,mz+ux*v,.12,2.72,.12,po,ys);}g.base=b0;}
      else if(t===23){const dx=q[4]-x,dz=q[5]-z,l=Math.hypot(dx,dz),m=q[6],ys=-Math.atan2(dz,dx),nx=-dz/l,nz=dx/l,b0=g.base,mx=x+dx/2,mz=z+dz/2,top=q[7],r=q[8];g.base=0;for(let i=0;i<m;i++){const o=(i+.5)*.8,y=top-r*(i+1);g.box(mx+nx*o,y-1.6,mz+nz*o,l,1.6,.8,C(i%2?'#cfc7b6':'#d9d2c2'),ys);g.box(mx+nx*(o+.36),y,mz+nz*(o+.36),l,.03,.08,C('#b9b09d'),ys);}g.base=b0;}
      else if(t===18){for(const u of[-1.6,1.6])for(const v of[-1.6,1.6]){const p=at(u,v);g.box(p[0],0,p[1],.14,2.7,.14,C('#e9e9e6'),yb);}for(let i=0;i<4;i++)g.box(x,2.7+i*.2,z,3.9-i*.95,.2,3.9-i*.95,C('#f4f4f1'),yb);}      /* 40판: 풀밭의 흰 네모 그늘막 */
      else if(t===17){g.box(x,0,z,.2,3.1,.2,C('#33363a'),yb);g.box(x,2.2,z,.21,.5,.21,C('#e6dfc6'),yb);g.box(x,3.1,z,.24,.06,.24,C('#24272a'),yb);}      /* 40판: 신리천 공원 길가의 검은 말뚝등 */
      else if(t===16){const p=at(.9,0);g.box(x,0,z,.16,7.2,.16,C('#4d5258'),yb);g.box(p[0],7.05,p[1],2,.1,.14,C('#4d5258'),yb);const r=at(1.7,0);g.box(r[0],6.98,r[1],.7,.08,.26,C('#e9e7dd'),yb);}
      else if(t===6){const w=q[4];for(let i=0;i<4;i++){const p=at(0,i*.8);g.box(p[0],0,p[1],w,.42*(i+1),.8,st,yb);}for(const u of[-w/2+.2,0,w/2-.2]){const p=at(u,3.4);g.box(p[0],0,p[1],.14,4.2,.14,po2,yb);}const p=at(0,1.5);g.box(p[0],4.2,p[1],w+.8,.14,4.6,rf,yb);}}
    if(NETS.length)ballNet(scene,NETS);if(GOALS.length)goalNet(scene,GOALS);
    const V=window.Vehicles,KD=['sedan','sedan2','suv','van','ev'],PC=['#f2f3f1','#d9dcdf','#2b2e33','#8f969d','#b8242a','#2f4f8a','#e9e4d6'];
    if(V)for(const[x,z,deg,k,ci]of E.parked||[])V.put(gs(x,z,420),KD[k%KD.length],x,0,z,-deg*Math.PI/180,C(PC[ci%PC.length]));
    for(const q of SG.values()){const m=q.mesh(mat);if(!m)continue;const cx=q.cx/q.nn,cz=q.cz/q.nn,cy=hillAt(cx,cz),L=new T.LOD();L.position.set(cx,cy,cz);m.position.set(-cx,-cy,-cz);m.updateMatrix();L.addLevel(m,0);L.addLevel(new T.Object3D(),q.far);scene.add(L);}}
  /* 흰 막 그늘막(39.5판: 둥근 덩어리 대신 사진처럼 얇은 막). 막은 가운데가 살짝 솟은 활꼴이고, 가로 살이 있는 곳은 솟고 살 사이는 처진다. 양쪽 가장자리에 흰 기둥 */
  for(const[a,b,c,d,w]of E.canopy){const l=Math.hypot(c-a,d-b),ux=(c-a)/l,uz=(d-b)/l,hw=(w||5.6)/2,nr=Math.max(3,Math.round(l/3.1)),NU=nr*4,NV=8,L=l+1,y0=hillAt((a+c)/2,(b+d)/2),cl=C('#f1efe9'),fr=C('#d9d8d2'),P=[];
    const H=(u,v)=>{const f=(u/L+.5)*nr,r=Math.abs(Math.cos(f*Math.PI)),e=Math.abs(v)/hw;return 2.85+.75*(1-e*e)+.24*r*(1-.45*e);};
    for(let i=0;i<=NU;i++)for(let j=0;j<=NV;j++){const u=(i/NU-.5)*L,f=(i/NU)*nr,sc=1-.07*Math.abs(Math.sin(f*Math.PI)),v=(j/NV*2-1)*hw*sc;P.push([(a+c)/2+ux*u-uz*v,H(u,(j/NV*2-1)*hw),(b+d)/2+uz*u+ux*v]);}
    for(const sg of[1,-1]){const k0=g.p.length/3;g.base=y0;for(let i=0;i<=NU;i++)for(let j=0;j<=NV;j++){const at2=(p,q)=>P[Math.max(0,Math.min(NU,p))*(NV+1)+Math.max(0,Math.min(NV,q))],A=at2(i-1,j),B=at2(i+1,j),D0=at2(i,j-1),D1=at2(i,j+1),q=P[i*(NV+1)+j],ex=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],ez=[D1[0]-D0[0],D1[1]-D0[1],D1[2]-D0[2]];let n=[ez[1]*ex[2]-ez[2]*ex[1],ez[2]*ex[0]-ez[0]*ex[2],ez[0]*ex[1]-ez[1]*ex[0]];const m=Math.hypot(...n)*(n[1]<0?-1:1)*sg||1;g.v(q[0],q[1]-(sg<0?.03:0),q[2],n[0]/m,n[1]/m,n[2]/m,0,0,sg>0?cl:fr);}
      for(let i=0;i<NU;i++)for(let j=0;j<NV;j++){const p=k0+i*(NV+1)+j,q=p+1,r=p+NV+1,t=r+1;if(sg>0)g.i.push(p,q,r,q,t,r);else g.i.push(p,r,q,q,r,t);}}
    for(let i=0;i<=nr;i+=1)for(const s of[-1,1]){const u=(i/nr-.5)*(L-.5),v=s*(hw-.35),px=(a+c)/2+ux*u-uz*v,pz=(b+d)/2+uz*u+ux*v;g.shape(CY,px,1.45,pz,.07,2.9,.07,wh);}
    g.base=null;}
  const rain=['#e2574c','#f08a3c','#f2c230','#57b36a','#3f9bd8'].map(C);
  /* 47판: 미끄럼틀. 예전에는 납작한 판 여러 장을 계단처럼 띄워 놓아 끊어져 보였다. 이어진 미끄럼면 하나와 양옆 난간, 받침 기둥으로 그린다.
     (x0,z0) 위쪽 끝, (ux,uz) 내려가는 방향, L 바닥 길이, h 위쪽 높이, w 너비 */
  const slide=(x0,z0,ux,uz,L,h,w,col)=>{const dk2=col.map((v,i)=>i<3?v*.8:v),vx=-uz,vz=ux,P=[[0,h],[.3,h-.04],[L-.95,.34],[L-.5,.2],[L,.17]],pt=(i,v,up)=>[x0+ux*P[i][0]+vx*v,P[i][1]+up,z0+uz*P[i][0]+vz*v];
    const quad=(a,b,c,d,n,cl)=>{const k=g.p.length/3,p=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],q=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],s=(p[1]*q[2]-p[2]*q[1])*n[0]+(p[2]*q[0]-p[0]*q[2])*n[1]+(p[0]*q[1]-p[1]*q[0])*n[2];for(const t of[a,b,c,d])g.v(t[0],t[1],t[2],n[0],n[1],n[2],0,0,cl);if(s>0)g.i.push(k,k+1,k+2,k,k+2,k+3);else g.i.push(k,k+2,k+1,k,k+3,k+2);};
    const H=w/2,T=.07,R=.24;for(let i=0;i<P.length-1;i++){const dl=P[i+1][0]-P[i][0],dy=P[i+1][1]-P[i][1],l=Math.hypot(dl,dy),n=[-ux*dy/l,dl/l,-uz*dy/l],m=n.map(t=>-t);
      quad(pt(i,-H+T,0),pt(i+1,-H+T,0),pt(i+1,H-T,0),pt(i,H-T,0),n,col);quad(pt(i,-H,-.08),pt(i+1,-H,-.08),pt(i+1,H,-.08),pt(i,H,-.08),m,dk2);
      for(const s of[-1,1]){quad(pt(i,s*H,-.08),pt(i+1,s*H,-.08),pt(i+1,s*H,R),pt(i,s*H,R),[vx*s,0,vz*s],dk2);quad(pt(i,s*(H-T),0),pt(i+1,s*(H-T),0),pt(i+1,s*(H-T),R),pt(i,s*(H-T),R),[-vx*s,0,-vz*s],dk2);quad(pt(i,s*H,R),pt(i+1,s*H,R),pt(i+1,s*(H-T),R),pt(i,s*(H-T),R),n,col);}}
    quad(pt(4,-H,-.08),pt(4,H,-.08),pt(4,H,0),pt(4,-H,0),[ux,0,uz],dk2);
    for(const[a,y]of[[L*.45,h*.52],[L-.35,.1]])for(const s of[-1,1]){const q=[x0+ux*a+vx*s*(H-.12),z0+uz*a+vz*s*(H-.12)];g.box(q[0],-.05,q[1],.07,y+.05,.07,dk);}};
  const PS=window.PlaySets,BIG=new Map(),bigG=(x,z)=>{const k=Math.round(x/120)+','+Math.round(z/120);let q=BIG.get(k);if(!q){q=new Geo();q.cx=q.cz=q.nn=0;BIG.set(k,q);}q.cx+=x;q.cz+=z;q.nn++;return q;};
  for(const[t,x,z,deg,c5]of E.toys){const yaw=(deg||0)*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw),at=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
    const g1=t>=83?bigG(x,z):g;      /* 40.1판: 83번부터(새 놀이터 세 곳)는 자리마다 따로 묶어 520m 밖에서는 그리지 않는다 */
    if(PS&&PS.draw(t,{g:g1,x,z,yaw,at,C,CY,SP,CO,HX,hillAt,groundAt,moundAt,rain,rand,solid:(u,v,w,d,y0,h)=>{const q=at(u,v);SOLID.push([q[0],q[1],w/2+.25,d/2+.25,Math.cos(yaw),Math.sin(yaw),y0,y0+h]);}}))continue;      /* 38판(5차): 선생님 사진을 보고 만든 놀이기구는 js/playsets.js 에 있다 */
    if(t===0){/* 놀이대: 여섯 모 지붕, 마루, 미끄럼틀 */for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]])g.shape(CY,x+u,1.7,z+v,.09,3.4,.09,dk);g.box(x,1.5,z,2.4,.14,2.4,wood);for(const[u,v,w,d]of[[0,-1.15,2.4,.08],[0,1.15,2.4,.08],[-1.15,0,.08,2.4]])g.box(x+u,1.64,z+v,w,.8,d,C('#3d8f8a'));
      g.shape(HX,x,3.9,z,2,1.1,2,C('#7a4a52'));g.shape(SP,x,4.5,z,.16,.16,.16,rain[2]);slide(x+1.18,z,1,0,3.9,1.62,.82,rain[0]);g.box(x-1.6,0,z,.7,1.5,.9,C('#4a8f58'));}
    else if(t===10){/* 작은 놀이대와 빨간 미끄럼틀 */for(const[u,v]of[[-.7,-.7],[.7,-.7],[.7,.7],[-.7,.7]])g.shape(CY,x+u,1.3,z+v,.08,2.6,.08,dk);g.box(x,1.1,z,1.6,.12,1.6,wood);g.shape(HX,x,3,z,1.4,.8,1.4,C('#7a4a52'));slide(x,z+.78,0,1,2.7,1.2,.72,rain[0]);}
    else if(t===4){/* 물 쏟아지는 바가지: 기둥 위 무지개 깔때기 */g.shape(CY,x,1.5,z,.07,3,.07,rain[0]);for(let i=0;i<5;i++)g.shape(CY,x,3.5-i*.2,z,.62-i*.11,.2,.62-i*.11,rain[i]);}
    else if(t===5){/* 나무 구름다리 */for(let i=-4;i<=4;i++){const h=.75*(1-(i/4.4)**2),[px,pz]=at(i*.62,0);g.box(px,h,pz,.64,.1,1.5,wood,yaw);for(const v of[-.75,.75]){const[qx,qz]=at(i*.62,v);g.box(qx,h,qz,.1,.85,.1,dk,yaw);}}
      for(const v of[-.75,.75]){const[qx,qz]=at(0,v);g.box(qx,1.42,qz,5.2,.1,.1,dk,yaw);}}
    else if(t===6){/* 돌 우물 */for(let i=0;i<10;i++){const a=i*.628;g.box(x+Math.cos(a)*1.25,0,z+Math.sin(a)*1.25,.8,.75,.36,C(i%2?'#9a958c':'#b3aea5'),-a+Math.PI/2);}g.shape(CY,x,.3,z,1.1,.1,1.1,C('#4b9fd0'));}
    else if(t===7){/* 노란 오리 */g.shape(SP,x,.6,z,.7,.55,.95,rain[2],yaw);const[hx,hz]=at(0,.6);g.shape(SP,hx,1.3,hz,.45,.45,.45,rain[2]);const[bx,bz]=at(0,1.05);g.shape(SP,bx,1.22,bz,.2,.1,.24,rain[1],yaw);}
    else if(t===8){/* 호박 위 버섯 분수 */g.shape(SP,x,.5,z,1,.55,1,rain[1]);g.shape(CY,x,1.5,z,.13,1.6,.13,C('#b9c98a'));g.shape(SP,x,2.4,z,.95,.3,.95,C('#b7cf6a'));g.shape(CY,x+.5,2.3,z+.2,.1,2.4,.1,C('#b9c98a'));g.shape(SP,x+.5,3.5,z+.2,.75,.25,.75,C('#c9da7a'));}
    else if(t===9){/* 나무 모양 물 터널 */for(let i=0;i<=8;i++){const a=i/8*Math.PI,[px,pz]=at(Math.cos(a)*1.5,0);g.shape(SP,px,Math.sin(a)*2.4+.2,pz,.3,.42,.3,C('#a98958'));}for(const[u,h]of[[-.9,2.5],[.2,2.9],[1,2.4]]){const[px,pz]=at(u,.2);g.shape(SP,px,h,pz,.6,.45,.6,C('#5aa85a'));}}
    else if(t===11){/* 긴 의자: 46.1판에서 다리를 달고, 돌려 놓아도 등받이가 뒤에 붙게 함 */g.box(x,.4,z,1.7,.07,.46,wood,yaw);const[bx,bz]=at(0,-.2);g.box(bx,.62,bz,1.7,.34,.06,wood,yaw);for(const u of[-.68,.68]){const[px,pz]=at(u,.02),[qx,qz]=at(u,-.245);g.box(px,-.05,pz,.07,.45,.38,dk,yaw);g.box(qx,-.05,qz,.06,.95,.05,dk,yaw);}}
    else if(t===3){const w=C('#8a6a4a'),rf=C('#6f4f3a');for(const[u,v]of[[-1.9,-1.9],[1.9,-1.9],[1.9,1.9],[-1.9,1.9]])g.box(x+u,0,z+v,.22,2.6,.22,w);g.box(x,.42,z,3.6,.1,3.6,C('#b99873'));g.box(x,2.6,z,5.2,.22,5.2,rf);g.box(x,2.82,z,3.6,.3,3.6,rf);g.box(x,3.12,z,1.9,.3,1.9,rf);}
    else if(t===1){const c1=rain[4];g.shape(CY,x-1.3,1.3,z,.08,2.6,.08,c1);g.shape(CY,x+1.3,1.3,z,.08,2.6,.08,c1);g.box(x,2.6,z,2.9,.16,.16,c1);g.box(x,2.2,z,.5,.4,.5,rain[2]);}
    else if(t===12){/* 쉼터: 기둥 넷과 평평한 지붕, 안에 긴 의자 */for(const[u,v]of[[-1.8,-1.2],[1.8,-1.2],[1.8,1.2],[-1.8,1.2]]){const[px,pz]=at(u,v);g.shape(CY,px,1.3,pz,.07,2.6,.07,C('#5d6166'));}g.box(x,2.6,z,4.2,.14,3,C('#9da3a8'),yaw);g.box(x,.4,z,2.6,.08,.5,wood,yaw);for(const u of[-1,1]){const[px,pz]=at(u,0);g.box(px,-.05,pz,.08,.45,.4,dk,yaw);}}
    else if(t===13){/* 청록색 파라솔과 탁자 */g.shape(CY,x,1.25,z,.05,2.5,.05,dk);g.shape(HX,x,2.6,z,1.9,.7,1.9,C(c5||'#2f8f8a'));g.shape(CY,x,.72,z,.6,.06,.6,wood);for(const u of[-1,1])g.box(x+u*.95,.4,z,.35,.06,1.1,wood);}
    else if(t===14){/* 뾰족한 나무 */if(PH)ST.pine.push([x,z,.4+rand(x,z)*.14]);else{g.shape(CY,x,.25,z,.1,.5,.1,dk);g.shape(CO,x,1.9,z,.75,3,.75,C('#2f6b3f'));}}
    else if(t===15){/* 둥근 분수 */g.shape(CY,x,.2,z,3.6,.4,3.6,C('#6f7880'));g.shape(CY,x,.5,z,2.4,.25,2.4,C('#59626a'));g.shape(CY,x,.66,z,2.1,.06,2.1,C('#6fb4dc'));g.shape(CY,x,.8,z,.5,.3,.5,C('#59626a'));}
    else if(t===17){/* 흰 돌 의자(둥근 계단 마당) */g.box(x,0,z,5.2,.45,.95,C('#f1f0ea'),yaw);}
    else if(t===18){/* 바위 */const q=.6+rand(x,z)*.7;g.shape(SP,x,q*.35,z,q,q*.6,q*.8,C('#8b8a86'),rand(z,x)*3);}
    else if(t===19){/* 큰 보호수 */const bk=C('#5a4636');if(PH)ST.zel.push([x,z,2.5]);else{g.shape(CY,x,3.5,z,.95,7,.95,bk);g.shape(CO,x,.9,z,1.9,1.8,1.9,bk);
      for(const[u,v,w,hh]of[[-3,-1,.4,5],[3,1,.4,5.5],[0,3,.35,5],[1,-3,.35,5.5]])g.shape(CY,x+u*.9,7+hh/2,z+v*.9,w,hh,w,bk);
      for(const[u,hh,v,q]of[[0,13.5,0,7.2],[-5.5,11,-2,5.6],[5.5,11.5,2,5.8],[0,10.5,6,5.2],[2,11,-6,5.4],[-4,14,4,4.6],[4,15,-3,4.8],[-7,9.5,3,4],[7.5,9.5,-2,4]])g.shape(SP,x+u,hh,z+v,q,q*.72,q,C(rand(u,v)>.5?'#3f7a3e':'#4a8a45'),0);}
      for(const a of[.4,2.5,4.6]){const px=x+Math.cos(a)*5.5,pz=z+Math.sin(a)*5.5;g.shape(CY,px,3,pz,.07,6,.07,C('#8a8f94'));}}
    /* ---- 38판: 조사(스카이뷰, 장소 사진, 개장 기사)에서 확인한 놀이기구. 종류와 색은 본 대로, 크기와 자리는 어림 ---- */
    else if(t===21){/* 물놀이터 남서쪽 포장 위의 둥근 바닥분수: 동심원 무늬 */
      [[3.3,'#6d7278'],[2.7,'#c2c5c8'],[2.1,'#6d7278'],[1.5,'#c2c5c8'],[.9,'#6d7278'],[.35,'#d4d6d8']].forEach(([r,c],i)=>g.shape(CY,x,.02+i*.012,z,r,.03,r,C(c)));}
    else if(t===22){/* 모험놀이터: 갈색 나무 널 지붕의 나무 오두막 망루 여섯이 다리로 이어진다. 가장 높은 탑 위에는 청록색 우산살 모양의 둥근 테.
        갈색 통 미끄럼틀, 은색 스테인리스 미끄럼틀(짧은 것과 긴 것), 밧줄 그물 */
      const wd=C('#9a7850'),wd2=C('#6f5138'),rfc=C('#b0703a'),tq=C('#2f9a94'),sv=C('#cfd2d6'),TW=[[-5.2,-1,2],[-1.6,1.6,2.8],[2,-.6,3.6],[5.6,1.6,2.4],[1,-4.6,1.8],[-3.2,4.6,1.6]];
      /* 언덕 위에 서므로 망루마다 그 자리 땅 높이를 바닥으로 삼는다(g.base). 다리와 미끄럼틀은 양 끝 높이를 이어 준다 */
      const GB=TW.map(([u,v])=>{const[px,pz]=at(u,v);return hillAt(px,pz);}),top=i=>GB[i]+TW[i][2];
      TW.forEach(([u,v,hh],ti)=>{g.base=GB[ti];const[px,pz]=at(u,v);for(const[a,b]of[[-.92,-.92],[.92,-.92],[.92,.92],[-.92,.92]]){const[qx,qz]=at(u+a,v+b);g.box(qx,-1.2,qz,.16,hh+3.3,.16,wd2,yaw);}
        g.box(px,hh,pz,2.1,.12,2.1,wd,yaw);for(const[a,b,w2,d2]of[[0,-1,2.1,.06],[0,1,2.1,.06]]){const[qx,qz]=at(u+a,v+b);g.box(qx,hh+.12,qz,w2,.8,d2,wd,yaw);}
        g.box(px,hh+2.1,pz,2.7,.1,2.7,rfc,yaw);g.shape(HX,px,hh+2.2+.6,pz,1.85,1.2,1.85,rfc,yaw);});      /* 38판(5차, 선생님 사진): 주황 갈색 뾰족 지붕 */
      g.base=0;
      for(const[i,j]of[[0,1],[1,2],[2,3],[2,4],[1,5]]){const A=TW[i],B=TW[j],du=B[0]-A[0],dv=B[1]-A[1],l=Math.hypot(du,dv),n=Math.round(l/.5),ph=Math.atan2(dv,du);
        for(let k=2;k<n-1;k++){const f=k/n,[px,pz]=at(A[0]+du*f,A[1]+dv*f),y=top(i)+(top(j)-top(i))*f;g.box(px,y,pz,.44,.07,1,wd,yaw-ph);for(const sd of[-.52,.52]){const[qx,qz]=at(A[0]+du*f-dv/l*sd,A[1]+dv*f+du/l*sd);g.box(qx,y+.75,qz,.5,.05,.05,wd2,yaw-ph);if(k%2===0)g.box(qx,y,qz,.05,.78,.05,wd2,yaw-ph);}}}
      {const n=10,y0=top(2),[ex,ez]=at(TW[2][0]+1.2+5.6,TW[2][1]-1.5-1.9),y1=hillAt(ex,ez);for(let i=0;i<n;i++){const f=(i+.5)/n,[px,pz]=at(TW[2][0]+1.2+f*5.6,TW[2][1]-1.5-f*1.9);g.shape(SP,px,y0+.35+(y1+.3-y0-.35)*f,pz,.52,.5,.52,C(i%2?'#d9cdb4':'#7b5536'));}}
      const slide=(u,v,du,dv,ti,len,wd0=.8)=>{const n=Math.round(len/.42),ph=Math.atan2(dv,du),y0=top(ti),[ex,ez]=at(u+du*len,v+dv*len),y1=hillAt(ex,ez)+.25,hw=wd0/2+.02;for(let i=0;i<n;i++){const f=(i+.5)/n,[px,pz]=at(u+du*len*f,v+dv*len*f),y=y0+(y1-y0)*f;g.box(px,y,pz,.46,.08,wd0,sv,yaw-ph);for(const sd of[-hw,hw]){const[qx,qz]=at(u+du*len*f-dv*sd,v+dv*len*f+du*sd);g.box(qx,y,qz,.46,.26,.05,sv,yaw-ph);}if(wd0>1&&i%5===2){const gy=hillAt(px,pz);g.box(px,gy,pz,.08,Math.max(.1,y-gy),.08,C('#26282c'));}}};
      slide(TW[5][0]-1.1,TW[5][1],-1,0,5,3.2);slide(TW[3][0]+1.1,TW[3][1],.87,.5,3,7.5,1.6);      /* 긴 것은 넓은 스테인리스 미끄럼틀(선생님 사진) */
      {const A=TW[4],rp=C('#c9a45a'),y0=top(4),[ex,ez]=at(A[0],A[1]-3.2),y1=hillAt(ex,ez);for(let i=0;i<7;i++){const f=i/6,[qx,qz]=at(A[0],A[1]-1.1-f*2.1);g.box(qx,y0+(y1-y0)*f,qz,1.7,.05,.05,rp,yaw);}for(const u2 of[-.8,-.27,.27,.8])for(let i=0;i<6;i++){const f=(i+.5)/6,[qx,qz]=at(A[0]+u2,A[1]-1.1-f*2.1);g.box(qx,y0+(y1-y0)*f-.2,qz,.05,.42,.05,rp,yaw);}}
      g.base=null;}
    else if(t===23){/* 모험놀이터 청록 바닥 위: 자주색·나무색 기울어진 기둥 줄타기 놀이대(기둥은 짧은 토막을 조금씩 어긋나게 쌓아 기울였다) */
      const cs2=[C('#a9c93a'),C('#7b3f86'),C('#a9c93a'),C('#a9c93a'),C('#7b3f86')],tops=[];      /* 38판(5차, 선생님 사진): 연두 기둥과 자주색 통나무 */
      [[-3.4,-.6,.5,.1],[-1.6,.9,-.3,.4],[.2,-.9,.4,-.3],[2,.7,-.5,.1],[3.6,-.5,.2,.5]].forEach(([u,v,tu,tv],i)=>{for(let k=0;k<6;k++){const[px,pz]=at(u+tu*k*.16,v+tv*k*.16);g.shape(CY,px,.25+k*.5,pz,.13,.5,.13,cs2[i]);}tops.push([u+tu*.9,v+tv*.9]);});
      for(let i=0;i+1<tops.length;i++){const A=tops[i],B=tops[i+1],du=B[0]-A[0],dv=B[1]-A[1],l=Math.hypot(du,dv),ph=Math.atan2(dv,du),[px,pz]=at((A[0]+B[0])/2,(A[1]+B[1])/2);for(const y of[.55,1.5,2.5])g.box(px,y,pz,l,.05,.05,C('#c9a45a'),yaw-ph);}}
    else if(t===24){/* 모험놀이터 북서쪽 작은 둥근 섬의 원뿔 기구: 가운데 기둥과 밧줄 살(무슨 놀이기구인지는 사진으로 확실히 가리지 못했다) */
      g.shape(CY,x,1.5,z,.09,3,.09,C('#5d6166'));g.shape(CY,x,.12,z,1.7,.08,1.7,C('#2f9a94'));for(let k=0;k<10;k++){const a=k*.628;for(let i=0;i<6;i++){const f=(i+.5)/6;g.box(x+Math.cos(a)*1.6*f,.2+2.7*(1-f)-.24,z+Math.sin(a)*1.6*f,.05,.5,.05,C('#c9a45a'));}}}
    else if(t===25){/* 모험놀이터 서쪽 가장자리의 베이지 세모 그늘막: 기둥 셋과 세모 천 */
      const be=C('#e4d8bf'),pts=[[-3.2,-2.6,3.6],[3.4,-1.2,3.0],[-.6,3.4,3.3]],q=pts.map(([u,v,y])=>[...at(u,v),y]);for(const[px,pz,y]of q)g.shape(CY,px,y/2,pz,.08,y,.08,po);
      const k=g.v(q[0][0],q[0][2],q[0][1],0,1,0,0,0,be);g.v(q[1][0],q[1][2],q[1][1],0,1,0,0,0,be);g.v(q[2][0],q[2][2],q[2][1],0,1,0,0,0,be);g.i.push(k,k+1,k+2,k,k+2,k+1);}
    else{g.shape(CY,x,.85,z,.1,1.7,.1,po);g.shape(SP,x,1.8,z,.8,.25,.8,rain[Math.floor(rand(x,z)*5)]);}}
  /* 38판(5차): 놀이터의 작은 탄성 언덕. 둥근 그물을 깔고 꼭짓점마다 언덕 높이를 준다. 색: 0 노랑, 1 주황(굴이 뚫린 언덕), 2 모래빛 */
  {const MC=['#e3b23a','#d9743f','#d9b877'].map(C);for(const[mx,mz,mr,mh,mc]of SMB){const col=MC[mc||0],b0=hillAt(mx,mz),NR=7,NS=22,k0=g.p.length/3;g.base=b0;
      for(let i=0;i<=NR;i++){const rr=mr*i/NR*1.02,y=Math.max(0,mh*(1-(i/NR)*(i/NR)))+.03;for(let j=0;j<NS;j++){const a=j/NS*6.2832,sl=2*mh*(i/NR)/mr,nl=Math.hypot(sl,1);g.v(mx+Math.cos(a)*rr,y,mz+Math.sin(a)*rr,Math.cos(a)*sl/nl,1/nl,Math.sin(a)*sl/nl,0,0,col);}}
      for(let i=0;i<NR;i++)for(let j=0;j<NS;j++){const a=k0+i*NS+j,b=k0+i*NS+(j+1)%NS,c2=a+NS,d=b+NS;g.i.push(a,b,c2,b,d,c2);}
      if(mc===1)for(const sd of[-1,1])g.shape(SP,mx+sd*mr*.8,.3,mz,.34,.62,.72,C('#3a2a24'));      /* 굴 들머리(양쪽) */
      g.base=null;}}
  /* 38판(5차): 놀이터 가장자리의 돌 축대(E.swalls: [x1, z1, x2, z2, 높이]). 회색 돌을 두 줄로 어긋나게 쌓고 위에 덮개돌 */
  for(const[a,b,c,d,hh]of E.swalls||[]){const l=Math.hypot(c-a,d-b),yaw=-Math.atan2(d-b,c-a),n=Math.max(1,Math.round(l/1.1)),st=['#9a968c','#aaa69b','#8f8b82','#a39e92'].map(C);
    for(let r=0;r*.45<hh-.1;r++)for(let i=0;i<n;i++){const f=(i+.5+(r%2)*.5)/n;if(f>1)continue;g.box(a+(c-a)*f,r*.45,b+(d-b)*f,l/n*.97,.44,.5,st[(i*3+r)%4],yaw);}
    g.box((a+c)/2,hh-.06,(b+d)/2,l,.1,.62,C('#b9b5aa'),yaw);}
  /* 아파트 동 사이를 잇는 유리 통로 */
  for(const[a,b,c,d]of E.links||[]){const l=Math.hypot(c-a,d-b)+1.2,yaw=-Math.atan2(d-b,c-a);g.box((a+c)/2,11.6,(b+d)/2,l,5.8,7,C('#5f7488'),yaw);g.box((a+c)/2,11.4,(b+d)/2,l+.1,.3,7.2,C('#4a4c50'),yaw);g.box((a+c)/2,17.3,(b+d)/2,l+.1,.3,7.2,C('#4a4c50'),yaw);}
  /* 나무 데크 길: 바닥 판과 난간 */
  for(const[a,b,c,d,w]of E.decks||[]){const l=Math.hypot(c-a,d-b),yaw=-Math.atan2(d-b,c-a),ux=(c-a)/l,uz=(d-b)/l,mx=(a+c)/2,mz=(b+d)/2,br=C('#8a5c4a');g.box(mx,.05,mz,l,.1,w,br,yaw);
    for(const s of[-1,1]){g.box(mx-uz*s*w/2,.85,mz+ux*s*w/2,l,.07,.08,dk,yaw);for(let i=0;i<=l;i+=2.5)g.box(a+ux*i-uz*s*w/2,.1,b+uz*i+ux*s*w/2,.09,.8,.09,dk,yaw);}}
  if(PH){treeStand(scene,'pine',11,'leaf_pine',ST.pine,'pine_c',1.55);treeStand(scene,'zelkova',23,'leaf_broad',ST.zel,'broad_a',1.45);}
  for(const q of BIG.values())pour(q,mat,false,true,false,520);
  pour(g,mat,false,false,false);}
/* 손으로 놓은 나무(공원의 뾰족한 나무, 큰 보호수): 가까운 나무와 같은 모형을 제자리에 심는다 */
function treeStand(scene,kind,seed,leaf,list,model,mul){if(!list.length)return;const GX=window.Gfx,TM=window.TREEMODELS;
  if(TM&&TM.info[model]){const g=TM.geo(model);{const a=g.bark&&g.bark.attributes.normal;if(a&&!g.bark.userData.fx){g.bark.userData.fx=1;for(let i=0;i<a.count;i++)if(!(Math.hypot(a.getX(i),a.getY(i),a.getZ(i))>.01))a.setXYZ(i,0,1,0);}}const bt=TM.barkTex(model),bm=new T.MeshLambertMaterial({vertexColors:true,map:bt||null,color:new T.Color(1.5,1.4,1.3)}),lm=GX.foliage(new T.MeshLambertMaterial({map:TM.tex(model),alphaTest:.35,side:T.DoubleSide,vertexColors:true,color:new T.Color(1.45,1.56,1.2)}),true);
    const A=new T.InstancedMesh(g.bark,bm,list.length),B=new T.InstancedMesh(g.leaf,lm,list.length),mt=new T.Matrix4(),q=new T.Quaternion(),ps=new T.Vector3(),sc=new T.Vector3(),up=new T.Vector3(0,1,0);
    list.forEach(([x,z,k],i)=>{ps.set(x,hillAt(x,z),z);q.setFromAxisAngle(up,rand(x,z)*6.28);sc.setScalar(k*mul);mt.compose(ps,q,sc);A.setMatrixAt(i,mt);B.setMatrixAt(i,mt);});for(const m of[A,B]){m.castShadow=true;m.receiveShadow=true;m.computeBoundingSphere();scene.add(m);}return;}
  const t=TREES[kind](seed),g=t.leaf;g.computeBoundingBox();const b=g.boundingBox,cx=(b.min.x+b.max.x)/2,cy=b.min.y+(b.max.y-b.min.y)*.42,cz=(b.min.z+b.max.z)/2,p=g.attributes.position,n=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const a=p.getX(i)-cx,e=p.getY(i)-cy,c=p.getZ(i)-cz,l=Math.hypot(a,e,c)||1;n[i*3]=a/l;n[i*3+1]=e/l;n[i*3+2]=c/l;}g.setAttribute('normal',new T.BufferAttribute(n,3));
  const lm=GX.foliage(new T.MeshLambertMaterial({map:GX.tex(leaf),alphaTest:.3,side:T.DoubleSide,vertexColors:true,color:new T.Color(1.75,1.95,1.45)}),true),bm=GX.barky(new T.MeshLambertMaterial({vertexColors:true}),'bark');
  const A=new T.InstancedMesh(t.bark,bm,list.length),B=new T.InstancedMesh(g,lm,list.length),mt=new T.Matrix4(),q=new T.Quaternion(),ps=new T.Vector3(),sc=new T.Vector3(),up=new T.Vector3(0,1,0);
  list.forEach(([x,z,k],i)=>{ps.set(x,hillAt(x,z),z);q.setFromAxisAngle(up,rand(x,z)*6.28);sc.set(k,k,k);mt.compose(ps,q,sc);A.setMatrixAt(i,mt);B.setMatrixAt(i,mt);});
  for(const m of[A,B]){m.castShadow=true;m.receiveShadow=true;m.computeBoundingSphere();scene.add(m);}}

/* 36판: 축대(돌무늬 블록 벽), 벽 안쪽 덮개, 벽 위 울타리와 공 막이 그물 */
/* 39.3판(선생님 말씀: "빨간색은 터널이야. 저기 도로가 높이 있고 다올공원은 지대가 낮아"): 길 밑 통로(지하 보도)의 겉모습.
   찻길의 한 토막을 다리로 바꾸고 그 밑을 판 자리(data/overrides/terrain.json 의 underpasses)에 콘크리트 상자 통로와 양쪽 들머리 벽을 세운다.
   들머리 벽은 둑 흙에 묻히고 파낸 자리에서만 보인다. 통로 안의 모습(벽, 천장, 불)은 보지 못해 어림. 벽은 밑에서만 막는다(위의 찻길은 그대로 지나간다) */
/* 40판: 높은 공 막이 그물의 그물 부분. 줄무늬 그림 한 장을 이어 붙인 얇은 막이라 멀리서는 옅은 초록 막으로 보인다. [종류, x, z, 도, x1, z1, 높이] */
/* 45판: 축구 골대의 흰 그물(윗면, 비스듬한 뒷면, 양옆). 코 0.15m */
function goalNet(scene,L){const cv=document.createElement('canvas');cv.width=cv.height=128;const c=cv.getContext('2d');c.clearRect(0,0,128,128);c.strokeStyle='rgba(250,250,246,.95)';c.lineWidth=4;for(let i=0;i<4;i++){const v=i*32+16;c.beginPath();c.moveTo(v,0);c.lineTo(v,128);c.moveTo(0,v);c.lineTo(128,v);c.stroke();}
  const tx=new T.CanvasTexture(cv);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;const g=new Geo(),w=C('#ffffff'),S=.6;
  for(const[P,W2,H,a,b]of L){const F=(pts,uv)=>{const k=g.p.length/3;pts.forEach((p,i)=>g.v(p[0],p[1],p[2],0,1,0,uv[i][0]/S,uv[i][1]/S,w));for(let i=2;i<pts.length;i++)g.i.push(k,k+i-1,k+i);},sl=Math.hypot(b-a,H);
    F([P(0,H,-W2),P(0,H,W2),P(a,H,W2),P(a,H,-W2)],[[-W2,0],[W2,0],[W2,a],[-W2,a]]);F([P(a,H,-W2),P(a,H,W2),P(b,.05,W2),P(b,.05,-W2)],[[-W2,a],[W2,a],[W2,a+sl],[-W2,a+sl]]);
    for(const v of[-W2,W2])F([P(0,.05,v),P(0,H,v),P(a,H,v),P(b,.05,v)],[[0,0],[0,H],[a,H],[b,0]]);}
  const m=g.mesh(new T.MeshLambertMaterial({map:tx,transparent:true,depthWrite:false,side:T.DoubleSide}));if(m){m.renderOrder=3;scene.add(m);}}
function ballNet(scene,L){const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d');c.clearRect(0,0,64,64);c.strokeStyle='rgba(44,96,72,.85)';c.lineWidth=2.4;for(let i=0;i<4;i++){const v=i*16+8;c.beginPath();c.moveTo(v,0);c.lineTo(v,64);c.moveTo(0,v);c.lineTo(64,v);c.stroke();}
  const tx=new T.CanvasTexture(cv);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;const g=new Geo();g.base=0;const w=C('#ffffff');
  for(const q of L){const[,x,z,,x1,z1,h]=q,l=Math.hypot(x1-x,z1-z),n=Math.max(1,Math.round(l/9)),nx=-(z1-z)/l,nz=(x1-x)/l;for(let i=0;i<n;i++){const a=[x+(x1-x)*i/n,z+(z1-z)*i/n],b=[x+(x1-x)*(i+1)/n,z+(z1-z)*(i+1)/n],ya=hillAt(a[0],a[1]),yb=hillAt(b[0],b[1]),u0=l*i/n/1.2,u1=l*(i+1)/n/1.2,k=g.v(a[0],ya+1.2,a[1],nx,0,nz,u0,1,w);g.v(b[0],yb+1.2,b[1],nx,0,nz,u1,1,w);g.v(b[0],yb+h,b[1],nx,0,nz,u1,h/1.2,w);g.v(a[0],ya+h,a[1],nx,0,nz,u0,h/1.2,w);g.i.push(k,k+1,k+2,k,k+2,k+3);}}
  const m=g.mesh(new T.MeshLambertMaterial({map:tx,transparent:true,depthWrite:false,side:T.DoubleSide}),true);if(m){m.renderOrder=3;scene.add(m);}}
function underpasses(scene,mat){const E=D.extra;if(!E||!E.tunnels||!SPANS.length)return;
  for(const[ax,az,bx,bz,w,h]of E.tunnels){const l=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/l,uz=(bz-az)/l,vx=-uz,vz=ux,mx=(ax+bx)/2,mz=(az+bz)/2,sp=spanAt(mx,mz);if(sp===undefined)continue;
    const F=groundAt(mx,mz),g=new Geo();g.base=F;const Ht=sp-F+.06,cc=C('#c9c8c2'),ci=C('#b3b2ac'),cd=C('#5d5f63'),lt=C('#fff6d0'),bl=C('#5b8fc4'),hw=w/2,W2=hw+8,P=(s,v)=>[ax+ux*s+vx*v,az+uz*s+vz*v];
    const Q=(q,n,col)=>{const k=g.v(q[0][0],q[0][1],q[0][2],n[0],n[1],n[2],0,0,col);for(let i=1;i<4;i++)g.v(q[i][0],q[i][1],q[i][2],n[0],n[1],n[2],0,0,col);
      const e1=[q[1][0]-q[0][0],q[1][1]-q[0][1],q[1][2]-q[0][2]],e2=[q[3][0]-q[0][0],q[3][1]-q[0][1],q[3][2]-q[0][2]],c=(e1[1]*e2[2]-e1[2]*e2[1])*n[0]+(e1[2]*e2[0]-e1[0]*e2[2])*n[1]+(e1[0]*e2[1]-e1[1]*e2[0])*n[2];
      if(c>0)g.i.push(k,k+1,k+2,k,k+2,k+3);else g.i.push(k,k+2,k+1,k,k+3,k+2);},
      R=(s0,s1,v0,v1,y0,y1,n,col)=>{const a=P(s0,v0),b=P(s1,v1);Q([[a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]]],n,col);};
    /* 안쪽 벽 둘(아래에 파란 띠)과 천장, 천장의 불 */
    for(const sd of[-1,1]){const n=[-vx*sd,0,-vz*sd];R(0,l,sd*hw,sd*hw,-.4,h,n,ci);R(0,l,sd*(hw-.02),sd*(hw-.02),.9,1.15,n,bl);}
    {const a=P(0,-hw),b=P(l,-hw),c=P(l,hw),d=P(0,hw);Q([[a[0],h,a[1]],[b[0],h,b[1]],[c[0],h,c[1]],[d[0],h,d[1]]],[0,-1,0],ci);}
    for(let s=1.6;s<l-1;s+=3.6){const a=P(s-.55,-.14),b=P(s+.55,-.14),c=P(s+.55,.14),d=P(s-.55,.14);Q([[a[0],h-.04,a[1]],[b[0],h-.04,b[1]],[c[0],h-.04,c[1]],[d[0],h-.04,d[1]]],[0,-1,0],lt);}
    /* 양쪽 들머리: 큰 벽(구멍 둘레만 보인다)과 구멍을 두른 짙은 테, 위의 덮개돌 */
    for(const[s,dr]of[[0,-1],[l,1]]){const n=[ux*dr,0,uz*dr],o=s+dr*.03,o2=s+dr*.09;
      R(o,o,-W2,-hw,-.6,Ht,n,cc);R(o,o,hw,W2,-.6,Ht,n,cc);R(o,o,-hw,hw,h,Ht,n,cc);
      R(o2,o2,-hw-.35,-hw,-.4,h+.35,n,cd);R(o2,o2,hw,hw+.35,-.4,h+.35,n,cd);R(o2,o2,-hw,hw,h,h+.35,n,cd);
      const c=P(s+dr*.12,0);g.box(c[0],Ht-.02,c[1],.5,.3,W2*2,C('#b8b7b1'),-Math.atan2(uz,ux));}
    /* 밑에서만 막는 벽(다리 밑에 있을 때만 보는 다릿발 목록에 숨은 동그라미로 넣는다) */
    for(const sd of[-1,1])for(let s=-.2;s<=l+.2;s+=.45){const p=P(s,sd*(hw+.2));PIERS.push({x:p[0],z:p[1],r:.05,hid:1});}
    pour(g,mat,false,false,true);}}
/* 39.3판(선생님 말씀: "여기 터널 모습" + 실제 터널 사진, 눈으로만 봄): 찻길 터널의 들머리. 숲 언덕에 비스듬히 잘린 둥근 콘크리트 통이 박혀 있다.
   D.extra.portals: [통 가운데 x, z, 안쪽 방향 x, z, 반폭, 높이, 통 길이, 막힌 벽까지, 찻길 가운데의 옆 자리, 바닥 높이].
   통은 들머리에서 '막힌 벽'까지만 들어갈 수 있다(터널을 지나가는 길은 만들지 않았다). 안쪽 벽의 흰 면·파란 띠·천장의 불은 사진대로, 치수는 어림 */
function roadTunnels(scene,mat){const E=D.extra;if(!E||!E.portals)return;
  for(const[fx,fz,dx,dz,a,b,Ls,Lw,vr,F]of E.portals){const ex=dz,ez=-dx,g=new Geo();g.base=F;const N=16,SL=5,cc=C('#c9c8c2'),c2=C('#b4b3ad'),wh=C('#e6e6e1'),bl=C('#3f7fc4'),g1=C('#9b9da0'),g2=C('#5f6164'),dk=C('#2d2f33'),lt=C('#fff4c8'),as=C('#4b4e53'),wk=C('#bdbab2'),ln=C('#e9e9e4');
    const P=(s,v,y)=>[fx+dx*s+ex*v,y,fz+dz*s+ez*v],
      Q=(q,n,col)=>{const k=g.v(q[0][0],q[0][1],q[0][2],n[0],n[1],n[2],0,0,col);for(let i=1;i<4;i++)g.v(q[i][0],q[i][1],q[i][2],n[0],n[1],n[2],0,0,col);
        const e1=[q[1][0]-q[0][0],q[1][1]-q[0][1],q[1][2]-q[0][2]],e2=[q[3][0]-q[0][0],q[3][1]-q[0][1],q[3][2]-q[0][2]],c=(e1[1]*e2[2]-e1[2]*e2[1])*n[0]+(e1[2]*e2[0]-e1[0]*e2[2])*n[1]+(e1[0]*e2[1]-e1[1]*e2[0])*n[2];
        if(c>0)g.i.push(k,k+1,k+2,k,k+2,k+3);else g.i.push(k,k+2,k+1,k,k+3,k+2);},
      R=i=>{const t=Math.PI*i/N;return[Math.cos(t),Math.sin(t)];},fs=y=>y/b*SL;
    for(let i=0;i<N;i++){const[c0,s0]=R(i),[c1,s1]=R(i+1),cm=(c0+c1)/2,sm=(s0+s1)/2,v0=a*c0,y0=b*s0,v1=a*c1,y1=b*s1,V0=(a+.7)*c0,Y0=(b+.7)*s0,V1=(a+.7)*c1,Y1=(b+.7)*s1,nI=[-(ex*cm),-sm,-(ez*cm)],nO=[ex*cm,sm,ez*cm];
      const low=i===0||i===N-1,band=i===1||i===N-2;
      /* 안쪽 면: 아래는 흰 벽(들머리 가까이에는 파란 띠), 위는 안으로 갈수록 어두운 천장 */
      for(const[sa,sb,col]of[[null,8,low?wh:band?bl:g1],[8,Lw,low?wh:band?wh:g2]]){const A0=sa===null?fs(y0):sa,A1=sa===null?fs(y1):sa;Q([P(A0,v0,y0),P(sb,v0,y0),P(sb,v1,y1),P(A1,v1,y1)],nI,col);}
      /* 바깥 면과 들머리의 테(비스듬히 잘린 면) */
      Q([P(fs(Y0),V0,Y0),P(Ls,V0,Y0),P(Ls,V1,Y1),P(fs(Y1),V1,Y1)],nO,cc);
      Q([P(fs(y0),v0,y0),P(fs(y1),v1,y1),P(fs(Y1),V1,Y1),P(fs(Y0),V0,Y0)],[-dx*.83,.55,-dz*.83],c2);
      /* 막힌 벽(어두운 안쪽)과 그 가운데의 밝은 점(멀리 보이는 반대쪽 들머리 느낌) */
      Q([P(Lw,v0,0),P(Lw,v1,0),P(Lw,v1,y1),P(Lw,v0,y0)],[-dx,0,-dz],dk);}
    Q([P(Lw-.06,vr-2.2,1.1),P(Lw-.06,vr+2.2,1.1),P(Lw-.06,vr+2.2,3.6),P(Lw-.06,vr-2.2,3.6)],[-dx,0,-dz],C('#6b7076'));Q([P(Lw-.1,vr-1.1,1.5),P(Lw-.1,vr+1.1,1.5),P(Lw-.1,vr+1.1,2.9),P(Lw-.1,vr-1.1,2.9)],[-dx,0,-dz],C('#c9d2d8'));
    /* 천장의 불 두 줄 */
    for(const ti of[5.4,10.6]){const t=Math.PI*ti/N,cv=Math.cos(t),sv=Math.sin(t),v=(a-.12)*cv,y=(b-.12)*sv,w=.5;for(let s=SL+1;s<Lw-1;s+=3.2)Q([P(s,v-w*sv,y+w*cv),P(s+1.5,v-w*sv,y+w*cv),P(s+1.5,v+w*sv,y-w*cv),P(s,v+w*sv,y-w*cv)],[-(ex*cv),-sv,-(ez*cv)],lt);}
    /* 바닥: 찻길(가운데 흰 점선)과 한쪽의 걷는 길(턱을 올리고 난간) */
    const r0=vr-5,r1=vr+5,sd=vr<0?1:-1,we=sd>0?r1:r0,wv=sd*(a-.15);
    Q([P(-.6,r0,.07),P(Lw,r0,.07),P(Lw,r1,.07),P(-.6,r1,.07)],[0,1,0],as);for(let s=.5;s<Lw-2;s+=6)Q([P(s,vr-.08,.09),P(s+3,vr-.08,.09),P(s+3,vr+.08,.09),P(s,vr+.08,.09)],[0,1,0],ln);
    Q([P(-.6,we,.22),P(Lw,we,.22),P(Lw,wv,.22),P(-.6,wv,.22)],[0,1,0],wk);Q([P(-.6,we,.07),P(Lw,we,.07),P(Lw,we,.22),P(-.6,we,.22)],[-ex*sd,0,-ez*sd],C('#8f8d86'));
    {const ov=sd>0?r0:r1,oe=-sd*(a-.15);Q([P(-.6,ov,.2),P(Lw,ov,.2),P(Lw,oe,.2),P(-.6,oe,.2)],[0,1,0],C('#a9a7a0'));}
    for(let s=1;s<Lw-.5;s+=2.4){const p=P(s,we+sd*.25,0);g.box(p[0],.22,p[2],.08,1.05,.08,C('#6d7176'),0);}
    {const p=P(Lw/2,we+sd*.25,0);g.box(p[0],1.2,p[2],Lw-1,.07,.07,C('#6d7176'),-Math.atan2(dz,dx));g.box(p[0],.75,p[2],Lw-1,.05,.05,C('#6d7176'),-Math.atan2(dz,dx));}
    /* 지나갈 수 없는 곳: 통의 양쪽 벽과 막힌 벽 */
    for(const v of[-(a-.5),a-.5]){const p=P(0,v,0),q=P(Ls,v,0);addWall(p[0],p[2],q[0],q[2]);}for(const s of[Lw-.6,Ls]){const p=P(s,-a,0),q=P(s,a,0);addWall(p[0],p[2],q[0],q[2]);}      /* 막힌 벽 뒤(통에 덮인 빈 자리)로도 들어가지 못하게 둘러막는다 */
    pour(g,mat,false,false,true);}}
function retain(scene,lam,gmat,gcol){if(!WALLS.length)return;const cg=new Geo();cg.base=0;
  /* 37판: 밝은 크림색 돌무늬 판(선생님이 주신 로드뷰 화면을 보고 그린 것) */
  const st=tex(256,256,(q,w,h)=>{q.fillStyle='#c9c1b0';q.fillRect(0,0,w,h);const N=4,J=(i,j)=>{const a=((i%N)+N)%N,b=((j%N)+N)%N;return[i*64+(rand(a*7+3,b*13+1)-.5)*30,j*64+(rand(a*11+5,b*5+9)-.5)*30];};
      for(let j=-1;j<N;j++)for(let i=-1;i<N;i++){const p=[J(i,j),J(i+1,j),J(i+1,j+1),J(i,j+1)],t=rand(((i+N)%N)*17+2,((j+N)%N)*23+4),v=226+Math.round(t*18);q.fillStyle='rgb('+v+','+(v-5)+','+(v-19)+')';q.beginPath();q.moveTo(p[0][0]+1.5,p[0][1]+1.5);q.lineTo(p[1][0]-1.5,p[1][1]+1.5);q.lineTo(p[2][0]-1.5,p[2][1]-1.5);q.lineTo(p[3][0]+1.5,p[3][1]-1.5);q.closePath();q.fill();
        q.strokeStyle='rgba(255,255,255,.35)';q.lineWidth=1;q.beginPath();q.moveTo(p[0][0]+2.5,p[0][1]+2.5);q.lineTo(p[1][0]-2.5,p[1][1]+2.5);q.stroke();}}),sg=new Geo();sg.base=0;
  const bt=tex(256,256,(q,w,h)=>{q.fillStyle='#8f897d';q.fillRect(0,0,w,h);for(let r=0;r<4;r++)for(let c=0;c<2;c++){const x=c*128+(r%2?64:0),y=r*64,t=rand(r*7+c,c*13+r),v=150+Math.round(t*46);for(const xx of[x,x-256]){q.fillStyle='rgb('+v+','+(v-4)+','+(v-14)+')';q.fillRect(xx+3,y+3,122,58);
      for(let k=0;k<90;k++){const a=rand(k+r*31,c*17+k*3),b=rand(k*5+c,r*11+k),d=rand(k,k*7+r)<.5?-26:22;q.fillStyle='rgba('+(v+d)+','+(v+d-4)+','+(v+d-14)+',.55)';q.fillRect(xx+5+a*116,y+5+b*52,3+a*5,2+b*3);}
      q.fillStyle='rgba(255,255,255,.16)';q.fillRect(xx+3,y+3,122,3);q.fillStyle='rgba(0,0,0,.2)';q.fillRect(xx+3,y+58,122,3);}}}),
    /* 40판(현민초 로드뷰 화면): 회색 콘크리트 판. 네모 테 안에 잘게 나뉜 돌무늬 */
    pt=tex(256,256,(q,w,h)=>{q.fillStyle='#b7b2a8';q.fillRect(0,0,w,h);for(let b=0;b<2;b++)for(let a=0;a<2;a++){const X=a*128,Y=b*128;q.fillStyle='#8f8a81';q.fillRect(X+9,Y+9,110,110);let y=0,r=0;while(y<108){const hh=Math.min(108-y,16+rand(r*3+a,b*7+r)*20);let x=0,k=0;while(x<108){const ww=Math.min(108-x,16+rand(k*5+r,a*11+b*3+r)*30),v=172+Math.round(rand(k+r*9+a*5,b*13+k)*34);q.fillStyle='rgb('+v+','+(v-5)+','+(v-13)+')';q.fillRect(X+10+x+1.2,Y+10+y+1.2,ww-2.4,hh-2.4);q.fillStyle='rgba(255,255,255,.2)';q.fillRect(X+10+x+1.2,Y+10+y+1.2,ww-2.4,1.4);x+=ww;k++;}y+=hh;r++;}}}),pg=new Geo(),
    nt=tex(64,64,(q,w,h)=>{q.clearRect(0,0,w,h);q.strokeStyle='rgba(36,104,62,.5)';q.lineWidth=1.5;for(const v of[0,32,64]){q.beginPath();q.moveTo(v,0);q.lineTo(v,h);q.stroke();q.beginPath();q.moveTo(0,v);q.lineTo(w,v);q.stroke();}}),
    g=new Geo(),cp=new Geo(),fx=new Geo(),ng=new Geo(),nf=new Geo(),gl2=C('#7cc267'),wc=[255,255,255],cc=C(GC.school).map(v=>v*.93),lip=C('#cfcabf'),gp=C('#2f6b45'),bk=C('#26282b'),gf=C('#5cc468');g.base=0;cp.base=0;fx.base=0;ng.base=0;
  const quad=(G2,a,b,c,d,nx,ny,nz,col,uv)=>{const k=G2.v(a[0],a[1],a[2],nx,ny,nz,uv?uv[0]:0,uv?uv[1]:0,col);G2.v(b[0],b[1],b[2],nx,ny,nz,uv?uv[2]:0,uv?uv[3]:0,col);G2.v(c[0],c[1],c[2],nx,ny,nz,uv?uv[4]:0,uv?uv[5]:0,col);G2.v(d[0],d[1],d[2],nx,ny,nz,uv?uv[6]:0,uv?uv[7]:0,col);G2.i.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2);};
  nf.base=0;for(const w of WALLS){const top=w.top,T1=top+.12,fine=w.cf.net_look==='fine';let run=0,post=1e9;
    for(const s of w.segs){const{ax,az,bx,bz,nx,nz}=s,tx=(bx-ax)/s.l,tz=(bz-az)/s.l,ua=(ax*tx+az*tz)/2,ub=(bx*tx+bz*tz)/2;
      quad(w.cf.look==='stone'?sg:w.cf.look==='panel'?pg:g,[ax,s.ya,az],[bx,s.yb,bz],[bx,T1,bz],[ax,T1,az],nx,0,nz,w.cf.look==='stone'?[222,222,222]:w.cf.look==='panel'?[226,231,240]:wc,[ua,s.ya/2,ub,s.yb/2,ub,T1/2,ua,T1/2]);
      quad(cp,[ax,T1,az],[bx,T1,bz],[bx-nx*.4,T1,bz-nz*.4],[ax-nx*.4,T1,az-nz*.4],0,1,0,lip);
      /* 38판(2차): 덮개는 없앴다. 벽 안쪽 바닥은 터 높이로 따로 깔린다(wallSplit) */
      const yaw=-Math.atan2(tz,tx),mx=(ax+bx)/2-nx*.2,mz=(az+bz)/2-nz*.2,nzn=w.cf.net_zone,H=(!nzn||(mx>=nzn[0]&&mx<=nzn[2]&&mz>=nzn[1]&&mz<=nzn[3]))?(w.cf.net_m||0):0;
      if(w.cf.fence==='bars'||w.cf.fence==='green'){const fc=w.cf.fence==='green'?gf:bk;fx.box(mx,T1+.1,mz,s.l,.06,.06,fc,yaw);fx.box(mx,T1+1.7,mz,s.l,.06,.06,fc,yaw);for(let t=.2;t<s.l;t+=.42)fx.box(ax-nx*.2+tx*t,T1+.1,az-nz*.2+tz*t,.04,1.6,.04,fc,yaw);}
      if(H){post+=s.l;if(post>=6){post=0;fx.box(ax-nx*.2,T1,az-nz*.2,fine?.1:.14,H+2.2,fine?.1:.14,fine?gl2:gp,yaw);}
        quad(fine?nf:ng,[ax-nx*.2,T1+2.2,az-nz*.2],[bx-nx*.2,T1+2.2,bz-nz*.2],[bx-nx*.2,T1+2.2+H,bz-nz*.2],[ax-nx*.2,T1+2.2+H,az-nz*.2],nx,0,nz,[255,255,255],[run,0,run+s.l,0,run+s.l,H,run,H]);
        fx.box(mx,T1+2.2+H,mz,s.l,.07,.07,fine?gl2:gp,yaw);run+=s.l;}}}
  /* 38판(3차): 학교 동쪽 계단 들머리(로드뷰 2026년 9월: 안으로 들어간 계단 입구와 노란 차양, 그 북쪽의 초록빛 유리 승강기 탑, 탑 북쪽의 작은 문).
     크기와 자리는 어림. 승강기와 작은 문은 모양만 있다 */
  if(SGT&&SGS){const e=SGT,S=SGS,w=WALLS.find(q=>q.school),T1=S.yT+.12,h=e.w/2,yaw=-Math.atan2(e.uz,e.ux),yawN=-Math.atan2(e.nz,e.nx),stone=w.cf.look==='stone',WG=stone?sg:g,wcol=stone?[222,222,222]:wc,
      st1=C('#cfcbc1'),st2=C('#bdb9af'),ylw=C('#f0c02c'),ylw2=C('#d9a91c'),post=C('#8d9299'),gls=[112,168,146],frm=[66,104,90],dr=[74,86,82];
    for(const sx of[1,-1]){const a=SLOT.P(sx*h,0),b=SLOT.P(sx*h,e.d);quad(WG,[a[0],S.yF-.3,a[1]],[b[0],S.yF-.3,b[1]],[b[0],T1,b[1]],[a[0],T1,a[1]],-sx*e.ux,0,-sx*e.uz,wcol,[0,(S.yF-.3)/2,e.d/2,(S.yF-.3)/2,e.d/2,T1/2,0,T1/2]);
      quad(cp,[a[0],T1,a[1]],[b[0],T1,b[1]],[b[0]+sx*e.ux*.4,T1,b[1]+sx*e.uz*.4],[a[0]+sx*e.ux*.4,T1,a[1]+sx*e.uz*.4],0,1,0,lip);
      const mx=(a[0]+b[0])/2+sx*e.ux*.2,mz=(a[1]+b[1])/2+sx*e.uz*.2;fx.box(mx,T1+.1,mz,e.d,.06,.06,gf,yawN);fx.box(mx,T1+1.7,mz,e.d,.06,.06,gf,yawN);for(let t=.2;t<e.d;t+=.42){const c=SLOT.P(sx*(h+.2),t);fx.box(c[0],T1+.1,c[1],.04,1.6,.04,gf,yawN);}}
    for(let k=0;k<S.N;k++){const c=SLOT.P(0,(k+.5)*S.tr);fx.box(c[0],S.yF-.3,c[1],e.w,(k+1)*S.rh+.3,S.tr,k%2?st1:st2,yaw);}
    {const c=SLOT.P(0,(S.run+e.d)/2);fx.box(c[0],S.yF-.3,c[1],e.w,S.yT-S.yF+.3,e.d-S.run,st1,yaw);}
    {const c=SLOT.P(0,-1);fx.box(c[0],S.yF+3,c[1],e.w+1.4,.16,3.6,ylw,yaw);fx.box(c[0],S.yF+2.86,c[1],e.w+1.5,.14,3.7,ylw2,yaw);for(const sx of[1,-1]){const p=SLOT.P(sx*(h+.5),-2.6);fx.box(p[0],S.yF-.2,p[1],.12,3.1,.12,post,yaw);}}
    /* 38판(6차): out_m 을 적으면 탑이 담 밖으로 그만큼만 나온다(나머지는 담 안쪽). 담이 인도 바로 뒤에 서면서 탑이 인도를 막지 않게 */
    if(e.lift){const L=e.lift,hs=L.size_m/2,ln=L.out_m!==undefined?hs-L.out_m:-(hs+.05),c=SLOT.P(S.sN*L.offset_m,ln),y0=S.yF-.2,H=S.yT+L.above_wall_m-y0;
      fx.box(c[0],y0,c[1],L.size_m-.14,H,L.size_m-.14,gls,yaw);for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=SLOT.P(S.sN*L.offset_m+u*(hs-.07),ln+v*(hs-.07));fx.box(p[0],y0,p[1],.14,H+.05,.14,frm,yaw);}
      for(let y=y0+2.6;y<y0+H-.4;y+=2.6)fx.box(c[0],y,c[1],L.size_m,.1,L.size_m,frm,yaw);fx.box(c[0],y0+H,c[1],L.size_m+.2,.18,L.size_m+.2,frm,yaw);
      {const p=SLOT.P(S.sN*L.offset_m,ln-hs-.02);fx.box(p[0],y0+.2,p[1],1.2,2.2,.05,[150,158,160],yaw);}}
    if(e.door){const p=SLOT.P(S.sN*e.door.offset_m,-.07);fx.box(p[0],S.yF-.1,p[1],1.36,2.36,.08,post,yaw);fx.box(p[0],S.yF-.1,p[1],1.14,2.22,.12,dr,yaw);}}
  for(const q of D.schProps||[]){const[k,x,z,yd]=q,y=hillAt(x,z),yw=yd*Math.PI/180;
    if(k==='ybox'){fx.box(x,y,z,1.15,.8,.8,C('#f2c81e'),yw);fx.box(x,y+.8,z,1.21,.07,.86,C('#d8ae12'),yw);}
    else if(k==='shade'){fx.box(x,y,z,.12,3.1,.12,C('#8d9299'),yw);fx.box(x,y+3.02,z,4.2,.1,4.2,C('#d9cdb1'),yw+.785);fx.box(x,y+3.12,z,2.4,.1,2.4,C('#cfc2a3'),yw+.785);}}
  let m=g.mesh(lam(bt),true);if(m){m.castShadow=m.receiveShadow=true;scene.add(m);}
  pg.base=0;m=pg.mesh(lam(pt),true);if(m){m.castShadow=m.receiveShadow=true;scene.add(m);}
  {const sm=lam(st);sm.emissive=new T.Color(0x4f4a3f);m=sg.mesh(sm,true);if(m){m.castShadow=m.receiveShadow=true;scene.add(m);}}
  m=cp.mesh(lam(null),true);if(m){m.receiveShadow=true;scene.add(m);}
  if(gmat){m=cg.mesh(gmat,true);if(m){m.receiveShadow=true;scene.add(m);}}
  m=fx.mesh(lam(null),true);if(m){m.castShadow=true;scene.add(m);}
  /* 40판: 가늘고 옅은 연두색 그물(현민초) */
  {const nt2=tex(64,64,(q,w,h)=>{q.clearRect(0,0,w,h);q.fillStyle='rgba(120,190,120,.07)';q.fillRect(0,0,w,h);q.strokeStyle='rgba(92,168,96,.42)';q.lineWidth=1.2;for(let v=0;v<=64;v+=16){q.beginPath();q.moveTo(v,0);q.lineTo(v,h);q.stroke();q.beginPath();q.moveTo(0,v);q.lineTo(w,v);q.stroke();}});m=nf.mesh(new T.MeshBasicMaterial({map:nt2,transparent:true,depthWrite:false,side:T.DoubleSide}),true);if(m){m.renderOrder=3;scene.add(m);}}
  m=ng.mesh(new T.MeshBasicMaterial({map:nt,transparent:true,depthWrite:false,side:T.DoubleSide,vertexColors:true}),true);if(m){m.renderOrder=3;scene.add(m);}}
/* 37판: 두 동을 잇는 유리 건물(data/overrides/apartments.json 의 bridges). 지도 자료에 없어 사진을 보고 어림한 크기 */
/* ---------- 나무 데크 길(37판, data/overrides/terrain.json 의 decks) ----------
   위 끝의 땅 높이에서 아래 끝의 땅 높이까지 고르게 내려가는 길. 비탈보다 높은 곳은 기둥으로 받치고, 비탈이 더 높은 곳은 땅에 바짝 붙는다.
   데크 위에서는 hillAt 이 데크 높이를 준다(사람이 그 위를 걷는다). 양옆 난간은 지나갈 수 없다 */
/* 39.1판: o.level = 처음 높이 그대로 뻗는 높은 데크(달팽이 언덕 꼭대기의 데크 다리), o.fall = 그 높이(o.top)에서 땅까지 내려가는 나무 계단.
   둘 다 '높은 데크'(hi)라서 밑으로 걸어 지나갈 수 있다: deckAt 에 내 높이를 주지 않거나 내 높이가 데크보다 1.2m 넘게 낮으면 데크가 없는 것으로 친다 */
const mkDeck=(P,w,steps,o)=>{let wet=null;const cum=[0];for(let i=1;i<P.length;i++)cum.push(cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const len=cum[cum.length-1],hw=w/2;let ST=steps?.4:.5,n=Math.ceil(len/ST);
  const at=s=>{let i=1;while(i<cum.length-1&&cum[i]<s)i++;const l=(cum[i]-cum[i-1])||1,t=(s-cum[i-1])/l,a=P[i-1],b=P[i];return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,(b[0]-a[0])/l,(b[1]-a[1])/l];};
  const gy=s=>{const[x,z,ux,uz]=at(Math.max(0,Math.min(len,s)));return Math.max(hillG(x,z),hillG(x-uz*hw,z+ux*hw),hillG(x+uz*hw,z-ux*hw));};
  const y0=gy(0),y1=gy(len);let Y;
  if(o&&o.fall){const yT=o.top,yE=y1+.02,N=Math.max(1,Math.ceil((yT-yE)/.17));ST=len/N;n=N;Y=new Float32Array(n+1);for(let k=0;k<=n;k++)Y[k]=k<N?yT-(k+1)*(yT-yE)/N:yE;}
  else if(o&&o.level){Y=new Float32Array(n+1);Y.fill(y0+.12);}
  else if(steps){Y=new Float32Array(n+1);for(let k=0;k<=n;k++)Y[k]=Math.max(gy(k*ST),gy(k*ST+ST/2),gy(k*ST+ST))+.02;
    /* 39.4판: 돌 징검다리(o.stones). 물 위의 칸(wet)은 물 위로 한 뼘 올라온 돌이고, 세 칸마다 한 칸은 비워 돌 사이로 물이 흐르게 한다 */
    /* 39.4판: 낮은 땅의 계단(o.nocap)은 양 끝 두 칸을 가운데 선의 땅 높이에 맞춘다. 양옆까지 본 높이(위 gy)를 쓰면 비탈을 비스듬히 내려오는 계단의 끝 칸이 땅보다 떠서, 아래에서 올라설 수 없었다 */
    if(o&&o.nocap){const cy=s=>{const[x,z]=at(Math.max(0,Math.min(len,s)));return hillG(x,z);};for(const k of new Set([0,1,n-1,n]))if(k>=0&&k<=n)Y[k]=Math.max(cy(k*ST),cy(k*ST+ST/2),cy(k*ST+ST))+.02;}
    if(o&&o.stones){wet=new Uint8Array(n+1);for(let k=0;k<=n;k++){const[x,z]=at(Math.min(len,k*ST+ST/2));for(const s of gL.at(x,z))if(segD(x,z,s.a,s.b,s.c,s.d)[0]<s.w/2+.4){wet[k]=1;Y[k]+=.3;break;}}}}      /* 디딤판 하나하나의 높이 */
  else{Y=new Float32Array(n+1);for(let k=0;k<=n;k++){const s=Math.min(len,k*ST);Y[k]=Math.max(y0+(y1-y0)*s/len,gy(s)+.15*Math.min(1,s/2,(len-s)/2));}}
  /* 40판: 비탈에서 꺾이는 계단은 꺾인 자리의 디딤판이 한 번에 0.76m 낮아져(양옆까지 본 땅 높이가 갑자기 바뀐다) 오르내릴 수 없었다(다리1 남쪽 계단). 이웃한 디딤판의 차이가 0.5m 를 넘으면 낮은 쪽을 그만큼 올린다 */
  if(steps&&!(o&&(o.fall||o.level||o.stones)))for(let r=0,ch=1;ch&&r<20;r++){ch=0;for(let k=1;k<n;k++){const m=Math.max(Y[k-1],Y[k+1])-.5;if(Y[k]<m-1e-4){Y[k]=m;ch=1;}}}
  const fl=[];for(const v of P)fl.push(v[0],v[1]);const b=box(fl);
  /* 난간: 데크의 양옆 선을 '막는 선분'에 넣는다(양 끝 1.2m 는 드나드는 자리). 계단은 막지 않는다 */
  if(!steps&&!(o&&o.hi))for(const sx of[1,-1]){let pv=null;for(let s=1.2,last=false;!last;s+=2){if(s>=len-1.2){s=len-1.2;last=true;}const[x,z,ux,uz]=at(s),c=[x-uz*(hw+.05)*sx,z+ux*(hw+.05)*sx];if(pv)for(const key of new Set([wk(pv[0],pv[1]),wk(c[0],c[1]),wk(pv[0]-.6,pv[1]-.6),wk(c[0]+.6,c[1]+.6),wk(pv[0]+.6,pv[1]-.6),wk(c[0]-.6,c[1]+.6)]))(wallG.get(key)||wallG.set(key,[]).get(key)).push([pv[0],pv[1],c[0],c[1]]);pv=c;}}
  return{hi:!!(o&&o.hi),fall:!!(o&&o.fall),nocap:!!(o&&o.nocap),wet,P,cum,len,hw,ST,n,Y,at,steps,b:[b[0]-hw-1,b[1]-hw-1,b[2]+hw+1,b[3]+hw+1],yAt:steps?s=>Y[Math.max(0,Math.min(n,Math.floor(s/ST)))]:s=>{const u=Math.max(0,Math.min(n,s/ST)),k=Math.min(n-1,Math.floor(u));return Y[k]+(Y[k+1]-Y[k])*(u-k);}};};
/* 40판: 119 옆 고속도로(D.fly 의 st 'hw')에서 사람이 못 지나가는 곳. 땅 위를 지나는 구간(ab 부터)은 양옆 벽이 막고, 다리 구간은 다릿발만 막는다.
   동탄순환대로 다리(SPANS) 밑에서는 막는 선이 다리 위 사람까지 막으므로 끊고, 끊긴 자리에서 그 길과 나란히 바깥으로 막아 밑으로 들어가지 못하게 한다 */
function hwBlock(F){const q=F.q,H=q.hw+.1,s0=q.ab>=0?q.ab:0;
  for(const sd of[-1,1]){let pv=null,po=null,n=0;for(let s=s0;;s+=.25){      /* 끊기는 자리를 0.25m 로 찾는다(2m 로 찾으면 그 틈으로 들어갈 수 있었다) */
      const e=Math.min(s,F.len),end=e>=F.len,p=F.P(e,sd*H),S=inSpan(p[0],p[1],.55);
      if(!S&&pv&&(n>=8||end)){addWall(pv[0],pv[1],p[0],p[1]);pv=p;n=0;}
      const T0=S&&pv?S:!S&&!pv&&po?po:null;if(T0){const w=S?pv:p,r=T0.r.p,m=r.length,l=Math.hypot(r[m-2]-r[0],r[m-1]-r[1]);let ux=(r[m-2]-r[0])/l,uz=(r[m-1]-r[1])/l;const c=F.at(e);if(S){const a=F.P(e-.25,sd*H);addWall(pv[0],pv[1],a[0],a[1]);w[0]=a[0];w[1]=a[1];}if((ux*-c.uz+uz*c.ux)*sd<0){ux=-ux;uz=-uz;}for(let k=0;k<9;k++)addWall(w[0]+ux*k*2,w[1]+uz*k*2,w[0]+ux*(k*2+2),w[1]+uz*(k*2+2));}
      if(S)pv=null;else if(!pv){pv=p;n=0;}n++;po=S;if(end)break;}}
  if(q.ab>=0)for(let o=-H;o<H-.1;o+=2){const a=F.P(q.ab+.3,o),b=F.P(q.ab+.3,Math.min(H,o+2));addWall(a[0],a[1],b[0],b[1]);}
  for(const[x,z]of q.bents||[])for(const[a,b,c,d]of[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]])addWall(x+a*.55,z+b*.55,x+c*.55,z+d*.55);}
/* 땅 위 구간의 방음터널 안이면 그 지붕 높이(카메라가 터널 벽을 뚫고 들어가지 않게) */
const hwTop=(x,z)=>{if(GPZ){const v=GPZ.top(x,z);if(v!==undefined)return v;}for(const F of FLYS){if(F.q.st!=='hw'||x<F.b[0]||x>F.b[2]||z<F.b[1]||z>F.b[3])continue;const L=F.q.line;let acc=0;for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,t=(x-a[0])*ux+(z-a[1])*uz;if(t>=0&&t<=l&&Math.abs((z-a[1])*ux-(x-a[0])*uz)<F.q.hw+.4&&acc+t>=F.q.ab)return F.at(acc+t).y+7;acc+=l;}}return undefined;};
/* ---------- 40판: 고가도로(roads.json 의 flyovers → D.fly) ----------
   땅의 길과 따로, 땅 위로 높이 지나가는 찻길. 밑의 찻길과 산책길은 그대로 이어지고, 사람은 다릿발만 피해 밑으로 지나다닌다(고가 위로는 올라갈 수 없다).
   s 는 가운데 선을 따라 잰 거리, o 는 옆으로 잰 거리(+가 선 방향의 오른쪽) */
const FLYS=(D.fly||[]).map(q=>{const cum=[0],L=q.line;for(let i=1;i<L.length;i++)cum.push(cum[i-1]+Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));const len=cum[cum.length-1];
  const at=s=>{let i=1;while(i<L.length-1&&cum[i]<s)i++;const a=L[i-1],b=L[i],l=cum[i]-cum[i-1]||1,t=(s-cum[i-1])/l,ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;return{x:a[0]+ux*(s-cum[i-1]),z:a[1]+uz*(s-cum[i-1]),y:a[2]+(b[2]-a[2])*t,ux,uz};};
  const F={q,len,at,P:(s,o)=>{const c=at(s);return[c.x-c.uz*o,c.z+c.ux*o,c.y];}},b=box(L.reduce((a,v)=>(a.push(v[0],v[1]),a),[])),m=q.hw+q.over+2;F.b=[b[0]-m,b[1]-m,b[2]+m,b[3]+m];
  /* 다릿발: 가로보 하나를 두 다리가 받친다(다리는 아래로 갈수록 안쪽으로 모인다). 다리마다 네모난 둘레를 '막는 선분'에 넣는다 */
  if(q.st==='hw'){hwBlock(F);F.legs=[];return F;}
  F.legs=[];for(const s of q.piers)for(const sd of[-1,1]){const lg={s,sd,ot:sd*6.1,ob:sd*4.1,hu:.95,hv:1.05};F.legs.push(lg);const e=.55,c=[[s-e,lg.ob-e*sd],[s+e,lg.ob-e*sd],[s+e,lg.ob+e*sd],[s-e,lg.ob+e*sd]].map(v=>F.P(v[0],v[1]));
    for(let i=0;i<4;i++){const a=c[i],d=c[(i+1)%4];for(const key of new Set([wk(a[0],a[1]),wk(d[0],d[1]),wk(a[0]-.6,a[1]-.6),wk(d[0]+.6,d[1]+.6),wk(a[0]+.6,a[1]-.6),wk(d[0]-.6,d[1]+.6)]))(wallG.get(key)||wallG.set(key,[]).get(key)).push([a[0],a[1],d[0],d[1]]);}}
  return F;});
/* 그 자리 위의 고가 바닥 높이(없으면 undefined). 카메라가 고가를 뚫고 올라가지 않게 할 때 쓴다 */
const flyAt=(x,z,m=0)=>{for(const F of FLYS){if(x<F.b[0]||x>F.b[2]||z<F.b[1]||z>F.b[3])continue;const L=F.q.line;let acc=0;for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,t=(x-a[0])*ux+(z-a[1])*uz,o=(z-a[1])*ux-(x-a[0])*uz;if(t>=(i===1?-F.q.over:0)-m&&t<=l+(i===L.length-1?F.q.over:0)+m&&Math.abs(o)<=F.q.hw+m)return F.at(acc+t).y;acc+=l;}}return undefined;};
/* 40.1판: 땅보다 한 단(q.plaza m) 높은 네모 마당(terrain.json decks 의 plaza_m). 양 끝 1.2m 는 계단이고 긴 옆면으로는 오르지 못한다(main.js 의 단차 판정). 그림은 놀이기구 쪽(PlaySets 96)이 그린다.
   다리 밑에 있어서, 다리 위를 걷는 사람(내 높이가 훨씬 높다)에게는 없는 것으로 친다 */
const mkPlaza=q=>{const[a,b]=q.line,l=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,hw=q.w/2,g=hillG((a[0]+b[0])/2,(a[1]+b[1])/2),h=q.plaza,bx=box([a[0],a[1],b[0],b[1]]);
  return{plaza:true,nocap:true,steps:true,P:[a,b],cum:[0,l],len:l,hw,ST:.3,n:Math.ceil(l/.3),Y:[g],at:s=>[a[0]+ux*s,a[1]+uz*s,ux,uz],b:[bx[0]-hw-1,bx[1]-hw-1,bx[2]+hw+1,bx[3]+hw+1],yAt:s=>{const e=Math.min(s,l-s);return e>=1.2?g+h:g+h*Math.min(1,(Math.floor(Math.max(0,e)/.3)+1)/5);}};};
/* 39.4판: 방음벽(D.extra.sport 의 종류 7)은 지나갈 수 없다. 벽 선을 '막는 선분'에 넣는다 */
const SPW=[];for(const q of(D.extra&&D.extra.sport)||[]){if(q[0]===1){/* 45판: 골대 그물은 뚫고 지나갈 수 없다(앞으로는 드나든다) */const a=q[3]*Math.PI/180,c=Math.cos(a),s=Math.sin(a),P=(u,v)=>[q[1]+u*q[4]*c-v*s,q[2]+u*q[4]*s+v*c];for(const[A,B]of[[P(.3,-3.66),P(1.9,-3.66)],[P(.3,3.66),P(1.9,3.66)],[P(1.9,-3.66),P(1.9,3.66)]])SPW.push([1,...A,0,...B]);continue;}if(q[0]!==7&&q[0]!==19&&q[0]!==20&&q[0]!==23)continue;SPW.push(q);if(q[0]===23){const l=Math.hypot(q[4]-q[1],q[5]-q[2]),o=q[6]*.8+.1,nx=-(q[5]-q[2])/l*o,nz=(q[4]-q[1])/l*o;SPW.push([23,q[1]+nx,q[2]+nz,0,q[4]+nx,q[5]+nz]);SPW.push([23,q[1],q[2],0,q[1]+nx,q[2]+nz],[23,q[4],q[5],0,q[4]+nx,q[5]+nz]);}}/* 23 돌 계단 자리는 네 변을 모두 막아 발이 돌 속에 묻히지 않게 한다 */
for(const q of SPW){const x0=q[1],z0=q[2],x1=q[4],z1=q[5],l=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.ceil(l/2));let pv=[x0,z0];for(let i=1;i<=n;i++){const c=[x0+(x1-x0)*i/n,z0+(z1-z0)*i/n];for(const key of new Set([wk(pv[0],pv[1]),wk(c[0],c[1]),wk(pv[0]-.6,pv[1]-.6),wk(c[0]+.6,c[1]+.6),wk(pv[0]+.6,pv[1]-.6),wk(c[0]-.6,c[1]+.6)]))(wallG.get(key)||wallG.set(key,[]).get(key)).push([pv[0],pv[1],c[0],c[1]]);pv=c;}}
const DKID={},DECKS=(D.decks||[]).map(q=>{const d=q.plaza?mkPlaza(q):mkDeck(q.line,q.w,!!q.fall,q.level?{level:1,hi:1}:q.fall?{fall:1,hi:1,top:DKID[q.after]?DKID[q.after].Y[0]:0}:null);if(q.id)DKID[q.id]=d;
  /* 같은 자리의 지도 보행로는 데크가 대신한다(바닥 띠를 따로 그리지 않는다) */
  for(const r of roads){if(r.k<5||r.k===8)continue;let ok=r.p.length>=4;for(let i=0;i<r.p.length&&ok;i+=2){let m=1e9;for(let j=1;j<q.line.length;j++)m=Math.min(m,segD(r.p[i],r.p[i+1],q.line[j-1][0],q.line[j-1][1],q.line[j][0],q.line[j][1])[0]);if(m>3)ok=false;}if(ok)r.deck=true;}
  return d;});
/* 낮은 땅의 비탈에 놓인 계단(지도에 '계단'으로 적힌 길): 돌 디딤판을 놓는다. 걸으면 한 칸씩 오르내린다 */
for(const r of roads){if(!(r.fl&512)||r.p.length<4)continue;const P=[];for(let i=0;i<r.p.length;i+=2)P.push([r.p[i],r.p[i+1]]);r.deck=true;DECKS.push(mkDeck(P,Math.min(r.w,2.2),true,{stones:1}));}      /* 39.4판: 돌 징검다리 */
if(LOW.length)for(const r of roads){if(r.k!==8||r.p.length<4||r.deck)continue;let hit=false;const P=[];for(let i=0;i<r.p.length;i+=2){P.push([r.p[i],r.p[i+1]]);if(lowAt(r.p[i],r.p[i+1]).f>0)hit=true;}if(!hit)continue;r.deck=true;DECKS.push(mkDeck(P,r.w,true,{nocap:1}));}
/* 38판(3차): 학교 동쪽 계단 들머리의 계단. 돌담 발치 높이에서 학교 터 높이까지 한 칸씩 오른다. 양옆(돌담의 안쪽 면)과 승강기 탑은 지나갈 수 없다 */
let SGS=null;
if(SGT){const w=WALLS.find(q=>q.school);if(w){const g=SGT,yF=hillG(g.x-g.nx*1.2,g.z-g.nz*1.2),yT=w.top,N=Math.max(1,Math.ceil((yT-yF)/.17)),run=g.d-1.2,tr=run/N,rh=(yT-yF)/N,A=[g.x,g.z],B=[g.x+g.nx*g.d,g.z+g.nz*g.d],hw=g.w/2-.1,sN=g.uz<0?1:-1;
    SGS={yF,yT,N,tr,rh,run,sN};
    DECKS.push({own:true,steps:true,P:[A,B],cum:[0,g.d],len:g.d,hw,n:0,b:[Math.min(A[0],B[0])-hw-1,Math.min(A[1],B[1])-hw-1,Math.max(A[0],B[0])+hw+1,Math.max(A[1],B[1])+hw+1],yAt:s=>s>=run?yT:yF+rh*Math.min(N,Math.floor(s/tr)+1)});
    for(const sx of[1,-1]){const a=SLOT.P(sx*g.w/2,0),b=SLOT.P(sx*g.w/2,g.d);addWall(a[0],a[1],b[0],b[1]);}
    if(g.lift){const L=g.lift,h=L.size_m/2,c=[sN*L.offset_m,L.out_m!==undefined?h-L.out_m:-(h+.05)],q=[[-h,-h],[h,-h],[h,h],[-h,h]].map(v=>SLOT.P(c[0]+v[0],c[1]+v[1]));for(let i=0;i<4;i++)addWall(q[i][0],q[i][1],q[(i+1)%4][0],q[(i+1)%4][1]);}}}
if(DECKS.length)deckAt=(x,z,y)=>{for(const d of DECKS){const b=d.b;if(x<b[0]||x>b[2]||z<b[1]||z>b[3])continue;let bd=1e9,bs=0;for(let i=1;i<d.P.length;i++){const a=d.P[i-1],c=d.P[i],q=segD(x,z,a[0],a[1],c[0],c[1]);if(q[0]<bd){bd=q[0];bs=d.cum[i-1]+Math.hypot(q[1]-a[0],q[2]-a[1]);}}if(bd<=d.hw){if(d.own){const n=sgUV(x,z)[1];if(n<0||n>d.len)continue;}if(d.nocap&&(bs<.001||bs>d.len-.001)){const e=d.at(bs<.001?0:d.len),t=(x-e[0])*e[2]+(z-e[1])*e[3];if(bs<.001?t<0:t>0)continue;}const v=d.yAt(bs);if(d.plaza&&y!==undefined&&y>v+2.5)continue;if(d.hi&&(y===undefined||y<v-1.2))continue;return v;}}return undefined;};
/* 높은 데크 밑의 머리 높이(데크 바닥에서 땅까지). 높은 데크가 없는 자리는 undefined */
const deckClear=(x,z)=>{const v=deckAt(x,z,1e9);if(v===undefined)return undefined;const g=deckAt(x,z);return g===undefined?v-hillG(x,z):undefined;};
function deckBuild(scene,mat){if(!DECKS.length&&!CULV.length)return;const g=new Geo();g.base=0;const W1=C('#a9764c'),W2=C('#986840'),BM=C('#6b4a30'),RL=C('#5b3d27'),PS=C('#4a3322');
  const quad=(a,b,c,d,nx,ny,nz,col)=>{const k=g.v(a[0],a[1],a[2],nx,ny,nz,0,0,col);g.v(b[0],b[1],b[2],nx,ny,nz,0,0,col);g.v(c[0],c[1],c[2],nx,ny,nz,0,0,col);g.v(d[0],d[1],d[2],nx,ny,nz,0,0,col);g.i.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2);};
  const ST1=C('#c9c5bb'),ST2=C('#b3afa5'),ST3=C('#8f8b83');
  /* 39.1판: 높은 데크에서 땅으로 내려가는 나무 계단. 디딤판, 옆 판, 난간, 받침 기둥 */
  for(const d of DECKS){if(!d.fall)continue;const A0=d.at(0),ux=A0[2],uz=A0[3],nx=-uz,nz=ux,yaw=-Math.atan2(uz,ux),yT=d.Y[0]+(d.Y[0]-d.Y[1]),yE=d.Y[d.n];
    const pt=(s,o,y)=>[A0[0]+ux*s+nx*o,y,A0[1]+uz*s+nz*o];
    for(let k=0;k<d.n;k++){const s0=k*d.ST,s1=s0+d.ST,y=d.Y[k]+.02,yp=(k?d.Y[k-1]:yT)+.02;quad(pt(s0,d.hw,y),pt(s0,-d.hw,y),pt(s1,-d.hw,y),pt(s1,d.hw,y),0,1,0,k%2?W1:W2);quad(pt(s0,d.hw,y),pt(s0,-d.hw,y),pt(s0,-d.hw,yp),pt(s0,d.hw,yp),-ux,0,-uz,BM);}
    for(const sx of[1,-1]){const o=d.hw*sx;quad(pt(0,o,yT+.04),pt(d.len,o,yE+.04),pt(d.len,o,yE-.3),pt(0,o,yT-.42),nx*sx,0,nz*sx,BM);
      for(const[h0,h1]of[[1.05,1.15],[.55,.62]])quad(pt(0,o,yT+h0),pt(d.len,o,yE+h0),pt(d.len,o,yE+h1),pt(0,o,yT+h1),nx*sx,0,nz*sx,RL);
      for(let s=0;s<=d.len+.01;s+=d.len/Math.max(2,Math.round(d.len/1.3))){const y=yT+(yE-yT)*s/d.len,p=pt(s,o,0);g.box(p[0],y-.1,p[2],.1,1.25,.1,PS,yaw);}
      for(let s=.3;s<d.len-1.5;s+=2.6){const y=yT+(yE-yT)*s/d.len,p=pt(s,o*.82,0),gy=hillG(p[0],p[2]);if(y-gy>.7)g.box(p[0],gy-.2,p[2],.22,y-gy-.1,.22,PS,yaw);}}}
  for(const d of DECKS){if(!d.steps||d.own||d.fall||d.plaza)continue;for(let k=0;k<d.n;k++){const s0=k*d.ST,s1=Math.min(d.len,s0+d.ST);if(s1-s0<.05)continue;if(d.wet&&d.wet[k]&&k%3===2)continue;const A=d.at(s0),B=d.at(s1),y=d.Y[k],yl=Math.min(k?d.Y[k-1]:y,k<d.n-1?d.Y[k+1]:y,y)-.05,
      aL=[A[0]-A[3]*d.hw,y,A[1]+A[2]*d.hw],aR=[A[0]+A[3]*d.hw,y,A[1]-A[2]*d.hw],bL=[B[0]-B[3]*d.hw,y,B[1]+B[2]*d.hw],bR=[B[0]+B[3]*d.hw,y,B[1]-B[2]*d.hw],dn=p=>[p[0],yl-.25,p[2]];
      quad(aL,aR,bR,bL,0,1,0,k%2?ST1:ST2);quad(aL,aR,dn(aR),dn(aL),-A[2],0,-A[3],ST3);quad(bL,bR,dn(bR),dn(bL),B[2],0,B[3],ST3);quad(aL,bL,dn(bL),dn(aL),-A[3],0,A[2],ST3);quad(aR,bR,dn(bR),dn(aR),A[3],0,-A[2],ST3);}}
  for(const d of DECKS){if(d.steps)continue;const PL=.6,n=Math.ceil(d.len/PL);let prev=null;
    for(let k=0;k<=n;k++){const s=Math.min(d.len,k*PL),[x,z,ux,uz]=d.at(s),y=d.yAt(s)+.02,nx=-uz,nz=ux,cur={L:[x+nx*d.hw,y,z+nz*d.hw],R:[x-nx*d.hw,y,z-nz*d.hw]},yaw=-Math.atan2(uz,ux),rail=s>1.2&&s<d.len-1.2;
      if(prev){quad(prev.L,prev.R,cur.R,cur.L,0,1,0,k%2?W1:W2);
        for(const[A,B,sx]of[[prev.L,cur.L,1],[prev.R,cur.R,-1]]){quad(A,B,[B[0],B[1]-.28,B[2]],[A[0],A[1]-.28,A[2]],nx*sx,0,nz*sx,BM);
          if(rail)for(const[h0,h1]of[[1.02,1.12],[.52,.59]])quad([A[0],A[1]+h0,A[2]],[B[0],B[1]+h0,B[2]],[B[0],B[1]+h1,B[2]],[A[0],A[1]+h1,A[2]],nx*sx,0,nz*sx,RL);}}
      prev=cur;
      if(k%4===2&&rail){for(const sx of[1,-1])g.box(x+nx*d.hw*sx,y,z+nz*d.hw*sx,.1,1.14,.1,PS,yaw);
        if(k%8===2)for(const sx of[1,-1]){const px=x+nx*(d.hw-.25)*sx,pz=z+nz*(d.hw-.25)*sx,gy=hillG(px,pz),pw=y-gy>2?.26:.2;if(y-gy>.5)g.box(px,gy-.2,pz,pw,y-gy+.1,pw,PS,yaw);}}}}
  /* 물길이 찻길 둑 앞에서 끊긴 자리: 물 나오는 문(콘크리트 벽과 어두운 구멍). 실제로는 다리인 곳도 있다(기록: terrain.json) */
  {const CC=C('#b9b6ad'),DKc=C('#15191c');for(const c of CULV){const l=Math.hypot(c.dx,c.dz)||1,ux=c.dx/l,uz=c.dz/l,gy=hillG(c.x,c.z),cx=c.x+ux*1.1,cz=c.z+uz*1.1,W=c.w+3.2,px=-uz,pz=ux;
      g.box(cx,gy-.6,cz,W,3.6,.8,CC,Math.atan2(-ux,-uz));const fx=cx-ux*.43,fz=cz-uz*.43,h=(c.w+.4)/2;quad([fx-px*h,gy-.2,fz-pz*h],[fx+px*h,gy-.2,fz+pz*h],[fx+px*h,gy+1.9,fz+pz*h],[fx-px*h,gy+1.9,fz-pz*h],-ux,0,-uz,DKc);}}
  pour(g,mat,true,true,true);}
const BRIDGES=(D.bridges||[]).map(q=>{const[ax,az]=q.a,[bx,bz]=q.b,l=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/l,tz=(bz-az)/l,nx=-tz,nz=tx,ba=inBuilding(ax-tx*1.5,az-tz*1.5,0),bb=inBuilding(bx+tx*1.5,bz+tz*1.5,0);
  const o={q,ax,az,bx,bz,l,tx,tz,nx,nz,ba,bb,tw:null};
  if(q.tower){const t=q.tower,s=t.shift_m||0,d=t.depth_m/2,P=(u,v)=>[ax+tx*l*u+nx*(s+v),az+tz*l*u+nz*(s+v)];o.tw=[P(t.t0,-d),P(t.t1,-d),P(t.t1,d),P(t.t0,d)];
    /* 유리 탑은 지나갈 수 없다 */
    for(let i=0;i<4;i++){const a=o.tw[i],b=o.tw[(i+1)%4];for(const key of new Set([wk(a[0],a[1]),wk(b[0],b[1]),wk(a[0]-.6,a[1]-.6),wk(b[0]+.6,b[1]+.6)]))(wallG.get(key)||wallG.set(key,[]).get(key)).push([a[0],a[1],b[0],b[1]]);}}
  return o;});
{const o=BRIDGES.find(o=>o.q.plaza);if(o&&window.GatePlaza){GPZ=GatePlaza.init(o.q.plaza,addWall);const d0=deckAt;deckAt=(x,z,y)=>{const v=GPZ.at(x,z);return v!==undefined?v:d0(x,z,y);};
  for(const f of o.q.plaza.blds){const b=gB.at(f.at[0],f.at[1]).find(b=>b.t==='apt'&&inPoly(b.g,f.at[0],f.at[1]));if(b)b.gp=f;}}}
/* 38판(3차): 아파트 단지 문주(apartments.json 의 gates). 들머리 길 양옆의 기둥과 작은 건물, 그 위에 길 너비만큼 긴 납작 지붕.
   로드뷰에서 본 것: 남쪽에 세로 줄무늬 밝은 회색 돌기둥과 갈색 나무살 기둥, 북쪽에 갈색 기둥과 검은 상자 모양 작은 건물, 지붕 아랫면 나뭇결, 테두리에 단지 이름 글자.
   자리, 치수, 테두리 색, 글자 모양은 어림(글자는 읽지 못해 지도 자료의 단지 이름을 적었다). 기둥과 작은 건물은 지나갈 수 없다 */
const AGATES=(D.aptGates||[]).map(q=>{const[cx,cz]=q.at,l=Math.hypot(q.toward[0]-cx,q.toward[1]-cz),tx=(q.toward[0]-cx)/l,tz=(q.toward[1]-cz)/l;let nx=-tz,nz=tx;if(nz<0){nx=-nx;nz=-nz;}      /* +n 은 남쪽 */
  const hw=(q.road_width_m||6.4)/2,P=(a,b)=>[cx+tx*a+nx*b,cz+tz*a+nz*b],
    parts=q.kind==='custom'?q.parts.filter(o=>o.k!=='planter'||true):[{k:'stone',b:hw+1.15,w:1.5,d:1.5},{k:'slat',b:hw+3.25,w:1.2,d:1.2},{k:'brown',b:-(hw+1.1),w:1.4,d:1.4},{k:'box',b:-(hw+4.5),w:4.2,d:3.6}];      /* 39.1판: kind custom 은 기둥·살 벽·붙은 건물의 자리와 크기를 apartments.json 에 적는다 */
  for(const o of parts){if(o.k==='soffit'||o.k==='panel'||o.k==='plate')continue;const t=o.t||0,c4=[P(t-o.w/2,o.b-o.d/2),P(t+o.w/2,o.b-o.d/2),P(t+o.w/2,o.b+o.d/2),P(t-o.w/2,o.b+o.d/2)];for(let i=0;i<4;i++)addWall(c4[i][0],c4[i][1],c4[(i+1)%4][0],c4[(i+1)%4][1]);}
  return{q,cx,cz,tx,tz,nx,nz,hw,P,parts};});
/* 39.1판: 옥상 테두리의 건물 이름 글자 판 */
function roofSigns(scene){for(const q of ROOFSIGNS){const th=q.th||1.25,W0=q.th?512:1024,tt=tex(W0,Math.round(W0*th/q.w),(c,w,h)=>{c.fillStyle=q.bg||'#5f6771';c.fillRect(0,0,w,h);c.fillStyle=q.fg||'#ffffff';c.textAlign='center';c.textBaseline='middle';c.font='700 '+Math.round(q.th?h*.32:h*.74)+'px "Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';c.fillText(q.s,w/2,h*.54,w*.94);},false);      /* 39.2판: th·bg·fg 를 주면 네모 글자 판(다이소 표시) */
    const m=new T.Mesh(new T.PlaneGeometry(q.w,th),new T.MeshLambertMaterial({map:tt}));m.position.set(q.x,q.y,q.z);m.rotation.y=Math.atan2(q.nx,q.nz);m.updateMatrix();m.matrixAutoUpdate=false;scene.add(m);}}
function aptGates(scene,plain){roofSigns(scene);if(!AGATES.length)return;const g=new Geo();g.base=0;
  const ST=C('#d2d0c9'),ST2=C('#aeaca5'),BR=C('#7d5236'),BR2=C('#5f3d28'),SL=C('#9a6842'),BK=C('#25272a'),BK2=C('#3a3d41'),GLS=C('#6f8796'),RF=C('#34373b'),FA=C('#2c2f33'),WD=C('#b07a4c'),WD2=C('#8f5f38');
  for(const G of AGATES){const{q,tx,tz,nx,nz,hw,P}=G,yaw=Math.atan2(-tz,tx),H=q.roof_height_m||6.5,RD=(q.roof_depth_m||5.2),gy=hillAt(G.cx,G.cz),RT=.55,b0=-(hw+2.4),b1=hw+4.3,RL=b1-b0,bm=(b0+b1)/2;
    if(q.kind==='custom'){const R=q.roof,yb=gy+R.height_m,rt=R.thick_m||.6,rd=R.depth_m,rl=R.b1-R.b0,rc=C(R.color||'#e9e7e2'),rm=(R.b0+R.b1)/2;
      for(const o of G.parts){const t=o.t||0,[x,z]=P(t,o.b),y=Math.min(hillAt(x,z),gy)-.2,col=C(o.color||'#dedcd6'),top=o.h?gy+o.h:yb,f=Math.sign(o.b)||1;
        if(o.k==='soffit'){g.box(x,yb-.16,z,o.w,.16,o.d,col,yaw);}      /* 39.4판: 지붕 아랫면에 붙는 얇은 판(파크아너스 문주 안쪽의 흰 테두리). 지나갈 수 있다 */
        else if(o.k==='slat'){g.box(x,y,z,o.w,top-y,o.d,C('#4a322b'),yaw);for(const f of[-1,1])for(let u=-o.w/2+.12;u<o.w/2;u+=.3){const[sx,sz]=P(u,o.b+f*(o.d/2+.05));g.box(sx,gy,sz,.14,top-gy,.1,col,yaw);}/* 41판: 끝면에도 살을 댄다(전에는 새까만 판으로 보였다) */for(const f of[-1,1])for(let u=-o.d/2+.12;u<o.d/2;u+=.3){const[sx,sz]=P(f*(o.w/2+.05),o.b+u);g.box(sx,gy,sz,.1,top-gy,.14,col,yaw);}}
        /* 43.1판: 55단지 문주(선생님 로드뷰 화면). leg 돌기둥과 바깥면의 세로 홈, panel 안쪽의 붉은 갈색 판과 밝은 세로 줄, plate 작은 판 */
        else if(o.k==='leg'){g.box(x,y,z,o.w,top-y,o.d,col,yaw);if(o.ribs)for(const u of[-1.25,-1.02,-.62,-.39,.02,.25,.66,.89]){const[sx,sz]=P(u,o.b+f*(o.d/2+.012));g.box(sx,gy-.2,sz,.07,top-gy+rt+.12,.03,col.map(v=>v*.74),yaw);}
          for(const v of[1.5,3,4.5]){g.box(x,gy+v,z,o.w+.012,.018,o.d+.012,col.map(v=>v*.87),yaw);}}
        else if(o.k==='panel'){g.box(x,gy,z,o.w,top-gy,o.d,col,yaw);for(let u=-o.w/2+.28;u<o.w/2;u+=.56){const[sx,sz]=P(u,o.b-f*(o.d/2+.015));g.box(sx,gy,sz,.07,top-gy,.035,C('#d9cfc5'),yaw);}}
        else if(o.k==='plate')g.box(x,gy+(o.y0||0),z,o.w,o.h-(o.y0||0),o.d,col,yaw);
        else if(o.k==='lodge'){g.box(x,y,z,o.w,top-y,o.d,col,yaw);g.box(x,top,z,o.w+.3,.16,o.d+.3,C(o.cap||'#c9c7c1'),yaw);const[wx,wz]=P(t+(o.face||1)*(o.w/2+.03),o.b);g.box(wx,gy+.45,wz,.05,top-gy-1.05,o.d*.82,GLS,yaw);
          if(o.side){/* 들머리 길 쪽 벽: 긴 창과 문 */const e=o.b-f*(o.d/2+.03),[ax,az]=P(t+o.w*.2,e),[dx,dz]=P(t-o.w*.24,e);g.box(ax,gy+1,az,o.w*.42,1.25,.05,GLS,yaw);g.box(dx,gy+.05,dz,1,2.15,.05,C('#565c63'),yaw);}}
        else if(o.k==='planter'){g.box(x,y,z,o.w,top-y,o.d,col,yaw);g.box(x,top,z,o.w-.3,.22,o.d-.3,C('#4f7a3e'),yaw);}
        else g.box(x,y,z,o.w,top-y,o.d,col,yaw);}
      {const[rx,rz]=P(0,rm);g.box(rx,yb,rz,rd,rt,rl,rc,yaw);g.box(rx,yb+rt,rz,rd+.16,.07,rl+.16,rc.map(v=>v*.86),yaw);
        if(R.wood){/* 나뭇결 아랫면: 두 기둥 사이에 짙은 판과 길게 뻗은 널 줄 */const L=G.parts.filter(o=>o.k==='leg'),s0=Math.min(...L.map(o=>o.b+o.d/2)),s1=Math.max(...L.map(o=>o.b-o.d/2)),wc=C(R.wood),w2=wc.map(v=>v*.62),dn=(u0,u1,y,col)=>{/* 상자에는 밑면이 없어 아래를 보는 판을 따로 댄다 */const c4=[P(u0,s0),P(u1,s0),P(u1,s1),P(u0,s1)],k=g.v(c4[0][0],y,c4[0][1],0,-1,0,0,0,col);for(let i=1;i<4;i++)g.v(c4[i][0],y,c4[i][1],0,-1,0,0,0,col);g.i.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2);};dn(-rd/2,rd/2,yb-.02,wc);for(let u=-rd/2+.3;u<rd/2-.2;u+=.3)dn(u-.03,u+.03,yb-.045,w2);}
        if(R.joints_m)for(const sd of[1,-1])for(let u=R.b0+R.joints_m;u<R.b1-.4;u+=R.joints_m){const[jx,jz]=P(sd*(rd/2+.004),u);g.box(jx,yb+.01,jz,.012,rt-.02,.02,rc.map(v=>v*.87),yaw);}}
      for(const t of q.texts||[]){const th=t.size||.5,tw=Math.min(rl-1,t.s.length*th*(/[가-힣]/.test(t.s)?1.05:.72)+.5),tt=tex(1024,Math.max(48,Math.round(1024*th/tw)),(c,w,h)=>{if(t.clear)c.clearRect(0,0,w,h);else{c.fillStyle=t.bg||R.color||'#e9e7e2';c.fillRect(0,0,w,h);}c.fillStyle=t.fg||'#44474c';c.textAlign='center';c.textBaseline='middle';c.font='700 '+Math.round(h*.8)+'px "Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';c.fillText(t.s,w/2,h*.54,w*.96);},false);
        for(const sd of t.face?[t.face]:[1,-1]){const[mx,mz]=P(sd*(rd/2+(t.clear?.03:.012)),t.b),m=new T.Mesh(new T.PlaneGeometry(tw,th),new T.MeshLambertMaterial(t.clear?{map:tt,transparent:true,depthWrite:false}:{map:tt}));m.position.set(mx,yb+rt/2,mz);m.rotation.y=Math.atan2(tx*sd,tz*sd);m.updateMatrix();m.matrixAutoUpdate=false;scene.add(m);}}
      continue;}
    for(const o of G.parts){const[x,z]=P(0,o.b),y=Math.min(hillAt(x,z),gy)-.2;
      if(o.k==='box'){g.box(x,y,z,o.w,3.2+gy-y,o.d,BK,yaw);g.box(x,gy+3.2,z,o.w+.3,.14,o.d+.3,BK2,yaw);      /* 작은 건물: 길 쪽 벽에 긴 창 하나 */
        const[wx,wz]=P(0,o.b+o.d/2+.02);g.box(wx,gy+1.1,wz,o.w*.62,1.1,.05,GLS,yaw);
        continue;}
      const top=gy+H;g.box(x,y,z,o.w,top-y,o.d,o.k==='stone'?ST:o.k==='slat'?BR2:BR,yaw);
      if(o.k==='stone'){for(const f of[-1,1])for(let k=0;k<5;k++){const u=(k-2)*.27;let[sx,sz]=P(u,o.b+f*(o.d/2+.015));g.box(sx,gy,sz,.07,H,.03,ST2,yaw);[sx,sz]=P(f*(o.w/2+.015),o.b+u);g.box(sx,gy,sz,.03,H,.07,ST2,yaw);}
        g.box(x,gy,z,o.w+.16,.5,o.d+.16,ST2,yaw);}
      if(o.k==='slat')for(const f of[-1,1])for(let k=0;k<7;k++){const u=(k-3)*.16;let[sx,sz]=P(u,o.b+f*(o.d/2+.03));g.box(sx,gy,sz,.08,H,.06,SL,yaw);[sx,sz]=P(f*(o.w/2+.03),o.b+u);g.box(sx,gy,sz,.06,H,.08,SL,yaw);}}
    /* 지붕: 윗판, 테두리, 나뭇결 아랫면(널 이음 줄) */
    const[rx,rz]=P(0,bm),yb=gy+H;g.box(rx,yb,rz,RD,RT,RL,FA,yaw);g.box(rx,yb+RT,rz,RD+.2,.08,RL+.2,RF,yaw);{const c4=[P(-RD/2+.12,b0+.12),P(RD/2-.12,b0+.12),P(RD/2-.12,b1-.12),P(-RD/2+.12,b1-.12)],k=g.v(c4[0][0],yb-.01,c4[0][1],0,-1,0,0,0,WD);for(let i=1;i<4;i++)g.v(c4[i][0],yb-.01,c4[i][1],0,-1,0,0,0,WD);g.i.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2);}
    for(let u=-RD/2+.45;u<RD/2-.3;u+=.42){const[lx,lz]=P(u,bm);g.box(lx,yb-.05,lz,.04,.045,RL-.34,WD2,yaw);}
    /* 테두리의 단지 이름 글자: 바깥쪽과 안쪽 두 면 */
    if(q.text){const tw=Math.min(RL-2,q.text.length*.62+.6),th=.4,tt=tex(1024,Math.round(1024*th/tw),(c,w,h)=>{c.fillStyle='#2c2f33';c.fillRect(0,0,w,h);c.fillStyle='#f3f1ea';c.textAlign='center';c.textBaseline='middle';c.font='700 '+Math.round(h*.82)+'px "Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';c.fillText(q.text,w/2,h*.54,w*.96);},false);
      for(const sd of[1,-1]){const[mx,mz]=P(sd*(RD/2+.012),0),m=new T.Mesh(new T.PlaneGeometry(tw,th),new T.MeshLambertMaterial({map:tt}));m.position.set(mx,yb+RT/2,mz);m.rotation.y=Math.atan2(tx*sd,tz*sd);m.updateMatrix();m.matrixAutoUpdate=false;scene.add(m);}}}
  pour(g,plain,true,true,true);}
function skyBridges(scene,lam,mat){if(!BRIDGES.length)return;
  const gt=tex(128,128,(q,w,h)=>{const gr=q.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#9fd0f2');gr.addColorStop(1,'#5a9ad6');q.fillStyle=gr;q.fillRect(0,0,w,h);q.fillStyle='rgba(255,255,255,.2)';q.beginPath();q.moveTo(0,h);q.lineTo(w*.5,0);q.lineTo(w*.78,0);q.lineTo(w*.28,h);q.fill();q.strokeStyle='#33404d';q.lineWidth=6;q.strokeRect(0,0,w,h);}),
    gl=new Geo(),pl=new Geo(),W=[255,255,255],DK=C('#3d4248'),DK2=C('#2e3237'),TWc=[150,178,205];gl.base=0;pl.base=0;
  const quad=(G2,a,b,c,d,nx,ny,nz,col,uv)=>{const k=G2.v(a[0],a[1],a[2],nx,ny,nz,uv?uv[0]:0,uv?uv[1]:0,col);G2.v(b[0],b[1],b[2],nx,ny,nz,uv?uv[2]:0,uv?uv[3]:0,col);G2.v(c[0],c[1],c[2],nx,ny,nz,uv?uv[4]:0,uv?uv[5]:0,col);G2.v(d[0],d[1],d[2],nx,ny,nz,uv?uv[6]:0,uv?uv[7]:0,col);G2.i.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2);};
  for(const o of BRIDGES){const{q,ax,az,bx,bz,l,tx,tz,nx,nz}=o,g0=((o.ba?o.ba.y0:hillAt(ax,az))+(o.bb?o.bb.y0:hillAt(bx,bz)))/2,y0=g0+q.bottom_m,y2=g0+q.top_m,y1=y2-(q.cap_m||0),d=q.depth_m/2;
    for(const s of[1,-1]){const A=[ax+nx*d*s,az+nz*d*s],B=[bx+nx*d*s,bz+nz*d*s];
      /* 파란 유리(창 한 칸 1.6m x 1.4m)와 그 위 짙은 판 */
      quad(gl,[A[0],y0,A[1]],[B[0],y0,B[1]],[B[0],y1,B[1]],[A[0],y1,A[1]],nx*s,0,nz*s,q.plaza?[186,214,218]:W,[0,0,l/1.6,0,l/1.6,(y1-y0)/1.4,0,(y1-y0)/1.4]);
      quad(pl,[A[0],y1,A[1]],[B[0],y1,B[1]],[B[0],y2,B[1]],[A[0],y2,A[1]],nx*s,0,nz*s,DK);
      /* 판 이음 줄과 아래 테두리 */
      for(let t=2.5;t<l-1;t+=2.5){const x=A[0]+tx*t+nx*.03*s,z=A[1]+tz*t+nz*.03*s;quad(pl,[x-tx*.04,y1,z-tz*.04],[x+tx*.04,y1,z+tz*.04],[x+tx*.04,y2,z+tz*.04],[x-tx*.04,y2,z-tz*.04],nx*s,0,nz*s,DK2);}
      quad(pl,[A[0]+nx*.04*s,y0-.35,A[1]+nz*.04*s],[B[0]+nx*.04*s,y0-.35,B[1]+nz*.04*s],[B[0]+nx*.04*s,y0+.05,B[1]+nz*.04*s],[A[0]+nx*.04*s,y0+.05,A[1]+nz*.04*s],nx*s,0,nz*s,DK2);}
    const c4=[[ax-nx*d,az-nz*d],[bx-nx*d,bz-nz*d],[bx+nx*d,bz+nz*d],[ax+nx*d,az+nz*d]];
    quad(pl,...c4.map(c=>[c[0],y2,c[1]]),0,1,0,DK);quad(pl,...c4.map(c=>[c[0],y0-.35,c[1]]),0,-1,0,DK2);
    /* 45판(모형 사진): 지붕은 초록 인조잔디(짙고 옅은 판), 둘레에 얇은 유리 난간 틀 */
    if(q.roof==='green'){const N=5,P2=(u,v)=>[ax+tx*l*u+nx*d*v,y2+.05,az+tz*l*u+nz*d*v];for(let i=0;i<N;i++)quad(pl,P2(i/N,-.94),P2((i+1)/N,-.94),P2((i+1)/N,.94),P2(i/N,.94),0,1,0,C(i%2?'#4f9a3c':'#5fae45'));
      for(const s of[1,-1]){for(let k=0;k<=12;k++){const p=P2(k/12,.97*s);pl.box(p[0],y2,p[2],.06,1.15,.06,DK2,0);}const p=P2(.5,.97*s);pl.box(p[0],y2+1.1,p[2],l,.06,.07,DK2,-Math.atan2(tz,tx));quad(gl,[...P2(0,.97*s)],[...P2(1,.97*s)],P2(1,.97*s).map((v,i)=>i===1?y2+1.08:v),P2(0,.97*s).map((v,i)=>i===1?y2+1.08:v),nx*s,0,nz*s,[170,190,205],[0,.2,l/1.6,.2,l/1.6,.5,0,.5]);}}
    if(o.tw){const t=o.tw,gy=p=>hillAt(p[0],p[1]);for(let i=0;i<4;i++){const a=t[i],b=t[(i+1)%4],w=Math.hypot(b[0]-a[0],b[1]-a[1]),mx=(b[1]-a[1])/w,mz=-(b[0]-a[0])/w,ya=Math.min(gy(a),gy(b))-.3,h=y0-.35-ya;
        quad(gl,[a[0],ya,a[1]],[b[0],ya,b[1]],[b[0],y0-.35,b[1]],[a[0],y0-.35,a[1]],mx,0,mz,TWc,[0,0,w/1.6,0,w/1.6,h/1.4,0,h/1.4]);}}}
  let m=gl.mesh(window.Gfx?Gfx.glassy(lam(gt)):lam(gt),true);if(m){m.castShadow=m.receiveShadow=true;scene.add(m);}
  pour(pl,mat,true,true,false);
  if(GPZ)GPZ.draw({Geo,pour,C,lam,T,tex,plain:mat,glassTex:gt,ground:hillG,Gfx:window.Gfx,scene});}
/* 학교 담장과 교문 */
function schoolGate(scene,mat){const g=new Geo(),wl=C('#d9d7d0'),rail=C('#86cc66'),pl=C('#d6d4cd'),pj=C('#b9b7b0');let dir=0;
  for(let i=0;i+3<fence.length;i+=2){const a=fence[i],b=fence[i+1],c=fence[i+2],d=fence[i+3],l=Math.hypot(c-a,d-b);if(segD(gate.x,gate.z,a,b,c,d)[0]<.5)dir=-Math.atan2(d-b,c-a);
    for(let s0=0;s0<l;s0+=2){let s=s0,e=Math.min(l,s0+2);
      if(SGT){const[ta,na]=sgUV(a+(c-a)*s/l,b+(d-b)*s/l),[tb,nb]=sgUV(a+(c-a)*e/l,b+(d-b)*e/l),h=SGT.w/2+.15;      /* 38판(3차): 계단 들머리에서는 울타리를 끊는다 */
        if(Math.abs(na)<.6&&Math.abs(nb)<.6){const ia=Math.abs(ta)<h,ib=Math.abs(tb)<h;if(ia&&ib)continue;if(ia||ib){const f=((ia?(tb>0?h:-h):(ta>0?h:-h))-ta)/(tb-ta),m=s+(e-s)*f;if(ia)s=m;else e=m;if(e-s<.1)continue;}}}
      const t=(s+e)/2/l,x=a+(c-a)*t,z=b+(d-b)*t;if(Math.hypot(x-gate.x,z-gate.z)<5.6)continue;const y=-Math.atan2(d-b,c-a),cx=Math.cos(y),sz=-Math.sin(y);
      /* 38판(2차): 울타리 토막마다 학교 안쪽 땅 높이 하나를 바닥으로 삼는다(전에는 꼭짓점마다 땅 높이를 물어서, 축대 끝에서 토막이 위아래로 찢어져 초록 판처럼 보였다) */
      {const px=-(d-b)/l*.4,pz=(c-a)/l*.4;g.base=Math.max(hillAt(x+px,z+pz),hillAt(x-px,z-pz));}
      /* 37판: 축대 위에서는 낮은 받침 없이 연두색 세로 살 울타리만 선다 */
      if(WALLS.some(q=>q.school&&q.segs.some(v=>segD(x,z,v.ax,v.az,v.bx,v.bz)[0]<.8))){g.box(x,.12,z,e-s,.06,.05,rail,y);g.box(x,1.75,z,e-s,.06,.05,rail,y);for(let o=-(e-s)/2+.17;o<(e-s)/2;o+=.33)g.box(x+cx*o,.12,z+sz*o,.045,1.68,.045,rail,y);continue;}
      /* 38판(로드뷰 2026년 9월, 정문 옆): 담 없이 낮은 받침 위에 연두색 세로 살 울타리. 다른 쪽 담도 같은 모양으로 맞췄다(어림) */
      g.box(x,-.6,z,e-s,.98,.26,wl,y);g.box(x,.46,z,e-s,.05,.05,rail,y);g.box(x,1.82,z,e-s,.06,.05,rail,y);for(let o=-(e-s)/2+.2;o<(e-s)/2;o+=.4)g.box(x+cx*o,.38,z+sz*o,.04,1.46,.04,rail,y);}}
  g.base=null;
  /* 교문(38판, 로드뷰 2026년 9월): 밝은 회색 돌판 마감의 네모 기둥 셋(윗면 평평). 가운데 기둥 앞면에 짙은 초록 세로 명판 둘, 오른쪽 기둥에 작은 붉은 표찰(길에서 학교를 볼 때).
     왼쪽 두 기둥 사이가 사람 다니는 문, 가운데와 오른쪽 기둥 사이가 차 드나드는 문. 은색 주름 문은 기둥 옆에 접혀 있다. 기둥의 크기와 간격은 어림.
     예전의 파란 가로 보와 그 위 학교 이름은 실제로 없어서 뺐다 */
  const G=GATE,gy=hillAt(gate.x,gate.z);G.P.forEach(([x,z],k)=>{g.box(x,0,z,1.15,2.7,1.15,pl,dir);g.box(x,2.7,z,1.27,.09,1.27,pj,dir);for(const y of[.9,1.8])g.box(x,y,z,1.17,.025,1.17,pj,dir);
    if(k===0)g.box(x+G.nx*.585+G.ux*.2,1.45,z+G.nz*.585+G.uz*.2,.26,.18,.02,C('#b8322c'),dir);});
  {const sv=C('#c3c7cb'),sv2=C('#8f959b'),c0=G.P[0],o=-.95;for(let k=0;k<7;k++){const t=o-k*.13;g.box(c0[0]+G.ux*t,.08,c0[1]+G.uz*t,.045,1.5,.3,k%2?sv:sv2,dir);}g.box(c0[0]+G.ux*(o-.39),.04,c0[1]+G.uz*(o-.39),.95,.06,.34,sv2,dir);g.box(c0[0]+G.ux*(o-.39),1.55,c0[1]+G.uz*(o-.39),.95,.05,.32,sv2,dir);}
  /* 정문 앞 인도의 검정 볼라드(자리와 개수는 어림): 차 드나드는 문 양옆 */
  {const bk=C('#1d1f22'),yb=C('#e3b524');for(const t of[6.1,4.9,-2.0,-6.1]){const x=gate.x+G.ux*t+G.nx*2.9,z=gate.z+G.uz*t+G.nz*2.9;if(rawRoad(x,z))continue;g.box(x,0,z,.16,.85,.16,bk,dir);g.box(x,.6,z,.17,.1,.17,yb,dir);}}
  pour(g,mat,false,false,false);
  /* 가운데 기둥의 명판: 하나에는 학교 이름을 세로로 적었다. 다른 하나는 무슨 글자인지 확인하지 못해 비워 두었다 */
  const t=tex(96,640,(q,w,h)=>{q.fillStyle='#1f4a36';q.fillRect(0,0,w,h);q.strokeStyle='#d9c27a';q.lineWidth=4;q.strokeRect(4,4,w-8,h-8);q.fillStyle='#f4f1e6';q.font='bold 62px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';q.textAlign='center';q.textBaseline='middle';const str='화성바른초등학교';for(let i=0;i<str.length;i++)q.fillText(str[i],w/2,44+i*(h-88)/(str.length-1));},false),
    t2=tex(96,640,(q,w,h)=>{q.fillStyle='#1f4a36';q.fillRect(0,0,w,h);q.strokeStyle='#d9c27a';q.lineWidth=4;q.strokeRect(4,4,w-8,h-8);},false),c=G.P[1],ry=Math.atan2(G.nx,G.nz);
  [[-.26,t],[.26,t2]].forEach(([o,tx])=>{const e=new T.Mesh(new T.PlaneGeometry(.26,1.7),new T.MeshLambertMaterial({map:tx}));e.position.set(c[0]+G.nx*.59+G.ux*o,gy+1.5,c[1]+G.nz*.59+G.uz*o);e.rotation.y=ry;e.updateMatrix();e.matrixAutoUpdate=false;scene.add(e);});}

/* 39.5판: 잎 그림을 연분홍 꽃빛으로 바꾸는 셰이더 조각(벚나무) */
function PINK(h){h.fragmentShader=h.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{float pl=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(.52,.27,.32),vec3(1.,.8,.85),smoothstep(.01,.2,pl));}');}
/* 39.5판: 단지 화단의 낮은 관목(자리는 build_data.py 의 yards 대목이 정한다) */
let SHR=null;
/* 40판: 관목은 거리에 따라 네 단계로 그린다(자리·크기·색은 그대로, data/town.js 의 yshrubs).
     0 자세한 것(면 130개쯤, 잎 끝이 삐져나옴)  1 간단한 입체(면 18개)  2 4m 안의 여러 그루를 한 덩어리로(면 15개)  3 8m 안의 화단을 한 덩어리로(면 12개)
   전에는 55m 칸마다 따로 그려서 가까운 칸은 85m 밖까지 자세히, 330m 안의 모든 그루를 18면으로 그렸다. 이제 단계마다 묶음 하나에 지금 필요한 것만 담는다(그리는 횟수 4번).
   하늘에서 볼 때는 화면에 보이는 크기에 맞춰 거리를 늘려 화단이 사라지지 않는다 */
const SHD=[30,72,140,480];
/* 40판: 고가도로의 모습(선생님이 주신 로드뷰 화면): 초록 강철 상자 거더, 회색 콘크리트 난간벽과 다릿발, 북쪽 서편의 높은 방음벽. 바닥은 땅 위 찻길과 같은 재료로 칠한다 */
function flyovers(scene,o,add){const cA=C('#70747a'),cc=C('#b4b2aa'),cc2=C('#a3a198'),cc3=C('#a9a8a2'),gr=C('#639a7e'),gr2=C('#528569'),gr3=C('#46745c'),pipe=C('#cfd3d2'),st=C('#565d63'),pn=C('#46525c'),pn2=C('#3d4851'),g1=C('#5f9a45'),g2=C('#3f8f86'),g3=C('#7fb4ae'),wt=C('#f1f2ee'),yl=C('#f0bd3a');
  for(const F of FLYS){if(F.q.st)continue;const q=F.q,H=q.hw,S0=-q.over,S1=F.len+q.over,E=[S0];for(let i=1;i<q.line.length-1;i++)E.push(F.len*i/(q.line.length-1));E.push(S1);
    const top=new Geo(),slab=new Geo(),mk=new Geo(),b=new Geo(),d=new Geo();for(const g of[top,slab,mk,b,d])g.base=0;
    /* 네 점으로 된 면. n 은 바깥쪽 */
    const quad=(g,a,b,c,e,n,col,us)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1,f=nx*n[0]+ny*n[1]+nz*n[2]<0;if(f){nx=-nx;ny=-ny;nz=-nz;}nx/=l;ny/=l;nz/=l;
      const k=g.p.length/3;for(const p of[a,b,c,e])g.v(p[0],p[1],p[2],nx,ny,nz,us?p[0]*us:0,us?p[2]*us:0,col);if(f)g.i.push(k,k+2,k+1,k,k+3,k+2);else g.i.push(k,k+1,k+2,k,k+2,k+3);};
    const V=(s,o2,y)=>{const p=F.P(s,o2);return[p[0],p[2]+y,p[1]];},nr=(no,ny)=>{const c=F.at(F.len/2);return[-c.uz*no,ny,c.ux*no];};
    /* 단면의 한 변(옆 거리 o0→o1, 높이 y0→y1)을 길 방향으로 길게 */
    const run=(g,s0,s1,o0,y0,o1,y1,n,col,us)=>{for(let i=0;i+1<E.length;i++){const a=Math.max(s0,E[i]),e=Math.min(s1,E[i+1]);if(e-a<.05)continue;quad(g,V(a,o0,y0),V(e,o0,y0),V(e,o1,y1),V(a,o1,y1),n,col,us);}};
    /* 길게 뻗은 네모 막대(옆 o0~o1, 높이 y0~y1) */
    const bar=(g,s0,s1,o0,o1,y0,y1,col,no)=>{run(g,s0,s1,o0,y0,o0,y1,nr(-1,0),col);run(g,s0,s1,o1,y0,o1,y1,nr(1,0),col);run(g,s0,s1,o0,y1,o1,y1,[0,1,0],col);if(!no)run(g,s0,s1,o0,y0,o1,y0,[0,-1,0],col);const c=F.at(s0);for(const[s,k]of[[s0,-1],[s1,1]])quad(g,V(s,o0,y0),V(s,o1,y0),V(s,o1,y1),V(s,o0,y1),[c.ux*k,0,c.uz*k],col);};
    const I=H-.45;
    /* 바닥판(깊이를 적는다)과 그 위의 아스팔트, 차선 */
    run(slab,S0,S1,-I,.05,I,.05,[0,1,0],cA,.4);run(top,S0,S1,-I,.05,I,.05,[0,1,0],cA,.4);
    const ln=(s0,s1,o2,w,col)=>run(mk,s0,s1,o2-w/2,.05,o2+w/2,.05,[0,1,0],col,.4),n=Math.max(2,q.nl),lw=3.2,in0=.75;
    for(const sd of[-1,1]){ln(S0,S1,sd*in0,.15,yl);ln(S0,S1,sd*(in0+n*lw),.15,wt);for(let k=1;k<n;k++)for(let s=S0+4;s<S1-6;s+=10)ln(s,s+4,sd*(in0+k*lw),.13,wt);}
    /* 난간벽, 가운데 분리벽, 바닥판의 옆과 밑 */
    for(const sd of[-1,1]){run(b,S0,S1,sd*I,.05,sd*I,.95,nr(-sd,0),cc);run(b,S0,S1,sd*I,.95,sd*H,.95,[0,1,0],cc);run(b,S0,S1,sd*H,-.1,sd*H,.95,nr(sd,0),cc);run(b,S0,S1,sd*H,-.42,sd*H,-.1,nr(sd,0),cc2);run(b,S0,S1,sd*H,-.42,sd*9.1,-.62,[0,-1,0],cc3);
      /* 물때 자국 */
      for(let s=S0+2,i=0;s<S1-2;s+=2.6+3*rand(i,sd+2),i++){const w=.18+.5*rand(i,sd+4),h=.35+.6*rand(i,sd+6);run(d,s,s+w,sd*(H+.012),.95-h,sd*(H+.012),.95,nr(sd,0),cc3);}}
    bar(b,S0,S1,-.28,.28,.05,.9,cc,true);run(b,S0,S1,-9.1,-.62,9.1,-.62,[0,-1,0],cc3);
    /* 초록 거더 셋: 옆면은 살짝 안쪽으로 기울고, 아래에 넓은 판 */
    const gy=-.62,gb=-q.gd;for(const[oa,ob]of[[-9.1,-6.5],[-1.3,1.3],[6.5,9.1]]){run(b,0,F.len,oa,gy,oa+.12,gb,nr(-1,0),gr);run(b,0,F.len,ob,gy,ob-.12,gb,nr(1,0),gr);bar(b,0,F.len,oa-.03,ob+.03,gb-.06,gb,gr2);
      for(let s=3;s<F.len;s+=6)for(const[e,k]of[[oa,-1],[ob,1]]){if(Math.abs(e)<7&&Math.abs(e)>2)continue;run(d,s-.05,s+.05,e+k*.01,gy,e+k*.01-k*.1,gb,nr(k,0),gr3);}}
    for(let s=6;s<F.len;s+=6)for(const[oa,ob]of[[-6.4,-1.4],[1.4,6.4]])bar(d,s-.14,s+.14,oa,ob,-1.75,-.95,gr3);
    /* 거더 옆의 배수관과 이음 */
    for(const sd of[-1,1])bar(d,0,F.len,sd>0?9.12:-9.2,sd>0?9.2:-9.12,-1.02,-.94,pipe);
    for(let i=0;i+1<q.piers.length;i++){const s=q.piers[i];for(const sd of[-1,1])bar(d,s-.05,s+.05,sd>0?9.1:-9.22,sd>0?9.22:-9.1,-q.gd-.4,-.42,pipe);}
    /* 다릿발 */
    const prism=(A,B,col)=>{const c=[0,0,0];for(const v of A.concat(B))for(let k=0;k<3;k++)c[k]+=v[k]/8;for(let k=0;k<4;k++){const a=A[k],e=A[(k+1)%4],f=B[(k+1)%4],h=B[k],m=[(a[0]+e[0]+f[0]+h[0])/4-c[0],0,(a[2]+e[2]+f[2]+h[2])/4-c[2]];quad(b,a,e,f,h,m,col);}quad(b,B[0],B[1],B[2],B[3],[0,1,0],col);quad(b,A[0],A[1],A[2],A[3],[0,-1,0],col);};
    const ring=(s,oa,ob,hu,y)=>[V(s-hu,oa,y),V(s+hu,oa,y),V(s+hu,ob,y),V(s-hu,ob,y)],ct=-q.gd-.12;
    for(const s of q.piers){prism(ring(s,-7.6,7.6,.95,ct-1.5),ring(s,-9.3,9.3,.95,ct-.55),cc2);prism(ring(s,-9.3,9.3,.95,ct-.55),ring(s,-9.3,9.3,.95,ct),cc);for(const oa of[-7.8,0,7.8])prism(ring(s,oa-.5,oa+.5,.5,ct),ring(s,oa-.5,oa+.5,.5,-q.gd-.05),cc3);}
    for(const l of F.legs){const c=F.at(l.s),p=F.P(l.s,l.ob),yb=Math.min(hillG(p[0],p[1]),hillG(p[0]-1,p[1]-1),hillG(p[0]+1,p[1]+1))-.6-c.y;if(ct-1.5-yb<.3)continue;prism(ring(l.s,l.ob-l.hv,l.ob+l.hv,l.hu,yb),ring(l.s,l.ot-l.hv-.2,l.ot+l.hv+.2,l.hu,ct-1.4),cc);}
    /* 다리가 시작되고 끝나는 곳의 받침벽 */
    for(const[s,k]of[[0,-1],[F.len,1]]){const p=F.P(s,0),yb=Math.min(hillG(p[0],p[1])-p[2],-3)-3.5;prism(ring(s+k*.6,-H+.4,H-.4,.6,yb),ring(s+k*.6,-H+.4,H-.4,.6,-.5),cc2);for(const sd of[-1,1]){const oa=sd>0?H-.75:-H+.35;prism(ring(s+k*(q.over/2),oa,oa+.4,q.over/2,-4),ring(s+k*(q.over/2),oa,oa+.4,q.over/2,-.1),cc2);}}
    /* 방음벽: 높은 쪽은 위아래가 투명한 칸(살만 보임), 가운데는 짙은 판과 초록 띠 */
    const[ws,w0,w1,wh]=q.wall,wo=ws*(H-.22),y0=.95,y1=.95+wh;
    for(const y of[y0+.05,y0+.5,y1-.95,y1-.5,y1-.05])bar(d,w0,w1,wo-.04,wo+.04,y-.035,y+.035,st);
    for(let s=w0,i=0;s<=w1+.01;s+=2,i++)bar(d,s-.06,s+.06,wo-.09,wo+.09,y0,y1,st);
    {const clr=k=>k%17>=14;let i=0;for(let s=w0;s+2<=w1+.01;s+=2,i++){if(clr(i))continue;const seg=Math.floor(i/17),band=seg%3===0?(i%17<7?g1:g2):seg%3===1?g3:g2,a=y0+.92,e=y1-.95,m=a+(e-a)*.3;for(const sd of[-1,1]){const f=wo+sd*.05;run(b,s,s+2,f,a,f,e,nr(sd,0),pn);run(d,s+.04,s+1.96,f+sd*.012,m,f+sd*.012,m+.42,nr(sd,0),band);}run(b,s,s+2,wo-.05,e,wo+.05,e,[0,1,0],pn2);}}
    /* 그 밖의 가장자리: 낮은 판(드문드문 투명한 칸은 비워 둔다) */
    const low=(sd,a0,a1)=>{const oL=sd*(H-.22);for(let s=a0,i=0;s<a1-.1;s+=3,i++){const e=Math.min(a1,s+3);bar(d,s-.05,s+.05,oL-.06,oL+.06,.95,1.95,st);if(i%15===13)continue;bar(b,s,e,oL-.04,oL+.04,1,1.88,i%2?pn:pn2,true);}bar(d,a0,a1,oL-.05,oL+.05,1.88,1.95,st);};
    low(ws,w1+.3,S1);if(w0>S0+1)low(ws,S0,w0-.3);low(-ws,S0,S1);
    /* 고가 위의 가로등 */
    for(let s=20,i=0;s<F.len;s+=40,i++){const sd=i%2?1:-1,oa=sd*(H-.2);bar(d,s-.07,s+.07,oa-.07,oa+.07,.95,9.2,st);bar(d,s-.05,s+.05,Math.min(oa,oa-sd*2.2),Math.max(oa,oa-sd*2.2),9.1,9.2,st);}
    const far=0,m0=slab.mesh(o.slab,true);add(m0,-45);add(top.mesh(o.road,true),-38);add(mk.mesh(o.mark,true),-37,900);
    const m1=b.mesh(o.plain,true);scene.add(m1);m1.castShadow=m1.receiveShadow=true;pour(d,o.plain,true,true,true);}}
/* 40판(선생님 말씀 "119 옆의 주황색 도로도 고속도로로 고가도로야. 그 고속도로가 동탄순환대로아래로 지나가고 베라체아파트보다 낮은 지대로 가게 되어 있어." + 그림 4장, 눈으로만 봄):
   신리천로 위의 흰 콘크리트 다리(밑이 아치처럼 휜 거더, 굵은 둥근 다릿발과 T자 머리) → 흙둑 → 산을 판 길 → 동탄순환대로 밑 → 산 터널. 둘레를 회색 방음벽과 지붕이 덮는다(두 군데는 살만 있는 지붕).
   벽과 지붕의 살·판은 코드로 그린 그림 한 장(네 줄)을 되풀이해 붙여 세모 수를 아낀다. 막힌 지붕 안쪽 깊은 곳의 찻길은 보이지 않으므로 그리지 않는다. 치수는 어림 */
function highway(scene,o,add){
  const tt=tex(256,1024,(g,w)=>{const R=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b);},post=(y0)=>{R(0,y0,9,256,'#8d959a');R(247,y0,9,256,'#7b8489');R(126,y0,4,256,'#8d959a');};
    /* 1 다리 위의 벽: 위아래는 비치는 칸, 가운데는 은색 가로판 */
    R(0,0,w,256,'#71818a');for(let x=0;x<w;x+=2)R(x,0,2,256,'rgba(255,255,255,'+(.03+.05*rand(x,3))+')');R(0,84,w,96,'#cfd6d9');for(let y=84;y<180;y+=6)R(0,y,w,2,y<120?'#a9b6bd':'#b9c1c4');for(const y of[0,40,80,178,216,248])R(0,y,w,7,'#8b9398');post(0);
    /* 2 흙둑 위의 벽: 모두 은색·푸른 회색 가로판 */
    R(0,256,w,256,'#bccad2');R(0,346,w,70,'#eef1f2');for(let y=256;y<512;y+=6)R(0,y,w,2,'rgba(70,90,102,.28)');for(const y of[256,505])R(0,y,w,7,'#8b9398');post(256);
    /* 3 지붕: 가로 줄무늬 */
    R(0,512,w,256,'#77848a');for(let x=0;x<w;x+=16)R(x,512,7,256,'#8b989d');for(let x=0;x<w;x+=128)R(x,512,9,256,'#59656b');
    /* 4 살만 있는 지붕 */
    R(0,768,w,256,'#1f2b31');for(let x=0;x<w;x+=64)R(x,768,8,256,'#7c898f');for(const y of[768,850,932,1016])R(0,y,w,7,'#6d7a80');});
  const pm=o.lam(tt);pm.side=T.DoubleSide;const cc=C('#d3d1c8'),c2=C('#bfbcb2'),c3=C('#c3cde0'),cg=C('#7d9a4e'),wt=C('#f1f2ee'),yl=C('#f0bd3a'),cA=C('#6b6f75'),WH=C('#ffffff'),st=C('#8d959a'),CY=new T.CylinderGeometry(1,1,1,14);
  for(const F of FLYS){const q=F.q;if(q.st!=='hw')continue;const H=q.hw,I=H-.45,main=H>10,ab=q.ab,CV=q.cover||[],cs=CV.length?CV[0][0]:1e9,ce=CV.length?CV[CV.length-1][1]:-1e9;
    const ty=s=>{for(const v of CV)if(s>=v[0]&&s<v[1])return v[2];return'';};
    /* 길을 따라 끊는 자리. 이음매에서 틈이 나지 않게, 자리마다 앞뒤 방향의 가운데를 쓴다 */
    const cut=new Set([0,F.len]);{let c=0;const L=q.line;for(let i=1;i<L.length;i++){c+=Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]);cut.add(c);}for(const v of CV){cut.add(v[0]);cut.add(v[1]);}if(ab>=0)cut.add(ab);}
    const A0=[...cut].filter(s=>s>=0&&s<=F.len+.01).sort((a,b)=>a-b),ST=[];for(let i=0;i<A0.length;i++){if(i&&A0[i]-A0[i-1]<.4)continue;if(ST.length){const a=ST[ST.length-1],n=Math.ceil((A0[i]-a)/(A0[i]<=ab?7:12));for(let k=1;k<n;k++)ST.push(a+(A0[i]-a)*k/n);}ST.push(A0[i]);}
    const J=ST.map(s=>{const a=F.at(Math.max(0,s-.6)),b=F.at(Math.min(F.len,s+.6)),c=F.at(s);let ux=a.ux+b.ux,uz=a.uz+b.uz;const l=Math.hypot(ux,uz);ux/=l;uz/=l;return{s,x:c.x,z:c.z,y:c.y,ux,uz};});
    const ps=[...new Set((q.bents||[]).map(b=>{let m=1e9,r=0;for(const j of J){const d=Math.hypot(j.x-b[0],j.z-b[1]);if(d<m){m=d;r=j;}}return Math.round(r.s+(b[0]-r.x)*r.ux+(b[1]-r.z)*r.uz);}))].sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>9);if(ab>=0)ps.push(ab);
    /* 거더 두께: 다릿발 위에서 두껍고 가운데에서 얇다(밑이 아치처럼 보인다) */
    const dep=s=>{let a=ps[0]-46,b=ps[0];for(let i=0;i<ps.length;i++)if(s>=ps[i]){a=ps[i];b=i+1<ps.length?ps[i+1]:ps[i]+46;}const t=Math.abs(2*(s-a)/(b-a)-1);return 1.45+1.05*Math.pow(Math.min(1,t),2.4);};
    const V=(j,ox,y)=>[j.x-j.uz*ox,j.y+y,j.z+j.ux*ox],gy=(j,ox)=>hillG(j.x-j.uz*ox,j.z+j.ux*ox)-j.y;
    const quad=(g,a,b,c,e,n,col,uv)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=e[0]-a[0],vy=e[1]-a[1],vz=e[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1,f=nx*n[0]+ny*n[1]+nz*n[2]<0;if(f){nx=-nx;ny=-ny;nz=-nz;}nx/=l;ny/=l;nz/=l;
      const k=g.p.length/3;[a,b,c,e].forEach((p,i)=>g.v(p[0],p[1],p[2],nx,ny,nz,uv?uv[i][0]:p[0]*.4,uv?uv[i][1]:p[2]*.4,col));if(f)g.i.push(k,k+2,k+1,k,k+3,k+2);else g.i.push(k,k+1,k+2,k,k+2,k+3);};
    const CL=170,N=Math.ceil(F.len/CL),dk=new Geo();dk.base=0;const rows=[[.997,.753],[.747,.503],[.497,.253],[.247,.003]],hr=ox=>6+(main?1.3:.8)*(1-(ox/H)*(ox/H)),os=main?[-14.15,-9.6,-3.3,0,3.3,9.6,14.15]:[-6.75,-3.3,0,3.3,6.75];
    for(let c=0;c<N;c++){const g=n=>{const v=new Geo();v.base=0;return v;},top=g(),slab=g(),mk=g(),b=g(),pn=g();
      for(let i=0;i+1<J.length;i++){const a=J[i],e=J[i+1],sm=(a.s+e.s)/2;if(Math.min(N-1,Math.floor(sm/CL))!==c)continue;const fly=ab>=0&&sm<ab,t=ty(sm),u0=a.s/4,u1=e.s/4,L=(G2,o0,y0,o1,y1,n,col,uv)=>quad(G2,V(a,o0,y0),V(e,o0,y0),V(e,o1,y1),V(a,o1,y1),n,col,uv);
        const deep=CV.length&&sm>cs+45&&sm<ce-45;
        if(!deep){L(slab,-I,.02,I,.02,[0,1,0],cA);L(top,-I,.02,I,.02,[0,1,0],cA);const ln=(x,w,col)=>L(mk,x-w/2,.02,x+w/2,.02,[0,1,0],col);
          if(main)for(const sd of[-1,1]){ln(sd*1.9,.15,yl);ln(sd*9.3,.15,wt);}else{const yd=q.id.endsWith('nw')?1:-1;ln(yd*3.8,.15,yl);ln(-yd*3.8,.15,wt);}
          for(const x of main?[-5.6,5.6]:[0])for(let s=Math.ceil(a.s/10)*10;s<e.s;s+=10){const z=Math.min(e.s,s+4),p=F.at(s),r=F.at(z);const w=.07;quad(mk,[p.x-a.uz*(x-w),p.y+.02,p.z+a.ux*(x-w)],[r.x-a.uz*(x-w),r.y+.02,r.z+a.ux*(x-w)],[r.x-a.uz*(x+w),r.y+.02,r.z+a.ux*(x+w)],[p.x-a.uz*(x+w),p.y+.02,p.z+a.ux*(x+w)],[0,1,0],wt);}
          if(main){L(b,-.3,.02,-.3,.95,[a.uz,0,-a.ux],cc);L(b,.3,.02,.3,.95,[-a.uz,0,a.ux],cc);L(b,-.3,.95,.3,.95,[0,1,0],cc);}}
        for(const sd of[-1,1]){const n=[-a.uz*sd,0,a.ux*sd],m=[-n[0],0,-n[2]];if(!deep)L(b,sd*I,.02,sd*I,.95,m,cc);L(b,sd*I,.95,sd*H,.95,[0,1,0],cc);
          if(fly){L(b,sd*H,-.55,sd*H,.95,n,cc);L(b,sd*(H-3.2),-.95,sd*H,-.55,[0,-1,0],c3);const d0=-dep(a.s),d1=-dep(e.s);quad(b,V(a,sd*(H-3.2),-.95),V(e,sd*(H-3.2),-.95),V(e,sd*(H-4.4),d1),V(a,sd*(H-4.4),d0),[n[0],-.2,n[2]],c3);if(sd>0)quad(b,V(a,-(H-4.4),d0),V(e,-(H-4.4),d1),V(e,H-4.4,d1),V(a,H-4.4,d0),[0,-1,0],c3);}
          else quad(b,V(a,sd*H,Math.min(-.6,gy(a,sd*(H+.4))-.8)),V(e,sd*H,Math.min(-.6,gy(e,sd*(H+.4))-.8)),V(e,sd*H,.95),V(a,sd*H,.95),n,c2);
          /* 방음벽 */
          const wl=t?hr(H):!main&&(sd<0)===q.id.endsWith('nw')?3.2:0;if(wl){const r=rows[fly?0:1],v1=t?r[0]:r[0],x=sd*(H-.22);quad(pn,V(a,x,.95),V(e,x,.95),V(e,x,wl),V(a,x,wl),n,WH,[[u0,r[1]],[u1,r[1]],[u1,v1],[u0,v1]]);}}
        if(t){for(let k=0;k+1<os.length;k++){const gl=main&&t==='glass'&&(k===1||k===4),r=rows[gl?3:2];quad(pn,V(a,os[k],hr(os[k])),V(e,os[k],hr(os[k])),V(e,os[k+1],hr(os[k+1])),V(a,os[k+1],hr(os[k+1])),[0,1,0],WH,[[u0,r[0]],[u1,r[0]],[u1,r[1]],[u0,r[1]]]);}}
        /* 벽의 기둥(가까이에서만) */
        if(t&&a.x*a.x+a.z*a.z<4.6e6)for(let s=Math.ceil(a.s/4)*4;s<e.s;s+=4){const p=F.at(s);for(const sd of[-1,1]){const x=sd*(H-.08);dk.box(p.x-a.uz*x,p.y+.95,p.z+a.ux*x,.16,5.1,.14,st,-Math.atan2(a.uz,a.ux));}}}
      const mS=slab.i.length?slab.mesh(o.slab,true):null;if(mS){add(mS,-45);add(top.mesh(o.road,true),-38);add(mk.mesh(o.mark,true),-37,900);}
      for(const[v,m]of[[b,o.plain],[pn,pm]])if(v.i.length){const e=v.mesh(m,true);scene.add(e);e.castShadow=e.receiveShadow=true;}}
    const x=new Geo();x.base=0;const at=s=>{let m=J[0];for(const j of J)if(Math.abs(j.s-s)<Math.abs(m.s-s))m=j;return m;};
    /* 지붕이 시작되고 끝나는 곳의 앞면 */
    const pg=new Geo();pg.base=0;for(const s of CV.length?[cs,ce]:[]){const j=at(s),r=rows[2];for(let k=0;k+1<os.length;k++)quad(pg,V(j,os[k],5.6),V(j,os[k+1],5.6),V(j,os[k+1],hr(os[k+1])),V(j,os[k],hr(os[k])),[j.ux,0,j.uz],WH,[[0,r[1]],[.3,r[1]],[.3,r[0]],[0,r[0]]]);}
    if(pg.i.length){const e=pg.mesh(pm,true);scene.add(e);}
    /* 다릿발: 둥근 기둥과 양쪽으로 뻗은 머리 */
    for(const[bx,bz,hx,hz,hd]of q.bents||[]){let j=J[0],m=1e9;for(const v of J){const d=Math.hypot(v.x-bx,v.z-bz);if(d<m){m=d;j=v;}}const yt=j.y-2.45,yb=hillG(bx,bz)-.6,W=1.05,B=(t,w,y)=>[bx+hx*t-hz*w,y,bz+hz*t+hx*w];x.shape(CY,bx,(yt-1.2+yb)/2,bz,1.05,yt-1.2-yb,1.05,cc);
      for(const sd of[-1,1]){quad(x,B(0,sd*W,yt-1.9),B(hd,sd*W,yt-.75),B(hd,sd*W,yt),B(0,sd*W,yt),[-hz*sd,0,hx*sd],cc);quad(x,B(0,sd*W,yt-1.9),B(-hd,sd*W,yt-.75),B(-hd,sd*W,yt),B(0,sd*W,yt),[-hz*sd,0,hx*sd],cc);quad(x,B(0,-W,yt-1.9),B(sd*hd,-W,yt-.75),B(sd*hd,W,yt-.75),B(0,W,yt-1.9),[0,-1,0],c3);quad(x,B(sd*hd,-W,yt-.75),B(sd*hd,W,yt-.75),B(sd*hd,W,yt),B(sd*hd,-W,yt),[hx*sd,0,hz*sd],c2);}
      quad(x,B(-hd,-W,yt),B(hd,-W,yt),B(hd,W,yt),B(-hd,W,yt),[0,1,0],c2);}
    /* 북쪽 받침과 그 옆의 갈색 블록 옹벽 두 단 */
    if(ab>=0){const j=at(ab),n=[-j.ux,0,-j.uz],yb=Math.min(gy(j,0),gy(j,H),gy(j,-H))-1.5;quad(x,V(j,-H,yb),V(j,H,yb),V(j,H,-.55),V(j,-H,-.55),n,cc);
      /* 옹벽은 밑의 큰길과 나란히(동서로) 두 단. 단 위는 풀을 덮은 평평한 턱 */
      const uu=F.at(ab),kc=[0,1,2,3].map(i=>C(['#8f867b','#7d746a','#877c70','#736b62'][i])),wb=new Geo();wb.base=0;for(const sd of[1]){const c=V(j,sd*(H+.2),0);for(const[dz,bk0]of[[0,4.4],[-5.4,4.6]])for(let k=0;k<26;k++){const px=c[0]+(-dz)*uu.ux/-uu.uz+sd*(.5+k),pz=c[2]+dz,y0=hillG(px,pz+.5)-.4,y1=Math.min(Math.max(hillG(px,pz-bk0),hillG(px,pz-bk0*.5))+.08,y0+3.4);if(y1-y0<1.1)continue;const n=Math.round((y1-y0)/.3);for(let i=0;i<n;i++)wb.box(px+((i&1)?.14:-.14),y1-(n-i)*.3,pz+.05*rand(i,k),.97,.28,.5,kc[Math.floor(rand(k*7+i,3)*4)]);wb.box(px,y0,pz-.12,1.02,y1-y0-.02,.4,kc[3]);
        wb.box(px,y1-.3,pz-bk0/2-.1,1,.32,bk0,cg);}}pour(wb,o.plain,true,true,true);}
    if(x.i.length){const e=x.mesh(o.plain,true);scene.add(e);e.castShadow=e.receiveShadow=true;}
    if(dk.i.length)pour(dk,o.plain,true,true,true);}}
function yardShrubs(scene){const S=[];for(const[x0,z0,b]of(D.extra&&D.extra.yshrubs)||[]){const c=atob(b);for(let i=0;i+4<c.length;i+=5)S.push([(x0*10+c.charCodeAt(i)+c.charCodeAt(i+1)*256)/10,(z0*10+c.charCodeAt(i+2)+c.charCodeAt(i+3)*256)/10,c.charCodeAt(i+4)/10]);}if(!S.length)return;
  /* 잎 그림: 작은 잎이 빈틈없이 겹친 무늬를 코드로 그린다(전에는 나무 잎 사진을 써서 잎 사이가 민무늬 초록으로 비어 보였다) */
  const lt=tex(128,128,(g,w)=>{g.fillStyle='#2f5216';g.fillRect(0,0,w,w);for(let i=0;i<520;i++){const x=rand(i,1)*w,y=rand(i,2)*w,a=rand(i,3)*6.28,l=4+rand(i,4)*4,k=.35+.65*i/520*(.6+.4*rand(i,5)),c='rgb('+[60+70*k,100+75*k,24+30*k].map(v=>Math.round(v))+')';for(const ox of[-w,0,w])for(const oy of[-w,0,w]){if(x+ox<-9||x+ox>w+9||y+oy<-9||y+oy>w+9)continue;g.save();g.translate(x+ox,y+oy);g.rotate(a);g.fillStyle=c;g.beginPath();g.ellipse(0,0,l,l*.48,0,0,7);g.fill();g.strokeStyle='rgba(30,55,12,.35)';g.lineWidth=.7;g.beginPath();g.moveTo(-l,0);g.lineTo(l,0);g.stroke();g.restore();}}}),TN=[[.8,.92,.72],[1,1.05,.8],[1.2,1.2,.72],[.7,.86,.7],[1.05,1.12,.9]];
  const mat=new T.MeshLambertMaterial({map:lt,vertexColors:true,color:new T.Color(.88,.92,.82)});
  /* 면마다 가장 바로 보는 쪽에서 그림을 붙인다: 전에는 한쪽에서만 비춰 붙여 옆면의 잎이 길게 늘어졌다 */
  const geo=(F,lump,tuft=0)=>{const P=[],U=[],N=[],K=[],h=(x,y,z)=>{const q=Math.sin(Math.round(x*50)*12.9898+Math.round(y*50)*78.233+Math.round(z*50)*37.719)*43758.5453;return q-Math.floor(q);};
    for(const t of F){const v=t.map(([x,y,z])=>{const k=1+(y>0?(h(x,y,z)-.5)*lump:0);return[x*k,y*(y>0?k:1),z*k];}),a=v[0],b=v[1],c=v[2],ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
      const m=Math.abs(ny)>.62?1:Math.abs(nx)>Math.abs(nz)?0:2;v.forEach((q,i)=>{const o=t[i],r=Math.hypot(q[0],q[1]+.25,q[2])||1,e=lump>.1?.18:0;P.push(q[0],q[1],q[2]);U.push((m===0?q[2]:q[0])*1.5,(m===1?q[2]:q[1])*1.5);
        const vx=q[0]/r*(1-e)+nx*e,vy=(q[1]+.25)/r*(1-e)+ny*e,vz=q[2]/r*(1-e)+nz*e,vl=Math.hypot(vx,vy,vz)||1;N.push(vx/vl,vy/vl,vz/vl);const s=.6+.5*Math.max(0,Math.min(1,q[1]/.5))+(lump?(h(o[0]+1,o[1],o[2])-.5)*.24:0);K.push(s,s,s);});}
    /* 가까운 것에는 겉으로 삐져나온 잎 끝(작은 세모, 양면)을 붙여 바위처럼 매끈해 보이지 않게 한다 */
    for(let i=0;i<tuft;i++){const y=.08+.9*(i+.5)/tuft,t=i*2.4,r=Math.sqrt(1-y*y),d=[Math.cos(t)*r,y,Math.sin(t)*r],c=[d[0]*.575,d[1]*.535+.06,d[2]*.575],w=.06+.03*h(i,1,2),L=.05+.05*h(i,3,4),sx=-Math.sin(t),sz=Math.cos(t),k=.78+.5*h(i,5,6)+.2*y,e=[d[0],d[1]+.5,d[2]],A=[[c[0]-sx*w,c[1],c[2]-sz*w],[c[0]+sx*w,c[1],c[2]+sz*w],[c[0]+e[0]*L,c[1]+e[1]*L,c[2]+e[2]*L]];
      for(const o of[[0,1,2],[0,2,1]])for(const j of o){P.push(...A[j]);U.push(i*.37+(j===1?.14:j===2?.07:0),i*.21+(j===2?.2:0));N.push(d[0]*.9,d[1]*.9+.1,d[2]*.9);K.push(k,k*1.02,k*.92);}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(K,3));return g;};
  const ico=()=>{const p=new T.IcosahedronGeometry(.62,1).attributes.position,F=[];for(let i=0;i<p.count;i+=3){if(p.getY(i)<-.2&&p.getY(i+1)<-.2&&p.getY(i+2)<-.2)continue;const t=[];for(let k=i;k<i+3;k++)t.push([p.getX(k),Math.max(-.12,p.getY(k))*.92+.08,p.getZ(k)]);F.push(t);}return F;};
  const dome=(R,S,rise)=>{const F=[],V=R.map(([r,y],j)=>{const a=[];for(let k=0;k<S;k++){const t=(k+(j%2)*.5)/S*6.2832;a.push([Math.cos(t)*r,y,Math.sin(t)*r]);}return a;});for(let j=0;j+1<R.length;j++)for(let k=0;k<S;k++){const n=(k+1)%S,A=V[j],B=V[j+1];if(j%2){F.push([A[k],B[n],A[n]],[A[k],B[k],B[n]]);}else F.push([A[k],B[k],A[n]],[A[n],B[k],B[n]]);}
    const T0=V[V.length-1],top=[0,R[R.length-1][1]+rise,0];for(let k=0;k<S;k++)F.push([T0[k],top,T0[(k+1)%S]]);return F;};
  const G4=[geo(ico(),.22,34),geo(dome([[.62,-.06],[.5,.36]],6,.25),.08),geo(dome([[.62,-.06],[.52,.36]],5,.17),0),geo(dome([[.62,-.08],[.46,.4]],4,.12),0)];
  /* 자리마다 행렬과 색 */
  const mt=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),ps=new T.Vector3(),sc=new T.Vector3(),put=(x,y,z,yaw,a,h,b)=>{ps.set(x,y,z);sc.set(a,h,b);q.setFromAxisAngle(up,yaw);mt.compose(ps,q,sc);MA.set(mt.elements,mn*16);return mn++;};
  /* 46판: 행렬은 한 줄의 배열에 모아 두고 차례 번호만 든다(그루마다 배열을 하나씩 들면 메모리가 크게 는다) */
  let mn=0;const MA=new Float32Array(S.length*3*16);
  const L0=S.map(([x,z,k])=>{const r=rand(x,z),r2=rand(z,x);return{x,z,a:k*(1+.5*r2),h:k*(.8+.5*r),b:k*(1+.35*r),c:TN[Math.floor(r2*4.99)],y:hillAt(x,z)-.04,m:null,yaw:r*6.28};});for(const o of L0)o.m=put(o.x,o.y,o.z,o.yaw,o.a,o.h,o.b);
  /* 여러 그루를 한 덩어리로: 무리의 긴 방향에 맞춘 둥근 덩어리. 넓이는 그루들이 덮던 넓이를 넘지 않게 한다 */
  const clump=(A,over)=>{let x=0,z=0,y=0,h=0,area=0;const c=[0,0,0],n=A.length;for(const o of A){x+=o.x;z+=o.z;y+=o.y;h=Math.max(h,o.h);area+=o.a*o.b;for(let i=0;i<3;i++)c[i]+=o.c[i]/n;}x/=n;z/=n;y/=n;let xx=0,zz=0,xz=0;for(const o of A){const a=o.x-x,b=o.z-z;xx+=a*a;zz+=b*b;xz+=a*b;}
    const t=.5*Math.atan2(2*xz,xx-zz),ux=Math.cos(t),uz=Math.sin(t);let a=0,b=0;for(const o of A){const r=(o.a+o.b)/2,p1=Math.abs((o.x-x)*ux+(o.z-z)*uz)/.62+r,p2=Math.abs((o.z-z)*ux-(o.x-x)*uz)/.62+r;if(p1>a)a=p1;if(p2>b)b=p2;}
    const k=Math.min(1,area*over/(a*b));b=Math.max(b*k,Math.min(b,.9));a=Math.min(a,area*over/b);let ym=1e9;for(const o of A)ym=Math.min(ym,o.y);return{x,z,y,c,kids:A,n,m:put(x,(y+ym)/2,z,-t,a,h*(n>1?1.02:1),b)};};
  const group=(A,k,over)=>{const M=new Map();for(const o of A){const key=Math.floor(o.x/k)+','+Math.floor(o.z/k);(M.get(key)||M.set(key,[]).get(key)).push(o);}return[...M.values()].map(a=>clump(a,over));};
  const L2=group(L0,4,1.25),big=new Map();for(const o of L2){const key=Math.floor(o.x/8)+','+Math.floor(o.z/8);(big.get(key)||big.set(key,[]).get(key)).push(o);}
  const L3=[...big.values()].map(a=>{const A=[].concat(...a.map(o=>o.kids)),o=clump(A,1.35);o.kids=a;return o;});
  const cap=[520,1700,2400,L3.length],IM=G4.map((g,i)=>{const m=new T.InstancedMesh(g,mat,cap[i]);m.setColorAt(0,new T.Color());m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceColor.setUsage(T.DynamicDrawUsage);scene.add(m);return m;});
  let X=1e9,Z=1e9,K=0,H=0;
  SHR=(x,z,h)=>{const up=Math.max(0,h-30),k=1+Math.min(1.3,up/70);if(Math.hypot(x-X,z-Z)<Math.max(3,up*.05)&&Math.abs(k-K)<.08&&Math.abs(up-H)<Math.max(4,H*.08))return;X=x;Z=z;K=k;H=up;const n=[0,0,0,0],d=o=>Math.hypot(o.x-x,o.z-z,up),D3=up>10?1500:SHD[3],put2=(i,o)=>{if(n[i]>=cap[i])return false;{const A=IM[i].instanceMatrix.array,e=o.m*16;for(let j=0,t=n[i]*16;j<16;j++)A[t+j]=MA[e+j];}IM[i].instanceColor.array.set(o.c,n[i]*3);n[i]++;return true;};
    for(const o of L3){const e=d(o);if(e>D3)continue;if(e>SHD[2]*k){put2(3,o);continue;}for(const c of o.kids){const f=d(c);if(f>SHD[1]*k){put2(2,c);continue;}for(const t of c.kids)if(!(d(t)<SHD[0]*k&&put2(0,t)))put2(1,t);}}
    IM.forEach((m,i)=>{m.count=n[i];m.visible=n[i]>0;for(const a of[m.instanceMatrix,m.instanceColor]){a.clearUpdateRanges();a.addUpdateRange(0,n[i]*a.itemSize);a.needsUpdate=true;}});};}
/* ---------- 가까이에만 놓는 것: 나무, 정류장, 신호등 ---------- */
function scenery(scene,X){
  const bits=Uint8Array.from(atob(D.trees),c=>c.charCodeAt(0)),M=D.treeN,CS=D.treeCell,R=D.rd;
  /* 33판: 나무 유형(data/overrides/tree-types.json). 가로수는 유형마다 키와 잎 폭이 다르고, 숲과 공원의 큰 나무는 32판 크기 그대로 둔다 */
  const TT=D.treeTypes||[],tIdx=k=>TT.findIndex(t=>t.key===k),TY=TT.map(t=>({h:t.h,cr:t.crown,stake:!!t.stake,mods:Object.entries(t.models||{}),keep:t.key==='forest'||t.key==='park_big'}));
  const tPath=tIdx('park_path'),CLS2=[tIdx('forest'),tIdx('park_big'),tIdx('apt'),tIdx('civic')],KB=D.treeK?Uint8Array.from(atob(D.treeK),c=>c.charCodeAt(0)):null,M3=D.treeKN||0;
  /* 43판: 승차대(모양 4) 바로 앞뒤 4.6m 에는 가로수를 세우지 않는다(타는 사람을 가리고 승차대와 겹친다) */
  const SOLO=(D.stops||[]).filter(s=>s[8]===4);
  const st=new Map();{const put=(x,z,t)=>{const k=Math.floor(x/100)*1000+Math.floor(z/100);let a=st.get(k);if(!a)st.set(k,a=[]);if(Math.hypot(x-gate.x,z-gate.z)>11&&!inClear(x,z)&&!SOLO.some(s=>Math.hypot(s[0]/10-x,s[1]/10-z)<4.6))a.push(x,z,t);};
    if(D.street.length&&Array.isArray(D.street[0]))for(const[t,fl]of D.street){let x=0,z=0;for(let i=0;i<fl.length;i+=2){x+=fl[i];z+=fl[i+1];put(x,z,t);}}
    else{let x=0,z=0;for(let i=0;i<D.street.length;i+=2){x+=D.street[i];z+=D.street[i+1];put(x,z,-1);}}}
  const tg=new Geo();{const br=C('#7a5f48');tg.box(0,0,0,.24,2,.24,br);const s=new T.IcosahedronGeometry(1,1),p=s.attributes.position;for(const[x,y,z,r,c]of[[0,3.6,0,1.75,'#7fae56'],[.7,2.9,.4,1.2,'#6c9c4a'],[-.6,3,-.5,1.25,'#729f4d']]){const col=C(c);for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),d=p.getZ(i),k=tg.v(x+a*r,y+b*r*1.08,z+d*r,a,b,d,0,0,col.map(q=>q*(.78+.22*b)));tg.i.push(k);}}}
  /* 카메라 바로 앞의 나무는 접어서 화면을 가리지 않게 한다 */
  const nm=new T.MeshLambertMaterial({vertexColors:true});nm.onBeforeCompile=h=>{h.vertexShader=h.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n if(distance(instanceMatrix[3].xyz,vec3(cameraPosition.x,instanceMatrix[3].y,cameraPosition.z))<4.2)transformed*=0.;');};
  /* 중간 거리 나무: 잎 무더기 그림을 붙인 판 여러 장을 엇갈려 세운다(둥근 덩어리보다 잎이 많아 보인다) */
  let leafTex=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=256;const g=cv.getContext('2d');
    for(let i=0;i<520;i++){const a=rand(i,71)*6.283,rr=Math.sqrt(rand(i,72))*104,x=128+Math.cos(a)*rr,y=122+Math.sin(a)*rr*.86,t=i/520,up=1-y/256,l=.42+.5*t*(.55+.45*up)+.1*rand(i,73),rad=6+9*rand(i,74);
      g.fillStyle=`rgb(${Math.round(78*l)},${Math.round(150*l)},${Math.round(52*l)})`;g.beginPath();g.ellipse(x,y,rad,rad*.72,rand(i,75)*3,0,6.283);g.fill();}
    g.fillStyle='#6b4f3a';g.fillRect(244,244,12,12);const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;})();
  const btg=(()=>{const P=[],U=[],N=[],I=[];const quad=(a,b,c,d,u0,v0,u1,v1)=>{const n=P.length/3;P.push(...a,...b,...c,...d);U.push(u0,v0,u1,v0,u1,v1,u0,v1);for(let i=0;i<4;i++)N.push(0,1,0);I.push(n,n+1,n+2,n,n+2,n+3);};
    for(const a of[0,1.571]){const c=Math.cos(a)*.17,s2=Math.sin(a)*.17;quad([-c,0,-s2],[c,0,s2],[c,2.6,s2],[-c,2.6,-s2],.97,.01,.99,.03);}
    for(const[a,w,y0,y1,o]of[[0,2.7,1.5,6.3,0],[1.05,2.6,1.6,6.1,.2],[2.09,2.7,1.5,6.2,-.2],[.52,2.0,2.3,6.6,.5],[1.83,2.1,2.2,5.6,-.5]]){const c=Math.cos(a),s2=Math.sin(a),ox=-s2*o,oz=c*o;quad([ox-c*w,y0,oz-s2*w],[ox+c*w,y0,oz+s2*w],[ox+c*w,y1,oz+s2*w],[ox-c*w,y1,oz-s2*w],0,0,1,1);}
    /* 위에서 볼 때를 위한 판은 비스듬히 세운다(눕혀 두면 멀리서 옆으로 볼 때 검은 가로줄로 보인다) */
    for(let k=0;k<4;k++){const a=k*1.571+.4,c=Math.cos(a),s2=Math.sin(a),w=2.4;quad([c*2.3+s2*w,3.3,s2*2.3-c*w],[c*2.3-s2*w,3.3,s2*2.3+c*w],[-c*.7-s2*w,6.2,-s2*.7+c*w],[-c*.7+s2*w,6.2,-s2*.7-c*w],0,0,1,1);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));for(let i=0;i<P.length;i+=3){const a=P[i],b=(P[i+1]-3.6)*.8+.9,c=P[i+2],l=Math.hypot(a,b,c)||1;N[i]=a/l;N[i+1]=b/l;N[i+2]=c/l;}g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);return g;})();
  const GX=window.Gfx,photo=!!(GX&&GX.tex('crown'));if(photo)leafTex=GX.tex('crown');nm.map=leafTex;nm.alphaTest=.4;nm.side=T.DoubleSide;nm.vertexColors=false;if(photo){nm.color.setRGB(1.2,1.34,.98);GX.foliage(nm,true);}
  const near=new T.InstancedMesh(btg,nm,1000);
  /* 먼 나무: 면이 적은 둥근 덩어리 */
  const fg=new Geo();{fg.box(0,0,0,.3,2.2,.3,C('#7a5f48'));const s=new T.IcosahedronGeometry(1,0),p=s.attributes.position,col=C('#78a551');for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),d=p.getZ(i);fg.i.push(fg.v(a*2.2,3.4+b*2.1,d*2.2,a,b,d,0,0,col.map(q=>q*(.8+.2*b))));}}
  const fm=new T.MeshLambertMaterial({map:leafTex,alphaTest:.4,side:T.DoubleSide}),far=new T.InstancedMesh(btg,fm,5000);if(photo){fm.color.setRGB(1.2,1.34,.98);GX.foliage(fm,false);}
  const lm=new T.MeshLambertMaterial({vertexColors:true});
  /* 새로 심은 가로수의 받침대(기둥 둘과 가로대)와 뿌리 덮개 */
  const stg=new Geo();{const w=C('#b5925f'),d=C('#4b423a');for(const x of[-.34,.34])stg.box(x,0,0,.07,1.5,.07,w);stg.box(0,1.22,0,.82,.06,.06,w);
    /* 38판: 까만 네모 판 대신 식수대(돌 테두리 안에 흙, 줄기 둘레는 더 짙은 흙) */
    const st=C('#a9a69c'),so=C('#6f5a45'),so2=C('#5a4838');for(const[x,z,a,b]of[[0,-.6,1.32,.12],[0,.6,1.32,.12],[-.6,0,.12,1.08],[.6,0,.12,1.08]])stg.box(x,0,z,a,.06,b,st);stg.box(0,0,0,1.08,.04,1.08,so);stg.box(0,0,0,.5,.05,.5,so2);}
  const stk=new T.InstancedMesh(stg.mesh(lm,true).geometry,lm,170);stk.frustumCulled=false;stk.count=0;stk.castShadow=true;stk.receiveShadow=true;scene.add(stk);
  {const bn=new Geo(),w=C('#a9794f'),f=C('#4a5157');bn.box(0,.4,0,1.7,.07,.46,w);bn.box(0,.62,-.22,1.7,.36,.06,w);for(const x of[-.7,.7]){bn.box(x,0,0,.07,.4,.44,f);bn.box(x,.4,-.22,.06,.6,.06,f);}
    const lp=new Geo();lp.box(0,0,0,.13,3.9,.13,f);lp.box(0,3.9,0,.5,.1,.5,f);lp.box(0,3.62,0,.34,.28,.34,C('#fff3c8'));
    const lay=(geo,list,ang)=>{if(!list.length)return;const m=new T.InstancedMesh(geo.mesh(lm,true).geometry,lm,list.length),mt=new T.Matrix4(),q=new T.Quaternion(),ps=new T.Vector3(),one=new T.Vector3(1,1,1),up=new T.Vector3(0,1,0);list.forEach((s,i)=>{ps.set(s[0]/10,hillAt(s[0]/10,s[1]/10),s[1]/10);q.setFromAxisAngle(up,ang?s[2]*Math.PI/180:0);mt.compose(ps,q,one);m.setMatrixAt(i,mt);});m.computeBoundingSphere();scene.add(m);};
    lay(bn,D.benches,true);lay(lp,D.lamps,false);}
  for(const m of[near,far]){m.frustumCulled=false;m.count=0;m.castShadow=true;m.receiveShadow=true;scene.add(m);}
  /* 나무 밑 그림자: 둥근 얼룩 */
  const shg=new T.CircleGeometry(1,14);shg.rotateX(-Math.PI/2);const shd=new T.InstancedMesh(shg,new T.MeshBasicMaterial({color:0x1a2a14,transparent:true,opacity:.27,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-8}),1600);shd.frustumCulled=false;shd.count=0;shd.renderOrder=1;scene.add(shd);let sn=0;const shade=(x,y,z,r)=>{if(sn>=1600)return;ps.set(x-r*.25,y+.05,z-r*.3);sc.set(r,1,r*.8);q.identity();mt.compose(ps,q,sc);shd.setMatrixAt(sn++,mt);};
  /* 가까운 나무: 학교 탐방에서 쓰는 나무 모형(trees.js). 가지 뼈대에 잎 그림 판을 단다 */
  const KINDS=[['zelkova',23,.62],['zelkova',41,.7],['pine',11,.85],['pine',29,.8],['maple',97,1.25],['birch',53,.8]],det=[];
  /* 진짜 나무 모형(treemodels.js, Poly Haven CC0)이 있으면 그것을 쓴다. 한 모형을 여러 그루로 찍어 내되 그루마다 크기, 폭, 기울기, 잎 색을 달리한다 */
  const TM=window.TREEMODELS&&photo?window.TREEMODELS:null,under=[];
  if(TM){const mk=(name,sc,max,tint)=>{const g=TM.geo(name);{const a=g.bark&&g.bark.attributes.normal;if(a&&!g.bark.userData.fx){g.bark.userData.fx=1;for(let i=0;i<a.count;i++)if(!(Math.hypot(a.getX(i),a.getY(i),a.getZ(i))>.01))a.setXYZ(i,0,1,0);}}const bt=TM.barkTex(name),bm=new T.MeshLambertMaterial({vertexColors:true,map:bt||null,color:bt?new T.Color(1.5,1.4,1.3):new T.Color(1,1,1)}),lmat=GX.foliage(new T.MeshLambertMaterial({map:TM.tex(name),alphaTest:.35,side:T.DoubleSide,vertexColors:true}),true);
      const a=g.bark?new T.InstancedMesh(g.bark,bm,max):null,b=new T.InstancedMesh(g.leaf,lmat,max),o={a,b,sc,n:0,max,tint,tris:g.tris,r:TM.info[name].r,h:TM.info[name].h,name};for(const m of[a,b])if(m){m.frustumCulled=false;m.count=0;m.castShadow=true;m.receiveShadow=true;scene.add(m);}return o;};
    const G0=[1.3,1.42,1.04],CN=[1.32,1.42,1.2];
    const grn=h=>{const k=.86+.26*((h*7)%1),w=(h*13)%1;return w<.16?[G0[0]*k*.88,G0[1]*k*.95,G0[2]*k]:w>.82?[G0[0]*k*1.14,G0[1]*k*1.04,G0[2]*k*.82]:[G0[0]*k,G0[1]*k,G0[2]*k];};
    /* 39.5판: 벚나무(파크릭스 조감도의 연분홍 나무 줄). 모형은 잎 많은 나무를 함께 쓰고, 잎 그림의 밝기만 살려 연분홍으로 물들인다 */
    const mkP=(name,src,sc,max,tint)=>{const o=mk(src,sc,max,tint),m=o.b.material,pv=m.onBeforeCompile,ck=m.customProgramCacheKey();m.onBeforeCompile=(h,r)=>{pv(h,r);PINK(h);};m.customProgramCacheKey=()=>ck+'pink';o.name=name;o.pink=1;return o;};
    det.push(mk('broad_a',2.3,110,grn),mk('broad_b',2.5,70,h=>(h*29)%1<.07?[1.85,1.12,.62]:grn(h)),mk('sapling_a',1.75,170,h=>(h*17)%1<.38?[1.95,1.8,.8]:grn(h)),
      mk('pine_a',.7,45,h=>CN.map(v=>v*(.9+.2*((h*7)%1)))),mk('pine_b',.6,40,h=>CN.map(v=>v*(.9+.2*((h*7)%1)))),mk('pine_c',1,90,h=>CN.map(v=>v*(.9+.2*((h*7)%1)))),mk('fir_a',.95,40,h=>CN.map(v=>v*(.9+.2*((h*7)%1)))),mkP('cherry','broad_a',1.4,60,h=>{const k=.95+.14*((h*7)%1),w=(h*13)%1;return[k*1.06,k*(1-.05*w),k*(1.02-.03*w)];}));
    under.push(mk('bush_a',.75,70,grn),mk('shrub_b',1.1,90,grn),mk('shrub_a',.9,90,grn));
    for(const o of det)det[o.name]=o;
    det.pick=(street,h)=>det[street?(h<.46?0:h<.74?1:2):h<.2?3:h<.33?4:h<.45?5:h<.52?6:h<.74?0:h<.9?1:2];}
  else if(window.TREES){const bm=new T.MeshLambertMaterial({vertexColors:true}),lms={},LK={zelkova:'leaf_broad',pine:'leaf_pine',maple:'leaf_maple',birch:'leaf_birch'};if(photo)GX.barky(bm,'bark');
    /* 잎 판은 나무 가운데에서 바깥을 보는 방향으로 빛을 받게 한다(판 방향 그대로면 얼룩덜룩해진다) */
    const sph=g=>{g.computeBoundingBox();const b=g.boundingBox,cx=(b.min.x+b.max.x)/2,cy=b.min.y+(b.max.y-b.min.y)*.42,cz=(b.min.z+b.max.z)/2,p=g.attributes.position,n=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const a=p.getX(i)-cx,e=p.getY(i)-cy,c=p.getZ(i)-cz,l=Math.hypot(a,e,c)||1;n[i*3]=a/l;n[i*3+1]=e/l;n[i*3+2]=c/l;}g.setAttribute('normal',new T.BufferAttribute(n,3));};
    const lm=k=>{if(!lms[k]&&photo&&GX.tex(LK[k]))lms[k]=GX.foliage(new T.MeshLambertMaterial({map:GX.tex(LK[k]),alphaTest:.3,side:T.DoubleSide,vertexColors:true,color:k==='maple'?new T.Color(1.25,1.2,1.15):new T.Color(1.75,1.95,1.45)}),true);if(!lms[k]){const x=TREES.tex(k);x.colorSpace=T.SRGBColorSpace;const m=lms[k]=new T.MeshBasicMaterial({map:x,alphaTest:.42,side:T.DoubleSide,vertexColors:true,color:new T.Color(.72,.8,.62)});m.onBeforeCompile=nm.onBeforeCompile;}return lms[k];};
    for(const[k,seed,sc]of KINDS){const t=TREES[k](seed);if(photo)sph(t.leaf);const a=new T.InstancedMesh(t.bark,bm,90),b=new T.InstancedMesh(t.leaf,lm(k),90);det.push({a,b,sc,n:0,tris:t.tris});for(const m of[a,b]){m.frustumCulled=false;m.count=0;m.castShadow=true;m.receiveShadow=true;scene.add(m);}}}
  const mt=new T.Matrix4(),q=new T.Quaternion(),q2=new T.Quaternion(),xa=new T.Vector3(1,0,0),up=new T.Vector3(0,1,0),ps=new T.Vector3(),sc=new T.Vector3(),col=new T.Color();let lx=1e9,lz=1e9,lq=0;
  /* 숲의 높낮이: 넓게 퍼지는 잡음으로 자리마다 키를 달리해서 숲 윗선이 고르지 않게 한다 */
  const vnz=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);return(rand(i,j)*(1-u)+rand(i+1,j)*u)*(1-v)+(rand(i,j+1)*(1-u)+rand(i+1,j+1)*u)*v;};
  const setI=(o,tx,y,tz,k,r,h,lean)=>{ps.set(tx,y,tz);sc.set(k*(.88+.28*rand(tx+5,tz)),k*(.9+.24*h),k*(.88+.28*rand(tx,tz+5)));q.setFromAxisAngle(up,r*6.28);q2.setFromAxisAngle(xa,lean);q.multiply(q2);mt.compose(ps,q,sc);if(o.a)o.a.setMatrixAt(o.n,mt);o.b.setMatrixAt(o.n,mt);const t=o.tint(h);o.b.setColorAt(o.n++,col.setRGB(t[0],t[1],t[2]));};
  /* ===== 35판: 나무의 거리별 모양(LOD)을 한 그루 한 그루 이어지게 한다 =====
     - 나무마다 자리에서 정해지는 고유한 값(수종 모형, 키, 폭, 돌린 각, 잎 색)을 한 번만 셈해 100m 칸마다 적어 둔다. 가까이서든 멀리서든 같은 값을 쓴다.
     - 먼 나무는 그 수종 모형을 미리 찍어 둔 그림(옆에서 본 그림 3장과 위에서 본 그림 1장)을 세워서 그린다. 그래서 소나무는 멀리서도 소나무다.
     - 정밀 모형과 먼 그림은 거리에 따라 점점이(점묘) 바뀐다. 두 쪽이 같은 점 무늬를 반대로 써서 겹치거나 비지 않는다. 바뀌는 거리는 나무마다 ±5m 다르다.
       바뀌는 정도는 화면 프로그램(셰이더)이 프레임마다 거리로 셈하므로, 목록을 다시 짜는 때(5m 움직일 때)와 상관없이 부드럽다.
     - 목록은 둘로 나눠 다시 짠다: 가까운 9칸(정밀 모형과 가까운 그림)은 5m마다, 먼 칸은 100m 칸을 넘어갈 때만.
     - 정밀 모형은 가까운 나무부터 삼각형 예산만큼 쓴다. 예산이 모자라면 바뀌는 거리(B)를 줄인다(바로 앞 나무가 간소해지지 않는다). */
  if(TM){
    const FW=4,MG=7,STEP=5,ROWS=det.length,TS=256,uL={value:new T.Vector4(0,0,50,620)};
    const lodFade=(m,mode)=>{const prev=m.onBeforeCompile,pk=m.customProgramCacheKey?m.customProgramCacheKey():'';
      m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);sh.uniforms.uL=uL;const o=mode===0?'+aO':mode===1?'+aI.y':'';
        sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform vec4 uL;varying float vF;'+(mode===0?'attribute float aO;':mode===1?'attribute vec3 aI;':''))
          .replace('#include <project_vertex>',`#include <project_vertex>
  #ifdef USE_INSTANCING
  {float dL=distance(instanceMatrix[3].xz,uL.xy),sL=smoothstep(uL.z${o}-${FW}.,uL.z${o}+${FW}.,dL);
   ${mode===1?'vF=sL*(1.-smoothstep(uL.w-45.,uL.w-5.,dL));if(aI.z>.5)vF*=1.-smoothstep(270.,310.,dL);':'vF=1.-sL;'}
   if(vF<=0.)gl_Position=vec4(2.,2.,2.,1.);}
  #else
  vF=1.;
  #endif`);
        if(mode===1)sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv.y=(vMapUv.y+aI.x)/'+ROWS+'.;\n#endif');
        sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vF;').replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
  if(vF<1.){float dn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(${mode===1?'dn<1.-vF':'dn>=vF'})discard;}`);};
      m.customProgramCacheKey=()=>pk+'lod'+mode;return m;};
    /* 정밀 모형: 그루마다 '바뀌는 거리의 차이'를 따로 받도록 꼴을 새로 묶는다(점 자료는 그대로 함께 쓴다) */
    const wrap=(g,at)=>{const n=new T.BufferGeometry();for(const k in g.attributes)n.setAttribute(k,g.attributes[k]);n.setIndex(g.index);n.boundingSphere=g.boundingSphere;n.boundingBox=g.boundingBox;n.setAttribute('aO',at);return n;};
    det.forEach((o,i)=>{o.i=i;o.max=260;o.ao=new T.InstancedBufferAttribute(new Float32Array(o.max),1);o.ao.setUsage(T.DynamicDrawUsage);
      for(const k of['a','b']){const old=o[k];if(!old)continue;scene.remove(old);const m=new T.InstancedMesh(wrap(old.geometry,o.ao),lodFade(old.material,0),o.max);m.frustumCulled=false;m.count=0;m.castShadow=true;m.receiveShadow=true;scene.add(m);o[k]=m;old.dispose&&old.dispose();}
      /* 이 모형이 차지하는 폭과 높이(먼 그림의 크기) */
      let R2=0,H=0;for(const g of[o.a&&o.a.geometry,o.b.geometry])if(g){const p=g.attributes.position;for(let k=0;k<p.count;k++){R2=Math.max(R2,p.getX(k)**2+p.getZ(k)**2);H=Math.max(H,p.getY(k));}}o.R=Math.sqrt(R2)*1.02;o.H=H*1.02;});
    under.forEach(o=>{o.max=150;for(const k of['a','b']){const old=o[k];if(!old)continue;scene.remove(old);const m=new T.InstancedMesh(old.geometry,lodFade(old.material,2),o.max);m.frustumCulled=false;m.count=0;m.castShadow=true;m.receiveShadow=true;scene.add(m);o[k]=m;old.dispose&&old.dispose();}});
    /* 먼 그림을 세울 판: 옆 그림 3장(0, 60, 120도)과 위 그림 1장. 가로 좌표는 -1..1, 높이는 0..1 (그루마다 모형의 폭과 높이로 늘인다) */
    const ig=(far)=>{const P=[],U=[],N=[],I=[],quad=(a,b,c,d,col)=>{const n=P.length/3;P.push(...a,...b,...c,...d);U.push(col/4,0,(col+1)/4,0,(col+1)/4,1,col/4,1);I.push(n,n+1,n+2,n,n+2,n+3);};
      for(let k=0;k<3;k++){const a=k*Math.PI/3,c=Math.cos(a),s=Math.sin(a);quad([-c,0,-s],[c,0,s],[c,1,s],[-c,1,-s],k);}
      quad([-1,.6,1],[1,.6,1],[1,.6,-1],[-1,.6,-1],3);if(!far)quad([-.8,.8,.8],[.8,.8,.8],[.8,.8,-.8],[-.8,.8,-.8],3);   /* 위에서 내려다볼 때 보이는 잎 */
      for(let i=0;i<P.length;i+=3){const a=P[i],b=(P[i+1]-.5)*1.1+.45,c=P[i+2],l=Math.hypot(a,b,c)||1;N.push(a/l,b/l,c/l);}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);return g;};
    const atlas=new T.DataTexture(new Uint8Array(4),1,1);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;atlas.magFilter=T.LinearFilter;atlas.minFilter=T.LinearMipmapLinearFilter;atlas.generateMipmaps=true;
    /* 39판: 먼 그림의 잎 가장자리 기준을 .33에서 .5로. 멀어서 그림이 줄어들면 잎 사이 빈틈이 뭉개져(반쯤 찬 곳이 모두 잎으로 그려져) 같은 나무가 정밀 모형보다 13~26% 넓게 보였다(눈높이에서 나무 한 그루만 남기고 잰 값).
       반 넘게 찬 곳만 잎으로 그리면 넓이가 치우치지 않는다 */
    const IA=.5,imat=()=>lodFade(GX.foliage(new T.MeshLambertMaterial({map:atlas,alphaTest:IA,side:T.DoubleSide}),true),1),
      dmat=()=>lodFade(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:atlas,alphaTest:IA,side:T.DoubleSide}),1);
    const imp=(cap,farTier)=>{const g=ig(farTier),ai=new T.InstancedBufferAttribute(new Float32Array(cap*3),3);ai.setUsage(T.DynamicDrawUsage);g.setAttribute('aI',ai);const m=new T.InstancedMesh(g,imat(),cap);m.frustumCulled=false;m.count=0;m.castShadow=!farTier;m.receiveShadow=true;m.customDepthMaterial=dmat();m.visible=false;m.setColorAt(0,col.setRGB(1,1,1));scene.add(m);return{m,ai,n:0,cap};};
    const impN=imp(2600,false),impF=imp(6500,true);
    /* 먼 그림 굽기: 수종 모형을 빛 없이(바탕색만) 옆에서 3번, 위에서 1번 찍어 한 장에 모은다. 잎 그림이 다 읽힌 뒤에 한 번만 한다 */
    let baked=false;
    const bake=()=>{const gl=window.World&&World.gl;if(!gl)return;for(const o of det){const t=o.b.material.map,bt=o.a&&o.a.material.map;if(!t||!t.image||!t.image.complete||!t.image.naturalWidth||!t.version||(bt&&(!bt.image||!bt.image.complete||!bt.version)))return;}
      const rt=new T.WebGLRenderTarget(TS,TS,{depthBuffer:true}),sc2=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,0,.1,200),cv=document.createElement('canvas');cv.width=TS*4;cv.height=TS*ROWS;const cx=cv.getContext('2d'),buf=new Uint8Array(TS*TS*4),img=cx.createImageData(TS,TS);
      const oldT=gl.getRenderTarget(),oldC=gl.getClearColor(new T.Color()),oldA=gl.getClearAlpha(),s2l=new Float32Array(256);for(let i=0;i<256;i++){const v=i/255;s2l[i]=v<=.0031308?v*12.92*255:(1.055*Math.pow(v,1/2.4)-.055)*255;}
      for(const o of det){const lm2=new T.MeshBasicMaterial({map:o.b.material.map,alphaTest:.35,side:T.DoubleSide,vertexColors:true,color:new T.Color(.9,.9,.9)}),ml=new T.Mesh(o.b.geometry,lm2);if(o.pink){lm2.onBeforeCompile=PINK;lm2.customProgramCacheKey=()=>'pinkbake';}ml.frustumCulled=false;sc2.add(ml);let mb=null,bm2=null;
        if(o.a){const c=o.a.material.color;bm2=new T.MeshBasicMaterial({map:o.a.material.map,vertexColors:true,color:new T.Color(c.r/1.3*.52,c.g/1.42*.52,c.b/1.04*.52)});mb=new T.Mesh(o.a.geometry,bm2);mb.frustumCulled=false;sc2.add(mb);}
        for(let v=0;v<4;v++){if(v<3){const a=v*Math.PI/3,nx=-Math.sin(a),nz=Math.cos(a);cam.left=-o.R;cam.right=o.R;cam.bottom=0;cam.top=o.H;cam.up.set(0,1,0);cam.position.set(nx*60,0,nz*60);cam.lookAt(0,0,0);cam.position.set(nx*60,0,nz*60);}
          else{cam.left=-o.R;cam.right=o.R;cam.bottom=-o.R;cam.top=o.R;cam.up.set(0,0,-1);cam.position.set(0,90,0);cam.lookAt(0,0,0);}
          cam.updateProjectionMatrix();cam.updateMatrixWorld(true);gl.setRenderTarget(rt);gl.setClearColor(0x4b6a34,0);gl.clear();gl.render(sc2,cam);gl.readRenderTargetPixels(rt,0,0,TS,TS,buf);
          /* 찍힌 값은 선형 빛이므로 그림 색(sRGB)으로 바꾸고, 위아래를 뒤집어 한 장에 붙인다 */
          const d=img.data;for(let y=0;y<TS;y++){const s=(TS-1-y)*TS*4,t=y*TS*4;for(let x=0;x<TS*4;x+=4){d[t+x]=s2l[buf[s+x]];d[t+x+1]=s2l[buf[s+x+1]];d[t+x+2]=s2l[buf[s+x+2]];d[t+x+3]=buf[s+x+3];}}
          cx.putImageData(img,v*TS,(ROWS-1-o.i)*TS);}
        sc2.remove(ml);if(mb)sc2.remove(mb);lm2.dispose();if(bm2)bm2.dispose();}
      gl.setRenderTarget(oldT);gl.setClearColor(oldC,oldA);rt.dispose();
      /* 투명한 곳의 색을 둘레 잎 색으로 채운다(멀리서 작게 볼 때 테두리가 검게 번지지 않게) */
      {const im=cx.getImageData(0,0,cv.width,cv.height),d=im.data,w=cv.width,h=cv.height;for(let pass=0;pass<6;pass++){const src=d.slice();for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(src[i+3]>8)continue;let r=0,g=0,b=0,n=0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X2=x+dx,Y2=y+dy;if(X2<0||Y2<0||X2>=w||Y2>=h||((X2/TS)|0)!==((x/TS)|0)||((Y2/TS)|0)!==((y/TS)|0))continue;const j=(Y2*w+X2)*4;if(src[j+3]>8||src[j+3]===1){r+=src[j];g+=src[j+1];b+=src[j+2];n++;}}if(n){d[i]=r/n;d[i+1]=g/n;d[i+2]=b/n;d[i+3]=1;}}}
        cx.putImageData(im,0,0);for(let i=3;i<d.length;i+=4)if(d[i]<=8)d[i]=0;
        /* 캔버스는 투명한 곳의 색을 버리므로, 색을 채운 원본 값을 그대로 그림 자료로 쓴다(위아래를 뒤집어서) */
        const raw=new Uint8Array(d.length);for(let y=0;y<h;y++)raw.set(d.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);atlas.image={data:raw,width:w,height:h};}
      atlas.needsUpdate=true;baked=true;impN.m.visible=impF.m.visible=true;scene.userData.treeAtlas=cv;};
    /* 100m 칸의 나무 기록 */
    const cells=new Map(),m2=new T.Matrix4(),sv=new T.Vector3();
    const cellOf=(ci,cj)=>{const key=ci*1000+cj;let c=cells.get(key);if(c)return c;const L=[],U=[];
      const add=(tx,tz,street,edge,ti)=>{const ty=ti>=0?TY[ti]:null,r=rand(tx,tz),h=rand(tz+3,tx),y=hillAt(tx,tz);let o,sr,fl=0,H=0;
        if(ty&&!ty.keep){const r2=rand(tz,tx),Wd=ty.cr[0]+(ty.cr[1]-ty.cr[0])*r2;H=ty.h[0]+(ty.h[1]-ty.h[0])*r;let acc=0;o=null;for(const[nm2,pr]of ty.mods){acc+=pr;if(h<=acc){o=det[nm2];break;}}o=o||det[ty.mods[0][0]];
          const k=H/o.h,wf=Math.min(1.35,Math.max(.72,Wd/(2*o.r*k)));ps.set(tx,y,tz);sc.set(k*wf*(.94+.12*rand(tx+5,tz)),k,k*wf*(.94+.12*rand(tx,tz+5)));q.setFromAxisAngle(up,r*6.28);q2.setFromAxisAngle(xa,(rand(tx+9,tz)-.5)*.08);q.multiply(q2);sr=Wd*.55;if(ty.stake)fl|=2;}
        else{const hv=street?1:(.72+.62*vnz(tx*.018,tz*.018))*(edge?.72:1);o=det.pick(street,h);const k=o.sc*(.78+.42*r)*hv;ps.set(tx,y,tz);sc.set(k*(.88+.28*rand(tx+5,tz)),k*(.9+.24*h),k*(.88+.28*rand(tx,tz+5)));q.setFromAxisAngle(up,r*6.28);q2.setFromAxisAngle(xa,(rand(tx+9,tz)-.5)*.14);q.multiply(q2);sr=o.r*k*1.1;if(rand(tz,tx+5)>=.6)fl|=1;
          if(edge)for(let e=0;e<2;e++){const ux=tx+(rand(tx+e,tz)-.5)*7,uz=tz+(rand(tx,tz+e)-.5)*7,hh=rand(ux,uz),ui=Math.floor(hh*2.99),u=under[ui];if(inBuilding(ux,uz)||rawRoad(ux,uz))continue;const k2=u.sc*(.7+.6*hh),p3=new T.Vector3(ux,hillAt(ux,uz),uz),s3=new T.Vector3(k2*(.88+.28*rand(ux+5,uz)),k2*(.9+.24*hh),k2*(.88+.28*rand(ux,uz+5))),q3=new T.Quaternion().setFromAxisAngle(up,hh*6.28);U.push({m:new T.Matrix4().compose(p3,q3,s3).elements.slice(),t:u.tint(hh),ui,x:ux,z:uz});}}
        mt.compose(ps,q,sc);const M0=mt.elements.slice();m2.copy(mt).scale(sv.set(o.R,o.H,o.R));L.push({M0,M1:m2.elements.slice(),t:o.tint(h),s:o.i,x:tx,y,z:tz,o:(rand(tx+31,tz+17)-.5)*10,sr,fl,H,r});};
      const s=st.get(key);if(s)for(let k=0;k<s.length;k+=3)add(s[k],s[k+1],true,false,s[k+2]);
      const bt=(I,J)=>{if(I<0||J<0||I>=M||J>=M)return 0;const K=J*M+I;return bits[K>>3]&(128>>(K&7));};
      for(let i=Math.floor((ci*100+R)/CS)-1;i<=Math.floor((ci*100+100+R)/CS)+1;i++)for(let j=Math.floor((cj*100+R)/CS)-1;j<=Math.floor((cj*100+100+R)/CS)+1;j++){if(!bt(i,j))continue;const tx=-R+(i+.5)*CS+(rand(i,j)-.5)*4,tz=-R+(j+.5)*CS+(rand(j,i)-.5)*4;if(Math.floor(tx/100)!==ci||Math.floor(tz/100)!==cj)continue;
        let ti=-1;if(KB){const q4=Math.floor(j/3)*M3+Math.floor(i/3),cl=(KB[q4>>2]>>((q4&3)*2))&3;ti=cl===1?(rand(i+7,j)<.5?tPath:CLS2[1]):CLS2[cl];}add(tx,tz,false,!(bt(i+1,j)&&bt(i-1,j)&&bt(i,j+1)&&bt(i,j-1)),ti);}
      const n=L.length;c={n,M0:new Float32Array(n*16),M1:new Float32Array(n*16),C:new Float32Array(n*3),S:new Uint8Array(n),X:new Float32Array(n),Y:new Float32Array(n),Z:new Float32Array(n),O:new Float32Array(n),SR:new Float32Array(n),F:new Uint8Array(n),H:new Float32Array(n),RR:new Float32Array(n),U};
      L.forEach((t,i)=>{c.M0.set(t.M0,i*16);c.M1.set(t.M1,i*16);c.C.set(t.t,i*3);c.S[i]=t.s;c.X[i]=t.x;c.Y[i]=t.y;c.Z[i]=t.z;c.O[i]=t.o;c.SR[i]=t.sr;c.F[i]=t.fl;c.H[i]=t.H;c.RR[i]=t.r;});cells.set(key,c);return c;};
    const putImp=(I,c,t,thin)=>{if(I.n>=I.cap)return;const m=I.m;m.instanceMatrix.array.set(c.M1.subarray(t*16,t*16+16),I.n*16);m.instanceColor.array.set(c.C.subarray(t*3,t*3+3),I.n*3);const a=I.ai.array,k=I.n*3;a[k]=c.S[t];a[k+1]=c.O[t];a[k+2]=thin;I.n++;};
    const flush=I=>{const m=I.m;m.count=I.n;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;I.ai.needsUpdate=true;};
    const cand=[],stat={near:0,far:0,models:0,tris:0,B:0,rebN:0,rebF:0};
    const nearBuild=(x,z,quality)=>{const ci=Math.floor(x/100),cj=Math.floor(z/100),B0=(quality>1?62:40)-11,budget=quality>1?1.2e6:6e5,RN=quality>1?190:120,lim=B0+FW+MG;cand.length=0;
      for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){const c=cellOf(i,j);for(let t=0;t<c.n;t++){const e=Math.hypot(c.X[t]-x,c.Z[t]-z)-c.O[t];if(e<lim)cand.push({e,c,t});}}
      cand.sort((a,b)=>a.e-b.e);let tris=0,B=B0,nm2=0;for(const o of det)o.n=0;
      for(const q5 of cand){const c=q5.c,t=q5.t,o=det[c.S[t]];if(tris+o.tris>budget||o.n>=o.max){B=Math.max(4,q5.e-FW-MG);break;}
        if(o.a)o.a.instanceMatrix.array.set(c.M0.subarray(t*16,t*16+16),o.n*16);o.b.instanceMatrix.array.set(c.M0.subarray(t*16,t*16+16),o.n*16);o.b.instanceColor.array.set(c.C.subarray(t*3,t*3+3),o.n*3);o.ao.array[o.n]=c.O[t];o.n++;tris+=o.tris;nm2++;}
      for(const o of det){for(const m of[o.a,o.b])if(m){m.count=o.n;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}o.ao.needsUpdate=true;}
      impN.n=0;sn=0;let sk=0;for(const u of under)u.n=0;const cut=B-FW-MG-5,ulim=B+FW+MG;
      for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){const c=cellOf(i,j);for(let t=0;t<c.n;t++){const d=Math.hypot(c.X[t]-x,c.Z[t]-z);if(d>cut)putImp(impN,c,t,0);if(d<RN)shade(c.X[t],c.Y[t],c.Z[t],c.SR[t]);
          if((c.F[t]&2)&&sk<170&&d<50){ps.set(c.X[t],c.Y[t],c.Z[t]);sc.set(1,Math.min(1.25,c.H[t]/4.2),1);q.setFromAxisAngle(up,Math.floor(c.RR[t]*4)*1.5708);mt.compose(ps,q,sc);stk.setMatrixAt(sk++,mt);}}
        for(const u of c.U){const o=under[u.ui];if(o.n>=o.max||Math.hypot(u.x-x,u.z-z)>ulim)continue;if(o.a)o.a.instanceMatrix.array.set(u.m,o.n*16);o.b.instanceMatrix.array.set(u.m,o.n*16);o.b.instanceColor.array.set(u.t,o.n*3);o.n++;}}
      for(const o of under)for(const m of[o.a,o.b])if(m){m.count=o.n;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
      flush(impN);stk.count=sk;stk.instanceMatrix.needsUpdate=true;shd.count=sn;shd.instanceMatrix.needsUpdate=true;uL.value.z=B;stat.near=impN.n;stat.models=nm2;stat.tris=tris;stat.B=B;stat.rebN++;};
    const farBuild=(x,z,quality)=>{const ci=Math.floor(x/100),cj=Math.floor(z/100),RF=quality>1?620:380,n=Math.ceil(RF/100)+1;impF.n=0;uL.value.w=RF;
      for(let r=2;r<=n;r++)for(let u=-r;u<=r;u++)for(const v of Math.abs(u)===r?Array.from({length:2*r+1},(_,k)=>k-r):[-r,r]){const i=ci+u,j=cj+v,dc=Math.hypot((i+.5)*100-x,(j+.5)*100-z);if(dc>RF+71)continue;const c=cellOf(i,j),thinOut=dc>390;
        for(let t=0;t<c.n;t++){const th=c.F[t]&1;if(th&&thinOut)continue;putImp(impF,c,t,th);}}
      flush(impF);stat.far=impF.n;stat.rebF++;};
    for(const o of det.concat(under))if(!o.b.instanceColor)o.b.setColorAt(0,col.setRGB(1,1,1));
    let lci=1e9,lcj=1e9;scene.userData.treeLod={stat,uL,det,under,impN,impF,cells,rebuild(){lci=1e9;}};
    return scene.userData.treeLod.update=function(x,z,quality){uL.value.x=x;uL.value.y=z;shd.visible=!scene.userData.realShadow;if(!baked){bake();if(!baked)return;}
      const ci=Math.floor(x/100),cj=Math.floor(z/100);
      if(ci!==lci||cj!==lcj||quality!==lq){lci=ci;lcj=cj;lq=quality;lx=x;lz=z;const t0=performance.now();farBuild(x,z,quality);nearBuild(x,z,quality);stat.msF=Math.max(stat.msF||0,performance.now()-t0);}
      else if(Math.hypot(x-lx,z-lz)>=STEP){lx=x;lz=z;const t0=performance.now();nearBuild(x,z,quality);stat.msN=Math.max(stat.msN||0,performance.now()-t0);}};
  }
  /* 아래는 나무 모형 자료(treemodels.js)가 없을 때만 쓰는 예전 방식 */
  return function(x,z,quality){if(Math.hypot(x-lx,z-lz)<18&&lq===quality)return;lx=x;lz=z;lq=quality;
    const RD_=det.length?(TM?(quality>1?62:40):(quality>1?75:48)):0,RN=quality>1?190:120,RF=quality>1?620:380;let a=0,b=0,sk=0;sn=0;for(const d of det)d.n=0;for(const d of under)d.n=0;
    const plant=(tx,tz,street,edge,ti)=>{const d=Math.hypot(tx-x,tz-z);if(d>RF)return;const ty=ti>=0?TY[ti]:null;
      if(ty&&!ty.keep){/* 유형이 정해진 나무: 키와 잎 폭을 유형의 범위 안에서 정한다 */
        const r=rand(tx,tz),r2=rand(tz,tx),y=hillAt(tx,tz),H=ty.h[0]+(ty.h[1]-ty.h[0])*r,Wd=ty.cr[0]+(ty.cr[1]-ty.cr[0])*r2;
        if(TM&&d<RD_){let h=rand(tz+3,tx),o=null,acc=0;for(const[nm,pr]of ty.mods){acc+=pr;if(h<=acc){o=det[nm];break;}}o=o||det[ty.mods[0][0]];
          if(o&&o.n<o.max){const k=H/o.h,wf=Math.min(1.35,Math.max(.72,Wd/(2*o.r*k)));ps.set(tx,y,tz);sc.set(k*wf*(.94+.12*rand(tx+5,tz)),k,k*wf*(.94+.12*rand(tx,tz+5)));q.setFromAxisAngle(up,r*6.28);q2.setFromAxisAngle(xa,(rand(tx+9,tz)-.5)*.08);q.multiply(q2);mt.compose(ps,q,sc);
            if(o.a)o.a.setMatrixAt(o.n,mt);o.b.setMatrixAt(o.n,mt);const t=o.tint(h);o.b.setColorAt(o.n++,col.setRGB(t[0],t[1],t[2]));shade(tx,y,tz,Wd*.55);
            if(ty.stake&&sk<170&&d<45){sc.set(1,Math.min(1.25,H/4.2),1);q.setFromAxisAngle(up,Math.floor(r*4)*1.5708+(street&&street.yaw||0));mt.compose(ps,q,sc);stk.setMatrixAt(sk++,mt);}return;}}
        ps.set(tx,y,tz);sc.set(Wd/5.4,H/6.6,Wd/5.4);q.setFromAxisAngle(up,r*6.28);mt.compose(ps,q,sc);{const k=.82+.18*rand(tx+1,tz);col.setRGB(k,k,k);}
        if(d<RN)shade(tx,y,tz,Wd*.5);if(d<RN&&a<1000){near.setMatrixAt(a,mt);near.setColorAt(a++,col);}else if(b<5000){far.setMatrixAt(b,mt);far.setColorAt(b++,col);}return;}
      const r=rand(tx,tz),hv=street?1:(.72+.62*vnz(tx*.018,tz*.018))*(edge?.72:1),s=(.8+.75*r)*hv,y=hillAt(tx,tz);
      if(TM&&d<RD_){const h=rand(tz+3,tx),o=det.pick(street,h);if(o.n<o.max){const k=o.sc*(.78+.42*r)*hv;setI(o,tx,y,tz,k,r,h,(rand(tx+9,tz)-.5)*.14);shade(tx,y,tz,o.r*k*1.1);
          /* 숲 가장자리에는 낮은 관목과 어린 나무를 둘러 심는다 */
          if(edge)for(let e=0;e<2;e++){const ux=tx+(rand(tx+e,tz)-.5)*7,uz=tz+(rand(tx,tz+e)-.5)*7,hh=rand(ux,uz),u=under[Math.floor(hh*2.99)];if(u.n<u.max&&!inBuilding(ux,uz)&&!rawRoad(ux,uz))setI(u,ux,hillAt(ux,uz),uz,u.sc*(.7+.6*hh),hh,hh,0);}
          return;}}
      else if(d<RD_){const h=rand(tz+3,tx),o=det[street?(h<.75?0:1):h<.28?2:h<.5?3:h<.68?0:h<.8?1:h<.92?4:5];if(o.n<90){const k=o.sc*(.85+.3*r);ps.set(tx,y,tz);sc.set(k,k*(.94+.14*h),k);q.setFromAxisAngle(up,r*6.28);mt.compose(ps,q,sc);o.a.setMatrixAt(o.n,mt);o.b.setMatrixAt(o.n++,mt);shade(tx,y,tz,3.4*k);return;}}ps.set(tx,y,tz);sc.set(s,s*(.95+.2*rand(tz,tx)),s);q.setFromAxisAngle(up,r*6.28);mt.compose(ps,q,sc);{const k=.8+.2*rand(tx+1,tz),w=rand(tz+7,tx);col.setRGB(k*(w>.88?1.22:w>.7?1.08:w<.2?.8:1),k*(w>.88?1.08:w>.7?1.04:w<.2?.93:1),k*(w>.88?.6:w>.7?.8:w<.2?.9:1));}
      if(d<RN)shade(tx,y,tz,2.3*s);
      if(d<RN&&a<1000){near.setMatrixAt(a,mt);near.setColorAt(a++,col);}else if(b<5000&&(d<300||rand(tz,tx+5)<.6)){far.setMatrixAt(b,mt);far.setColorAt(b++,col);}};
    for(let i=Math.floor((x-RF)/100);i<=Math.floor((x+RF)/100);i++)for(let j=Math.floor((z-RF)/100);j<=Math.floor((z+RF)/100);j++){const s=st.get(i*1000+j);if(s)for(let k=0;k<s.length;k+=3)plant(s[k],s[k+1],true,false,s[k+2]);}
    /* 숲은 가까운 줄부터: 한도에 걸려도 발밑이 비지 않게 한다 */
    const ci=Math.floor((x+R)/CS),cj=Math.floor((z+R)/CS),n=Math.ceil(RF/CS);
    for(let r=0;r<=n&&b<5000;r++)for(let u=-r;u<=r;u++)for(const v of Math.abs(u)===r?Array.from({length:2*r+1},(_,k)=>k-r):[-r,r]){const i=ci+u,j=cj+v;if(i<0||j<0||i>=M||j>=M)continue;const k=j*M+i;if(bits[k>>3]&(128>>(k&7))){const bt=(I,J)=>{if(I<0||J<0||I>=M||J>=M)return 0;const K=J*M+I;return bits[K>>3]&(128>>(K&7));};let ti=-1;if(KB){const q=Math.floor(j/3)*M3+Math.floor(i/3),cl=(KB[q>>2]>>((q&3)*2))&3;ti=cl===1?(rand(i+7,j)<.5?tPath:CLS2[1]):CLS2[cl];}plant(-R+(i+.5)*CS+(rand(i,j)-.5)*4,-R+(j+.5)*CS+(rand(j,i)-.5)*4,false,!(bt(i+1,j)&&bt(i-1,j)&&bt(i,j+1)&&bt(i,j-1)),ti);}}
    stk.count=sk;stk.instanceMatrix.needsUpdate=true;shd.visible=!scene.userData.realShadow;shd.count=sn;shd.instanceMatrix.needsUpdate=true;near.count=a;far.count=b;for(const o of det.concat(under))for(const m of[o.a,o.b])if(m){m.count=o.n;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}for(const m of[near,far]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
  };
}
/* ---------- 찻길: 횡단보도나 인도가 건너는 곳으로만 건넌다 ---------- */
const RC=40,rSeg=new Map(),okPt=new Map(),rkey=(x,z)=>Math.floor(x/RC)+','+Math.floor(z/RC);
/* 큰 찻길(차선이 있는 간선 도로)은 모두 막는다. 작은 찻길은 학교 둘레(어린이보호구역으로 적어 둔 길과 학교에서 NEAR 미터 안)만 막는다.
   그 밖의 동네 골목길은 횡단보도 자료가 드물어 자유롭게 건넌다 */
const NEAR=190,isCar=r=>r.k<=3&&(!r.br||!!r.span);      /* 38판(3차): 밑으로 지나는 길이 따로 있는 다리(r.span)는 다리 위 찻길도 막는다. 다른 다리는 전처럼 둔다(밑으로 지나던 산책길이 그 위를 건넌다) */
const rAdd=(a,b,c,d,h)=>{for(let x=Math.floor((Math.min(a,c)-h)/RC);x<=Math.floor((Math.max(a,c)+h)/RC);x++)for(let z=Math.floor((Math.min(b,d)-h)/RC);z<=Math.floor((Math.max(b,d)+h)/RC);z++){const k=x+','+z;(rSeg.get(k)||rSeg.set(k,[]).get(k)).push([a,b,c,d,h]);}};
/* 39.4판: 밑이 파여 '떠 있는 다리'가 된 긴 다리 가운데 roads.json 의 bridge_gaps 에 적은 다리(D.brGap)는, 땅이 파이지 않은 구간에서 산책길이 가로지르는 자리를
   전처럼 틈으로 남긴다(아래 '그 밖의 큰 찻길 다리'와 같은 방식). 왕배산 쪽 땅을 낮추면서 용구대로 고가가 떠 있는 다리가 되어 그 틈 네 곳이 막혔던 것을 되돌린다 */
const gapBr=r=>!!(r.br&&r.span&&(D.brGap||[]).some(q=>{const p=r.p;return Math.hypot((p[0]+p[p.length-2])/2-q.near[0],(p[1]+p[p.length-1])/2-q.near[1])<q.radius_m;}));
for(const r of roads){if(!isCar(r)||gapBr(r))continue;const all=r.k<=2||(r.fl&2050)||r.nl>=3;      /* 40판: 2048 = 횡단보도가 갖추어진 상가 안쪽 길(roads.json 의 cross_only) */      /* 39.1판(선생님 말씀 '여기 길에 차도로도 캐릭터가 나감'): 차로가 셋 넘는 찻길(5길 북쪽 구간)은 학교에서 멀어도 횡단보도로만 건넌다. 두 줄짜리 골목길은 전과 같다 */
  for(let i=0;i+3<r.p.length;i+=2){const a=r.p[i],b=r.p[i+1],c=r.p[i+2],d=r.p[i+3],h=r.w/2;
  if(all){rAdd(a,b,c,d,h);continue;}
  const l=Math.hypot(c-a,d-b),n=Math.max(1,Math.ceil(l/8));for(let k=0;k<n;k++){const x0=a+(c-a)*k/n,z0=b+(d-b)*k/n,x1=a+(c-a)*(k+1)/n,z1=b+(d-b)*(k+1)/n;if(Math.hypot((x0+x1)/2,(z0+z1)/2)<NEAR)rAdd(x0,z0,x1,z1,h);}}}
function rawRoad(x,z){const l=rSeg.get(rkey(x,z));if(!l)return false;for(const s of l)if(segD(x,z,s[0],s[1],s[2],s[3])[0]<s[4]-.15)return true;return false;}
/* 40판(걷는 사람이 쓴다): 이 자리가 찻길인가. 2 횡단보도로만 건너는 찻길, 1 그 밖의 동네 골목길(살펴보고 건널 수 있다), 0 찻길이 아니다. 고가도로 밑은 고가도로를 빼고 본다 */
const carRoad=(x,z)=>{if(rawRoad(x,z))return 2;if(FLYS.length){const y=flyAt(x,z);if(y!==undefined&&hillAt(x,z)<y-2)return 0;}for(const s of gR.near(x,z,15)){const r=s.r;if(r.k<1||r.k>3)continue;if(segD(x,z,s.a,s.b,s.c,s.d)[0]<r.w/2-.15)return 1;}return 0;};
/* 38판(3차): 그 밖의 큰 찻길 다리(밑으로 지나는 길을 따로 만들지 않은 다리)도 찻길을 막는다. 실제로는 다리 밑을 지나는 산책길이 여기서는 다리를 같은 높이로 가로지르므로,
   산책길이 가로지르는 자리(길 폭 + 양옆 4m)만 틈으로 남긴다. 그 틈은 전처럼 조심해서 건너는 자리다 */
{const X=(a,b,c,d,e,f,g,h)=>{const den=(c-a)*(h-f)-(d-b)*(g-e);if(Math.abs(den)<1e-9)return null;const t=((e-a)*(h-f)-(f-b)*(g-e))/den,u=((e-a)*(d-b)-(f-b)*(c-a))/den;return t>=0&&t<=1&&u>=0&&u<=1?[a+(c-a)*t,b+(d-b)*t]:null;};
  for(const r of roads){if(!r.br||r.k>2||(r.span&&!gapBr(r)))continue;const p=r.p,gap=[];
    for(const q of roads){if(q===r||q.k<5||q.b[2]<r.b[0]-2||q.b[0]>r.b[2]+2||q.b[3]<r.b[1]-2||q.b[1]>r.b[3]+2)continue;
      for(let i=0;i+3<p.length;i+=2)for(let j=0;j+3<q.p.length;j+=2){const h=X(p[i],p[i+1],p[i+2],p[i+3],q.p[j],q.p[j+1],q.p[j+2],q.p[j+3]);if(h&&!(r.span&&GRADE&&GRADE.cut(h[0],h[1])>=.5))gap.push([h[0],h[1],q.w/2+4]);}}
    for(let i=0;i+3<p.length;i+=2){const a=p[i],b=p[i+1],c=p[i+2],d=p[i+3],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.ceil(l/3));
      for(let k=0;k<n;k++){const x0=a+(c-a)*k/n,z0=b+(d-b)*k/n,x1=a+(c-a)*(k+1)/n,z1=b+(d-b)*(k+1)/n,mx=(x0+x1)/2,mz=(z0+z1)/2;if(gap.some(g=>Math.hypot(mx-g[0],mz-g[1])<g[2]+l/n/2))continue;rAdd(x0,z0,x1,z1,r.w/2);}}}}
const okAdd=(x,z,ux,uz,al,la,ref)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const k=(Math.floor(x/RC)+i)+','+(Math.floor(z/RC)+j);(okPt.get(k)||okPt.set(k,[]).get(k)).push([x,z,ux,uz,al,la,ref]);}};
/* 35판: 산책로가 찻길과 겹친다는 것만으로는 횡단보도를 만들지 않는다. 그런 자리는 조사 후보(D.crossCand, data/crosswalk-candidates.json)로만 남기고,
   실제로 확인해서 data/overrides/crosswalks.json 에 적은 것만 그린다. 건널목마다 고유 이름(c[6])이 있고 신호등은 그 이름으로 이어진다 */
const CW=D.cross.map(c=>{const a=c[2]*Math.PI/180;return{id:c[6]||('x'+c[0]+'_'+c[1]),x:c[0]/10,z:c[1]/10,ux:Math.cos(a),uz:Math.sin(a),w:c[3]/10,dep:(c[5]||40)/10,sig:!!(c[4]&1),yel:!!(c[4]&2),isl:!!(c[4]&4),src:c[7]||0};}),cwById=new Map(CW.map(c=>[c.id,c]));
const nearCross=(x,z)=>{let best=null;for(const c of D.cross){const d=Math.hypot(c[0]/10-x,c[1]/10-z);if(!best||d<best.d)best={x:c[0]/10,z:c[1]/10,d};}return best;};
/* 건너도 되는 자리 = 그려진 줄무늬와 같은 자료에서: 찻길 방향으로 줄무늬 깊이의 반 + 0.4m, 건너는 방향으로 찻길 폭의 반 + 2m(인도에 닿게) */
for(const c of CW)okAdd(c.x,c.z,c.ux,c.uz,c.dep/2+.4,c.w/2+2,c);
/* 37판: 마주 보는 두 토막은 하나의 횡단보도다. 사이(가운데 띠)도 건너는 자리이고, 거기서 멈추지 않는다 */
const gapPt=[];CW.forEach((c,i)=>{const j=D.cross[i][9];if(j>=0&&CW[j]){c.mate=CW[j];const b=CW[j],dx=b.x-c.x,dz=b.z-c.z,ac=Math.abs(dz*c.ux-dx*c.uz);c.span=ac+(c.w+b.w)/2;const off=Math.abs(dx*c.ux+dz*c.uz);if(off>.3)okAdd(c.x,c.z,c.ux,c.uz,c.dep/2+.4+off,c.w/2+2,c);      /* 두 토막이 조금 어긋난 곳은 건너는 자리를 그만큼 넓게 */
  
  if(i<j){const la=Math.max(.6,(ac-(c.w+b.w)/2)/2+.6),mx=(c.x+b.x)/2+(c.w-b.w)/4*(dx*-c.uz+dz*c.ux>0?-c.uz:c.uz),mz=(c.z+b.z)/2+(c.w-b.w)/4*(dx*-c.uz+dz*c.ux>0?c.ux:-c.ux);gapPt.push([mx,mz,c.ux,c.uz,Math.max(c.dep,b.dep)/2+.4,la,c]);okAdd(mx,mz,c.ux,c.uz,Math.max(c.dep,b.dep)/2+.4,la,c);}}});
function pairAt(x,z){for(const q of gapPt){const dx=x-q[0],dz=z-q[1];if(Math.abs(dx)>30||Math.abs(dz)>30)continue;if(Math.abs(dx*q[2]+dz*q[3])<=q[4]&&Math.abs(dz*q[2]-dx*q[3])<=q[5])return q[6];}return null;}
/* 신호등이 있는 건널목 둘레 30m는 작은 찻길이라도 막는다(신호를 피해 바로 옆으로 건너지 못하게) */
{const S=CW.filter(c=>c.sig);for(const r of roads){if(!isCar(r)||r.k<=2||(r.fl&2))continue;const near=S.filter(c=>c.x>r.b[0]-34&&c.x<r.b[2]+34&&c.z>r.b[1]-34&&c.z<r.b[3]+34);if(!near.length)continue;
    for(let i=0;i+3<r.p.length;i+=2){const a=r.p[i],b=r.p[i+1],c=r.p[i+2],d=r.p[i+3],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.ceil(l/8));for(let k=0;k<n;k++){const x0=a+(c-a)*k/n,z0=b+(d-b)*k/n,x1=a+(c-a)*(k+1)/n,z1=b+(d-b)*(k+1)/n,mx=(x0+x1)/2,mz=(z0+z1)/2;
        if(Math.hypot(mx,mz)>=NEAR&&near.some(q=>Math.hypot(q.x-mx,q.z-mz)<30))rAdd(x0,z0,x1,z1,r.w/2);}}}}
/* 횡단보도는 없지만 건너도 되는 것으로 따로 적어 둔 자리(crosswalks.json 의 allow_unmarked) */
for(const f of D.crossFree||[])okAdd(f[0],f[1],1,0,f[2],f[2]);
/* 이 자리를 덮는 건널목(없으면 null) */
function cwAt(x,z){const l=okPt.get(rkey(x,z));if(!l)return null;for(const q of l){if(!q[6])continue;const dx=x-q[0],dz=z-q[1];if(Math.abs(dx*q[2]+dz*q[3])<=q[4]&&Math.abs(dz*q[2]-dx*q[3])<=q[5])return q[6];}return null;}
function crossing(x,z){const l=okPt.get(rkey(x,z));if(!l)return false;for(const q of l){const dx=x-q[0],dz=z-q[1];if(Math.abs(dx*q[2]+dz*q[3])<=q[4]&&Math.abs(dz*q[2]-dx*q[3])<=q[5])return true;}return false;}
/* 보행자 울타리: 건널목 앞은 틔우고, 남은 칸은 지나가지 못하게 막는다 */
const rails=[],railG=new Map();
/* 38판(5차): D.fences2 는 인도의 바깥쪽(공원 쪽) 난간. 같은 모양이지만 노란 어린이보호구역 판은 달지 않는다(q[5]) */
for(const[fo,fl] of[[0,D.fences||[]],[1,D.fences2||[]],[2,D.fences3||[]]])for(const f of fl){const p=dec(f);for(let i=0;i+3<p.length;i+=2){const a=p[i],b=p[i+1],l=Math.hypot(p[i+2]-a,p[i+3]-b);if(l<.3)continue;const ux=(p[i+2]-a)/l,uz=(p[i+3]-b)/l,n=Math.max(1,Math.round(l/2));
  for(let k=0;k<n;k++){const x0=a+ux*l*k/n,z0=b+uz*l*k/n,x1=a+ux*l*(k+1)/n,z1=b+uz*l*(k+1)/n;if(crossing((x0+x1)/2,(z0+z1)/2)||crossing(x0,z0)||crossing(x1,z1))continue;
    if(Math.hypot((x0+x1)/2-gate.x,(z0+z1)/2-gate.z)<6.2)continue;/* 교문 앞(차가 드나드는 곳)은 틔운다 */
    if((D.railOpen||[]).some(q=>Math.hypot((x0+x1)/2-q[0],(z0+z1)/2-q[1])<q[2]))continue;      /* 41판: 스쿨버스를 타고 내리는 출입구 앞(data/overrides/roads.json 의 rail_openings) */
    rails.push([x0,z0,x1,z1,i/2+k,fo]);for(const key of new Set([rkey(x0-.5,z0-.5),rkey(x0+.5,z0+.5),rkey(x1-.5,z1-.5),rkey(x1+.5,z1+.5),rkey(x0-.5,z0+.5),rkey(x0+.5,z0-.5)]))(railG.get(key)||railG.set(key,[]).get(key)).push(rails[rails.length-1]);}}}
atRail=(x,z)=>{const k=rkey(x,z),l=railG.get(k),m=wallG.get(k);if(l)for(const q of l)if(segD(x,z,q[0],q[1],q[2],q[3])[0]<.26)return true;if(m)for(const q of m)if(segD(x,z,q[0],q[1],q[2],q[3])[0]<.5)return true;return false;};
/* 40.1판: 정류장에서 가장 가까운 찻길 가장자리. x,z 가장자리의 점, (nx,nz) 찻길 쪽, (ux,uz) 찻길을 보고 섰을 때 왼쪽 → 오른쪽 */
function stopEdge(s){const x=s[0]/10,z=s[1]/10;let b=null;for(const r of roads){if(r.k>3||x<r.b[0]-20||x>r.b[2]+20||z<r.b[1]-20||z>r.b[3]+20)continue;for(let i=0;i+3<r.p.length;i+=2){const q=segD(x,z,r.p[i],r.p[i+1],r.p[i+2],r.p[i+3]);if(q[0]-r.w/2<(b?b.d:15)){const l=Math.hypot(r.p[i+2]-r.p[i],r.p[i+3]-r.p[i+1])||1,ux=(r.p[i+2]-r.p[i])/l,uz=(r.p[i+3]-r.p[i+1])/l;let nx=-uz,nz=ux;if((r.p[i]-x)*nx+(r.p[i+1]-z)*nz<0){nx=-nx;nz=-nz;}b={d:q[0]-r.w/2,nx,nz};}}}
  if(!b)return null;return{x:x+b.nx*b.d,z:z+b.nz*b.d,nx:b.nx,nz:b.nz,ux:-b.nz,uz:b.nx,d:b.d};}
/* 찻길 한가운데(건널 수 없는 곳)인가 */
function onRoad(x,z){return rawRoad(x,z)&&!crossing(x,z);}

const LMAPI={T,C,rand,hillAt,segD,roads,tex,scene:null,clear:CLEAR,wall:addWall};
window.World={pilAt:(x,z)=>GPZ?GPZ.ceil(x,z):undefined,onPlaza:(x,z,m)=>!!GPZ&&GPZ.on(x,z,m),SOLID,solidAt,FLYS,flyAt,hwTop,SPANS,SRAIL,PIERS,SPC,spanAt,preAt,groundAt,inSpan,APR,aprW,spanRail,pierAt,wetLow,WALLS,wallSplit,CW,cwById,cwAt,pairAt,inClear,lowAt,deckAt:(x,z,y)=>deckAt(x,z,y),deckClear,DECKS,CULV,hillG,LMAPI,rails,atRail:(x,z)=>atRail(x,z),rawRoad,carRoad,crossing,onRoad,nearCross,stopEdge,D,wl,roads,blds,areas,gate,fence,GC,build,blocked,inBuilding,nearRoad,inWater,hillAt:SMB.length?(x,z,y)=>hillAt(x,z,y)+moundAt(x,z):hillAt,moundAt,rawHill,fineAt,SITE,FD,flatOver,gB,rand};
})();
