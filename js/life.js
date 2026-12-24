/* 풀 포기와 꽃, 길을 걷는 사람들. 모두 꾸민 것이다(실제 사람이나 꽃밭 자리가 아니다).
   38판: 심을 자리 판정을 plantAt 하나로 모았다(갈대는 진짜 물가에만). 걷는 사람은 js/avatars.js 풍의 둥근 모형으로 바꿨다 */
(function(){
const T=THREE;let W,grass,reed,flower,GN=3000,RN=500,FN=420,lx=1e9,lz=1e9;
const rnd=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);};
/* ---- 땅 종류 찾기 ---- */
const CELL=100,grid=new Map();
const inRing=(p,x,z)=>{let o=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])o=!o;return o;};
function kindAt(x,z){const l=grid.get(Math.floor(x/CELL)+','+Math.floor(z/CELL));if(!l)return'';let k='';
  for(const a of l){if(x<a.b[0]||x>a.b[2]||z<a.b[1]||z>a.b[3]||!inRing(a.g[0],x,z))continue;let hole=false;for(let i=1;i<a.g.length;i++)if(inRing(a.g[i],x,z)){hole=true;break;}if(!hole)k=a.k;}return k;}
function card(tex,w,h,n){const P=[],U=[],N=[],I=[];for(const a of[0,1.05,2.09]){const c=Math.cos(a)*w/2,s=Math.sin(a)*w/2,k=P.length/3;P.push(-c,0,-s,c,0,s,c,h,s,-c,h,-s);U.push(0,0,1,0,1,1,0,1);for(let i=0;i<4;i++)N.push(0,1,0);I.push(k,k+1,k+2,k,k+2,k+3);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);
  const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({map:tex,alphaTest:.45,side:T.DoubleSide,color:0xb9c4a4}),n);m.frustumCulled=false;m.count=0;return m;}
/* 풀 포기: 판 세 장을 엇갈려 세우고 장마다 그림의 다른 칸(다른 포기)을 쓴다. 뿌리 쪽은 어둡게 해서 땅에 붙어 보이게 한다 */
function tuftCard(tex,w,h,cols,n,color){const P=[],U=[],N=[],Cc=[],I=[];[0,1.05,2.09].forEach((a,q)=>{const c=Math.cos(a)*w/2,s=Math.sin(a)*w/2,k=P.length/3,u0=cols[q]/4+.004,u1=(cols[q]+1)/4-.004;P.push(-c,0,-s,c,0,s,c,h,s,-c,h,-s);U.push(u0,0,u1,0,u1,1,u0,1);for(let i=0;i<4;i++)N.push(0,1,0);Cc.push(.55,.55,.55,.55,.55,.55,1,1,1,1,1,1);I.push(k,k+1,k+2,k,k+2,k+3);});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(Cc,3));g.setIndex(I);
  const m=new T.InstancedMesh(g,Gfx.foliage(new T.MeshLambertMaterial({map:tex,alphaTest:.4,side:T.DoubleSide,vertexColors:true,color}),false,40),n);m.frustumCulled=false;m.count=0;m.receiveShadow=true;return m;}
/* 부드러운 잡음: 풀이 무리 지어 나게 한다 */
const vn=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);return(rnd(i,j)*(1-u)+rnd(i+1,j)*u)*(1-v)+(rnd(i,j+1)*(1-u)+rnd(i+1,j+1)*u)*v;};
function canvasTex(draw){const cv=document.createElement('canvas');cv.width=cv.height=128;draw(cv.getContext('2d'));const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;return t;}
/* ---- 사람 ---- */
const NP=26,people=[];let mBody,mHead,mLegL,mLegR,paths=[],ends=new Map();
const ek=(x,z)=>Math.round(x/2)+','+Math.round(z/2);
function prep(r){if(r.cum)return;r.cum=[0];for(let i=0;i+3<r.p.length;i+=2)r.cum.push(r.cum[r.cum.length-1]+Math.hypot(r.p[i+2]-r.p[i],r.p[i+3]-r.p[i+1]));r.len=r.cum[r.cum.length-1];}
function at(r,s,o){const c=r.cum;let i=1;while(i<c.length-1&&c[i]<s)i++;const a=(i-1)*2,l=c[i]-c[i-1]||1,t=Math.max(0,Math.min(1,(s-c[i-1])/l)),p=r.p;o.x=p[a]+(p[a+2]-p[a])*t;o.z=p[a+1]+(p[a+3]-p[a+1])*t;o.dx=(p[a+2]-p[a])/l;o.dz=(p[a+3]-p[a+1])/l;return o;}
function merge(list){const P=[],N=[],C=[];for(const[g,col]of list){const q=g.toNonIndexed(),p=q.attributes.position,n=q.attributes.normal;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));const c=typeof col==='function'?col(p.getY(i)):col;C.push(c.r,c.g,c.b);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));return g;}
const bx=(w,h,d,x,y,z)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);return g;};
function spawn(c,P){const near=paths.filter(r=>P.x>r.b[0]-170&&P.x<r.b[2]+170&&P.z>r.b[1]-170&&P.z<r.b[3]+170);if(!near.length){c.r=null;return;}
  for(let k=0;k<10;k++){const r=near[Math.floor(Math.random()*near.length)],s=Math.random()*r.len,q=at(r,s,{}),d=Math.hypot(q.x-P.x,q.z-P.z);if(d<(c.first?12:55)||d>180||(W.rawRoad&&W.rawRoad(q.x,q.z)))continue;c.r=r;c.s=s;c.dir=Math.random()<.5?1:-1;c.first=false;return;}c.r=null;}
