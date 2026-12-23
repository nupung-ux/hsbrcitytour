/* 조작과 화면: 걷기, 카메라, 이름표, 지도 */
(function(){
'use strict';
const $=i=>document.getElementById(i),T=THREE,W=window.World,D=W.D;
document.body.classList.add('wait');
const fail=m=>{$('err').textContent=m;$('err').hidden=false;};
let R;try{R=new T.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'});}catch(e){fail('이 기기에서는 3D 화면을 열 수 없어요. 크롬이나 엣지 최신 버전으로 열어 주세요.');return;}
$('view').addEventListener('webglcontextlost',e=>{e.preventDefault();fail('3D 화면이 멈췄어요. 새로고침해 주세요.');});
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.25,7000),SKY='#dbe6ee';
scene.background=new T.Color(SKY);scene.fog=new T.Fog(SKY,520,3200);
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.92;
scene.add(new T.HemisphereLight(0xbcd6ff,0x8a8468,1.45));const sun=new T.DirectionalLight(0xffe2b8,4.9),SUN=new T.Vector3(-.55,.62,.6).normalize();sun.position.copy(SUN);scene.add(sun);scene.add(sun.target);
/* 진짜 그림자: 캐릭터 둘레만 그림자 지도로 그린다. 느린 기기에서는 끄고 바닥에 칠한 그림자로 돌아간다 */
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.5;scene.userData.realShadow=true;let shR=0;
/* 그림자 상자는 보는 쪽으로 당겨 놓고, 빛의 눈금에 맞춰 움직여 일렁이지 않게 한다. 상자 가장자리에서는 그림자가 서서히 옅어진다 */
T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace('return shadow;','float sEd=max(abs(shadowCoord.x-.5),abs(shadowCoord.y-.5))*2.;shadow=mix(shadow,1.,smoothstep(.78,.98,sEd));return shadow;');
const sF=new T.Vector3(),sR=new T.Vector3(),sU=new T.Vector3(),sD=new T.Vector3();
function sunAt(x,y,z,r,fx=0,fz=0){sD.set(SUN.x,SUN.y,SUN.z).normalize();sR.set(sD.z,0,-sD.x).normalize();sU.crossVectors(sD,sR);x+=fx*r*.55;z+=fz*r*.55;
  const st=r/512,a=Math.round((x*sR.x+z*sR.z)/st)*st,b=Math.round((x*sU.x+y*sU.y+z*sU.z)/st)*st,d=x*sD.x+y*sD.y+z*sD.z;x=sR.x*a+sU.x*b+sD.x*d;y=sU.y*b+sD.y*d;z=sR.z*a+sU.z*b+sD.z*d;
  sun.target.position.set(x,y,z);sun.position.set(x+sD.x*420,y+sD.y*420,z+sD.z*420);if(r!==shR){shR=r;const c=sun.shadow.camera;c.left=c.bottom=-r;c.right=c.top=r;c.near=20;c.far=900;c.updateProjectionMatrix();}}
/* 하늘: 위는 짙은 파랑, 지평선은 따뜻한 빛. 구름과 해는 그려 넣은 것 */
{const cv=document.createElement('canvas');cv.width=2048;cv.height=1024;const g=cv.getContext('2d'),W2=cv.width,H2=cv.height,gr=g.createLinearGradient(0,0,0,H2*.5);
  gr.addColorStop(0,'#1f58ad');gr.addColorStop(.45,'#3f8ad8');gr.addColorStop(.8,'#8cc0ee');gr.addColorStop(.92,'#f6e3cb');gr.addColorStop(1,SKY);g.fillStyle=gr;g.fillRect(0,0,W2,H2*.5);g.fillStyle=SKY;g.fillRect(0,H2*.5,W2,H2*.5);
  const rnd=(i,j)=>{const v=Math.sin(i*127.1+j*311.7)*43758.5453;return v-Math.floor(v);};
  const sx=W2*.3,sy=H2*.36,sg=g.createRadialGradient(sx,sy,0,sx,sy,260);sg.addColorStop(0,'rgba(255,250,225,1)');sg.addColorStop(.06,'rgba(255,244,205,.95)');sg.addColorStop(.3,'rgba(255,225,170,.35)');sg.addColorStop(1,'rgba(255,220,170,0)');g.fillStyle=sg;g.fillRect(sx-260,sy-260,520,520);
  for(let i=0;i<13;i++){const cx=rnd(i,1)*W2,cy=H2*(.33+.11*rnd(i,2)),w=45+70*rnd(i,3),pink=rnd(i,4)<.18;for(let k=0;k<7;k++){const x=cx+(rnd(i,k+5)-.5)*w*1.9,y=cy+(rnd(i,k+20)-.5)*w*.28,r2=w*(.28+.3*rnd(i,k+40)),q=g.createRadialGradient(x,y,0,x,y,r2);
    q.addColorStop(0,pink?'rgba(255,226,214,.85)':'rgba(255,255,255,.88)');q.addColorStop(.6,pink?'rgba(255,214,205,.4)':'rgba(255,255,255,.45)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.save();g.translate(x,y);g.scale(1,.45);g.translate(-x,-y);g.fillRect(x-r2,y-r2,r2*2,r2*2);g.restore();
    for(const dx of[-W2,W2]){g.save();g.translate(x+dx,y);g.scale(1,.45);g.translate(-x-dx,-y);g.fillStyle=q;g.restore();}}}
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.SphereGeometry(6000,32,16),new T.MeshBasicMaterial({map:t,side:T.BackSide,fog:false,depthWrite:false,depthTest:false,toneMapped:false}));m.renderOrder=-100;m.frustumCulled=false;scene.add(m);scene.userData.sky=m;}

/* 상태 */
const START={x:W.gate.x,z:W.gate.z-2.2,yaw:0};
const P={x:START.x,z:START.z,y:0,yaw:0,face:0},C={yaw:0,pitch:.2,dist:6,d:6};
let view=0,speed=11,town=null,on=false,quality=2;
const VIEWS=['보기: 뒤에서','보기: 내 눈','보기: 하늘'];
const hero=new T.Group();scene.add(hero);
const shadow=new T.Mesh(new T.CircleGeometry(.36,16).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xaab4c0,blending:T.MultiplyBlending,fog:false,depthTest:false,depthWrite:false}));shadow.renderOrder=-30;hero.add(shadow);
let avatar=null;
function pick(id){if(avatar)avatar.dispose();avatar=SchoolAvatars.createSchoolAvatar(T,id);avatar.root.rotation.y=Math.PI;hero.add(avatar.root);for(const b of $('chars').children)b.setAttribute('aria-pressed',b.dataset.id===id);const sb=document.querySelector('#acts [data-a=sit]');if(sb)sb.setAttribute('aria-pressed',false);}
for(const id in SchoolAvatars.avatarNames){const b=document.createElement('button');b.type='button';b.dataset.id=id;b.textContent=SchoolAvatars.avatarNames[id];b.onclick=()=>pick(id);$('chars').append(b);}
pick('girl');

