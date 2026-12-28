/* 찻길을 오가는 차(35판: 신호와 횡단보도를 지킨다). 차 모양과 다니는 길은 꾸민 것(실제 교통량이 아니다).
   - 신호 건널목: 빨간불이면 정지선 앞에 선다. 노란불이면 설 수 있을 때만 선다. 이미 정지선을 넘었으면 멈추지 않고 빠져나간다.
   - 건널목에 사람이 있으면(신호가 있든 없든, 차 신호가 초록이어도) 다 건널 때까지 정지선 앞에서 기다린다.
   - 신호 없는 건널목: 다가가며 속도를 줄이고, 건너려는 사람이 있으면 선다.
   - 앞차와 간격을 두고 줄을 선다. 부드럽게 줄이고 부드럽게 출발한다.
   - 교차로에서 다른 차가 바로 앞을 가로지르면 기다린다(서로 기다리다 굳지 않게 6초가 지나면 천천히 나아간다).
   - 37판: 길 한가운데에서 다른 길을 가로지르는 자리(r.ix)에서는 먼저 닿는 차가 먼저 간다. 길목 바로 앞에는 차가 새로 나타나지 않는다.
   - 38판: 차 모양을 js/vehicles.js 로 옮겼다(세단, SUV, 승합차, 작은 화물차, 작은 전기차, 순찰차). 멈춤·간격·양보의 셈은 37판 그대로다(차 앞머리까지 2.4m로 본다. 새 모형은 가장 긴 화물차도 길이의 반이 2.4m라 이 범위 안에 든다).
   길을 따라가는 틀(road, s, dir, lane)과 멈춤 판단(plan)은 나중에 버스에도 그대로 쓸 수 있게 따로 두었다. */
