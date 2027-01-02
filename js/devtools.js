/* 개발자용 검사 도구(35판). 보통 화면에는 아무것도 나오지 않는다.
   주소 끝에 ?dev=terrain 을 붙이면 땅 높이 문제 자리에 색 기둥을 세우고, 콘솔에 표를 찍는다.
   콘솔에서는 DevTools.terrain() 이 목록을 돌려준다(건물 이름, 좌표, 문제 종류, 높이 차, 심각도, 검토 상태).
   심각도: 3 빨강(꼭 고칠 것), 2 주황(눈에 띔), 1 노랑(작음). 검토 상태는 처음에 모두 '미검토'. */
window.DevTools=(function(){
/* 40판: 시설물마다 고유 ID(kind:이름@x,z)를 붙이고, 갈래(cls)와 까닭(why)을 함께 적는다.
   예전에는 건물을 모양 이름(b.lm)으로만 찾아서, 같은 모양의 건물이 여럿이면 다른 건물의 앞면과 바닥을 짝지어 헛경고가 났다(greenroof, annex, terrace, rampbox …).
   갈래: 실제 매몰 / 실제 공중 부양 / 정상 경사 / 정상적인 다리·터널 높이 차 / 잘못된 판정 / 확인 필요 */
/* 눈으로 보고 갈래를 정한 자리(id: [갈래, 까닭]) */
const SEEN={'road:찻길1082@618,659':['slope','학교에서 900m 떨어진 막다른 길 끝의 도는 곳. 고른 비탈(약 6%) 위에서 길이 둥글게 돌아 오르막이 내리막으로 바뀐 것뿐이다(40판에서 높이 자료 확인)']};
const CLS={bury:'실제 매몰',float:'실제 공중 부양',slope:'정상 경사',bridge:'정상적인 다리·터널 높이 차',ask:'확인 필요'};
/* 건물 벽이 땅까지 내려와 있는가: 둘레를 따라 바깥 1.6m 에서 안쪽으로, 땅 위 15cm 높이로 빛을 쏘아 벽(또는 기단)에 닿는지 본다. 닿지 않은 자리의 몫을 돌려준다 */
let MS=null;const RC=new THREE.Raycaster(),V1=new THREE.Vector3(),V2=new THREE.Vector3();
function gap(b){const W=window.World,g=b.g[0],n=g.length/2;let tot=0,miss=0,ar=0;for(let i=0,j=n-1;i<n;j=i++)ar+=g[2*j]*g[2*i+1]-g[2*i]*g[2*j+1];const sg=ar>0?1:-1;
  if(!MS){MS=[];Explore.scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.geometry&&o.geometry.attributes.position&&o.renderOrder>=-1&&!o.userData.walker){if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();MS.push(o);}});}
  const cx=(b.b[0]+b.b[2])/2,cz=(b.b[1]+b.b[3])/2,R=Math.hypot(b.b[2]-b.b[0],b.b[3]-b.b[1])/2+4,near=MS.filter(o=>{const s=o.geometry.boundingSphere;return Math.hypot(s.center.x-cx,s.center.z-cz)<s.radius+R;});
  for(let i=0;i<n;i++){const k=(i+1)%n,ax=g[2*i],az=g[2*i+1],ux=g[2*k]-ax,uz=g[2*k+1]-az,l=Math.hypot(ux,uz);if(l<2)continue;for(const t of l>16?[.2,.5,.8]:[.5]){const x=ax+ux*t,z=az+uz*t,nx=uz/l*sg,nz=-ux/l*sg,ox=x+nx*1.6,oz=z+nz*1.6;const y=W.hillAt(x+nx*.3,z+nz*.3)+.15;V1.set(ox,y,oz);V2.set(-nx,0,-nz);RC.set(V1,V2);RC.near=0;RC.far=3.4;const sv=near.map(o=>o.material.side);near.forEach(o=>{if(!Array.isArray(o.material))o.material.side=2;});const h=RC.intersectObjects(near,false);near.forEach((o,q)=>{if(!Array.isArray(o.material))o.material.side=sv[q];});tot++;if(!h.length)miss++;}}
  return tot?miss/tot:0;}