/* 크기와 화질: 느려지면 스스로 선명도를 낮춘다 */
let ratio=Math.min(window.devicePixelRatio||1,1.6);
function size(){const w=innerWidth,h=innerHeight;R.setPixelRatio(ratio);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?70:58;cam.updateProjectionMatrix();if(!$('mapPanel').hidden)drawBig();}
addEventListener('resize',size);size();
let ft=0,fn=0;
function tune(dt){ft+=dt;if(++fn<75)return;const a=ft/fn;ft=fn=0;if(a>.03){if(ratio>.8){ratio=Math.max(.8,ratio-.25);size();}else{quality=1;if(sun.castShadow){sun.castShadow=false;scene.userData.realShadow=false;}}}}

/* 입력 */
const keys={};let jx=0,jz=0;
const typing=()=>!$('mapPanel').hidden;
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape')closeMap();if(on&&e.code.startsWith('Arrow'))e.preventDefault();});
addEventListener('keyup',e=>{keys[e.code]=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;jx=jz=0;$('knob').style.transform='';});
{const j=$('joy'),k=$('knob');let id=null;const mv=e=>{const b=j.getBoundingClientRect(),r=b.width/2;let x=(e.clientX-b.left-r)/(r*.8),z=(e.clientY-b.top-r)/(r*.8);const l=Math.hypot(x,z);if(l>1){x/=l;z/=l;}jx=l<.14?0:x;jz=l<.14?0:z;k.style.transform=`translate(${x*r*.62}px,${z*r*.62}px)`;};
  j.addEventListener('pointerdown',e=>{id=e.pointerId;j.setPointerCapture(id);mv(e);});j.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e);});
  const up=e=>{if(e.pointerId!==id)return;id=null;jx=jz=0;k.style.transform='';};j.addEventListener('pointerup',up);j.addEventListener('pointercancel',up);}
{const v=$('view'),pt=new Map();let pin=0;
  v.addEventListener('pointerdown',e=>{pt.set(e.pointerId,[e.clientX,e.clientY]);v.setPointerCapture(e.pointerId);});
  v.addEventListener('pointermove',e=>{const a=pt.get(e.pointerId);if(!a||!on)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];a[0]=e.clientX;a[1]=e.clientY;
    if(pt.size===2){const[p,q]=[...pt.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pin)zoomCam(pin/d);pin=d;return;}
    C.yaw-=dx*.0052;C.pitch=Math.max(view===1?-1.1:-.12,Math.min(1.25,C.pitch+dy*.004));});
  const up=e=>{pt.delete(e.pointerId);pin=0;};v.addEventListener('pointerup',up);v.addEventListener('pointercancel',up);
  v.addEventListener('wheel',e=>{e.preventDefault();zoomCam(Math.exp(e.deltaY*.001));},{passive:false});}
