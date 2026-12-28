/* 그래픽: 시간대별 하늘과 빛, 유리 반사, 후처리(빛 번짐과 색 보정), 화질 단계.
   바깥 그림 없이 전부 코드로 만든다. window.Gfx 로 내놓는다. */
window.Gfx=(()=>{
const T=THREE;
/* 시간대: 해 방향(x 동, y 위, z 남), 빛 색과 세기, 하늘 색(위→지평선), 안개 */
const TIMES={
  day:{name:'오후',sun:[-.62,.44,.64],sunCol:0xffdcb0,sunI:4.3,skyCol:0xbdd3f7,gndCol:0xb3a487,hemiI:2.15,
    sky:['#0a3580','#1757b0','#3a82d6','#86bbe8','#e8d8be'],fog:'#bfd2e4',near:260,far:3900,exp:.95,glow:['255,246,220','255,222,170'],
    cloudA:[255,253,248],cloudB:[176,190,214],cover:.42,lift:[.012,.014,.02],gain:[1.03,1.0,.96],sat:.98},
  sunset:{name:'노을',sun:[-.8,.15,.58],sunCol:0xff9a52,sunI:3.7,skyCol:0x9fb0e2,gndCol:0xb58e72,hemiI:1.85,
    sky:['#2a3f86','#5a6fb6','#c08fa8','#f3a877','#ffc98a'],fog:'#e3b49c',near:220,far:3400,exp:1.0,glow:['255,236,190','255,150,80'],
    cloudA:[255,196,150],cloudB:[150,120,150],cover:.5,lift:[.02,.012,.02],gain:[1.06,.98,.92],sat:1.06}};
const sun=new T.Vector3(),lit=new T.Color(1,1,1),S={time:'day',q:2,post:false};
let R,scene,cam,sunL,hemi,skyM,skyT,envT,skyCv,envCv,cloudCv;
const hx=h=>{const c=new T.Color(h);return[c.r,c.g,c.b];};

/* 되풀이되는 잡음으로 구름을 그린다 */
function clouds(){if(cloudCv)return cloudCv;const W=1024,H=256,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d'),im=g.createImageData(W,H),d=im.data;
  const hs=(i,j,p)=>{i=((i%p)+p)%p;const v=Math.sin(i*127.1+j*311.7+p*17.3)*43758.5453;return v-Math.floor(v);};
  /* 40판: 같은 격자점의 잡음값을 수백 번 되풀이해 셈하던 것을 표에 한 번만 적어 두고 읽는다(그림은 같고 처음 여는 시간이 준다) */
  const TB={},tb=p=>{const h=Math.ceil(p*.5*1.02)+3,t=new Float64Array(p*h);for(let j=0;j<h;j++)for(let i=0;i<p;i++)t[j*p+i]=hs(i,j,p);return t;};
  const vn=(x,y,p)=>{const t=TB[p]||(TB[p]=tb(p)),i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),a=i%p,b=(i+1)%p,k=j*p;return(t[k+a]*(1-u)+t[k+b]*u)*(1-v)+(t[k+p+a]*(1-u)+t[k+p+b]*u)*v;};
  const fbm=(x,y)=>{let s=0,a=.5,p=8;for(let o=0;o<6;o++){s+=a*vn(x*p,y*p*.5,p);a*=.5;p*=2;}return s;};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=x/W,v=y/H,n=fbm(u,v*.9),n2=fbm(u+.37,v*.9+.11),k=(y*W+x)*4;d[k]=Math.round(n*255);d[k+1]=Math.round(n2*255);d[k+2]=0;d[k+3]=255;}
  g.putImageData(im,0,0);cloudCv=cv;return cv;}

