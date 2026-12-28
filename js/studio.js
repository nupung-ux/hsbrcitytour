/* 캐릭터 고르기와 꾸미기(40.2판, 선생님 말씀 "캐릭터는 꾸미기 가능하도록 해줘. 지금 학교 탐방 사이트는 꾸미기 기능을 넣어놨어")
   고를 수 있는 것과 색은 화성바른초 3D 탐방(hsbrmap) 21.2판의 school-ui.js 와 같다. 화면은 이 사이트에 맞게 새로 만들었다.
   - 꾸미는 동안은 동네 대신 작은 무대(ST)만 그린다. 그리는 도구(R)는 동네와 같은 것을 써서 기기의 그림 메모리를 더 쓰지 않는다.
   - 고를 거리는 글자 대신 그 캐릭터가 입은 모습을 작은 그림으로 보여 준다(shoot 이 화면 구석에 한 번 그려서 옮겨 담는다).
   - 고른 모습은 이 기기에만 적어 둔다(town_char). 처음 한 번은 같은 기기의 학교 탐방에서 꾸민 캐릭터(hsbr_char)를 읽어 온다. 그쪽 기록은 고치지 않는다 */
window.Studio=(function(){
'use strict';
const T=THREE,SA=window.SchoolAvatars,$=i=>document.getElementById(i),IDS=['boy','girl','bunny','bear','frog','penguin'],NM=SA.avatarNames,human=id=>id==='boy'||id==='girl';
const el=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!==undefined)e.textContent=txt;if(t==='button')e.type='button';return e;};

/* ---------- 고를 거리 ---------- */
const COLORS=[['하늘색',0x79afd3],['살구빛 주황',0xe99b81],['연두색',0x9bc27a],['노란색',0xf0c75e],['연보라',0xb59bd6],['분홍색',0xef8fa8],['청록색',0x57958a],['빨간색',0xda5a4e],['남색',0x536b85],['흰색',0xfff3de],['진회색',0x4a4a55]];
const FUR={bunny:[['분홍빛 흰색',0xf9dcd8],['크림색',0xfff3de],['노란색',0xf5d6a0],['연보라',0xd9c2e8],['하늘색',0xcfe3f5]],bear:[['갈색',0xc28e64],['흰색',0xf8e7c9],['진갈색',0x8a6a4f],['꿀색',0xe2b07a],['회색',0xb0b7c3]],
  frog:[['연두색',0x9cca81],['청록색',0x80c4ab],['노란 연두',0xd6d67a],['분홍색',0xf0b7c8],['하늘색',0x8fb8e6]],penguin:[['남색',0x566d91],['검은색',0x4a4a4a],['보라색',0x7a5ea8],['청록색',0x3f8f8a],['자주색',0xc0607a]]};
const LIST={skin:[['밝은 살구색',0xf5c8ac],['살구색',0xefbd99],['황토색',0xd9a27a],['갈색',0xa9744f]],
  face:[['평소','normal'],['미소','smile'],['활짝','happy'],['깜짝','surprise'],['걱정','worry']],
  look:[['기본','basic'],['큰 눈','big'],['속눈썹','lash'],['주근깨','freckle']],glasses:[['없음',false],['안경',true]],
  hairStyle:[['짧은 머리','short'],['단발','bob'],['양갈래','buns'],['하나로 묶기','pony'],['긴 머리','long']],hair:[['고동색',0x493c40],['밤색',0x684647],['검은색',0x2b2730],['밝은 갈색',0x9a6b47],['노란 갈색',0xc79a55]],
  top:[['티셔츠','tee'],['후드티','hoodie'],['체육복','gym'],['멜빵옷','overall']],bottom:[['바지','pants'],['반바지','shorts'],['치마','skirt']],
  shoes:[['운동화','sneaker'],['장화','boots'],['실내화','indoor']],bagType:[['책가방','backpack'],['크로스백','cross'],['없음','none']],badge:[['기본','auto'],['별','star'],['꽃','flower'],['하트','heart'],['없음','none']],
  headAcc:[['없음','none'],['모자','cap'],['비니','beanie'],['밀짚모자','sunhat'],['리본','ribbon'],['머리띠','band'],['왕관','crown'],['고깔모자','party']],neck:[['없음','none'],['목도리','scarf'],['나비넥타이','bowtie']]};
