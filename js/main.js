/* 조작과 화면: 걷기, 카메라, 이름표, 지도 */
(function(){
'use strict';
const $=i=>document.getElementById(i),T=THREE,W=window.World,D=W.D;
document.body.classList.add('wait');
const fail=m=>{$('err').textContent=m;$('err').hidden=false;};
let R;try{R=new T.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'});}catch(e){fail('이 기기에서는 3D 화면을 열 수 없어요. 크롬이나 엣지 최신 버전으로 열어 주세요.');return;}
$('view').addEventListener('webglcontextlost',e=>{e.preventDefault();fail('3D 화면이 멈췄어요. 새로고침해 주세요.');});
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.25,7000),SKY='#dbe6ee';
const hemi=new T.HemisphereLight(0xbcd6ff,0x8a8468,1.45),sun=new T.DirectionalLight(0xffe2b8,4.9),SUN=Gfx.sun;scene.add(hemi);scene.add(sun);scene.add(sun.target);
/* 하늘, 빛, 안개, 반사, 후처리는 gfx.js가 맡는다 */
cam.layers.enable(1);Gfx.init(R,scene,cam,sun,hemi);sun.position.copy(SUN);
/* 진짜 그림자: 캐릭터 둘레만 그림자 지도로 그린다. 느린 기기에서는 끄고 바닥에 칠한 그림자로 돌아간다 */
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.5;scene.userData.realShadow=true;let shR=0;
/* 그림자 상자는 보는 쪽으로 당겨 놓고, 빛의 눈금에 맞춰 움직여 일렁이지 않게 한다. 상자 가장자리에서는 그림자가 서서히 옅어진다 */
T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace('return shadow;','float sEd=max(abs(shadowCoord.x-.5),abs(shadowCoord.y-.5))*2.;shadow=mix(shadow,1.,smoothstep(.78,.98,sEd));return shadow;');
const sF=new T.Vector3(),sR=new T.Vector3(),sU=new T.Vector3(),sD=new T.Vector3();
function sunAt(x,y,z,r,fx=0,fz=0){sD.set(SUN.x,SUN.y,SUN.z).normalize();sR.set(sD.z,0,-sD.x).normalize();sU.crossVectors(sD,sR);x+=fx*r*.55;z+=fz*r*.55;
  const st=r/512,a=Math.round((x*sR.x+z*sR.z)/st)*st,b=Math.round((x*sU.x+y*sU.y+z*sU.z)/st)*st,d=x*sD.x+y*sD.y+z*sD.z;x=sR.x*a+sU.x*b+sD.x*d;y=sU.y*b+sD.y*d;z=sR.z*a+sU.z*b+sD.z*d;
  sun.target.position.set(x,y,z);sun.position.set(x+sD.x*420,y+sD.y*420,z+sD.z*420);if(r!==shR){shR=r;const c=sun.shadow.camera;c.left=c.bottom=-r;c.right=c.top=r;c.near=20;c.far=900;c.updateProjectionMatrix();}}
/* 상태 */
const START={x:W.gate.x,z:W.gate.z-2.2,yaw:0};
const P={x:START.x,z:START.z,y:0,yaw:0,face:0},C={yaw:0,pitch:.2,dist:6,d:6,base:6,y:0,user:false};
let view=0,speed=11,town=null,on=false,quality=2;
const hero=new T.Group();scene.add(hero);scene.userData.hero=hero;
/* 발밑 접촉 그림자: 진짜 그림자가 있어도 발이 땅에 닿은 느낌이 나도록 가운데가 짙고 가장자리가 흐린 둥근 그늘을 깐다 */
const shTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,2,32,32,31);q.addColorStop(0,'#6f7684');q.addColorStop(.55,'#b3b8c2');q.addColorStop(1,'#ffffff');g.fillStyle='#fff';g.fillRect(0,0,64,64);g.fillStyle=q;g.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;})();
const shadow=new T.Mesh(new T.CircleGeometry(.5,20).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:shTex,blending:T.MultiplyBlending,fog:false,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,toneMapped:false}));shadow.position.y=.03;shadow.renderOrder=-30;hero.add(shadow);
let avatar=null,heroH=1.2,photo=false,showLabels=true;
/* 캐릭터가 화면 높이의 22%쯤 되도록 기본 거리를 정한다(직접 당기거나 민 뒤에는 그대로 둔다) */
const FOV=()=>innerWidth<innerHeight?70:58;
function fitCam(){const f=Math.tan(FOV()*Math.PI/360);C.base=Math.max(2.6,Math.min(12,heroH/(2*f*.225)));if(!C.user)C.dist=C.base;}
/* 40.2판: 캐릭터 고르기와 꾸미기는 js/studio.js 가 맡고, 여기서는 고른 모습으로 주인공을 만든다. 예전 모형은 셰이더를 물려줄 때까지 잠깐 두었다가 버린다 */
function pick(id,hi){const p=avatar;avatar=SchoolAvatars.createSchoolAvatar(T,id,Studio.opts(id));avatar.root.rotation.y=Math.PI;avatar.root.updateMatrixWorld(true);{const bb=new T.Box3().setFromObject(avatar.root);heroH=Math.max(.6,Math.min(1.56,bb.max.y-bb.min.y)*.82);hero.userData.foot=bb.min.y*.82;fitCam();}
  if(p){hero.remove(p.root);setTimeout(()=>p.dispose(),1500);}hero.add(avatar.root);avatar.root.traverse(o=>{if(o.isMesh)o.castShadow=true;});if(hi)avatar.act('wave');const sb=document.querySelector('#actMenu [data-a=sit]');if(sb)sb.setAttribute('aria-pressed',false);}
Studio.init(R);pick(Studio.sel);

/* 크기와 화질. 자동일 때는 느리면 한 단계씩 낮추고, 한동안 여유가 있으면 다시 한 단계씩 올린다.
   올리자마자 다시 느려진 단계는 한참 뒤에야 다시 시도해서 화질이 오락가락하지 않게 한다. 직접 고른 화질은 건드리지 않는다 */
const DPR=window.devicePixelRatio||1,LAD=[[0,.8],[0,1],[1,1],[1,Math.min(DPR,1.3)],[2,Math.min(DPR,1.3)],[2,Math.min(DPR,1.6)]].filter((a,i,l)=>!i||a[0]!==l[i-1][0]||a[1]!==l[i-1][1]);
let ratio=LAD[LAD.length-1][1],lv=LAD.length-1,qMode='auto';
function size(){const w=innerWidth,h=innerHeight;R.setPixelRatio(ratio);R.setSize(w,h,false);Gfx.size();cam.aspect=w/h;cam.fov=FOV();cam.updateProjectionMatrix();fitCam();if(!$('mapPanel').hidden)drawBig();}
addEventListener('resize',size);size();
function setLv(i){lv=i;const[q,rr]=LAD[i];if(Gfx.S.q!==q)Gfx.setQ(q,false);if(ratio!==rr){ratio=rr;size();}quality=q>0?2:1;showQ();}
function setMode(m,keep){qMode=m==='auto'?'auto':String(Math.max(0,Math.min(2,+m)));if(keep!==false)try{localStorage.setItem('gfxmode',qMode);}catch(e){}
  if(qMode==='auto'){slow=fast=0;lastCh=performance.now();setLv(lv);}else{const q=+qMode;Gfx.setQ(q,false);const rr=Math.min(DPR,q>0?1.6:1);if(rr!==ratio){ratio=rr;size();}quality=q>0?2:1;showQ();}}
let ft=0,fn=0,slow=0,fast=0,lastCh=0,upAt=-1e9;const back={},fails={};
function tune(dt){ft+=dt;fn++;if(ft<1.5)return;const a=ft/fn,now=performance.now();ft=fn=0;scene.userData.fps=1/a;if(qMode!=='auto')return;
  if(a>1/27){fast=0;if(++slow>=2&&now-lastCh>3000&&lv>0){if(now-upAt<25000){fails[lv]=(fails[lv]||0)+1;back[lv]=now+Math.min(300000,45000*fails[lv]);}slow=0;lastCh=now;setLv(lv-1);}}
  else if(a<1/50){slow=0;if(++fast>=8&&now-lastCh>12000&&lv<LAD.length-1&&!(back[lv+1]>now)){fast=0;upAt=lastCh=now;setLv(lv+1);}}
  else slow=fast=0;}

/* 입력 */
const keys={};let jx=0,jz=0;
const typing=()=>!$('mapPanel').hidden||!$('setPanel').hidden||Studio.on||Bus.on||!$('busPanel').hidden;
addEventListener('keydown',e=>{if(Studio.on){if(e.code==='Escape')Studio.close();return;}if(!$('shotPanel').hidden&&e.code!=='Escape')return;keys[e.code]=true;if(e.code==='Escape'){if(!$('shotPanel').hidden){closeShot();return;}closeMap();closeSet();Bus.closePanel();if(photo)setPhoto(false);}if(on&&!e.repeat&&$('setPanel').hidden){if(e.code==='KeyM'){if(!Bus.on)$('mapPanel').hidden?openMap():closeMap();}else if(e.code==='KeyV')$('btnView').click();else if(e.code==='KeyP')setPhoto(!photo);else if(e.code==='Enter'||e.code==='NumpadEnter'){e.preventDefault();takeShot();}}if(on&&e.code.startsWith('Arrow'))e.preventDefault();});
addEventListener('keyup',e=>{keys[e.code]=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;jx=jz=0;$('knob').style.transform='';});
{const j=$('joy'),k=$('knob');let id=null;const mv=e=>{const b=j.getBoundingClientRect(),r=b.width/2;let x=(e.clientX-b.left-r)/(r*.8),z=(e.clientY-b.top-r)/(r*.8);const l=Math.hypot(x,z);if(l>1){x/=l;z/=l;}jx=l<.14?0:x;jz=l<.14?0:z;k.style.transform=`translate(${x*r*.62}px,${z*r*.62}px)`;};
  j.addEventListener('pointerdown',e=>{id=e.pointerId;j.setPointerCapture(id);mv(e);});j.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e);});
  const up=e=>{if(e.pointerId!==id)return;id=null;jx=jz=0;k.style.transform='';};j.addEventListener('pointerup',up);j.addEventListener('pointercancel',up);}
{const v=$('view'),pt=new Map();let pin=0,mvd=0,t0=0;
  v.addEventListener('pointerdown',e=>{pt.set(e.pointerId,[e.clientX,e.clientY]);v.setPointerCapture(e.pointerId);mvd=0;t0=performance.now();hideActs();});
  v.addEventListener('pointermove',e=>{const a=pt.get(e.pointerId);if(!a||!on)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];a[0]=e.clientX;a[1]=e.clientY;mvd+=Math.abs(dx)+Math.abs(dy);
    if(pt.size===2){const[p,q]=[...pt.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pin)zoomCam(pin/d);pin=d;return;}
    C.yaw-=dx*.0052;C.pitch=Math.max(view===1||Bus.on?-1.1:-.04,Math.min(1.25,C.pitch+dy*.004));});
  const up=e=>{pt.delete(e.pointerId);pin=0;if(photo&&e.type==='pointerup'&&mvd<8&&performance.now()-t0<400)setPhoto(false);};v.addEventListener('pointerup',up);v.addEventListener('pointercancel',up);
  v.addEventListener('wheel',e=>{e.preventDefault();zoomCam(Math.exp(e.deltaY*.001));},{passive:false});}
