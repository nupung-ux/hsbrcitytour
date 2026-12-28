/* 길가 시설(33판): 찻길 가로등, 차량 신호등, 보행 신호등, 버스 정류장.
   자리는 tools/build_data.py가 OpenStreetMap과 data/overrides의 보정 값으로 만든다.
   모양은 우리나라 길에서 흔한 꼴로 만들었다. 거리뷰로 하나하나 확인한 것은 아니다(docs/v33-survey.md).
   같은 모형을 300m 칸마다 한 묶음(InstancedMesh)으로 그리고, 멀어지면 묶음째 숨긴다. */
window.Street=(function(){
'use strict';
const T=THREE,CELL=300;let W=null,D=null,scene=null;const sets=[],signals=[],sigMap=new Map(),lensSets=[];
const lin=new T.Color(),C=h=>{lin.set(h);return[lin.r,lin.g,lin.b];};
/* 여러 도형을 색을 입혀 한 덩어리로 */
class B{constructor(){this.p=[];this.n=[];this.c=[];this.i=[];this.m=new T.Matrix4();this.e=new T.Euler();this.q=new T.Quaternion();this.v=new T.Vector3();this.s=new T.Vector3(1,1,1);}
  add(g,x,y,z,col,rx=0,ry=0,rz=0){this.e.set(rx,ry,rz);this.q.setFromEuler(this.e);this.m.compose(this.v.set(x,y,z),this.q,this.s);g.applyMatrix4(this.m);const P=g.attributes.position,N=g.attributes.normal,k=this.p.length/3;
    for(let i=0;i<P.count;i++){this.p.push(P.getX(i),P.getY(i),P.getZ(i));this.n.push(N.getX(i),N.getY(i),N.getZ(i));this.c.push(col[0],col[1],col[2]);}
    if(g.index)for(let i=0;i<g.index.count;i++)this.i.push(k+g.index.getX(i));else for(let i=0;i<P.count;i++)this.i.push(k+i);g.dispose();return this;}
  box(w,h,d,x,y,z,col,ry=0,rz=0){return this.add(new T.BoxGeometry(w,h,d),x,y,z,col,0,ry,rz);}
  /* 세운 기둥: 밑이 y에 놓인다 */
  pole(r0,r1,h,x,y,z,col,seg=7){return this.add(new T.CylinderGeometry(r1,r0,h,seg,1,true),x,y+h/2,z,col);}
  /* 누운 대롱: x 방향으로 len */
  tube(r,len,x,y,z,col,seg=6){return this.add(new T.CylinderGeometry(r,r,len,seg,1,true),x+len/2,y,z,col,0,0,Math.PI/2);}
  geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);return g;}}
const mt=new T.Matrix4(),q=new T.Quaternion(),ps=new T.Vector3(),sc=new T.Vector3(),up=new T.Vector3(0,1,0),col=new T.Color();
/* items: {x,y,z,yaw,sx} 목록을 칸별 묶음으로 만든다. 돌려주는 값으로 낱개의 색을 나중에 바꿀 수 있다 */
function inst(geo,mat,items,far,shadow,colors){const by=new Map(),refs=[];
  items.forEach((it,n)=>{const k=Math.floor(it.x/CELL)+','+Math.floor(it.z/CELL);let a=by.get(k);if(!a)by.set(k,a=[]);a.push(n);});
  for(const a of by.values()){const m=new T.InstancedMesh(geo,mat,a.length);let cx=0,cz=0,cy=0;
    a.forEach((n,i)=>{const it=items[n];ps.set(it.x,it.y,it.z);q.setFromAxisAngle(up,it.yaw||0);sc.set(it.sx||1,it.sy||1,it.sz||1);mt.compose(ps,q,sc);m.setMatrixAt(i,mt);cx+=it.x;cz+=it.z;cy+=it.y;if(colors){m.setColorAt(i,col.setRGB(.1,.1,.1));refs[n]=[m,i];}});
    cx/=a.length;cz/=a.length;cy/=a.length;let rad=0;for(const n of a)rad=Math.max(rad,Math.hypot(items[n].x-cx,items[n].z-cz));
    m.matrixAutoUpdate=false;m.frustumCulled=true;m.boundingSphere=new T.Sphere(new T.Vector3(cx,cy+4,cz),rad+14);m.castShadow=!!shadow;m.receiveShadow=false;m.instanceMatrix.needsUpdate=true;scene.add(m);sets.push({m,cx,cz,rad,far});}
  return refs;}
/* 본 방향 벡터(local -z)를 (fx,fz)로 돌리는 각 */
const faceYaw=(fx,fz)=>Math.atan2(-fx,-fz);

