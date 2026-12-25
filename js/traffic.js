/* 교통 신호와 횡단보도 규칙(35판).
   신호의 "논리"만 맡는다. 불빛을 그리는 일(js/street.js), 차(js/cars.js), 사람(js/life.js), 주인공(js/main.js)이 모두 여기에 물어본다.
   신호 상태는 흐른 시간만으로 정해진다. 그래서 화면에 보이든 안 보이든, 멀리 갔다 돌아오든 끊기지 않고 이어진다.
   신호 시간은 수업용으로 정한 값이며 실제 교차로의 신호 시간이 아니다(실제 신호 시간은 확인하지 못했다).
   - 38판: 아이들이 빨간불을 오래 기다리지 않게, 보행 신호의 빨간불이 20초쯤이 되도록 줄였다(전에는 30~45초).
   - 건널목 하나짜리(길 중간): 차 초록 11초, 노랑 3초, 빨강(2초 뒤 보행 초록, 끝나고 4초 뒤 다시 차 초록). 보행 빨강은 20초.
   - 교차로(40m 안에 모인 신호 건널목): 두 방향으로 나눠 번갈아 간다. 한 방향 차가 갈 때 그 길과 나란히 걷는 건널목이 보행 초록.
     서로 부딪치는 방향이 함께 초록이 되지 않고, 바뀔 때마다 노랑 3초와 모두 빨강 2초를 둔다.
   - 보행 초록 길이는 길 폭으로 셈한다: 길 폭 ÷ 3 + 4초(8초보다 짧지 않고 10초보다 길지 않게). 마지막 3초는 깜빡임(새로 들어가지 않는다).
     이미 건너고 있는 사람은 신호가 바뀌어도 끝까지 건너고, 그동안 차가 기다린다. 교차로의 보행 빨강은 20~22초가 된다. */
window.Traffic=(function(){
let W,now=0;const groups=[],forced=new Map(),YEL=3,ALLR=2,BLINK=3,MING=8,FREE={v:'G',p:1,rem:0,ent:0,nx:0,sig:false};
/* 37판: 큰길의 두 토막을 하나로 묶은 횡단보도(c.mate)는 끝에서 끝까지의 길이(c.span)로 셈해 한 번에 건너게 한다 */
const pedNeed=c=>Math.max(8,Math.min(10,Math.round((c.span||c.w)/3+4)));
function init(w){W=w;groups.length=0;const S=W.CW.filter(c=>c.sig),par=S.map((_,i)=>i),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i;};
  for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++)if(Math.hypot(S[i].x-S[j].x,S[i].z-S[j].z)<40)par[find(i)]=find(j);
  const m=new Map();S.forEach((c,i)=>{const r=find(i);(m.get(r)||m.set(r,[]).get(r)).push(c);});
  for(const list of m.values()){const g={list,x:0,z:0,A:[],B:[]};for(const c of list){g.x+=c.x/list.length;g.z+=c.z/list.length;}
    /* 방향 나누기: 건널목이 놓인 찻길의 방향이 첫 건널목과 45도 안이면 A, 아니면 B */
    const a0=Math.atan2(list[0].uz,list[0].ux);for(const c of list){let d=Math.atan2(c.uz,c.ux)-a0;d=Math.abs(Math.atan2(Math.sin(d),Math.cos(d)));if(d>Math.PI/2)d=Math.PI-d;c.cls=d<Math.PI/4?0:1;(c.cls?g.B:g.A).push(c);c.grp=g;c.ped=pedNeed(c);}
    const need=l=>l.reduce((q,c)=>Math.max(q,c.ped),0);
    {const a=need(g.A),b=need(g.B);for(const c of g.A)c.ped=a;for(const c of g.B)c.ped=b;}      /* 38판: 같은 방향의 건널목은 보행 초록을 함께 끝낸다(좁은 쪽만 일찍 빨강이 되어 더 기다리지 않게) */
    if(g.B.length){g.gA=Math.max(MING,need(g.B)+1);g.gB=Math.max(MING,need(g.A)+1);g.s1=g.gA+YEL+ALLR;g.T=g.s1+g.gB+YEL+ALLR;}
    else{g.gA=11;g.s1=g.gA+YEL+ALLR;g.T=g.s1+need(g.A)+4;}
    g.off=Math.abs(Math.round(g.x*7.3+g.z*3.1))%g.T;groups.push(g);}}
