/* 버스 타기(41판). 선생님 말씀: "버스 정류장에서 버스타기를 하면 버스타는 모습이 나오고 안에서 바깥 풍경이 보이고 한쪽에는 약도에 버스가 이동하는 동선이 보이고"
   - 자리: 선생님이 주신 학교 안내장과 답을 보고 정했다. 안내장의 출발 시각·학년별 시간표·연락처는 누구나 보는 사이트라서 넣지 않는다.
   - 길: 지도 자료의 찻길(World.roads)을 이어서 그때그때 찾는다. 노선(ROUTES)에는 거쳐 갈 자리만 적는다.
   - 신호·횡단보도·앞차는 다른 차와 똑같이 지킨다(js/traffic.js, js/cars.js). 다른 차와 보행자에게는 Cars.guests 로 버스가 있다고 알린다.
   - 버스 모양(색·크기·좌석)과 빠르기(시속 30km)는 꾸민 것이다. 실제 차와 운행 정보가 아니다.
   버스 자리틀: x 앞(+), y 위, z 오른쪽(문 쪽). 그릴 때는 앞이 +z 가 되게 돌린다(js/vehicles.js 와 같다) */
window.Bus=(function(){
'use strict';
const T=THREE,$=i=>document.getElementById(i),HL=4.6,HW=1.22,DOOR=3.45,FL=.9,VMAX=8.3;
let W,scene,cam,A,ready=false;      /* A: main.js 가 건네는 것(P, C, hero, avatar, toast, go, drawMap …) */

/* ---------- 노선. from·to 의 w 는 기다리는(내리는) 인도, via 는 버스가 차례로 지날 자리 ---------- */
const ROUTES=[
  {id:'s2in',no:'노선 2',way:'등교',title:'파크릭스에서 학교로',who:'실제로는 파크릭스 51-1·51-2블록 친구들이 타요. 여기서는 누구나 탈 수 있어요.',
    from:{n:'동탄파크릭스',s:'파크릭스',yaw:2.2,w:[260.7,-964.8]},to:{n:'화성바른초등학교',w:[61.6,37.2],eye:[2.75,6.6]},
    via:[[209,-700],[261,-956],[243.7,-1044.7],[66,46],[-20,190]],yield:[[226.4,-1055.9]],board:1,alight:3}];

/* ---------- 찻길 잇기: 1.6m 안의 끝점은 같은 점으로 본다(js/cars.js 와 같은 기준) ---------- */
let NET=null;
function net(){if(NET)return NET;const P=[],cell=new Map(),G=[],id=(x,z)=>{const i=Math.floor(x/2),j=Math.floor(z/2);for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const k of cell.get((i+a)+','+(j+c))||[])if(Math.hypot(P[k][0]-x,P[k][1]-z)<1.6)return k;P.push([x,z]);const q=i+','+j;(cell.get(q)||cell.set(q,[]).get(q)).push(P.length-1);return P.length-1;};
  /* 다른 길의 옆구리에 끝이 닿는 길(북쪽 회차 자리처럼)도 이어지게, 그 자리에서 길을 나눈다 */
  const RD=W.roads.filter(r=>r.k>=1&&r.k<=3&&r.p.length>=4),EP=new Map();for(const r of RD)for(const i of[0,r.p.length-2]){const k=Math.floor(r.p[i]/20)+','+Math.floor(r.p[i+1]/20);(EP.get(k)||EP.set(k,[]).get(k)).push([r.p[i],r.p[i+1]]);}
  const cut=(x0,z0,x1,z1)=>{const l=Math.hypot(x1-x0,z1-z0),out=[];if(l<3)return out;const f=v=>Math.floor(v/20);for(let i=f(Math.min(x0,x1)-1);i<=f(Math.max(x0,x1)+1);i++)for(let j=f(Math.min(z0,z1)-1);j<=f(Math.max(z0,z1)+1);j++)for(const q of EP.get(i+','+j)||[]){const t=((q[0]-x0)*(x1-x0)+(q[1]-z0)*(z1-z0))/l;if(t<1.6||t>l-1.6)continue;if(Math.abs((q[0]-x0)*(z1-z0)-(q[1]-z0)*(x1-x0))/l<1)out.push([t,q]);}return out.sort((a,b)=>a[0]-b[0]).map(v=>v[1]);};
  for(const r of RD){const n=r.p.length,ring=r.one&&n>=12&&Math.hypot(r.p[0]-r.p[n-2],r.p[1]-r.p[n-1])<1,off=ring?0:r.one?(r.w>6?r.w/4:0):r.w/4;
    for(let i=0;i+3<n;i+=2){const ks=[id(r.p[i],r.p[i+1]),...cut(r.p[i],r.p[i+1],r.p[i+2],r.p[i+3]).map(q=>id(...q)),id(r.p[i+2],r.p[i+3])];for(let j=0;j+1<ks.length;j++){const a=ks[j],b=ks[j+1];if(a===b)continue;const l=Math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1]),e={w:r.w,off,ring};(G[a]=G[a]||[]).push([b,l,e]);if(!r.one)(G[b]=G[b]||[]).push([a,l,e]);}}}
  return NET={P,G};}
function near(x,z){const{P,G}=net();let bd=1e9,b=0;for(let k=0;k<P.length;k++){const d=Math.hypot(P[k][0]-x,P[k][1]-z);if(d<bd&&G[k]){bd=d;b=k;}}return b;}
/* 가장 짧은 길(작은 것부터 꺼내는 더미를 쓴 다익스트라) */
function leg(s,t){const{G}=net(),D=new Map([[s,0]]),pv=new Map(),hp=[[0,s]],push=v=>{hp.push(v);let i=hp.length-1;while(i){const p=(i-1)>>1;if(hp[p][0]<=hp[i][0])break;[hp[p],hp[i]]=[hp[i],hp[p]];i=p;}},pop=()=>{const r=hp[0],l=hp.pop();if(hp.length){hp[0]=l;let i=0;for(;;){let m=i,a=i*2+1,b=a+1;if(a<hp.length&&hp[a][0]<hp[m][0])m=a;if(b<hp.length&&hp[b][0]<hp[m][0])m=b;if(m===i)break;[hp[m],hp[i]]=[hp[i],hp[m]];i=m;}}return r;};
  while(hp.length){const[d,u]=pop();if(u===t)break;if(d>D.get(u))continue;for(const[v,w,e]of G[u]||[]){const q=d+w;if(!(D.get(v)<=q)){D.set(v,q);pv.set(v,[u,e]);push([q,v]);}}}
  if(!D.has(t))return null;const out=[];for(let c=t;c!==s;){const[u,e]=pv.get(c);out.push([u,c,e]);c=u;}return out.reverse();}