/* 찻길 가로등: 짙은 회색 네모 기둥에 ㄱ자 팔(로드뷰에서 본 모양). two면 중간 높이에 인도 쪽 짧은 팔이 하나 더 있다 */
function lampGeo(two){const b=new B(),g=C('#3f4347'),d=C('#2c2f33'),l=C('#fff4cf'),H=two?10.2:9;
  b.box(.17,H,.17,0,H/2,0,g);b.box(.3,.8,.3,0,.4,0,d);b.box(2.1,.11,.13,1.0,H-.06,0,g);b.box(.74,.1,.3,2.1,H-.12,0,d);b.box(.58,.03,.22,2.1,H-.18,0,l);
  if(two){b.box(1.0,.09,.1,-.5,4.6,0,g);b.box(.46,.08,.22,-1.0,4.56,0,d);b.box(.36,.03,.16,-1.0,4.51,0,l);}return b.geo();}
function vsigGeo(yel){const b=new B(),g=yel?C('#e7b21c'):C('#70767b'),d=C('#3f4448');b.pole(.14,.105,6.4,0,0,0,g,8);b.pole(.2,.17,.8,0,0,0,d,8);b.box(.3,.5,.22,.18,1.25,0,d);return b.geo();}
function armGeo(yel){const b=new B(),g=yel?C('#e7b21c'):C('#70767b');b.tube(.06,1,0,5.95,0,g);return b.geo();}
/* 가로형 신호등 몸통: n칸(3 또는 4). 가운데가 원점, 불빛은 -z 쪽 */
function headGeo(n,yel){const b=new B(),k=yel?C('#e2ad18'):C('#1d1f22'),v=C('#15171a'),w=n*.4+.08;b.box(w,.44,.2,0,0,0,k);b.box(w+.1,.52,.03,0,0,.11,yel?C('#c9980f'):C('#2a2d31'));
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*.4;b.box(.36,.05,.2,x,.19,-.18,v);}b.box(.07,.22,.07,0,.32,0,k);return b.geo();}
function psigGeo(yel){const b=new B(),g=yel?C('#e7b21c'):C('#70767b'),k=C('#1d1f22'),v=C('#15171a');b.pole(.075,.06,3.25,0,0,0,g,7);b.box(.36,.78,.2,0,2.82,-.16,k);b.box(.4,.84,.03,0,2.82,-.05,C('#2a2d31'));
  b.box(.36,.05,.16,0,3.2,-.32,v);b.box(.36,.05,.16,0,2.82,-.32,v);b.box(.14,.14,.1,0,1.15,-.1,C('#d9b52e'));return b.geo();}
/* 승강장: 짙은 색 틀과 납작한 지붕, 유리 뒷벽, 왼쪽 1/3은 짙은 판과 안내 화면, 가운데 흰 노선판, 긴 의자(로드뷰에서 본 모양) */
function shelterGeo(){const b=new B(),f=C('#22262a'),r=C('#1c1f22'),gl=C('#b9d0dc'),wd=C('#8a8f94'),bl=C('#2b66b1'),wh=C('#eef1f3'),am=C('#f2a516');
  b.box(4.4,.1,1.75,0,2.62,-.2,r);b.box(4.5,.2,.06,0,2.6,.68,f);b.box(4.5,.2,.06,0,2.6,-1.08,f);b.box(1.3,1.6,.06,-1.35,1.45,-.95,f);b.box(.7,.42,.03,-1.35,1.75,-.91,C('#9fd0ee'));b.box(.5,.22,.5,1.9,2.78,.4,f);
  for(const x of[-2.05,2.05]){b.box(.09,2.6,.09,x,1.3,-.98,f);b.box(.09,2.6,.09,x,1.3,.55,f);}
  b.box(4.0,1.55,.04,0,1.45,-.98,gl);b.box(4.1,.07,.07,0,2.25,-.98,f);b.box(4.1,.07,.07,0,.66,-.98,f);b.box(.06,1.6,.06,0,1.45,-.98,f);
  b.box(.04,1.55,1.2,-2.05,1.45,-.3,gl);b.box(1.25,1.0,.05,1.3,1.5,-.94,wh);b.box(1.25,.2,.06,1.3,2.08,-.94,bl);
  b.box(2.5,.06,.42,-.6,.46,-.62,wd);for(const x of[-1.7,-.6,.5])b.box(.07,.46,.36,x,.23,-.62,f);
  b.box(.62,.2,.12,-1.4,2.36,.3,C('#16181b'));b.box(.54,.1,.02,-1.4,2.36,.37,am);
  /* 39.1판(선생님이 보여 주신 로드뷰 화면, 2026년 3월): 지붕 앞머리의 붉은 띠, 승차대 옆의 붉은 네모 표지 기둥. 표지의 글자·그림은 넣지 않는다 */
  {const rd=C('#c8322b');b.box(4.5,.075,.025,0,2.645,.722,rd);b.pole(.045,.045,2.75,2.75,0,.55,C('#8d9298'),6);b.box(.6,.6,.07,2.75,2.5,.55,rd);b.box(.44,.2,.08,2.75,2.58,.55,wh);b.box(.44,.12,.08,2.75,2.36,.55,wh);}
  b.box(.08,2.9,.08,2.7,1.45,.55,f);b.box(.08,.62,.62,2.7,2.55,.55,bl);b.box(.09,.3,.4,2.7,2.55,.55,wh);return b.geo();}