function zoomCam(f){if(view===2)sky.h=Math.max(60,Math.min(650,sky.h*f));else C.dist=Math.max(3,Math.min(16,C.dist*f));}
const sky={h:170};
$('btnView').onclick=()=>{view=(view+1)%3;C.pitch=view===2?.75:view?0:.2;$('btnView').textContent=VIEWS[view];};
$('btnHome').onclick=()=>{go(START.x,START.z);C.yaw=0;toast('교문으로 돌아왔어요');};
for(const b of $('speed').children)b.onclick=()=>{speed=+b.dataset.v;for(const o of $('speed').children)o.setAttribute('aria-pressed',o===b);};
/* 캐릭터 행동: 점프, 앉기, 인사, 손 흔들기 */
const sitBtn=$('acts').querySelector('[data-a=sit]');
function act(a){if(!on||!avatar||!avatar.act||typing())return;if(view===1){toast('캐릭터가 보이는 보기에서 할 수 있어요');return;}
  if(a==='sit')sitBtn.setAttribute('aria-pressed',avatar.act('sit'));else{if(avatar.sitting){avatar.act('sit',false);sitBtn.setAttribute('aria-pressed',false);}avatar.act(a);}}
for(const b of $('acts').children)b.onclick=()=>{act(b.dataset.a);b.blur();};
addEventListener('keydown',e=>{if(e.repeat)return;const a={Space:'jump',KeyC:'sit',KeyH:'bow',KeyG:'wave'}[e.code];if(a){e.preventDefault();act(a);}});
let tt;function toast(m){$('toast').textContent=m;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,2600);}

/* 이름표: 가까운 것만, 건물에 가려지면 숨긴다 */
const TINT={school:'#2d5c88',park:'#3b7a3c',water:'#23719a',public:'#7a4b9a',apt:'#4a5866',bld:'#4a5866',peak:'#5c6b34',stop:'#1f7f4d'};
const pois=D.poi.map(p=>({k:p[0],n:p[1],x:p[2],z:p[3],h:p[4]})).concat(D.stops.map(s=>({k:'stop',n:s[3],x:s[0]/10,z:s[1]/10,h:3.7})));
const spr=new Map();
function label(p){let s=spr.get(p);if(s)return s;const c=document.createElement('canvas'),g=c.getContext('2d'),f='bold 40px "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif',t=(p.k==='stop'?'버스 ':'')+p.n;g.font=f;const w=Math.ceil(g.measureText(t).width)+44;c.width=w;c.height=66;g.font=f;g.fillStyle='rgba(255,253,247,.95)';g.beginPath();g.roundRect?g.roundRect(2,2,w-4,62,16):g.rect(2,2,w-4,62);g.fill();g.lineWidth=4;g.strokeStyle=TINT[p.k];g.stroke();g.fillStyle=TINT[p.k];g.textBaseline='middle';g.textAlign='center';g.fillText(t,w/2,35);
  const x=new T.CanvasTexture(c);x.colorSpace=T.SRGBColorSpace;x.generateMipmaps=false;x.minFilter=T.LinearFilter;s=new T.Sprite(new T.SpriteMaterial({map:x,fog:false,depthWrite:false}));s.userData.a=w/66;s.renderOrder=20;s.position.set(p.x,p.h+W.hillAt(p.x,p.z),p.z);scene.add(s);spr.set(p,s);return s;}