function terrain(o){o=o||{};const deep=o.deep!==false&&!!window.Explore,W=window.World,out=[],ids=new Set();
  const add=(kind,name,type,x,z,v,sev,cls,why)=>{let id=kind+':'+name+'@'+Math.round(x)+','+Math.round(z),k=2;while(ids.has(id+type))id=id.replace(/(#\d+)?$/,'#'+k++);ids.add(id+type);if(SEEN[id]){cls=CLS[SEEN[id][0]];why=SEEN[id][1];}const q={id,type,name,x:Math.round(x),z:Math.round(z),v:+v.toFixed(2),sev,cls:cls||CLS.ask,why:why||'',status:cls===CLS.bury||cls===CLS.float?'고칠 것':cls&&cls!==CLS.ask?'검토함':'미검토'};out.push(q);return q;};
  const R=W.D.r;
  /* 1) 건물: 바닥과 땅의 차이 */
  for(const b of W.blds){if(b.y0===undefined||b.sunk)continue;const x=(b.b[0]+b.b[2])/2,z=(b.b[1]+b.b[3])/2;if(x*x+z*z>R*R)continue;const nm=b.lm||b.n||b.cn||b.t,bury=b.gh-b.y0,fl=b.y0-b.gl;
    if(bury>.3)add('bld',nm,'건물이 땅에 묻힘',x,z,bury,bury>.8?3:2,CLS.bury);
    if(fl>1.2){const m=deep?gap(b):0,q=add('bld',nm,'건물 바닥이 땅보다 높음(기단)',x,z,fl,fl>3.5?3:fl>2?2:1,m>.34?CLS.ask:CLS.slope,m>.34?'벽 밑이 빈 자리 '+Math.round(m*100)+'%(필로티인지 눈으로 볼 것)':'비탈에 선 건물: 벽이나 기단이 낮은 쪽 땅까지 내려와 있다');q.miss=+m.toFixed(2);}}
  /* 2) 따로 지은 건물의 정문 앞: 문 앞 2m와 6m 자리의 땅이 바닥과 맞는가(건물마다 자기 앞면과 짝짓는다) */
  for(const b of W.blds){const f=b.front||(window.Landmarks&&(b.lm==='civic'||b.lm==='emart')&&Landmarks.fronts[b.lm]);if(!f||b.y0===undefined||Math.hypot(f.x,f.z)>R)continue;let w=null;const y2=W.hillAt(f.x+f.nx*2,f.z+f.nz*2)-b.y0;for(const d of[2,6]){const y=W.hillAt(f.x+f.nx*d,f.z+f.nz*d)-b.y0;if(Math.abs(y)>.25&&(!w||Math.abs(y)>Math.abs(w.y)))w={y,d};}
    if(w&&!b.sunk)/* 45판: 땅에 일부 묻힌 건물(잔디 지붕 건물)은 문을 그리지 않는다 */add('front',b.lm,w.y>0?'출입구 앞 땅이 바닥보다 높음':'출입구가 땅에서 뜸',f.x,f.z,w.y,Math.abs(w.y)>.6?3:2,...(Math.abs(y2)<=.25?[CLS.slope,'문 바로 앞은 바닥과 맞고, 6m 앞부터 비탈']
      :b.lm==='rampcover'?[CLS.slope,'지하주차장 들머리 지붕의 옆면(문 없음)']:(b.lm==='terrace'||b.lm==='annex')&&y2<0?(y2<-1.3?[CLS.slope,'비탈 쪽 면(문을 두지 않음). 벽 밑단이 땅까지 닿는다']:[CLS.slope,'문 앞에 디딤 계단을 놓음(40판에서 고침)']):b.lm==='terrace'&&y2<.5?[CLS.slope,'앞마당이 문턱보다 조금 높은 비탈']:[CLS.ask,'문 앞 '+w.d+'m']));}
  /* 3) 찻길: 가파른 곳, 경사가 갑자기 바뀌는 곳, 건물·물과 겹치는 곳. 이어진 자리는 한 건으로 묶는다 */
  W.roads.forEach((r,ri)=>{if(r.k>4)return;const p=r.p;let last=null,lu=null,run=null;const nm=r.name||(r.k<=3?'찻길':'작은 길')+ri;
    const end=()=>{if(run){const u=Math.abs(run.hi-run.lo)<6||run.n<3;add('road',nm,'찻길이 가파름(%)',run.x,run.z,run.v,Math.abs(run.v)>14?3:2,u?CLS.slope:CLS.ask,'길이 '+Math.round(run.len)+'m 에 걸쳐 고른 비탈(지형 자료의 산비탈을 따라간다)');run=null;}};
    for(let i=0;i+3<p.length;i+=2){const l=Math.hypot(p[i+2]-p[i],p[i+3]-p[i+1]);if(l<.01)continue;const ux=(p[i+2]-p[i])/l,uz=(p[i+3]-p[i+1])/l,n=Math.max(1,Math.round(l/10));if(lu&&lu[0]*ux+lu[1]*uz<0){last=null;end();}lu=[ux,uz];      /* 길이 뒤로 접히는 끝(한 바퀴 돌아 나오는 자리)에서는 같은 비탈을 거꾸로 재므로 비교하지 않는다 */
      for(let k=0;k<n;k++){const x=p[i]+(p[i+2]-p[i])*k/n,z=p[i+1]+(p[i+3]-p[i+1])*k/n,x2=p[i]+(p[i+2]-p[i])*(k+1)/n,z2=p[i+1]+(p[i+3]-p[i+1])*(k+1)/n;if(x*x+z*z>R*R){end();last=null;continue;}
        const g=(W.hillAt(x2,z2)-W.hillAt(x,z))/(l/n)*100;if(r.k<=3&&!r.br){
          if(Math.abs(g)>10){if(!run||run.v*g<0){end();run={x,z,v:g,lo:g,hi:g,len:0,n:0};}if(Math.abs(g)>Math.abs(run.v)){run.v=g;run.x=x;run.z=z;}run.lo=Math.min(run.lo,g);run.hi=Math.max(run.hi,g);run.len+=l/n;run.n++;}else end();
          if(last!==null&&Math.abs(g-last)>7){const nb=W.roads.some(q=>q.br&&q.k<=3&&[[0,1],[q.p.length-2,q.p.length-1]].some(e=>Math.hypot(q.p[e[0]]-x,q.p[e[1]]-z)<35));add('road',nm,'찻길 경사가 갑자기 바뀜(%p)',x,z,g-last,Math.abs(g-last)>11?3:2,nb?CLS.bridge:CLS.ask,nb?'다리로 올라서는 이음 자리':'');}}
        last=g;
        if(!r.br){const b=W.inBuilding(x,z,0);if(b&&b.t!=='park')add('road',nm+' / '+(b.lm||b.n||b.t),'길이 건물과 겹침',x,z,0,r.k<=3?3:1,b.lm==='brickramp'||b.lm==='rampcover'?CLS.slope:CLS.ask);}}}end();});
  /* 4) 횡단보도: 양 끝과 그 밖 인도 사이의 턱 */
  for(const c of W.D.cross){const x=c[0]/10,z=c[1]/10,a=c[2]*Math.PI/180,w=c[3]/20,vx=-Math.sin(a),vz=Math.cos(a);for(const s of[-1,1]){const y0=W.hillAt(x+vx*w*s,z+vz*w*s),y1=W.hillAt(x+vx*(w+2.5)*s,z+vz*(w+2.5)*s);{let wall=false;for(let t=.4;t<=2.5;t+=.3)if(W.blocked(x+vx*(w+t)*s,z+vz*(w+t)*s)){wall=true;break;}if(wall)continue;}      /* 인도 바로 뒤가 축대나 담이면 턱이 아니다 */
    if(Math.abs(y1-y0)>.35){let st=0;for(let t=0;t<2.5;t+=.25)st=Math.max(st,Math.abs(W.hillAt(x+vx*(w+t+.25)*s,z+vz*(w+t+.25)*s)-W.hillAt(x+vx*(w+t)*s,z+vz*(w+t)*s)));add('cross',c[6]||'','횡단보도 끝과 인도 사이 높이 차',x+vx*w*s,z+vz*w*s,y1-y0,Math.abs(y1-y0)>.7?3:2,st<.12?CLS.slope:CLS.ask,'25cm 마다 잰 가장 큰 턱 '+st.toFixed(2)+'m');}}}
  out.sort((a,b)=>b.sev-a.sev||Math.abs(b.v)-Math.abs(a.v));return out;}
function summary(list,by){const o={};for(const q of list){const k=q[by||'type'];o[k]=o[k]||[0,0,0,0];o[k][0]++;o[k][q.sev]++;}return o;}
function show(scene){const list=terrain(),W=window.World,col=[0,0xf2d03b,0xf28c28,0xe23b3b],g=new THREE.CylinderGeometry(.35,.35,1,6);g.translate(0,.5,0);
  for(const q of list){const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:col[q.sev]}));m.position.set(q.x,W.hillAt(q.x,q.z),q.z);m.scale.y=6+q.sev*5;scene.add(m);}
  console.table(list.slice(0,200));console.log('땅 검사:',list.length,'건',JSON.stringify(summary(list)));return list;}