function drawSky(t){const W=2048,H=1024;if(!skyCv){skyCv=document.createElement('canvas');skyCv.width=W;skyCv.height=H;}const g=skyCv.getContext('2d'),hz=H*.5;
  const gr=g.createLinearGradient(0,0,0,hz);gr.addColorStop(0,t.sky[0]);gr.addColorStop(.42,t.sky[1]);gr.addColorStop(.74,t.sky[2]);gr.addColorStop(.92,t.sky[3]);gr.addColorStop(1,t.fog);g.fillStyle=gr;g.fillRect(0,0,W,hz);
  g.fillStyle=t.fog;g.fillRect(0,hz,W,H-hz);
  /* 해가 있는 쪽 지평선을 따뜻하게 */
  const d=sun,phi=Math.atan2(d.z,-d.x),sx=((phi/(2*Math.PI))%1+1)%1*W,sy=Math.acos(d.y)/Math.PI*H;
  for(const o of[-W,0,W]){const wg=g.createRadialGradient(sx+o,hz,0,sx+o,hz,W*.34);wg.addColorStop(0,`rgba(${t.glow[1]},.62)`);wg.addColorStop(.5,`rgba(${t.glow[1]},.2)`);wg.addColorStop(1,`rgba(${t.glow[1]},0)`);g.fillStyle=wg;g.save();g.translate(0,hz);g.scale(1,.42);g.translate(0,-hz);g.fillRect(sx+o-W*.34,hz-W*.34,W*.68,W*.34);g.restore();}
  /* 구름: 잡음 두 장으로 덩어리와 밝기를 정한다 */
  {const src=clouds(),sw=src.width,sh=src.height,sd=src.getContext('2d').getImageData(0,0,sw,sh).data,ch=Math.round(hz*.93),im=g.getImageData(0,0,W,ch),o=im.data,A=t.cloudA,B=t.cloudB;
    for(let y=0;y<ch;y++){const v=y/ch,el=1-v,band=Math.min(1,el*5)*Math.min(1,(1-el)*1.25+.15),yy=Math.min(sh-1,Math.floor(Math.pow(v,1.6)*sh));
      for(let x=0;x<W;x++){const k=(yy*sw+Math.floor(x*sw/W))*4,n=sd[k]/255,m=sd[k+1]/255;let a=(n-(1-t.cover*band))/.09;if(a<=0)continue;if(a>1)a=1;a*=.92;
        const lit=Math.min(1,Math.max(0,.35+(m-.45)*2.2+(1-a)*.5)),q=(y*W+x)*4,r=B[0]+(A[0]-B[0])*lit,gg=B[1]+(A[1]-B[1])*lit,b=B[2]+(A[2]-B[2])*lit;
        o[q]=o[q]+(r-o[q])*a;o[q+1]=o[q+1]+(gg-o[q+1])*a;o[q+2]=o[q+2]+(b-o[q+2])*a;}}
    g.putImageData(im,0,0);}
  /* 해 */
  for(const o of[-W,0,W]){const sg=g.createRadialGradient(sx+o,sy,0,sx+o,sy,230);sg.addColorStop(0,`rgba(${t.glow[0]},1)`);sg.addColorStop(.05,`rgba(${t.glow[0]},.96)`);sg.addColorStop(.12,`rgba(${t.glow[1]},.55)`);sg.addColorStop(.4,`rgba(${t.glow[1]},.16)`);sg.addColorStop(1,`rgba(${t.glow[1]},0)`);g.fillStyle=sg;g.fillRect(sx+o-230,sy-230,460,460);}
  /* 반사에 쓸 둘레 그림: 하늘을 좌우로 뒤집고, 지평선 아래에는 어두운 땅과 건물·나무 그림자를 그린다 */
  if(!envCv){envCv=document.createElement('canvas');envCv.width=1024;envCv.height=512;}const e=envCv.getContext('2d');e.save();e.translate(1024,0);e.scale(-1,1);e.drawImage(skyCv,0,0,1024,512);e.restore();
  const eg=e.createLinearGradient(0,256,0,512);eg.addColorStop(0,'#5c6a62');eg.addColorStop(.25,'#46523f');eg.addColorStop(1,'#343c30');e.fillStyle=eg;e.fillRect(0,256,1024,256);
  const rn=i=>{const v=Math.sin(i*91.7)*43758.5453;return v-Math.floor(v);};
  for(let i=0;i<70;i++){const x=rn(i)*1024,w=8+rn(i+100)*26,h=6+rn(i+200)*30;e.fillStyle=rn(i+300)<.5?'rgba(120,132,150,.85)':'rgba(96,108,126,.85)';e.fillRect(x,256-h,w,h+2);}
  for(let i=0;i<120;i++){const x=rn(i+500)*1024,r=5+rn(i+600)*9;e.fillStyle='rgba(52,78,48,.9)';e.beginPath();e.arc(x,257,r,0,7);e.fill();}
  if(!skyT){skyT=new T.CanvasTexture(skyCv);skyT.colorSpace=T.SRGBColorSpace;envT=new T.CanvasTexture(envCv);envT.colorSpace=T.SRGBColorSpace;envT.mapping=T.EquirectangularReflectionMapping;}
  /* three.js는 둥근 하늘 그림을 반사용으로 바꾼 것을 따로 간직한다. 그림을 고쳐도 그것은 그대로라서, 버리게 한 뒤 다시 올린다 */
  else envT.dispose();
  skyT.needsUpdate=true;envT.needsUpdate=true;PB.dirty=true;}

