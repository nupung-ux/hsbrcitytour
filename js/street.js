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
  {const A=[],Bp=[];for(const s of D.stops||[]){const x=s[0]/10,z=s[1]/10,it={x,y:H(x,z),z,yaw:s[2]*Math.PI/180+Math.PI};(s[8]?A:Bp).push(it);}
    if(A.length)inst(shelterGeo(),mat,A,520,true);if(Bp.length)inst(signGeo(),mat,Bp,420,true);}
}
/* 신호 불빛: 신호의 논리는 js/traffic.js 가 맡고, 여기서는 가까운 신호등의 불빛만 그 상태에 맞춘다(0.5초마다). 보행 초록의 끝 4초는 깜빡인다 */
let last=-1;
function cull(x,z){for(const s of sets)s.m.visible=Math.hypot(s.cx-x,s.cz-z)-s.rad<s.far;
  const t=Math.floor(performance.now()/500);if(t===last||!window.Traffic)return;last=t;
  for(const s of signals){if(Math.hypot(s.x-x,s.z-z)>330)continue;const st=Traffic.get(s.id),v=st.v,p=st.p===1||(st.p===2&&t%2===0);if(v!==s.v||p!==s.p){s.v=v;s.p=p;paint(s);}}}
return{init,cull,signals,setSignal,note:'신호 시간은 수업용이며 실제 신호 시간과 다르다'};
})();