function labels(){const far=view===2?1100:420,l=[];for(const p of pois){const d=Math.hypot(p.x-P.x,p.z-P.z),m=p.k==='stop'?130:p.k==='bld'?230:p.k==='peak'?far*2.5:far;if(d<m)l.push([d/(p.k==='stop'||p.k==='bld'?1:2),p]);}
  l.sort((a,b)=>a[0]-b[0]);const keep=new Set(l.slice(0,16).map(a=>a[1]));for(const p of keep)label(p).visible=true;for(const[p,s]of spr)if(!keep.has(p)){if(spr.size>70){scene.remove(s);s.material.map.dispose();s.material.dispose();spr.delete(p);}else s.visible=false;}
  /* 지금 있는 곳 */
  let n='';if(Math.hypot(P.x-W.gate.x,P.z-W.gate.z)<9)n='화성바른초등학교 교문';else{let b=null,bd=1e9;for(const p of pois){const d=Math.hypot(p.x-P.x,p.z-P.z)-(p.k==='apt'||p.k==='park'||p.k==='school'?60:p.k==='water'?90:0);if(p.k!=='bld'&&d<bd){bd=d;b=p;}}
    const r=W.nearRoad(P.x,P.z,16,o=>o.name);n=r?r.r.name:'';if(b&&bd<45)n+=(n?', ':'')+(b.k==='stop'?b.n+' 정류장':b.n)+' 근처';if(!n)n='이름 없는 곳';}
  $('place').textContent=n;}
function sizeLabels(){for(const s of spr.values())if(s.visible){const d=s.position.distanceTo(cam.position),h=Math.max(.55,d*(view===2?.03:.034));s.scale.set(h*s.userData.a,h,1);}}

