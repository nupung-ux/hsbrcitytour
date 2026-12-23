/* 풀 포기와 꽃, 길을 걷는 사람들. 모두 꾸민 것이다(실제 사람이나 꽃밭 자리가 아니다) */
(function(){
const T=THREE;let W,grass,flower,GN=2600,FN=500,lx=1e9,lz=1e9;
const rnd=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);};
/* ---- 땅 종류 찾기 ---- */
const CELL=100,grid=new Map();
const inRing=(p,x,z)=>{let o=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])o=!o;return o;};
function kindAt(x,z){const l=grid.get(Math.floor(x/CELL)+','+Math.floor(z/CELL));if(!l)return'';let k='';
  for(const a of l){if(x<a.b[0]||x>a.b[2]||z<a.b[1]||z>a.b[3]||!inRing(a.g[0],x,z))continue;let hole=false;for(let i=1;i<a.g.length;i++)if(inRing(a.g[i],x,z)){hole=true;break;}if(!hole)k=a.k;}return k;}
function card(tex,w,h,n){const P=[],U=[],N=[],I=[];for(const a of[0,1.05,2.09]){const c=Math.cos(a)*w/2,s=Math.sin(a)*w/2,k=P.length/3;P.push(-c,0,-s,c,0,s,c,h,s,-c,h,-s);U.push(0,0,1,0,1,1,0,1);for(let i=0;i<4;i++)N.push(0,1,0);I.push(k,k+1,k+2,k,k+2,k+3);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);
  const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({map:tex,alphaTest:.45,side:T.DoubleSide,color:0xb9c4a4}),n);m.frustumCulled=false;m.count=0;return m;}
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
  for(let k=0;k<10;k++){const r=near[Math.floor(Math.random()*near.length)],s=Math.random()*r.len,q=at(r,s,{}),d=Math.hypot(q.x-P.x,q.z-P.z);if(d<(c.first?12:55)||d>180)continue;c.r=r;c.s=s;c.dir=Math.random()<.5?1:-1;c.first=false;return;}c.r=null;}