/* 노선 하나를 1m 간격의 점으로 편다. X,Z 는 버스 한가운데가 지나는 자리(오른쪽 차로), lim 은 그 자리에서 낼 수 있는 빠르기 */
function build(R){if(R.X)return R;const{P}=net(),cx=[],cz=[],of=[],wd=[],mark=[];let k=near(...R.via[0]),rest=0;
  for(let v=1;v<R.via.length;v++){const t=near(...R.via[v]),L=leg(k,t);if(!L){console.warn('버스 길이 이어지지 않아요',R.id,v);return null;}
    for(const[a,b,e]of L){const[x0,z0]=P[a],[x1,z1]=P[b],l=Math.hypot(x1-x0,z1-z0);let s=rest;for(;s<l;s+=1){cx.push(x0+(x1-x0)*s/l);cz.push(z0+(z1-z0)*s/l);of.push(e.off);wd.push(e.w);}rest=s-l;}
    mark[v]=cx.length-1;k=t;}
  const n=cx.length,avg=(a,m)=>{const o=new Float64Array(n);let s=0,c=0;const q=Float64Array.from(a);for(let i=-m;i<n;i++){if(i+m<n){s+=q[i+m];c++;}if(i-m-1>=0){s-=q[i-m-1];c--;}if(i>=0)o[i]=s/c;}return o;};
  /* 기다리는 자리와 나란한 곳에 문이 오게 선다. 정류장 앞뒤에서는 인도 쪽으로 바짝 붙는다 */
  const at0=(w,m)=>{let b=0,bd=1e9;for(let i=Math.max(0,m-70);i<Math.min(n,m+70);i++){const d=Math.hypot(cx[i]-w[0],cz[i]-w[1]);if(d<bd){bd=d;b=i;}}return b;};
  const i0=at0(R.from.w,mark[R.board]),i1=at0(R.to.w,mark[R.alight]),sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  for(const c of[i0,i1])for(let i=0;i<n;i++){const d=Math.abs(i-c),q=1-sm((d-13)/20);if(q>0)of[i]+=(wd[i]/2-HW-.45-of[i])*q;}
  let X=new Float64Array(n),Z=new Float64Array(n);const o=avg(avg(of,6),4),sx=avg(cx,3),sz=avg(cz,3);
  for(let i=0;i<n;i++){const a=Math.max(0,i-2),b=Math.min(n-1,i+2),dx=sx[b]-sx[a],dz=sz[b]-sz[a],l=Math.hypot(dx,dz)||1;X[i]=cx[i]-dz/l*o[i];Z[i]=cz[i]+dx/l*o[i];}
  X=avg(avg(X,4),3);Z=avg(avg(Z,4),3);
  /* 다시 1m 간격으로 고르게 */
  const cum=[0];for(let i=1;i<n;i++)cum.push(cum[i-1]+Math.hypot(X[i]-X[i-1],Z[i]-Z[i-1]));const m=Math.floor(cum[n-1]),X2=new Float64Array(m+1),Z2=new Float64Array(m+1);for(let s=0,i=0;s<=m;s++){while(i<n-2&&cum[i+1]<s)i++;const t=(s-cum[i])/((cum[i+1]-cum[i])||1);X2[s]=X[i]+(X[i+1]-X[i])*t;Z2[s]=Z[i]+(Z[i+1]-Z[i])*t;}
  R.X=X2;R.Z=Z2;R.n=m;
  const pj=(w,g)=>{let b=0,bd=1e9;for(let s=Math.max(0,g-90);s<=Math.min(m,g+90);s++){const d=Math.hypot(X2[s]-w[0],Z2[s]-w[1]);if(d<bd){bd=d;b=s;}}return b;};
  R.s0=pj(R.from.w,Math.round(cum[i0]))-DOOR;R.s1=pj(R.to.w,Math.round(cum[i1]))-DOOR;
  /* 굽은 곳에서는 천천히: 옆으로 쏠리는 힘이 1.5m/s² 를 넘지 않게, 그리고 미리 줄이게 뒤에서부터 셈한다 */
  const lim=R.lim=new Float32Array(m+1).fill(VMAX),h=s=>{const a=Math.max(0,s-3),b=Math.min(m,s+3);return Math.atan2(X2[b]-X2[a],Z2[b]-Z2[a]);};
  for(let s=4;s<m-4;s++){let d=h(s+3)-h(s-3);d=Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))/6;if(d>.004)lim[s]=Math.max(2.8,Math.min(VMAX,Math.sqrt(1.5/d)));}
  for(let s=m-1;s>=0;s--)lim[s]=Math.min(lim[s],Math.sqrt(lim[s+1]*lim[s+1]+2.2));
  /* 이 길 위에 놓인 횡단보도와 과속방지턱 */
  R.xw=[];const q=(x,z)=>{let b=0,bd=1e9;for(let s=0;s<=m;s+=1){const d=Math.abs(X2[s]-x)+Math.abs(Z2[s]-z);if(d<bd){bd=d;b=s;}}return b;};
  for(const c of W.CW||[]){let hit=[];for(let s=0;s<=m;s++){const dx=X2[s]-c.x,dz=Z2[s]-c.z;if(Math.abs(dx)>12||Math.abs(dz)>12)continue;const al=dx*c.ux+dz*c.uz,la=Math.abs(dz*c.ux-dx*c.uz);if(la<c.w/2&&Math.abs(al)<.6){const hx=Math.sin(h(s)),hz=Math.cos(h(s));if(Math.abs(hx*c.ux+hz*c.uz)>.75&&!hit.some(k=>Math.abs(k-s)<12)){hit.push(s);R.xw.push({c,s});}}}}
  R.xw.sort((a,b)=>a.s-b.s);
  /* 교차로를 나가는 쪽 건널목이라도, 들어올 때 같은 방향의 신호를 만나지 않았으면(세 갈래 길) 그 신호를 지킨다 */
  R.xw.forEach((k,i)=>{const g=k.c.grp;k.obey=!!g&&!R.xw.slice(0,i).some(j=>j.c.grp===g&&j.c.cls===k.c.cls&&k.s-j.s<80);});
  /* 양보 자리(ROUTES 의 yield): 옆에서 큰 줄기로 끼어드는 곳. 차들이 멈춰 준 뒤에 나간다 */
  R.yl=(R.yield||[]).map(p=>({s:q(p[0],p[1]),x:p[0],z:p[1]}));R.bp=[];for(const b of W.D.bumps||[]){const s=q(b[0]/10,b[1]/10);if(Math.hypot(X2[s]-b[0]/10,Z2[s]-b[1]/10)<6)R.bp.push(s);}
  return R;}
function pt(R,s,o){s=Math.max(0,Math.min(R.n-.001,s));const i=Math.floor(s),t=s-i;o.x=R.X[i]+(R.X[i+1]-R.X[i])*t;o.z=R.Z[i]+(R.Z[i+1]-R.Z[i])*t;return o;}

