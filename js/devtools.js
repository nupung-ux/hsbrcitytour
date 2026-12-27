/* 개발자용 검사 도구(35판). 보통 화면에는 아무것도 나오지 않는다.
   주소 끝에 ?dev=terrain 을 붙이면 땅 높이 문제 자리에 색 기둥을 세우고, 콘솔에 표를 찍는다.
   콘솔에서는 DevTools.terrain() 이 목록을 돌려준다(건물 이름, 좌표, 문제 종류, 높이 차, 심각도, 검토 상태).
   심각도: 3 빨강(꼭 고칠 것), 2 주황(눈에 띔), 1 노랑(작음). 검토 상태는 처음에 모두 '미검토'. */
window.DevTools=(function(){
function terrain(){const W=window.World,out=[],add=(type,name,x,z,v,sev)=>out.push({type,name,x:Math.round(x),z:Math.round(z),v:+v.toFixed(2),sev,status:'미검토'});
  const R=W.D.r;
  /* 1) 건물: 바닥과 땅의 차이 */
  for(const b of W.blds){if(b.y0===undefined)continue;const x=(b.b[0]+b.b[2])/2,z=(b.b[1]+b.b[3])/2;if(x*x+z*z>R*R)continue;const nm=b.lm||b.n||b.cn||b.t,bury=b.gh-b.y0,fl=b.y0-b.gl;
    if(bury>.3)add('건물이 땅에 묻힘',nm,x,z,bury,bury>.8?3:2);if(fl>1.2)add('건물 바닥이 땅보다 높음(기단)',nm,x,z,fl,fl>3.5?3:fl>2?2:1);}
  /* 2) 따로 지은 건물의 정문 앞: 문 앞 2m와 6m 자리의 땅이 바닥과 맞는가 */
  if(window.Landmarks)for(const k in Landmarks.fronts){const f=Landmarks.fronts[k],b=W.blds.find(q=>q.lm===k);if(!b)continue;for(const d of[2,6]){const y=W.hillAt(f.x+f.nx*d,f.z+f.nz*d)-b.y0;if(Math.abs(y)>.25)add(y>0?'출입구 앞 땅이 바닥보다 높음':'출입구가 땅에서 뜸',k,f.x,f.z,y,Math.abs(y)>.6?3:2);}}
  /* 3) 찻길: 가파른 곳, 경사가 갑자기 바뀌는 곳, 건물·물과 겹치는 곳 */
  for(const r of W.roads){if(r.k>4)continue;const p=r.p;let last=null,acc=0;for(let i=0;i+3<p.length;i+=2){const l=Math.hypot(p[i+2]-p[i],p[i+3]-p[i+1]),n=Math.max(1,Math.round(l/10));for(let k=0;k<n;k++){const x=p[i]+(p[i+2]-p[i])*k/n,z=p[i+1]+(p[i+3]-p[i+1])*k/n,x2=p[i]+(p[i+2]-p[i])*(k+1)/n,z2=p[i+1]+(p[i+3]-p[i+1])*(k+1)/n;if(x*x+z*z>R*R)continue;
        const g=(W.hillAt(x2,z2)-W.hillAt(x,z))/(l/n)*100;if(r.k<=3&&!r.br){if(Math.abs(g)>10)add('찻길이 가파름(%)',r.name||'길',x,z,g,Math.abs(g)>14?3:2);if(last!==null&&Math.abs(g-last)>7)add('찻길 경사가 갑자기 바뀜(%p)',r.name||'길',x,z,g-last,Math.abs(g-last)>11?3:2);}last=g;
        if(!r.br){const b=W.inBuilding(x,z,0);if(b&&b.t!=='park')add('길이 건물과 겹침',(r.name||'길')+' / '+(b.n||b.t),x,z,0,r.k<=3?3:1);}}}}
  /* 4) 횡단보도: 양 끝과 그 밖 인도 사이의 턱 */
  for(const c of W.D.cross){const x=c[0]/10,z=c[1]/10,a=c[2]*Math.PI/180,w=c[3]/20,vx=-Math.sin(a),vz=Math.cos(a);for(const s of[-1,1]){const y0=W.hillAt(x+vx*w*s,z+vz*w*s),y1=W.hillAt(x+vx*(w+2.5)*s,z+vz*(w+2.5)*s);{let wall=false;for(let t=.4;t<=2.5;t+=.3)if(W.blocked(x+vx*(w+t)*s,z+vz*(w+t)*s)){wall=true;break;}if(wall)continue;}      /* 인도 바로 뒤가 축대나 담이면 턱이 아니다 */
    if(Math.abs(y1-y0)>.35)add('횡단보도 끝과 인도 사이 높이 차',c[6]||'',x+vx*w*s,z+vz*w*s,y1-y0,Math.abs(y1-y0)>.7?3:2);}}
  out.sort((a,b)=>b.sev-a.sev||Math.abs(b.v)-Math.abs(a.v));return out;}
function summary(list){const o={};for(const q of list){const k=q.type;o[k]=o[k]||[0,0,0,0];o[k][0]++;o[k][q.sev]++;}return o;}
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
    add=(t,k,x,z)=>{out.bad[t]=(out.bad[t]||0)+1;if(out.list.length<60)out.list.push({type:t,kind:k,x:+x.toFixed(1),z:+z.toFixed(1)});},PAVED={parking:1,plaza:1,school:1,pitch:1,rubber:1,rubberD:1,rubber2:1,rubberR:1,rubberG:1,rubberY:1,rubberO:1,rubberM:1,clay:1,sand:1,play:1,deck:1,asph:1,cream:1,tan:1,stepA:1,stepB:1,dirt:1,comm:1,indus:1,water:1,isle:0};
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