/* 유리 반사: 벽 그림의 투명도에 적어 둔 유리 표시를 읽는다. 비스듬히 볼수록 더 비친다(Fresnel).
   높은 화질에서는 둘레를 실제로 한 번 찍어 둔 그림(반사 탐침)을 비추고, 아니면 하늘 그림을 비춘다 */
const glassU={value:1.5},glassMats=[];
function glassy(m){if(!m||m.userData.glassy)return m;m.userData.glassy=true;m.envMap=curEnv();m.combine=T.MixOperation;m.reflectivity=0;glassMats.push(m);
  m.onBeforeCompile=sh=>{sh.uniforms.uEnvI=glassU;sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uEnvI;')
    .replace('#include <map_fragment>','#include <map_fragment>\nfloat gMask=0.;\n#ifdef USE_MAP\ngMask=clamp((1.-sampledDiffuseColor.a)*2.1,0.,1.);\n#endif')
    .replace('#include <envmap_fragment>','vec3 gO=outgoingLight;\n#include <envmap_fragment>\n#ifdef USE_ENVMAP\n{float gf=pow(1.-abs(dot(normalize(vViewPosition),normal)),4.);outgoingLight=mix(gO*(1.-.35*gMask),envColor.rgb*uEnvI,gMask*(.26+.74*gf));}\n#endif');};
  m.customProgramCacheKey=()=>'glassy';return m;}
/* 반사 탐침: 카메라 둘레를 여섯 방향으로 작게 찍어 둔다. 한 프레임에 한 면씩만 찍고, 140m 넘게 움직였거나 시간대가 바뀌면 다시 찍는다 */
const PB={rt:[null,null],cc:null,face:-1,cur:-1,pos:new T.Vector3(1e9,0,0),dirty:true,ok:false};
function curEnv(){return S.q>=2&&PB.cur>=0?PB.rt[PB.cur].texture:envT;}
function setEnv(){const e=curEnv();for(const m of glassMats)if(m.envMap!==e){const sw=!m.envMap||m.envMap.isCubeTexture!==e.isCubeTexture;m.envMap=e;if(sw)m.needsUpdate=true;}glassU.value=e.isCubeTexture?1.7:S.post?1.7:1.15;}
function probe(){if(S.q<2||!PB.ok)return;
  if(PB.face<0){if(!PB.dirty&&Math.hypot(cam.position.x-PB.pos.x,cam.position.z-PB.pos.z)<140)return;PB.dirty=false;PB.pos.copy(cam.position);PB.pos.y+=5;PB.face=0;}
  const k=PB.cur===0?1:0,rt=PB.rt[k],cc=PB.cc;cc.renderTarget=rt;cc.position.copy(PB.pos);cc.updateMatrixWorld(true);
  const hero=scene.userData.hero,hv=hero&&hero.visible,au=R.shadowMap.autoUpdate;if(hero)hero.visible=false;R.shadowMap.autoUpdate=false;
  R.setRenderTarget(rt,PB.face);R.render(scene,cc.children[PB.face]);R.shadowMap.autoUpdate=au;if(hero)hero.visible=hv;
  if(++PB.face>5){PB.face=-1;PB.cur=k;setEnv();}}
function initProbe(){try{const o={type:T.HalfFloatType,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,stencilBuffer:true};PB.rt=[new T.WebGLCubeRenderTarget(128,o),new T.WebGLCubeRenderTarget(128,o)];
    PB.cc=new T.CubeCamera(.5,1800,PB.rt[0]);PB.cc.coordinateSystem=R.coordinateSystem;PB.cc.updateCoordinateSystem();PB.ok=true;}catch(e){PB.ok=false;}}