/* ---------- 버스 겉모습 ---------- */
const V=window.Vehicles,H=V.hex,PL=V.PAL,XF=HL,XB=-HL,Y0=.5,BELT=1.62,WT=2.68,EAVE=2.94,TOP=3.14,D0=DOOR-.5,D1=DOOR+.5;
const FONT='"Town Sans","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
/* 창틀 기둥 자리(왼쪽·오른쪽이 같다. 오른쪽 앞은 문) */
const PIL=[];for(let x=XB+.32;x<D0-.3;x+=1.6)PIL.push(x);PIL.push(D0-.06);
const gc=y=>{const t=Math.max(0,Math.min(1,(y-BELT)/(WT-BELT)));return[0,1,2].map(i=>PL.G0[i]+(PL.G1[i]-PL.G0[i])*t);};
function text(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function outer(){const P=new V.B(),D=new V.B(),K=new V.B(),W1=[1,1,1],sh=y=>{const v=.8+.2*Math.max(0,Math.min(1,(y-Y0)/1.1));return[v,v,v];},GY=H('#8b9198'),IN=H('#4b5157');
  /* 몸: 문이 있는 칸은 0.78m 들어간 계단 자리를 비워 둔다 */
  P.prism([[XB,Y0+.16],[XB+.12,Y0],[D0,Y0],[D0,EAVE],[XB+.08,EAVE],[XB,EAVE-.14]],-HW,HW,sh,sh);
  P.prism([[D0,Y0],[D1,Y0],[D1,EAVE],[D0,EAVE]],-HW,HW-.78,sh,sh);P.box(D0,D1,WT+.02,EAVE,HW-.78,HW,W1);
  P.prism([[D1,Y0],[XF-.1,Y0],[XF,Y0+.12],[XF,1.36],[XF-.1,2.3],[XF-.26,EAVE],[D1,EAVE]],-HW,HW,sh,sh);
  /* 둥근 지붕 테두리: 옆은 비스듬한 판, 위는 조금 좁은 판 */
  {const a=XB+.08,b=XF-.26,a2=XB+.3,b2=XF-.55,h=HW,g=HW-.24;P.quad([a,EAVE,h],[b,EAVE,h],[b2,TOP,g],[a2,TOP,g],W1);P.quad([b,EAVE,-h],[a,EAVE,-h],[a2,TOP,-g],[b2,TOP,-g],W1);P.quad([b,EAVE,h],[b,EAVE,-h],[b2,TOP,-g],[b2,TOP,g],W1);P.quad([a,EAVE,-h],[a,EAVE,h],[a2,TOP,g],[a2,TOP,-g],W1);P.quad([a2,TOP,g],[b2,TOP,g],[b2,TOP,-g],[a2,TOP,-g],W1);}
  /* 계단 자리 안쪽: 짙은 벽과 디딤판 둘 */
  D.box(D0,D0+.02,Y0,WT,HW-.78,HW-.01,IN);D.box(D1-.02,D1,Y0,WT,HW-.78,HW-.01,IN);D.box(D0,D1,FL,WT,HW-.79,HW-.77,H('#2e3338'));D.box(D0,D1,Y0,FL,HW-.8,HW-.52,GY);D.box(D0,D1,Y0,.68,HW-.52,HW-.26,GY);D.box(D0,D1,Y0-.12,Y0+.02,HW-.26,HW-.01,GY);
  D.both(s=>{const z=s*(HW+.008),q=(x0,x1,y0,y1,c0,c1,e=0)=>{const zz=z+s*e,a=[x0,y0,zz],b=[x1,y0,zz],c=[x1,y1,zz],d=[x0,y1,zz];if(s>0)D.quad(a,b,c,d,c0,c1||c0);else D.quad(b,a,d,c,c0,c1||c0);};
    /* 유리 띠와 창 사이 기둥 */
    q(XB+.32,D0-.06,BELT,WT,gc(BELT),gc(WT));for(let i=1;i<PIL.length-1;i++)q(PIL[i]-.045,PIL[i]+.045,BELT,WT,PL.TRIM,PL.TRIM,.004);
    if(s<0)q(D0+.1,XF-.42,BELT-.1,WT,gc(BELT),gc(WT));else q(D1+.1,XF-.36,BELT-.1,WT-.1,gc(BELT),gc(WT));
    /* 검은 띠 두 줄과 아래 단 */
    q(XB+.1,s>0?D0-.02:XF-.12,1.12,1.18,PL.DARK);q(XB+.1,s>0?D0-.02:XF-.12,1.3,1.34,PL.DARK);if(s>0){q(D1+.02,XF-.12,1.12,1.18,PL.DARK);q(D1+.02,XF-.12,1.3,1.34,PL.DARK);}
    for(const wx of[2.05,-2.45]){const r=.47;for(let k=0;k<12;k++){const a=k/12*Math.PI,b=(k+1)/12*Math.PI,ra=r+.1,p0=[wx,.42,z],p1=[wx+Math.cos(a)*ra,r+Math.sin(a)*ra,z],p2=[wx+Math.cos(b)*ra,r+Math.sin(b)*ra,z];if(s>0)D.tri(p0,p1,p2,PL.DARK,PL.DARK,PL.DARK);else D.tri(p0,p2,p1,PL.DARK,PL.DARK,PL.DARK);}D.wheel(wx,r,s*(HW-.15),r,.32,s,18);}
    /* 앞 거울(앞으로 뻗은 팔), 전조등, 방향등, 뒤 등 */
    D.box(XF-.24,XF+.26,2.72,2.77,s>0?HW-.02:-HW-.06,s>0?HW+.06:-HW+.02,PL.TRIM);D.box(XF+.16,XF+.28,2.2,2.74,s>0?HW-.06:-HW-.2,s>0?HW+.2:-HW+.06,PL.DARK);
    D.box(XF-.06,XF+.02,.86,1.1,s>0?HW-.62:-HW+.14,s>0?HW-.14:-HW+.62,PL.LAMP);D.box(XF-.06,XF+.022,.72,.82,s>0?HW-.42:-HW+.14,s>0?HW-.14:-HW+.42,PL.AMBER);
    K.box(XB-.02,XB+.06,.95,1.35,s>0?HW-.34:-HW+.1,s>0?HW-.1:-HW+.34,PL.RED);D.box(XB-.018,XB+.06,1.38,1.52,s>0?HW-.34:-HW+.1,s>0?HW-.1:-HW+.34,PL.AMBER);});
  /* 앞유리(기운 두 판), 뒤유리, 범퍼, 번호판 모양 판(글자 없음) */
  {const f=(y0,x0,y1,x1)=>{const a=[x0+.014,y0,HW-.12],b=[x0+.014,y0,-HW+.12],c=[x1+.014,y1,-HW+.12],d=[x1+.014,y1,HW-.12];D.quad(a,b,c,d,gc(y0+.2),gc(y1));};f(1.42,XF-.007,2.3,XF-.1);f(2.3,XF-.1,2.62,XF-.18);}
  D.box(XB-.014,XB+.02,1.72,2.55,-HW+.2,HW-.2,gc(2));D.box(XF-.08,XF+.05,Y0-.06,Y0+.2,-HW+.04,HW-.04,PL.TRIM);D.box(XB-.05,XB+.08,Y0-.02,Y0+.2,-HW+.04,HW-.04,PL.TRIM);D.box(XF+.05,XF+.062,Y0,Y0+.14,-.28,.28,PL.PLATE);D.box(XB-.062,XB-.05,Y0+.02,Y0+.18,-.28,.28,PL.PLATE);
  D.box(XF-.02,XF+.012,1.16,1.3,-.5,.5,PL.DARK);return{P,D,K};}
/* 접는 문 한 짝(폭 0.5m). 원점은 돌아가는 쪽 */
function leafGeo(d){const b=new V.B(),x0=d>0?0:-.49,x1=d>0?.49:0;b.box(x0,x1,Y0-.06,WT,-.02,.02,PL.TRIM);b.quad([x0+.07,.85,.024],[x1-.07,.85,.024],[x1-.07,WT-.14,.024],[x0+.07,WT-.14,.024],gc(BELT-.4),gc(WT));b.quad([x1-.07,.85,-.024],[x0+.07,.85,-.024],[x0+.07,WT-.14,-.024],[x1-.07,WT-.14,-.024],gc(BELT-.4),gc(WT));return V.toGeo(b);}

/* ---------- 버스 안. 해가 비치는 셈을 하지 않고, 면의 방향과 높이로 밝기를 미리 칠해 둔다(느린 기기에서도 같은 모습) ---------- */
const ROW=.8,R0=2.02,NR=8,IW=HW-.08,seatX=i=>R0-i*ROW;
function inner(){const b=new V.B(),FLR=H('#7b858e'),WAL=H('#b4bbc1'),CEI=H('#c9cdcd'),PIC=H('#bcc2c7'),SEAT=H('#6f9fae'),SEAT2=H('#5f8f9e'),HEAD=H('#dcb158'),BK=H('#828c95'),BAR=H('#dfb54a'),DK=H('#69727b'),RK=H('#a9b1b7');
  const quadIn=(x0,x1,y0,y1,z,col,col2)=>{const a=[x0,y0,z],c=[x1,y0,z],d=[x1,y1,z],e=[x0,y1,z];if(z>0)b.quad(c,a,e,d,col,col2);else b.quad(a,c,d,e,col,col2);};      /* 안쪽을 보는 옆벽 */
  b.quad([XB,FL,IW],[D1,FL,IW-.78],[D1,FL,-IW],[XB,FL,-IW],FLR);b.quad([XB,FL,IW],[D0,FL,IW],[D0,FL,IW-.78],[D1,FL,IW-.78],FLR);b.quad([D1,FL,IW],[XF-.1,FL,IW],[XF-.1,FL,-IW],[D1,FL,-IW],FLR);
  b.box(XB,D0,FL,FL+.006,-.2,.2,H('#6d7780'));for(const z of[-.21,.21])b.box(XB,D0,FL,FL+.012,z-.015,z+.015,BAR);
  /* 천장(가운데가 조금 높다)과 등 두 줄 */
  b.quad([XB,2.86,-IW],[XF-.3,2.86,-IW],[XF-.3,3.02,-.5],[XB,3.02,-.5],CEI);b.quad([XB,3.02,-.5],[XF-.3,3.02,-.5],[XF-.3,3.02,.5],[XB,3.02,.5],CEI);b.quad([XB,3.02,.5],[XF-.3,3.02,.5],[XF-.3,2.86,IW],[XB,2.86,IW],CEI);
  const LP=[1.5,1.5,1.42];for(const z of[-.42,.42])b.box(XB+.4,D0-.2,3.0,3.012,z-.07,z+.07,LP);
  /* 옆벽: 창 아래, 창 위, 기둥 */
  for(const s of[1,-1]){const z=s*IW,xe=s>0?D0:XF-.1;quadIn(XB,xe,FL,BELT,z,WAL);quadIn(XB,xe,WT-.06,2.87,z,PIC);b.box(XB,xe,BELT-.02,BELT+.02,z-(s>0?.05:0),z+(s>0?0:.05),H('#aeb5bb'));
    for(const x of PIL)b.box(x-.05,x+.05,BELT,WT-.04,z-(s>0?.045:0),z+(s>0?0:.045),PIC);if(s<0)b.box(D0+.05,D0+.13,BELT,WT-.04,z,z+.05,PIC);b.box(XF-.5,XF-.38,s>0?FL:BELT,WT,z-(s>0?.05:0),z+(s>0?0:.05),PIC);
    /* 짐 올리는 선반 */
    b.box(XB+.3,s>0?D0-.35:D0-.5,2.72,2.75,s>0?IW-.3:-IW,s>0?IW:-IW+.3,RK);b.box(XB+.3,s>0?D0-.35:D0-.5,2.75,2.8,s>0?IW-.31:-IW+.29,s>0?IW-.29:-IW+.31,RK);}
  quadIn(D1,XF-.1,FL,BELT-.1,IW,WAL);
  /* 뒤벽과 뒤유리 자리, 앞유리 둘레와 계기판 */
  {const q=(z0,z1,y0,y1,c)=>b.quad([XB+.02,y0,z0],[XB+.02,y1,z0],[XB+.02,y1,z1],[XB+.02,y0,z1],c);q(-IW,IW,FL,1.72,WAL);q(-IW,IW,2.55,2.95,PIC);q(-IW,-IW+.14,1.72,2.55,PIC);q(IW-.14,IW,1.72,2.55,PIC);}
  b.box(XF-.55,XF-.12,FL,1.4,-IW,IW,DK);b.box(XF-.75,XF-.2,1.3,1.42,-IW,.35,DK);b.box(XF-.42,XF-.3,2.6,2.95,-IW,IW,PIC);
  /* 기사 자리: 등받이, 운전대, 칸막이, 문 옆 손잡이 */
  b.box(2.55,3.05,FL,FL+.5,-1.0,-.42,DK);b.box(2.5,2.62,FL+.5,FL+1.25,-1.0,-.42,SEAT2);for(let k=0;k<12;k++){const a=k/12*6.283,c=(k+1)/12*6.283,f=(t,r)=>[3.62+Math.cos(t)*r*.35,1.72+Math.cos(t)*r*.9,-.72+Math.sin(t)*r];const p=f(a,.24),q=f(c,.24),r=f(c,.19),u=f(a,.19);b.quad(p,q,r,u,H('#4a5057'));b.quad(q,p,u,r,H('#4a5057'));}
  b.box(2.36,2.4,FL,1.75,-IW,-.32,RK);b.box(2.36,2.4,1.75,1.79,-IW,-.32,BAR);
  const post=(x,z,y0,y1)=>b.box(x-.018,x+.018,y0,y1,z-.018,z+.018,BAR);post(D0-.1,.46,FL,2.98);post(2.38,-.3,FL,2.95);b.box(D0-.12,D0-.08,1.6,1.64,.46,IW,BAR);b.box(D0-.12,D0-.08,FL+.05,1.5,.5,IW-.02,RK);
  /* 모서리를 둥글게 깎은 등받이: (z,y) 테두리를 두께 th 만큼 민다. 위로 갈수록 뒤로 눕는다 */
  const slab=(xf,z0,z1,y0,y1,th,rr,col,side)=>{const L=[[z0,y0],[z1,y0]];for(let k=0;k<=3;k++){const a=k/3*Math.PI/2;L.push([z1-rr+rr*Math.cos(a),y1-rr+rr*Math.sin(a)]);}for(let k=0;k<=3;k++){const a=Math.PI/2+k/3*Math.PI/2;L.push([z0+rr+rr*Math.cos(a),y1-rr+rr*Math.sin(a)]);}
    const X=(y,f)=>xf-(y-y0)*.14-(f?0:th),n=L.length;for(let i=1;i+1<n;i++){const A=L[0],C=L[i],D=L[i+1],p=(q,f)=>[X(q[1],f),q[1],q[0]];b.tri(p(A,1),p(D,1),p(C,1),col,col,col);b.tri(p(A,0),p(C,0),p(D,0),side,side,side);}
    for(let i=0;i<n;i++){const A=L[i],C=L[(i+1)%n],p=(q,f)=>[X(q[1],f),q[1],q[0]];b.quad(p(A,0),p(A,1),p(C,1),p(C,0),side);}};
  /* 좌석 2+2. 등받이는 살짝 뒤로 눕고, 머리받이는 노랗다 */
  for(let i=0;i<NR;i++)for(const s of[1,-1]){const x=seatX(i);if(s<0&&i===0)continue;const za=.24,zb=IW-.02;for(let k=0;k<2;k++){const w=(zb-za)/2,z0=s>0?za+k*w:-(za+(k+1)*w),z1=z0+w-.03;
      b.box(x-.24,x+.24,FL+.3,FL+.44,z0,z1,SEAT);b.box(x-.2,x+.2,FL,FL+.3,z0+.18,z1-.18,BK);
      slab(x-.24,z0,z1,FL+.4,FL+1.02,.11,.09,SEAT,SEAT2);slab(x-.335,z0+.09,z1-.09,FL+.93,FL+1.09,.095,.05,HEAD,HEAD);
      b.quad([x-.355,FL+.44,z0+.05],[x-.425,FL+.9,z0+.05],[x-.425,FL+.9,z1-.05],[x-.355,FL+.44,z1-.05],BK);}
    b.box(x-.36,x-.32,FL+.86,FL+.99,s>0?za-.035:-za,s>0?za:-za+.035,BAR);}
  /* 밝기: 천장을 보는 면은 밝게, 옆 면은 창 쪽을 볼 때 밝게, 아래로 갈수록 어둡게 */
  const p=b.p,n=b.n,c=b.c;for(let i=0;i<p.length;i+=3){const y=p[i+1],h=Math.max(0,Math.min(1,(y-FL)/1.1)),ny=n[i+1],nz=n[i+2],nx=n[i];let k=.5+.32*h;k*=ny>.5?1.12:ny<-.5?.98:.86+.12*Math.abs(nz)+.1*Math.max(0,nx);if(c[i]>1.2)k=1;c[i]*=k;c[i+1]*=k;c[i+2]*=k;}
  return V.toGeo(b);}

/* ---------- 그리는 물건 ---------- */
const B={g:null,vis:false,R:null,s:0,v:0,x:0,z:0,hx:0,hz:1,door:0,want:0,stuck:0},ST={on:false,k:'',t:0,seat:0};
let kids=[],panelT=null,panelC=null,panelS='';
function make(){const g=B.g=new T.Group();g.visible=false;g.rotation.order='YXZ';const o=outer();
  const pm=new T.MeshPhongMaterial({color:0xf6b91c,vertexColors:true,specular:0x55595e,shininess:55}),dm=new T.MeshPhongMaterial({vertexColors:true,specular:0x3a4046,shininess:70});
  B.brake=new T.MeshBasicMaterial({color:0x5a1210});B.amber=new T.MeshBasicMaterial({color:0x6b4210});B.redL=new T.MeshBasicMaterial({color:0x5a1210});
  const ex=B.ex=new T.Group(),a=new T.Mesh(V.toGeo(o.P),pm),d=new T.Mesh(V.toGeo(o.D),dm);a.castShadow=true;ex.add(a,d,new T.Mesh(V.toGeo(o.K),B.brake));
  /* 지붕 네 귀퉁이의 표시등: 다가갈 때 노란불, 문이 열려 있을 때 빨간불(어린이 통학버스처럼) */
  const la=new V.B(),lr=new V.B();for(const s of[1,-1])for(const x of[XF-.36,XB+.1]){const z=s*(HW-.36),z2=s*(HW-.68);la.box(x-.02,x+.1,TOP-.2,TOP-.02,z-.12,z+.12,[1,1,1]);lr.box(x-.02,x+.1,TOP-.2,TOP-.02,z2-.12,z2+.12,[1,1,1]);}ex.add(new T.Mesh(V.toGeo(la),B.amber),new T.Mesh(V.toGeo(lr),B.redL));
  /* 글자: 우리 글씨체로만 쓴다 */
  const tm=t=>new T.MeshLambertMaterial({map:t,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),put=(w,h,t,x,y,z,ry)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),tm(t));m.position.set(-z,y,x);m.rotation.y=ry;ex.add(m);return m;};
  const side=text(1024,150,(c,w,h)=>{c.fillStyle='#23262a';c.font='800 118px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillText('어린이 보호  스쿨버스',w/2,h/2+4);}),fr=text(512,84,(c,w,h)=>{c.fillStyle='#23262a';c.fillRect(0,0,w,h);c.fillStyle='#ffd34d';c.font='800 62px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillText('어린이 보호',w/2,h/2+3);});
  put(3.1,.45,side,-.2,.86,HW+.012,-Math.PI/2);put(3.1,.45,side,-.2,.86,-HW-.012,Math.PI/2);put(1.5,.25,fr,XF-.19,2.8,0,0).rotation.x=-.24;put(1.5,.25,fr,XB-.02,2.74,0,Math.PI);
  /* 접는 문 두 짝 */
  B.leaf=[1,-1].map(d=>{const q=new T.Group(),m=new T.Mesh(leafGeo(d),dm);m.castShadow=true;q.add(m);q.position.set(-(HW-.03),0,d>0?D0+.01:D1-.01);ex.add(q);return q;});
  g.add(ex);
  /* 안 */
  const ig=B.ig=new T.Group();B.im=new T.MeshBasicMaterial({vertexColors:true,fog:false});ig.add(new T.Mesh(inner(),B.im));
  panelC=document.createElement('canvas');panelC.width=640;panelC.height=112;panelT=new T.CanvasTexture(panelC);panelT.colorSpace=T.SRGBColorSpace;const pn=new T.Mesh(new T.PlaneGeometry(1.5,.262),new T.MeshBasicMaterial({map:panelT,fog:false}));pn.position.set(0,2.8,XF-.435);pn.rotation.y=Math.PI;ig.add(pn);
  /* 창유리: 아주 옅은 비침 두 줄 */
  const gt=text(256,128,(c,w,h)=>{const q=c.createLinearGradient(0,0,w,h);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.36,'rgba(255,255,255,.0)');q.addColorStop(.42,'rgba(255,255,255,.5)');q.addColorStop(.5,'rgba(255,255,255,.5)');q.addColorStop(.54,'rgba(255,255,255,0)');q.addColorStop(.6,'rgba(255,255,255,.35)');q.addColorStop(.63,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(0,0,w,h);});
  const gm=new T.MeshBasicMaterial({map:gt,transparent:true,opacity:.13,depthWrite:false,fog:false,side:T.DoubleSide}),gp=[],gu=[],gi=[];for(const s of[1,-1])for(let i=0;i+1<PIL.length;i++){const k=gp.length/3,x0=PIL[i]+.05,x1=PIL[i+1]-.05,z=s*(IW+.01);for(const[x,y,u,v]of[[x0,BELT,0,0],[x1,BELT,1,0],[x1,WT,1,1],[x0,WT,0,1]]){gp.push(-z,y,x);gu.push(u,v);}gi.push(k,k+1,k+2,k,k+2,k+3);}
  {const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(gp,3));q.setAttribute('uv',new T.Float32BufferAttribute(gu,2));q.setIndex(gi);const m=new T.Mesh(q,gm);m.renderOrder=6;ig.add(m);}
  ig.visible=false;g.add(ig);scene.add(g);}