function zoomCam(f){if(view===2)sky.h=Math.max(60,Math.min(650,sky.h*f));else{C.dist=Math.max(C.base*.55,Math.min(C.base*3,C.dist*f));C.user=true;}}
const sky={h:170};
/* 설정: 시간대, 화질, 화면 표시 */
const QN=['낮음','보통','높음'];
function showQ(){for(const b of $('segTime').children)b.setAttribute('aria-pressed',b.dataset.v===Gfx.S.time);for(const b of $('segQ').children)b.setAttribute('aria-pressed',b.dataset.v===qMode);
  $('qHint').textContent=qMode==='auto'?'기기 빠르기에 맞춰 스스로 바꿔요. 지금은 '+QN[Gfx.S.q]+'이에요.':'고른 화질을 그대로 지켜요.';}
function openSet(sec){hideActs();$('setPanel').hidden=false;showQ();if(sec)$(sec).scrollIntoView();}
function closeSet(){$('setPanel').hidden=true;}
$('btnSet').onclick=()=>openSet();$('setClose').onclick=closeSet;$('setPanel').onclick=e=>{if(e.target===$('setPanel'))closeSet();};$('credit').onclick=()=>openSet('secCredit');
for(const b of $('segTime').children)b.onclick=()=>{Gfx.setTime(b.dataset.v);showQ();};
for(const b of $('segQ').children)b.onclick=()=>setMode(b.dataset.v);
for(const b of $('segShow').children)b.onclick=()=>{const v=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',v);if(b.dataset.v==='label'){showLabels=v;tick=0;}else if(b.dataset.v==='decor')Decor.show(v);else document.body.classList.toggle('hideWhere',!v);};
/* 사진 찍기 모드: 단추를 모두 감춘다. 화면을 톡 누르면 돌아온다 */
function setPhoto(v){photo=v;document.body.classList.toggle('photo',v);closeSet();hideActs();tick=0;if(v)toast('흰 동그라미를 누르면 찰칵! 화면을 톡 누르면 단추가 돌아와요');}
$('btnPhoto').onclick=()=>setPhoto(true);
/* 38판: 사진 찍기. 지금 화면(3D 그림)을 그대로 찍고 아래에 장소 이름과 날짜를 적은 띠를 붙인다.
   사진은 이 기기 안에서만 만들어지고(어디로도 보내지 않는다), 저장 단추를 눌러야 파일로 남는다. 이번에 찍은 사진은 8장까지 다시 볼 수 있다 */
const shots=[];let shotT=0;
function takeShot(){if(!on||!$('shotPanel').hidden||performance.now()-shotT<700)return;shotT=performance.now();
  try{Gfx.render();const cv=R.domElement,w=cv.width,h=cv.height,band=Math.round(Math.max(40,Math.min(w,h)*.085)),o=document.createElement('canvas');o.width=w;o.height=h+band;const g=o.getContext('2d');g.drawImage(cv,0,0);
    g.fillStyle='#fffaf0';g.fillRect(0,h,w,band);g.fillStyle='#ffd34d';g.fillRect(0,h,w,Math.max(3,band*.07));
    const d=new Date(),p2=n=>String(n).padStart(2,'0'),day=d.getFullYear()+'. '+(d.getMonth()+1)+'. '+d.getDate()+'.',name=placeName()||'우리 동네',F='"Town Sans","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
    g.textBaseline='middle';g.fillStyle='#1b2540';g.font='800 '+Math.round(band*.42)+'px '+F;g.textAlign='left';
    g.font='600 '+Math.round(band*.27)+'px '+F;g.textAlign='right';g.fillStyle='#55607a';g.fillText(day+'  화성바른초 우리 동네 3D 탐험',w-band*.4,h+band*.4,w*.42);g.fillText('지도 자료 © OpenStreetMap',w-band*.4,h+band*.74,w*.42);
    /* 45.1판: 장소 이름은 오른쪽 글을 뺀 나머지 폭에만 쓴다(세로 화면에서 긴 이름이 날짜와 겹치지 않게) */
    const rw=Math.min(w*.42,Math.max(g.measureText(day+'  화성바른초 우리 동네 3D 탐험').width,g.measureText('지도 자료 © OpenStreetMap').width));g.font='800 '+Math.round(band*.42)+'px '+F;g.textAlign='left';g.fillStyle='#1b2540';g.fillText(name,band*.4,h+band*.56,w-rw-band*1.3);
    const url=o.toDataURL('image/jpeg',.9),file='우리동네탐험_'+name.replace(/[^0-9A-Za-z가-힣]+/g,'')+'_'+d.getFullYear()+p2(d.getMonth()+1)+p2(d.getDate())+'_'+p2(d.getHours())+p2(d.getMinutes())+p2(d.getSeconds())+'.jpg';
    shots.unshift({url,file,name});if(shots.length>8)shots.pop();
    const f=$('flash');f.hidden=true;void f.offsetWidth;f.hidden=false;setTimeout(()=>f.hidden=true,500);setTimeout(()=>showShot(0),260);}
  catch(e){toast('사진을 찍지 못했어요');}shotT=performance.now();}
function showShot(i){const s=shots[i];if(!s)return;for(const k in keys)keys[k]=false;$('shotImg').src=s.url;const a=$('shotSave');a.href=s.url;a.download=s.file;$('shotPanel').hidden=false;
  const al=$('shotAlbum');al.textContent='';if(shots.length>1)shots.forEach((q,k)=>{const b=document.createElement('button'),im=document.createElement('img');b.type='button';b.setAttribute('aria-label',(k+1)+'번째 사진: '+q.name);b.setAttribute('aria-current',k===i?'true':'false');im.src=q.url;im.alt='';b.appendChild(im);b.onclick=()=>showShot(k);al.appendChild(b);});
  const sh=$('shotShare');sh.hidden=true;try{if(navigator.canShare&&window.File){fetch(s.url).then(r=>r.blob()).then(bl=>{const fl=new File([bl],s.file,{type:'image/jpeg'});if(navigator.canShare({files:[fl]})){sh.hidden=false;sh.onclick=()=>navigator.share({files:[fl],title:s.name}).catch(()=>{});}}).catch(()=>{});}}catch(e){}}
function closeShot(){$('shotPanel').hidden=true;}
$('shotClose').onclick=closeShot;$('shotAgain').onclick=closeShot;$('shotPanel').addEventListener('click',e=>{if(e.target===$('shotPanel'))closeShot();});
press($('btnShot'),takeShot);$('shutter').addEventListener('pointerdown',e=>{e.stopPropagation();});$('shutter').addEventListener('pointerup',e=>{e.stopPropagation();});$('shutter').onclick=e=>{e.stopPropagation();takeShot();};
try{const m=localStorage.getItem('gfxmode');if(m!==null)setMode(m,false);else setMode('auto',false);}catch(e){setMode('auto',false);}
const VIEWS=['뒤에서 보기','내 눈으로 보기','하늘에서 보기'];
$('btnView').onclick=()=>{if(Bus.on){Bus.nextSeat();return;}view=(view+1)%3;C.pitch=view===2?.75:view?0:.2;$('btnView').dataset.v=view;if(on)toast(VIEWS[view]);};
$('btnHome').onclick=()=>{go(START.x,START.z);C.yaw=0;toast('학교 교문으로 돌아왔어요');};
/* 빠르기: 누를 때마다 걷기 → 달리기 → 쌩쌩 */
const SP=[[4.5,'걷기','#i-sp1'],[11,'달리기','#i-sp2'],[30,'쌩쌩','#i-sp3']];let spI=1;
/* 37판: 단추를 '손가락이 닿는 순간'에 바로 듣는다.
   휴대폰은 다른 손가락이 이미 화면(조이스틱)을 누르고 있으면 click 을 보내지 않아서, 움직이면서 점프·빠르기를 누를 수 없었다.
   click 은 자판(엔터·스페이스)으로 누를 때를 위해 남겨 두고, 방금 손가락으로 처리한 것은 다시 하지 않는다 */
function press(el,fn){let t=-1e9;el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;t=performance.now();fn(e);});
  el.addEventListener('click',e=>{if(performance.now()-t<800)return;fn(e);});}