/* 이동 */
function free(x,z){if(!W.blocked(x,z))return[x,z];const r=W.nearRoad(x,z,250,o=>o.k!==0);if(r&&!W.blocked(r.x,r.z))return[r.x,r.z];for(let d=2;d<200;d+=3)for(let a=0;a<12;a++){const u=x+Math.cos(a*.5236)*d,v=z+Math.sin(a*.5236)*d;if(!W.blocked(u,v))return[u,v];}return[START.x,START.z];}
/* 찻길 위에 내려앉지 않게 가장 가까운 길가로 옮긴다 */
function curb(q){if(!W.onRoad(q[0],q[1]))return q;for(let d=1.5;d<40;d+=1.5)for(let a=0;a<16;a++){const u=q[0]+Math.cos(a*.3927)*d,v=q[1]+Math.sin(a*.3927)*d;if(!W.blocked(u,v)&&!W.onRoad(u,v))return[u,v];}return q;}
function go(x,z){const q=curb(free(x,z));P.x=q[0];P.z=q[1];P.y=W.hillAt(P.x,P.z);snap=true;tick=0;}
let snap=true,tick=0,edge=0;
const cp=new T.Vector3(),look=new T.Vector3();let roadT=0,beaconT=0;const beacon=new T.Mesh(new T.CylinderGeometry(1.1,1.1,26,16,1,true),new T.MeshBasicMaterial({color:0x35d06a,transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide,fog:false}));beacon.geometry.translate(0,13,0);beacon.visible=false;beacon.renderOrder=5;scene.add(beacon);
function step(dt){
  let mx=jx,mz=jz;if(!typing()){if(keys.KeyW||keys.ArrowUp)mz-=1;if(keys.KeyS||keys.ArrowDown)mz+=1;if(keys.KeyA)mx-=1;if(keys.KeyD)mx+=1;if(keys.ArrowLeft)C.yaw+=dt*1.9;if(keys.ArrowRight)C.yaw-=dt*1.9;}
  const l=Math.hypot(mx,mz),moving=l>.05;
  if(moving&&avatar&&avatar.sitting){avatar.act('sit',false);sitBtn.setAttribute('aria-pressed',false);}
  if(moving){const k=Math.min(1,l)/l,s=Math.sin(C.yaw),c=Math.cos(C.yaw),vx=(mx*c+mz*s)*k,vz=(-mx*s+mz*c)*k,sp=speed*(keys.ShiftLeft||keys.ShiftRight?2:1)*(view===2?1.6:1);
    /* 찻길에는 들어가지 못한다(이미 찻길 위라면 빠져나올 수 있게 둔다) */
    const in0=W.onRoad(P.x,P.z),B=(x,z)=>W.blocked(x,z)||(!in0&&W.onRoad(x,z));
    let left=sp*dt;while(left>0){const d=Math.min(.45,left);left-=d;const nx=P.x+vx*d,nz=P.z+vz*d;
      if(!in0&&W.onRoad(nx,nz)&&!W.blocked(nx,nz)&&performance.now()-roadT>5000){roadT=performance.now();const nc=W.nearCross(P.x,P.z);if(nc){beacon.position.set(nc.x,W.hillAt(nc.x,nc.z),nc.z);beacon.visible=true;beaconT=roadT+9000;toast('찻길이에요. 초록 기둥이 선 횡단보도로 건너요! (약 '+Math.round(nc.d/5)*5+'m)');}else toast('찻길이에요. 횡단보도로 건너요!');}
      if(!B(nx,nz)){P.x=nx;P.z=nz;}else if(!B(nx,P.z))P.x=nx;else if(!B(P.x,nz))P.z=nz;
      else{const e=.8;let ok=false;for(const a of[e,-e]){const q=P.x+(vx*Math.cos(a)-vz*Math.sin(a))*d*.6,w=P.z+(vx*Math.sin(a)+vz*Math.cos(a))*d*.6;if(!B(q,w)){P.x=q;P.z=w;ok=true;break;}}if(!ok)break;}}
    if(Math.hypot(P.x,P.z)>D.r-3&&performance.now()-edge>6000){edge=performance.now();toast('여기까지가 탐험할 수 있는 곳이에요');}
    const t=Math.atan2(-vx,-vz);let q=t-P.face;q=Math.atan2(Math.sin(q),Math.cos(q));P.face+=q*Math.min(1,dt*12);}
  const y=W.hillAt(P.x,P.z);P.y+=(y-P.y)*(snap?1:Math.min(1,dt*14));
  hero.position.set(P.x,P.y,P.z);hero.rotation.y=P.face;hero.visible=view!==1;hero.scale.setScalar(view===2?Math.max(.82,sky.h/28):.82);if(avatar&&hero.visible)avatar.update(dt*(speed>8?1.6:1),moving);
  camera(dt);
  if(--tick<0){tick=14;labels();town.cull(cam.position.x,cam.position.z);town.update(P.x,P.z,quality);drawMini();}
  sizeLabels();scene.userData.sky.position.copy(cam.position);}
function camera(dt){const s=Math.sin(C.yaw),c=Math.cos(C.yaw);
  if(view===1){cam.position.set(P.x,P.y+1.35,P.z);look.set(P.x-s*Math.cos(C.pitch),P.y+1.35-Math.sin(C.pitch),P.z-c*Math.cos(C.pitch));cam.lookAt(look);snap=false;return;}
  if(view===2){const p=Math.max(.35,C.pitch);cp.set(P.x+s*sky.h/Math.tan(p),P.y+sky.h,P.z+c*sky.h/Math.tan(p));cam.position.lerp(cp,snap?1:Math.min(1,dt*7));cam.lookAt(P.x,P.y+2,P.z);snap=false;return;}
  /* 뒤에서: 건물 벽을 뚫지 않게 거리를 줄인다 */
  const h=1.25,cq=Math.cos(C.pitch),sq=Math.sin(C.pitch);let d=C.dist;for(let t=.8;t<C.dist;t+=.4){const b=W.inBuilding(P.x+s*cq*t,P.z+c*cq*t,.3);if(b&&P.y+h+sq*t<b.h+.5){d=Math.max(.9,t-.5);break;}}
  C.d+=(d-C.d)*(snap||d<C.d?1:Math.min(1,dt*4));const X=P.x+s*cq*C.d,Z=P.z+c*cq*C.d;cam.position.set(X,Math.max(W.hillAt(X,Z)+.35,P.y+h+sq*C.d),Z);cam.lookAt(P.x,P.y+h,P.z);snap=false;}