/* 잔물결 무늬: 이어 붙여도 티가 나지 않는 잡음으로 수면의 기울기 그림을 만든다 */
let wN=null;function waterN(){if(wN)return wN;const N=256,H=new Float32Array(N*N),hs=(i,j,p)=>{i=((i%p)+p)%p;j=((j%p)+p)%p;const v=Math.sin(i*127.1+j*311.7+p*13.7)*43758.5453;return v-Math.floor(v);};
  const vn=(x,y,p)=>{const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);return(hs(i,j,p)*(1-u)+hs(i+1,j,p)*u)*(1-v)+(hs(i,j+1,p)*(1-u)+hs(i+1,j+1,p)*u)*v;};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let h=0,a=.5,p=6;for(let o=0;o<4;o++){h+=a*vn(x/N*p,y/N*p,p);a*=.5;p*=2;}H[y*N+x]=h;}
  const d=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=(H[y*N+(x+1)%N]-H[y*N+(x+N-1)%N])*26,dy=(H[((y+1)%N)*N+x]-H[((y+N-1)%N)*N+x])*26,k=(y*N+x)*4;d[k]=Math.max(0,Math.min(255,128+dx*127));d[k+1]=Math.max(0,Math.min(255,128+dy*127));d[k+2]=255;d[k+3]=255;}
  wN=new T.DataTexture(d,N,N,T.RGBAFormat);wN.wrapS=wN.wrapT=T.RepeatWrapping;wN.minFilter=T.LinearMipmapLinearFilter;wN.magFilter=T.LinearFilter;wN.generateMipmaps=true;wN.needsUpdate=true;return wN;}
/* 수면 반사(시범): 가까운 물길의 물 높이를 거울 삼아 카메라를 뒤집어 놓고 작은 그림으로 한 번 더 찍는다.
   높은 화질에서만, 물길이 150m 안에 있고 보는 쪽에 있을 때만, 두 프레임에 한 번 찍는다 */