const TITLE={skin:'피부색',face:'표정',look:'눈과 볼',glasses:'안경',hairStyle:'머리 모양',hair:'머리 색',top:'윗옷',shirt:'윗옷 색',bottom:'아래옷',pants:'아래옷 색',shoes:'신발',shoeColor:'신발 색',bagType:'가방',bag:'가방 색',badge:'가방 배지',headAcc:'머리 장식',accColor:'장식 색',neck:'목 장식',neckColor:'목 장식 색'};
const TABS=[['char','캐릭터'],['face','얼굴'],['hair','머리'],['wear','옷'],['bag','가방'],['shoe','신발'],['acc','장식']];
const PRESET={h:[['기본 모습',{}],['체육 시간',{top:'gym',bottom:'shorts',shoes:'sneaker',headAcc:'cap'}],['비 오는 날',{top:'hoodie',shoes:'boots',shoeColor:0xf0c75e,headAcc:'none',shirt:0xf0c75e}],['소풍 가는 날',{top:'overall',headAcc:'sunhat',accColor:0xf0c75e,bagType:'cross',pants:0x5b7fa6}],['생일잔치',{headAcc:'party',neck:'bowtie',accColor:0xef8fa8,badge:'heart'}],['겨울 등굣길',{top:'hoodie',headAcc:'beanie',neck:'scarf',shoes:'boots',accColor:0xda5a4e}]],
  a:[['기본 모습',{}],['소풍 가는 날',{top:'overall',bagType:'cross',headAcc:'ribbon'}],['생일잔치',{headAcc:'party',neck:'bowtie',accColor:0xef8fa8,badge:'heart'}],['겨울 등굣길',{top:'hoodie',neck:'scarf',shoes:'boots',shoeColor:0xda5a4e}],['숲속 임금님',{headAcc:'crown',neck:'bowtie',top:'gym',accColor:0xda5a4e}]]};
const presets=id=>PRESET[human(id)?'h':'a'],defs=id=>Object.assign({face:'normal'},SA.avatarDefaults(id));
const val=(id,o,k)=>o[k]!==undefined?o[k]:(k==='pants'&&!human(id)?0x5b7fa6:defs(id)[k]);
function rowsOf(id,tab,o){const h=human(id),v=k=>val(id,o,k);
  if(tab==='face')return h?['skin','face','look','glasses']:id==='frog'?['skin','face','look']:id==='penguin'?['skin','look','glasses']:['skin','face','look','glasses'];
  if(tab==='hair')return h?['hairStyle','hair']:[];
  if(tab==='wear')return h?['top','shirt','bottom','pants']:v('top')==='overall'?['top','shirt','pants']:['top','shirt'];
  if(tab==='bag')return v('bagType')==='none'?['bagType']:v('bagType')==='backpack'?['bagType','bag','badge']:['bagType','bag'];
  if(tab==='shoe')return['shoes','shoeColor'];
  if(tab==='acc')return['headAcc'].concat(v('headAcc')==='none'?[]:['accColor'],['neck'],v('neck')==='none'?[]:['neckColor']);
  return[];}
function listOf(id,k){let L;if(k==='skin')L=human(id)?LIST.skin:FUR[id];else if(k==='headAcc')L=human(id)?LIST.headAcc:LIST.headAcc.filter(q=>['none','ribbon','crown','party'].includes(q[1]));
  else if(k==='look')L=human(id)?LIST.look:LIST.look.filter(q=>q[1]!=='freckle');else L=LIST[k]||COLORS;
  const d=val(id,{},k);if(typeof d==='number'&&!L.some(q=>q[1]===d))L=[['기본 색',d]].concat(L);return L;}