function next(c){const r=c.r,i=c.dir>0?r.p.length-2:0,l=(ends.get(ek(r.p[i],r.p[i+1]))||[]).filter(e=>e.r!==r);if(!l.length){c.dir=-c.dir;c.s=Math.max(0,Math.min(r.len,c.s));return;}const e=l[Math.floor(Math.random()*l.length)];c.r=e.r;c.dir=e.end?-1:1;c.s=e.end?e.r.len:0;}
const mt=new T.Matrix4(),q=new T.Quaternion(),q2=new T.Quaternion(),ps=new T.Vector3(),sc=new T.Vector3(),up=new T.Vector3(0,1,0),xa=new T.Vector3(1,0,0),col=new T.Color(),o={},o2={},off=new T.Vector3(),nv=new T.Vector3();
/* ---- 풀·꽃·갈대를 심을 자리인가(38판: 한 곳에서 판정한다. 개발자 검사 DevTools.plants 도 이 함수를 쓴다) ----
   - 갈대는 진짜 물(하천, 연못)에서 4m 안에만 선다. 예전에는 '지나갈 수 없는 곳' 옆이면 물가로 보아 안전 울타리 옆 인도에도 갈대가 났다.
   - 찻길, 인도, 자전거길, 산책길, 데크, 비워 둘 자리(차 드나드는 앞마당), 건물 바로 앞에는 아무것도 심지 않는다.
   - 풀은 무리 지어 나고(작은 잡음), 넓게 비는 잔디밭이 생기며(큰 잡음), 무리마다 크기와 색이 조금씩 다르다. 길 가장자리 쪽은 낮다 */
function wetAt(x,z){const I=W.inWater;if(!I)return false;for(const[u,v]of[[3.5,0],[-3.5,0],[0,3.5],[0,-3.5],[2,2],[-2,2],[2,-2],[-2,-2]])if(I(x+u,z+v))return true;return false;}
function plantAt(x,z,gx,gz,h){if(W.blocked(x,z))return null;if(W.rawRoad(x,z))return null;if(W.inClear&&W.inClear(x,z))return null;if(W.deckAt&&W.deckAt(x,z)!==undefined)return null;
  const k=kindAt(x,z),wet=reed&&Math.hypot(x,z)<W.D.r-8&&(k===''||k==='resi'||k==='marsh'||k==='park'||k==='grass')&&wetAt(x,z);
  if(k!=='park'&&k!=='grass'&&k!=='wood'&&!wet)return null;
  const nr=W.nearRoad(x,z,14);let edge=9;if(nr){const r=nr.r,m=r.k<=3?r.w/2+Math.max(3.6,(Math.max(r.sl||0,r.sr||0))+1.1):r.k===4?r.w/2+1.6:r.w/2+.75;if(nr.d<m)return null;edge=nr.d-m;}
  if(W.inBuilding(x,z,1.5))return null;
  if(wet){const cl=vn(x*.21,z*.21);if(h>.25+cl*.6)return null;return{k:'reed',s:(.7+.6*rnd(gz,gx))*(.8+cl*.5),l:.86+.22*rnd(gx,gz+9)};}
  /* 큰 잡음: 탁 트인 잔디밭. 작은 잡음: 풀 무리. 무리 한가운데도 다 채우지 않는다 */
  const open=vn(x*.021+11,z*.021+5),cl=vn(x*.09,z*.09)*.6+vn(x*.31+7,z*.31)*.4,dens=Math.max(0,Math.min(.62,(cl-.34)*2.6))*(open<.42?0:Math.min(1,(open-.42)*5));
  if(h>dens)return null;
  const big=rnd(gx+3,gz+8)>.93?1.5:1,near=Math.min(1,.55+edge*.2),s=(.5+.62*rnd(gz,gx))*(.78+cl*.6)*big*near;
  if(k==='park'&&rnd(Math.floor(gx/6),Math.floor(gz/6))<.2&&h<dens*.6)return{k:'flower',s};
  /* 색: 무리마다 누런 풀, 짙은 풀, 푸른 풀로 조금씩 다르다 */
  const l=.84+.26*rnd(gx,gz+9),tone=vn(x*.047+3,z*.047),dry=tone>.62?.16:0,blue=tone<.3?.08:0;
  return{k:'grass',s,r:l*(1+dry-blue),g:l,b:l*(.9-dry+blue*.6)};}