/* ---------- 40.1판: 사진을 보고 만든 창의고 정류장 두 곳 ----------
   선생님이 주신 로드뷰 화면 3장(눈으로만 보고 저장소에 넣지 않음)과 말씀("버스 정류장 모습", "반대편 창의고 버스 정류장 장모습"). D.stops 의 9번째 값이 2 면 상가 쪽(booth), 3 이면 공원 쪽(open).
   앞면이 +z(찻길 쪽). 크기는 사진 속 사람과 문을 보고 어림했다. 광고 그림·상표·캐릭터는 옮기지 않았다 */
const rrect=(w,h,r,cx=0,cy=0,hole)=>{const s=hole?new T.Path():new T.Shape(),x=cx-w/2,y=cy-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-Math.PI/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,Math.PI/2);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,Math.PI/2,Math.PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,Math.PI,Math.PI*1.5);return s;};
const plate=(sh,d)=>new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:4});
/* 상가 쪽: 짙은 회색 둥근 상자(문 달린 유리 방)와 그 오른쪽의 지붕 승차대. ZB 는 방의 가운데(찻길 쪽으로 조금 당겼다) */
const ZB=.35;
function boothGeo(){const b=new B(),f=C('#34383c'),k=C('#23272b'),or=C('#f0802a'),wd=C('#9a7552'),gr=C('#8d949a'),wh=C('#eef1f3'),z0=ZB-1.05,z1=ZB+1.05;
  {const o=rrect(6,2.78,.34,0,1.39);o.holes.push(rrect(5.72,2.3,.2,0,1.25,true));b.add(plate(o,2.1),0,0,z0,f);}
  b.box(5.8,.1,2,0,.06,ZB,C('#8b8e90'));
  for(const s of[-1,1]){const o=rrect(1.86,2.32,.04,s*1.94,1.24);o.holes.push(rrect(1.5,1.62,.24,s*1.94,1.32,true));b.add(plate(o,.06),0,0,z1-.08,k);const q=rrect(1.62,1.74,.3,s*1.94,1.32);q.holes.push(rrect(1.42,1.54,.22,s*1.94,1.32,true));b.add(plate(q,.06),0,0,z1-.02,or);}
  for(const x of[-1,-.02,.02,1])b.box(.05,2.28,.05,x,1.2,z1-.06,k);b.box(2,.06,.05,0,2.3,z1-.06,k);for(const x of[-.14,.14])b.box(.03,.6,.05,x,1.15,z1+.01,gr);
  b.box(5.7,.36,.05,0,2.55,z1+.02,k);
  for(const x of[-2.8,-1.4,0,1.4,2.8])b.box(.05,2.3,.05,x,1.2,z0+.04,k);b.box(5.7,.05,.05,0,.6,z0+.04,k);
  b.box(4.6,.07,.42,-.2,.48,z0+.42,wd);b.box(4.6,.34,.05,-.2,.86,z0+.2,wd);for(const x of[-2.2,-.2,1.8])b.box(.07,.46,.36,x,.23,z0+.42,k);
  b.box(.9,.55,.06,2.2,1.75,z0+.1,C('#1b1e21'));b.box(.8,.44,.02,2.2,1.75,z0+.14,C('#79b7d6'));b.box(1,.8,.05,-2.1,1.55,z0+.09,wh);b.box(1,.14,.06,-2.1,1.92,z0+.09,C('#2b66b1'));
  for(const z of[-.25,.1])b.tube(.05,4.6,-2.3,2.88,ZB+z,gr);b.box(.9,.34,.7,1.9,2.95,ZB-.3,gr);b.box(.5,.2,.4,-1.8,2.88,ZB-.35,gr);
  /* 오른쪽 지붕 승차대 */
  const X=5.05;b.box(3.7,.12,1.9,X,2.6,ZB-.05,k);b.box(3.8,.2,.06,X,2.58,ZB+.92,f);b.box(3.8,.2,.06,X,2.58,ZB-1.02,f);for(const x of[-1.72,1.72])for(const z of[-.92,.7])b.box(.09,2.55,.09,X+x,1.28,ZB+z,f);
  b.box(3.4,.06,.06,X,2.2,ZB-.94,f);b.box(3.4,.06,.06,X,.6,ZB-.94,f);
  b.box(.14,1.9,1.2,X+1.7,1.25,ZB-.25,k);for(const s of[-1,1]){b.box(.02,1.7,1.02,X+1.7+s*.08,1.27,ZB-.25,C('#e9edf0'));b.box(.03,.6,1.02,X+1.7+s*.08,1.5,ZB-.25,C('#f2c94c'));b.box(.035,.4,.7,X+1.7+s*.08,.85,ZB-.25,C('#7fb7d9'));}
  b.box(1.1,1.1,.05,X-.9,1.45,ZB-.9,wh);b.box(1.1,.16,.06,X-.9,1.98,ZB-.9,C('#2b66b1'));b.box(1.1,.05,.06,X-.9,1.3,ZB-.9,C('#3f9a5a'));
  b.box(2.3,.07,.4,X+.1,.46,ZB-.55,wd);for(const x of[-.9,1.1])b.box(.07,.44,.34,X+x,.22,ZB-.55,k);
  b.box(.62,.2,.12,X-.6,2.36,ZB+.5,C('#16181b'));b.box(.54,.1,.02,X-.6,2.36,ZB+.57,C('#f2a516'));
  b.pole(.045,.045,2.9,X+2.5,0,ZB+.75,gr,6);b.box(.08,.62,.62,X+2.5,2.6,ZB+.75,C('#2b66b1'));b.box(.09,.3,.4,X+2.5,2.6,ZB+.75,wh);return b.geo();}