/* 횡단보도 검사(35판): 양 끝에 설 수 있는가, 건너는 길이 막히지 않는가, 끝 바로 앞을 가로등이나 신호등 기둥이 막는가, 신호등 연결이 맞는가 */
function crosswalks(){const W=window.World,D=W.D,out=[],add=(type,id,x,z,v,sev)=>out.push({type,name:id,x:+x.toFixed(1),z:+z.toFixed(1),v,sev});
  const sv=new Map(),sp=new Map();for(const s of D.sigV||[]){const k=s[s.length-1];sv.set(k,(sv.get(k)||0)+1);}for(const s of D.sigP||[]){const k=s[s.length-1];sp.set(k,(sp.get(k)||0)+1);}
  const poles=[];for(const l of D.rlamps||[])poles.push([l[0]/10,l[1]/10]);for(const l of D.lamps||[])poles.push([l[0]/10,l[1]/10]);
  for(const c of W.CW){const nx=-c.uz,nz=c.ux;if(Math.hypot(c.x,c.z)>D.r-40)continue;      /* 다닐 수 있는 원 밖의 것은 보지 않는다 */
    for(const s of[-1,1]){let ok=false,ex=0,ez=0;for(const d of[.8,1.6,2.6]){ex=c.x+nx*(c.w/2+d)*s;ez=c.z+nz*(c.w/2+d)*s;if(!W.blocked(ex,ez)&&!W.onRoad(ex,ez)){ok=true;break;}}
      if(!ok)add('횡단보도 끝에 설 자리가 없음',c.id,ex,ez,0,3);
      for(const q of poles)if(Math.hypot(q[0]-(c.x+nx*(c.w/2+.9)*s),q[1]-(c.z+nz*(c.w/2+.9)*s))<.7){add('횡단보도 끝 바로 앞에 기둥',c.id,q[0],q[1],0,1);break;}}
    for(let t=-c.w/2;t<=c.w/2;t+=1){const x=c.x+nx*t,z=c.z+nz*t;if(W.blocked(x,z)){add('횡단보도 위가 막힘',c.id,x,z,0,3);break;}if(W.onRoad(x,z)){add('횡단보도 위인데 찻길로 막힘',c.id,x,z,0,3);break;}}
    if(c.sig&&!sp.get(c.id))add('신호 횡단보도인데 보행 신호등이 없음',c.id,c.x,c.z,0,2);if(c.sig&&!sv.get(c.id))add('신호 횡단보도인데 차량 신호등이 없음',c.id,c.x,c.z,0,1);
    if(!c.sig&&(sp.get(c.id)||sv.get(c.id)))add('신호 없는 횡단보도에 신호등이 달림',c.id,c.x,c.z,0,3);}
  for(const k of sv.keys())if(!W.cwById.get(k))add('차량 신호등이 없는 횡단보도를 가리킴',k,0,0,0,3);for(const k of sp.keys())if(!W.cwById.get(k))add('보행 신호등이 없는 횡단보도를 가리킴',k,0,0,0,3);
  out.sort((a,b)=>b.sev-a.sev);return out;}
