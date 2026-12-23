/* 찻길을 오가는 차. 아이가 가까이 앞에 있으면 멈춰 기다린다. 차 모양과 다니는 길은 꾸민 것(실제 교통량이 아니다) */
(function(){
const T=THREE,N=14,cars=[];let W,list=[],ends=new Map();
const ek=(x,z)=>Math.round(x/2)+','+Math.round(z/2);
function prep(r){if(r.cum)return;r.cum=[0];for(let i=0;i+3<r.p.length;i+=2)r.cum.push(r.cum[r.cum.length-1]+Math.hypot(r.p[i+2]-r.p[i],r.p[i+3]-r.p[i+1]));r.len=r.cum[r.cum.length-1];}
function at(r,s,out){const c=r.cum;let i=1;while(i<c.length-1&&c[i]<s)i++;const a=(i-1)*2,l=c[i]-c[i-1]||1,t=(s-c[i-1])/l,p=r.p;out.x=p[a]+(p[a+2]-p[a])*t;out.z=p[a+1]+(p[a+3]-p[a+1])*t;out.dx=(p[a+2]-p[a])/l;out.dz=(p[a+3]-p[a+1])/l;return out;}
function make(col){const g=new T.Group(),m=new T.MeshLambertMaterial({color:col}),d=new T.MeshLambertMaterial({color:0x22262b}),gl=new T.MeshLambertMaterial({color:0x9fb9cc});
  const b=new T.Mesh(new T.BoxGeometry(1.8,.75,4.2),m);b.position.y=.72;g.add(b);const c=new T.Mesh(new T.BoxGeometry(1.6,.62,2.2),gl);c.position.set(0,1.38,-.15);g.add(c);const r=new T.Mesh(new T.BoxGeometry(1.62,.08,2.22),m);r.position.set(0,1.72,-.15);g.add(r);
  for(const z of[-1.3,1.3]){const w=new T.Mesh(new T.BoxGeometry(1.9,.62,.7),d);w.position.set(0,.33,z);g.add(w);}return g;}
function spawn(c,P,first){const near=list.filter(r=>P.x>r.b[0]-380&&P.x<r.b[2]+380&&P.z>r.b[1]-380&&P.z<r.b[3]+380);if(!near.length){c.g.visible=false;c.r=null;return;}
  for(let k=0;k<12;k++){const r=near[Math.floor(Math.random()*near.length)],dir=r.one||Math.random()<.5?1:-1,s=Math.random()*r.len,q=at(r,s,{}),d=Math.hypot(q.x-P.x,q.z-P.z);if(d<(first?25:110)||d>420)continue;
    c.r=r;c.dir=dir;c.s=s;c.lane=r.one?(r.w>6?(Math.random()<.5?-1:1)*r.w/4:0):r.w/4;c.v=9+Math.random()*4;c.g.visible=true;return;}c.g.visible=false;c.r=null;}
function next(c){const r=c.r,i=c.dir>0?r.p.length-2:0,x=r.p[i],z=r.p[i+1],o=at(r,c.dir>0?r.len:0,{}),hx=o.dx*c.dir,hz=o.dz*c.dir;let best=null,bs=-.2;
  for(const e of ends.get(ek(x,z))||[]){if(e.r===r)continue;if(e.end&&e.r.one)continue;const q=at(e.r,e.end?e.r.len:0,{}),d=e.end?-1:1,sc=(q.dx*d)*hx+(q.dz*d)*hz+Math.random()*.3;if(sc>bs){bs=sc;best=e;}}
  if(!best)return false;c.r=best.r;c.dir=best.end?-1:1;c.s=best.end?best.r.len:0;c.lane=best.r.one?(best.r.w>6?Math.sign(c.lane||1)*best.r.w/4:0):best.r.w/4;return true;}
const o={};
window.Cars={
  init(scene,w){W=w;list=W.roads.filter(r=>r.k>=1&&r.k<=3&&!r.br&&r.p.length>=4);for(const r of list){prep(r);const n=r.p.length;for(const[i,end]of[[0,0],[n-2,1]]){const k=ek(r.p[i],r.p[i+1]);(ends.get(k)||ends.set(k,[]).get(k)).push({r,end});}}
    list=list.filter(r=>r.len>40);const cols=[0xf2f2f0,0xf2f2f0,0x2b2e33,0x8a9096,0xc0c4c8,0xb8322c,0x2f5fa8,0x3c4a58];
    for(let i=0;i<N;i++){const g=make(cols[i%cols.length]);g.visible=false;scene.add(g);cars.push({g,r:null,wait:Math.random()*4});}},
  update(dt,P){for(const c of cars){if(!c.r){c.wait-=dt;if(c.wait<=0){c.wait=1+Math.random()*4;spawn(c,P,false);}continue;}
      at(c.r,c.s,o);const hx=o.dx*c.dir,hz=o.dz*c.dir,x=o.x-hz*c.lane,z=o.z+hx*c.lane,px=P.x-x,pz=P.z-z,d=Math.hypot(px,pz);
      if(d>460){c.r=null;c.g.visible=false;continue;}
      /* 학교 둘레는 천천히, 앞에 사람이 있으면 멈춘다 */
      let v=Math.hypot(x,z)<260?Math.min(c.v,6.5):c.v;if(d<11&&px*hx+pz*hz>0&&Math.abs(pz*hx-px*hz)<3.2)v=0;
      c.s+=v*dt*c.dir;c.g.position.set(x,W.hillAt(x,z),z);c.g.rotation.y=Math.atan2(hx,hz);
      if(c.s>c.r.len||c.s<0){if(!next(c)){c.r=null;c.g.visible=false;c.wait=1+Math.random()*3;}}}},
  list:cars};
})();