function boothGlass(){const b=new B(),c=C('#ffffff'),z0=ZB-1.05,z1=ZB+1.05;b.box(5.7,2.2,.02,0,1.2,z0+.04,c);for(const s of[-1,1]){b.box(1.44,1.56,.02,s*1.94,1.32,z1-.05,c);b.box(.94,2.2,.02,s*.51,1.2,z1-.06,c);b.box(.02,1.9,1.7,s*2.84,1.25,ZB,c);}b.box(3.4,1.6,.02,5.05,1.4,ZB-.94,c);return b.geo();}
/* 공원 쪽: 얇고 짙은 납작 지붕, 적갈색 기둥, 유리 뒷벽 두 칸(왼쪽 1/3 은 비어 있다), 나무 긴 의자, 전광판, 지붕 위 표지 */
function openGeo(){const b=new B(),k=C('#2a2d31'),rb=C('#6d3b2d'),wd=C('#a97b52'),wh=C('#f1f3f3'),rd=C('#c4342d'),bl=C('#2b66b1');
  b.box(5.1,.11,1.7,0,2.6,.05,k);b.box(5.2,.17,.05,0,2.6,.92,k);b.box(5.2,.17,.05,0,2.6,-.82,k);
  for(const x of[-2.35,-.75,.85,2.35])b.box(.1,2.56,.1,x,1.28,-.7,rb);for(const x of[-2.35,2.35])b.box(.1,2.56,.1,x,1.28,.7,rb);
  for(const y of[.45,2.12])b.box(3.1,.06,.06,.8,y,-.7,rb);
  b.box(1.3,1.05,.05,.05,1.5,-.66,wh);b.box(1.3,.13,.06,.05,1.96,-.66,rd);b.box(1.1,.04,.06,.05,1.6,-.655,bl);b.box(1.1,.04,.06,.05,1.35,-.655,C('#3f9a5a'));
  b.box(1.25,1.7,.07,1.62,1.25,-.66,C('#3a3e43'));b.box(.8,.5,.04,1.62,1.62,-.61,C('#9fc7db'));
  for(let i=0;i<4;i++)b.box(2.9,.05,.09,.75,.46,-.42+i*.11,wd);for(let i=0;i<2;i++)b.box(2.9,.09,.04,.75,.68+i*.14,-.5,wd);for(const x of[-.55,.75,2.05])b.box(.06,.46,.42,x,.23,-.26,k);
  b.box(1.1,.32,.16,1.35,2.34,.35,C('#17191c'));for(const[y,c,w]of[[2.4,'#f2a516',.9],[2.28,'#5fd07a',.7]])b.box(w,.06,.02,1.35,y,.44,C(c));
  for(const x of[-2.35,2.35]){b.box(.05,.06,.75,x,2.1,.3,rb);b.box(.05,.06,.75,x,.5,.3,rb);}
  for(const[x,c]of[[-1.7,'#2b66b1'],[-1.15,'#eef1f3'],[-.6,'#2b66b1']]){b.box(.5,.32,.05,x,2.84,.7,C(c));b.box(.34,.1,.06,x,2.84,.7,C(c==='#eef1f3'?'#2b66b1':'#eef1f3'));}b.box(1.8,.05,.05,-1.15,2.68,.7,k);
  b.pole(.04,.04,2.7,-3,0,.7,C('#8d9298'),6);b.box(.07,.6,.6,-3,2.45,.7,bl);b.box(.08,.28,.4,-3,2.45,.7,wh);return b.geo();}
function openGlass(){const b=new B(),c=C('#ffffff');b.box(3.1,1.62,.02,.8,1.28,-.71,c);for(const x of[-2.35,2.35])b.box(.02,1.55,.75,x,1.3,.3,c);return b.geo();}
/* 41판, 43판: 짙은 회색 승차대 한 채(파크릭스, 55단지 신리천 쪽, 파크아너스). 43판에서 선생님이 주신 55단지 정류장 사진을 눈으로만 보고 다시 다듬었다:
   얇고 조금 휜 지붕, 왼쪽 끝의 모서리가 둥근 유리 틀과 비스듬한 유리 날개, 기계 상자, 뒤 유리벽 두 칸, 등받이 없는 붉은 나무 살 의자, 지붕 오른쪽 끝에 매단 전광판, 지붕 위 붉은 표지 */
