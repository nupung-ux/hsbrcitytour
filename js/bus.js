/* 버스 타기(41판 스쿨버스, 42판 시내버스 205번, 44판 208번과 동탄2순환(D)). 선생님 말씀: "버스 정류장에서 버스타기를 하면 버스타는 모습이 나오고 안에서 바깥 풍경이 보이고 한쪽에는 약도에 버스가 이동하는 동선이 보이고"
   - 자리: 선생님이 주신 학교 안내장과 답을 보고 정했다. 안내장의 출발 시각·학년별 시간표·연락처는 누구나 보는 사이트라서 넣지 않는다.
   - 길: 지도 자료의 찻길(World.roads)을 이어서 그때그때 찾는다. 노선(ROUTES)에는 거쳐 갈 자리만 적는다.
   - 신호·횡단보도·앞차는 다른 차와 똑같이 지킨다(js/traffic.js, js/cars.js). 다른 차와 보행자에게는 Cars.guests 로 버스가 있다고 알린다.
   - 205번: 선생님이 주신 노선 지도 화면을 눈으로 보고 정류장 차례와 지나는 길을 맞췄다. 우리 지도 안(파크릭스~호반써밋포레.창의고)만 다닌다. 시각은 넣지 않는다.
   - 208번, 동탄2순환(D): 44판에서는 웹에서 찾은 글만 보고 어림했다. 45판에서 선생님이 주신 노선 지도 화면 두 장을 눈으로 보고 서는 곳과 지나는 길을 맞췄다(docs/v45-school-gate.md). 우리 지도 안(힐스테이트동탄까지)만 다닌다. 시각은 넣지 않는다.
   - 버스 모양(색·크기·좌석)과 빠르기(시속 30km)는 꾸민 것이다. 실제 차와 운행 정보가 아니다.
   버스 자리틀: x 앞(+), y 위, z 오른쪽(문 쪽). 그릴 때는 앞이 +z 가 되게 돌린다(js/vehicles.js 와 같다) */