(function(){
const T=THREE,N=14,cars=[];let W,list=[],ends=new Map(),seen=cars;      /* seen: 달리는 차와 버스(41판, Cars.guests). 앞차를 살필 때 함께 본다 */
const ek=(x,z)=>Math.round(x/2)+','+Math.round(z/2);
function prep(r){if(r.cum)return;r.cum=[0];for(let i=0;i+3<r.p.length;i+=2)r.cum.push(r.cum[r.cum.length-1]+Math.hypot(r.p[i+2]-r.p[i],r.p[i+3]-r.p[i+1]));r.len=r.cum[r.cum.length-1];r.xw=[];}
function at(r,s,out){const c=r.cum;let i=1;while(i<c.length-1&&c[i]<s)i++;const a=(i-1)*2,l=c[i]-c[i-1]||1,t=(s-c[i-1])/l,p=r.p;out.x=p[a]+(p[a+2]-p[a])*t;out.z=p[a+1]+(p[a+3]-p[a+1])*t;out.dx=(p[a+2]-p[a])/l;out.dz=(p[a+3]-p[a+1])/l;return out;}
/* 길 위에서 점과 가장 가까운 자리(길 따라 잰 거리와 떨어진 거리) */
function proj(r,x,z){let best=1e9,bs=0;for(let i=0;i+3<r.p.length;i+=2){const a=r.p[i],b=r.p[i+1],u=r.p[i+2]-a,v=r.p[i+3]-b,l=u*u+v*v;let t=l?((x-a)*u+(z-b)*v)/l:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(x-a-u*t,z-b-v*t);if(d<best){best=d;bs=r.cum[i/2]+Math.sqrt(l)*t;}}return[bs,best];}
/* 38판: 차 모양은 js/vehicles.js 에서 만든다(기운 앞유리, 둥근 바퀴, 등, 문 틈). 차 한 대는 세 덩어리:
   칠(차 색, 반짝임), 잔 것(유리·바퀴·등, 모든 차가 한 재료를 같이 씀), 브레이크등(멈추려 할 때 밝아짐). 바닥에는 옅은 그늘 한 장 */
let dMat=null,sTex=null;
function make(kind,col){const V=window.Vehicles.geos(kind),g=new T.Group();
  if(!dMat){dMat=new T.MeshPhongMaterial({vertexColors:true,specular:0x3a4046,shininess:70});
    const cv=document.createElement('canvas');cv.width=cv.height=64;const q=cv.getContext('2d'),gr=q.createRadialGradient(32,32,6,32,32,31);gr.addColorStop(0,'rgba(0,0,0,.5)');gr.addColorStop(.55,'rgba(0,0,0,.36)');gr.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=gr;q.fillRect(0,0,64,64);sTex=new T.CanvasTexture(cv);}
  const pm=new T.MeshPhongMaterial({color:col,vertexColors:true,specular:0x55595e,shininess:55}),rd=new T.MeshBasicMaterial({color:0x5a1210,vertexColors:false});
  const a=new T.Mesh(V.paint,pm),b=new T.Mesh(V.detail,dMat),k=new T.Mesh(V.brake,rd);a.castShadow=true;g.add(a,b,k);
  const sh=new T.Mesh(new T.PlaneGeometry(V.W+1.1,V.L+1.2),new T.MeshBasicMaterial({map:sTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));sh.rotation.x=-Math.PI/2;sh.position.y=.04;sh.renderOrder=1;g.add(sh);
  g.userData.brake=rd;g.userData.hl=V.L/2;g.userData.kind=kind;return g;}
const laneOf=(r,old)=>r.slow?r.w/4:r.one?(r.w>6?Math.sign(old||(Math.random()<.5?-1:1))*r.w/4:0):r.w/4;
function pick(r,dir){/* 이 길 끝에서 이어 갈 다음 길을 미리 고른다(앞의 건널목을 내다보려고) */
  const i=dir>0?r.p.length-2:0,x=r.p[i],z=r.p[i+1],o=at(r,dir>0?r.len:0,{}),hx=o.dx*dir,hz=o.dz*dir;let best=null,bs=-.2;
  const cand=[];for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const e of ends.get((Math.round(x/2)+i)+','+(Math.round(z/2)+j))||[]){const k=e.end?e.r.p.length-2:0;if(Math.hypot(e.r.p[k]-x,e.r.p[k+1]-z)<1.6)cand.push(e);}   /* 끝점이 조금 어긋난 길도 잇는다 */
  for(const e of cand){if(e.r===r)continue;if(e.end&&e.r.one)continue;const q=at(e.r,e.end?e.r.len:0,{}),d=e.end?-1:1,sc=(q.dx*d)*hx+(q.dz*d)*hz+Math.random()*.3;if(sc>bs){bs=sc;best=e;}}
  return best?{r:best.r,dir:best.end?-1:1}:null;}
function spawn(c,P,first){const near=list.filter(r=>P.x>r.b[0]-380&&P.x<r.b[2]+380&&P.z>r.b[1]-380&&P.z<r.b[3]+380);if(!near.length){c.g.visible=false;c.r=null;return;}
  for(let k=0;k<12;k++){const r=near[Math.floor(Math.random()*near.length)],dir=r.one||Math.random()<.5?1:-1,s=Math.random()*r.len,q=at(r,s,{}),d=Math.hypot(q.x-P.x,q.z-P.z);if(d<(first?25:110)||d>420)continue;
    /* 다른 차 바로 곁이나 건널목 위에는 나타나지 않는다 */
    if(seen.some(o=>o.r&&Math.hypot(o.x-q.x,o.z-q.z)<14)||r.xw.some(w=>Math.abs(w.s-s)<36))continue;
    /* 37판: 길이 끝나는 길목이나 다른 길을 가로지르는 자리 바로 앞에도 나타나지 않는다(다음 길의 빨간불 앞에서 설 거리가 모자라지 않게) */
    if((dir>0?r.len-s:s)<34||(r.ix||[]).some(k=>Math.abs(k.s-s)<30))continue;
    c.r=r;c.dir=dir;c.s=s;c.lane=laneOf(r,0);c.vmax=9+Math.random()*4;c.v=Math.min(c.vmax*.8,(r.fl&2)||Math.hypot(q.x,q.z)<260?6.5:99);c.nx=pick(r,dir);c.stuck=0;c.yaw=null;c.x=q.x;c.z=q.z;c.g.visible=true;return;}c.g.visible=false;c.r=null;}
const o={},o2={};
/* 앞으로 look 미터 안의 건널목을 차례로 본다(지금 길, 그리고 미리 골라 둔 다음 길까지). f(건널목, 건널목 가운데까지 거리) */
function ahead(c,look,f){const r=c.r;for(const w of r.xw){const d=(w.s-c.s)*c.dir;if(d>-8&&d<look)f(w.c,d);}
  const rest=c.dir>0?r.len-c.s:c.s;if(rest<look&&c.nx){const n=c.nx;for(const w of n.r.xw){const d=rest+(n.dir>0?w.s:n.r.len-w.s);if(d<look)f(w.c,d);}}}
/* 내 차로를 따라 al 미터 앞으로 갔을 때 그 자리와 q 사이의 옆 거리 */
function offLane(c,q,al){let r=c.r,d=c.dir,l=c.lane,s=c.s+al*d;if(s<0||s>r.len){const n=c.nx;if(!n)return 99;const m=s<0?-s:s-r.len;r=n.r;d=n.dir;l=laneOf(r,c.lane);if(m>r.len)return 99;s=d>0?m:r.len-m;}
  at(r,s,o2);const hx=o2.dx*d,hz=o2.dz*d,dx=q.x-(o2.x-hz*l),dz=q.z-(o2.z+hx*l);return Math.abs(dz*hx-dx*hz);}
/* 이 차가 지금 낼 수 있는 가장 큰 속도를 정한다 */
function plan(c,P,hx,hz){let v=(c.r.fl&2)||Math.hypot(c.x,c.z)<260?Math.min(c.vmax,6.5):c.vmax,why='';const TR=window.Traffic;
  if(c.r.slow)v=Math.min(v,c.r.slow);else if(c.rest<30&&c.nx&&c.nx.r.slow)v=Math.min(v,Math.sqrt(c.nx.r.slow*c.nx.r.slow+4*c.rest));      /* 43판: 작은 회전교차로 */
  const stopAt=(d,tag)=>{const q=d<=.4?0:Math.sqrt(2*2.6*(d-.4));if(q<v){v=q;why=tag;}};
  if(TR)ahead(c,48,(cw,d)=>{const line=d-(cw.dep/2+2.5)-2.4;      /* 차 앞머리가 정지선에 닿을 때까지 남은 거리 */
      if(line<-1.2){if(d>-cw.dep/2-2.4&&d<cw.dep/2+2.4&&TR.isBusy(cw)&&c.v<1.5)v=Math.min(v,0),why='ped';return;}          /* 이미 정지선을 넘었다: 그대로 빠져나간다(막 출발하려던 참이면 사람을 기다린다) */
      const g=cw.grp,toward=!g||g.list.length<2||((g.x-cw.x)*hx+(g.z-cw.z)*hz)>-2;                 /* 교차로로 들어가는 쪽의 건널목인가(나가는 쪽은 신호를 보지 않는다) */
      if(TR.isBusy(cw)||(!cw.sig&&TR.isWanted(cw))){stopAt(line,'ped');return;}
      if(cw.sig&&toward){const st=TR.get(cw);if(st.v==='R')stopAt(line,'red');else if(st.v==='Y'&&(line>c.v*c.v/7||line/Math.max(c.v,.5)>st.vr-.2))stopAt(line,'yellow');}      /* 노란불: 설 수 있으면 서고, 빨강이 되기 전에 정지선을 넘지 못할 것 같아도 선다 */
      else if(!cw.sig&&d<22&&d>0)v=Math.min(v,5.5);});
  for(const b of c.r.bp||[]){const d=(b-c.s)*c.dir;if(d>-3&&d<14)v=Math.min(v,3.6);}      /* 과속방지턱 앞에서는 천천히 */
  /* 앞차: 같은 쪽으로 가는 차와는 간격을 두고, 바로 앞을 가로지르는 차는 기다린다 */
  for(const q of seen){if(q===c||!q.r)continue;const dx=q.x-c.x,dz=q.z-c.z,al=dx*hx+dz*hz;
    if(al>-2&&al<=4.4&&Math.hypot(dx,dz)<3.4&&q.i<c.i&&!(c.push>0)){v=0;why='cross';continue;}      /* 두 길에서 한 자리로 나란히 끼어들 때: 번호가 늦은 차가 양보 */
    if(al<=0||al>26)continue;const lat=Math.abs(dz*hx-dx*hz),same=q.hx*hx+q.hz*hz;
    /* 37판: 가로로 선 차는 길이(4.2m)만큼 내 길을 막는다. 옆 여유 = 내 차 반 폭 + 그 차가 내 길을 가로지르는 반 길이 */
    const L=1+2.1*Math.sqrt(Math.max(0,1-same*same))+.9*Math.abs(same);
    if(same>.35){if(lat<2.1||q.bus&&al>7&&lat<7&&offLane(c,q,al)<1.7)stopAt(al-6.2,'car');}      /* 44판: 굽은 길에서는 앞에 선 버스가 옆으로 비껴 보여 늦게 섰다. 내 차로를 따라가 보고 버스가 그 위에 있으면 미리 선다 */else if(al<Math.max(9.5,6.5+c.v*c.v/5.2)&&lat<(al<9.5?Math.max(1.9,L):L*.85)&&q.v<=.8){stopAt(al-6,'car');      /* 40판: 빠르게 달릴 때는 그만큼 멀리서부터 본다(전에는 9.5m 안에서만 보아 늦게 섰다) */
      if(why==='car')why='carx';}      /* 바로 앞을 가로막고 서 있는 차 */
    else if(al<9.5&&lat<2.6&&!(c.push>0)&&(q.v>.8||q.i<c.i))stopAt(al-6,'cross');
    else if(c.push>0&&al<7&&lat<Math.max(2.2,L)&&!(q.push>0&&q.i>c.i))stopAt(al-5,'car');}      /* 오래 기다리다 밀고 나갈 때도 바로 앞의 차와는 겹치지 않는다 */
  /* 41판: 버스가 끼어드는 자리(claim)에서는 설 수 있는 차가 미리 서서 비켜 준다 */
  for(const q of window.Cars.guests)if(q.claim&&!(c.push>0)&&!(q.claim.hx!==undefined&&q.claim.hx*hx+q.claim.hz*hz<.5)){{const ex=c.x-q.x,ez=c.z-q.z;if(q.hx*hx+q.hz*hz>.6&&ex*q.hx+ez*q.hz>0&&Math.abs(ez*q.hx-ex*q.hz)<2.6)continue;}/* 42판: 버스 바로 앞에서 같은 쪽으로 가던 차는 서지 않고 비켜 나간다 */const dx=q.claim.x-c.x,dz=q.claim.z-c.z,al=dx*hx+dz*hz-8.5;if(al>-1&&al<36&&Math.abs(dz*hx-dx*hz)<6&&al>c.v*c.v/6.5-1)stopAt(al,'bus');}
  /* 같은 길목으로 모여드는 다른 길의 차: 길목에 더 가까운 차가 먼저 가고, 나는 길목 6m 앞에서 기다린다(같이 들어가 겹치지 않게) */
  if(c.rest<30&&!(c.push>0))for(const q of cars){if(q===c||!q.r||(q.r===c.r&&q.dir===c.dir)||q.rest>30||Math.hypot(q.ex-c.ex,q.ez-c.ez)>3)continue;if(q.rest<c.rest-1||(Math.abs(q.rest-c.rest)<=1&&q.i<c.i)){stopAt(c.rest-7,'cross');break;}}
  /* 내 길이 끝나는 길목(큰길에 붙는 곳)으로 다른 길의 차가 지나가는 중이면 길목 앞에서 기다린다 */
  if(c.rest<26&&c.rest>5&&!(c.push>0))for(const q of seen){const bus=!!q.bus;if(q===c||!q.r||q.r===c.r||(q.v<.5&&!bus))continue;const dx=c.ex-q.x,dz=c.ez-q.z,dd=Math.hypot(dx,dz);if(dd<(bus?11:9)+q.v*(bus?3.4:2.4)&&(bus||Math.hypot(q.ex-c.ex,q.ez-c.ez)>3)&&dx*q.hx+dz*q.hz>-4&&Math.abs(dz*q.hx-dx*q.hz)<7){stopAt(c.rest-7,'cross');break;}}
  /* 37판: 길 한가운데에서 다른 길을 가로지를 때: 그 자리에 먼저 닿는 차가 있으면 가로지르기 전에 기다린다(먼저 닿는 차가 먼저, 비슷하면 번호가 빠른 차가 먼저) */
  if(!(c.push>0)){const chk=(k,d)=>{const hw=(k.o.w||7)/2+2.6;if(d<hw-1.5||d>30)return false;const tm=d/Math.max(c.v,2);
      /* 42판: 가로지르는 길로 버스가 지나가는 중이면 그 앞에서 기다린다(버스는 길 번호가 없어 아래 셈에 들지 않는다) */
      const bus=window.Cars.guests[1];if(bus){const p=at(k.o,k.so,o2),dx=p.x-bus.x,dz=p.z-bus.z,al=dx*bus.hx+dz*bus.hz;if(Math.abs(dz*bus.hx-dx*bus.hz)<6&&al>-9&&al<(bus.v>.5?14+bus.v*3:5)&&d-hw>c.v*c.v/11-1){stopAt(d-hw,'cross');return true;}}
      for(const q of cars){if(q===c||!q.r)continue;let dq;if(q.r===k.o)dq=(k.so-q.s)*q.dir;else if(q.nx&&q.nx.r===k.o&&q.rest<30)dq=q.rest+(q.nx.dir>0?k.so:k.o.len-k.so);else continue;      /* 그 길에 있거나 곧 그 길로 들어설 차 */
        if(dq<-6||dq>10+q.v*3)continue;const tq=Math.max(0,dq)/Math.max(q.v,2);if(dq<k.hq-1.5||tq<tm-.3||(Math.abs(tq-tm)<=.3&&q.i<c.i)){stopAt(d-hw,'cross');return true;}}return false;};
    let hit=false;if(c.r.ix)for(const k of c.r.ix){k.hq=(c.r.w||7)/2+2.6;if(chk(k,(k.s-c.s)*c.dir)){hit=true;break;}}
    if(!hit&&c.nx&&c.nx.r.ix&&c.rest<30)for(const k of c.nx.r.ix){k.hq=(c.nx.r.w||7)/2+2.6;if(chk(k,c.rest+(c.nx.dir>0?k.s:c.nx.r.len-k.s)))break;}}
  /* 건널목이 아닌 곳이라도 사람이 바로 앞에 있으면 선다 */
  /* 39판: 높이가 다른 사람(다리 위의 차에게 다리 밑의 사람, 또는 그 반대)은 '바로 앞'이 아니다. 전에는 다리 밑을 걷는 주인공 때문에 다리 위의 차가 섰다 */
  {const px=P.x-c.x,pz=P.z-c.z,al=px*hx+pz*hz;if(al>0&&al<13&&Math.abs(pz*hx-px*hz)<2.6&&!(P.y!==undefined&&Math.abs(P.y-W.hillAt(c.x,c.z))>2.2))stopAt(al-4.5,'ped');}
  /* 40판: 찻길을 건너는 보행자 앞에서도 선다(전에는 주인공만 보았다. 신호 없는 골목 건널목에서 차가 보행자를 지나쳤다) */
  if(window.Life)for(const q of Life.people){if(!q.onRoad)continue;const px=q.px-c.x,pz=q.pz-c.z,al=px*hx+pz*hz;if(al>0&&al<14&&Math.abs(pz*hx-px*hz)<2.3&&Math.abs(q.y-W.hillAt(c.x,c.z))<2.2)stopAt(al-4.3,'ped');}
  c.why=why;return v;}
window.Cars={
  init(scene,w){W=w;list=W.roads.filter(r=>r.k>=1&&r.k<=3&&r.p.length>=4);   /* 다리도 땅 높이로 놓여 있어 그대로 달린다 */
    /* 40판: 회전교차로(둥글게 한 바퀴 도는 길)의 옆구리에 끝이 닿는 길은, 차가 쓰는 목록에서만 끝을 고리 바깥까지 줄인다.
       전에는 그 길 끝까지 온 차가 고리 안에 코를 들이민 채 서서, 고리를 돌던 차와 서로 기다리다 차들이 겹쳐 쌓였다((342,157) 회전교차로) */
    {const ring=list.filter(r=>{const p=r.p,n=p.length;return n>=12&&r.one&&Math.hypot(p[0]-p[n-2],p[1]-p[n-1])<1;});
      const cutEnd=(p,m)=>{p=p.slice();for(let l=m;p.length>4;){const n=p.length,x=p[n-4],z=p[n-3],d=Math.hypot(p[n-2]-x,p[n-1]-z);if(d>l){p[n-2]-=(p[n-2]-x)*l/d;p[n-1]-=(p[n-1]-z)*l/d;return p;}l-=d;p.length=n-2;}return p;},rev=p=>{const q=[];for(let i=p.length-2;i>=0;i-=2)q.push(p[i],p[i+1]);return q;};
      list=list.map(r=>{if(ring.includes(r))return r;let p=r.p;for(let e=0;e<2;e++){const x=p[p.length-2],z=p[p.length-1];for(const q of ring){if(Math.hypot(q.p[0]-x,q.p[1]-z)<1.6)continue;let hit=false;for(let i=2;i<q.p.length-2;i+=2)if(Math.hypot(q.p[i]-x,q.p[i+1]-z)<1.2)hit=true;if(hit){p=cutEnd(p,(q.w+r.w)/2+4);break;}}p=rev(p);}
        return p.length===r.p.length&&p.every((v,i)=>v===r.p[i])?r:Object.assign({},r,{p,cum:null});});}
    /* 43판: 회전교차로의 반쪽만 일방통행으로 나뉘어 있고 나머지 반쪽이 두 방향 길의 끝부분인 곳(파크아너스 앞):
       차가 쓰는 목록에서만 그 끝부분을 떼어 일방통행으로 만들고, 고리는 바깥 차로 한 줄로 천천히(slow) 돈다. 전에는 차가 고리를 거꾸로 들어와 끝에서 되돌다가 버스와 마주 섰다 */
    {const near=(p,i,q,j)=>Math.hypot(p[i]-q[j],p[i+1]-q[j+1])<1.2,box=p=>{const x=p.filter((_,i)=>i%2===0),z=p.filter((_,i)=>i%2);return[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)];},rv=p=>{const q=[];for(let i=p.length-2;i>=0;i-=2)q.push(p[i],p[i+1]);return q;},plen=p=>{let l=0;for(let i=2;i<p.length;i+=2)l+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]);return l;};
      for(const A of list.filter(r=>r.one&&plen(r.p)<160))for(let k=0;k<list.length;k++){const B=list[k];if(B===A||B.one)continue;const n=A.p.length;
        for(const p of[B.p,rv(B.p)]){const m=p.length;if(!near(p,m-2,A.p,n-2))continue;let c=-1;for(let i=2;i<m-2;i+=2)if(near(p,i,A.p,0))c=i;if(c<0)continue;
          const main=p.slice(0,c+2),half=rv(p.slice(c));list[k]=Object.assign({},B,{p:main,b:box(main),cum:null});list.push(Object.assign({},B,{p:half,b:box(half),one:1,slow:4.6,cum:null}));list[list.indexOf(A)]=Object.assign({},A,{slow:4.6,cum:null});break;}}}
    for(const r of list){prep(r);const n=r.p.length;for(const[i,end]of[[0,0],[n-2,1]]){const k=ek(r.p[i],r.p[i+1]);(ends.get(k)||ends.set(k,[]).get(k)).push({r,end});}}
    /* 길마다 그 위에 놓인 건널목과 자리(길 따라 잰 거리) */
    for(const b of W.D.bumps||[])for(const r of list){const x=b[0]/10,z=b[1]/10;if(x<r.b[0]-3||x>r.b[2]+3||z<r.b[1]-3||z>r.b[3]+3)continue;const q=proj(r,x,z);if(q[1]<2.5)(r.bp=r.bp||[]).push(q[0]);}
    for(const c of W.CW||[])for(const r of list){if(c.x<r.b[0]-3||c.x>r.b[2]+3||c.z<r.b[1]-3||c.z>r.b[3]+3)continue;const q=proj(r,c.x,c.z);if(q[1]>2.5)continue;at(r,q[0],o2);if(Math.abs(o2.dx*c.ux+o2.dz*c.uz)>.75)r.xw.push({c,s:q[0]});}
    /* 37판: 끝이 아닌 자리에서 서로 가로지르는 두 길(작은 길이 큰길의 한쪽 줄을 건너는 곳)을 찾아 둔다. ix: [내 길 위 자리, 상대 길, 상대 길 위 자리] */
    for(let a=0;a<list.length;a++)for(let b=a+1;b<list.length;b++){const A=list[a],B=list[b];if(A.b[0]>B.b[2]||B.b[0]>A.b[2]||A.b[1]>B.b[3]||B.b[1]>A.b[3])continue;
      for(let i=0;i+3<A.p.length;i+=2)for(let j=0;j+3<B.p.length;j+=2){const ax=A.p[i],az=A.p[i+1],ux=A.p[i+2]-ax,uz=A.p[i+3]-az,bx=B.p[j],bz=B.p[j+1],vx=B.p[j+2]-bx,vz=B.p[j+3]-bz,den=ux*vz-uz*vx;if(Math.abs(den)<1e-6)continue;
        const t=((bx-ax)*vz-(bz-az)*vx)/den,u=((bx-ax)*uz-(bz-az)*ux)/den;if(t<0||t>1||u<0||u>1)continue;const sa=A.cum[i/2]+Math.hypot(ux,uz)*t,sb=B.cum[j/2]+Math.hypot(vx,vz)*u;
        if(sa<4||sa>A.len-4||sb<4||sb>B.len-4)continue;if((A.ix||[]).some(k=>k.o===B&&Math.abs(k.s-sa)<3))continue;(A.ix=A.ix||[]).push({s:sa,o:B,so:sb});(B.ix=B.ix||[]).push({s:sb,o:A,so:sa});}}
    list=list.filter(r=>r.len>40);const cols=[0xf2f2f0,0xe9eaec,0x3a3f46,0x8a9096,0xc0c4c8,0xb8322c,0x2f5fa8,0x4a5868,0xf2f2f0,0xd8d2c4,0x6f7f8c,0xf4f4f2,0x2f6f58,0xf2f2f0],kinds=['sedan','suv','sedan2','van','sedan','ev','suv','sedan2','truck','sedan','suv','police','ev','van'];
    for(let i=0;i<N;i++){const g=make(kinds[i%kinds.length],cols[i%cols.length]);g.visible=false;scene.add(g);cars.push({i,g,hl:g.userData.hl,kind:g.userData.kind,r:null,wait:Math.random()*4,v:0,x:0,z:0,hx:0,hz:1,stuck:0});}},
  guests:[],get all(){return this.guests.length?cars.concat(this.guests):cars;},
  update(dt,P){seen=this.all;for(const c of cars)if(c.r){const r=c.r,ei=c.dir>0?r.p.length-2:0;c.ex=r.p[ei];c.ez=r.p[ei+1];c.rest=c.dir>0?r.len-c.s:c.s;}
    for(const c of cars){if(!c.r){c.wait-=dt;if(c.wait<=0){c.wait=1+Math.random()*4;spawn(c,P,false);}continue;}
      at(c.r,c.s,o);const hx=o.dx*c.dir,hz=o.dz*c.dir,x=o.x-hz*c.lane,z=o.z+hx*c.lane,d=Math.hypot(P.x-x,P.z-z);c.x=x;c.z=z;c.hx=hx;c.hz=hz;
      if(d>460){c.r=null;c.g.visible=false;continue;}
      const tv=plan(c,P,hx,hz),dv=tv-c.v;c.v+=dv>0?Math.min(dv,2.4*dt):Math.max(dv,-(tv<.1&&c.v>3?8:5)*dt);if(c.v<.03)c.v=0;
      if(c.push>0)c.push-=dt;if(c.v<.2&&c.why==='cross'){c.stuck+=dt;if(c.stuck>6){c.push=4;c.stuck=0;}}else if(c.v<.2&&c.why==='carx'){c.stuck+=dt;if(c.stuck>40){c.push=4;c.stuck=0;}}else c.stuck=0;
      c.g.userData.brake.color.setHex(dv<-.4||c.v===0?0xff2a1e:0x5a1210);
      c.s+=c.v*dt*c.dir;c.g.position.set(x,W.hillAt(x,z),z);
      /* 방향은 부드럽게 돌린다(길이 바뀔 때 홱 돌지 않게) */
      {const ty=Math.atan2(hx,hz);if(c.yaw===null)c.yaw=ty;let q=ty-c.yaw;q=Math.atan2(Math.sin(q),Math.cos(q));c.yaw+=q*Math.min(1,dt*5);c.g.rotation.y=c.yaw;}
      if(c.s>c.r.len||c.s<0){const n=c.nx||pick(c.r,c.dir);
        if(n){c.r=n.r;c.dir=n.dir;c.s=n.dir>0?0:n.r.len;c.lane=laneOf(n.r,c.lane);c.nx=pick(c.r,c.dir);}
        else if(d>120||c.r.one){c.r=null;c.g.visible=false;c.wait=1+Math.random()*3;}      /* 막다른 길: 멀리 있을 때만 사라진다 */
        /* 40판: 먼저 돌아 나가는 차가 아직 길 끝에 있으면 기다렸다가 돈다(전에는 두 대가 한자리에서 돌아 겹쳤다) */
        else if(cars.some(q=>q!==c&&q.r===c.r&&q.dir===-c.dir&&Math.abs(q.s-c.s)<8)){c.s=Math.max(0,Math.min(c.r.len,c.s));c.v=0;}
        else{c.dir=-c.dir;c.s=Math.max(0,Math.min(c.r.len,c.s));c.nx=pick(c.r,c.dir);c.v=0;}}}},   /* 가까이서는 사라지지 않고 돌아 나온다 */
  list:cars,get roads(){return list;}};
})();