const PR={rt:null,vc:new T.PerspectiveCamera(),n:0,ok:false},refU={tRef:{value:null},uRefM:{value:new T.Matrix4()},uRefOn:{value:0},uPlaneY:{value:0}};
const _t=new T.Vector3(),_u=new T.Vector3(),_d=new T.Vector3(),_rm=new T.Matrix4(),_pl=new T.Plane(),_cp=new T.Vector4(),_q=new T.Vector4();
function planar(){refU.uRefOn.value=0;const W=window.World;if(S.q<2||!PR.rt||!W||!W.waterNear)return;const cp=cam.position,w=W.waterNear(cp.x,cp.z,150);if(!w||cp.y<w.y+.4)return;
  cam.getWorldDirection(_d);const vx=w.x-cp.x,vz=w.z-cp.z,l=Math.hypot(vx,vz);if(l>30&&(vx*_d.x+vz*_d.z)/l<-.2)return;
  refU.uRefOn.value=1;if(PR.ok&&(PR.n++&1)&&Math.abs(refU.uPlaneY.value-w.y)<.05)return;
  const Y=w.y,vc=PR.vc;refU.uPlaneY.value=Y;cam.updateMatrixWorld();_rm.extractRotation(cam.matrixWorld);
  _t.set(0,0,-1).applyMatrix4(_rm).add(cp);_t.y=2*Y-_t.y;_u.set(0,1,0).applyMatrix4(_rm);_u.y=-_u.y;
  vc.position.set(cp.x,2*Y-cp.y,cp.z);vc.up.copy(_u);vc.lookAt(_t);vc.fov=cam.fov;vc.aspect=cam.aspect;vc.near=cam.near;vc.far=1500;vc.updateProjectionMatrix();vc.updateMatrixWorld();vc.matrixWorldInverse.copy(vc.matrixWorld).invert();
  refU.uRefM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
  /* 물 아래쪽은 찍히지 않게 가까운 면을 물 높이에 맞춰 기울인다 */
  _pl.normal.set(0,1,0);_pl.constant=-(Y-.03);_pl.applyMatrix4(vc.matrixWorldInverse);_cp.set(_pl.normal.x,_pl.normal.y,_pl.normal.z,_pl.constant);const e=vc.projectionMatrix.elements;
  _q.set((Math.sign(_cp.x)+e[8])/e[0],(Math.sign(_cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);_cp.multiplyScalar(2/_cp.dot(_q));e[2]=_cp.x;e[6]=_cp.y;e[10]=_cp.z+1-.003;e[14]=_cp.w;
  const wm=scene.userData.waterMat,au=R.shadowMap.autoUpdate;if(wm)wm.visible=false;R.shadowMap.autoUpdate=false;R.setRenderTarget(PR.rt);R.render(scene,vc);R.shadowMap.autoUpdate=au;if(wm)wm.visible=true;refU.tRef.value=PR.rt.texture;PR.ok=true;}

/* ---------- 사진 재질(assets.js) ---------- */
const TL=new T.TextureLoader(),TC={},uTime={value:0};
function tex(n,rep){const A=window.ASSETS;if(!A||!A[n])return null;const k=n+(rep||'');if(!TC[k]){const t=TL.load(A[n]);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(rep)t.repeat.set(rep,rep);TC[k]=t;}return TC[k];}
/* 바닥: 사진 재질을 두 가지 크기로 섞고 큰 얼룩을 더해 되풀이 무늬를 감춘다. multi면 꼭짓점 색의 네 번째 값으로 재질(풀·숲 바닥·모래·포장·고무)을 고른다. 놀이터의 고무 바닥과 운동장 바닥은 블록 무늬 없이 고운 알갱이만 비친다(39.5판) */
function ground(m,multi){if(!m||!m.map)return m;if(multi)m.defines=Object.assign(m.defines||{},{G_MULTI:1});
  m.onBeforeCompile=sh=>{if(multi){sh.uniforms.tG1={value:multi[0]};sh.uniforms.tG2={value:multi[1]};sh.uniforms.tG3={value:multi[2]};}
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+(multi?'uniform sampler2D tG1,tG2,tG3;':''))
      .replace('#include <map_fragment>',`#ifdef USE_MAP
  vec2 gu=vMapUv;float gn=sin(gu.x*.21+gu.y*.13)*sin(gu.y*.17-gu.x*.09)+.5*sin(gu.x*.53+1.3)*sin(gu.y*.47+.7);vec3 gA,gB;vec2 g2=gu*.27+vec2(.31,.17);
  #ifdef G_MULTI
  float gc=vColor.a;
  if(gc>.9){gA=texture2D(map,gu).rgb;gB=texture2D(map,g2).rgb;}
  else if(gc>.65){gA=texture2D(tG1,gu*.7).rgb;gB=texture2D(tG1,g2).rgb;}
  else if(gc>.4){gA=texture2D(tG2,gu).rgb;gB=texture2D(tG2,g2).rgb;}
  else if(gc<.12){gA=vec3(.5+(texture2D(tG2,gu*5.).g-.5)*.45);gB=vec3(.5+(texture2D(tG2,gu*13.).g-.5)*.3);gn*=.3;}
  else{gA=texture2D(tG3,gu*2.).rgb;gB=texture2D(tG3,g2*2.).rgb;gn*=.5;}
  #else
  gA=texture2D(map,gu).rgb;gB=texture2D(map,g2).rgb;
  #endif
  vec4 sampledDiffuseColor=vec4(mix(gA,gB,.4)*2.*(1.+.14*gn),1.);diffuseColor*=sampledDiffuseColor;
#endif`).replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a=1.;');};
  m.customProgramCacheKey=()=>'ground'+(multi?1:0);return m;}
/* 42판: 카메라 바로 앞(uFold 미터 안) 나무의 잎은 화면을 가리지 않게 접는다. 버스 안에서는 창밖 가로수가 늘 그 안으로 지나가 가지만 남아 보였다 → 버스 안에서는 접지 않고(uFold 0),
   버스 안으로 들어온 잎만 지운다. uBus: 버스 가운데 x·z 와 앞쪽 방향(0,0 이면 쓰지 않음), uBusY: 버스 바닥 높이 */
const uFold={value:4.2},uBus={value:new T.Vector4(0,0,0,0)},uBusY={value:0};
/* 나뭇잎: 잎 판의 방향 대신 둥근 덩어리 방향으로 빛을 받고, 해를 등진 쪽도 빛이 비쳐 들며, 바람에 조금 흔들린다 */
function foliage(m,fold,grass){m.onBeforeCompile=sh=>{sh.uniforms.uT=uTime;if(fold){sh.uniforms.uFold=uFold;sh.uniforms.uBus=uBus;sh.uniforms.uBusY=uBusY;}
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;'+(fold?'uniform float uFold;varying vec3 vLW;':'')).replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  vec3 wP=instanceMatrix[3].xyz;${fold?'if(distance(wP,vec3(cameraPosition.x,wP.y,cameraPosition.z))<uFold)transformed*=0.;':''}
  #else
  vec3 wP=vec3(0.);
  #endif
  ${grass?`float dC=distance(wP,cameraPosition);transformed*=smoothstep(1.,2.6,dC)*(1.-smoothstep(${(grass-8).toFixed(1)},${grass.toFixed(1)},dC));float wA=position.y*.1;`:'float wA=max(position.y-1.4,0.)*.014;'}transformed.x+=sin(uT*1.3+wP.x*.31+wP.z*.17+position.y*.7+position.z)*wA;transformed.z+=cos(uT*1.07+wP.z*.29+position.y*.6+position.x)*wA;${fold?`
  #ifdef USE_INSTANCING
  vLW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
  #else
  vLW=(modelMatrix*vec4(transformed,1.)).xyz;
  #endif`:''}`);
    if(fold)sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uBus;uniform float uBusY;varying vec3 vLW;').replace('#include <map_fragment>',`if(dot(uBus.zw,uBus.zw)>.5){vec2 lb=vLW.xz-uBus.xy;if(abs(dot(lb,uBus.zw))<4.7&&abs(lb.x*uBus.w-lb.y*uBus.z)<1.3&&vLW.y<uBusY+3.2)discard;}
  #include <map_fragment>`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.split('normal *= faceDirection;').join(''))
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0
  {float fw=max(0.,.32-dot(normal,directionalLights[0].direction)*.55);reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*RECIPROCAL_PI*fw*.75;}
  #endif
  reflectedLight.indirectDiffuse*=1.45;
  #if 0
  #endif`);};
  m.customProgramCacheKey=()=>'foliage'+(fold?1:0)+(grass||'');return m;}
/* 나무껍질: 가지 모양에 껍질 사진을 세 방향에서 입힌다 */
function barky(m,name){const t=tex(name||'bark');if(!t)return m;m.onBeforeCompile=sh=>{sh.uniforms.tBark={value:t};
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vBp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBp=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vBp;uniform sampler2D tBark;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=texture2D(tBark,vec2((vBp.x+vBp.z)*.9,vBp.y*.45)).rgb*2.1;');};
  m.customProgramCacheKey=()=>'bark'+(name||'');return m;}

/* ---------- 후처리: 장면을 넓은 밝기 범위로 그린 뒤 빛 번짐, 색 보정, 가장자리 어둡게 ---------- */
let rt=null,rtA=null,rtB=null,rtO=null,quad,qScene,qCam,mBright,mBlur,mFinal,mAO,postOK=false,aoOK=true;
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
function initPost(){if(!R.capabilities.isWebGL2)return;const gl=R.getContext();if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))return;
  qScene=new T.Scene();qCam=new T.OrthographicCamera(-1,1,1,-1,0,1);quad=new T.Mesh(new T.PlaneGeometry(2,2),null);quad.frustumCulled=false;qScene.add(quad);
  const sm=(fs,u)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false});
  mBright=sm('varying vec2 vUv;uniform sampler2D t;uniform float thr;void main(){vec3 c=texture2D(t,vUv).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(thr,thr*1.9,l),1.);}',{t:{value:null},thr:{value:1.55}});
  mBlur=sm('varying vec2 vUv;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,vUv).rgb*.2270;c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.3162;c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{t:{value:null},d:{value:new T.Vector2()}});
  /* 구석 그늘(AO): 깊이 그림만으로 둘레가 얼마나 막혀 있는지 어림한다. 절반 크기로 여덟 번만 살핀다 */
  mAO=sm(`varying vec2 vUv;uniform sampler2D tD;uniform mat4 uPI;uniform vec2 px;uniform float pj,asp;
vec3 vp(vec2 u){float d=texture2D(tD,u).x;vec4 c=uPI*vec4(u*2.-1.,d*2.-1.,1.);return c.xyz/c.w;}
void main(){vec3 P=vp(vUv);float z=-P.z;if(z>170.){gl_FragColor=vec4(1.);return;}
  vec3 a=vp(vUv+vec2(px.x,0.))-P,b=P-vp(vUv-vec2(px.x,0.)),c=vp(vUv+vec2(0.,px.y))-P,d=P-vp(vUv-vec2(0.,px.y));
  vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
  float rad=clamp(.35+z*.03,.5,1.6),sr=rad*pj/z*.5,an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,o=0.;
  for(int i=0;i<8;i++){float t=an+float(i)*2.39996,q=(float(i)+.6)/8.;vec3 v=vp(vUv+vec2(cos(t)/asp,sin(t))*q*sr)-P;float l=length(v)+1e-4;o+=max(dot(N,v)/l-.12,0.)/(1.+l*l/(rad*rad))*step(l,rad*2.5);}
  gl_FragColor=vec4(vec3(1.-clamp(o/8.*2.6,0.,1.)*(1.-smoothstep(110.,170.,z))),1.);}`,{tD:{value:null},uPI:{value:new T.Matrix4()},px:{value:new T.Vector2()},pj:{value:1},asp:{value:1}});
  mFinal=sm(`varying vec2 vUv;uniform sampler2D t,b,o;uniform vec2 opx;uniform float ex,bl,sat,ao;uniform vec3 lift,gain;
vec3 rrt(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 c=v*(.983729*v+.4329510)+.238081;return a/c;}
vec3 aces(vec3 c){c*=ex/.6;c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=rrt(c);c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;return clamp(c,0.,1.);}
void main(){vec3 c=texture2D(t,vUv).rgb;if(ao>0.){float k=(texture2D(o,vUv+opx).x+texture2D(o,vUv-opx).x+texture2D(o,vUv+vec2(opx.x,-opx.y)).x+texture2D(o,vUv+vec2(-opx.x,opx.y)).x)*.25;c*=mix(1.,k,ao);}c+=texture2D(b,vUv).rgb*bl;c=aces(c);
  float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=c*gain+lift*(1.-c);c=(c-.5)*1.06+.5;
  vec2 q=vUv-.5;c*=1.-dot(q,q)*.28;c=clamp(c,0.,1.);
  c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,1.);}`,{t:{value:null},b:{value:null},o:{value:null},opx:{value:new T.Vector2()},ao:{value:0},ex:{value:1},bl:{value:.3},sat:{value:1.1},lift:{value:new T.Vector3()},gain:{value:new T.Vector3(1,1,1)}});
  postOK=true;}
function sizePost(){if(!postOK)return;const v=R.getDrawingBufferSize(new T.Vector2()),w=Math.max(8,v.x),h=Math.max(8,v.y),o={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false};
  for(const x of[rt,rtA,rtB,rtO])if(x)x.dispose();rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,samples:4,stencilBuffer:true});      /* 40판: 바닥 층의 칠한 자리 표시(world.js 의 FL)에 스텐실을 쓴다 */
  if(aoOK){rt.depthTexture=new T.DepthTexture(w,h);rt.depthTexture.format=T.DepthStencilFormat;rt.depthTexture.type=T.UnsignedInt248Type;rt.depthTexture.minFilter=rt.depthTexture.magFilter=T.NearestFilter;rtO=new T.WebGLRenderTarget(Math.max(4,w>>1),Math.max(4,h>>1),{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false});}
  if(PR.rt)PR.rt.dispose();{const k=Math.min(.5,640/w);PR.rt=new T.WebGLRenderTarget(Math.max(8,Math.round(w*k)),Math.max(8,Math.round(h*k)),{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,stencilBuffer:true});PR.ok=false;}
  const bw=Math.max(4,w>>2),bh=Math.max(4,h>>2);rtA=new T.WebGLRenderTarget(bw,bh,o);rtB=new T.WebGLRenderTarget(bw,bh,o);}