window.Bus=(function(){
'use strict';
const T=THREE,$=i=>document.getElementById(i),HL=4.6,HW=1.22,DOOR=3.45,FL=.9,VMAX=8.3;
let W,scene,cam,A,ready=false;      /* A: main.js 가 건네는 것(P, C, hero, avatar, toast, go, drawMap …) */

/* ---------- 노선. st: 서는 곳(n 이름, s 짧은 이름, w 기다리는 인도, v 그 자리에 가까운 via 의 번호, eye 카메라 자리), via: 버스가 차례로 지날 자리,
   yield: 끼어들 때 양보받는 자리, see: 창밖 안내(SEE 의 열쇠), jump: 지도의 바로 가기 단추(서는 곳 번호, 글, 바라볼 쪽),
   turn: 왼쪽 돌기와 큰길 가로지르기를 양보 자리로 저절로 더한다(시내버스는 늘 더한다), num: 버스 앞뒤 글과 표지에 적는 번호 ---------- */
const ROUTES=[
  /* 43판: 노선 1 등교·하교와 노선 2 하교. 도는 곳은 학교 안내장과 선생님 말씀대로 했고(등교 노선 1 은 3840동과 3822동 사이 둥근 길에서, 하교 노선 2 는 "아파트 끝에 가서 돌아"),
     출발 시각과 시간표는 넣지 않는다.
     43.1판: "아파트 끝"은 파크릭스 끝이다(선생님 말씀 "파크릭스에서 도는데"). 노선 2 하교는 학교에서 북쪽으로 곧장 올라가 3826동 앞에 내려 주고 북쪽 둥근 길에서 돈다.
     버스가 북쪽을 보고 서야 하므로 타는 자리를 엘리베이터 쪽 횡단보도 건너편 인도로 했다(어림). also: 이 자리에서도 고를 수 있다, sg: 노란 표지를 문에서 앞으로 얼마나 띄울지(횡단보도 끝을 막지 않게), tip: 고르는 창에 덧붙이는 말 */
  {id:'s1in',kind:'school',no:'노선 1',way:'등교',title:'파크아너스에서 학교로',who:'실제로는 파크아너스 친구들이 타요. 여기서는 누구나 탈 수 있어요.',turn:1,
    st:[{n:'동탄파크아너스',v:1,w:[574.6,637]},{n:'화성바른초등학교',v:5,w:[61.6,37.2],eye:[3.2,3.2]}],
    via:[[433,526],[574,632],[601,664],[433,526],[215,-740],[66,46],[-20,190]],see:['ha','sch','px','38','rn'],jump:[0,'스쿨버스 타는 곳(파크아너스)',1.1]},
  {id:'s2in',kind:'school',no:'노선 2',way:'등교',title:'파크릭스에서 학교로',who:'실제로는 파크릭스 51-1·51-2블록 친구들이 타요. 여기서는 누구나 탈 수 있어요.',
    st:[{n:'동탄파크릭스',v:1,w:[260.7,-964.8]},{n:'화성바른초등학교',v:3,w:[61.6,37.2],eye:[3.2,3.2]}],
    via:[[209,-700],[261,-956],[243.7,-1044.7],[66,46],[-20,190]],yield:[[226.4,-1055.9]],see:['n','38','px','sch'],jump:[0,'스쿨버스 타는 곳(파크릭스)',2.2]},
  {id:'s1out',kind:'school',no:'노선 1',way:'하교',title:'학교에서 파크아너스로',who:'실제로는 파크아너스 친구들이 타요. 여기서는 누구나 탈 수 있어요.',turn:1,
    st:[{n:'화성바른초등학교',v:1,w:[61.6,37.2],eye:[3.2,3.2]},{n:'동탄파크아너스',v:4,w:[596,637]}],
    via:[[128,-49],[66,46],[433,526],[601,664],[594,641],[433,526]],see:['ha','ring'],jump:[0,'스쿨버스 타는 곳(학교)',0]},
  {id:'s2out',kind:'school',no:'노선 2',way:'하교',title:'학교에서 파크릭스로',who:'실제로는 파크릭스 51-1·51-2블록 친구들이 타요. 여기서는 누구나 탈 수 있어요.',
    st:[{n:'화성바른초등학교',v:1,w:[66.8,56.8],also:[61.6,37.2],sg:2.2,eye:[3.2,3.2],tip:'학교 앞 횡단보도 건너편에서 타요. '},{n:'동탄파크릭스',v:2,w:[260.7,-964.8]}],
    via:[[2,167],[66,46],[261,-956],[243.7,-1044.7],[209,-700]],yield:[[226.4,-1055.9]],see:['px','38'],end:'동탄파크릭스에 도착했어요. 버스는 앞쪽 둥근 길을 돌아 학교로 돌아가요.'},
  {id:'c205w',kind:'city',no:'205번',num:'205',way:'창의고 방면',title:'파크릭스 → 창의고',sign:'창의고·병점역',
    st:[{n:'동탄파크릭스',v:3,w:[242,-963.9]},{n:'행복주택',v:4,w:[190.6,-534.1]},{n:'55단지',v:5,w:[141.3,-187.3]},{n:'동탄9동행정복지센터',s:'행정복지센터',v:6,w:[-132.6,207.6]},{n:'동탄숨마데시앙',s:'숨마데시앙',v:7,w:[-450,42.5]},{n:'동탄아테라파밀리에',s:'아테라',v:8,w:[-557.6,-158]},{n:'현민초등학교',s:'현민초',v:9,w:[-930,62.3]},{n:'신리입구',v:11,w:[-1311.5,147]},{n:'호반써밋포레·창의고',s:'창의고',v:13,w:[-1721.4,269.8]}],
    via:[[209,-700],[261,-956],[243.7,-1044.7],[250,-960],[194,-534],[144,-173],[-133,208],[-455,45],[-558,-152],[-937,77],[-1268,1],[-1297,114],[-1330,244],[-1720,272],[-2210,298]],yield:[[226.4,-1055.9]],
    see:['px','38','sch','daol','fly','mok','wang','river'],jump:[3,'시내버스 타는 곳(행정복지센터)',0],end:'205번은 여기서 동탄역과 병점역 쪽으로 더 가요. 우리 지도는 여기까지예요!'},
  {id:'c205e',kind:'city',no:'205번',num:'205',way:'동탄파크릭스 방면',title:'창의고 → 파크릭스',sign:'동탄파크릭스',
    st:[{n:'호반써밋포레·창의고',s:'창의고',v:1,w:[-1742.8,284]},{n:'신리입구',v:3,w:[-1296.9,137]},{n:'현민초등학교',s:'현민초',v:5,w:[-959.2,93.1]},{n:'동탄아테라파밀리에',s:'아테라',v:6,w:[-635.3,-160.3]},{n:'동탄숨마데시앙',s:'숨마데시앙',v:7,w:[-469.5,87]},{n:'동탄9동행정복지센터',s:'행정복지센터',v:8,w:[-109.7,239.8]},{n:'55단지',v:9,w:[156.6,-137.8]},{n:'행복주택',v:10,w:[221.4,-582.7]},{n:'동탄파크릭스',v:11,w:[264.2,-962.4]}],
    via:[[-2210,298],[-1743,276],[-1330,244],[-1297,114],[-1268,1],[-959,86],[-635,-166],[-462,87],[-112,232],[150,-138],[216,-583],[252,-958],[243.7,-1044.7],[209,-700]],yield:[[226.4,-1055.9]],
    see:['river','wang','mok','fly','daol','sch','px','38'],end:'205번의 끝 정류장이에요. 걸어서 탐험을 이어 가요!'},
  /* 44판, 45판: 208번과 동탄2순환(D). 208번은 파크아너스에서 앞쪽 둥근 길을 한 바퀴 돌아 나온다. 동탄2순환(D)은 두 방향 모두 파크릭스로 올라갔다가 돌아 내려온다(55단지와 행복주택에 두 번 선다. 노선 화면의 갈림길에서 두 방향의 선이 다 꺾인다).
     현민초등학교는 노선 화면에 동탄역 방향 정류장만 있어서 반대 방향은 서지 않고 지나간다 */
  {id:'c208w',kind:'city',no:'208번',num:'208',way:'동탄역 방면',title:'파크아너스 → 힐스테이트동탄',sign:'동탄역',
    st:[{n:'동탄파크아너스',s:'파크아너스',v:1,w:[574.6,637]},{n:'동탄9동행정복지센터',s:'행정복지센터',v:4,w:[-132.6,207.6]},{n:'동탄숨마데시앙',s:'숨마데시앙',v:5,w:[-450,42.5]},{n:'동탄아테라파밀리에',s:'아테라',v:6,w:[-557.6,-158]},{n:'현민초등학교',s:'현민초',v:7,w:[-930,62.3]},{n:'호반5차.르파비스',s:'호반5차',v:8,w:[-1401,-53.3]},{n:'힐스테이트동탄',v:9,w:[-1642.5,-109.8]}],
    via:[[433,526],[574,632],[601,664],[433,526],[-133,208],[-455,45],[-558,-152],[-937,77],[-1425,-51],[-1794,-133],[-1932,-156]],
    see:['ring2','daol','fly','mok2'],jump:[0,'시내버스 타는 곳(파크아너스)',1.1],end:'208번은 여기서 동탄역 쪽으로 더 가요. 우리 지도는 여기까지예요!'},
  {id:'c208e',kind:'city',no:'208번',num:'208',way:'파크아너스 방면',title:'힐스테이트동탄 → 파크아너스',sign:'파크아너스',
    st:[{n:'힐스테이트동탄',v:1,w:[-1663.3,-82.2]},{n:'호반5차.르파비스',s:'호반5차',v:2,w:[-1385.6,-19.6]},{n:'동탄아테라파밀리에',s:'아테라',v:3,w:[-635.3,-160.3]},{n:'동탄숨마데시앙',s:'숨마데시앙',v:4,w:[-469.5,87]},{n:'동탄9동행정복지센터',s:'행정복지센터',v:5,w:[-109.7,239.8]},{n:'동탄파크아너스',s:'파크아너스',v:6,w:[574.6,637]}],
    via:[[-1820,-125],[-1591,-74],[-1385,-23],[-635,-166],[-462,87],[-112,232],[574,632],[601,664],[433,526]],
    see:['srp','mok2','fly','daol','ha'],end:'208번의 끝 정류장이에요. 걸어서 탐험을 이어 가요!'},
  {id:'d2n',kind:'city',no:'동탄2순환(D)',num:'동탄2순환(D)',way:'동탄역 방면',title:'쎈트럴써밋 → 힐스테이트동탄',sign:'동탄역',
    st:[{n:'쎈트럴써밋',v:1,w:[-1583.4,932.1]},{n:'신동포레경기.디에트르포레',s:'신동포레',v:2,w:[-1183.6,920.5]},{n:'호반써밋동탄',s:'호반써밋',v:3,w:[-490.1,1015.1]},{n:'금강펜테리움.힐스테이트',s:'금강펜테리움',v:4,w:[-89,890.1]},{n:'제일풍경채.행복주택40단지',s:'40단지',v:5,w:[212.1,603.8]},{n:'55단지',v:6,w:[156.6,-137.8]},{n:'행복주택',v:7,w:[221.4,-582.7]},{n:'동탄파크릭스',s:'파크릭스',v:8,w:[264.2,-962.4]},{n:'행복주택',v:11,w:[190.6,-534.1]},{n:'55단지',v:12,w:[141.3,-187.3]},{n:'동탄9동행정복지센터',s:'행정복지센터',v:13,w:[-132.6,207.6]},{n:'동탄숨마데시앙',s:'숨마데시앙',v:14,w:[-450,42.5]},{n:'동탄아테라파밀리에',s:'아테라',v:15,w:[-557.6,-158]},{n:'현민초등학교',s:'현민초',v:16,w:[-930,62.3]},{n:'호반5차.르파비스',s:'호반5차',v:17,w:[-1401,-53.3]},{n:'힐스테이트동탄',v:18,w:[-1642.5,-109.8]}],
    via:[[-1692,884],[-1592,916],[-1184,910],[-434,993],[-30.5,854.1],[205,602],[153,-138],[216,-583],[261,-956],[243.7,-1044.7],[209,-700],[194,-534],[147,-187],[-133,208],[-455,45],[-558,-152],[-937,77],[-1425,-51],[-1794,-133],[-1932,-156]],yield:[[226.4,-1055.9]],
    see:['sd','dc','lh40','sch','px','38','n2','daol','fly','mok2'],end:'동탄2순환(D)은 여기서 동탄역 쪽으로 더 가요. 우리 지도는 여기까지예요!'},
  {id:'d2s',kind:'city',no:'동탄2순환(D)',num:'동탄2순환(D)',way:'쎈트럴써밋 방면',title:'힐스테이트동탄 → 쎈트럴써밋',sign:'쎈트럴써밋',
    st:[{n:'힐스테이트동탄',v:1,w:[-1663.3,-82.2]},{n:'호반5차.르파비스',s:'호반5차',v:2,w:[-1385.6,-19.6]},{n:'동탄아테라파밀리에',s:'아테라',v:3,w:[-635.3,-160.3]},{n:'동탄숨마데시앙',s:'숨마데시앙',v:4,w:[-469.5,87]},{n:'동탄9동행정복지센터',s:'행정복지센터',v:5,w:[-109.7,239.8]},{n:'55단지',v:6,w:[156.6,-137.8]},{n:'행복주택',v:7,w:[221.4,-582.7]},{n:'동탄파크릭스',s:'파크릭스',v:8,w:[264.2,-962.4]},{n:'행복주택',v:11,w:[190.6,-534.1]},{n:'55단지',v:12,w:[141.3,-187.3]},{n:'제일풍경채.행복주택40단지',s:'40단지',v:13,w:[193.7,539.7]},{n:'금강펜테리움.힐스테이트',s:'금강펜테리움',v:14,w:[-113.6,857.8]},{n:'호반써밋동탄',s:'호반써밋',v:15,w:[-529.7,983.4]},{n:'신동포레경기.디에트르포레',s:'신동포레',v:16,w:[-1170.3,878.2]},{n:'쎈트럴써밋',v:17,w:[-1583.7,888.9]}],
    via:[[-1820,-125],[-1591,-74],[-1385,-23],[-635,-166],[-462,87],[-112,232],[153,-138],[216,-583],[261,-956],[243.7,-1044.7],[209,-700],[194,-534],[147,-187],[206,536],[-111,865],[-602,1011],[-1171,889],[-1595,899],[-1669,884]],yield:[[226.4,-1055.9]],
    see:['mok2','fly','daol','sch','px','38','n2','lh40','dc','sd'],end:'동탄2순환(D)의 끝 정류장이에요. 걸어서 탐험을 이어 가요!'}];
for(const R of ROUTES){R.from=R.st[0];R.to=R.st[R.st.length-1];}
const city=R=>R.kind==='city';

/* ---------- 찻길 잇기: 1.6m 안의 끝점은 같은 점으로 본다(js/cars.js 와 같은 기준) ---------- */
let NET=null;
function net(){if(NET)return NET;const P=[],cell=new Map(),G=[],id=(x,z)=>{const i=Math.floor(x/2),j=Math.floor(z/2);for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const k of cell.get((i+a)+','+(j+c))||[])if(Math.hypot(P[k][0]-x,P[k][1]-z)<1.6)return k;P.push([x,z]);const q=i+','+j;(cell.get(q)||cell.set(q,[]).get(q)).push(P.length-1);return P.length-1;};
  /* 다른 길의 옆구리에 끝이 닿는 길(북쪽 회차 자리처럼)도 이어지게, 그 자리에서 길을 나눈다 */
  const RD=W.roads.filter(r=>r.k>=1&&r.k<=3&&r.p.length>=4),EP=new Map();for(const r of RD)for(let i=0;i<r.p.length;i+=2){if(i&&i<r.p.length-2&&r.br)continue;/* 다리는 끝에서만 이어진다 */const k=Math.floor(r.p[i]/20)+','+Math.floor(r.p[i+1]/20);(EP.get(k)||EP.set(k,[]).get(k)).push([r.p[i],r.p[i+1]]);}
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
/* 44판: 노선이 열로 늘어 여는 시간이 길어지지 않게, 처음에는 길과 서는 자리(line)만 셈하고 빠르기·건널목·양보 자리는 그 버스를 처음 부를 때 셈한다 */
function build(R){return line(R)&&(R.lim?R:rules(R));}
function line(R){if(R.X)return R;const{P}=net(),cx=[],cz=[],of=[],wd=[],mark=[];let k=near(...R.via[0]),rest=0;
  for(let v=1;v<R.via.length;v++){const t=near(...R.via[v]),L=leg(k,t);if(!L){console.warn('버스 길이 이어지지 않아요',R.id,v);return null;}
    for(const[a,b,e]of L){const[x0,z0]=P[a],[x1,z1]=P[b],l=Math.hypot(x1-x0,z1-z0);let s=rest;for(;s<l;s+=1){cx.push(x0+(x1-x0)*s/l);cz.push(z0+(z1-z0)*s/l);of.push(e.off);wd.push(e.w);}rest=s-l;}
    mark[v]=cx.length-1;k=t;}
  const n=cx.length,avg=(a,m)=>{const o=new Float64Array(n);let s=0,c=0;const q=Float64Array.from(a);for(let i=-m;i<n;i++){if(i+m<n){s+=q[i+m];c++;}if(i-m-1>=0){s-=q[i-m-1];c--;}if(i>=0)o[i]=s/c;}return o;};
  /* 기다리는 자리와 나란한 곳에 문이 오게 선다. 정류장 앞뒤에서는 인도 쪽으로 바짝 붙는다 */
  const lf=(A,C,i,w,n)=>{const a=Math.max(0,i-2),b=Math.min(n-1,i+2);/* 44판: 갔던 길로 되돌아 나오는 곳(파크아너스)에서는 인도가 오른쪽에 오는 쪽에 선다 */return(w[1]-C[i])*(A[b]-A[a])-(w[0]-A[i])*(C[b]-C[a])<0?6:0;};
  const at0=(w,m)=>{let b=0,bd=1e9;for(let i=Math.max(0,m-110);i<Math.min(n,m+110);i++){const d=Math.hypot(cx[i]-w[0],cz[i]-w[1]);if(d<bd+6&&d+lf(cx,cz,i,w,n)<bd){bd=d+lf(cx,cz,i,w,n);b=i;}}return b;};
  const I0=R.st.map(k=>at0(k.w,mark[k.v])),sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  for(const c of I0)for(let i=Math.max(0,c-34);i<Math.min(n,c+35);i++){const d=Math.abs(i-c),q=1-sm((d-13)/20);if(q>0)of[i]+=(wd[i]/2-HW-.45-of[i])*q;}
  let X=new Float64Array(n),Z=new Float64Array(n);const o=avg(avg(of,6),4),sx=avg(cx,3),sz=avg(cz,3);
  for(let i=0;i<n;i++){const a=Math.max(0,i-2),b=Math.min(n-1,i+2),dx=sx[b]-sx[a],dz=sz[b]-sz[a],l=Math.hypot(dx,dz)||1;X[i]=cx[i]-dz/l*o[i];Z[i]=cz[i]+dx/l*o[i];}
  X=avg(avg(X,4),3);Z=avg(avg(Z,4),3);
  /* 45판: 오른쪽으로 급하게 꺾는 모퉁이는 둥글게 돈다. 전에는 거의 직각으로 돌아서 버스 코가 마주 오는 차로까지 넘어갔다(3길 어귀에 서 있던 차를 스쳤다).
     네 모서리가 찻길 밖으로 나가는 일이 전보다 늘지 않는 가장 큰 모퉁이를 고른다 */
  {const hd=(a,b)=>Math.atan2(X[b]-X[a],Z[b]-Z[a]),tn=i=>{const d=hd(i+1,i+5)-hd(i-5,i-1);return Math.atan2(Math.sin(d),Math.cos(d));},
    out=(P,Q)=>{let c=0;for(let i=1;i<P.length-1;i++){let hx=P[i+1]-P[i-1],hz=Q[i+1]-Q[i-1];const l=Math.hypot(hx,hz)||1;hx/=l;hz/=l;for(const f of[HL,-HL])for(const r of[HW,-HW])if(!W.carRoad(P[i]+hx*f-hz*r,Q[i]+hz*f+hx*r))c++;}return c;};
    for(let i=16;i<n-16;i++){if(tn(i)>-.9)continue;let b=i,e=i;for(;e<n-16&&tn(e)<-.8;e++)if(tn(e)<tn(b))b=e;i=e+8;const o0=out(X.slice(b-14,b+15),Z.slice(b-14,b+15));
      for(const a of[9,8,7,6,5]){const p=b-a,q=b+a,ux=X[p]-X[p-3],uz=Z[p]-Z[p-3],vx=X[q+3]-X[q],vz=Z[q+3]-Z[q],k=ux*vz-uz*vx;if(Math.abs(k)<.5)continue;const wx=X[q]-X[p],wz=Z[q]-Z[p],t=(wx*vz-wz*vx)/k,r=(wx*uz-wz*ux)/k;if(t<0||r>0)continue;
        const cx2=X[p]+ux*t,cz2=Z[p]+uz*t,A=X.slice(b-14,b+15),C=Z.slice(b-14,b+15);for(let j=0;j<=2*a;j++){const f=j/(2*a),g=1-f;A[14-a+j]=g*g*X[p]+2*f*g*cx2+f*f*X[q];C[14-a+j]=g*g*Z[p]+2*f*g*cz2+f*f*Z[q];}
        const o1=out(A,C);if(o1>o0)continue;(R.rd=R.rd||[]).push([Math.round(X[b]),Math.round(Z[b]),a,o0,o1]);X.set(A,b-14);Z.set(C,b-14);break;}}}
  /* 다시 1m 간격으로 고르게 */
  const cum=[0];for(let i=1;i<n;i++)cum.push(cum[i-1]+Math.hypot(X[i]-X[i-1],Z[i]-Z[i-1]));const m=Math.floor(cum[n-1]),X2=new Float64Array(m+1),Z2=new Float64Array(m+1);for(let s=0,i=0;s<=m;s++){while(i<n-2&&cum[i+1]<s)i++;const t=(s-cum[i])/((cum[i+1]-cum[i])||1);X2[s]=X[i]+(X[i+1]-X[i])*t;Z2[s]=Z[i]+(Z[i+1]-Z[i])*t;}
  R.X=X2;R.Z=Z2;R.n=m;
  const pj=(w,g)=>{let b=0,bd=1e9;for(let s=Math.max(0,g-90);s<=Math.min(m,g+90);s++){const d=Math.hypot(X2[s]-w[0],Z2[s]-w[1])+lf(X2,Z2,s,w,m+1);if(d<bd){bd=d;b=s;}}return b;};
  R.st.forEach((k,j)=>{k.at=pj(k.w,Math.round(cum[I0[j]]))-DOOR;});R.s0=R.from.at;R.s1=R.to.at;return R;}
function rules(R){const X2=R.X,Z2=R.Z,m=R.n;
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
  /* 44판: 건너편까지 먼 큰 네거리에서는, 들어가는 건널목마다 나가는 쪽 건널목(out)을 적어 둔다 */
  R.xw.forEach((k,i)=>{if(k.c.sig)k.out=R.xw.slice(i+1).find(j=>j.c.sig&&j.c.grp===k.c.grp&&j.c.cls===k.c.cls&&!j.obey&&j.s-k.s>30&&j.s-k.s<90);});
  /* 양보 자리(ROUTES 의 yield): 옆에서 큰 줄기로 끼어드는 곳. 차들이 멈춰 준 뒤에 나간다 */
  R.yl=(R.yield||[]).map(p=>({s:q(p[0],p[1]),x:p[0],z:p[1]}));R.bp=[];
  /* 42판: 시내버스가 왼쪽으로 도는 곳은 모두 양보 자리로 둔다(마주 오는 차, 안쪽 차로로 곧장 가는 차와 부딪치지 않게). a: 신호나 사람을 기다리는 동안에는 자리를 맡지 않는다 */
  /* 44판: 오른쪽으로 돌아 큰길에 들어설 때. 큰길 차에게 신호가 없는 곳(앞뒤 45m 안에 큰길을 건너는 신호 건널목이 없는 곳)에서는 뒤에서 오는 큰길 차가 지나간 다음에 들어간다(전에는 시속 44km로 오던 차 앞으로 그대로 돌았다).
     hx, hz: 큰길 차가 가는 쪽(이쪽으로 가는 차에게만 양보하고, 설 수 있는 차는 버스를 기다려 준다). l: 횡단보도 위에 서지 않게 정지선으로 당긴 자리 */
  {const dr=s=>{const d=h(s+11)-h(s-11);return Math.atan2(Math.sin(d),Math.cos(d));};
    for(let s=20;s<m-20;s++){if(dr(s)>-.9)continue;let b=s,e=s;for(;e<m-20&&dr(e)<-.7;e++)if(dr(e)<dr(b))b=e;s=e+10;const c=Math.min(m-3,b+7),nh=h(Math.min(m-3,b+13)),hx=Math.sin(nh),hz=Math.cos(nh),x=X2[c],z=Z2[c];
      const main=W.roads.some(r=>{if(!(r.k>=1&&r.k<=3))return false;let up=0;for(let i=0;i+3<r.p.length;i+=2){const ax=r.p[i],az=r.p[i+1],ux=r.p[i+2]-ax,uz=r.p[i+3]-az,l=Math.hypot(ux,uz)||1,dt=(ux*hx+uz*hz)/l;if(r.one?dt<.8:Math.abs(dt)<.8)continue;for(const d of[14,26]){const px=x-hx*d-ax,pz=z-hz*d-az,t=(px*ux+pz*uz)/l;if(t>-1&&t<l+1&&Math.abs(px*uz-pz*ux)/l<r.w/2+2.5)up|=d<20?1:2;}}return up===3;});
      if(!main||W.CW.some(q=>{const dx=q.x-x,dz=q.z-z,al=dx*hx+dz*hz;return q.sig&&Math.abs(al)<45&&Math.abs(dx*hz-dz*hx)<8&&Math.abs(q.ux*hx+q.uz*hz)>.75;})||R.yl.some(y=>Math.abs(y.s-b)<12))continue;
      let f=b-3;for(const k of R.xw)if(k.s+k.c.dep/2>f-2*HL&&k.s-k.c.dep/2-1<f)f=Math.min(f,k.s-k.c.dep/2-2.2);R.yl.push({s:b+7,l:f+5,x,z,hx,hz,a:1});}}
  if(city(R)||R.turn){/* 둘레 20m 에서 만나는 찻길이 셋 이상이면 갈림길, 둘이면 그냥 굽은 길 */const arms=(x,z)=>{let n=0,p=W.carRoad(x+20,z);for(let i=1;i<=72;i++){const a=i/72*6.2832,c=W.carRoad(x+Math.cos(a)*20,z+Math.sin(a)*20);if(c&&!p)n++;p=c;}return n;};const dh=s=>{const d=h(s+11)-h(s-11);return Math.atan2(Math.sin(d),Math.cos(d));};for(let s=20;s<m-20;s++){if(dh(s)<.9)continue;let b=s,e=s;for(;e<m-20&&dh(e)>.7;e++)if(dh(e)>dh(b))b=e;if(arms(X2[b],Z2[b])>2)R.yl.push({s:b+2,x:X2[b+2],z:Z2[b+2],a:1});s=e+10;}
    /* 신호 없이 다른 길의 차로를 가로지르는 자리(나뉜 큰길의 앞쪽 차로)도 양보 자리다 */
    for(const r of W.roads){if(!r.one||r.k<1||r.k>2||r.br)continue;for(let i=0;i+3<r.p.length;i+=2){const ax=r.p[i],az=r.p[i+1],bx=r.p[i+2],bz=r.p[i+3],l=Math.hypot(bx-ax,bz-az)||1,ux=(bx-ax)/l,uz=(bz-az)/l;if(l<1)continue;
      for(let s=30;s<m-30;s++){const e0=(X2[s]-ax)*uz-(Z2[s]-az)*ux,e1=(X2[s+1]-ax)*uz-(Z2[s+1]-az)*ux;if(e0*e1>0||e0===e1)continue;const t=(X2[s]-ax)*ux+(Z2[s]-az)*uz;if(t<0||t>l||Math.abs(Math.sin(h(s))*ux+Math.cos(h(s))*uz)>.6||W.CW.some(c=>c.sig&&Math.hypot(c.x-X2[s],c.z-Z2[s])<34&&R.xw.some(k=>k.c===c&&k.s<s)))continue;if(!R.yl.some(y=>Math.abs(y.s-s)<9))R.yl.push({s,x:X2[s],z:Z2[s],a:1});}}}
    /* 가까이 붙은 양보 자리는 첫 자리 앞에서 한꺼번에 살핀다(차로를 막고 서지 않게). l: 기다리는 선의 기준 */
    R.yl.sort((a,b)=>a.s-b.s);R.yl.forEach((y,i)=>{const p=R.yl[i-1];if(y.a){const l=y.l||y.s;y.l=p&&p.a&&y.s-p.s<32?Math.min(p.l,l):l;}});}
  for(const b of W.D.bumps||[]){const s=q(b[0]/10,b[1]/10);if(Math.hypot(X2[s]-b[0]/10,Z2[s]-b[1]/10)<6)R.bp.push(s);}
  return R;}
function pt(R,s,o){s=Math.max(0,Math.min(R.n-.001,s));const i=Math.floor(s),t=s-i;o.x=R.X[i]+(R.X[i+1]-R.X[i])*t;o.z=R.Z[i]+(R.Z[i+1]-R.Z[i])*t;return o;}

/* ---------- 버스 겉모습. 학교 버스는 앞문 하나, 시내버스는 앞문(타는 문)과 가운데 문(내리는 문) ---------- */
const V=window.Vehicles,H=V.hex,PL=V.PAL,XF=HL,XB=-HL,Y0=.5,BELT=1.62,WT=2.68,EAVE=2.94,TOP=3.14,D0=DOOR-.5,D1=DOOR+.5;
const FONT='"Town Sans","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
/* 창틀 기둥 자리(왼쪽·오른쪽이 같다. 오른쪽 앞은 문) */
const PIL=[];for(let x=XB+.32;x<D0-.3;x+=1.6)PIL.push(x);PIL.push(D0-.06);
const gc=y=>{const t=Math.max(0,Math.min(1,(y-BELT)/(WT-BELT)));return[0,1,2].map(i=>PL.G0[i]+(PL.G1[i]-PL.G0[i])*t);};
function text(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
const E0=-1.55,E1=-.55,ROW=.8,R0=2.02,NR=8,IW=HW-.08,seatX=i=>R0-i*ROW;
const KIND={
  school:{paint:0xf6b91c,body:[1,1,1],roof:[1,1,1],doors:[[D0,D1]],alight:DOOR,seat:'#6f9fae',seat2:'#5f8f9e',head:'#dcb158',
    seats:(()=>{const o=[];for(let i=0;i<NR;i++)for(const s of[1,-1]){if(s<0&&i===0)continue;const w=(IW-.02-.24)/2;for(let k=0;k<2;k++){const z0=s>0?.24+k*w:-(.24+(k+1)*w);o.push([seatX(i),z0,z0+w-.03]);}}return o;})(),
    eye:[[seatX(3)+.02,2.1,.56],[seatX(3)+.02,2.1,-.56],[1.95,2.32,.1],null],
    kids:[['girl',seatX(1),.45],['bear',seatX(1),-.9],['boy',seatX(4),-.45],['frog',seatX(0),.9],['penguin',seatX(5),-.9]]},
  city:{paint:0xffffff,body:H('#2f9658'),roof:H('#f1f3ec'),doors:[[E0,E1],[D0,D1]],alight:(E0+E1)/2,seat:'#5f8cc0',seat2:'#4f7bae',head:'#7ea5d2',pri:'#e2b84e',pri2:'#cfa53c',
    /* 앞쪽은 한 자리씩(통로가 넓다), 뒤쪽은 두 자리씩. 앞의 네 자리는 노란 배려석 */
    seats:(()=>{const o=[],a=.62,b=IW-.05,w=(IW-.02-.24)/2;for(const x of[1.72,.86,0])o.push([x,a,b],[x,-b,-a]);for(const x of[-2.1,-2.95,-3.8])for(let k=0;k<2;k++)o.push([x,.24+k*w,.24+(k+1)*w-.03],[x,-(.24+(k+1)*w),-(.24+k*w)-.03]);return o;})(),
    eye:[[.02,2.1,.74],[.02,2.1,-.74],[1.95,2.32,.1],null],
    kids:[['girl',-2.1,-.9],['penguin',-2.95,.9],['frog',1.72,-.87],['bear',-3.8,-.45],['boy',-1.05,-.62,1]]}};
/* 오른쪽 옆면을 문 자리만 빼고 나눈다 */
const cutR=(K,x0,x1,g=0)=>{const o=[];let x=x0;for(const[a,b]of K.doors){if(b+g<=x||a-g>=x1)continue;if(a-g>x+.01)o.push([x,a-g]);x=b+g;}if(x1>x+.01)o.push([x,x1]);return o;},inDoor=(K,x)=>K.doors.some(([a,b])=>x>a-.08&&x<b+.08);
function outer(KD){const P=new V.B(),D=new V.B(),K=new V.B(),W1=KD.body,RF=KD.roof,TW=KD===KIND.city,sh=y=>{const v=.8+.2*Math.max(0,Math.min(1,(y-Y0)/1.1));return W1.map(c=>c*v);},GY=H('#8b9198'),IN=H('#4b5157');
  /* 몸: 문이 있는 칸은 0.78m 들어간 계단 자리를 비워 둔다 */
  {let x=null;for(const[a,b]of KD.doors){P.prism(x===null?[[XB,Y0+.16],[XB+.12,Y0],[a,Y0],[a,EAVE],[XB+.08,EAVE],[XB,EAVE-.14]]:[[x,Y0],[a,Y0],[a,EAVE],[x,EAVE]],-HW,HW,sh,sh);P.prism([[a,Y0],[b,Y0],[b,EAVE],[a,EAVE]],-HW,HW-.78,sh,sh);P.box(a,b,WT+.02,EAVE,HW-.78,HW,W1);x=b;}}
  P.prism([[D1,Y0],[XF-.1,Y0],[XF,Y0+.12],[XF,1.36],[XF-.1,2.3],[XF-.26,EAVE],[D1,EAVE]],-HW,HW,sh,sh);
  /* 둥근 지붕 테두리: 옆은 비스듬한 판, 위는 조금 좁은 판 */
  {const a=XB+.08,b=XF-.26,a2=XB+.3,b2=XF-.55,h=HW,g=HW-.24;P.quad([a,EAVE,h],[b,EAVE,h],[b2,TOP,g],[a2,TOP,g],RF);P.quad([b,EAVE,-h],[a,EAVE,-h],[a2,TOP,-g],[b2,TOP,-g],RF);P.quad([b,EAVE,h],[b,EAVE,-h],[b2,TOP,-g],[b2,TOP,g],RF);P.quad([a,EAVE,-h],[a,EAVE,h],[a2,TOP,g],[a2,TOP,-g],RF);P.quad([a2,TOP,g],[b2,TOP,g],[b2,TOP,-g],[a2,TOP,-g],RF);}
  /* 계단 자리 안쪽: 짙은 벽과 디딤판 둘 */
  for(const[a,b]of KD.doors){D.box(a,a+.02,Y0,WT,HW-.78,HW-.01,IN);D.box(b-.02,b,Y0,WT,HW-.78,HW-.01,IN);D.box(a,b,FL,WT,HW-.79,HW-.77,H('#2e3338'));D.box(a,b,Y0,FL,HW-.8,HW-.52,GY);D.box(a,b,Y0,.68,HW-.52,HW-.26,GY);D.box(a,b,Y0-.12,Y0+.02,HW-.26,HW-.01,GY);}
  D.both(s=>{const z=s*(HW+.008),q=(x0,x1,y0,y1,c0,c1,e=0)=>{const zz=z+s*e,a=[x0,y0,zz],b=[x1,y0,zz],c=[x1,y1,zz],d=[x0,y1,zz];if(s>0)D.quad(a,b,c,d,c0,c1||c0);else D.quad(b,a,d,c,c0,c1||c0);};
    /* 유리 띠와 창 사이 기둥 */
    for(const[a,b]of s>0?cutR(KD,XB+.32,D0-.06,.06):[[XB+.32,D0-.06]])q(a,b,BELT,WT,gc(BELT),gc(WT));for(let i=1;i<PIL.length-1;i++)if(s<0||!inDoor(KD,PIL[i]))q(PIL[i]-.045,PIL[i]+.045,BELT,WT,PL.TRIM,PL.TRIM,.004);
    if(s<0)q(D0+.1,XF-.42,BELT-.1,WT,gc(BELT),gc(WT));else q(D1+.1,XF-.36,BELT-.1,WT-.1,gc(BELT),gc(WT));
    /* 검은 띠 두 줄과 아래 단 */
    for(const[a,b]of s>0?cutR(KD,XB+.1,XF-.12,.02):[[XB+.1,XF-.12]])if(TW){q(a,b,1.36,1.5,RF);q(a,b,Y0+.02,Y0+.12,PL.DARK);}else{q(a,b,1.12,1.18,PL.DARK);q(a,b,1.3,1.34,PL.DARK);}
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
/* 하차벨이 달린 기둥 자리 */
const BELL=[[1.3,.5],[.42,.5],[.42,-.5],[E1+.1,.4],[E0-.12,.4],[-2.5,-.3]];
function inner(KD){const TW=KD===KIND.city;const b=new V.B(),FLR=H('#7b858e'),WAL=H('#b4bbc1'),CEI=H('#c9cdcd'),PIC=H('#bcc2c7'),SEAT=H(KD.seat),SEAT2=H(KD.seat2),HEAD=H(KD.head),BK=H('#828c95'),BAR=H('#dfb54a'),DK=H('#69727b'),RK=H('#a9b1b7');
  const quadIn=(x0,x1,y0,y1,z,col,col2)=>{const a=[x0,y0,z],c=[x1,y0,z],d=[x1,y1,z],e=[x0,y1,z];if(z>0)b.quad(c,a,e,d,col,col2);else b.quad(a,c,d,e,col,col2);};      /* 안쪽을 보는 옆벽 */
  b.quad([XB,FL,IW-.78],[D1,FL,IW-.78],[D1,FL,-IW],[XB,FL,-IW],FLR);for(const[x0,x1]of cutR(KD,XB,D1))b.quad([x0,FL,IW],[x1,FL,IW],[x1,FL,IW-.78],[x0,FL,IW-.78],FLR);
  /* 문 자리: 내려가는 계단과 닫힌 문의 테 */
  for(const[x0,x1]of KD.doors){b.box(x0,x1,Y0,.7,IW-.78,IW-.3,DK);b.box(x0,x1,Y0-.1,Y0+.02,IW-.3,IW,DK);const xm=(x0+x1)/2;for(const x of[x0,xm-.05,xm,x1-.05])b.box(x,x+.05,Y0,WT,IW,IW+.05,BK);for(const y of[Y0,.8,WT-.06])b.box(x0,x1,y,y+.06,IW,IW+.05,BK);b.box(x0,x1,WT-.02,2.87,IW-.02,IW+.05,PIC);b.box(x0-.02,x0,FL,WT,IW-.6,IW,BK);}
b.quad([D1,FL,IW],[XF-.1,FL,IW],[XF-.1,FL,-IW],[D1,FL,-IW],FLR);
  b.box(XB,D0,FL,FL+.006,-.2,.2,H('#6d7780'));for(const z of[-.21,.21])b.box(XB,D0,FL,FL+.012,z-.015,z+.015,BAR);
  /* 천장(가운데가 조금 높다)과 등 두 줄 */
  b.quad([XB,2.86,-IW],[XF-.3,2.86,-IW],[XF-.3,3.02,-.5],[XB,3.02,-.5],CEI);b.quad([XB,3.02,-.5],[XF-.3,3.02,-.5],[XF-.3,3.02,.5],[XB,3.02,.5],CEI);b.quad([XB,3.02,.5],[XF-.3,3.02,.5],[XF-.3,2.86,IW],[XB,2.86,IW],CEI);
  const LP=[1.5,1.5,1.42];for(const z of[-.42,.42])b.box(XB+.4,D0-.2,3.0,3.012,z-.07,z+.07,LP);
  /* 옆벽: 창 아래, 창 위, 기둥 */
  for(const s of[1,-1]){const z=s*IW,xe=s>0?D0:XF-.1;for(const[x0,x1]of s>0?cutR(KD,XB,xe):[[XB,xe]]){quadIn(x0,x1,FL,BELT,z,WAL);b.box(x0,x1,BELT-.02,BELT+.02,z-(s>0?.05:0),z+(s>0?0:.05),H('#aeb5bb'));}quadIn(XB,xe,WT-.06,2.87,z,PIC);
    for(const x of PIL)if(s<0||x>D0-.1||!inDoor(KD,x))b.box(x-.05,x+.05,BELT,WT-.04,z-(s>0?.045:0),z+(s>0?0:.045),PIC);if(s<0)b.box(D0+.05,D0+.13,BELT,WT-.04,z,z+.05,PIC);b.box(XF-.5,XF-.38,s>0?FL:BELT,WT,z-(s>0?.05:0),z+(s>0?0:.05),PIC);
    /* 짐 올리는 선반 */
    if(!TW){b.box(XB+.3,s>0?D0-.35:D0-.5,2.72,2.75,s>0?IW-.3:-IW,s>0?IW:-IW+.3,RK);b.box(XB+.3,s>0?D0-.35:D0-.5,2.75,2.8,s>0?IW-.31:-IW+.29,s>0?IW-.29:-IW+.31,RK);}}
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
  for(const[x,z0,z1]of KD.seats){const pr=TW&&x>.5,A=pr?H(KD.pri):SEAT,A2=pr?H(KD.pri2):SEAT2,hd=pr?A2:HEAD,s=z0>0?1:-1,za=Math.min(Math.abs(z0),Math.abs(z1));
      b.box(x-.24,x+.24,FL+.3,FL+.44,z0,z1,A);b.box(x-.2,x+.2,FL,FL+.3,z0+.18,z1-.18,BK);
      slab(x-.24,z0,z1,FL+.4,FL+1.02,.11,.09,A,A2);slab(x-.335,z0+.09,z1-.09,FL+.93,FL+1.09,.095,.05,hd,hd);
      b.quad([x-.355,FL+.44,z0+.05],[x-.425,FL+.9,z0+.05],[x-.425,FL+.9,z1-.05],[x-.355,FL+.44,z1-.05],BK);
      if(za<.7)b.box(x-.36,x-.32,FL+.86,FL+.99,s>0?za-.035:-za,s>0?za:-za+.035,BAR);}
  if(TW){/* 시내버스: 천장 손잡이 줄과 둥근 손잡이, 세로 기둥 */
    for(const z of[-.46,.46]){b.box(XB+.5,D0-.3,2.62,2.65,z-.015,z+.015,BAR);for(let x=XB+.7;x<D0-.4;x+=.62){b.box(x-.012,x+.012,2.36,2.63,z-.006,z+.006,H('#e9ecee'));for(let k=0;k<8;k++){const a=k/8*6.283,c=(k+1)/8*6.283,f=(t,q)=>[x+Math.cos(t)*q,2.29+Math.sin(t)*q,z];b.quad(f(a,.075),f(c,.075),f(c,.05),f(a,.05),BAR);b.quad(f(c,.075),f(a,.075),f(a,.05),f(c,.05),BAR);}}}
    for(const[x,z]of BELL)post(x,z,FL,2.95);}
  /* 밝기: 천장을 보는 면은 밝게, 옆 면은 창 쪽을 볼 때 밝게, 아래로 갈수록 어둡게 */
  const p=b.p,n=b.n,c=b.c;for(let i=0;i<p.length;i+=3){const y=p[i+1],h=Math.max(0,Math.min(1,(y-FL)/1.1)),ny=n[i+1],nz=n[i+2],nx=n[i];let k=.5+.32*h;k*=ny>.5?1.12:ny<-.5?.98:.86+.12*Math.abs(nz)+.1*Math.max(0,nx);if(c[i]>1.2)k=1;c[i]*=k;c[i+1]*=k;c[i+2]*=k;}
  return V.toGeo(b);}

/* ---------- 그리는 물건 ---------- */
const B={g:null,vis:false,R:null,s:0,v:0,x:0,z:0,hx:0,hz:1,door:0,want:0,stuck:0},ST={on:false,k:'',t:0,seat:0,a:0,b:1,rate:1,bell:false};
let kids=[],panelS='';const MODEL={};
/* 이번에 탈 버스 모형으로 바꾼다 */
function use(kind){if(!MODEL[kind]){for(const k in B)if(['g','ex','ig','im','brake','amber','redL','leaf','bell','sign'].includes(k))delete B[k];make(kind);people(kind);MODEL[kind]={g:B.g,ex:B.ex,ig:B.ig,im:B.im,brake:B.brake,amber:B.amber,redL:B.redL,leaf:B.leaf,bell:B.bell,sign:B.sign,panelC,panelT,kids};}
  const M=MODEL[kind];Object.assign(B,{K:KIND[kind],g:M.g,ex:M.ex,ig:M.ig,im:M.im,brake:M.brake,amber:M.amber,redL:M.redL,leaf:M.leaf,bell:M.bell,sign:M.sign});panelC=M.panelC;panelT=M.panelT;kids=M.kids;panelS='';}
let panelT=null,panelC=null;
function make(kind){const K=KIND[kind],TW=kind==='city',g=B.g=new T.Group();g.visible=false;g.rotation.order='YXZ';const o=outer(K);
  const pm=new T.MeshPhongMaterial({color:K.paint,vertexColors:true,specular:0x55595e,shininess:55}),dm=new T.MeshPhongMaterial({vertexColors:true,specular:0x3a4046,shininess:70});
  B.brake=new T.MeshBasicMaterial({color:0x5a1210});B.amber=new T.MeshBasicMaterial({color:0x6b4210});B.redL=new T.MeshBasicMaterial({color:0x5a1210});
  const ex=B.ex=new T.Group(),a=new T.Mesh(V.toGeo(o.P),pm),d=new T.Mesh(V.toGeo(o.D),dm);a.castShadow=true;ex.add(a,d,new T.Mesh(V.toGeo(o.K),B.brake));
  /* 지붕 네 귀퉁이의 표시등: 다가갈 때 노란불, 문이 열려 있을 때 빨간불(어린이 통학버스처럼) */
  if(!TW){const la=new V.B(),lr=new V.B();for(const s of[1,-1])for(const x of[XF-.36,XB+.1]){const z=s*(HW-.36),z2=s*(HW-.68);la.box(x-.02,x+.1,TOP-.2,TOP-.02,z-.12,z+.12,[1,1,1]);lr.box(x-.02,x+.1,TOP-.2,TOP-.02,z2-.12,z2+.12,[1,1,1]);}ex.add(new T.Mesh(V.toGeo(la),B.amber),new T.Mesh(V.toGeo(lr),B.redL));}
  /* 글자: 우리 글씨체로만 쓴다 */
  const tm=t=>new T.MeshLambertMaterial({map:t,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),put=(w,h,t,x,y,z,ry)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),tm(t));m.position.set(-z,y,x);m.rotation.y=ry;ex.add(m);return m;};
  if(TW){/* 시내버스: 번호와 가는 쪽. 앞의 글은 방향마다 바꿔 쓴다(sign) */
    const nc=document.createElement('canvas');nc.width=512;nc.height=150;const num=new T.CanvasTexture(nc);num.colorSpace=T.SRGBColorSpace;num.anisotropy=4;const fc=document.createElement('canvas');fc.width=768;fc.height=118;const ft=new T.CanvasTexture(fc);ft.colorSpace=T.SRGBColorSpace;ft.anisotropy=4;
    B.sign=R=>{/* 옆: 노선 번호 */{const c=nc.getContext('2d');let f=131;c.clearRect(0,0,512,150);c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';do{f-=3;c.font='800 '+f+'px '+FONT;}while(c.measureText(R.no).width>488);c.fillText(R.no,256,80);num.needsUpdate=true;}
      /* 앞뒤: 번호와 가는 쪽을 가운데로 모은다(가장자리는 거울에 가린다). 번호가 길면 번호만 크게 */
      const c=fc.getContext('2d'),fit=(t,f,m)=>{do{c.font='800 '+f+'px '+FONT;f-=3;}while(c.measureText(t).width>m);return[c.font,c.measureText(t).width];};c.fillStyle='#14181d';c.fillRect(0,0,768,118);c.textBaseline='middle';c.textAlign='left';
      if(R.num.length>4){const[F,n]=fit(R.num,80,470);c.font=F;c.fillStyle='#7fe08f';c.fillText(R.num,(768-n)/2,63);}else{const[G,w]=fit(R.sign,60,370),[F,n]=fit(R.num,80,300),x=(768-n-w-26)/2;c.font=F;c.fillStyle='#7fe08f';c.fillText(R.num,x,63);c.font=G;c.fillStyle='#ffd34d';c.fillText(R.sign,x+n+26,63);}ft.needsUpdate=true;};
    put(1.5,.44,num,.72,.98,HW+.012,-Math.PI/2);put(1.5,.44,num,.6,.93,-HW-.012,Math.PI/2);put(1.9,.292,ft,XF-.19,2.8,0,0).rotation.x=-.24;put(1.5,.23,ft,XB-.02,2.74,0,Math.PI);}
  else{const side=text(1024,150,(c,w,h)=>{c.fillStyle='#23262a';c.font='800 118px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillText('어린이 보호  스쿨버스',w/2,h/2+4);}),fr=text(512,84,(c,w,h)=>{c.fillStyle='#23262a';c.fillRect(0,0,w,h);c.fillStyle='#ffd34d';c.font='800 62px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillText('어린이 보호',w/2,h/2+3);});
  put(3.1,.45,side,-.2,.86,HW+.012,-Math.PI/2);put(3.1,.45,side,-.2,.86,-HW-.012,Math.PI/2);put(1.5,.25,fr,XF-.19,2.8,0,0).rotation.x=-.24;put(1.5,.25,fr,XB-.02,2.74,0,Math.PI);}
  /* 접는 문 두 짝 */
  B.leaf=[];for(const[a,b]of K.doors)for(const d of[1,-1]){const q=new T.Group(),m=new T.Mesh(leafGeo(d),dm);m.castShadow=true;q.add(m);q.position.set(-(HW-.03),0,d>0?a+.01:b-.01);q.userData.d=d;ex.add(q);B.leaf.push(q);}
  g.add(ex);
  /* 안 */
  const ig=B.ig=new T.Group();B.im=new T.MeshBasicMaterial({vertexColors:true,fog:false});ig.add(new T.Mesh(inner(K),B.im));
  if(TW){/* 하차벨: 누르면 빨갛게 켜진다 */const q=new V.B();for(const[x,z]of BELL)q.box(x-.035,x+.035,2.02,2.12,z-.035,z+.035,[1,1,1]);B.bell=new T.MeshBasicMaterial({color:0x8e2f2a,fog:false});ig.add(new T.Mesh(V.toGeo(q),B.bell));}
  panelC=document.createElement('canvas');panelC.width=640;panelC.height=112;panelT=new T.CanvasTexture(panelC);panelT.colorSpace=T.SRGBColorSpace;const pn=new T.Mesh(new T.PlaneGeometry(1.5,.262),new T.MeshBasicMaterial({map:panelT,fog:false}));pn.position.set(0,2.8,XF-.435);pn.rotation.y=Math.PI;ig.add(pn);
  /* 창유리: 아주 옅은 비침 두 줄 */
  const gt=text(256,128,(c,w,h)=>{const q=c.createLinearGradient(0,0,w,h);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.36,'rgba(255,255,255,.0)');q.addColorStop(.42,'rgba(255,255,255,.5)');q.addColorStop(.5,'rgba(255,255,255,.5)');q.addColorStop(.54,'rgba(255,255,255,0)');q.addColorStop(.6,'rgba(255,255,255,.35)');q.addColorStop(.63,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(0,0,w,h);});
  const gm=new T.MeshBasicMaterial({map:gt,transparent:true,opacity:.13,depthWrite:false,fog:false,side:T.DoubleSide}),gp=[],gu=[],gi=[];for(const s of[1,-1])for(let i=0;i+1<PIL.length;i++){if(s>0&&TW&&(inDoor(K,PIL[i])||inDoor(K,PIL[i+1])||inDoor(K,(PIL[i]+PIL[i+1])/2)))continue;const k=gp.length/3,x0=PIL[i]+.05,x1=PIL[i+1]-.05,z=s*(IW+.01);for(const[x,y,u,v]of[[x0,BELT,0,0],[x1,BELT,1,0],[x1,WT,1,1],[x0,WT,0,1]]){gp.push(-z,y,x);gu.push(u,v);}gi.push(k,k+1,k+2,k,k+2,k+3);}
  {const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(gp,3));q.setAttribute('uv',new T.Float32BufferAttribute(gu,2));q.setIndex(gi);const m=new T.Mesh(q,gm);m.renderOrder=6;ig.add(m);}
  ig.visible=false;g.add(ig);scene.add(g);}
/* 같이 탄 사람들과 기사님(모두 꾸민 캐릭터). kids: 캐릭터, 앞뒤 자리, 옆 자리, 1 이면 서서 간다 */
function people(kind){kids=[];for(const[id,x,z,up]of KIND[kind].kids){const a=SchoolAvatars.createSchoolAvatar(T,id,{lite:true,bagType:'none',face:'smile'}),g=new T.Group();if(!up)a.act('sit',true);for(let i=0;i<30;i++)a.update(.1,false);a.root.rotation.y=up?-Math.PI/2:0;g.add(a.root);g.scale.setScalar(up?.86:.74);g.position.set(-z,up?FL:FL+.44+.02,x-(up?0:.12));B.ig.add(g);kids.push(a);}
  const d=SchoolAvatars.createSchoolAvatar(T,'boy',{lite:true,bagType:'none',headAcc:'cap',accColor:0x2f4a6b,shirt:0xdfe6ee,pants:0x33404f}),g=new T.Group();d.act('sit',true);for(let i=0;i<30;i++)d.update(.1,false);g.add(d.root);g.scale.setScalar(.84);g.position.set(.74,FL+.52,2.8);B.ig.add(g);kids.push(d);}
function panel(t){if(t===panelS)return;panelS=t;const c=panelC.getContext('2d'),w=640,h=112;c.fillStyle='#14181d';c.fillRect(0,0,w,h);c.fillStyle='#ffb52e';c.textAlign='center';c.textBaseline='middle';let f=58;do{c.font='800 '+f+'px '+FONT;f-=3;}while(c.measureText(t).width>w-40&&f>20);c.fillText(t,w/2,h/2+3);panelT.needsUpdate=true;}

/* ---------- 버스를 길 위에 놓기 ---------- */
const q0={},q1={},gh=[-3,0,3].map(o=>({o,bus:true,r:true,i:-1,x:0,z:0,hx:0,hz:1,v:0}));
function place(){const R=B.R;pt(R,B.s-2.3,q0);pt(R,B.s+2.2,q1);const l=Math.hypot(q1.x-q0.x,q1.z-q0.z)||1;B.hx=(q1.x-q0.x)/l;B.hz=(q1.z-q0.z)/l;B.x=(q0.x+q1.x)/2;B.z=(q0.z+q1.z)/2;const ya=W.hillAt(q0.x,q0.z),yb=W.hillAt(q1.x,q1.z);B.y=(ya+yb)/2;B.pitch=-Math.atan2(yb-ya,l);B.yaw=Math.atan2(B.hx,B.hz);
  B.g.position.set(B.x,B.y,B.z);B.g.rotation.set(B.pitch,B.yaw,0);B.g.updateMatrixWorld();for(const q of gh){q.x=B.x+B.hx*q.o;q.z=B.z+B.hz*q.o;q.hx=B.hx;q.hz=B.hz;q.v=B.v;}if(B.ig.visible)leaves(true);}
const v3=new T.Vector3();
const toW=(x,y,z,o)=>(o||v3).set(-z,y,x).applyMatrix4(B.g.matrixWorld);      /* 버스 자리틀 → 동네 자리 */
function show(v){B.vis=v;B.g.visible=v;if(window.Cars)Cars.guests=v?gh:[];}
/* 창밖 가로수: 버스 안에서 볼 때는 잎을 접지 않고, 버스 안으로 들어온 잎만 지운다(js/gfx.js 의 uFold·uBus) */
function leaves(v){const G=window.Gfx;if(!G||!G.uFold)return;G.uFold.value=v?0:ST.on?1.4:4.2;if(v){G.uBus.value.set(B.x,B.z,B.hx,B.hz);G.uBusY.value=B.y;}else G.uBus.value.set(0,0,0,0);}
function inside(v){B.ex.visible=!v;B.ig.visible=v;leaves(v);if(v)B.im.color.set(window.Gfx&&Gfx.S.time==='sunset'?0xffd9bd:0xffffff);}

/* 44판: 지금 들어가면 나가는 쪽 건널목에 닿을 때 이미 보행자 초록불인가. 그러면 정지선에서 다음 신호를 기다린다(막 초록이 되었을 때는 늘 간다) */
function late(k,line){const TR=window.Traffic,v=B.v,a=1.25;if(line<v*v/6||TR.stateAt(k.c,TR.now-2.5).v!=='G'&&TR.get(k.c).v==='G')return false;const d=k.out.s-k.out.c.dep/2-HL-B.s,ta=(VMAX-v)/a,da=(v+VMAX)/2*ta,t=d<da?(Math.sqrt(v*v+2*a*d)-v)/a:ta+(d-da)/VMAX;return TR.stateAt(k.out.c,TR.now+t+.3).p>0;}
/* 지금 낼 수 있는 가장 큰 빠르기: 굽은 길, 정류장, 신호, 횡단보도, 앞차, 사람 */
function plan(stop){const R=B.R,TR=window.Traffic,s=B.s;B.hq=null;B.jam=false;let v=R.lim[Math.max(0,Math.min(R.n,Math.round(s)))],why='';
  const at=(d,a,tag)=>{const q=d<=.12?0:Math.sqrt(2*a*(d-.05));if(q<v){v=q;why=tag;}};
  if(stop!==undefined)at(stop-s,1.15,'stop');
  for(const k of R.xw){const d=k.s-s,c=k.c;if(d<-9||d>60)continue;const line=d-(c.dep/2+2.2)-HL;if(line<-1.2){if(d>-c.dep/2-HL&&TR.isBusy(c)&&B.v<1.5){v=0;why='ped';}continue;}
    const g=c.grp,toward=k.obey||!g||g.list.length<2||((g.x-c.x)*B.hx+(g.z-c.z)*B.hz)>-2;const busy=TR.isBusy(c);if(busy||(!c.sig&&TR.isWanted(c)&&!(B.push>0))){if(busy)B.jam=true;at(line,2.2,busy?'ped':'want');continue;}
    if(c.sig&&toward){const t=TR.get(c);if(t.v!=='G')B.jam=true;if(t.v==='R')at(line,2.2,'red');else if(t.v==='Y'&&(line>B.v*B.v/6||line/Math.max(B.v,.5)>t.vr-.2))at(line,2.2,'red');else if(k.out&&late(k,line))at(line,2.2,'red');}else if(!c.sig&&d<24&&d>0)v=Math.min(v,5.5);}
  for(const b of R.bp){const d=b-s;if(d>-4&&d<14)v=Math.min(v,3.8);}
  for(const g of gh)g.claim=null;let nc=0;for(const y of R.yl){const f=(y.l||y.s)-s-HL-5;if(f>14||s-HL-2>y.s||y.a&&f>-1.5&&(why==='red'||why==='ped'||why==='want'))continue;if(nc<3)gh[nc++].claim=y;if(f<-1.5||B.push>0)continue;
    for(const q of window.Cars?Cars.list:[]){if(!q.r)continue;const dx=y.x-q.x,dz=y.z-q.z,d=Math.hypot(dx,dz);if(y.hx!==undefined&&q.hx*y.hx+q.hz*y.hz<.5)continue;if(q.why==='bus'&&q.v<.3&&d>5.5)continue;/* 43판: 이미 버스를 기다려 주려고 선 차에게는 다시 양보하지 않는다 */const to=dx*q.hx+dz*q.hz;if(d<7.5&&(to>-4||q.v<1)||to>0&&d<34&&d-8.5<q.v*q.v/5){at(f,1.6,'yield');break;}}}
  /* 앞차: 버스가 지나갈 길(앞 30m) 위에 있는 차까지의 거리를 잰다. 오래 막히면 천천히 비집고 나간다 */
  for(const q of window.Cars?Cars.list:[]){if(!q.r||B.push>0&&q.hx*B.hx+q.hz*B.hz<.35)continue;const dx=q.x-B.x,dz=q.z-B.z;if(Math.abs(dx)>36||Math.abs(dz)>36||dx*B.hx+dz*B.hz<0)continue;for(let d=HL+.5;d<32;d+=1.5){pt(R,s+d,q0);const e=Math.hypot(q.x-q0.x,q.z-q0.z),same=q.hx*B.hx+q.hz*B.hz;if(e<(same>.35?2:2.4)){if(same<-.5&&e>1.4)break;const w=why,v0=v;at(d-HL-3.4,2.4,'car');if(v<v0||w!=='car'&&why==='car')B.hq=q;break;}}}
  /* 사람: 찻길을 건너는 보행자와 걸어 다니는 주인공 */
  const ped=(x,z,y)=>{const dx=x-B.x,dz=z-B.z,al=dx*B.hx+dz*B.hz;if(al>HL-1&&al<HL+14&&Math.abs(dz*B.hx-dx*B.hz)<HW+1&&Math.abs(y-B.y)<2.5)at(al-HL-1.6,2.6,'ped');};if(window.Life)for(const p of Life.people)if(p.onRoad)ped(p.px,p.pz,p.y);if(!ST.on)ped(A.P.x,A.P.z,A.P.y);
  B.why=why;return Math.max(0,v);}
function drive(dt,stop){const tv=plan(stop),d=tv-B.v;B.v+=d>0?Math.min(d,1.25*dt):Math.max(d,-(tv<.1?5:3.4)*dt);if(B.v<.02&&tv<.02)B.v=0;
  if(B.push>0)B.push-=dt;else if(B.v<.2&&(B.why==='car'||B.why==='yield'||B.why==='want')){
    /* 43판: 앞차가 빨간불이나 건너는 사람 앞에 서 있는 동안은 막힌 것으로 세지 않는다(전에는 14초 뒤에 줄을 뚫고 나가 앞차와 겹쳤다).
       비집고 나갈 때(push)도 같은 쪽을 보고 선 앞차는 뚫지 않는다(plan).
       버스에게 양보하느라 버스 앞길에 서 버린 차는 먼저 지나가게 한다(서로 기다리지 않게). 그래도 막히면 마지막으로 버스가 천천히 나간다 */
    if(!(B.why==='car'&&B.jam))B.stuck+=dt;const q=B.hq;if(q&&!q.bus&&!(q.push>0)&&(q.why==='bus'&&B.stuck>1.5||B.stuck>14))q.push=4;
    if(B.stuck>(q?26:14)){B.push=5;B.stuck=0;}}else B.stuck=0;
  B.s=Math.min(B.R.n-1,B.s+B.v*dt);B.brake.color.setHex(d<-.3||B.v===0?0xff2a1e:0x5a1210);place();}
function doors(dt){B.door+=Math.max(-dt/.9,Math.min(dt/.9,B.want-B.door));const e=B.door*B.door*(3-2*B.door)*1.42;for(const q of B.leaf)q.rotation.y=q.userData.d*e;
  const bl=Math.floor(performance.now()/450)%2;B.redL.color.setHex(B.door>.05&&bl?0xff2a1e:0x5a1210);B.amber.color.setHex(B.door<=.05&&ST.slow&&bl?0xffb020:0x6b4210);}

/* ---------- 화면(단추, 약도, 안내 글) ---------- */
let fadeT=0,sayT=0,mapS=null,mapC=null,mapL=null,hudT=0;
const ye=n=>{const c=n.charCodeAt(n.length-1)-0xac00;return n+(c>=0&&c%28?'이에요':'예요');},stA=()=>B.R.st[ST.a],stB=()=>B.R.st[ST.b],isEnd=()=>ST.b===B.R.st.length-1,nm=k=>k.n.length>10&&k.s?k.s:k.n;      /* nm: 아래 칸에는 긴 이름을 줄여 적는다 */
function fade(f){const e=$('fade');e.classList.add('on');clearTimeout(fadeT);ST.fading=true;fadeT=setTimeout(()=>{ST.fading=false;f();requestAnimationFrame(()=>requestAnimationFrame(()=>e.classList.remove('on')));},300);}
function say(t,ms){const e=$('rideSay');e.textContent=t;e.hidden=false;clearTimeout(sayT);sayT=setTimeout(()=>{e.hidden=true;},ms||4800);}
/* 약도: 노선이 다 들어오게 맞춘 지도 한 장을 한 번만 그려 두고, 지나온 길과 버스 자리만 다시 그린다 */
function mapInit(){const R=B.R,c=$('rideCv'),r=c.getBoundingClientRect(),q=Math.min(2,devicePixelRatio||1),w=Math.round(r.width*q),h=Math.round(r.height*q);if(w<20||h<20)return;c.width=w;c.height=h;let a=1e9,b=1e9,d=-1e9,e=-1e9;const i0=Math.max(0,Math.round(R.s0)),i1=Math.round(R.s1+DOOR),TW=city(R);for(let i=i0;i<=i1;i++){a=Math.min(a,R.X[i]);d=Math.max(d,R.X[i]);b=Math.min(b,R.Z[i]);e=Math.max(e,R.Z[i]);}
  const pad=(TW?20:30)*q,s=Math.min((w-pad*2)/(d-a+20),(h-pad*2)/(e-b+20),.9*q);mapS={s,q,w,h,x:(a+d)/2,z:(b+e)/2,i0,i1};mapC=document.createElement('canvas');mapC.width=w;mapC.height=h;const g=mapC.getContext('2d');A.drawMap(g,w,h,mapS.x,mapS.z,s);
  const X=x=>w/2+(x-mapS.x)*s,Z=z=>h/2+(z-mapS.z)*s;g.lineCap=g.lineJoin='round';for(const[wd,col]of[[9*q,'#fff'],[5.5*q,'#8aa0b8']]){g.strokeStyle=col;g.lineWidth=wd;g.beginPath();for(let i=i0;i<=i1;i+=2)g[i===i0?'moveTo':'lineTo'](X(R.X[i]),Z(R.Z[i]));g.stroke();}
  mapL=document.createElement('canvas');mapL.width=w;mapL.height=h;names(mapL.getContext('2d'),R,X,Z,w,h,s,q,i1);}
/* 시내버스 약도: 정류장마다 흰 점, 탄 곳·다음에 서는 곳·끝 정류장에는 이름을 적는다 */
function names2(g,R,X,Z,w,h,s,q){g.clearRect(0,0,w,h);const f=11.5*q,used=[],put=(n,x,z,col,up)=>{g.font='800 '+f+'px '+FONT;const m=g.measureText(n).width/2,u=Math.max(m+4*q,Math.min(w-m-4*q,X(x)));let v=Z(z)+(up?-14:15)*q;const hit=()=>v<f*.7||v>h-f*.6||used.some(k=>Math.abs(k[0]-u)<k[2]+m+3*q&&Math.abs(k[1]-v)<f*1.25);if(hit()){v=Z(z)+(up?15:-14)*q;if(hit())return;}used.push([u,v,m]);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=3.4*q;g.strokeStyle='#fffdf7';g.strokeText(n,u,v);g.fillStyle=col;g.fillText(n,u,v);};
  R.st.forEach((k,i)=>{const j=Math.round(k.at+DOOR),on=i===ST.b;g.fillStyle=on?'#d9372b':i<=ST.a||i<ST.b?'#f0a818':'#fff';g.strokeStyle=on?'#fff':'#3a5a47';g.lineWidth=2*q;g.beginPath();g.arc(X(R.X[j]),Z(R.Z[j]),(on?6:4)*q,0,7);g.fill();g.stroke();});
  const P=i=>{const k=R.st[i],j=Math.round(k.at+DOOR);return[R.X[j],R.Z[j]];},l=R.st.length-1;put(R.st[ST.b].s||R.st[ST.b].n,...P(ST.b),'#b32a20',ST.b%2);if(ST.a!==ST.b)put('탄 곳',...P(ST.a),'#1f6b40',!(ST.a%2));if(ST.b!==l)put(R.st[l].s||R.st[l].n,...P(l),'#3d4c5c',1);for(const n of R.see||[])if(n.map2)put(n.map2,n.x,n.z,'#3d4c5c',0);}
function names(g,R,X,Z,w,h,s,q,i1){if(city(R)){names2(g,R,X,Z,w,h,s,q);return;}
  g.lineCap=g.lineJoin='round';
  /* 이름: 양 끝 정류장, 그리고 길 옆의 이름난 곳 몇 군데 */
  const f=12*q,used=[],put=(n,x,z,col,big)=>{g.font='800 '+(big?f*1.08:f*.92)+'px '+FONT;const m=g.measureText(n).width/2;let u=Math.max(m+4*q,Math.min(w-m-4*q,X(x))),v=Z(z);if(v<f||v>h-f*.6||used.some(k=>Math.abs(k[0]-u)<k[2]+m+4*q&&Math.abs(k[1]-v)<f*1.35))return;used.push([u,v,m]);g.textAlign='center';g.textBaseline='middle';g.lineWidth=3.6*q;g.strokeStyle='#fffdf7';g.strokeText(n,u,v);g.fillStyle=col;g.fillText(n,u,v);};
  const dot=(i,col)=>{g.fillStyle=col;g.strokeStyle='#fff';g.lineWidth=2.5*q;g.beginPath();g.arc(X(R.X[i]),Z(R.Z[i]),6.5*q,0,7);g.fill();g.stroke();};dot(Math.round(R.s0+DOOR),'#2f7d4f');dot(i1,'#d9372b');
  put('타는 곳',R.X[Math.round(R.s0+DOOR)],R.Z[Math.round(R.s0+DOOR)]+19*q/s,'#1f6b40',1);put('내리는 곳',R.X[i1],R.Z[i1]+18*q/s,'#b32a20',1);for(const n of R.see||[])if(n.map)put(n.map,n.x,n.z,'#3d4c5c');}
function mapDraw(){if(!mapS)return;const{s,q,w,h,i1}=mapS,R=B.R,c=$('rideCv').getContext('2d'),X=x=>w/2+(x-mapS.x)*s,Z=z=>h/2+(z-mapS.z)*s,i0=Math.max(mapS.i0,Math.round(stA().at)),b=Math.max(i0,Math.min(i1,Math.round(B.s)));c.drawImage(mapC,0,0);
  c.lineCap=c.lineJoin='round';c.strokeStyle='#f0a818';c.lineWidth=5.5*q;c.beginPath();for(let i=i0;i<=b;i+=2)c[i===i0?'moveTo':'lineTo'](X(R.X[i]),Z(R.Z[i]));c.lineTo(X(B.x),Z(B.z));c.stroke();c.drawImage(mapL,0,0);
  const x=X(B.x),y=Z(B.z);c.save();c.translate(x,y);c.rotate(Math.PI-Math.atan2(B.hx,B.hz));c.fillStyle=city(R)?'#34a862':'#f6b91c';c.strokeStyle='#23262a';c.lineWidth=2*q;c.beginPath();const bk=city(R)?.8:1,bw=6*q*bk,bh=10*q*bk;c.roundRect?c.roundRect(-bw,-bh,bw*2,bh*2,3*q):c.rect(-bw,-bh,bw*2,bh*2);c.fill();c.stroke();c.fillStyle='#23262a';c.fillRect(-bw+2*q,-bh+3*q,bw*2-4*q,3.6*q);c.restore();}
function hud(dt){hudT-=dt;if(hudT>0)return;hudT=.12;mapDraw();const T1=stB(),a0=ST.b>0?B.R.st[ST.b-1].at:0,l=Math.max(0,T1.at-B.s),t=Math.max(0,Math.min(1,(B.s-a0)/(T1.at-a0))),set=(i,v)=>{const e=$(i);if(e.textContent!==v)e.textContent=v;};$('rideFill').style.transform='scaleX('+t.toFixed(3)+')';set('rideTo',nm(ST.k==='call'?stA():T1));
  set('rideDist',ST.k==='ride'?(l>30?(l>=1000?(l/1000).toFixed(1)+'km':Math.round(l/10)*10+'m')+' 남았어요':'곧 도착해요'):ST.k==='call'?'버스가 오고 있어요':ST.k==='out'?'도착했어요':ST.k==='dwell'||ST.k==='stop'?'문이 열렸어요':'곧 출발해요');}
/* 배속(1·2·4): 버스가 오고 가는 동안에만 동네의 시간을 함께 빠르게 한다(신호·차·사람도 같이. js/main.js 의 loop) */
function rate(n){ST.rate=n;for(const b of $('rideSpd').children)b.setAttribute('aria-pressed',+b.dataset.v===n);}
/* 하차벨(시내버스): 누르면 다음 정류장에서 내린다 */
function ring(v){ST.bell=v;if(B.bell)B.bell.color.setHex(v?0xff3b2e:0x8e2f2a);const b=$('rideOff'),c=B.R&&city(B.R);b.classList.toggle('on',!!(c&&v));b.lastChild.textContent=!c?'여기서 내리기':v?'벨을 눌렀어요':'하차벨 누르기';b.querySelector('use').setAttribute('href',c?'#i-bell':'#i-exit');}
function off(){if(!ST.on)return;if(!city(B.R)){quit();return;}if(ST.k==='call'||ST.k==='open'){quit();return;}if(ST.bell)A.toast(stB().n+'에서 내려요');else{ring(true);say(ST.k==='dwell'?'여기서 내려요':'딩동! 다음 정류장 '+stB().n+'에서 내려요');}}

/* 창밖 안내: 이름난 곳이 옆 앞쪽에 올 때 어느 쪽 창으로 보이는지 알려 준다(왼쪽·오른쪽은 그 자리에서 셈한다) */
const SEE={ha:{x:470,z:700,al:60,t:s=>s+'에 파크아너스 아파트가 있어요'},rn:{x:209,z:-732,go:1,t:()=>'둥근 길에서 한 바퀴 돌아 학교로 가요'},ring:{x:600,z:655,go:1,t:()=>'둥근 길을 돌아 건너편 인도에 내려 줘요'},
  n:{x:236,z:-1040,go:1,t:()=>'여기는 북쪽 끝이에요. 둥근 길을 한 바퀴 돌아 학교로 가요'},
  38:{x:297,z:-620,map:'38단지',t:s=>s+'에 38단지 아파트가 보여요'},px:{x:90,z:-401,map:'파크릭스',t:s=>s+'은 파크릭스예요. 우리 학교 친구들이 많이 살아요'},sch:{x:0,z:0,map:'우리 학교',map2:'우리 학교',al:40,t:s=>s+'에 우리 학교가 보여요!'},
  daol:{x:-300,z:330,t:s=>s+'에 다올공원이 있어요'},fly:{x:-1096,z:20,go:1,t:()=>'머리 위로 지나가는 길은 고가도로예요'},mok:{x:-1262,z:-30,go:1,t:()=>'여기는 목동 상가예요. 가게가 아주 많아요'},
  wang:{x:-1267,z:329,t:s=>s+'에 왕배산체육공원이 있어요'},river:{x:-1434,z:294,go:1,t:()=>'다리를 건너요. 아래로 신리천이 흘러요'},
  /* 44판: 208번, 동탄2순환(D) */
  ring2:{x:600,z:655,go:1,t:()=>'둥근 길을 한 바퀴 돌아 나가요'},n2:{x:236,z:-1040,go:1,t:()=>'여기는 북쪽 끝이에요. 둥근 길을 한 바퀴 돌아 나와요'},mok2:{x:-1262,z:-6,go:1,t:()=>'목동 상가 옆을 지나요. 가게가 아주 많아요'},srp:{x:-1545,z:60,t:s=>s+'에 신리천 공원이 있어요'},
  lh40:{x:260,z:706,la:190,t:s=>s+'에 40단지 행복주택이 있어요'},dc:{x:-150,z:750,la:190,t:s=>s+'에 신동고등학교와 다올초등학교가 있어요'},sd:{x:-740,z:845,la:220,t:s=>s+'에 신동초등학교와 신동중학교가 있어요'}};
function see(){const R=B.R;for(const p of R.see){if(p.done)continue;const dx=p.x-B.x,dz=p.z-B.z,al=dx*B.hx+dz*B.hz,la=dz*B.hx-dx*B.hz;if(p.go?Math.hypot(dx,dz)<34:(al>0&&al<(p.al||26)&&Math.abs(la)<(p.la||150))){p.done=true;say(p.t(la>0?'오른쪽':'왼쪽'));return;}}}

/* ---------- 타고 내리는 차례 ----------
   call 버스가 온다 → open 문이 열린다 → walk 걸어가 오른다 → in 통로를 지나 자리에 앉는다 → ride 간다 → stop 문이 열린다 → out 내려서 인도로 → 끝(버스는 떠난다)
   시내버스는 정류장마다 dwell(문을 열고 잠깐 선다)을 거쳐 다시 ride. 하차벨(ST.bell)을 눌렀거나 끝 정류장이면 stop.  ST.a 탄 곳, ST.b 다음에 서는 곳(노선의 st 번호) */
const go=k=>{ST.k=k;ST.t=0;},SEATS=['오른쪽 창가','왼쪽 창가','맨 앞자리','버스 밖에서 보기'];
const LOOK=[[-.92,.07],[.92,.07],[-.1,.07],[-.35,.26]];      /* 처음 보는 쪽(오른쪽이 -). 눈 자리는 KIND 의 eye */
const door={},stand={},sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
/* 문 앞 인도의 자리. 버스가 설 자리(s)에서 문 옆으로 d 미터 */
function side(R,s,d,o,along=0){pt(R,s+DOOR-1.5+along,q0);pt(R,s+DOOR+1.5+along,q1);const l=Math.hypot(q1.x-q0.x,q1.z-q0.z)||1,hx=(q1.x-q0.x)/l,hz=(q1.z-q0.z)/l;o.x=(q0.x+q1.x)/2-hz*(HW+d);o.z=(q0.z+q1.z)/2+hx*(HW+d);o.hx=hx;o.hz=hz;o.y=W.hillAt(o.x,o.z);return o;}
function heroAt(x,y,z,yaw,mv,dt){const h=A.hero;A.P.x=x;A.P.z=z;A.P.y=y;A.P.face=yaw;h.position.set(x,y,z);h.rotation.y=yaw;h.scale.setScalar(.82);h.visible=true;const a=A.avatar();if(a)a.update(dt,mv);}
function start(R,i=0){if(!build(R)){A.toast('버스 길을 찾지 못했어요');return;}if(B.vis)show(false);R.see=(R.seeKeys||(R.seeKeys=R.see)).map(k=>({...SEE[k]}));
  fade(()=>{use(R.kind);ST.on=true;ST.slow=true;A.enter();B.R=R;ST.a=i;ST.b=i+1;const s0=R.st[i].at;B.s=Math.max(4,s0-46);if(B.sign)B.sign(R);B.v=VMAX;B.door=B.want=0;B.push=B.stuck=0;inside(false);show(true);clear();place();standAt(R,s0,0,1.9);side(R,s0,.05,door);ST.seat=0;ring(false);rate(1);hudOn(R);panel(city(R)?R.way:R.to.n+' 방면');go('call');exCam(s0,true);});}
/* 버스가 갑자기 나타날 자리 둘레의 다른 차는 화면이 까만 동안 치운다 */
function clear(){if(!window.Cars)return;place();for(const c of Cars.list)if(c.r&&Math.hypot(c.x-B.x,c.z-B.z)<26){c.r=null;c.g.visible=false;c.wait=3;}}
function hudOn(R){document.body.classList.add('ride');$('rideHud').hidden=false;$('rideHud').classList.toggle('city',city(R));/* 위아래로도 긴 노선은 약도를 조금 키운다 */$('rideHud').classList.toggle('tall',city(R)&&tall(R));$('rideNo').textContent=R.no;$('rideWay').textContent=city(R)?R.way:R.title;$('rideSay').hidden=true;mapS=null;mapInit();hudT=0;}
const tall=R=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<=R.n;i+=20){a=Math.min(a,R.X[i]);b=Math.max(b,R.X[i]);c=Math.min(c,R.Z[i]);d=Math.max(d,R.Z[i]);}return(d-c)/(b-a)>.8;};
function hudOff(){document.body.classList.remove('ride');$('rideHud').hidden=true;$('rideSay').hidden=true;}
/* 정류장 장면의 카메라: 인도 쪽 조금 앞에서 버스 문과 캐릭터를 함께 본다 */
const cp=new T.Vector3(),cl=new T.Vector3(),ca={};
/* 카메라 자리: [버스 옆면에서 떨어진 거리, 문보다 앞으로 나간 거리]. 정한 자리(eye)가 없으면 승차대·가로수·표지·건물에 가리지 않는 자리를 고른다 */
const EYES=[[4.6,5.2],[3.6,6],[2.6,6.6],[1.7,7],[1,6.6],[5.8,4.4],[1.3,9],[.5,7],[5.4,-1],[-.7,7.4],[3,-7],[1.5,-7.5]],eyeC=new Map(),ey={},dk={};let TREES=null;
const trees=()=>{if(!TREES){TREES=[];const f=W.D.street||[],add=l=>{let x=0,z=0;for(let i=0;i<l.length;i+=2)TREES.push([x+=l[i],z+=l[i+1]]);};if(Array.isArray(f[0]))for(const q of f)add(q[1]);else add(f);}return TREES;};
/* 주인공이 기다리는(내려서 서는) 자리: 승차대·표지·가로수·벽과 겹치지 않는 만큼만 버스에서 떨어진다 */
function standAt(R,s,al,d0){for(const d of[d0,1.4,1,.7]){side(R,s,d,stand,al);if(!W.blocked(stand.x,stand.z)&&!(W.D.stops||[]).some(t=>Math.hypot(t[0]/10-stand.x,t[1]/10-stand.z)<.95)&&!trees().some(t=>Math.hypot(t[0]-stand.x,t[1]-stand.z)<.8))break;}return stand;}
function eyeOf(s,al){const k=B.R.st.find(k=>k.at===s);if(k.eye)return k.eye;const key=B.R.id+s+'/'+al;let E=eyeC.get(key);if(E)return E;
  side(B.R,s,1.4,dk,al);const cx=dk.x,cz=dk.z,hx=dk.hx,hz=dk.hz,near=(x,z,m)=>Math.hypot(x-cx,z-cz)<m,tr=trees().filter(t=>near(t[0],t[1],14)),sh=(W.D.stops||[]).map(t=>[t[0]/10,t[1]/10,[.35,2.5,5,5,4][t[8]||0],t[8]?1.1:.35]).filter(t=>near(t[0],t[1],16)),sg=side(B.R,s,.4,{},3.2),y0=W.hillAt(cx,cz);let best=1e9;
  const dbg=window.__eye;EYES.forEach((e,i)=>{side(B.R,s,e[0],ey,e[1]+al);let c=i*.2;if(W.blocked(ey.x,ey.z))c+=6;if(e[0]<.4&&al)c+=9;const dy=W.hillAt(ey.x,ey.z)-y0;if(Math.abs(dy)>.7)c+=3;for(const t of tr)if(Math.hypot(t[0]-ey.x,t[1]-ey.z)<2.2)c+=3;
    for(let j=0;j<=14;j++){const u=j/14*.93,x=ey.x+(cx-ey.x)*u,z=ey.z+(cz-ey.z)*u;for(const t of tr)if(Math.hypot(t[0]-x,t[1]-z)<.75)c+=1.2;for(const t of sh){const a=(x-t[0])*hx+(z-t[1])*hz,b=(z-t[1])*hx-(x-t[0])*hz;if(Math.abs(a)<t[2]&&Math.abs(b)<t[3])c+=1;}if(j<11&&W.blocked(x,z))c+=.5;if(!al&&Math.hypot(sg.x-x,sg.z-z)<.3)c+=.5;}
    if(dbg)dbg.push(e+':'+c.toFixed(1));if(c<best){best=c;E=e;}});eyeC.set(key,E);return E;}
function exCam(s,cut,dt,al=0){const E=eyeOf(s,al);side(B.R,s,E[0],ca,E[1]+al);const y=W.hillAt(ca.x,ca.z)+1.75;cp.set(ca.x,y,ca.z);side(B.R,s,.6,ca,al-1.2);v3.set(ca.x,ca.y+1.15,ca.z);if(ST.k==='call'){const k=.5*(1-sm((B.s-(s-34))/30));v3.x+=(B.x-v3.x)*k;v3.z+=(B.z-v3.z)*k;v3.y+=(B.y+1.4-v3.y)*k;}
  if(cut){cl.copy(v3);cam.position.copy(cp);}else{cl.lerp(v3,Math.min(1,dt*3));cam.position.lerp(cp,Math.min(1,dt*4));}cam.lookAt(cl);}
const e0=new T.Vector3(),e1=new T.Vector3();
function eyeCam(x,y,z){toW(x,y,z,e0);const a=B.yaw+A.C.yaw,p=A.C.pitch;cam.position.copy(e0);e1.set(e0.x+Math.sin(a)*Math.cos(p),e0.y-Math.sin(p)-Math.sin(B.pitch)*Math.cos(A.C.yaw),e0.z+Math.cos(a)*Math.cos(p));cam.lookAt(e1);}
function seat(i,say1){ST.seat=i;A.C.yaw=LOOK[i][0];A.C.pitch=LOOK[i][1];inside(i!==3);if(say1)A.toast(SEATS[i]);}
function rideCam(dt){if(ST.seat===3){const a=B.yaw+A.C.yaw+Math.PI,d=15,p=Math.max(.06,A.C.pitch);cam.position.set(B.x+Math.sin(a)*Math.cos(p)*d,0,B.z+Math.cos(a)*Math.cos(p)*d);cam.position.y=Math.max(W.hillAt(cam.position.x,cam.position.z)+1.2,B.y+1.6+Math.sin(p)*d);cam.lookAt(B.x,B.y+1.7,B.z);}else{const e=B.K.eye[ST.seat],b=Math.sin(performance.now()*.011)*.004*Math.min(1,B.v/6);eyeCam(e[0],e[1]+b,e[2]);}}

function finish(){const R=B.R;ST.on=false;ring(false);ST.slow=false;hudOff();inside(false);A.leave(stand);const T1=stB();A.toast(isEnd()&&R.end?R.end:T1.n+'에 도착했어요. 걸어서 탐험을 이어 가요!',isEnd()&&R.end?6500:4200);go('');B.want=0;ST.hold=1.6;}
/* 버스가 움직이면 true(이 프레임의 카메라와 주인공은 버스가 맡는다) */
function update(dt){if(!B.vis)return false;dt=Math.min(dt,.1);ST.t+=dt;const R=B.R,t=ST.t,TW=city(R),SA=stA().at,SB=stB().at,al=B.K.alight-DOOR;doors(dt);
  if(!ST.on){/* 손님을 내려 준 버스는 문을 닫고 떠난다 */if(ST.hold>0||B.door>.03){ST.hold-=dt;place();return false;}drive(dt);if(B.s>=R.n-3||Math.hypot(B.x-A.P.x,B.z-A.P.z)>170)show(false);return false;}
  const yaw=Math.atan2(-stand.hz,stand.hx),away=Math.atan2(stand.hz,-stand.hx);      /* 찻길 쪽, 인도 쪽 */
  if(ST.k==='call'){drive(dt,SA);heroAt(stand.x,stand.y,stand.z,yaw,false,dt);exCam(SA,false,dt);if(B.v===0&&Math.abs(B.s-SA)<.6){B.want=1;go('open');}}
  else if(ST.k==='open'){heroAt(stand.x,stand.y,stand.z,yaw,false,dt);exCam(SA,false,dt);if(t>1.1)go('walk');}
  else if(ST.k==='walk'){/* 인도에서 문까지 걷고, 계단 셋을 오른다 */const k=Math.min(1,t/1.05),u=Math.max(0,Math.min(1,(t-1.05)/1.1)),x=stand.x+(door.x-stand.x)*k,z=stand.z+(door.z-stand.z)*k;toW(DOOR,FL,HW-1,e0);const st=Math.min(3,Math.floor(u*3.4))/3;heroAt(x+(e0.x-x)*u,stand.y+(e0.y-stand.y)*(u?st:0),z+(e0.z-z)*u,yaw,true,dt);exCam(SA,false,dt);if(t>2.1&&!ST.fading)fade(()=>{if(ST.k!=='walk')return;A.hero.visible=false;inside(true);go('in');inCam(0);});}
  else if(ST.k==='in'){inCam(t);if(t>.7)B.want=0;if(t>2.7){seat(0);say(TW?'다음 정류장은 '+ye(stB().n)+'. 내리고 싶으면 하차벨을 눌러요':'안전띠를 매요. 화면을 밀면 둘러볼 수 있어요');ST.slow=false;ST.near=false;go('ride');}}
  else if(ST.k==='ride'){if(t>.9||B.v>0){drive(dt,SB);if(B.s>SA+12)see();}ST.slow=SB-B.s<45;
    if(SB-B.s<(TW?110:45)&&!ST.near){ST.near=true;say(!TW?'이번에 내려요. 버스가 완전히 멈춘 뒤에 일어나요':isEnd()?'이번 정류장은 '+ye(stB().n)+'. 모두 내려요':'이번 정류장은 '+ye(stB().n)+(ST.bell?'. 버스가 멈춘 뒤에 일어나요':''));}
    panel(TW?(ST.near?'이번 정류장 ':'다음 정류장 ')+stB().n:SB-B.s<120?'이번 정류장 '+R.to.n:R.to.n+' 방면');rideCam(dt);atBus();
    if(B.v===0&&Math.abs(B.s-SB)<.6){B.want=1;go(TW&&!ST.bell&&!isEnd()?'dwell':'stop');}}
  else if(ST.k==='dwell'){/* 다른 손님이 타고 내리는 동안 잠깐 선다 */rideCam(dt);atBus();ST.slow=true;if(ST.bell&&B.door>.6)go('stop');else if(ST.bell)B.want=1;else{if(t>2.8)B.want=0;if(t>3.9&&B.door<.03){ST.b++;ST.near=ST.slow=false;relabel();say('다음 정류장은 '+ye(stB().n));go('ride');}}}
  else if(ST.k==='stop'){rideCam(dt);if(t>1.3&&!ST.fading)fade(()=>{if(ST.k!=='stop')return;inside(false);standAt(R,SB,al,2.3);side(R,SB,.05,door,al);go('out');heroAt(door.x,stand.y,door.z,0,true,0);exCam(SB,true,0,al);});}
  else if(ST.k==='out'){const u=Math.min(1,t/1),k=Math.max(0,Math.min(1,(t-1)/1.2));toW(B.K.alight,FL,HW-1,e0);const st=Math.ceil((1-u)*3)/3,x=e0.x+(door.x-e0.x)*u,z=e0.z+(door.z-e0.z)*u;heroAt(x+(stand.x-x)*k,stand.y+(e0.y-stand.y)*(k?0:st),z+(stand.z-z)*k,away,t<2.2,dt);exCam(SB,false,dt,al);if(t>3)finish();}
  if(ST.on)hud(dt);for(const a of kids)if(B.ig.visible)a.update(dt,false);return ST.on;}
const atBus=()=>{A.P.x=B.x;A.P.z=B.z;A.P.y=B.y;A.P.face=Math.atan2(-B.hx,-B.hz);};
/* 다음에 서는 곳이 바뀌면 약도의 이름을 다시 쓴다 */
function relabel(){if(!mapS)return;const{s,q,w,h,i1}=mapS;names(mapL.getContext('2d'),B.R,x=>w/2+(x-mapS.x)*s,z=>h/2+(z-mapS.z)*s,w,h,s,q,i1);}
/* 문에서 올라 통로를 지나 자리에 앉기까지의 눈길 */
function inCam(t){const e=B.K.eye[0],k=sm(t/.8),m=sm((t-.6)/1.2),n=sm((t-1.6)/.9),x=DOOR-.25+(1.9-DOOR+.25)*k+(e[0]-1.9)*m,z=.5*(1-k)+e[2]*n,y=FL+1.05+(e[1]-FL-1.05)*k+.12*Math.sin(Math.PI*Math.min(1,m))*(1-n);A.C.yaw=2.65+.25*k-(2.9-LOOK[0][0])*m;A.C.pitch=.1;eyeCam(x,y,z);A.P.x=B.x;A.P.z=B.z;A.P.y=B.y;}

/* 건너뛰기: 기다리는 장면이면 버스를 바로 세우고, 달리는 중이면 다음에 서는 곳 70m 앞으로 간다 */
function skip(){if(!ST.on||ST.fading)return;const R=B.R,SA=stA().at,SB=stB().at;if(ST.k==='call')fade(()=>{if(ST.k!=='call')return;B.s=SA;B.v=0;clear();exCam(SA,true);});
  else if(ST.k==='ride'){if(SB-B.s<80)A.toast('곧 도착해요');else fade(()=>{if(ST.k!=='ride')return;B.s=SB-70;B.v=6.5;if(!city(R))for(const p of R.see)p.done=true;clear();A.P.x=B.x;A.P.z=B.z;A.snap();rideCam(0);});}}
/* 여기서 내리기(휴대전화의 뒤로 가기도 같다): 가까운 인도에 내려 준다 */
function quit(){if(!ST.on)return;const wait=ST.k==='call'||ST.k==='open'||ST.k==='walk';ST.on=false;ST.fading=false;clearTimeout(fadeT);$('fade').classList.remove('on');hudOff();inside(false);if(wait)A.leave(stand);else{side(B.R,B.s,2.3,stand,B.K.alight-DOOR);A.leave(stand,true);}ST.slow=false;ring(false);go('');B.want=0;ST.hold=0;A.toast(wait?'버스를 보냈어요':'버스에서 내렸어요. 걸어서 탐험을 이어 가요!');}
function hide(){if(B.vis)show(false);if(ST.on){ST.on=false;hudOff();}ST.slow=false;go('');}

/* ---------- 타는 곳 가까이에서 뜨는 단추와 고르는 창 ---------- */
let btnT=0;
/* 지금 서 있는 곳에서 탈 수 있는 버스들: [노선, 서는 곳 번호]. 끝 정류장에서는 탈 수 없다 */
function near1(){const P=A.P,o=[];for(const R of ROUTES)R.st.forEach((k,i)=>{if(i<R.st.length-1&&[k.w,k.also].some(w=>w&&Math.hypot(P.x-w[0],P.z-w[1])<9&&Math.abs(P.y-W.hillAt(w[0],w[1]))<2.5))o.push([R,i]);});return o;}
function button(dt){btnT-=dt;if(btnT>0)return;btnT=.25;const L=!ST.on&&!(B.vis&&Math.hypot(B.x-A.P.x,B.z-A.P.z)<60)?near1():[],b=$('busBtn');b.hidden=!L.length;if(L.length){const t=L.every(q=>q[0].kind==='school')?'스쿨버스 타기':L.length>1?'버스 타기':L[0][0].no+' 버스 타기';if(b.lastChild.textContent!==t)b.lastChild.textContent=t;b.dataset.at=L[0][0].st[L[0][1]].n;}}
function openPanel(){const L=near1();if(!L.length)return;const l=$('busList'),el=(t,x)=>{const e=document.createElement(t);e.textContent=x;return e;};l.textContent='';$('busStop').textContent=L[0][0].st[L[0][1]].n;for(const[R,i]of L){const d=document.createElement('div'),TW=city(R),b=el('button',TW?R.no+' 타기':'버스 타기');d.className='busRt'+(TW?' city':'');b.type='button';b.onclick=()=>{closePanel();start(R,i);};
    d.append(el('b',R.no+' · '+R.way),el('span',R.st[i].n+' → '+R.to.n),el('p',TW?'서는 곳: '+R.st.slice(i+1).map(k=>k.s||k.n).join(' → ')+'. 하차벨을 누르면 어디서든 내릴 수 있어요.':(R.st[i].tip||'')+R.who),b);l.append(d);}
  $('busPanel').hidden=false;}
function closePanel(){$('busPanel').hidden=true;}
/* 타는 곳 표지: 학교 버스는 노란 둥근 판, 시내버스는 초록 둥근 판과 그 아래 노선 번호판(게임에서 찾기 쉽게 세운 꾸밈 표지) */
function signs(kind){const TW=kind==='city',col=TW?'#23814a':'#f6b91c',ink=TW?'#fff':'#23262a',win=TW?col:'#fff6d8',t=text(256,256,(c)=>{c.fillStyle=col;c.beginPath();c.arc(128,128,124,0,7);c.fill();c.lineWidth=10;c.strokeStyle=ink;c.beginPath();c.arc(128,128,117,0,7);c.stroke();c.fillStyle=ink;c.beginPath();c.roundRect?c.roundRect(62,58,132,106,18):c.rect(62,58,132,106);c.fill();c.fillStyle=win;c.fillRect(74,72,50,36);c.fillRect(132,72,50,36);c.fillStyle=TW?col:'#f6b91c';c.fillRect(74,130,24,14);c.fillRect(158,130,24,14);c.fillStyle=ink;c.beginPath();c.arc(92,166,14,0,7);c.arc(164,166,14,0,7);c.fill();c.font='800 34px '+FONT;c.textAlign='center';c.fillText(TW?'시내버스':'스쿨버스',128,214);});
  const L=[];for(const R of ROUTES){if(R.kind!==kind||!line(R))continue;R.st.forEach((k,i)=>{if(TW&&i===R.st.length-1)return;const o=side(R,k.at,.4,{},k.sg||3.2);let p=L.find(p=>Math.hypot(p.x-o.x,p.z-o.z)<4);/* 한 자리에는 하나만 */if(!p){o.nums=[];L.push(p=o);}if(R.num&&!p.nums.includes(R.num))p.nums.push(R.num);});}
  const mk=(g,m,n)=>{const q=new T.InstancedMesh(g,m,n);q.castShadow=true;scene.add(q);return q;},po=mk(new T.CylinderGeometry(.035,.035,2.5,8),new T.MeshLambertMaterial({color:0x7c848b}),L.length),di=mk(new T.CircleGeometry(.36,28),new T.MeshLambertMaterial({map:t,alphaTest:.5}),L.length*2),m=new T.Object3D();
  L.forEach((o,i)=>{const yaw=Math.atan2(o.hx,o.hz);m.position.set(o.x,o.y+1.25,o.z);m.rotation.set(0,0,0);m.updateMatrix();po.setMatrixAt(i,m.matrix);for(const k of[0,1]){const a=yaw+k*Math.PI;m.position.set(o.x+Math.sin(a)*.042,o.y+2.35,o.z+Math.cos(a)*.042);m.rotation.y=a;m.updateMatrix();di.setMatrixAt(i*2+k,m.matrix);}});for(const q of[po,di])q.computeBoundingSphere();
  if(!TW)return;/* 번호판: 이 자리에 서는 노선 번호를 한 줄씩. 그림 한 장(같은 번호 묶음은 한 번만)과 판 한 덩어리로 그린다 */
  const RH=44,key=o=>o.nums.join('|'),K=new Map();let h=0;for(const o of L)if(!K.has(key(o))){K.set(key(o),h);h+=o.nums.length*RH;}const H2=T.MathUtils.ceilPowerOfTwo(h),nt=text(256,H2,c=>{c.textAlign='center';c.textBaseline='middle';for(const[k,y]of K)k.split('|').forEach((n,i,a)=>{c.fillStyle='#fff';c.fillRect(0,y+i*RH,256,RH);c.fillStyle='#d3dbd6';if(i)c.fillRect(14,y+i*RH-1,228,2);c.fillStyle='#17553a';let f=36;do{c.font='800 '+f+'px '+FONT;f-=2;}while(c.measureText(n).width>236);c.fillText(n,128,y+i*RH+RH/2+2);});});
  const P=[],N=[],U=[],I=[];for(const o of L){const w=.28,hh=o.nums.length*.096,y1=o.y+1.95,y0=y1-hh,v1=1-K.get(key(o))/H2,v0=v1-o.nums.length*RH/H2;for(const k of[1,-1]){/* 버스가 오는 쪽과 가는 쪽 두 면 */const nx=o.hx*k,nz=o.hz*k,rx=nz,rz=-nx,b=P.length/3;for(const[a,y,u,v]of[[-w,y0,0,v0],[w,y0,1,v0],[w,y1,1,v1],[-w,y1,0,v1]]){P.push(o.x+rx*a+nx*.042,y,o.z+rz*a+nz*.042);N.push(nx,0,nz);U.push(u,v);}I.push(b,b+1,b+2,b,b+2,b+3);}}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setAttribute('normal',new T.Float32BufferAttribute(N,3));G.setAttribute('uv',new T.Float32BufferAttribute(U,2));G.setIndex(I);scene.add(new T.Mesh(G,new T.MeshLambertMaterial({map:nt})));}
function init(sc,w,api){scene=sc;W=w;A=api;cam=api.cam;try{signs('school');signs('city');ready=true;}catch(e){console.error(e);return;}
  $('busBtn').onclick=openPanel;$('busClose').onclick=closePanel;$('busPanel').onclick=e=>{if(e.target===$('busPanel'))closePanel();};$('rideSkip').onclick=skip;$('rideOff').onclick=off;for(const b of $('rideSpd').children)b.onclick=()=>rate(+b.dataset.v);addEventListener('resize',()=>{if(ST.on){mapInit();hudT=0;}});}
return{eyeOf,side,standAt,get rate(){return ST.on&&(ST.k==='ride'||ST.k==='call'||ST.k==='dwell')&&!ST.fading?ST.rate:1;},setRate:rate,off,init,update:dt=>ready&&update(dt),button:dt=>{if(ready)button(dt);},start,skip,quit,hide,closePanel,build,ROUTES,nextSeat(){if(ST.k==='ride'||ST.k==='dwell')seat((ST.seat+1)%4,true);},get on(){return ST.on;},get state(){return ST.k;},B,ST,
  note:'버스 모양·빠르기·신호 시간은 수업용으로 꾸민 것이다'};
})();