/* 지도 그리기: 미니맵과 전체 지도가 함께 쓴다 */
const ORD=W.areas,path=(g,p,close)=>{g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);if(close)g.closePath();};
const BK={apt:'#b9aa98',house:'#cdbfa9',comm:'#b7b3bd',office:'#a9b3c4',school:'#e3b768',mine:'#e08a3c',indus:'#b3bac0',green:'#dfe8df',park:'#c9c1ae'},RK=['#e59b6b','#f3cf7a','#fff','#fff','#fbf8f0','#e6d3bd','#dcb9a2','#d3c39b','#cdb096'];
function drawMap(g,w,h,cx,cz,s){g.setTransform(1,0,0,1,0,0);g.fillStyle='#d5dcb9';g.fillRect(0,0,w,h);g.setTransform(s,0,0,s,w/2-cx*s,h/2-cz*s);
  const a=cx-w/2/s,b=cz-h/2/s,c=cx+w/2/s,d=cz+h/2/s,vis=q=>q[0]<c&&q[2]>a&&q[1]<d&&q[3]>b;
  for(const e of ORD)if(vis(e.b)&&(e.b[2]-e.b[0])*s>1.5){g.fillStyle=W.GC[e.k];g.beginPath();for(const r of e.g)path(g,r,true);g.fill('evenodd');}
  g.lineCap=g.lineJoin='round';g.strokeStyle=W.GC.water;for(const o of W.wl){g.lineWidth=Math.max(o.w,1.5/s);g.beginPath();path(g,o.p);g.stroke();}
  for(const pass of[0,1])for(const r of W.roads){if((r.k>=4&&s<.22)||(r.k===3&&s<.1)||!vis(r.b))continue;if(!pass&&(r.k>3||s<.35))continue;g.strokeStyle=pass?RK[r.k]:'#b9ab92';g.lineWidth=Math.max(r.w,(r.k<2?2:1)/s)+(pass?0:2/s);g.beginPath();path(g,r.p);g.stroke();}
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
  const used=[],f=13*q;g.font=`bold ${f}px sans-serif`;g.textAlign='center';g.textBaseline='middle';const pr={school:1,park:2,water:2,public:1,apt:3,peak:3,bld:4,stop:5};
  const put=(p,col)=>{const x=X(p.x),y=Z(p.z);if(x<0||y<0||x>w||y>h)return;const m=g.measureText(p.n).width/2+4*q;if(used.some(u=>Math.abs(u[0]-x)<u[2]+m&&Math.abs(u[1]-y)<f*1.4))return;used.push([x,y,m]);g.lineWidth=4*q;g.strokeStyle='#fffdf7';g.lineJoin='round';g.strokeText(p.n,x,y);g.fillStyle=col;g.fillText(p.n,x,y);};
  put({n:'화성바른초등학교',x:-18,z:20},'#b3470f');for(const p of pois.slice().sort((a,b)=>pr[a.k]-pr[b.k]))if((M.s>.055||pr[p.k]<2)&&(M.s>.16||pr[p.k]<3)&&(M.s>.5||pr[p.k]<4))put(p,TINT[p.k]);
  arrow(g,X(P.x),Z(P.z),13*q,P.face);if(M.t){g.beginPath();g.arc(X(M.t.x),Z(M.t.z),9*q,0,7);g.fillStyle='#1c6fb8';g.strokeStyle='#fff';g.lineWidth=3*q;g.fill();g.stroke();}}