function pass(m,target){quad.material=m;R.setRenderTarget(target);R.render(qScene,qCam);}
function render(){R.info.reset();uTime.value=performance.now()/1000;probe();planar();if(!S.post||!postOK||!rt){R.setRenderTarget(null);R.render(scene,cam);return;}
  try{R.setRenderTarget(rt);R.render(scene,cam);
    if(aoOK&&rtO){mAO.uniforms.tD.value=rt.depthTexture;mAO.uniforms.uPI.value.copy(cam.projectionMatrixInverse);mAO.uniforms.px.value.set(1/rtO.width,1/rtO.height);mAO.uniforms.pj.value=cam.projectionMatrix.elements[5];mAO.uniforms.asp.value=cam.aspect;pass(mAO,rtO);mFinal.uniforms.o.value=rtO.texture;mFinal.uniforms.opx.value.set(.75/rtO.width,.75/rtO.height);mFinal.uniforms.ao.value=.85;}else mFinal.uniforms.ao.value=0;
    mBright.uniforms.t.value=rt.texture;pass(mBright,rtA);
    for(let i=0;i<2;i++){const s=1+i*1.6;mBlur.uniforms.t.value=rtA.texture;mBlur.uniforms.d.value.set(s/rtA.width,0);pass(mBlur,rtB);mBlur.uniforms.t.value=rtB.texture;mBlur.uniforms.d.value.set(0,s/rtA.height);pass(mBlur,rtA);}
    mFinal.uniforms.t.value=rt.texture;mFinal.uniforms.b.value=rtA.texture;pass(mFinal,null);}
  catch(e){S.post=false;postOK=false;R.setRenderTarget(null);applyQ();R.render(scene,cam);}}