function soloGeo(v){const b=new B(),f=C('#33363a'),k=C('#23262a'),wd=C('#8a4a34'),wh=C('#e9edf0'),zb=-.62;
  {const P=[[-.86,2.52],[-.2,2.68],[.5,2.77],[1.2,2.78]],s=new T.Shape();P.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));for(const p of P.slice().reverse())s.lineTo(p[0],p[1]+.065);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:5,bevelEnabled:false});g.rotateY(-Math.PI/2);b.add(g,2.6,0,0,k);}
  /* 뒤쪽 틀 */
  for(const x of[-2.2,-1.06,.5,2.12])b.box(.1,2.56,.1,x,1.28,zb,f);b.box(4.4,.34,.1,-.02,2.4,zb,f);b.box(3.2,.07,.07,.52,.42,zb,f);b.box(.09,.09,1.5,2.12,2.6,.02,f);b.box(.09,.09,1.5,.5,2.6,.02,f);
  /* 왼쪽 끝: 모서리가 둥근 큰 틀과, 그 앞의 비스듬한 유리 날개 틀 */
  {const o=rrect(1.62,2.66,.34,0,1.33);o.holes.push(rrect(1.44,2.5,.26,0,1.31,true));const g=plate(o,.1);g.rotateY(-Math.PI/2);b.add(g,-2.15,0,.14,f);}
  {const o=rrect(.8,2.06,.22,0,1.06);o.holes.push(rrect(.7,1.96,.17,0,1.06,true));const g=plate(o,.05);g.rotateY(-Math.PI/2+.42);b.add(g,-2,0,.62,k);}
  /* 기계 상자 */
  b.box(.78,2.36,.36,-1.62,1.18,zb+.17,f);b.box(.6,.98,.03,-1.62,1.62,zb+.36,C('#15181b'));b.box(.5,.5,.02,-1.62,1.78,zb+.38,C('#5b7f95'));b.box(.3,.12,.02,-1.62,1.02,zb+.37,wh);b.box(.24,.09,.08,-1.62,2.44,zb+.2,wh);
  /* 유리에 붙은 안내 종이(글자 없음) */
  if(!v)b.box(.24,.32,.015,.86,1.5,zb+.05,wh);if(!v)b.box(.22,.3,.015,1.14,1.5,zb+.05,wh);
  /* 의자 */
  for(let i=0;i<5;i++)b.box(3,.045,.075,.56,.47,zb+.2+i*.09,wd);b.box(3,.05,.4,.56,.42,zb+.38,k);for(const x of[-.75,.5,1.9])b.box(.08,.42,.34,x,.21,zb+.36,f);
  /* 43판: C10 정류장(선생님이 주신 로드뷰 화면). 오른쪽 끝에 지붕 위까지 올라온 넓은 회색 기둥과 그 위의 주황 표지, 유리에 붙은 큰 안내판(글자 없음), 초록 글씨 전광판 */
  if(v){b.box(.13,2.86,.56,2.55,1.43,-.12,C('#77736e'));b.box(.17,.3,.6,2.55,3,-.12,C('#e2662c'));b.box(.18,.1,.3,2.55,3.02,-.12,wh);b.box(1.06,1.3,.02,1.34,1.36,zb+.05,wh);b.box(.94,1.02,.012,1.34,1.42,zb+.066,C('#cfdbe2'));b.box(.94,.08,.014,1.34,.82,zb+.066,C('#d9502e'));
    b.box(1.15,.36,.16,1.7,2.36,.42,C('#121416'));for(const[y,w,x]of[[2.41,.62,1.62],[2.3,.4,1.52]])b.box(w,.045,.02,x,y,.505,C('#58d47c'));for(const x of[1.3,2.05])b.box(.05,.26,.05,x,2.62,.42,k);return b.geo();}
  /* 전광판(붉은 불빛)과 지붕 위 표지 */
  b.box(1.15,.36,.16,2.2,2.36,.42,C('#121416'));for(const[y,w,x]of[[2.41,.62,2.12],[2.3,.4,2.02]])b.box(w,.045,.02,x,y,.505,C('#e8432f'));for(const x of[1.8,2.55])b.box(.05,.26,.05,x,2.62,.42,k);
  b.box(.2,.28,.12,1.7,2.96,.5,C('#d9502e'));b.box(.12,.12,.13,1.7,2.98,.5,wh);return b.geo();}