function next(c){const r=c.r,i=c.dir>0?r.p.length-2:0,l=(ends.get(ek(r.p[i],r.p[i+1]))||[]).filter(e=>e.r!==r);if(!l.length){c.dir=-c.dir;c.s=Math.max(0,Math.min(r.len,c.s));return;}const e=l[Math.floor(Math.random()*l.length)];c.r=e.r;c.dir=e.end?-1:1;c.s=e.end?e.r.len:0;}
const mt=new T.Matrix4(),q=new T.Quaternion(),q2=new T.Quaternion(),ps=new T.Vector3(),sc=new T.Vector3(),up=new T.Vector3(0,1,0),xa=new T.Vector3(1,0,0),col=new T.Color(),o={},off=new T.Vector3();
window.Life={
  init(scene,w){W=w;const keys=W.D.groundKeys;for(const a of W.areas){for(let x=Math.floor(a.b[0]/CELL);x<=Math.floor(a.b[2]/CELL);x++)for(let z=Math.floor(a.b[1]/CELL);z<=Math.floor(a.b[3]/CELL);z++){const k=x+','+z;(grid.get(k)||grid.set(k,[]).get(k)).push(a);}}
    for(const l of grid.values())l.sort((a,b)=>keys.indexOf(a.k)-keys.indexOf(b.k));
    const GX=window.Gfx,tuft=GX&&GX.tex('tuft');
    if(tuft){grass=card(tuft,1.5,.34,GN);grass.material=GX.foliage(new T.MeshLambertMaterial({map:tuft,alphaTest:.35,side:T.DoubleSide,color:new T.Color(1.15,1.45,.95)}),false);grass.receiveShadow=true;}else
    grass=card(canvasTex(g=>{for(let i=0;i<70;i++){const x=10+rnd(i,1)*108,h=40+rnd(i,2)*80,b=rnd(i,3),l=.6+.4*rnd(i,4);g.strokeStyle=`rgb(${Math.round(120*l)},${Math.round(196*l)},${Math.round(78*l)})`;g.lineWidth=3+2*rnd(i,5);g.beginPath();g.moveTo(x,128);g.quadraticCurveTo(x+(b-.5)*10,128-h*.6,x+(b-.5)*46,128-h);g.stroke();}}),.7,.26,GN);
    flower=card(canvasTex(g=>{const cs=['#ffffff','#ffd84a','#ff9fc0','#c9a2f2','#ff7a59'];for(let i=0;i<16;i++){const x=12+rnd(i,6)*104,y=14+rnd(i,7)*62;g.strokeStyle='#4f9a3a';g.lineWidth=3;g.beginPath();g.moveTo(x,128);g.lineTo(x+(rnd(i,8)-.5)*8,y);g.stroke();g.fillStyle=cs[i%5];for(let k=0;k<5;k++){g.beginPath();g.arc(x+Math.cos(k*1.257)*6,y+Math.sin(k*1.257)*6,5.2,0,6.283);g.fill();}g.fillStyle='#f2b31c';g.beginPath();g.arc(x,y,3.4,0,6.283);g.fill();}}),.7,.42,FN);
    scene.add(grass);scene.add(flower);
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
    this.kindAt=kindAt;},
  update(dt,P,now){
    /* 풀과 꽃: 발밑 둘레에만 심는다 */
    if(Math.hypot(P.x-lx,P.z-lz)>9){lx=P.x;lz=P.z;let a=0,b=0;const S=1.7,R=44,x0=Math.floor((P.x-R)/S),z0=Math.floor((P.z-R)/S),n=Math.ceil(2*R/S);
      for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const gx=x0+i,gz=z0+j,h=rnd(gx,gz);if(h>.5)continue;const x=(gx+rnd(gx+.5,gz))*S,z=(gz+rnd(gx,gz+.5))*S,d=Math.hypot(x-P.x,z-P.z);if(d>R||(d>24&&h>.3))continue;
        const k=kindAt(x,z);if(k!=='park'&&k!=='grass'&&k!=='wood')continue;if(W.blocked(x,z))continue;const nr=W.nearRoad(x,z,9);if(nr&&nr.d<nr.r.w/2+.5)continue;
        const fl=k==='park'&&rnd(Math.floor(gx/5),Math.floor(gz/5))<.22&&h<.4,s=.75+.7*rnd(gz,gx);ps.set(x,W.hillAt(x,z),z);q.setFromAxisAngle(up,h*40);sc.set(s,s*(.8+.5*rnd(gx+2,gz)),s);mt.compose(ps,q,sc);
        if(fl){if(b<FN)flower.setMatrixAt(b++,mt);}else if(a<GN){grass.setMatrixAt(a,mt);const l=.88+.2*rnd(gx,gz+9);grass.setColorAt(a++,col.setRGB(l,l,l*.9));}}
      grass.count=a;flower.count=b;grass.instanceMatrix.needsUpdate=flower.instanceMatrix.needsUpdate=true;if(grass.instanceColor)grass.instanceColor.needsUpdate=true;}
    for(let i=0;i<NP;i++){const c=people[i];let vis=false;
      if(!c.r){c.wait-=dt;if(c.wait<=0){c.wait=.5+Math.random()*2;spawn(c,P);}}
      if(c.r){at(c.r,c.s,o);const hx=o.dx*c.dir,hz=o.dz*c.dir,x=o.x-hz*c.lane,z=o.z+hx*c.lane,d=Math.hypot(x-P.x,z-P.z);
        if(d>210)c.r=null;else{c.s+=c.v*dt*c.dir;c.ph+=dt*c.v*4.2;vis=true;const y=W.hillAt(x,z),sw=Math.sin(c.ph)*.55,H=c.h;
          q.setFromAxisAngle(up,Math.atan2(-hx,-hz));sc.set(H*1.22,H,H*1.22);ps.set(x,y+Math.abs(Math.cos(c.ph))*.03*H,z);mt.compose(ps,q,sc);mBody.setMatrixAt(i,mt);mHead.setMatrixAt(i,mt);
          for(const[m,sx,sg]of[[mLegL,-.11,1],[mLegR,.11,-1]]){q2.setFromAxisAngle(xa,sw*sg);off.set(sx*H*1.22,.75*H,0).applyQuaternion(q);ps.set(x+off.x,y+off.y,z+off.z);q2.premultiply(q);mt.compose(ps,q2,sc);m.setMatrixAt(i,mt);}
          if(c.s>c.r.len||c.s<0)next(c);}}
      if(!vis){mt.makeScale(0,0,0);for(const m of[mBody,mHead,mLegL,mLegR])m.setMatrixAt(i,mt);}}
    for(const m of[mBody,mHead,mLegL,mLegR])m.instanceMatrix.needsUpdate=true;},
  people};
})();