/* 같이 탄 친구들과 기사님(모두 꾸민 캐릭터). 처음 탈 때 한 번만 만든다 */
const KIDS=[['girl',1,1,0],['bear',1,-1,1],['boy',4,-1,0],['frog',0,1,1],['penguin',5,-1,1]];      /* 캐릭터, 몇째 줄, 오른쪽(1)·왼쪽(-1), 통로 쪽 0·창가 1 */
function people(){if(kids.length)return;for(const[id,r,s,w]of KIDS){const a=SchoolAvatars.createSchoolAvatar(T,id,{lite:true,bagType:'none',face:'smile'}),g=new T.Group(),z=s*(w?.9:.45);a.act('sit',true);for(let i=0;i<30;i++)a.update(.1,false);a.root.rotation.y=0;g.add(a.root);g.scale.setScalar(.74);g.position.set(-z,FL+.44+.02,seatX(r)-.12);B.ig.add(g);kids.push(a);}
  const d=SchoolAvatars.createSchoolAvatar(T,'boy',{lite:true,bagType:'none',headAcc:'cap',accColor:0x2f4a6b,shirt:0xdfe6ee,pants:0x33404f}),g=new T.Group();d.act('sit',true);for(let i=0;i<30;i++)d.update(.1,false);g.add(d.root);g.scale.setScalar(.84);g.position.set(.74,FL+.52,2.8);B.ig.add(g);kids.push(d);}