press($('btnSpeed'),()=>{spI=(spI+1)%3;speed=SP[spI][0];$('spTxt').textContent=SP[spI][1];$('spIc').setAttribute('href',SP[spI][2]);});
/* 캐릭터 행동: 점프는 따로, 앉기·인사·손 흔들기는 행동 단추를 누르면 펼쳐진다 */
const sitBtn=$('actMenu').querySelector('[data-a=sit]');
function hideActs(){$('actMenu').hidden=true;$('btnAct').setAttribute('aria-expanded',false);}
function act(a){if(!on||!avatar||!avatar.act||typing())return;if(view===1){toast('캐릭터가 보이는 보기에서 할 수 있어요');return;}
  if(a==='sit')sitBtn.setAttribute('aria-pressed',avatar.act('sit'));else{if(avatar.sitting){avatar.act('sit',false);sitBtn.setAttribute('aria-pressed',false);}avatar.act(a);}}
press($('btnAct'),()=>{const o=$('actMenu').hidden;$('actMenu').hidden=!o;$('btnAct').setAttribute('aria-expanded',o);});
for(const b of $('actMenu').children)press(b,()=>{act(b.dataset.a);hideActs();b.blur();});
press($('btnJump'),()=>{act('jump');$('btnJump').blur();});
addEventListener('keydown',e=>{if(e.repeat)return;const a={Space:'jump',KeyC:'sit',KeyH:'bow',KeyG:'wave'}[e.code];if(a&&on&&!typing()){e.preventDefault();act(a);}});
let tt;function toast(m,ms){$('toast').textContent=m;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,ms||2600);}

/* 이름표: 가까운 것만, 건물에 가려지면 숨긴다 */
const TINT={school:'#2d5c88',park:'#3b7a3c',water:'#23719a',public:'#7a4b9a',apt:'#4a5866',bld:'#4a5866',peak:'#5c6b34',stop:'#1f7f4d'};
const pois=D.poi.map(p=>({k:p[0],n:p[1],x:p[2],z:p[3],h:p[4]})).concat(D.stops.map(s=>({k:'stop',n:s[3],x:s[0]/10,z:s[1]/10,h:3.7})));
const spr=new Map();
function label(p){let s=spr.get(p);if(s)return s;const c=document.createElement('canvas'),g=c.getContext('2d'),f='bold 40px "Town Sans","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif',t=(p.k==='stop'?'버스 ':'')+p.n;g.font=f;const w=Math.ceil(g.measureText(t).width)+44;c.width=w;c.height=66;g.font=f;g.fillStyle='rgba(255,253,247,.95)';g.beginPath();g.roundRect?g.roundRect(2,2,w-4,62,16):g.rect(2,2,w-4,62);g.fill();g.lineWidth=4;g.strokeStyle=TINT[p.k];g.stroke();g.fillStyle=TINT[p.k];g.textBaseline='middle';g.textAlign='center';g.fillText(t,w/2,35);
  const x=new T.CanvasTexture(c);x.colorSpace=T.SRGBColorSpace;x.generateMipmaps=false;x.minFilter=T.LinearFilter;s=new T.Sprite(new T.SpriteMaterial({map:x,fog:false,depthWrite:false}));s.userData.a=w/66;s.renderOrder=20;s.layers.set(1);s.position.set(p.x,p.h+W.hillAt(p.x,p.z),p.z);scene.add(s);spr.set(p,s);return s;}
function labels(){const far=view===2?1100:420,l=[];if(showLabels&&!photo)for(const p of pois){const d=Math.hypot(p.x-P.x,p.z-P.z),m=p.k==='stop'?130:p.k==='bld'?230:p.k==='peak'?far*2.5:far;if(d<m)l.push([d/(p.k==='stop'||p.k==='bld'?1:2),p]);}
  l.sort((a,b)=>a[0]-b[0]);const keep=new Set(l.slice(0,16).map(a=>a[1]));for(const p of keep)label(p).visible=true;for(const[p,s]of spr)if(!keep.has(p)){if(spr.size>70){scene.remove(s);s.material.map.dispose();s.material.dispose();spr.delete(p);}else s.visible=false;}
  $('place').textContent=placeName();}
/* 지금 있는 곳 이름. 앞선 것이 먼저다:
   1 교문 2 학교(터 안) 3 공공기관(40m 안) 4 공원(지도의 공원 터 안) 5 하천(물길 30m 안) 6 길 이름과 가까운 장소 7 가장 가까운 장소 쪽 */
const inR=(p,x,z)=>{let o=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])o=!o;return o;};
const bx=p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<p.length;i+=2){a=Math.min(a,p[i]);c=Math.max(c,p[i]);b=Math.min(b,p[i+1]);d=Math.max(d,p[i+1]);}return[a,b,c,d];};
const NA=[],NS=[];{const N=window.NAMES||{};for(const[n,g]of N.parks||[])NA.push({k:'park',n,g,b:bx(g)});for(const[n,g]of N.streams||[])NS.push({n,g,b:bx(g)});
  for(const a of W.areas)if(a.k==='school'||(a.k==='park'&&!(N.parks||[]).length)){const q=pois.find(q=>q.k===a.k&&(a.k==='school'||q.n.endsWith('공원'))&&inR(a.g[0],q.x,q.z));if(q)NA.push({k:a.k,n:q.n,g:a.g[0],b:a.b});}}
const inA=(a,x,z)=>x>=a.b[0]&&x<=a.b[2]&&z>=a.b[1]&&z<=a.b[3]&&inR(a.g,x,z);
function nearPoi(x,z,f){let b=null,bd=1e9;for(const p of pois)if(f(p)){const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;b=p;}}return b&&{p:b,d:bd};}
function placeName(){const x=P.x,z=P.z;if(Math.hypot(x-W.gate.x,z-W.gate.z)<9)return'화성바른초등학교 교문';
  const sc=NA.find(a=>a.k==='school'&&inA(a,x,z));if(sc)return sc.n;
  const pb=nearPoi(x,z,p=>p.k==='public');if(pb&&pb.d<40)return pb.p.n+' 앞';
  const pk=NA.find(a=>a.k==='park'&&inA(a,x,z));if(pk){const s=nearPoi(x,z,p=>p.k==='park'&&p.n!==pk.n&&!pk.n.includes(p.n));return s&&s.d<32?pk.n+' · '+s.p.n.replace(/^다올공원 /,''):pk.n;}
  for(const s of NS){if(x<s.b[0]-30||x>s.b[2]+30||z<s.b[1]-30||z>s.b[3]+30)continue;const g=s.g;for(let i=0;i+3<g.length;i+=2){const u=g[i+2]-g[i],v=g[i+3]-g[i+1],l=u*u+v*v;let t=l?((x-g[i])*u+(z-g[i+1])*v)/l:0;t=Math.max(0,Math.min(1,t));if(Math.hypot(x-g[i]-u*t,z-g[i+1]-v*t)<30)return s.n+' 물가';}}
  let b=null,bd=1e9;for(const p of pois){const d=Math.hypot(p.x-x,p.z-z)-(p.k==='apt'||p.k==='park'||p.k==='school'?60:p.k==='water'?90:0);if(p.k!=='bld'&&d<bd){bd=d;b=p;}}
  const r=W.nearRoad(x,z,16,o=>o.name);let n=r?r.r.name:'';if(b&&bd<45)n+=(n?' · ':'')+(b.k==='stop'?b.n+' 정류장':b.n)+' 근처';if(n)return n;
  const f=nearPoi(x,z,p=>p.k!=='bld'&&p.k!=='stop'&&p.k!=='peak');return f&&f.d<900?f.p.n+' 쪽':'동탄 신도시';}
function sizeLabels(){for(const s of spr.values())if(s.visible){const d=s.position.distanceTo(cam.position),h=Math.max(.55,d*(view===2?.03:.034));s.scale.set(h*s.userData.a,h,1);}}

/* 이동 */
function free(x,z){if(!W.blocked(x,z))return[x,z];const r=W.nearRoad(x,z,250,o=>o.k!==0);if(r&&!W.blocked(r.x,r.z))return[r.x,r.z];for(let d=2;d<200;d+=3)for(let a=0;a<12;a++){const u=x+Math.cos(a*.5236)*d,v=z+Math.sin(a*.5236)*d;if(!W.blocked(u,v))return[u,v];}return[START.x,START.z];}
/* 찻길 위에 내려앉지 않게 가장 가까운 길가로 옮긴다.
   37판: 횡단보도 위, 그리고 오가는 두 찻길 사이의 가운데 띠(찻길 한가운데)에도 내려앉지 않는다 */
const midRoad=(x,z)=>{for(let a=0;a<8;a++){const cx=Math.cos(a*.3927),cz=Math.sin(a*.3927);let p=0,n=0;for(let d=1;d<=11;d+=1){if(!p&&W.rawRoad(x+cx*d,z+cz*d))p=1;if(!n&&W.rawRoad(x-cx*d,z-cz*d))n=1;if(p&&n)return true;}}return false;};
function curb(q){if(!W.rawRoad(q[0],q[1])&&!midRoad(q[0],q[1]))return q;let fb=null;
  for(let d=1.5;d<60;d+=1.5)for(let a=0;a<16;a++){const u=q[0]+Math.cos(a*.3927)*d,v=q[1]+Math.sin(a*.3927)*d;if(W.blocked(u,v)||W.rawRoad(u,v))continue;if(!midRoad(u,v))return[u,v];if(!fb)fb=[u,v];}
  return fb||q;}