function soloGlass(){const b=new B(),c=C('#ffffff');b.box(1.46,1.82,.02,-.28,1.33,-.62,c);b.box(1.52,1.82,.02,1.31,1.33,-.62,c);{const g=new T.PlaneGeometry(.7,1.94);g.rotateY(-Math.PI/2+.42);b.add(g,-2,1.06,.62,c);}return b.geo();}
/* 글자판: 우리 글씨로 쓴 정류장 이름(지도 자료에 있는 이름만) */
function textMat(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return new T.MeshLambertMaterial({map:t,transparent:true,depthWrite:false});}
const FONT='"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
function photoStops(A,O,S,mat){const gm=new T.MeshLambertMaterial({color:0x9fd0cc,vertexColors:false,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide});
  const wall=(it,l)=>{const w=W.LMAPI&&W.LMAPI.wall;if(!w)return;const c=Math.cos(it.yaw),s=Math.sin(it.yaw),P=(x,z)=>[it.x+x*c+z*s,it.z-x*s+z*c];for(let i=0;i+1<l.length;i++){const a=l[i],b=l[i+1];if(!a||!b)continue;const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.5));for(let j=0;j<n;j++){const p=P(a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n),q=P(a[0]+(b[0]-a[0])*(j+1)/n,a[1]+(b[1]-a[1])*(j+1)/n);w(p[0],p[1],q[0],q[1]);}}};
  if(A.length){inst(boothGeo(),mat,A,520,true);inst(boothGlass(),gm,A,260,false);
    const g=new T.PlaneGeometry(5.6,.34);g.translate(0,2.55,ZB+1.11);inst(g,textMat(1536,94,(c,w,h)=>{c.fillStyle='#f6f7f7';c.textBaseline='middle';c.textAlign='center';c.font='bold 46px '+FONT;c.fillText('창의고',w/2,h*.34);c.font='26px '+FONT;c.fillText('Creativity High School',w/2,h*.8);c.font='bold 30px '+FONT;c.textAlign='left';c.fillText('◀  한신더휴',46,h*.5);c.textAlign='right';c.fillText('서희스타힐스·단독주택  ▶',w-46,h*.5);}),A,150,false);
    const z0=ZB-1.05,z1=ZB+1.05;for(const it of A)wall(it,[[-1,z1],[-2.95,z1],[-2.95,z0],[2.95,z0],[2.95,z1],[1,z1],null,[3.3,ZB-.94],[6.75,ZB-.94],[6.75,ZB+.3]]);}
  if(O.length){inst(openGeo(),mat,O,520,true);inst(openGlass(),gm,O,260,false);
    const g=new T.PlaneGeometry(1.7,.2);g.translate(-.02,2.25,-.655);inst(g,textMat(512,60,(c,w,h)=>{c.fillStyle='#1d2024';c.fillRect(0,0,w,h);c.fillStyle='#f6f7f7';c.textBaseline='middle';c.textAlign='center';c.font='bold 36px '+FONT;c.fillText('◀   창의고   ▶',w/2,h/2);}),O,150,false);
    for(const it of O)wall(it,[[-.75,-.7],[2.35,-.7],[2.35,.6]]);}
  if(S.length){for(const v of[0,1]){const L=S.filter(it=>(it.v||0)===v);if(L.length)inst(soloGeo(v),mat,L,520,true);}inst(soloGlass(),gm,S,260,false);for(const it of S)wall(it,[[-2.1,.9],[-2.15,-.62],[2.15,-.62],[2.15,-.2]]);}
  /* 상가 쪽 정류장 앞: 찻길 가장자리의 파란 띠("버스 승·하차 구역"). 땅 높이를 따라 2.2m 토막마다 놓는다 */
  for(const s of D.stops){if(s[8]!==2)continue;const E=W.stopEdge&&W.stopEdge(s);if(!E)continue;const P=[],N=[],U=[],I=[],n=10,L=2.2,cx=E.x,cz=E.z,cy=W.hillAt(cx,cz);for(let i=0;i<n;i++)for(const[a,d,u,v]of[[0,.62,0,0],[1,.62,1,0],[1,.06,1,1],[0,.06,0,1]]){const t=(i+a-n/2)*L,x=E.x+E.ux*t+E.nx*d,z=E.z+E.uz*t+E.nz*d;P.push(x-cx,W.hillAt(x,z)+.03-cy,z-cz);N.push(0,1,0);U.push(1-((i%2)+u)/2,v);      /* 찻길 쪽에서 바로 읽히게 */
      if(!a&&d===.62){const k=i*4;I.push(k,k+1,k+2,k,k+2,k+3);}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);
    const m=textMat(1024,130,(c,w,h)=>{c.fillStyle='#3a8bf0';c.fillRect(0,0,w,h);c.fillStyle='#ffffff';c.textBaseline='middle';c.textAlign='center';c.font='bold 80px '+FONT;c.fillText('버스 승·하차 구역',w/2,h/2+4);});m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-2;m.side=T.DoubleSide;
    inst(g,m,[{x:cx,y:cy,z:cz}],200,false);}}
function signGeo(){const b=new B(),f=C('#5c6369'),bl=C('#2b66b1'),wh=C('#eef1f3');b.pole(.055,.055,2.75,0,0,0,f,7);b.box(.08,.62,.62,0,2.6,0,bl);b.box(.09,.3,.4,0,2.6,0,wh);b.box(.07,.75,.42,0,1.55,0,wh);b.box(.075,.14,.42,0,1.88,0,bl);return b.geo();}