function applyTime(){const t=TIMES[S.time];sun.set(t.sun[0],t.sun[1],t.sun[2]).normalize();sunL.color.set(t.sunCol);sunL.intensity=t.sunI;hemi.color.set(t.skyCol);hemi.groundColor.set(t.gndCol);hemi.intensity=t.hemiI;
  scene.fog.color.set(t.fog);scene.fog.near=t.near;scene.fog.far=t.far;scene.background.set(t.fog);drawSky(t);R.toneMappingExposure=t.exp;
  if(mFinal){mFinal.uniforms.ex.value=t.exp;mFinal.uniforms.sat.value=t.sat;mFinal.uniforms.lift.value.fromArray(t.lift);mFinal.uniforms.gain.value.fromArray(t.gain);}
  scene.userData.sunDir=sun;scene.userData.sunCol=sunL.color;lit.copy(hemi.color).multiplyScalar(t.hemiI*.32);lit.r+=sunL.color.r*t.sunI*Math.max(sun.y,0)*.32;lit.g+=sunL.color.g*t.sunI*Math.max(sun.y,0)*.32;lit.b+=sunL.color.b*t.sunI*Math.max(sun.y,0)*.32;scene.userData.litCol=lit;scene.userData.fogCol=scene.fog.color;if(scene.userData.onTime)scene.userData.onTime(t);}