function go(x,z){const q=curb(free(x,z));P.x=q[0];P.z=q[1];P.y=W.hillAt(P.x,P.z);snap=true;tick=0;}
let snap=true,tick=0,edge=0;
const cp=new T.Vector3(),look=new T.Vector3();let roadT=0,beaconT=0;const beacon=new T.Mesh(new T.CylinderGeometry(1.1,1.1,26,16,1,true),new T.MeshBasicMaterial({color:0x35d06a,transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide,fog:false}));beacon.geometry.translate(0,13,0);beacon.visible=false;beacon.renderOrder=5;scene.add(beacon);
/* 신호 알림: 횡단보도 가까이 가면 화면 위에 지금 보행 신호와 남은 시간을 보여 준다. 신호 없는 횡단보도 앞에 서 있으면 차가 멈추도록 알린다 */
let sigT=0,carT=0,lastCw=null,hudK='';
/* 신호 안내(38판에서 고름을 다듬음): 그냥 가장 가까운 횡단보도가 아니라, 지금 건너는 중인 것 > 걸어가는 쪽과 보는 쪽에 있는 것 > 가까운 것 순으로 고른다.
   한번 고른 것은 다른 것이 뚜렷이(2.5m어치) 나을 때만 바꿔서 안내가 떨리지 않게 한다. 차에게 '건너려는 사람이 있다'고 알리는 일(TR.want)은 예전처럼 가장 가까운 것 기준이다 */
let hudC=null;
/* 39판: 안내 고르기와 문구를 다시 짰다.
   - 높이: 다리 밑에 있을 때 머리 위(다리 위)의 횡단보도를 안내하거나 차를 세우지 않는다. 내 높이와 2.2m(+ 떨어진 거리의 15%) 넘게 다른 횡단보도는 보지 않는다.
   - 대상: 화면 안내(hudC)와 '건너려는 사람이 있다'고 차에 알리는 대상(TR.want)을 같은 횡단보도로 맞췄다(전에는 안내는 보는 쪽, 차 세우기는 가장 가까운 쪽이라 서로 다를 수 있었다).
     실제로 들어서도 되는지는 아래 step 의 red() 가 '발을 디딜 자리'의 횡단보도로 따로 따진다.
   - 시간: 기다리는 초록불은 '새로 들어설 수 있는 시간'(깜빡이기 전까지), 깜빡임은 '다음 초록불까지', 빨간불은 '초록불까지', 건너는 중에는 '빨간불까지'를 보여 준다 */
const SIGTXT={g:['초록불','차가 멈췄는지 확인하고 건너요.',n=>n+'초 뒤 깜빡여요'],b:['초록불 깜빡임','다음 신호를 기다려요.',n=>'다음 초록불까지 '+n+'초'],r:['빨간불','인도에서 기다려요.',n=>'초록불까지 '+n+'초'],
  /* 39.1판(선생님 말씀): 빨간불에 찻길 바로 앞(노란 띠보다 찻길 쪽)에 서 있으면 물러서라고 알린다. w 빨간불, v 초록불 깜빡임 */
  w:['빨간불','너무 가까워요. 노란색 안으로 들어가세요!',n=>'초록불까지 '+n+'초'],v:['초록불 깜빡임','건너지 말고 노란색 안으로 들어가세요!',n=>'다음 초록불까지 '+n+'초'],
  c:['건너는 중','주변을 살피며 건너기를 마쳐요.',n=>n?'빨간불까지 '+n+'초':''],n:['신호등 없는 횡단보도','멈춰서 양쪽을 살펴요.',()=>'']};
function sigHud(){const TR=window.Traffic,el=$('sigHud');if(!TR||!el)return;let best=null,bs=1e9,bd=16,keep=null,ks=0,kd=0;
  const fx=-Math.sin(P.face),fz=-Math.cos(P.face),vx=-Math.sin(C.yaw),vz=-Math.cos(C.yaw);
  const sp=W.spanAt?W.spanAt(P.x,P.z):undefined,low=sp!==undefined&&P.y<sp-1.2;      /* 다리 밑에 있다 */
  const onc=!low&&W.rawRoad(P.x,P.z)?W.cwAt(P.x,P.z):null,mid=!onc&&!low&&W.pairAt?W.pairAt(P.x,P.z):null,cr=onc||mid;      /* 지금 딛고 선 횡단보도(가운데 띠 포함) */
  for(const c of W.CW){const dx=P.x-c.x,dz=P.z-c.z;if(Math.abs(dx)>40||Math.abs(dz)>40)continue;const al=Math.abs(dx*c.ux+dz*c.uz),la=Math.abs(dz*c.ux-dx*c.uz),d=Math.max(al-c.dep/2,0)+Math.max(la-c.w/2,0);if(d>=16)continue;
    if(c._y===undefined)c._y=W.hillAt(c.x,c.z);if(Math.abs(c._y-P.y)>2.2+d*.15||(low&&c._y>P.y+1.2+d*.1))continue;      /* 다른 높이(다리 위·아래). 다리 밑에서는 머리 위의 것을 더 엄격하게 거른다 */
    const l=Math.hypot(dx,dz)||1,tf=-(dx*fx+dz*fz)/l,tv=-(dx*vx+dz*vz)/l,sc=c===cr?-100:d-(d>1.2?3.2*Math.max(0,tf)+1.6*Math.max(0,tv)-(tf<-.35?3:0):0);
    if(sc<bs){bs=sc;best=c;bd=d;}if(c===hudC){keep=c;ks=sc;kd=d;}}
  if(keep&&best!==keep&&best!==cr&&ks<bs+2.5){best=keep;bd=kd;}hudC=best;
  /* 횡단보도 위에 서 있는 동안에는(가만히 있어도) 차가 기다린다 */
  if(cr)TR.occupy(cr);
  /* 신호등 없는 횡단보도 앞(2.6m 안)에 서 있으면 차가 멈추도록 알린다. 화면에 안내하는 바로 그 횡단보도에 알린다 */
  if(best&&!best.sig&&!cr&&bd<2.6&&!low)TR.want(best);
  let k='';if(best){const st=best.sig?TR.get(best):null;if(cr)k='c'+(st&&st.p?Math.ceil(st.rem):'');else if(st){k=st.p===1?'g'+Math.ceil(st.ent):st.p===2?'b'+Math.ceil(st.nx):'r'+Math.ceil(st.rem);
      /* 39.1판: 노란 점자 띠(찻길 끝에서 0.31~0.93m)보다 찻길 쪽에 서 있는가. 횡단보도 줄무늬 폭 안에서만 본다 */
      if(st.p!==1&&!low){const dx=P.x-best.x,dz=P.z-best.z,al=Math.abs(dx*best.ux+dz*best.uz),la=Math.abs(dz*best.ux-dx*best.uz);if(al<best.dep/2+.8&&la<best.w/2+.34&&la>best.w/2-.6){k=(st.p===2?'v':'w')+k.slice(1);if(performance.now()-sigT>4000){sigT=performance.now();toast('빨간불이에요. 노란색 안으로 들어가세요!');}}}}
    else k='n';}
  if(carT&&performance.now()>carT){carT=0;if(lastCw&&Cars.list.some(c=>c.r&&Math.hypot(c.x-P.x,c.z-P.z)<32))toast('자동차가 멈췄는지 확인해요!');}
  if(k===hudK)return;hudK=k;if(!k){el.hidden=true;return;}el.hidden=false;const m=k[0],n=k.slice(1),tx=SIGTXT[m],sec=tx[2](n);el.className='glass sig-'+m;
  el.innerHTML='<i></i><b>'+tx[0]+'</b>'+(sec?'<em>'+sec+'</em>':'')+'<span>'+tx[1]+'</span>';}
/* 39판: 찻길에 막혔을 때 세우는 초록 기둥의 자리. 전에는 가장 가까운 횡단보도의 한가운데(찻길 위)였다.
   이제는 지금 선 자리에서 찻길을 건너지 않고 걸어서 닿는 횡단보도의 '건너기 시작하는 자리'(인도 쪽 끝) 가운데 가장 가까운 곳을 고른다.
   1.5m 칸으로 둘레 75m를 훑는다(건물·울타리·물·찻길·횡단보도는 지나가지 않는다). 못 찾으면 예전처럼 가장 가까운 횡단보도 */
function crossStart(px,pz){const S=1.5,R=165,N=Math.ceil(R*2/S)+1,h=(N-1)/2,dist=new Float32Array(N*N).fill(-1),X=i=>px+(i-h)*S,Z=j=>pz+(j-h)*S;
  const free=(x,z)=>!W.blocked(x,z)&&!W.rawRoad(x,z)&&!(W.spanRail&&W.spanRail(x,z));
  const ok=new Int8Array(N*N),isOk=k=>{if(!ok[k]){const i=k%N,j=(k-i)/N;ok[k]=free(X(i),Z(j))?1:2;}return ok[k]===1;};
  /* 횡단보도마다 양 끝(찻길 가장자리에서 0.8~2.4m 물러난 인도 위)을 과녁으로 적어 둔다 */
  const tg=new Map(),ends=[];for(const c of W.CW){if(Math.abs(c.x-px)>R+12||Math.abs(c.z-pz)>R+12)continue;
    for(const sd of[-1,1])for(const e of[.8,1.6,2.4]){const x=c.x-c.uz*(c.w/2+e)*sd,z=c.z+c.ux*(c.w/2+e)*sd,i=Math.round((x-px)/S+h),j=Math.round((z-pz)/S+h);ends.push([x,z,c]);if(i<0||j<0||i>=N||j>=N)continue;const k=j*N+i;if(!tg.has(k))tg.set(k,{x,z,c});}}
  let q=[h*N+h],q2=[],best=null,layer=0;dist[h*N+h]=0;ok[h*N+h]=1;
  while(q.length&&!(best&&layer*S>best.d+4)){layer++;for(const c of q){const i=c%N,j=(c-i)/N,d0=dist[c],x0=X(i),z0=Z(j);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const i2=i+a,j2=j+b;if(i2<0||j2<0||i2>=N||j2>=N)continue;const k=j2*N+i2;if(dist[k]>=0||!isOk(k))continue;
        if(a&&b&&(!isOk(j*N+i2)||!isOk(j2*N+i)))continue;
        if(!free(x0+a*S/3,z0+b*S/3)||!free(x0+a*S*2/3,z0+b*S*2/3))continue;      /* 칸 사이의 얇은 울타리·담을 건너뛰지 않게 */
        const d=d0+(a&&b?1.414:1)*S;dist[k]=d;q2.push(k);const t=tg.get(k);if(t&&(!best||d<best.d))best={x:t.x,z:t.z,d,c:t.c};}}q=q2;q2=[];}
  if(best)return best;
  /* 걸어서 닿는 곳을 못 찾았다: 가장 가까운 횡단보도의 인도 쪽 끝(그것도 없으면 예전처럼 한가운데) */
  for(const e of ends){if(!free(e[0],e[1]))continue;const d=Math.hypot(e[0]-px,e[1]-pz);if(!best||d<best.d)best={x:e[0],z:e[1],d,c:e[2],far:true};}
  if(best)return best;const nc=W.nearCross(px,pz);return nc?{x:nc.x,z:nc.z,d:nc.d,c:null,far:true}:null;}