function panel(t){if(t===panelS)return;panelS=t;const c=panelC.getContext('2d'),w=640,h=112;c.fillStyle='#14181d';c.fillRect(0,0,w,h);c.fillStyle='#ffb52e';c.textAlign='center';c.textBaseline='middle';let f=58;do{c.font='800 '+f+'px '+FONT;f-=3;}while(c.measureText(t).width>w-40&&f>20);c.fillText(t,w/2,h/2+3);panelT.needsUpdate=true;}

/* ---------- 버스를 길 위에 놓기 ---------- */
const q0={},q1={},gh=[-3,0,3].map(o=>({o,bus:true,r:true,i:-1,x:0,z:0,hx:0,hz:1,v:0}));
function place(){const R=B.R;pt(R,B.s-2.3,q0);pt(R,B.s+2.2,q1);const l=Math.hypot(q1.x-q0.x,q1.z-q0.z)||1;B.hx=(q1.x-q0.x)/l;B.hz=(q1.z-q0.z)/l;B.x=(q0.x+q1.x)/2;B.z=(q0.z+q1.z)/2;const ya=W.hillAt(q0.x,q0.z),yb=W.hillAt(q1.x,q1.z);B.y=(ya+yb)/2;B.pitch=-Math.atan2(yb-ya,l);B.yaw=Math.atan2(B.hx,B.hz);
  B.g.position.set(B.x,B.y,B.z);B.g.rotation.set(B.pitch,B.yaw,0);B.g.updateMatrixWorld();for(const q of gh){q.x=B.x+B.hx*q.o;q.z=B.z+B.hz*q.o;q.hx=B.hx;q.hz=B.hz;q.v=B.v;}}
const v3=new T.Vector3();
const toW=(x,y,z,o)=>(o||v3).set(-z,y,x).applyMatrix4(B.g.matrixWorld);      /* 버스 자리틀 → 동네 자리 */
function show(v){B.vis=v;B.g.visible=v;if(window.Cars)Cars.guests=v?gh:[];}
function inside(v){B.ex.visible=!v;B.ig.visible=v;if(v)B.im.color.set(window.Gfx&&Gfx.S.time==='sunset'?0xffd9bd:0xffffff);}

/* 지금 낼 수 있는 가장 큰 빠르기: 굽은 길, 정류장, 신호, 횡단보도, 앞차, 사람 */
function plan(stop){const R=B.R,TR=window.Traffic,s=B.s;let v=R.lim[Math.max(0,Math.min(R.n,Math.round(s)))],why='';
  const at=(d,a,tag)=>{const q=d<=.12?0:Math.sqrt(2*a*(d-.05));if(q<v){v=q;why=tag;}};
  if(stop!==undefined)at(stop-s,1.15,'stop');
  for(const k of R.xw){const d=k.s-s,c=k.c;if(d<-9||d>60)continue;const line=d-(c.dep/2+2.2)-HL;if(line<-1.2){if(d>-c.dep/2-HL&&TR.isBusy(c)&&B.v<1.5){v=0;why='ped';}continue;}
    const g=c.grp,toward=k.obey||!g||g.list.length<2||((g.x-c.x)*B.hx+(g.z-c.z)*B.hz)>-2;const busy=TR.isBusy(c);if(busy||(!c.sig&&TR.isWanted(c)&&!(B.push>0))){at(line,2.2,busy?'ped':'want');continue;}
    if(c.sig&&toward){const t=TR.get(c);if(t.v==='R')at(line,2.2,'red');else if(t.v==='Y'&&(line>B.v*B.v/6||line/Math.max(B.v,.5)>t.vr-.2))at(line,2.2,'red');}else if(!c.sig&&d<24&&d>0)v=Math.min(v,5.5);}
  for(const b of R.bp){const d=b-s;if(d>-4&&d<14)v=Math.min(v,3.8);}
  gh[0].claim=null;for(const y of R.yl){const f=y.s-s-HL-5;if(f>14||s-HL-2>y.s)continue;gh[0].claim=y;if(f<-1.5||B.push>0)continue;
    for(const q of window.Cars?Cars.list:[]){if(!q.r)continue;const dx=y.x-q.x,dz=y.z-q.z,d=Math.hypot(dx,dz),to=dx*q.hx+dz*q.hz;if(d<7.5&&(to>-4||q.v<1)||to>0&&d<34&&d-8.5<q.v*q.v/5){at(f,1.6,'yield');break;}}}
  /* 앞차: 버스가 지나갈 길(앞 30m) 위에 있는 차까지의 거리를 잰다. 오래 막히면 천천히 비집고 나간다 */
  if(!(B.push>0))for(const q of window.Cars?Cars.list:[]){if(!q.r)continue;const dx=q.x-B.x,dz=q.z-B.z;if(Math.abs(dx)>36||Math.abs(dz)>36||dx*B.hx+dz*B.hz<0)continue;for(let d=HL+.5;d<32;d+=1.5){pt(R,s+d,q0);const e=Math.hypot(q.x-q0.x,q.z-q0.z),same=q.hx*B.hx+q.hz*B.hz;if(e<(same>.35?2:2.4)){if(same<-.5&&e>1.4)break;at(d-HL-3.4,2.4,'car');break;}}}
  /* 사람: 찻길을 건너는 보행자와 걸어 다니는 주인공 */
  const ped=(x,z,y)=>{const dx=x-B.x,dz=z-B.z,al=dx*B.hx+dz*B.hz;if(al>HL-1&&al<HL+14&&Math.abs(dz*B.hx-dx*B.hz)<HW+1&&Math.abs(y-B.y)<2.5)at(al-HL-1.6,2.6,'ped');};if(window.Life)for(const p of Life.people)if(p.onRoad)ped(p.px,p.pz,p.y);if(!ST.on)ped(A.P.x,A.P.z,A.P.y);
  B.why=why;return Math.max(0,v);}