/* 풀·꽃·갈대 자리 검사(38판): 심는 규칙(Life.plantAt)이 심겠다고 한 자리를, 규칙과 따로 적은 '심으면 안 되는 곳' 목록으로 다시 본다.
   rad: 학교에서 이 거리 안을 본다(기본 1300m). step: 몇 칸마다 하나씩 볼지(기본 2: 2.2m 간격). 돌려주는 값: {seen, planted, reed, bad:{종류:건수}, list:[앞 60건]} */
function plants(rad=1300,step=2){const W=window.World,L=window.Life,S=1.1,out={seen:0,planted:0,reed:0,grass:0,flower:0,bad:{},list:[]},rnd=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);},n=Math.ceil(rad/S),
    add=(t,k,x,z)=>{out.bad[t]=(out.bad[t]||0)+1;if(out.list.length<60)out.list.push({type:t,kind:k,x:+x.toFixed(1),z:+z.toFixed(1)});},PAVED={parking:1,plaza:1,turf:1,turfD:1,teal:1,rubberK:1,sandD:1,courtB:1,school:1,pitch:1,rubber:1,rubberD:1,rubber2:1,rubberR:1,rubberG:1,rubberY:1,rubberO:1,rubberM:1,clay:1,sand:1,play:1,deck:1,asph:1,tar:1,rubberV:1,cream:1,tan:1,stepA:1,stepB:1,dirt:1,comm:1,indus:1,water:1,isle:0};
  for(let gx=-n;gx<=n;gx+=step)for(let gz=-n;gz<=n;gz+=step){const h=rnd(gx,gz),x=(gx+rnd(gx+.5,gz))*S,z=(gz+rnd(gx,gz+.5))*S;if(x*x+z*z>rad*rad)continue;out.seen++;const p=L.plantAt(x,z,gx,gz,h);if(!p)continue;out.planted++;out[p.k]++;
    if(W.rawRoad(x,z))add('찻길 위',p.k,x,z);const nr=W.nearRoad(x,z,16);
    /* 38판: 찻길은 '가장 가까운 길'과 따로 본다(좁은 산책길이 더 가까우면 다리 위 인도의 갈대를 놓쳤다) */
    {const nc=W.nearRoad(x,z,16,r=>r.k<=3);if(nc&&nc.d<nc.r.w/2+Math.max(nc.r.sl||0,nc.r.sr||0)+.3)add('인도·자전거길 위',p.k,x,z);}
    if(nr){const r=nr.r;if(r.k>=4&&nr.d<r.w/2)add(r.deck?'데크·계단 위':'산책길·골목 위',p.k,x,z);}
    const k=L.kindAt(x,z);if(PAVED[k])add('포장된 곳('+k+')',p.k,x,z);if(W.inClear(x,z))add('차 드나드는 앞마당',p.k,x,z);if(W.deckAt(x,z)!==undefined)add('데크·계단 위',p.k,x,z);if(W.inBuilding(x,z,.8))add('건물 벽 바로 앞',p.k,x,z);if(W.cwAt(x,z))add('횡단보도 위',p.k,x,z);
    for(const s of W.D.stops||[])if(Math.abs(s[0]/10-x)<2.5&&Math.abs(s[1]/10-z)<2.5){add('정류장',p.k,x,z);break;}
    if(p.k==='reed'){let wet=false;for(let a=0;a<12&&!wet;a++)for(const d of[2,4,5.2])if(W.inWater(x+Math.cos(a*.5236)*d,z+Math.sin(a*.5236)*d)){wet=true;break;}if(!wet)add('물가가 아닌 곳의 갈대',p.k,x,z);}}
  return out;}
try{if(new URLSearchParams(location.search).get('dev')==='terrain'){const t=setInterval(()=>{if(window.Explore){clearInterval(t);setTimeout(()=>show(Explore.scene),800);}},300);}}catch(e){}
return{terrain,crosswalks,plants,summary,show};
})();
