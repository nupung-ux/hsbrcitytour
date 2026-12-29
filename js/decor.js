/* 꾸민 시설: 아파트 단지 안의 조경(산울타리, 꽃나무, 화단)과 벤치, 보안등, 자전거 거치대.
   지도 자료에 없는 것을 그럴듯한 자리에 놓은 것이라 실제 위치가 아니다. 이름표도 붙이지 않고 지도에도 그리지 않는다.
   설정의 '꾸민 시설'을 끄면 모두 사라진다. 실제 자료에 있는 벤치와 가로등(world.js)과는 따로 관리한다. */
(function(){
const T=THREE;let W,scene,on=true,lx=1e9,lz=1e9,M={};
const rnd=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);};
const mt=new T.Matrix4(),q=new T.Quaternion(),ps=new T.Vector3(),sc=new T.Vector3(),up=new T.Vector3(0,1,0),col=new T.Color();
function merge(list){const P=[],N=[],C=[],U=[];for(const[g,c]of list){const n=g.toNonIndexed(),p=n.attributes.position,nr=n.attributes.normal,uv=n.attributes.uv;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(nr.getX(i),nr.getY(i),nr.getZ(i));U.push(uv?uv.getX(i):0,uv?uv.getY(i):0);const k=typeof c==='function'?c(p.getX(i),p.getY(i),p.getZ(i),i):c;C.push(k.r,k.g,k.b);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));return g;}
const bx=(w,h,d,x,y,z)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);return g;};
function inst(name,g,m,n,shadow){const im=new T.InstancedMesh(g,m,n);im.frustumCulled=false;im.count=0;im.castShadow=!!shadow;im.receiveShadow=true;scene.add(im);M[name]={im,n:0,max:n};return im;}
function put(name,x,z,yaw,sx,sy,sz,c){const o=M[name];if(!o||o.n>=o.max)return;ps.set(x,W.hillAt(x,z),z);q.setFromAxisAngle(up,yaw);sc.set(sx,sy===undefined?sx:sy,sz===undefined?sx:sz);mt.compose(ps,q,sc);o.im.setMatrixAt(o.n,mt);if(c)o.im.setColorAt(o.n,c);o.n++;}
/* 놓아도 되는 자리인가: 건물, 물, 찻길, 산책로 위는 피한다 */
function clear(x,z,m){if(W.blocked(x,z)||(W.onPlaza&&W.onPlaza(x,z)))return false;const r=W.nearRoad(x,z,10);return!(r&&r.d<r.r.w/2+(r.r.k<=4?3.4:m));}
window.Decor={fake:true,
  init(s,w){scene=s;W=w;const GX=window.Gfx,lam=o=>new T.MeshLambertMaterial(Object.assign({vertexColors:true},o));
    /* 산울타리: 낮고 네모난 덩어리에 잎 무늬를 입힌다 */
    const leafT=GX&&GX.tex('leaf_broad'),hg=new T.BoxGeometry(1.7,.85,.9,2,1,1);{const p=hg.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y>0){p.setX(i,p.getX(i)*.9);p.setZ(i,p.getZ(i)*.78);}p.setY(i,y+.425);}hg.computeVertexNormals();}
    inst('hedge',merge([[hg,(x,y)=>{const k=.5+.5*Math.min(1,y/.85);return new T.Color(k,k,k);}]]),lam({map:leafT,color:new T.Color(1.35,1.55,1.05)}),1400,false);
    /* 둥근 꽃나무(철쭉 닮은 것)와 화단의 꽃 무더기: 둥근 덩어리 꼭짓점 몇 개를 꽃 색으로 칠한다 */
    const dome=()=>{const g=new T.IcosahedronGeometry(.62,2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setY(i,Math.max(-.1,y)*.8+.08);}g.computeVertexNormals();
      return merge([[g,(x,y)=>{const k=.5+.5*Math.min(1,Math.max(0,y)/.5);return new T.Color(k,k,k);}]]);};
    /* 꽃 핀 덩어리의 그림: 잎 바탕에 작은 꽃을 촘촘히 찍는다(꽃은 밝은 색이라 포기마다 다른 꽃 색을 입힐 수 있다) */
    const flT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#4d6b34';g.fillRect(0,0,128,128);for(let i=0;i<500;i++){const v=rnd(i,3);g.fillStyle=v<.5?'#3d5a2a':'#5f7f3e';g.fillRect(rnd(i,1)*128,rnd(i,2)*128,4,4);}
      for(let i=0;i<150;i++){const x=rnd(i,5)*128,y=rnd(i,6)*128;g.fillStyle='#ffffff';g.beginPath();g.arc(x,y,2.6+rnd(i,7)*1.6,0,7);g.fill();g.fillStyle='#f4e7a0';g.beginPath();g.arc(x,y,.9,0,7);g.fill();}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t;})();
    inst('bush',dome(),lam({map:leafT,color:new T.Color(1.2,1.35,.95)}),500,true);inst('bloom',dome(),lam({map:flT,color:new T.Color(1.5,1.5,1.5)}),260,true);
    /* 화단 틀 */
    inst('bed',merge([[bx(2.6,.34,1.1,0,.17,0),new T.Color(.62,.6,.56)],[bx(2.4,.08,.9,0,.36,0),new T.Color(.2,.15,.1)]]),lam({}),120,false);
    /* 벤치와 보안등 */
    const wd=new T.Color(.42,.27,.15),ir=new T.Color(.12,.13,.15);
    inst('bench',merge([[bx(1.6,.06,.42,0,.45,0),wd],[bx(1.6,.34,.05,0,.72,-.2),wd],[bx(.06,.45,.4,-.7,.225,0),ir],[bx(.06,.45,.4,.7,.225,0),ir],[bx(.05,.5,.05,-.7,.66,-.2),ir],[bx(.05,.5,.05,.7,.66,-.2),ir]]),lam({}),90,true);
    const pole=new T.CylinderGeometry(.055,.075,3.6,8);pole.translate(0,1.8,0);const head=new T.CylinderGeometry(.24,.14,.3,10);head.translate(0,3.72,0);const cap=new T.CylinderGeometry(.05,.3,.12,10);cap.translate(0,3.93,0);
    inst('lamp',merge([[pole,ir],[cap,ir],[head,new T.Color(2.2,2.05,1.6)]]),lam({}),120,true);
    /* 자전거 거치대: 둥근 쇠 고리 다섯 개 */
    {const l=[];for(let i=0;i<5;i++){const t=new T.TorusGeometry(.36,.025,5,12,Math.PI);t.rotateY(Math.PI/2);t.translate(-1+i*.5,.36,0);l.push([t,new T.Color(.6,.62,.65)]);for(const s of[-.36,.36])l.push([bx(.05,.36,.05,-1+i*.5,.18,s),new T.Color(.6,.62,.65)]);}inst('rack',merge(l),lam({}),60,true);}
    /* 진짜 관목 모형이 있으면 모퉁이 무더기에 쓴다 */
    const TM=window.TREEMODELS;this.shrubs=[];if(TM&&GX)for(const n of TM.list)if(TM.info[n].kind==='shrub'){const g=TM.geo(n),m=GX.foliage(new T.MeshLambertMaterial({map:TM.tex(n),alphaTest:.35,side:T.DoubleSide,vertexColors:true,color:new T.Color(1.5,1.6,1.25)}),true);inst('s_'+n,g.leaf,m,110,true);this.shrubs.push('s_'+n);}
    this.show(on);},
  show(v){on=v;for(const k in M)M[k].im.visible=v;},
  update(P){if(!on||Math.hypot(P.x-lx,P.z-lz)<14)return;lx=P.x;lz=P.z;for(const k in M)M[k].n=0;const R=115,sh=this.shrubs;
    /* 아파트 동 둘레: 긴 벽을 따라 산울타리, 모퉁이에 꽃나무, 현관 옆에 화단과 자전거 거치대 */
    for(const b of W.gB.near(P.x,P.z,R)){if(b.t!=='apt'||b.pod)continue;const p=b.g[0],n=p.length/2,cx=(b.b[0]+b.b[2])/2,cz=(b.b[1]+b.b[3])/2;if(Math.hypot(cx-P.x,cz-P.z)>R+30)continue;
      for(let i=0;i<n;i++){const j=(i+1)%n,a=p[i*2],c=p[i*2+1],e=p[j*2],f=p[j*2+1],l=Math.hypot(e-a,f-c);if(l<5)continue;const dx=(e-a)/l,dz=(f-c)/l,nx=dz,nz=-dx,yaw=-Math.atan2(dz,dx);
        if(l>9){const m=Math.floor((l-2)/1.75),ent=b.ent&&b.ent[4]===i;for(let k=0;k<m;k++){const t=1+k*1.75+.87,x=a+dx*t+nx*1.25,z=c+dz*t+nz*1.25;if(ent&&Math.abs(t-l/2)<3.4)continue;if(Math.hypot(x-P.x,z-P.z)>R||!clear(x,z,1.2))continue;const s=.9+.2*rnd(x,z),g=.86+.22*rnd(z,x);put('hedge',x,z,yaw,1,s,1,col.setRGB(g,g,g*.92));}}
        /* 모퉁이 무더기 */
        if(rnd(a,c)<.7){const x=a+nx*2.2-dx*1.2,z=c+nz*2.2-dz*1.2;for(let k=0;k<3;k++){const u=x+(rnd(a+k,c)-.5)*2.6,v=z+(rnd(a,c+k)-.5)*2.6;if(!clear(u,v,1.6))continue;const r=rnd(u,v),s=.85+.5*rnd(v,u);
          if(sh.length&&r<.45)put(sh[Math.floor(r*9)%sh.length],u,v,r*40,.8+.5*rnd(u+1,v));else if(r<.72)put('bloom',u,v,r*40,s,s,s,col.set(['#ffb3cf','#ffd3e2','#ffffff','#ff9dbd'][Math.floor(r*37)%4]));else put('bush',u,v,r*40,s*1.15,s,s*1.15,col.setRGB(.9+.3*r,1.1,.75));}}}
      if(b.ent){const[ex,ez,enx,enz]=b.ent,tx=-enz,tz=enx,yaw=-Math.atan2(tz,tx);for(const s of[-1,1]){const x=ex+enx*2.9+tx*s*3.3,z=ez+enz*2.9+tz*s*3.3;if(clear(x,z,1.4)){put('bed',x,z,yaw,1);for(let k=0;k<3;k++)put('bloom',x+tx*(k-1)*.75,z+tz*(k-1)*.75,k,.62,.75,.62,col.set(['#ffe27a','#ffa3b8','#ffffff','#ffc07a','#dcb6ff'][Math.floor(rnd(x+k,z)*5)]));}}
        const x=ex+enx*4.6+tx*7.2,z=ez+enz*4.6+tz*7.2;if(rnd(ex,ez)<.75&&clear(x,z,1.5))put('rack',x,z,yaw,1);}}
    /* 단지 안 산책로: 벤치와 보안등을 띄엄띄엄(실제 자료에 벤치나 가로등이 있는 곳 가까이는 비운다) */
    const D=W.D,real=(l,x,z,r)=>{for(const o of l)if(Math.abs(o[0]/10-x)<r&&Math.abs(o[1]/10-z)<r)return true;return false;};
    for(const r of W.roads){if(r.k<5||r.k>7||r.br||r.deck||P.x<r.b[0]-R||P.x>r.b[2]+R||P.z<r.b[1]-R||P.z>r.b[3]+R)continue;const p=r.p;let acc=rnd(p[0],p[1])*20;
      for(let i=0;i+3<p.length;i+=2){const a=p[i],c=p[i+1],l=Math.hypot(p[i+2]-a,p[i+3]-c);if(l<.5){continue;}const dx=(p[i+2]-a)/l,dz=(p[i+3]-c)/l;
        for(let t=(24-acc%24)%24;t<l;t+=24){const k=Math.round((acc+t)/24),x0=a+dx*t,z0=c+dz*t;if(Math.hypot(x0-P.x,z0-P.z)>R||Life.kindAt(x0,z0)!=='resi')continue;const sd=k%2?1:-1,o=r.w/2+.9;
          if(k%2===0){const x=x0-dz*o*sd,z=z0+dx*o*sd;if(!W.blocked(x,z)&&!W.onRoad(x,z)&&!real(D.lamps,x,z,14))put('lamp',x,z,0,1);}
          else if(k%4===1){const x=x0-dz*(o+.25)*sd,z=z0+dx*(o+.25)*sd;if(!W.blocked(x,z)&&!W.onRoad(x,z)&&!real(D.benches,x,z,12))put('bench',x,z,Math.atan2(dz*sd,-dx*sd),1);}}
        acc+=l;}}
    for(const k in M){const o=M[k];o.im.count=o.n;o.im.instanceMatrix.needsUpdate=true;if(o.im.instanceColor)o.im.instanceColor.needsUpdate=true;}}};
})();