/* 41판: 버스를 타고 있는 동안의 한 걸음. 버스(js/bus.js)가 주인공과 카메라를 옮겨 놓았으므로, 여기서는 둘레의 나무·건물·이름표만 그 자리에 맞춘다 */
function ride(dt){if(keys.ArrowLeft)C.yaw+=dt*1.6;if(keys.ArrowRight)C.yaw-=dt*1.6;town.update(P.x,P.z,quality);if(--tick<0){tick=14;labels();if(town.cull(cam.position.x,cam.position.z,cam.position.y-W.hillAt(cam.position.x,cam.position.z)))tick=1;}sizeLabels();scene.userData.sky.position.copy(cam.position);}
const PB={x:0,z:0,y:1e4};      /* 버스 안의 주인공은 다른 차에게 '길 위의 사람'이 아니다(js/cars.js 는 높이가 다른 사람을 보지 않는다) */
function step(dt){
  let mx=jx,mz=jz;if(!typing()){if(keys.KeyW||keys.ArrowUp)mz-=1;if(keys.KeyS||keys.ArrowDown)mz+=1;if(keys.KeyA)mx-=1;if(keys.KeyD)mx+=1;if(keys.ArrowLeft)C.yaw+=dt*1.9;if(keys.ArrowRight)C.yaw-=dt*1.9;}
  const l=Math.hypot(mx,mz),moving=l>.05;
  if(moving&&avatar&&avatar.sitting){avatar.act('sit',false);sitBtn.setAttribute('aria-pressed',false);}
  if(moving){const k=Math.min(1,l)/l,s=Math.sin(C.yaw),c=Math.cos(C.yaw),vx=(mx*c+mz*s)*k,vz=(-mx*s+mz*c)*k,sp=speed*(keys.ShiftLeft||keys.ShiftRight?2:1)*(view===2?1.6:1);
    /* 찻길에는 들어가지 못한다(이미 찻길 위라면 빠져나올 수 있게 둔다) */
    /* 35판: 신호등이 있는 횡단보도는 보행 신호가 초록일 때만 들어설 수 있다(인도와 찻길의 경계에서 막는다).
       이미 횡단보도 위에 있으면 신호가 바뀌어도 막지 않는다(끝까지 건너가게 둔다) */
    const lowP=(x,z)=>{if(!W.spanAt)return false;const sp=W.spanAt(x,z);return sp!==undefined&&P.y<sp-1.2;};      /* 38판(3차): 그 자리로 가면 다리 밑인가 */
    const in0=W.onRoad(P.x,P.z)&&!lowP(P.x,P.z),raw0=W.rawRoad(P.x,P.z)&&!lowP(P.x,P.z),TR=window.Traffic;
    const pg=W.pairAt?W.pairAt(P.x,P.z):null;      /* 37판: 큰길 횡단보도의 가운데 띠에 서 있으면 나머지 절반도 그대로 건넌다 */
    const red=(x,z)=>{if(raw0||!TR||!W.rawRoad(x,z))return false;const c=W.cwAt(x,z);if(!c||TR.canEnter(c))return false;if(pg&&(pg===c||pg.mate===c))return false;if(performance.now()-sigT>3200){sigT=performance.now();toast(TR.get(c).p===2?'초록불이 깜빡여요. 다음 신호를 기다려요.':'빨간불이에요. 노란색 안으로 들어가세요!');}return true;};
    /* 38판(3차): 골짜기 위의 다리. 위(다리 바닥)와 밑(골짜기 바닥)을 따로 걷는다.
       sp: 그 자리 다리 바닥의 높이(다리 위가 아니면 undefined). 밑에 있다 = 내 높이가 다리 바닥보다 1.2m 넘게 낮다.
       밑에서는 머리가 닿는 곳(높이 SPC.clear 미만)과 다릿발, 물로는 못 가고, 위에서는 다리 가장자리(난간) 밖으로 못 나간다. 옆 비탈에서 다리 위로 바로 올라서지도 못한다 */
    const sp0=W.spanAt?W.spanAt(P.x,P.z):undefined,low0=sp0!==undefined&&P.y<sp0-1.2;
    /* 39판: 나무 데크와 계단은 끝에서만 드나든다. 옆에서 올라서거나 뛰어내리면 높이가 한 번에(많게는 1.9m) 바뀌어 몸이 튀었다.
       데크 위이거나 데크로 가는 걸음에서, 딛을 자리의 높이가 지금 선 자리와 0.7m 넘게 다르면 막는다(난간이 있는 옆면) */
    /* 39판(이어서): 데크 위에서 데크 위로(계단 디딤판)는 0.75m까지, 땅과 데크 사이는 0.4m까지만 딛는다. 전에는 둘 다 0.7m여서 비탈이 데크 옆에 바짝 올라온 곳에서 옆으로 0.65m를 한 번에 올라섰다 */
    /* 39.1판: 높은 데크(달팽이 언덕의 데크 다리)는 밑으로 지나갈 수 있다. 내 높이(P.y)를 함께 물어 위·밑을 가린다. 밑에서는 머리가 닿는 곳(2.1m 미만)으로 못 간다 */
    const dk0=W.deckAt&&W.deckAt(P.x,P.z,P.y)!==undefined,dkB=W.deckAt?(x,z)=>{const a=W.deckAt(x,z,P.y)!==undefined;if(!a&&W.deckClear){const c=W.deckClear(x,z);if(c!==undefined&&c<2.1)return true;}return(a||dk0)&&Math.abs(W.groundAt(x,z,P.y)-W.groundAt(P.x,P.z,P.y))>(a&&dk0?.75:.4);}:()=>false;
    const sol0=W.solidAt&&W.solidAt(P.x,P.z,P.y),sol=W.solidAt&&!sol0?(x,z)=>W.solidAt(x,z,P.y):()=>false;      /* 40.1판: 놀이터의 단단한 물건 */
    const B0=(x,z)=>sol(x,z)||W.blocked(x,z)||(!in0&&W.onRoad(x,z))||red(x,z)||dkB(x,z);
    const B=W.spanAt&&W.SPANS.length?(x,z)=>{const sp=W.spanAt(x,z);
      if(sp!==undefined){if(P.y<sp-1.2)return sp-W.groundAt(x,z)<W.SPC.clear||W.pierAt(x,z)||W.wetLow(x,z)||W.blocked(x,z)||sol(x,z)||dkB(x,z);      /* 다리 밑으로(40.1판: 다리 밑의 한 단 높은 마당 옆면으로는 못 올라선다) */
        if(sp0===undefined&&Math.abs(P.y-sp)>.6)return true;}                                                              /* 옆 비탈에서 다리 위로는 못 올라선다 */
      else if(sp0!==undefined&&!low0&&W.hillAt(x,z)<P.y-1)return true;                                                       /* 다리 위에서 가장자리 밖으로는 못 나간다 */
      if(!low0&&P.y>W.preAt(x,z)-2&&W.spanRail(x,z))return true;                                                              /* 난간 */
      return B0(x,z);}:B0;
    let left=sp*dt;while(left>0){const d=Math.min(.45,left);left-=d;const nx=P.x+vx*d,nz=P.z+vz*d;
      if(!in0&&W.onRoad(nx,nz)&&!lowP(nx,nz)&&!W.blocked(nx,nz)&&performance.now()-roadT>5000){roadT=performance.now();const nc=crossStart(P.x,P.z);if(nc){beacon.position.set(nc.x,W.hillAt(nc.x,nc.z),nc.z);beacon.visible=true;beaconT=roadT+9000;toast('찻길이에요. 초록 기둥이 선 곳에서 횡단보도로 건너요! (약 '+Math.max(5,Math.round(nc.d/5)*5)+'m)');}else toast('찻길이에요. 횡단보도로 건너요!');}
      if(!B(nx,nz)){P.x=nx;P.z=nz;}else if(!B(nx,P.z))P.x=nx;else if(!B(P.x,nz))P.z=nz;
      else{const e=.8;let ok=false;for(const a of[e,-e]){const q=P.x+(vx*Math.cos(a)-vz*Math.sin(a))*d*.6,w=P.z+(vx*Math.sin(a)+vz*Math.cos(a))*d*.6;if(!B(q,w)){P.x=q;P.z=w;ok=true;break;}}if(!ok)break;}}
    /* 횡단보도에 들어선 순간: 안내 말을 띄우고, 건너는 동안 차가 기다리도록 알린다 */
    if(TR){const raw1=W.rawRoad(P.x,P.z)&&!lowP(P.x,P.z),c=raw1?W.cwAt(P.x,P.z):null;if(c){TR.occupy(c);if(!raw0&&c!==lastCw&&c.mate===lastCw&&lastCw)lastCw=c;if(!raw0&&c!==lastCw){lastCw=c;sigT=performance.now();toast(!c.sig?'신호등이 없는 횡단보도예요. 주변을 살피며 건너요.':TR.get(c).p===1?'초록불이에요. 주변을 살피며 건너요.':'주변을 살피며 건너기를 마쳐요.');carT=performance.now()+1500;}}else if(!raw1){const g=W.pairAt?W.pairAt(P.x,P.z):null;if(g)TR.occupy(g);else lastCw=null;}}
    if(Math.hypot(P.x,P.z)>D.r-3&&performance.now()-edge>6000){edge=performance.now();toast('여기까지가 탐험할 수 있는 곳이에요');}
    const t=Math.atan2(-vx,-vz);let q=t-P.face;q=Math.atan2(Math.sin(q),Math.cos(q));P.face+=q*Math.min(1,dt*12);}
  let y=W.hillAt(P.x,P.z,snap?undefined:P.y);if(W.spanAt&&!snap){const sp=W.spanAt(P.x,P.z);if(sp!==undefined&&P.y<sp-1.2)y=W.groundAt(P.x,P.z);}      /* 38판(3차): 다리 밑에 있으면 골짜기 바닥을 딛는다 */
  P.y+=(y-P.y)*(snap?1:Math.min(1,dt*14));
  hero.position.set(P.x,P.y,P.z);hero.rotation.y=P.face;hero.visible=view!==1;hero.scale.setScalar(view===2?Math.max(.82,sky.h/28):.82);if(avatar&&hero.visible)avatar.update(dt*(speed>8?1.6:1),moving);
  camera(dt);
  town.update(P.x,P.z,quality);      /* 35판: 나무 목록은 프레임마다 살핀다(다시 짜는 것은 5m 움직였을 때만) */
  if(--tick<0){tick=14;labels();if(town.cull(cam.position.x,cam.position.z,cam.position.y-W.hillAt(cam.position.x,cam.position.z)))tick=1;drawMini();}
  sizeLabels();scene.userData.sky.position.copy(cam.position);}