function openMap(){$('mapPanel').hidden=false;const r=$('big').getBoundingClientRect();M.x=P.x;M.z=P.z;M.s=Math.min(r.width,r.height)/(D.r*2.15);M.t=null;$('goBox').hidden=true;drawBig();}
function closeMap(){$('mapPanel').hidden=true;}
const zoomTo=f=>{M.s=Math.max(.03,Math.min(3,M.s*f));reBig();};
$('btnMap').onclick=$('miniBtn').onclick=openMap;$('mapClose').onclick=closeMap;$('zIn').onclick=()=>zoomTo(1.6);$('zOut').onclick=()=>zoomTo(1/1.6);$('zMe').onclick=()=>{M.x=P.x;M.z=P.z;reBig();};
{const c=$('big'),pt=new Map();let mv=0,pin=0;c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);if(pt.size===1)mv=0;});
  c.addEventListener('pointermove',e=>{const a=pt.get(e.pointerId);if(!a)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];a[0]=e.clientX;a[1]=e.clientY;mv+=Math.abs(dx)+Math.abs(dy);if(pt.size===2){mv=99;const[p,q]=[...pt.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pin)zoomTo(d/pin);pin=d;return;}if(mv>8){M.x-=dx/M.s;M.z-=dy/M.s;reBig();}});
  const up=(e,tap)=>{if(!pt.delete(e.pointerId))return;pin=0;if(tap&&mv<=8){const r=c.getBoundingClientRect(),x=M.x+(e.clientX-r.left-r.width/2)/M.s,z=M.z+(e.clientY-r.top-r.height/2)/M.s;if(Math.hypot(x,z)>D.r-10){toast('빨간 점선 안쪽을 눌러 주세요');return;}M.t={x,z};let b=null,bd=Math.max(60,22/M.s);for(const p of pois){const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;b=p;}}const n=W.nearRoad(x,z,30,o=>o.name);$('goName').textContent=b?b.n:n?n.r.name:'고른 곳';$('goBox').hidden=false;reBig();}};
  c.addEventListener('pointerup',e=>up(e,true));c.addEventListener('pointercancel',e=>up(e,false));c.addEventListener('wheel',e=>{e.preventDefault();zoomTo(Math.exp(-e.deltaY*.0015));},{passive:false});}
for(const k of D.key){const b=document.createElement('button');b.type='button';b.textContent=k[0];b.onclick=()=>{if(k[1]===null){go(START.x,START.z);C.yaw=0;}else go(k[1],k[2]);closeMap();toast(k[0]+(k[1]===null?'으로 왔어요':' 쪽으로 왔어요'));};$('keys').append(b);}
$('goBtn').onclick=()=>{if(!M.t)return;go(M.t.x,M.t.z);closeMap();toast($('goName').textContent+' 쪽으로 왔어요');};

/* 시작 */
$('btnGo').onclick=()=>{on=true;$('start').hidden=true;document.body.classList.remove('wait');view=0;C.yaw=0;C.pitch=.2;snap=true;tick=0;$('btnGo').blur();};
let last=0;
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.1,(t-last)/1000||0);const raw=(t-last)/1000;last=t;if(!$('mapPanel').hidden)return;
  if(!on){C.yaw=.35+Math.sin(t*.00012)*.5;C.pitch=.42;view=0;const s=Math.sin(C.yaw),c=Math.cos(C.yaw);cam.position.set(P.x+s*75,P.y+42,P.z+c*75-30);cam.lookAt(P.x-8,P.y+8,P.z-30);hero.position.set(P.x,P.y,P.z);if(--tick<0){tick=60;town.cull(cam.position.x,cam.position.z);town.update(P.x,P.z,quality);}scene.userData.sky.position.copy(cam.position);}
  else{step(dt);if(raw<.5)tune(raw);}
  {const sky2=view===2;cam.getWorldDirection(sF);const fl=Math.hypot(sF.x,sF.z)||1;sunAt(P.x,P.y,P.z,sky2?Math.min(420,110+sky.h*.9):150,sky2?0:sF.x/fl,sky2?0:sF.z/fl);}if((tick&15)===0)hero.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  shadow.visible=!scene.userData.realShadow;
  if(scene.userData.waterU)scene.userData.waterU.value=t/1000;if(beacon.visible){if(performance.now()>beaconT)beacon.visible=false;else beacon.scale.y=.85+.15*Math.sin(t*.006);}
  Cars.update(dt,P);Life.update(dt,P,t);
  R.render(scene,cam);}
setTimeout(()=>{try{const t0=performance.now();town=W.build(scene,Math.min(4,R.capabilities.getMaxAnisotropy()));window.Explore={P,C,R,scene,cam,go,M,setView:v=>{while(view!==v)$('btnView').click();},ms:performance.now()-t0};$('btnGo').disabled=false;$('btnGo').textContent='교문에서 출발하기';{const q=curb([START.x,START.z]);START.x=q[0];START.z=q[1];if(!on){P.x=q[0];P.z=q[1];}}Cars.init(scene,W);Life.init(scene,W);requestAnimationFrame(loop);}catch(e){console.error(e);fail('동네를 짓다가 문제가 생겼어요. 새로고침해 주세요.');}},60);
})();