/* 건널목 하나의 지금 신호. v: 차 신호 'G' 'Y' 'R' / p: 보행 신호 0 빨강, 1 초록, 2 초록 깜빡임 / rem: 보행 신호가 바뀔 때까지 남은 초
   39판: 남은 시간을 셋으로 나눠 알려 준다. 전에는 깜빡이는 3초까지 든 rem 하나만 있어서, 화면에 '건너도 돼요 9초'라고 나와도 실제로 새로 들어설 수 있는 시간은 6초였다.
   - ent: 새로 들어설 수 있는 시간 = 초록이 깜빡이기 시작할 때까지 남은 초(초록일 때만, 아니면 0)
   - rem: 초록(깜빡임 포함)이 다 끝나 빨강이 될 때까지 남은 초. 빨강일 때는 초록이 켜질 때까지 남은 초
   - nx : 다음 초록이 켜질 때까지 남은 초(지금 초록·깜빡임이면 다음 차례의 초록) */
function stateAt(c,t){const g=c.grp;if(!g)return FREE;const u=((t+g.off)%g.T+g.T)%g.T,two=g.B.length>0;let v,ps,pe=0;
  if(!two||c.cls===0){v=u<g.gA?'G':u<g.gA+YEL?'Y':'R';ps=g.s1;}else{v=u>=g.s1&&u<g.s1+g.gB?'G':u>=g.s1+g.gB&&u<g.s1+g.gB+YEL?'Y':'R';ps=0;}
  pe=ps+c.ped;const p=u>=ps&&u<pe?(u>=pe-BLINK?2:1):0,rem=p?pe-u:(u<ps?ps-u:g.T-u+ps),ent=p===1?pe-BLINK-u:0,nx=p?g.T-(u-ps):rem;
  /* 37판: 노란불이 끝날 때까지 남은 초(vr). 차가 '빨강이 되기 전에 정지선을 넘을 수 있는가'를 셈하는 데 쓴다 */
  const vr=v==='Y'?((!two||c.cls===0)?g.gA+YEL-u:g.s1+g.gB+YEL-u):undefined;return{v,p,rem,ent,nx,vr,sig:true};}
function get(id){const c=typeof id==='string'?W.cwById.get(id):id;if(!c||!c.sig)return FREE;const f=forced.get(c.id);if(f)return f;if(c._t!==now){c._t=now;c._s=stateAt(c,now);}return c._s;}
/* 시험용: 신호를 손으로 정한다(p 가 null 이면 풀어 준다) */
function force(id,v,p){if(v==null)forced.delete(id);else forced.set(id,{v,p:p===true?1:p===false?0:p,rem:0,ent:0,nx:0,sig:true});}
/* 건널목에 사람이 있다(occupy) / 신호 없는 건널목 앞에서 건너려고 기다린다(want). 차가 이것을 보고 멈춘다 */
const occupy=c=>{c._busy=now;if(c.mate)c.mate._busy=now;},want=c=>{c._want=now;if(c.mate)c.mate._want=now;},isBusy=c=>c._busy!==undefined&&now-c._busy<.4,isWanted=c=>c._want!==undefined&&now-c._want<.7;
/* 사람이 이 건널목에 새로 들어가도 되는가 */
const canEnter=c=>!c.sig||get(c).p===1;
return{init,tick(dt){now+=Math.min(.25,Math.max(0,dt));},get,stateAt,force,occupy,want,isBusy,isWanted,canEnter,groups,pedNeed,get now(){return now;},setTime(t){now=t;},
  note:'신호 시간은 수업용으로 정한 값이며 실제 신호 시간이 아니다'};
})();