function camera(dt){const s=Math.sin(C.yaw),c=Math.cos(C.yaw);
  if(view===1){cam.position.set(P.x,P.y+1.35,P.z);look.set(P.x-s*Math.cos(C.pitch),P.y+1.35-Math.sin(C.pitch),P.z-c*Math.cos(C.pitch));cam.lookAt(look);snap=false;return;}
  if(view===2){const p=Math.max(.35,C.pitch);cp.set(P.x+s*sky.h/Math.tan(p),P.y+sky.h,P.z+c*sky.h/Math.tan(p));cam.position.lerp(cp,snap?1:Math.min(1,dt*7));cam.lookAt(P.x,P.y+2,P.z);snap=false;return;}
  /* 뒤에서: 건물 벽을 뚫지 않게 거리를 줄이되, 갑자기 바짝 붙지 않게 천천히 당기고 너무 가까이는 가지 않는다. 땅에서 1m 아래로는 내려가지 않는다 */
  const h=heroH*.8,pt=Math.max(-.04,C.pitch),cq=Math.cos(pt),sq=Math.sin(pt);let d=C.dist;for(let t=.8;t<C.dist;t+=.4){const b=W.inBuilding(P.x+s*cq*t,P.z+c*cq*t,.3);if(b&&P.y+h+sq*t<b.h+.5){d=Math.max(C.dist*.5,t-.5);break;}const u=W.hwTop&&W.hwTop(P.x+s*cq*t,P.z+c*cq*t);if(u!==undefined&&P.y+h+sq*t<u){d=Math.max(C.dist*.35,t-.6);break;}}
  C.d+=(d-C.d)*(snap?1:Math.min(1,dt*(d<C.d?7:2.5)));const X=P.x+s*cq*C.d,Z=P.z+c*cq*C.d,cy0=Math.max(W.hillAt(X,Z)+1,P.y+h+sq*C.d);let cy=cy0;
  /* 38판(3차): 캐릭터가 다리 밑에 있으면 카메라도 다리 판 밑에 둔다(판을 뚫고 올라가지 않게) */
  if(W.spanAt){const sp=W.spanAt(P.x,P.z),sc=W.spanAt(X,Z),T0=W.SPC.T+.35;let cap=1e9;if(sp!==undefined&&P.y<sp-1.2)cap=sp-T0;if(sc!==undefined&&P.y<sc-1.2){cap=Math.min(cap,sc-T0);cy=Math.max(W.groundAt(X,Z)+1,P.y+h+sq*C.d);}if(cy>cap)cy=cap;}
  if(W.FLYS&&W.FLYS.length){const a=W.flyAt(P.x,P.z,1),b=W.flyAt(X,Z,1),y=b!==undefined?b:a;if(y!==undefined&&P.y<y-3&&cy>y-3.4)cy=y-3.4;}      /* 40판: 고가 밑에서는 카메라가 거더를 뚫고 올라가지 않는다 */
  if(W.pilAt){const a=W.pilAt(P.x,P.z),b=W.pilAt(X,Z),y=Math.min(a===undefined||P.y>a?1e9:a,b===undefined||P.y>b?1e9:b)-.4;if(cy>y)cy=y;}      /* 45판: 건물 밑 기둥 사이(정문 앞 파크릭스)에서는 천장 밑에 둔다 */
  C.y=snap?cy:C.y+(cy-C.y)*Math.min(1,dt*12);cam.position.set(X,C.y,Z);cam.lookAt(P.x,P.y+h,P.z);snap=false;}

/* 지도 그리기: 미니맵과 전체 지도가 함께 쓴다 */
const ORD=W.areas,path=(g,p,close)=>{g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);if(close)g.closePath();};
const BK={apt:'#b9aa98',house:'#cdbfa9',comm:'#b7b3bd',office:'#a9b3c4',school:'#e3b768',mine:'#e08a3c',indus:'#b3bac0',green:'#dfe8df',park:'#c9c1ae'},RK=['#e59b6b','#f3cf7a','#fff','#fff','#fbf8f0','#e6d3bd','#dcb9a2','#d3c39b','#cdb096'];
function drawMap(g,w,h,cx,cz,s){g.setTransform(1,0,0,1,0,0);g.fillStyle='#d5dcb9';g.fillRect(0,0,w,h);g.setTransform(s,0,0,s,w/2-cx*s,h/2-cz*s);
  const a=cx-w/2/s,b=cz-h/2/s,c=cx+w/2/s,d=cz+h/2/s,vis=q=>q[0]<c&&q[2]>a&&q[1]<d&&q[3]>b;
  for(const e of ORD)if(vis(e.b)&&(e.b[2]-e.b[0])*s>1.5){g.fillStyle=W.GC[e.k];g.beginPath();for(const r of e.g)path(g,r,true);g.fill('evenodd');}
  g.lineCap=g.lineJoin='round';g.strokeStyle=W.GC.water;for(const o of W.wl){g.lineWidth=Math.max(o.w,1.5/s);g.beginPath();path(g,o.p);g.stroke();}
  for(const pass of[0,1])for(const r of W.roads){if((r.k>=4&&s<.22)||(r.k===3&&s<.1)||!vis(r.b))continue;if(!pass&&(r.k>3||s<.35))continue;g.strokeStyle=pass?RK[r.k]:'#b9ab92';g.lineWidth=Math.max(r.w,(r.k<2?2:1)/s)+(pass?0:2/s);g.beginPath();path(g,r.p);g.stroke();}
  for(const F of W.FLYS||[])if(vis(F.b))for(const pass of[0,1]){g.lineCap='butt';g.strokeStyle=pass?RK[0]:'#b9785a';g.lineWidth=Math.max(F.q.hw*2,2/s)+(pass?0:3/s);g.beginPath();const A=F.P(-F.q.over,0),B=F.P(F.len+F.q.over,0);g.moveTo(A[0],A[1]);for(const v of F.q.line.slice(1,-1))g.lineTo(v[0],v[1]);g.lineTo(B[0],B[1]);g.stroke();g.lineCap='round';}
  if(s>.09)for(const k of W.blds)if(vis(k.b)&&(k.b[2]-k.b[0])*s>1){g.fillStyle=BK[k.t];g.beginPath();for(const r of k.g)path(g,r,true);g.fill('evenodd');}
  g.setTransform(1,0,0,1,0,0);}
function arrow(g,x,y,r,yaw){g.save();g.translate(x,y);g.rotate(-yaw);g.beginPath();g.moveTo(0,-r);g.lineTo(r*.72,r*.8);g.lineTo(0,r*.4);g.lineTo(-r*.72,r*.8);g.closePath();g.fillStyle='#d9372b';g.strokeStyle='#fff';g.lineWidth=r*.28;g.lineJoin='round';g.stroke();g.fill();g.restore();}
const mc=document.createElement('canvas');mc.width=mc.height=720;const mg=mc.getContext('2d');let mx0=1e9,mz0=1e9;const MS=.5;
function drawMini(){if(Math.hypot(P.x-mx0,P.z-mz0)>190){mx0=P.x;mz0=P.z;drawMap(mg,720,720,mx0,mz0,MS);}
  const g=$('mini').getContext('2d');g.fillStyle='#d5dcb9';g.fillRect(0,0,300,300);g.drawImage(mc,150-360-(P.x-mx0)*MS,150-360-(P.z-mz0)*MS);const gx=150+(W.gate.x-P.x)*MS,gz=150+(W.gate.z-P.z)*MS;g.fillStyle='#e08a3c';g.strokeStyle='#fff';g.lineWidth=4;g.beginPath();const a=Math.atan2(gz-150,gx-150),l=Math.min(126,Math.hypot(gx-150,gz-150));g.arc(150+Math.cos(a)*l,150+Math.sin(a)*l,9,0,7);g.stroke();g.fill();arrow(g,150,150,17,view===1?C.yaw:P.face);}