function drive(dt,stop){const tv=plan(stop),d=tv-B.v;B.v+=d>0?Math.min(d,1.25*dt):Math.max(d,-(tv<.1?5:3.4)*dt);if(B.v<.02&&tv<.02)B.v=0;
  if(B.push>0)B.push-=dt;else if(B.v<.2&&(B.why==='car'||B.why==='yield'||B.why==='want')){B.stuck+=dt;if(B.stuck>14){B.push=5;B.stuck=0;}}else B.stuck=0;
  B.s=Math.min(B.R.n-1,B.s+B.v*dt);B.brake.color.setHex(d<-.3||B.v===0?0xff2a1e:0x5a1210);place();}
function doors(dt){B.door+=Math.max(-dt/.9,Math.min(dt/.9,B.want-B.door));const e=B.door*B.door*(3-2*B.door)*1.42;B.leaf[0].rotation.y=e;B.leaf[1].rotation.y=-e;
  const bl=Math.floor(performance.now()/450)%2;B.redL.color.setHex(B.door>.05&&bl?0xff2a1e:0x5a1210);B.amber.color.setHex(B.door<=.05&&ST.slow&&bl?0xffb020:0x6b4210);}

/* ---------- 화면(단추, 약도, 안내 글) ---------- */
let fadeT=0,sayT=0,mapS=null,mapC=null,mapL=null,hudT=0;
function fade(f){const e=$('fade');e.classList.add('on');clearTimeout(fadeT);ST.fading=true;fadeT=setTimeout(()=>{ST.fading=false;f();requestAnimationFrame(()=>requestAnimationFrame(()=>e.classList.remove('on')));},300);}
function say(t,ms){const e=$('rideSay');e.textContent=t;e.hidden=false;clearTimeout(sayT);sayT=setTimeout(()=>{e.hidden=true;},ms||4800);}
/* 약도: 노선이 다 들어오게 맞춘 지도 한 장을 한 번만 그려 두고, 지나온 길과 버스 자리만 다시 그린다 */
function mapInit(){const R=B.R,c=$('rideCv'),r=c.getBoundingClientRect(),q=Math.min(2,devicePixelRatio||1),w=Math.round(r.width*q),h=Math.round(r.height*q);if(w<20||h<20)return;c.width=w;c.height=h;let a=1e9,b=1e9,d=-1e9,e=-1e9;const i0=Math.max(0,Math.round(R.s0)),i1=Math.round(R.s1+DOOR);for(let i=i0;i<=i1;i++){a=Math.min(a,R.X[i]);d=Math.max(d,R.X[i]);b=Math.min(b,R.Z[i]);e=Math.max(e,R.Z[i]);}
  const pad=30*q,s=Math.min((w-pad*2)/(d-a+20),(h-pad*2)/(e-b+20),.9*q);mapS={s,q,w,h,x:(a+d)/2,z:(b+e)/2,i0,i1};mapC=document.createElement('canvas');mapC.width=w;mapC.height=h;const g=mapC.getContext('2d');A.drawMap(g,w,h,mapS.x,mapS.z,s);
  const X=x=>w/2+(x-mapS.x)*s,Z=z=>h/2+(z-mapS.z)*s;g.lineCap=g.lineJoin='round';for(const[wd,col]of[[9*q,'#fff'],[5.5*q,'#8aa0b8']]){g.strokeStyle=col;g.lineWidth=wd;g.beginPath();for(let i=i0;i<=i1;i+=2)g[i===i0?'moveTo':'lineTo'](X(R.X[i]),Z(R.Z[i]));g.stroke();}
  mapL=document.createElement('canvas');mapL.width=w;mapL.height=h;names(mapL.getContext('2d'),R,X,Z,w,h,s,q,i1);}
function names(g,R,X,Z,w,h,s,q,i1){
  g.lineCap=g.lineJoin='round';
  /* 이름: 양 끝 정류장, 그리고 길 옆의 이름난 곳 몇 군데 */
  const f=12*q,used=[],put=(n,x,z,col,big)=>{g.font='800 '+(big?f*1.08:f*.92)+'px '+FONT;const m=g.measureText(n).width/2;let u=Math.max(m+4*q,Math.min(w-m-4*q,X(x))),v=Z(z);if(v<f||v>h-f*.6||used.some(k=>Math.abs(k[0]-u)<k[2]+m+4*q&&Math.abs(k[1]-v)<f*1.35))return;used.push([u,v,m]);g.textAlign='center';g.textBaseline='middle';g.lineWidth=3.6*q;g.strokeStyle='#fffdf7';g.strokeText(n,u,v);g.fillStyle=col;g.fillText(n,u,v);};
  const dot=(i,col)=>{g.fillStyle=col;g.strokeStyle='#fff';g.lineWidth=2.5*q;g.beginPath();g.arc(X(R.X[i]),Z(R.Z[i]),6.5*q,0,7);g.fill();g.stroke();};dot(Math.round(R.s0+DOOR),'#2f7d4f');dot(i1,'#d9372b');
  put('타는 곳',R.X[Math.round(R.s0+DOOR)],R.Z[Math.round(R.s0+DOOR)]+19*q/s,'#1f6b40',1);put('내리는 곳',R.X[i1],R.Z[i1]+18*q/s,'#b32a20',1);for(const n of R.see||[])if(n.map)put(n.map,n.x,n.z,'#3d4c5c');}
function mapDraw(){if(!mapS)return;const{s,q,w,h,i0,i1}=mapS,R=B.R,c=$('rideCv').getContext('2d'),X=x=>w/2+(x-mapS.x)*s,Z=z=>h/2+(z-mapS.z)*s,b=Math.max(i0,Math.min(i1,Math.round(B.s)));c.drawImage(mapC,0,0);
  c.lineCap=c.lineJoin='round';c.strokeStyle='#f0a818';c.lineWidth=5.5*q;c.beginPath();for(let i=i0;i<=b;i+=2)c[i===i0?'moveTo':'lineTo'](X(R.X[i]),Z(R.Z[i]));c.lineTo(X(B.x),Z(B.z));c.stroke();c.drawImage(mapL,0,0);
  const x=X(B.x),y=Z(B.z);c.save();c.translate(x,y);c.rotate(Math.PI-Math.atan2(B.hx,B.hz));c.fillStyle='#f6b91c';c.strokeStyle='#23262a';c.lineWidth=2*q;c.beginPath();const bw=6*q,bh=10*q;c.roundRect?c.roundRect(-bw,-bh,bw*2,bh*2,3*q):c.rect(-bw,-bh,bw*2,bh*2);c.fill();c.stroke();c.fillStyle='#23262a';c.fillRect(-bw+2*q,-bh+3*q,bw*2-4*q,3.6*q);c.restore();}
function hud(dt){hudT-=dt;if(hudT>0)return;hudT=.12;mapDraw();const R=B.R,l=Math.max(0,R.s1-B.s),t=Math.max(0,Math.min(1,(B.s-R.s0)/(R.s1-R.s0)));$('rideFill').style.transform='scaleX('+t.toFixed(3)+')';
  const m=ST.k==='ride'?(l>30?(l>=1000?(l/1000).toFixed(1)+'km':Math.round(l/10)*10+'m')+' 남았어요':'곧 도착해요'):ST.k==='call'?'버스가 오고 있어요':ST.k==='out'?'도착했어요':'곧 출발해요';if($('rideDist').textContent!==m)$('rideDist').textContent=m;}

/* 창밖 안내: 이름난 곳이 옆 앞쪽에 올 때 어느 쪽 창으로 보이는지 알려 준다(왼쪽·오른쪽은 그 자리에서 셈한다) */
const SEE=[{x:236,z:-1040,go:1,t:()=>'여기는 북쪽 끝이에요. 둥근 길을 한 바퀴 돌아 학교로 가요'},
  {x:297,z:-620,map:'38단지',t:s=>s+'에 38단지 아파트가 보여요'},{x:90,z:-401,map:'파크릭스',t:s=>s+'은 파크릭스예요. 우리 학교 친구들이 많이 살아요'},{x:0,z:0,map:'우리 학교',al:40,t:s=>s+'에 우리 학교가 보여요!'}];