/* ---------- 기억하기 ---------- */
let sel='girl';const O={};for(const id of IDS)O[id]={};
/* 적힌 값 가운데 지금 고를 수 있는 것만 받아들인다(다른 판에서 적었거나 망가진 기록이 화면을 깨지 않게) */
function clean(id,o){const r={};if(o&&typeof o==='object')for(const k in TITLE)if(o[k]!==undefined&&listOf(id,k).some(q=>q[1]===o[k])&&o[k]!==defs(id)[k])r[k]=o[k];return r;}
function load(){try{let j=JSON.parse(localStorage.getItem('town_char')||'null');if(!j){const s=JSON.parse(localStorage.getItem('hsbr_char')||'null');if(s)j={sel:IDS[(s.sel|0)-1],o:s.o};}
  if(j){if(IDS.includes(j.sel))sel=j.sel;for(const id of IDS)O[id]=clean(id,j.o&&j.o[id]);}}catch(e){}}
function save(){try{const o={};for(const id of IDS)if(Object.keys(O[id]).length)o[id]=O[id];localStorage.setItem('town_char',JSON.stringify({sel,o}));}catch(e){}}

/* ---------- 무대 ---------- */
let R=null,ST=null,SC=null,TC=null,av=null,avKey='',keep=null,glow=null;
const BG={boy:'#bcdcf2',girl:'#fbd9c9',bunny:'#f6d3e2',bear:'#f5dfb0',frog:'#cfe7bf',penguin:'#d3d2ef'},bgT={};
function grad(id){if(bgT[id])return bgT[id];const c=el('canvas');c.width=4;c.height=256;const g=c.getContext('2d'),q=g.createLinearGradient(0,0,0,256),m=new T.Color(BG[id]),w=new T.Color('#ffffff'),h=(a)=>'#'+m.clone().lerp(w,a).getHexString();q.addColorStop(0,h(0));q.addColorStop(.62,h(.45));q.addColorStop(.63,h(.3));q.addColorStop(1,h(.05));g.fillStyle=q;g.fillRect(0,0,4,256);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return bgT[id]=t;}
function disc(stops){const c=el('canvas');c.width=c.height=128;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);for(const[a,b]of stops)q.addColorStop(a,b);g.fillStyle=q;g.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function init(r){R=r;ST=new T.Scene();SC=new T.PerspectiveCamera(26,1,.1,60);TC=new T.PerspectiveCamera(26,1,.1,60);
  ST.add(new T.HemisphereLight(0xffffff,0xd9cfc2,2.05));const d=new T.DirectionalLight(0xfff6e8,1.75);d.position.set(1.6,3.2,3.4);ST.add(d);const b=new T.DirectionalLight(0xdfeaff,.7);b.position.set(-2.4,2.2,-3);ST.add(b);
  const fl=(rad,st,y,o)=>{const m=new T.Mesh(new T.PlaneGeometry(rad*2,rad*2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:disc(st),transparent:true,depthWrite:false,opacity:o}));m.position.y=y;m.renderOrder=o<.6?2:1;ST.add(m);return m;};
  glow=fl(1.5,[[0,'rgba(255,255,255,.95)'],[.55,'rgba(255,255,255,.75)'],[.6,'rgba(255,255,255,.28)'],[.8,'rgba(255,255,255,.2)'],[.83,'rgba(255,255,255,0)'],[1,'rgba(255,255,255,0)']],-.03,.8);
  fl(.62,[[0,'rgba(40,46,66,.95)'],[.45,'rgba(40,46,66,.55)'],[1,'rgba(40,46,66,0)']],-.02,.5);
  /* 셰이더를 계속 쥐고 있는 보이지 않을 만큼 작은 점: 캐릭터를 갈아입힐 때마다 셰이더를 다시 만들지 않게 */
  keep=new T.Mesh(new T.SphereGeometry(1e-4,3,2),new T.MeshStandardMaterial({roughness:.94}));keep.position.y=.5;ST.add(keep);load();}