/* 38판 보행 신호의 사람 모양 불빛: 빨간불은 서 있는 사람, 초록불은 걷는 사람(둘 다 단순한 그림 기호) */
function figGeo(walk){const P=[],seg=(x0,y0,x1,y1,w)=>{const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1,nx=-dy/l*w/2,ny=dx/l*w/2;P.push(x0-nx,y0-ny,0,x1-nx,y1-ny,0,x1+nx,y1+ny,0,x0-nx,y0-ny,0,x1+nx,y1+ny,0,x0+nx,y0+ny,0);},
    head=(x,y,r)=>{for(let i=0;i<10;i++){const a=i*.6283,b=a+.6283;P.push(x,y,0,x+Math.cos(a)*r,y+Math.sin(a)*r,0,x+Math.cos(b)*r,y+Math.sin(b)*r,0);}};
  if(walk){head(.08,.8,.19);seg(.06,.55,-.02,-.02,.3);seg(-.02,0,-.4,-.95,.17);seg(-.02,0,.34,-.5,.17);seg(.34,-.5,.46,-.95,.16);seg(.04,.5,-.36,.12,.13);seg(.08,.5,.42,.2,.13);}
  else{head(0,.8,.19);seg(0,.56,0,-.02,.4);seg(-.11,0,-.11,-.95,.17);seg(.11,0,.11,-.95,.17);seg(-.29,.52,-.29,.02,.12);seg(.29,.52,.29,.02,.12);}
  const g=new T.BufferGeometry(),n=P.length/3,N=new Float32Array(n*3),U=new Float32Array(n*2);for(let i=0;i<n;i++){N[i*3+2]=1;U[i*2]=P[i*3]*.5+.5;U[i*2+1]=P[i*3+1]*.5+.5;}
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2));return g;}
const ON={r:[1.5,.16,.1],y:[1.5,.95,.1],g:[.12,1.35,.5],a:[.12,1.35,.5],pr:[1.5,.16,.1],pg:[.12,1.35,.5]},OFF={r:[.2,.04,.04],y:[.2,.15,.03],g:[.03,.16,.08],a:[.03,.16,.08],pr:[.1,.025,.025],pg:[.02,.09,.045]};
/* 신호 상태를 불빛에 옮긴다. v: 'G' 'Y' 'R', p: true면 보행 신호 초록 */
function paint(s){for(const L of s.lens){const on=L.k==='r'?s.v==='R':L.k==='y'?s.v==='Y':(L.k==='g'||L.k==='a')?s.v==='G':L.k==='pg'?s.p:!s.p,c=on?ON[L.k]:OFF[L.k];L.ref[0].setColorAt(L.ref[1],col.setRGB(c[0],c[1],c[2]));L.ref[0].instanceColor.needsUpdate=true;}}
/* 시험용: 정해 준 신호로 바꾼다. id는 건널목의 고유 이름(D.cross 의 7번째 값) */
function setSignal(id,v,p){if(window.Traffic)Traffic.force(id,v,p);const s=sigMap.get(id);if(s){s.v=v;s.p=!!p;paint(s);}}