function see(){const R=B.R;for(const p of R.see){if(p.done)continue;const dx=p.x-B.x,dz=p.z-B.z,al=dx*B.hx+dz*B.hz,la=dz*B.hx-dx*B.hz;if(p.go?Math.hypot(dx,dz)<34:(al>0&&al<(p.al||26)&&Math.abs(la)<150)){p.done=true;say(p.t(la>0?'오른쪽':'왼쪽'));return;}}}

/* ---------- 타고 내리는 차례 ----------
   call 버스가 온다 → open 문이 열린다 → walk 걸어가 오른다 → in 통로를 지나 자리에 앉는다 → ride 간다 → stop 문이 열린다 → out 내려서 인도로 → 끝(버스는 떠난다) */
const go=k=>{ST.k=k;ST.t=0;},SEATS=['오른쪽 창가','왼쪽 창가','맨 앞자리','버스 밖에서 보기'];
const EYE=[[seatX(3)+.02,2.1,.56],[seatX(3)+.02,2.1,-.56],[1.95,2.32,.1],null],LOOK=[[-.92,.07],[.92,.07],[-.1,.07],[-.35,.26]];      /* 눈 자리(버스 자리틀)와 처음 보는 쪽(오른쪽이 -) */
const door={},stand={},sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
/* 문 앞 인도의 자리. 버스가 설 자리(s)에서 문 옆으로 d 미터 */
function side(R,s,d,o,along=0){pt(R,s+DOOR-1.5+along,q0);pt(R,s+DOOR+1.5+along,q1);const l=Math.hypot(q1.x-q0.x,q1.z-q0.z)||1,hx=(q1.x-q0.x)/l,hz=(q1.z-q0.z)/l;o.x=(q0.x+q1.x)/2-hz*(HW+d);o.z=(q0.z+q1.z)/2+hx*(HW+d);o.hx=hx;o.hz=hz;o.y=W.hillAt(o.x,o.z);return o;}
function heroAt(x,y,z,yaw,mv,dt){const h=A.hero;A.P.x=x;A.P.z=z;A.P.y=y;A.P.face=yaw;h.position.set(x,y,z);h.rotation.y=yaw;h.scale.setScalar(.82);h.visible=true;const a=A.avatar();if(a)a.update(dt,mv);}
function start(R){if(!build(R)){A.toast('버스 길을 찾지 못했어요');return;}people();for(const o of R.see=SEE.map(o=>({...o})))o.done=false;
  fade(()=>{ST.on=true;ST.slow=true;A.enter();B.R=R;B.s=Math.max(4,R.s0-46);B.v=VMAX;B.door=B.want=0;B.push=B.stuck=0;inside(false);show(true);clear();place();side(R,R.s0,1.9,stand);side(R,R.s0,.05,door);ST.seat=0;hudOn(R);panel(R.to.n+' 방면');go('call');exCam(R.s0,true);});}
/* 버스가 갑자기 나타날 자리 둘레의 다른 차는 화면이 까만 동안 치운다 */
function clear(){if(!window.Cars)return;place();for(const c of Cars.list)if(c.r&&Math.hypot(c.x-B.x,c.z-B.z)<26){c.r=null;c.g.visible=false;c.wait=3;}}
function hudOn(R){document.body.classList.add('ride');$('rideHud').hidden=false;$('rideNo').textContent=R.no;$('rideWay').textContent=R.title;$('rideTo').textContent=R.to.n;$('rideSay').hidden=true;mapS=null;mapInit();hudT=0;}
function hudOff(){document.body.classList.remove('ride');$('rideHud').hidden=true;$('rideSay').hidden=true;}
/* 정류장 장면의 카메라: 인도 쪽 조금 앞에서 버스 문과 캐릭터를 함께 본다 */
const cp=new T.Vector3(),cl=new T.Vector3(),ca={};
function exCam(s,cut,dt){const E=(s===B.R.s1?B.R.to:B.R.from).eye||[4.6,5.2];/* 카메라 자리: 버스 옆면에서 떨어진 거리, 문보다 앞으로 나간 거리(담이 가까운 곳은 좁힌다) */side(B.R,s,E[0],ca,E[1]);const y=W.hillAt(ca.x,ca.z)+1.75;cp.set(ca.x,y,ca.z);side(B.R,s,.6,ca,-1.2);v3.set(ca.x,ca.y+1.15,ca.z);if(ST.k==='call'){const k=.5*(1-sm((B.s-(s-34))/30));v3.x+=(B.x-v3.x)*k;v3.z+=(B.z-v3.z)*k;v3.y+=(B.y+1.4-v3.y)*k;}
  if(cut){cl.copy(v3);cam.position.copy(cp);}else{cl.lerp(v3,Math.min(1,dt*3));cam.position.lerp(cp,Math.min(1,dt*4));}cam.lookAt(cl);}
const e0=new T.Vector3(),e1=new T.Vector3();
function eyeCam(x,y,z){toW(x,y,z,e0);const a=B.yaw+A.C.yaw,p=A.C.pitch;cam.position.copy(e0);e1.set(e0.x+Math.sin(a)*Math.cos(p),e0.y-Math.sin(p)-Math.sin(B.pitch)*Math.cos(A.C.yaw),e0.z+Math.cos(a)*Math.cos(p));cam.lookAt(e1);}
function seat(i,say1){ST.seat=i;A.C.yaw=LOOK[i][0];A.C.pitch=LOOK[i][1];inside(i!==3);if(say1)A.toast(SEATS[i]);}
function rideCam(dt){if(ST.seat===3){const a=B.yaw+A.C.yaw+Math.PI,d=15,p=Math.max(.06,A.C.pitch);cam.position.set(B.x+Math.sin(a)*Math.cos(p)*d,0,B.z+Math.cos(a)*Math.cos(p)*d);cam.position.y=Math.max(W.hillAt(cam.position.x,cam.position.z)+1.2,B.y+1.6+Math.sin(p)*d);cam.lookAt(B.x,B.y+1.7,B.z);}else{const e=EYE[ST.seat],b=Math.sin(performance.now()*.011)*.004*Math.min(1,B.v/6);eyeCam(e[0],e[1]+b,e[2]);}}

function finish(){const R=B.R;ST.on=false;ST.slow=false;hudOff();inside(false);A.leave(stand);A.toast(R.to.n+'에 도착했어요. 걸어서 탐험을 이어 가요!',4200);go('');B.want=0;ST.hold=1.6;}
/* 버스가 움직이면 true(이 프레임의 카메라와 주인공은 버스가 맡는다) */
function update(dt){if(!B.vis)return false;dt=Math.min(dt,.1);ST.t+=dt;const R=B.R,t=ST.t;doors(dt);
  if(!ST.on){/* 손님을 내려 준 버스는 문을 닫고 떠난다 */if(ST.hold>0||B.door>.03){ST.hold-=dt;place();return false;}drive(dt);if(B.s>=R.n-3||Math.hypot(B.x-A.P.x,B.z-A.P.z)>170)show(false);return false;}
  const yaw=Math.atan2(-stand.hz,stand.hx),away=Math.atan2(stand.hz,-stand.hx);      /* 찻길 쪽, 인도 쪽 */
  if(ST.k==='call'){drive(dt,R.s0);heroAt(stand.x,stand.y,stand.z,yaw,false,dt);exCam(R.s0,false,dt);if(B.v===0&&Math.abs(B.s-R.s0)<.6){B.want=1;go('open');}}
  else if(ST.k==='open'){heroAt(stand.x,stand.y,stand.z,yaw,false,dt);exCam(R.s0,false,dt);if(t>1.1)go('walk');}
  else if(ST.k==='walk'){/* 인도에서 문까지 걷고, 계단 셋을 오른다 */const k=Math.min(1,t/1.05),u=Math.max(0,Math.min(1,(t-1.05)/1.1)),x=stand.x+(door.x-stand.x)*k,z=stand.z+(door.z-stand.z)*k;toW(DOOR,FL,HW-1,e0);const st=Math.min(3,Math.floor(u*3.4))/3;heroAt(x+(e0.x-x)*u,stand.y+(e0.y-stand.y)*(u?st:0),z+(e0.z-z)*u,yaw,true,dt);exCam(R.s0,false,dt);if(t>2.1&&!ST.fading)fade(()=>{if(ST.k!=='walk')return;A.hero.visible=false;inside(true);go('in');inCam(0);});}
  else if(ST.k==='in'){inCam(t);if(t>.7)B.want=0;if(t>2.7){seat(0);say('안전띠를 매요. 화면을 밀면 둘러볼 수 있어요');ST.slow=false;go('ride');}}
  else if(ST.k==='ride'){if(t>.9||B.v>0){drive(dt,R.s1);if(B.s>R.s0+12)see();}ST.slow=R.s1-B.s<45;if(ST.slow&&!ST.bell){ST.bell=true;say('이번에 내려요. 버스가 완전히 멈춘 뒤에 일어나요');}panel(R.s1-B.s<120?'이번 정류장 '+R.to.n:R.to.n+' 방면');rideCam(dt);A.P.x=B.x;A.P.z=B.z;A.P.y=B.y;A.P.face=Math.atan2(-B.hx,-B.hz);
    if(B.v===0&&Math.abs(B.s-R.s1)<.6){B.want=1;go('stop');}}
  else if(ST.k==='stop'){rideCam(dt);if(t>1.3&&!ST.fading)fade(()=>{if(ST.k!=='stop')return;inside(false);side(R,R.s1,2.3,stand);side(R,R.s1,.05,door);go('out');heroAt(door.x,stand.y,door.z,0,true,0);exCam(R.s1,true);});}
  else if(ST.k==='out'){const u=Math.min(1,t/1),k=Math.max(0,Math.min(1,(t-1)/1.2));toW(DOOR,FL,HW-1,e0);const st=Math.ceil((1-u)*3)/3,x=e0.x+(door.x-e0.x)*u,z=e0.z+(door.z-e0.z)*u;heroAt(x+(stand.x-x)*k,stand.y+(e0.y-stand.y)*(k?0:st),z+(stand.z-z)*k,away,t<2.2,dt);exCam(R.s1,false,dt);if(t>3)finish();}
  if(ST.on)hud(dt);for(const a of kids)if(B.ig.visible)a.update(dt,false);return ST.on;}