/* 캐릭터 크기를 바탕으로 카메라를 놓는다. s: cy 보는 높이, span 화면 칸의 짧은 쪽에 담을 길이 */
function aim(c,s,k){const d=s.span/2/Math.tan(c.fov*Math.PI/360)/k;c.position.set(0,s.cy+d*.1,d);c.lookAt(0,s.cy,0);}
function flat(fn){const tm=R.toneMapping,cl=R.shadowMap.autoUpdate;R.toneMapping=T.NoToneMapping;R.shadowMap.autoUpdate=false;R.setRenderTarget(null);try{fn();}finally{R.toneMapping=tm;R.shadowMap.autoUpdate=cl;}}
/* 작은 그림 하나: 화면 왼쪽 아래 구석에 그리고 곧바로 옮겨 담는다(그 프레임의 마지막에 무대를 다시 그리므로 화면에는 보이지 않는다) */
function shoot(id,o,s,px){const cv=R.domElement,pr=R.getPixelRatio(),n=Math.min(px,cv.width,cv.height),a=SA.createSchoolAvatar(T,id,Object.assign({},o,{live:true})),v=av&&av.root.visible;if(av)av.root.visible=false;ST.add(a.root);a.root.rotation.y=s.yaw;a.update(.016,false);
  glow.visible=false;ST.background=grad(id);aim(TC,s,1);flat(()=>{R.setViewport(0,0,n/pr,n/pr);R.setScissor(0,0,n/pr,n/pr);R.setScissorTest(true);R.render(ST,TC);R.setScissorTest(false);R.setViewport(0,0,cv.width/pr,cv.height/pr);});
  const c=el('canvas');c.width=c.height=px;c.getContext('2d').drawImage(cv,0,cv.height-n,n,n,0,0,px,px);glow.visible=true;a.dispose();if(av)av.root.visible=v;return c;}
const FULL={cy:.86,span:2.25,yaw:.38},SHOT={char:{cy:1.18,span:1.28,yaw:.3},preset:{cy:.9,span:2.1,yaw:.4},face:{cy:1.19,span:.82,yaw:0},look:{cy:1.19,span:.72,yaw:.12},glasses:{cy:1.19,span:.82,yaw:.25},hairStyle:{cy:1.18,span:1.12,yaw:.95},headAcc:{cy:1.32,span:1.2,yaw:.3},
  top:{cy:.68,span:.92,yaw:.3},bottom:{cy:.36,span:.86,yaw:.35},shoes:{cy:.17,span:.56,yaw:.6},bagType:{cy:.66,span:1.05,yaw:Math.PI-.6},badge:{cy:.74,span:.52,yaw:Math.PI-.12},neck:{cy:.93,span:.82,yaw:.2}};
const VIEW={char:FULL,face:{cy:1.17,span:1.55,yaw:.22},hair:{cy:1.16,span:1.5,yaw:.75},wear:FULL,bag:{cy:.86,span:2.05,yaw:Math.PI-.55},shoe:{cy:.43,span:1.18,yaw:.5},acc:{cy:1.12,span:1.8,yaw:.3}};
const pic=new Map(),old=new Map();
function look(id,o){const key=id+JSON.stringify(o);if(avKey===key&&av)return;const p=av;av=SA.createSchoolAvatar(T,id,Object.assign({},o,{live:true}));ST.add(av.root);avKey=key;if(p)p.dispose();}

/* 화면의 한 칸(e)의 한가운데에 캐릭터가 오도록 무대를 그린다 */
const cur={cy:.86,span:2.25,yaw:.38};
function box(e){const b=e.getBoundingClientRect();return[b.left+b.width/2,b.top+b.height/2,b.width,b.height];}
/* 카메라 c 를 화면 칸 q 에 맞춘다. 돌려주는 값: 칸 높이가 화면 높이의 몇 배인지(캐릭터가 칸 안에 들어가게 거리를 정할 때 쓴다) */
function fit(c,q){const w=innerWidth,h=innerHeight;c.aspect=w/h;c.setViewOffset(w,h,Math.round(w/2-q[0]),Math.round(h/2-q[1]),w,h);return Math.min(q[3],q[2]*1.35)/h;}
function stage(q,id){const k=fit(SC,q);aim(SC,cur,k);av.root.rotation.y=cur.yaw;ST.background=grad(id);flat(()=>R.render(ST,SC));}