const M={x:0,z:0,s:.1,t:null};
let bigQ=false;const reBig=()=>{if(bigQ)return;bigQ=true;requestAnimationFrame(()=>{bigQ=false;drawBig();});};
function drawBig(){const c=$('big'),r=c.getBoundingClientRect(),q=Math.min(devicePixelRatio||1,1.5),w=Math.round(r.width*q),h=Math.round(r.height*q);if(!w)return;if(c.width!==w||c.height!==h){c.width=w;c.height=h;}const g=c.getContext('2d'),s=M.s*q;drawMap(g,w,h,M.x,M.z,s);
  const X=x=>w/2+(x-M.x)*s,Z=z=>h/2+(z-M.z)*s;g.strokeStyle='#d9372b';g.setLineDash([10*q,8*q]);g.lineWidth=2*q;g.beginPath();g.arc(X(0),Z(0),D.r*s,0,7);g.stroke();g.setLineDash([]);
  /* 이름: 겹치지 않는 것만 */
  const used=[],f=13*q;g.font=`bold ${f}px "Town Sans","Malgun Gothic","Apple SD Gothic Neo",sans-serif`;g.textAlign='center';g.textBaseline='middle';const pr={school:1,park:2,water:2,public:1,apt:3,peak:3,bld:4,stop:5};
  const put=(p,col)=>{const x=X(p.x),y=Z(p.z);if(x<0||y<0||x>w||y>h)return;const m=g.measureText(p.n).width/2+4*q;if(used.some(u=>Math.abs(u[0]-x)<u[2]+m&&Math.abs(u[1]-y)<f*1.4))return;used.push([x,y,m]);g.lineWidth=4*q;g.strokeStyle='#fffdf7';g.lineJoin='round';g.strokeText(p.n,x,y);g.fillStyle=col;g.fillText(p.n,x,y);};
  put({n:'화성바른초등학교',x:-18,z:20},'#b3470f');for(const p of pois.slice().sort((a,b)=>pr[a.k]-pr[b.k]))if((M.s>.055||pr[p.k]<2)&&(M.s>.16||pr[p.k]<3)&&(M.s>.5||pr[p.k]<4))put(p,TINT[p.k]);
  arrow(g,X(P.x),Z(P.z),13*q,P.face);if(M.t){g.beginPath();g.arc(X(M.t.x),Z(M.t.z),9*q,0,7);g.fillStyle='#1c6fb8';g.strokeStyle='#fff';g.lineWidth=3*q;g.fill();g.stroke();}}
function openMap(){hideActs();$('mapPanel').hidden=false;const r=$('big').getBoundingClientRect();M.x=P.x;M.z=P.z;M.s=Math.min(r.width,r.height)/(D.r*2.15);M.t=null;$('goBox').hidden=true;drawBig();}
function closeMap(){$('mapPanel').hidden=true;}
const zoomTo=f=>{M.s=Math.max(.03,Math.min(3,M.s*f));reBig();};
$('miniBtn').onclick=openMap;$('mapClose').onclick=closeMap;$('zIn').onclick=()=>zoomTo(1.6);$('zOut').onclick=()=>zoomTo(1/1.6);$('zMe').onclick=()=>{M.x=P.x;M.z=P.z;reBig();};
{const c=$('big'),pt=new Map();let mv=0,pin=0;c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);if(pt.size===1)mv=0;});
  c.addEventListener('pointermove',e=>{const a=pt.get(e.pointerId);if(!a)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];a[0]=e.clientX;a[1]=e.clientY;mv+=Math.abs(dx)+Math.abs(dy);if(pt.size===2){mv=99;const[p,q]=[...pt.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pin)zoomTo(d/pin);pin=d;return;}if(mv>8){M.x-=dx/M.s;M.z-=dy/M.s;reBig();}});
  const up=(e,tap)=>{if(!pt.delete(e.pointerId))return;pin=0;if(tap&&mv<=8){const r=c.getBoundingClientRect(),x=M.x+(e.clientX-r.left-r.width/2)/M.s,z=M.z+(e.clientY-r.top-r.height/2)/M.s;if(Math.hypot(x,z)>D.r-10){toast('빨간 점선 안쪽을 눌러 주세요');return;}M.t={x,z};let b=null,bd=Math.max(60,22/M.s);for(const p of pois){const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;b=p;}}const n=W.nearRoad(x,z,30,o=>o.name);$('goName').textContent=b?b.n:n?n.r.name:'고른 곳';$('goBox').hidden=false;reBig();}};
  c.addEventListener('pointerup',e=>up(e,true));c.addEventListener('pointercancel',e=>up(e,false));c.addEventListener('wheel',e=>{e.preventDefault();zoomTo(Math.exp(-e.deltaY*.0015));},{passive:false});}
for(const k of D.key){const b=document.createElement('button');b.type='button';b.textContent=k[0];b.onclick=()=>{if(k[1]===null){go(START.x,START.z);C.yaw=0;}else go(k[1],k[2]);closeMap();toast(k[0]+(k[1]===null?'으로 왔어요':' 쪽으로 왔어요'));};$('keys').append(b);}
/* 41판: 스쿨버스 타는 곳으로 바로 가기(43판: 학교 교문 단추 바로 뒤에 놓는다) */
if(window.Bus)for(const R of Bus.ROUTES.filter(r=>r.jump).reverse()){const[i,t,y]=R.jump,b=document.createElement('button');b.type='button';b.className='bus '+R.kind;b.innerHTML='<svg class="ic"><use href="#i-bus"/></svg>';b.append(t);b.onclick=()=>{go(...R.st[i].w);C.yaw=P.face=y;closeMap();toast(t.replace(/\(.*/,'')+'으로 왔어요');};$('keys').firstChild.after(b);}
$('goBtn').onclick=()=>{if(!M.t)return;go(M.t.x,M.t.z);closeMap();toast($('goName').textContent+' 쪽으로 왔어요');};

/* 시작 */
let hinted=false;
$('btnGo').onclick=()=>{on=true;$('start').hidden=true;document.body.classList.remove('wait');view=0;C.yaw=0;C.pitch=.2;snap=true;tick=0;$('btnGo').blur();cam.clearViewOffset();bright(1);cam.fov=FOV();cam.updateProjectionMatrix();
  if($('view').animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches)$('view').animate([{opacity:0},{opacity:1}],{duration:420,easing:'ease-out'});
  /* 조작 방법은 처음 화면에 늘어놓지 않고, 처음 출발할 때 한 번만 알려 준다(자세한 것은 설정에 있다) */
  if(!hinted){hinted=true;toast(matchMedia('(pointer:coarse)').matches?'왼쪽 동그라미로 움직이고, 화면을 밀어 둘러보세요':'W A S D로 움직이고, 마우스를 끌어 둘러보세요',5200);}};
$('btnDeco').onclick=()=>Studio.open();$('btnChar').onclick=()=>{closeSet();Studio.open('char');};
/* 40.2판: 처음 화면. 교문 건너편 인도에 고른 캐릭터가 서 있고 뒤로 학교가 보인다. 탐험하던 자리(P)는 그대로 두고 이 자리(LOB)만 따로 쓴다 */
const LOB={x:28,z:-57,y:0,a:3.42,turn:0,fov:34,q:null};addEventListener('resize',()=>{LOB.q=null;});
Studio.turn($('lbStage'),()=>LOB.turn,v=>{LOB.turn=v;},()=>{if(avatar&&!avatar.acting)avatar.act(Math.random()<.5?'jump':'wave');});
/* 해를 등진 자리라 얼굴이 어둡다. 등(빛)을 더하면 모든 재질의 셰이더를 다시 만들어야 해서, 처음 화면에서만 캐릭터 색을 조금 밝혀 앞에서 비추는 빛을 흉내 낸다 */
function bright(v){avatar.root.traverse(o=>{if(o.isMesh&&o.material.vertexColors)o.material.color.setScalar(v);});LOB.lit=v>1?avatar:null;}
function lobby(t,dt){view=0;if(LOB.lit!==avatar)bright(1.42);const q=LOB.q||(LOB.q=Studio.box($('lbStage')));if(cam.fov!==LOB.fov)cam.fov=LOB.fov;const k=Studio.fit(cam,q),a=LOB.a+Math.sin(t*.00016)*.05,d=1.99/2/Math.tan(LOB.fov*Math.PI/360)/k,cy=LOB.y+.74;
  cam.position.set(LOB.x+Math.sin(a)*d,cy+d*.07,LOB.z+Math.cos(a)*d);cam.lookAt(LOB.x,cy,LOB.z);
  hero.visible=true;hero.scale.setScalar(.82);hero.position.set(LOB.x,LOB.y,LOB.z);hero.rotation.y=LOB.a+Math.PI-.12+LOB.turn;avatar.update(dt,false);
  if(--tick<0){tick=60;town.cull(cam.position.x,cam.position.z,cam.position.y-LOB.y);town.update(LOB.x,LOB.z,quality);}scene.userData.sky.position.copy(cam.position);}
/* 38판(8차, 선생님 말씀): 버전 표시. 지금 열려 있는 화면이 몇 번째 버전인지, 올라와 있는 가장 새 버전과 같은지 알려 준다.
   이 화면의 버전은 index.html 맨 위(<html data-ver data-date>)에 적혀 있고, 올라와 있는 버전은 version.json 을 그때그때 새로 받아 견준다.
   둘 다 tools/set_version.py 가 한 번에 바꾼다. 화면 아래의 출처 글에도 번호를 붙여서, 화면을 찍은 그림만 보고도 어느 버전인지 알 수 있다 */
const VER=document.documentElement.dataset.ver||'?',VDATE=document.documentElement.dataset.date||'';let verNew='',verT=-1e9;
const vnewer=(a,b)=>{const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0;}return false;};
function verShow(st){const msg={ok:'최신 버전이에요',new:'새 버전 '+verNew+'이 나왔어요',off:'최신인지 확인하지 못했어요'}[st]||'최신인지 확인하는 중…';
  for(const id of['verStart','verSet']){const el=$(id);el.dataset.st=st;el.querySelector('.vt').textContent='버전 '+VER+(id==='verSet'&&VDATE?' ('+VDATE+')':'');el.querySelector('.vs').textContent=msg;el.querySelector('button').hidden=st!=='new';}
  $('credit').innerHTML='© OpenStreetMap · 출처<span></span>';$('credit').lastChild.textContent=' · 버전 '+VER+(st==='new'?' (새 버전 있음)':'');}