/* 문에서 올라 통로를 지나 자리에 앉기까지의 눈길 */
function inCam(t){const e=EYE[0],k=sm(t/.8),m=sm((t-.6)/1.2),n=sm((t-1.6)/.9),x=DOOR-.25+(1.9-DOOR+.25)*k+(e[0]-1.9)*m,z=.5*(1-k)+e[2]*n,y=FL+1.05+(e[1]-FL-1.05)*k+.12*Math.sin(Math.PI*Math.min(1,m))*(1-n);A.C.yaw=2.65+.25*k-(2.9-LOOK[0][0])*m;A.C.pitch=.1;eyeCam(x,y,z);A.P.x=B.x;A.P.z=B.z;A.P.y=B.y;}

/* 빨리 가기: 기다리는 장면이면 버스를 바로 세우고, 달리는 중이면 내릴 곳 70m 앞으로 간다 */
function skip(){if(!ST.on||ST.fading)return;const R=B.R;if(ST.k==='call')fade(()=>{if(ST.k!=='call')return;B.s=R.s0;B.v=0;clear();exCam(R.s0,true);});
  else if(ST.k==='ride'){if(R.s1-B.s<80)A.toast('곧 도착해요');else fade(()=>{if(ST.k!=='ride')return;B.s=R.s1-70;B.v=6.5;for(const p of R.see)p.done=true;clear();A.P.x=B.x;A.P.z=B.z;A.snap();rideCam(0);});}}
/* 여기서 내리기(휴대전화의 뒤로 가기도 같다): 가까운 인도에 내려 준다 */
function quit(){if(!ST.on)return;const wait=ST.k==='call'||ST.k==='open'||ST.k==='walk';ST.on=false;ST.fading=false;clearTimeout(fadeT);$('fade').classList.remove('on');hudOff();inside(false);if(wait)A.leave(stand);else{side(B.R,B.s,2.3,stand);A.leave(stand,true);}ST.slow=false;go('');B.want=0;ST.hold=0;A.toast(wait?'버스를 보냈어요':'버스에서 내렸어요. 걸어서 탐험을 이어 가요!');}
function hide(){if(B.vis)show(false);if(ST.on){ST.on=false;hudOff();}ST.slow=false;go('');}

/* ---------- 타는 곳 가까이에서 뜨는 단추와 고르는 창 ---------- */
let btnT=0;
function near1(){const P=A.P;for(const R of ROUTES){const w=R.from.w,d=Math.hypot(P.x-w[0],P.z-w[1]);if(d<9&&Math.abs(P.y-W.hillAt(w[0],w[1]))<2.5)return R;}return null;}
function button(dt){btnT-=dt;if(btnT>0)return;btnT=.25;const R=!ST.on&&!(B.vis&&Math.hypot(B.x-A.P.x,B.z-A.P.z)<60)?near1():null,b=$('busBtn');b.hidden=!R;if(R)b.dataset.at=R.from.n;}
function openPanel(){const R0=near1();if(!R0)return;const l=$('busList');l.textContent='';$('busStop').textContent=R0.from.n;for(const R of ROUTES)if(R.from.n===R0.from.n){const d=document.createElement('div');d.className='busRt';const h=document.createElement('b'),p=document.createElement('span'),n=document.createElement('p'),b=document.createElement('button');h.textContent=R.no+' · '+R.way;p.textContent=R.from.n+' → '+R.to.n;n.textContent=R.who;b.type='button';b.textContent='버스 타기';b.onclick=()=>{closePanel();start(R);};d.append(h,p,n,b);l.append(d);}
  $('busPanel').hidden=false;}
function closePanel(){$('busPanel').hidden=true;}
/* 타는 곳 표지: 노란 둥근 판에 버스 그림(게임에서 찾기 쉽게 세운 꾸밈 표지) */
function signs(){const t=text(256,256,(c)=>{c.fillStyle='#f6b91c';c.beginPath();c.arc(128,128,124,0,7);c.fill();c.lineWidth=10;c.strokeStyle='#23262a';c.beginPath();c.arc(128,128,117,0,7);c.stroke();c.fillStyle='#23262a';c.beginPath();c.roundRect?c.roundRect(62,58,132,106,18):c.rect(62,58,132,106);c.fill();c.fillStyle='#fff6d8';c.fillRect(74,72,50,36);c.fillRect(132,72,50,36);c.fillStyle='#f6b91c';c.fillRect(74,130,24,14);c.fillRect(158,130,24,14);c.fillStyle='#23262a';c.beginPath();c.arc(92,166,14,0,7);c.arc(164,166,14,0,7);c.fill();c.font='800 34px '+FONT;c.textAlign='center';c.fillText('스쿨버스',128,214);});
  const m=new T.MeshLambertMaterial({map:t,alphaTest:.5}),pm=new T.MeshLambertMaterial({color:0x7c848b}),dg=new T.CircleGeometry(.36,28),pg=new T.CylinderGeometry(.035,.035,2.5,8),seen=new Set();
  for(const R of ROUTES){if(!build(R))continue;for(const[e,s]of[[R.from,R.s0],[R.to,R.s1]]){if(seen.has(e.n+R.way))continue;seen.add(e.n+R.way);const o=side(R,s,.4,{},3.2),g=new T.Group(),pl=new T.Mesh(pg,pm);pl.position.y=1.25;g.add(pl);const yaw=Math.atan2(o.hx,o.hz);for(const k of[0,Math.PI]){const d=new T.Mesh(dg,m);d.position.set(Math.sin(yaw+k)*.042,2.35,Math.cos(yaw+k)*.042);d.rotation.y=yaw+k;g.add(d);}g.position.set(o.x,o.y,o.z);g.traverse(q=>{if(q.isMesh)q.castShadow=true;});scene.add(g);}}}
function init(sc,w,api){scene=sc;W=w;A=api;cam=api.cam;try{make();signs();ready=true;}catch(e){console.error(e);return;}
  $('busBtn').onclick=openPanel;$('busClose').onclick=closePanel;$('busPanel').onclick=e=>{if(e.target===$('busPanel'))closePanel();};$('rideSkip').onclick=skip;$('rideOff').onclick=quit;addEventListener('resize',()=>{if(ST.on){mapInit();hudT=0;}});}
return{init,update:dt=>ready&&update(dt),button:dt=>{if(ready)button(dt);},start,skip,quit,hide,closePanel,build,ROUTES,nextSeat(){if(ST.k==='ride')seat((ST.seat+1)%4,true);},get on(){return ST.on;},get state(){return ST.k;},B,ST,
  note:'버스 모양·빠르기·신호 시간은 수업용으로 꾸민 것이다'};
})();