/* ---------- 처음 화면 ---------- */
let onPick=null;
function cards(host,small){host.textContent='';for(const id of IDS){const b=el('button','ch');b.dataset.id=id;b.setAttribute('aria-label',NM[id]);b.title=NM[id];b.setAttribute('aria-pressed',id===sel);b.append(shot(id,O[id],'char',small?96:128));b.onclick=()=>{sel=id;mark();save();if(onPick)onPick(id,true);};host.append(b);}mark();}
function mark(){for(const b of $('chars').children)b.setAttribute('aria-pressed',b.dataset.id===sel);$('charName').textContent=NM[sel];}
function shot(id,o,kind,px){const k=kind+px+id+JSON.stringify(o);let c=pic.get(k);if(!c){c=shoot(id,o,SHOT[kind],px);if(pic.size>160)pic.delete(pic.keys().next().value);pic.set(k,c);}const n=el('canvas');n.width=n.height=px;n.getContext('2d').drawImage(c,0,0);return n;}
/* 동네를 짓기 전의 첫 화면: 캐릭터 그림 여섯 개를 만들고, 고른 캐릭터를 무대에 한 번 그려 둔다 */
function first(cb){onPick=cb;cards($('chars'));look(sel,O[sel]);Object.assign(cur,FULL,{span:2.5});stage(box($('lbStage')),sel);}

/* ---------- 꾸미기 창 ---------- */
let W=null,queue=[],q0=null,hintT=0;
function open(tab){if(W)return;W={id:sel,o:Object.assign({},O[sel]),tab:tab&&(tab!=='hair'||human(sel))?tab:'face',hist:[],from:document.activeElement};document.body.classList.add('studio');$('charPanel').hidden=false;q0=null;Object.assign(cur,FULL);look(W.id,W.o);tabs();rows();hintT=performance.now();$('stHint').hidden=false;{const b=$('stTabs').querySelector('[aria-selected=true]');if(b)b.focus({preventScroll:true});}}
/* 닫으면(완료, X, 뒤로 가기) 지금 모습 그대로 적용하고 기억한다 */
function close(){if(!W)return;sel=W.id;O[sel]=clean(sel,W.o);const f=W.from;W=null;queue=[];$('charPanel').hidden=true;document.body.classList.remove('studio');save();cards($('chars'));if(onPick)onPick(sel,false);if(f&&f.isConnected&&f.offsetParent)f.focus({preventScroll:true});}
const push=()=>{W.hist.push([W.id,Object.assign({},W.o)]);if(W.hist.length>40)W.hist.shift();};
function change(id,o){W.id=id;W.o=o;look(id,o);if(W.tab==='hair'&&!human(id))W.tab='face';tabs();rows();}
function set(k,v){const id=W.id;if(val(id,W.o,k)===v)return;push();if(v===defs(id)[k])delete W.o[k];else W.o[k]=v;
  if(k==='face'){av.mood(v);avKey=id+JSON.stringify(W.o);}else if(typeof v==='number'&&av.recolor(k,v))avKey=id+JSON.stringify(W.o);else{look(id,W.o);if(['top','bottom','shoes','headAcc','neck','bagType'].includes(k))av.act('wave');}
  rows();}