function applyQ(){S.post=S.q>=2&&postOK;skyM.material.color.setScalar(S.post?.95:1);setEnv();const sh=S.q>=1;if(sunL.castShadow!==sh){sunL.castShadow=sh;}scene.userData.realShadow=sh;scene.userData.quality=S.q;}

function init(r,sc,c,sl,hl){R=r;scene=sc;cam=c;sunL=sl;hemi=hl;try{const s=localStorage.getItem('gfxq');if(s!==null)S.q=Math.max(0,Math.min(2,+s));const tm=localStorage.getItem('gfxt');if(TIMES[tm])S.time=tm;}catch(e){}
  scene.background=new T.Color();scene.fog=new T.Fog(0xffffff,300,3600);R.toneMapping=T.ACESFilmicToneMapping;
  const t=TIMES[S.time];sun.set(t.sun[0],t.sun[1],t.sun[2]).normalize();drawSky(t);
  skyM=new T.Mesh(new T.SphereGeometry(6000,32,16),new T.MeshBasicMaterial({map:skyT,side:T.BackSide,fog:false,depthWrite:false,toneMapped:false}));skyM.renderOrder=1000;      /* 40판: 하늘은 불투명한 것 가운데 맨 나중에, 비어 있는 곳만 칠한다 */skyM.frustumCulled=false;scene.add(skyM);scene.userData.sky=skyM;scene.userData.env=envT;
  R.info.autoReset=false;try{initPost();}catch(e){postOK=false;}if(postOK)initProbe();applyTime();applyQ();}
return{init,render,size:sizePost,sun,glassy,waterN,refU,tex,ground,foliage,uFold,uBus,uBusY,barky,uTime,glassU,S,TIMES,
  setTime(n){if(!TIMES[n])return;S.time=n;try{localStorage.setItem('gfxt',n);}catch(e){}applyTime();},
  setQ(q,keep){S.q=Math.max(0,Math.min(2,q));if(keep!==false)try{localStorage.setItem('gfxq',S.q);}catch(e){}applyQ();},
  get env(){return envT;},get post(){return S.post;}};
})();