window.Life={
  init(scene,w){W=w;const keys=W.D.groundKeys;for(const a of W.areas){for(let x=Math.floor(a.b[0]/CELL);x<=Math.floor(a.b[2]/CELL);x++)for(let z=Math.floor(a.b[1]/CELL);z<=Math.floor(a.b[3]/CELL);z++){const k=x+','+z;(grid.get(k)||grid.set(k,[]).get(k)).push(a);}}
    for(const l of grid.values())l.sort((a,b)=>keys.indexOf(a.k)-keys.indexOf(b.k));
    const GX=window.Gfx,tuft=GX&&GX.tex('tuft'),rt=GX&&GX.tex('reed');
    if(tuft){grass=tuftCard(tuft,.62,.62,[0,1,3],GN,new T.Color(2.1,2.25,1.55));if(rt)reed=tuftCard(rt,.75,1.5,[0,2,3],RN,new T.Color(1.5,1.5,1.15));}else
    grass=card(canvasTex(g=>{for(let i=0;i<70;i++){const x=10+rnd(i,1)*108,h=40+rnd(i,2)*80,b=rnd(i,3),l=.6+.4*rnd(i,4);g.strokeStyle=`rgb(${Math.round(120*l)},${Math.round(196*l)},${Math.round(78*l)})`;g.lineWidth=3+2*rnd(i,5);g.beginPath();g.moveTo(x,128);g.quadraticCurveTo(x+(b-.5)*10,128-h*.6,x+(b-.5)*46,128-h);g.stroke();}}),.7,.26,GN);
    flower=card(canvasTex(g=>{const cs=['#ffffff','#ffd84a','#ff9fc0','#c9a2f2','#ff7a59'];for(let i=0;i<16;i++){const x=12+rnd(i,6)*104,y=14+rnd(i,7)*62;g.strokeStyle='#4f9a3a';g.lineWidth=3;g.beginPath();g.moveTo(x,128);g.lineTo(x+(rnd(i,8)-.5)*8,y);g.stroke();g.fillStyle=cs[i%5];for(let k=0;k<5;k++){g.beginPath();g.arc(x+Math.cos(k*1.257)*6,y+Math.sin(k*1.257)*6,5.2,0,6.283);g.fill();}g.fillStyle='#f2b31c';g.beginPath();g.arc(x,y,3.4,0,6.283);g.fill();}}),.5,.34,FN);flower.material.color.set(0xa9b49a);
    scene.add(grass);scene.add(flower);if(reed)scene.add(reed);
    /* 사람: 몸통(윗옷 색), 머리, 두 다리 */
    const WH=new T.Color(1,1,1),SK=new T.Color('#f0c8a4'),HAIR=new T.Color('#2e2622');
    const gB=merge([[bx(.4,.56,.24,0,1.03,0),WH],[bx(.11,.5,.13,-.26,1.03,0),WH],[bx(.11,.5,.13,.26,1.03,0),WH],[bx(.3,.22,.07,0,1.08,.155),new T.Color(.55,.55,.6)]]);
    const hd=new T.SphereGeometry(.17,10,8);hd.translate(0,1.5,0);const gH=merge([[hd,y=>y>1.53?HAIR:SK],[bx(.34,.2,.1,0,1.5,.12),HAIR]]);
    const gL=merge([[bx(.15,.7,.17,0,-.35,0),WH],[bx(.16,.1,.26,0,-.7,-.04),new T.Color(.35,.35,.38)]]);
    const mk=(g,m)=>{const im=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true}),NP);im.frustumCulled=false;im.count=NP;scene.add(im);return im;};
    mBody=mk(gB);mHead=mk(gH);mLegL=mk(gL);mLegR=mk(gL);
    paths=W.roads.filter(r=>r.k>=5&&r.k<=7&&!r.br&&r.p.length>=4);for(const r of paths){prep(r);const n=r.p.length;for(const[i,end]of[[0,0],[n-2,1]]){const k=ek(r.p[i],r.p[i+1]);(ends.get(k)||ends.set(k,[]).get(k)).push({r,end});}}
    paths=paths.filter(r=>r.len>25);
    const shirts=['#e4574d','#3f7fc8','#f2c744','#4aa66a','#f2f2ee','#8e63c2','#ef8d3c','#39424e','#e88fb0','#5fb8c9'],pants=['#2f3a4f','#4a4f57','#6b5b4a','#27303a','#8a8f96'];
    for(let i=0;i<NP;i++){const kid=i%3===0;people.push({r:null,first:true,wait:Math.random()*3,v:(kid?1.5:1.15)+Math.random()*.35,h:kid?.78+Math.random()*.09:.98+Math.random()*.08,ph:Math.random()*6,lane:.5+Math.random()*.7});
      mBody.setColorAt(i,col.set(shirts[(i*7)%shirts.length]));mLegL.setColorAt(i,col.set(pants[i%pants.length]));mLegR.setColorAt(i,col.set(pants[i%pants.length]));}
    this.kindAt=kindAt;this.plantAt=plantAt;},
  update(dt,P,now){
    /* 풀과 꽃: 발밑 둘레에만 심는다. 고르게 깔지 않고 무리 지어 나게 하며, 길과 찻길 가장자리는 비운다.
       포기는 땅 기울기에 맞춰 눕히고 뿌리를 땅속으로 조금 묻는다. 물가에는 갈대를 세운다 */
    if(Math.hypot(P.x-lx,P.z-lz)>8){lx=P.x;lz=P.z;let a=0,b=0,c=0;const S=1.1,R=38,x0=Math.floor((P.x-R)/S),z0=Math.floor((P.z-R)/S),n=Math.ceil(2*R/S),H=W.hillAt;
      for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const gx=x0+i,gz=z0+j,h=rnd(gx,gz),x=(gx+rnd(gx+.5,gz))*S,z=(gz+rnd(gx,gz+.5))*S,d=Math.hypot(x-P.x,z-P.z);if(d>R||(d>24&&h>.55))continue;
        const pl=plantAt(x,z,gx,gz,h);if(!pl)continue;
        const y=H(x,z),sx=(H(x+.5,z)-H(x-.5,z)),sz=(H(x,z+.5)-H(x,z-.5));if(Math.abs(sx)>.45||Math.abs(sz)>.45)continue;
        nv.set(-sx,1,-sz).normalize();q.setFromUnitVectors(up,nv);q2.setFromAxisAngle(up,h*40+rnd(gz,gx)*6.3);q.multiply(q2);
        const s=pl.s;ps.set(x,y-.035*s,z);sc.set(s*(.85+.35*rnd(gx+5,gz)),s*(.8+.5*rnd(gx+2,gz)),s*(.85+.35*rnd(gx,gz+5)));mt.compose(ps,q,sc);
        if(pl.k==='reed'){if(c<RN){reed.setMatrixAt(c,mt);reed.setColorAt(c++,col.setRGB(pl.l,pl.l,pl.l*.9));}}
        else if(pl.k==='flower'){if(b<FN)flower.setMatrixAt(b++,mt);}else if(a<GN){grass.setMatrixAt(a,mt);grass.setColorAt(a++,col.setRGB(pl.r,pl.g,pl.b));}}
      grass.count=a;flower.count=b;grass.instanceMatrix.needsUpdate=flower.instanceMatrix.needsUpdate=true;if(grass.instanceColor)grass.instanceColor.needsUpdate=true;
      if(reed){reed.count=c;reed.instanceMatrix.needsUpdate=true;if(reed.instanceColor)reed.instanceColor.needsUpdate=true;}}
    for(let i=0;i<NP;i++){const c=people[i];let vis=false;
      if(!c.r){c.wait-=dt;if(c.wait<=0){c.wait=.5+Math.random()*2;spawn(c,P);}}
      if(c.r){at(c.r,c.s,o);const hx=o.dx*c.dir,hz=o.dz*c.dir,x=o.x-hz*c.lane,z=o.z+hx*c.lane,d=Math.hypot(x-P.x,z-P.z);
        if(d>210)c.r=null;else{
          /* 35판: 걷는 사람도 신호를 지킨다. 횡단보도가 아닌 찻길로는 들어서지 않고(돌아선다), 빨간불이면 인도에서 기다리고,
             신호 없는 횡단보도 앞에서는 잠깐 서서 살핀 뒤 건넌다. 건너는 동안에는 차가 기다리도록 알린다 */
          let go=true;const TR=window.Traffic;if(TR&&W.rawRoad){const st=c.v*dt*c.dir+c.dir*.9;at(c.r,Math.max(0,Math.min(c.r.len,c.s+st)),o2);const ax=o2.x-o2.dz*c.dir*c.lane,az=o2.z+o2.dx*c.dir*c.lane,in0=W.rawRoad(x,z),in1=W.rawRoad(ax,az),w0=in0?W.cwAt(x,z):null;
            const pg=!in0&&W.pairAt?W.pairAt(x,z):null;if(w0)TR.occupy(w0);else if(pg)TR.occupy(pg);      /* 37판: 가운데 띠에 있는 동안에도 차가 기다린다 */
            /* 36판: 길 끝이 축대 위로 이어지면(땅 높이가 갑자기 바뀌면) 돌아선다 */
            if(Math.abs(W.hillAt(ax,az)-W.hillAt(x,z))>1){c.dir=-c.dir;go=false;}
            /* 길 가장자리를 따라 걷다가 옆으로 비킨 만큼 찻길에 걸치면 길 가운데로 붙는다 */
            if((in0&&!w0)||(in1&&!W.cwAt(ax,az)&&!W.rawRoad(o2.x,o2.z)))c.lane=0;
            /* 횡단보도가 아닌 찻길 위에 서 있게 되었으면 곧바로 돌아 나온다 */
            if(in0&&!w0){c.esc=(c.esc||0)+dt;if(c.esc>2.5){c.esc=0;c.wait=1;c.r=null;mt.makeScale(0,0,0);for(const m of[mBody,mHead,mLegL,mLegR])m.setMatrixAt(i,mt);continue;}}else c.esc=0;
            if(in1&&!in0){const w=W.cwAt(ax,az);if(!w){if(W.rawRoad(o2.x,o2.z)){c.dir=-c.dir;go=false;}}
              else if(pg&&(pg===w||pg.mate===w)){}      /* 가운데 띠에서 나머지 절반으로: 멈추지 않는다 */
              else if(w.sig){if(!TR.canEnter(w))go=false;}
              else{if(c.lookW!==w){c.look=1.2+Math.random();c.lookW=w;}TR.want(w);if(c.look>0){c.look-=dt;go=false;}}
              /* 차가 가까이 달려오고 있으면 들어서지 않는다 */
              if(go&&w&&window.Cars&&Cars.list.some(q=>q.r&&q.v>1.5&&Math.hypot(q.x-w.x,q.z-w.z)<16&&(w.x-q.x)*q.hx+(w.z-q.z)*q.hz>0))go=false;}
            else if(!in1&&!in0)c.lookW=null;}
          if(go){c.s+=c.v*dt*c.dir;c.ph+=dt*c.v*4.2;}vis=true;c.px=x;c.pz=z;const y=W.hillAt(x,z),sw=go?Math.sin(c.ph)*.55:0,H=c.h;
          q.setFromAxisAngle(up,Math.atan2(-hx,-hz));sc.set(H*1.22,H,H*1.22);ps.set(x,y+Math.abs(Math.cos(c.ph))*.03*H,z);mt.compose(ps,q,sc);mBody.setMatrixAt(i,mt);mHead.setMatrixAt(i,mt);
          for(const[m,sx,sg]of[[mLegL,-.11,1],[mLegR,.11,-1]]){q2.setFromAxisAngle(xa,sw*sg);off.set(sx*H*1.22,.75*H,0).applyQuaternion(q);ps.set(x+off.x,y+off.y,z+off.z);q2.premultiply(q);mt.compose(ps,q2,sc);m.setMatrixAt(i,mt);}
          if(c.s>c.r.len||c.s<0)next(c);}}
      if(!vis){mt.makeScale(0,0,0);for(const m of[mBody,mHead,mLegL,mLegR])m.setMatrixAt(i,mt);}}
    for(const m of[mBody,mHead,mLegL,mLegR])m.instanceMatrix.needsUpdate=true;},
  people};
})();