function tabs(){const h=$('stTabs');h.textContent='';for(const[k,n]of TABS){if(k==='hair'&&!human(W.id))continue;const b=el('button','',n);b.setAttribute('role','tab');b.setAttribute('aria-selected',k===W.tab);b.tabIndex=k===W.tab?0:-1;b.dataset.k=k;b.onclick=()=>{W.tab=k;W.yaw=undefined;$('stRows').scrollTop=0;tabs();rows();};h.append(b);if(k===W.tab&&b.scrollIntoView)b.scrollIntoView({block:'nearest',inline:'nearest'});}}
/* 고를 거리를 줄마다 늘어놓는다. 색은 동그라미, 모양은 그 캐릭터가 입은 그림 */
function rows(){const host=$('stRows'),top=host.scrollTop,fa=document.activeElement,fk=fa&&host.contains(fa)?fa.dataset.v:null,id=W.id;host.textContent='';queue=[];
  const sec=(t,k)=>{const s=el('section');s.append(el('h3','',t));const g=el('div',k);g.setAttribute('role','group');g.setAttribute('aria-label',t);s.append(g);host.append(s);return g;};
  const tile=(g,name,on,kind,i2,o,fn,vk)=>{const b=el('button','tl');b.dataset.v=vk;b.setAttribute('aria-pressed',on);const c=el('canvas');c.width=c.height=144;b.append(c,el('span','',name));b.onclick=fn;g.append(b);
    const key=kind+i2+JSON.stringify(o),slot=kind+i2+vk,h=pic.get(key)||old.get(slot);if(h)c.getContext('2d').drawImage(h,0,0,144,144);else{const x=c.getContext('2d');x.fillStyle=BG[i2];x.fillRect(0,0,144,144);}if(!pic.has(key))queue.push({key,slot,c,id:i2,o,kind});};
  if(W.tab==='char'){const g=sec('캐릭터','tiles six');for(const i of IDS){const o=i===id?W.o:O[i];tile(g,NM[i],i===id,'char',i,o,()=>{if(i===W.id)return;push();O[W.id]=clean(W.id,W.o);change(i,Object.assign({},O[i]));av.act('wave');},'c:'+i);}
    const p=sec('추천 옷차림','tiles');presets(id).forEach(([n,o],j)=>tile(p,n,JSON.stringify(clean(id,o))===JSON.stringify(clean(id,W.o)),'preset',id,o,()=>{push();change(id,Object.assign({},o));av.act('jump');},'p:'+j));}
  else for(const k of rowsOf(id,W.tab,W.o)){const L=listOf(id,k),now=val(id,W.o,k),t=k==='skin'&&!human(id)?'털 색':k==='pants'&&!human(id)?'멜빵 색':TITLE[k];
    if(typeof L[0][1]==='number'){const g=sec(t,'sws');for(const[n,v]of L){const b=el('button','sw');b.style.setProperty('--c','#'+v.toString(16).padStart(6,'0'));b.setAttribute('aria-label',n);b.title=n;b.setAttribute('aria-pressed',v===now);b.dataset.v=k+':'+v;b.onclick=()=>set(k,v);g.append(b);}}
    else{const g=sec(t,'tiles');for(const[n,v]of L){const o=Object.assign({},W.o,{[k]:v});if(k==='badge')o.bagType='backpack';tile(g,n,v===now,SHOT[k]?k:'preset',id,o,()=>set(k,v),k+':'+v);}}}
  host.scrollTop=top;if(fk){const b=[...host.querySelectorAll('button')].find(e=>e.dataset.v===fk);if(b)b.focus({preventScroll:true});}$('stName').textContent=NM[id];$('stUndo').disabled=!W.hist.length;}
function random(){const id=W.id,o={};push();const pickOf=L=>L[Math.floor(Math.random()*L.length)][1];
  for(const[t]of TABS)for(const k of rowsOf(id,t,o)){if(k==='skin'&&human(id)){if(W.o.skin!==undefined)o.skin=W.o.skin;continue;}if(k==='glasses'&&Math.random()<.7)continue;if(k==='face'){if(Math.random()<.5)o.face='smile';continue;}const v=pickOf(listOf(id,k));if(v!==defs(id)[k])o[k]=v;}
  change(id,o);av.act('jump');}