function init(sc_,world){scene=sc_;W=world;D=W.D;const H=W.hillAt,mat=new T.MeshLambertMaterial({vertexColors:true}),lmat=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,toneMapped:false});
  /* 찻길 가로등: 팔이 찻길 쪽을 본다 */
  /* 35판: 횡단보도로 들어서는 자리 바로 앞의 가로등은 세우지 않는다(건너는 길을 막지 않게) */
  const mouth=(x,z)=>(W.CW||[]).some(c=>{const dx=x-c.x,dz=z-c.z;if(Math.abs(dx)>30||Math.abs(dz)>30)return false;const al=Math.abs(dx*c.ux+dz*c.uz),la=Math.abs(dz*c.ux-dx*c.uz);return al<c.dep/2+.9&&la>c.w/2-.5&&la<c.w/2+2.2;});
  D.rlamps=(D.rlamps||[]).filter(s=>!mouth(s[0]/10,s[1]/10)&&!(W.inClear&&W.inClear(s[0]/10,s[1]/10)));
  /* 43판: 승차대(모양 4) 바로 앞에 걸린 가로등은 길을 따라 노란 점자 띠 너머(8.4m)로 비켜 세운다 */
  {const S=(D.stops||[]).filter(s=>s[8]===4);if(S.length)D.rlamps=D.rlamps.map(s=>{for(const t of S){const dx=(s[0]-t[0])/10,dz=(s[1]-t[1])/10;if(dx*dx+dz*dz>21)continue;const h=t[7]*Math.PI/180,ux=Math.cos(h),uz=Math.sin(h),al=dx*ux+dz*uz,m=((al<0?-8.4:8.4)-al)*10;s=[Math.round(s[0]+ux*m),Math.round(s[1]+uz*m),...s.slice(2)];}return s;});}
  for(const two of[0,1]){const L=(D.rlamps||[]).filter(s=>(s[3]||0)===two).map(s=>{const x=s[0]/10,z=s[1]/10;return{x,y:H(x,z),z,yaw:Math.PI-s[2]*Math.PI/180};});if(L.length)inst(lampGeo(two),mat,L,420,false);}
  /* 신호등 */
  const lens=[],lk=[],figs={pr:[[],[]],pg:[[],[]]};
  const sigOf=k=>{let q=sigMap.get(k);if(!q){const c=W.cwById.get(k);q={id:k,x:c?c.x:0,z:c?c.z:0,v:'G',p:false,lens:[],veh:[],ped:[]};sigMap.set(k,q);signals.push(q);}return q;};
  for(const yel of[0,1]){const poles=[],arms=[],h3=[],h4=[];
    for(const s of D.sigV||[]){if(((s[5]&2)?1:0)!==yel)continue;const x=s[0]/10,z=s[1]/10,y=H(x,z),a=s[2]*Math.PI/180,yaw=Math.PI/2-a,arm=s[3]/10,n=s[4],four=s[5]&1,tx=Math.cos(a),tz=Math.sin(a),ax=tz,az=-tx,S=sigOf(s[6]||0);
      poles.push({x,y,z,yaw});arms.push({x,y,z,yaw,sx:arm});S.veh.push({x,z,dir:[tx,tz]});
      for(let i=0;i<n;i++){const d=arm-.75-i*Math.max(2.6,(arm-1.5)/Math.max(1,n)),hx=x+ax*d,hz=z+az*d,nn=four?4:3;(four?h4:h3).push({x:hx,y:y+5.6,z:hz,yaw});
        const kinds=four?['r','y','a','g']:['r','y','g'];kinds.forEach((kd,j)=>{const o=((nn-1)/2-j)*.4;lens.push({x:hx+ax*o-tx*.115,y:y+5.6,z:hz+az*o-tz*.115,yaw,sx:.15,sy:.15});lk.push([S,kd]);});}}
    if(poles.length){inst(vsigGeo(yel),mat,poles,380,false);inst(armGeo(yel),mat,arms,380,false);if(h3.length)inst(headGeo(3,yel),mat,h3,330,false);if(h4.length)inst(headGeo(4,yel),mat,h4,330,false);}
    const pp=[];for(const s of D.sigP||[]){if(((s[3]&2)?1:0)!==yel)continue;const x=s[0]/10,z=s[1]/10,y=H(x,z),a=s[2]*Math.PI/180,fx=Math.cos(a),fz=Math.sin(a),yaw=faceYaw(fx,fz),S=sigOf(s[4]||0);pp.push({x,y,z,yaw});S.ped.push({x,z});
      for(const[kd,hy]of[['pr',3.0],['pg',2.64]]){figs[kd][0].push({x:x+fx*.265,y:y+hy,z:z+fz*.265,yaw,sx:.155,sy:.155});figs[kd][1].push([S,kd]);}}
    if(pp.length)inst(psigGeo(yel),mat,pp,300,false);}
  if(lens.length){const refs=inst(new T.CircleGeometry(1,10),lmat,lens,260,false,true);refs.forEach((r,i)=>{if(r)lk[i][0].lens.push({k:lk[i][1],ref:r});});}
  for(const kd of['pr','pg']){const[L,K]=figs[kd];if(L.length){const refs=inst(figGeo(kd==='pg'),lmat,L,260,false,true);refs.forEach((r,i)=>{if(r)K[i][0].lens.push({k:K[i][1],ref:r});});}}
  for(const s of signals)if(s)paint(s);
  /* 버스 정류장: 지붕이 있다고 확인된 곳(지도 자료의 shelter=yes, 사진으로 본 곳)은 승강장, 나머지는 표지 기둥 */
  {const A=[],Bp=[],Q2=[],Q3=[],Q4=[];for(const s of D.stops||[]){const x=s[0]/10,z=s[1]/10,it={x,y:H(x,z),z,yaw:s[2]*Math.PI/180+Math.PI};if(s[4]==='55914'||s[4]==='55915')it.v=1;(s[8]===2?Q2:s[8]===3?Q3:s[8]===4?Q4:s[8]?A:Bp).push(it);}
    if(Q2.length||Q3.length||Q4.length)photoStops(Q2,Q3,Q4,mat);
    if(A.length)inst(shelterGeo(),mat,A,520,true);if(Bp.length)inst(signGeo(),mat,Bp,420,true);}
}
/* 신호 불빛: 신호의 논리는 js/traffic.js 가 맡고, 여기서는 가까운 신호등의 불빛만 그 상태에 맞춘다(0.5초마다). 보행 초록의 끝 4초는 깜빡인다 */
let last=-1;
function cull(x,z){for(const s of sets)s.m.visible=Math.hypot(s.cx-x,s.cz-z)-s.rad<s.far;
  const t=Math.floor(performance.now()/500);if(t===last||!window.Traffic)return;last=t;
  for(const s of signals){if(Math.hypot(s.x-x,s.z-z)>330)continue;const st=Traffic.get(s.id),v=st.v,p=st.p===1||(st.p===2&&t%2===0);if(v!==s.v||p!==s.p){s.v=v;s.p=p;paint(s);}}}
return{init,cull,signals,setSignal,note:'신호 시간은 수업용이며 실제 신호 시간과 다르다'};
})();