function verCheck(){if(location.protocol==='file:'){verShow('off');return;}const t=performance.now();if(t-verT<60000)return;verT=t;
  fetch('version.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject()).then(j=>{verNew=String(j&&j.v||'');verShow(verNew&&vnewer(verNew,VER)?'new':'ok');}).catch(()=>verShow('off'));}
/* 새 버전 받기: 이 화면(index.html)을 서버에서 새로 받아 다시 연다. 그래도 예전 것이 나오면 두 번째에는 주소 뒤에 ?v=번호 를 붙여 연다 */
function verGo(){let tried='';try{tried=sessionStorage.getItem('verTry')||'';sessionStorage.setItem('verTry',verNew);}catch(e){}
  if(tried===verNew){location.replace(location.pathname+'?v='+encodeURIComponent(verNew));return;}
  fetch(location.pathname+location.search,{cache:'reload'}).catch(()=>{}).then(()=>location.reload());}
for(const id of['verStart','verSet'])$(id).querySelector('button').onclick=verGo;
verShow('');verCheck();addEventListener('pageshow',verCheck);document.addEventListener('visibilitychange',()=>{if(!document.hidden)verCheck();});
/* 38판(7차, 선생님 말씀): 휴대전화의 '뒤로 가기'. 누르자마자 사이트를 나가지 않고, 열려 있는 것을 위에서부터 하나씩 닫는다.
   찍은 사진 → 행동 메뉴 → 지도 → 설정 → 사진 찍기 화면 → 탐험(처음 화면으로) 차례다. 처음 화면에서 한 번 더 누르면 그때 사이트를 나간다.
   무엇이 열릴 때마다 방문 기록에 한 칸을 쌓고(history.pushState), 화면의 단추로 닫으면 그만큼 되돌린다(history.go).
   무엇이 열려 있는지는 따로 적어 두지 않고 화면 상태에서 그때그때 읽는다(LAY). 그래서 열고 닫는 코드는 그대로 두었다 */
function toStart(){on=false;Bus.hide();for(const k in keys)keys[k]=false;jx=jz=0;$('knob').style.transform='';$('start').hidden=false;document.body.classList.add('wait');view=0;$('btnView').dataset.v=0;
  $('btnGo').textContent='이어서 탐험하기';$('startMsg').hidden=false;$('startMsg').textContent='뒤로 가기를 한 번 더 누르면 사이트에서 나가요';LOB.q=null;LOB.turn=0;tick=0;}
const LAY=[[()=>on,toStart],[()=>photo,()=>setPhoto(false)],[()=>!$('setPanel').hidden,closeSet],[()=>!$('mapPanel').hidden,closeMap],[()=>Bus.on,()=>Bus.quit()],[()=>!$('busPanel').hidden,()=>Bus.closePanel()],[()=>!$('actMenu').hidden,hideActs],[()=>!$('shotPanel').hidden,closeShot],[()=>Studio.on,()=>Studio.close()]];
let hD=0,hWait=false;const hDepth=()=>LAY.reduce((n,l)=>n+(l[0]()?1:0),0);
function hSync(){if(hWait)return;const d=hDepth();try{if(d>hD){for(let i=hD+1;i<=d;i++)history.pushState({hs:i},'');hD=d;}
    else if(d<hD){const n=hD-d;hD=d;hWait=true;history.go(-n);setTimeout(()=>{if(hWait){hWait=false;hSync();}},700);}}catch(e){hWait=false;}}
addEventListener('popstate',e=>{const n=e.state&&e.state.hs||0;hWait=false;hD=n;      /* n: 지금 서 있는 칸의 번호(처음 화면이 0) */
  for(let g=0;g<8&&hDepth()>n;g++)for(let i=LAY.length-1;i>=0;i--)if(LAY[i][0]()){LAY[i][1]();break;}hSync();});
try{if(history.state&&history.state.hs)history.replaceState(null,'');}catch(e){}      /* 새로 고침 뒤에 남은 예전 칸은 처음 화면으로 본다 */
{const mo=new MutationObserver(hSync);for(const id of['start','setPanel','mapPanel','actMenu','shotPanel','charPanel','busPanel'])mo.observe($(id),{attributes:true,attributeFilter:['hidden']});mo.observe(document.body,{attributes:true,attributeFilter:['class']});}
let last=0;
/* 39판(검사용): 화면을 그리지 않고 게임 시간을 n걸음(걸음마다 dt초) 흘린다. 앞으로 가기를 누른 채이며 sp를 주면 그 빠르기로 간다.
   실제 프레임과 같은 순서(움직임 → 신호 → 안내 띠 → 차 → 사람)를 그대로 부른다. 탐방 경로를 순간이동 없이 걸어 보는 검사가 쓴다 */
let simT=0;function sim(n,dt,sp){const s0=speed;if(sp)speed=sp;keys.KeyW=true;simT=Math.max(simT,performance.now());for(let i=0;i<n;i++){simT+=dt*1000;step(dt);if(window.Traffic)Traffic.tick(dt);sigHud();Cars.update(dt,P);Life.update(dt,P,simT);}keys.KeyW=false;speed=s0;}
function loop(t){requestAnimationFrame(loop);let dt=Math.min(.1,(t-last)/1000||0);const raw=(t-last)/1000;last=t;if(!$('mapPanel').hidden||!$('setPanel').hidden&&0)return;if(Studio.on){Studio.frame(dt);return;}const A=on?P:LOB;
  if(!on)lobby(t,dt);
  else{const d0=dt;if(Bus.rate>1){/* 42판: 버스 배속. 걸음 하나가 .1초를 넘지 않게 나눠서, 신호·차·사람까지 함께 빠르게 흘린다(느린 기기에서는 세 걸음까지) */const n=Math.min(3,Math.ceil(dt*Bus.rate/.1-.001));dt=Math.min(.1,dt*Bus.rate/n);for(let i=1;i<n&&Bus.rate>1;i++){Bus.update(dt);if(window.Traffic)Traffic.tick(dt);PB.x=P.x;PB.z=P.z;Cars.update(dt,PB);Life.update(dt,A,t);}}
    if(Bus.update(dt))ride(d0);else step(d0);Bus.button(dt);if(raw<.5)tune(raw);}
  {const sky2=view===2;cam.getWorldDirection(sF);const fl=Math.hypot(sF.x,sF.z)||1;sunAt(A.x,A.y,A.z,sky2?Math.min(420,110+sky.h*.9):125,sky2?0:sF.x/fl,sky2?0:sF.z/fl);}if((tick&15)===0)hero.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  shadow.visible=view!==1;
  if(scene.userData.waterU)scene.userData.waterU.value=t/1000;if(beacon.visible){if(performance.now()>beaconT)beacon.visible=false;else beacon.scale.y=.85+.15*Math.sin(t*.006);}
  if(window.Traffic)Traffic.tick(dt);if(on&&!Bus.on)sigHud();
  if(Bus.on){PB.x=P.x;PB.z=P.z;}Cars.update(dt,Bus.on?PB:A);Life.update(dt,A,t);Decor.update(A);
  Gfx.render();}
/* 동네를 짓는 몇 초 동안 보일 첫 화면(캐릭터 그림과 무대)을 먼저 그려 둔다 */
try{Studio.first((id,hi)=>{pick(id,hi);LOB.turn=0;});}catch(e){console.error(e);}
/* 첫 화면이 눈에 보인 다음에 짓기 시작한다(다 읽었다는 신호가 늦으면 0.6초만 기다린다) */
let begun=false;function begin(){if(begun)return;begun=true;try{const t0=performance.now();W.gl=R;town=W.build(scene,Math.min(4,R.capabilities.getMaxAnisotropy()));window.Explore={hudId:()=>hudC&&hudC.id,crossStart,sim,P,C,R,scene,cam,go,M,setMode,setPhoto,placeName,get lv(){return lv;},get fps(){return scene.userData.fps;},setView:v=>{while(view!==v)$('btnView').click();},ms:performance.now()-t0};{const q=curb([START.x,START.z]);START.x=q[0];START.z=q[1];if(!on){P.x=q[0];P.z=q[1];}}{const q=curb(free(LOB.x,LOB.z));LOB.x=q[0];LOB.z=q[1];LOB.y=W.hillAt(q[0],q[1]);tick=0;}$('btnGo').disabled=$('btnDeco').disabled=false;$('btnGo').textContent='출발하기';if(window.Traffic)Traffic.init(W);Cars.init(scene,W);Life.init(scene,W);Decor.init(scene,W);
  Bus.init(scene,W,{P,C,cam,hero,avatar:()=>avatar,toast,drawMap,snap:()=>{tick=0;},
    /* 버스를 부를 때: 뒤에서 보기로 바꾸고 앉아 있으면 일으킨다. 내릴 때: 내린 자리에 세운다(near 면 가까운 인도를 찾는다) */
    enter(){view=0;$('btnView').dataset.v=0;hideActs();if(avatar&&avatar.sitting){avatar.act('sit',false);sitBtn.setAttribute('aria-pressed',false);}for(const k in keys)keys[k]=false;jx=jz=0;$('knob').style.transform='';$('sigHud').hidden=true;hudK='';tick=0;},
    leave(o,near){if(near)go(o.x,o.z);else{P.x=o.x;P.z=o.z;P.y=W.hillAt(o.x,o.z);snap=true;tick=0;}P.face=Math.atan2(-o.hx,-o.hz);C.yaw=P.face;C.pitch=.2;hero.visible=true;hero.scale.setScalar(.82);}});
  requestAnimationFrame(loop);}catch(e){console.error(e);fail('동네를 짓다가 문제가 생겼어요. 새로고침해 주세요.');}}
addEventListener('load',()=>setTimeout(begin,60));setTimeout(begin,600);
})();