/* 꾸미는 동안 프레임마다: 작은 그림을 몇 개 만들고, 무대를 그린다 */
let last=0;
function frame(dt){if(!W)return;if(!q0)q0=box($('stStage'));const t0=performance.now();while(queue.length&&performance.now()-t0<14){const j=queue.shift();if(!j.c.isConnected)continue;let c=pic.get(j.key);if(!c){c=shoot(j.id,j.o,SHOT[j.kind],144);if(pic.size>160)pic.delete(pic.keys().next().value);pic.set(j.key,c);}old.set(j.slot,c);j.c.getContext('2d').drawImage(c,0,0);}
  const v=VIEW[W.tab]||FULL,k=1-Math.exp(-dt*7);cur.cy+=(v.cy-cur.cy)*k;cur.span+=(v.span-cur.span)*k;const y=W.yaw===undefined?v.yaw:W.yaw;let d=y-cur.yaw;if(W.yaw===undefined)d=Math.atan2(Math.sin(d),Math.cos(d));cur.yaw+=d*(W.yaw===undefined?k:Math.min(1,dt*20));
  av.update(dt,false);stage(q0,W.id);if(hintT&&performance.now()-hintT>4000){hintT=0;$('stHint').hidden=true;}}
addEventListener('resize',()=>{q0=null;});
/* 끌면 돌리고, 톡 누르면 인사한다. get 은 지금 각도, put 은 바뀐 각도를 적는 곳, tap 은 톡 눌렀을 때 */
function turn(e,get,put,tap){let id=null,x=0,y=0,m=0;e.addEventListener('pointerdown',p=>{if(id!==null)return;id=p.pointerId;x=p.clientX;y=get();m=0;try{e.setPointerCapture(id);}catch(_){}});
  e.addEventListener('pointermove',p=>{if(p.pointerId!==id)return;const d=p.clientX-x;m=Math.max(m,Math.abs(d));if(m>4)put(y+d*.011);});
  const up=p=>{if(p.pointerId!==id)return;id=null;if(p.type==='pointerup'&&m<=4)tap();};e.addEventListener('pointerup',up);e.addEventListener('pointercancel',up);}
function wire(){turn($('stStage'),()=>cur.yaw,v=>{if(W){W.yaw=v;$('stHint').hidden=true;}},()=>{if(W&&!av.acting)av.act(Math.random()<.5?'jump':'wave');});
  $('stStage').addEventListener('keydown',e=>{if(!W||e.code!=='ArrowLeft'&&e.code!=='ArrowRight')return;e.preventDefault();W.yaw=cur.yaw+(e.code==='ArrowLeft'?-.4:.4);});
  $('stClose').onclick=$('stDone').onclick=close;$('stRandom').onclick=random;$('stUndo').onclick=()=>{const h=W.hist.pop();if(h)change(h[0],h[1]);};
  $('stTabs').addEventListener('keydown',e=>{const d=e.code==='ArrowRight'?1:e.code==='ArrowLeft'?-1:0;if(!d)return;e.preventDefault();const L=[...$('stTabs').children],i=L.findIndex(b=>b.dataset.k===W.tab),n=L[(i+d+L.length)%L.length];n.click();const b=[...$('stTabs').children].find(q=>q.dataset.k===W.tab);if(b)b.focus();});
  /* 탭 글쇠는 이 창 안에서만 돈다 */
  $('charPanel').addEventListener('keydown',e=>{if(e.code!=='Tab')return;const f=[...$('charPanel').querySelectorAll('button,[tabindex="0"]')].filter(b=>b.offsetParent&&!b.disabled&&b.tabIndex>=0),a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){z.focus();e.preventDefault();}else if(!e.shiftKey&&document.activeElement===z){a.focus();e.preventDefault();}});}
wire();
return{init,first,open,close,frame,fit,box,turn,get sel(){return sel;},opts:id=>Object.assign({},O[id]),get on(){return !!W;},get busy(){return queue.length;},get state(){return W;},IDS,NM};
})();
