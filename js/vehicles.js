/* 자동차 모양(38판). 모두 코드로 직접 그린 꾸밈 모형이다(실제 차종·번호판을 본뜨지 않는다).
   옆모습 선(프로필)을 폭만큼 밀어 차체를 만들어 앞유리와 뒷유리가 기울고, 바퀴는 둥글다.
   자리틀: x 앞(+), y 위, z 오른쪽. 원점은 차 한가운데의 땅.
   - Vehicles.make(kind): { paint, detail, brake, L, W, H } 세 덩어리의 세모꼴 묶음(색은 선형 값 0~1)
       paint  차체 칠(밝기만 담는다. 차 색은 쓰는 쪽에서 곱한다)
       detail 유리, 바퀴, 등, 범퍼처럼 차 색과 상관없는 것
       brake  브레이크등
   - Vehicles.geos(kind): 달리는 차용 BufferGeometry 셋(앞이 +z가 되게 돌려 둠). 같은 종류끼리 함께 쓴다
   - Vehicles.put(geo, kind, x, y, z, yaw, color): 서 있는 꾸밈 차를 건물 묶음(Geo)에 넣는다
   종류: sedan, sedan2, suv, van, truck, ev, police(달리는 차와 지구대), fire, amb(119안전센터 차고의 꾸밈) */
window.Vehicles=(function(){
'use strict';
const T=THREE,tc=new T.Color(),H=h=>{tc.set(h);return[tc.r,tc.g,tc.b];};
const TIRE=H('#1b1c1f'),HUB=H('#b9bdc3'),HUB2=H('#70757c'),DARK=H('#23262a'),TRIM=H('#3a3d42'),CHROME=H('#c9cdd2'),LAMP=H('#f6f1d2'),AMBER=H('#f0a53a'),PLATE=H('#eef0ee'),RED=H('#d4261e'),
  G0=H('#31465a'),G1=H('#8fb3cf');      /* 유리: 아래는 어둡고 위는 하늘빛(비친 하늘을 흉내) */
class B{constructor(){this.p=[];this.n=[];this.c=[];}
  tri(a,b,c,ca,cb,cc,na,nb,nc){if(!na){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1;na=nb=nc=[x/l,y/l,z/l];}
    this.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);this.n.push(na[0],na[1],na[2],nb[0],nb[1],nb[2],nc[0],nc[1],nc[2]);this.c.push(ca[0],ca[1],ca[2],cb[0],cb[1],cb[2],cc[0],cc[1],cc[2]);}
  /* 네모: 밖에서 볼 때 시계 반대 방향. 색을 둘 주면 a,b 쪽과 c,d 쪽을 다르게 칠한다(아래위로 번지는 색) */
  quad(a,b,c,d,col,col2){const k=col2||col;this.tri(a,b,c,col,col,k);this.tri(a,c,d,col,k,k);}
  box(x0,x1,y0,y1,z0,z1,col){const q=(a,b,c,d)=>this.quad(a,b,c,d,col);
    q([x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]);q([x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[x0,y0,z0]);q([x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0]);q([x0,y0,z1],[x0,y0,z0],[x1,y0,z0],[x1,y0,z1]);q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);q([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]);}
  /* 옆모습 선 pf([[x,y],...])를 z0~z1로 민 기둥. col은 색 하나 또는 (y)=>색 */
  prism(pf,z0,z1,col,cap){let s=0;const n=pf.length;for(let i=0;i<n;i++){const a=pf[i],b=pf[(i+1)%n];s+=a[0]*b[1]-b[0]*a[1];}if(s<0)pf=pf.slice().reverse();
    const cf=typeof col==='function'?col:()=>col,kf=cap===undefined?cf:typeof cap==='function'?cap:()=>cap;
    for(let i=0;i<n;i++){const a=pf[i],b=pf[(i+1)%n],ca=cf(a[1]),cb=cf(b[1]);this.tri([a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z1],ca,cb,cb);this.tri([a[0],a[1],z0],[b[0],b[1],z1],[a[0],a[1],z1],ca,cb,ca);}
    const f=T.ShapeUtils.triangulateShape(pf.map(p=>new T.Vector2(p[0],p[1])),[]);
    for(const t of f){const a=pf[t[0]],b=pf[t[1]],c=pf[t[2]];this.tri([a[0],a[1],z1],[b[0],b[1],z1],[c[0],c[1],z1],kf(a[1]),kf(b[1]),kf(c[1]));this.tri([a[0],a[1],z0],[c[0],c[1],z0],[b[0],b[1],z0],kf(a[1]),kf(c[1]),kf(b[1]));}}
  /* 바퀴: 축이 z. sd는 바깥쪽(+1 오른쪽, -1 왼쪽) */
  wheel(x,y,z,r,w,sd,seg=14){const zo=z+sd*w/2,zi=z-sd*w/2;for(let k=0;k<seg;k++){const a=k/seg*6.2832,b=(k+1)/seg*6.2832,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),A=[x+ca*r,y+sa*r],Bp=[x+cb*r,y+sb*r];
      const p=[[A[0],A[1],zi],[Bp[0],Bp[1],zi],[Bp[0],Bp[1],zo],[A[0],A[1],zo]],na=[ca,sa,0],nb=[cb,sb,0];
      if(sd>0){this.tri(p[0],p[1],p[2],TIRE,TIRE,TIRE,na,nb,nb);this.tri(p[0],p[2],p[3],TIRE,TIRE,TIRE,na,nb,na);}else{this.tri(p[1],p[0],p[3],TIRE,TIRE,TIRE,nb,na,na);this.tri(p[1],p[3],p[2],TIRE,TIRE,TIRE,nb,na,nb);}
      const nz=[0,0,sd],ring=(r0,r1,zz,col)=>{const a0=[x+ca*r0,y+sa*r0,zz],a1=[x+ca*r1,y+sa*r1,zz],b0=[x+cb*r0,y+sb*r0,zz],b1=[x+cb*r1,y+sb*r1,zz];if(sd>0){this.tri(a0,a1,b1,col,col,col,nz,nz,nz);this.tri(a0,b1,b0,col,col,col,nz,nz,nz);}else{this.tri(a1,a0,b0,col,col,col,nz,nz,nz);this.tri(a1,b0,b1,col,col,col,nz,nz,nz);}};
      ring(r*.62,r,zo,TIRE);ring(r*.2,r*.62,zo+sd*.012,k%3===0?HUB2:HUB);ring(0,r*.2,zo+sd*.02,HUB2);}}
  /* 양쪽에 같은 것을 놓는다 */
  both(f){f(1);f(-1);}}

/* ---------- 승용차 틀: 치수만 바꿔 세단, SUV, 승합차, 작은 전기차를 만든다 ---------- */
function car(o){const P=new B(),D=new B(),K=new B(),L=o.L,W=o.W,hw=W/2,yb=o.cl,yBelt=o.belt,yR=o.roof,xF=L/2,xB=-L/2,xW0=xF-o.hood,xR0=xB+o.trunk,xW1=xW0-(yR-yBelt)*o.rakeF,xR1=xR0+(yR-yBelt)*o.rakeR,yH=o.hoodH,yT=o.trunkH===undefined?yBelt:o.trunkH,
    sh=y=>{const t=Math.max(0,Math.min(1,(y-yb)/(yBelt-yb))),v=.8+.2*t;return[v,v,v];},W1=[1,1,1];
  /* 아랫몸: 앞 범퍼에서 보닛, 앞유리 밑, 트렁크, 뒤 범퍼로 이어지는 옆모습. 모서리를 한 번씩 깎아 둥글게 보이게 한다 */
  const low=[[xB+.12,yb],[xF-.14,yb],[xF,yb+.16],[xF,yH-.16],[xF-.1,yH-.03],[xF-.34,yH],[xW0,yBelt],[xR0,yBelt],[xB+.14,yT],[xB+.03,yT-.07],[xB,yT-.24],[xB,yb+.16]];
  P.prism(low,-hw+.06,hw-.06,sh,sh);
  /* 옆구리를 조금 불려 둥근 느낌을 준다 */
  P.both(s=>{const z0=s*(hw-.06),z1=s*hw,y0=yb+.14,y1=yBelt-.04,x0=xB+.1,x1=xF-.12,a=[x0,y0,z1],b=[x1,y0,z1],c=[x1,y1,z1],d=[x0,y1,z1];
    if(s>0)P.quad(a,b,c,d,sh(y0),sh(y1));else P.quad(b,a,d,c,sh(y0),sh(y1));
    const e=(p,q,r,t,c0,c1)=>{if(s>0)P.quad(p,q,r,t,c0,c1);else P.quad(q,p,t,r,c0,c1);};
    e([x0,yb,z0],[x1,yb,z0],b,a,sh(yb),sh(y0));e(d,c,[x1,yBelt,z0],[x0,yBelt,z0],sh(y1),sh(yBelt));
    if(s>0){P.quad(b,[xF-.02,y0,z0],[xF-.02,y1,z0],c,sh(y0),sh(y0));P.quad([xB+.02,y0,z0],a,d,[xB+.02,y1,z0],sh(y0),sh(y0));}else{P.quad([xF-.02,y0,z0],b,c,[xF-.02,y1,z0],sh(y0),sh(y0));P.quad(a,[xB+.02,y0,z0],[xB+.02,y1,z0],d,sh(y0),sh(y0));}});
  /* 유리 덩어리(앞유리·옆유리·뒷유리)와 지붕 */
  const gw=hw-.13,gc=y=>{const t=Math.max(0,Math.min(1,(y-yBelt)/(yR-yBelt)));return[G0[0]+(G1[0]-G0[0])*t,G0[1]+(G1[1]-G0[1])*t,G0[2]+(G1[2]-G0[2])*t];};
  D.prism([[xR0,yBelt],[xW0,yBelt],[xW1,yR-.05],[xR1,yR-.05]],-gw,gw,gc,gc);
  P.prism([[xR1-.05,yR-.07],[xW1+.05,yR-.07],[xW1-.04,yR],[xR1+.06,yR]],-gw-.015,gw+.015,W1,W1);
  /* 기둥: 앞, 가운데, 뒤(유리 옆면 위에 얇게 덧댄다) */
  P.both(s=>{const z=s*(gw+.012),pil=(xa0,xa1,xb0,xb1)=>{const a=[xa0,yBelt,z],b=[xa1,yBelt,z],c=[xb1,yR-.06,z],d=[xb0,yR-.06,z];if(s>0)P.quad(a,b,c,d,W1);else P.quad(b,a,d,c,W1);};
    pil(xW0-.1,xW0+.005,xW1-.09,xW1+.005);pil(xR0-.005,xR0+.1,xR1-.005,xR1+.09);const xm=(xW1+xR1)/2+o.bp;pil(xm-.05,xm+.05,xm-.05,xm+.05);if(o.bp2!==undefined){const x2=(xW1+xR1)/2+o.bp2;pil(x2-.05,x2+.05,x2-.05,x2+.05);}
    /* 옆 거울 */
    P.box(xW0-.2,xW0-.04,yBelt+.02,yBelt+.14,s>0?hw-.02:-hw-.13,s>0?hw+.13:-hw+.02,[.92,.92,.92]);
    /* 문 틈과 손잡이 */
    const zz=s*(hw+.004),ln=(x0,x1,y0,y1,col)=>{const a=[x0,y0,zz],b=[x1,y0,zz],c=[x1,y1,zz],d=[x0,y1,zz];if(s>0)D.quad(a,b,c,d,col);else D.quad(b,a,d,c,col);};
    const xm2=(xW1+xR1)/2+o.bp;ln(xm2-.012,xm2+.012,yb+.2,yBelt-.03,TRIM);ln(xW0-.02,xW0+.004,yb+.3,yBelt-.03,TRIM);if(o.trunk>.4||o.bp2!==undefined)ln(xR0+.1,xR0+.124,yb+.36,yBelt-.03,TRIM);
    ln(xm2+.12,xm2+.3,yBelt-.16,yBelt-.12,CHROME);ln(xm2-.62,xm2-.44,yBelt-.16,yBelt-.12,CHROME);
    /* 바퀴와 바퀴집 */
    for(const wx of[o.wb/2+o.wo,-o.wb/2+o.wo]){const r=o.wr;for(let k=0;k<10;k++){const a=k/10*Math.PI,b=(k+1)/10*Math.PI,ra=r+.07,p0=[wx,yb+.02,zz],p1=[wx+Math.cos(a)*ra,r+Math.sin(a)*ra,zz],p2=[wx+Math.cos(b)*ra,r+Math.sin(b)*ra,zz];if(s>0)D.tri(p0,p1,p2,DARK,DARK,DARK);else D.tri(p0,p2,p1,DARK,DARK,DARK);}
      D.wheel(wx,r,s*(hw-.1),r,.24,s);}});
  /* 앞: 전조등, 그릴, 번호판 모양 판, 아래 범퍼 */
  D.both(s=>{const z0=s>0?hw-.52:-hw+.08,z1=s>0?hw-.08:-hw+.52;D.box(xF-.08,xF+.012,yH-.26,yH-.1,z0,z1,LAMP);D.box(xF-.06,xF+.014,yb+.2,yb+.28,s>0?hw-.4:-hw+.14,s>0?hw-.14:-hw+.4,AMBER);
    K.box(xB-.014,xB+.06,yT-.3,yT-.14,z0,z1,RED);});
  D.box(xF-.05,xF+.01,yH-.3,yH-.12,-hw+.56,hw-.56,DARK);D.box(xF-.04,xF+.016,yb+.14,yb+.3,-.26,.26,PLATE);D.box(xF-.1,xF+.006,yb,yb+.12,-hw+.1,hw-.1,TRIM);
  D.box(xB-.016,xB+.04,yb+.3,yb+.46,-.26,.26,PLATE);D.box(xB-.006,xB+.1,yb,yb+.14,-hw+.1,hw-.1,TRIM);
  return{paint:P,detail:D,brake:K,L,W,H:yR};}

const SPEC={
  sedan:{L:4.35,W:1.8,cl:.2,belt:.9,roof:1.44,hood:1.2,trunk:.95,hoodH:.8,trunkH:.9,rakeF:1.25,rakeR:1.35,wb:2.6,wo:.05,wr:.31,bp:.1},
  sedan2:{L:4.6,W:1.84,cl:.2,belt:.92,roof:1.45,hood:1.3,trunk:1.05,hoodH:.82,trunkH:.93,rakeF:1.35,rakeR:1.5,wb:2.75,wo:.05,wr:.32,bp:.1},
  suv:{L:4.45,W:1.88,cl:.26,belt:1.02,roof:1.68,hood:1.15,trunk:.12,hoodH:.96,rakeF:.95,rakeR:.42,wb:2.65,wo:.08,wr:.36,bp:.35,bp2:-.75},
  van:{L:4.7,W:1.9,cl:.24,belt:1.02,roof:1.9,hood:.62,trunk:.06,hoodH:.9,rakeF:.62,rakeR:.1,wb:2.9,wo:.1,wr:.33,bp:.75,bp2:-.75},
  ev:{L:3.6,W:1.64,cl:.2,belt:.9,roof:1.52,hood:.55,trunk:.08,hoodH:.8,rakeF:.8,rakeR:.3,wb:2.3,wo:.05,wr:.29,bp:.1}};

/* 작은 화물차: 앞 운전석과 뒤 짐칸 */
function truck(){const v=car({L:4.8,W:1.74,cl:.26,belt:1.0,roof:1.78,hood:.3,trunk:2.75,hoodH:.92,trunkH:.86,rakeF:.42,rakeR:.02,wb:2.7,wo:.15,wr:.32,bp:.2}),P=v.paint,D=v.detail,xB=-2.4,hw=.87,GRY=[.62,.62,.62];
  /* 짐칸 옆판과 뒷판, 바닥 */
  for(const s of[1,-1])P.box(xB+.02,xB+2.7,.86,1.24,s>0?hw-.05:-hw,s>0?hw:-hw+.05,[.86,.86,.86]);P.box(xB,xB+.05,.86,1.24,-hw,hw,[.86,.86,.86]);P.box(xB+2.66,xB+2.72,.86,1.5,-hw,hw,[.86,.86,.86]);
  D.box(xB+.05,xB+2.66,.86,.9,-hw+.05,hw-.05,H('#5c6066'));void GRY;v.H=1.78;return v;}

/* 순찰차: 세단에 경광등과 파란 띠 */
function police(){const v=car(SPEC.sedan),D=v.detail,BL=H('#2449b4'),hw=.9;D.box(-.42,-.08,1.44,1.56,-.62,.62,H('#dfe3e8'));D.box(-.4,-.1,1.455,1.565,-.6,-.12,H('#2c58d6'));D.box(-.4,-.1,1.455,1.565,.12,.6,RED);
  for(const s of[1,-1]){const z=s*(hw+.006),a=[-1.9,.5,z],b=[1.9,.5,z],c=[1.9,.66,z],d=[-1.9,.66,z];if(s>0)D.quad(a,b,c,d,BL);else D.quad(b,a,d,c,BL);}return v;}

/* ---------- 소방차(펌프차 꼴)와 구급차: 119안전센터 차고의 꾸밈 ---------- */
function fire(){const P=new B(),D=new B(),K=new B(),L=7.6,W=2.44,hw=W/2,xF=L/2,xB=-L/2,W1=[1,1,1],SIL=H('#c5c9ce'),SIL2=H('#9ba1a8'),YEL=H('#f1d23a'),gc=y=>{const t=Math.max(0,Math.min(1,(y-1.75)/.95));return[G0[0]+(G1[0]-G0[0])*t,G0[1]+(G1[1]-G0[1])*t,G0[2]+(G1[2]-G0[2])*t];};
  /* 운전석: 앞이 살짝 기운 상자, 모서리를 깎았다 */
  const cab=[[xF-2.3,.55],[xF-.1,.55],[xF,.7],[xF,1.7],[xF-.16,2.72],[xF-.34,2.86],[xF-2.3,2.86]];P.prism(cab,-hw,hw,W1,W1);
  /* 앞유리와 옆유리(운전석 위쪽에 얇게 덧댄다) */
  {const x0=xF+.012,x1=xF-.15,a=[x0,1.78,-hw+.14],b=[x0,1.78,hw-.14],c=[x1,2.66,hw-.16],d=[x1,2.66,-hw+.16];D.quad(b,a,d,c,gc(1.78),gc(2.66));}
  D.both(s=>{const z=s*(hw+.008),q=(x0,x1,y0,y1,c0,c1)=>{const a=[x0,y0,z],b=[x1,y0,z],c=[x1,y1,z],d=[x0,y1,z];if(s>0)D.quad(a,b,c,d,c0,c1);else D.quad(b,a,d,c,c0,c1);};
    q(xF-1.05,xF-.22,1.78,2.6,gc(1.78),gc(2.6));q(xF-2.15,xF-1.2,1.78,2.6,gc(1.78),gc(2.6));q(xF-1.14,xF-1.11,.75,2.62,TRIM,TRIM);q(xF-.95,xF-.75,1.55,1.6,CHROME,CHROME);
    /* 몸통 옆의 장비함: 은색 셔터 문 셋과 가로 주름, 아래 노란 반사 띠 */
    for(const[x0,x1]of[[xB+.25,xB+1.75],[xB+1.85,xB+3.35],[xB+3.45,xF-2.42]]){q(x0,x1,1.0,2.45,SIL,SIL);for(let y=1.14;y<2.4;y+=.16)q(x0+.03,x1-.03,y,y+.025,SIL2,SIL2);q((x0+x1)/2-.12,(x0+x1)/2+.12,1.03,1.07,TRIM,TRIM);}
    q(xB+.1,xF-.1,.62,.86,YEL,YEL);for(let x=xB+.2;x<xF-.3;x+=.5)q(x,x+.25,.62,.86,RED,RED);
    for(const[wx,r]of[[xF-1.45,.5],[xB+1.7,.5]]){for(let k=0;k<10;k++){const a=k/10*Math.PI,b=(k+1)/10*Math.PI,ra=r+.08,p0=[wx,.4,z],p1=[wx+Math.cos(a)*ra,r+Math.sin(a)*ra,z],p2=[wx+Math.cos(b)*ra,r+Math.sin(b)*ra,z];if(s>0)D.tri(p0,p1,p2,DARK,DARK,DARK);else D.tri(p0,p2,p1,DARK,DARK,DARK);}D.wheel(wx,r,s*(hw-.14),r,.34,s,16);}
    D.box(xF-.3,xF-.12,2.0,2.3,s>0?hw:-hw-.22,s>0?hw+.22:-hw,TRIM);
    /* 전조등과 뒤 등 */
    D.box(xF-.06,xF+.016,.95,1.2,s>0?hw-.6:-hw+.1,s>0?hw-.1:-hw+.6,LAMP);D.box(xF-.05,xF+.018,.74,.86,s>0?hw-.42:-hw+.12,s>0?hw-.12:-hw+.42,AMBER);K.box(xB-.016,xB+.05,1.0,1.3,s>0?hw-.4:-hw+.1,s>0?hw-.1:-hw+.4,RED);});
  /* 몸통: 장비함 상자와 위의 물탱크 덮개 */
  P.prism([[xB,.55],[xF-2.3,.55],[xF-2.3,2.62],[xB+.14,2.62],[xB,2.48]],-hw,hw,W1,W1);P.box(xB+.3,xF-2.5,2.62,2.74,-hw+.3,hw-.3,[.8,.8,.8]);
  /* 사다리: 두 줄 세로대와 가로대 */
  for(const z of[-.32,.32])D.box(xB+.1,xF-2.4,2.84,2.92,z-.035,z+.035,SIL);for(let x=xB+.3;x<xF-2.5;x+=.42)D.box(x,x+.05,2.86,2.9,-.32,.32,SIL2);for(const x of[xB+.5,xF-3])D.box(x,x+.08,2.74,2.86,-.38,.38,TRIM);
  /* 경광등, 앞 범퍼, 그릴, 번호판 모양 판 */
  D.box(xF-1.3,xF-.9,2.86,2.92,-.86,.86,H('#dfe3e8'));D.box(xF-1.28,xF-.92,2.92,3.06,-.84,-.1,RED);D.box(xF-1.28,xF-.92,2.92,3.06,.1,.84,RED);D.box(xF-1.28,xF-.92,2.92,3.04,-.1,.1,H('#2c58d6'));
  D.box(xF-.1,xF+.1,.42,.72,-hw,hw,SIL);D.box(xF-.02,xF+.014,.95,1.6,-.6,.6,DARK);for(let y=1.02;y<1.56;y+=.13)D.box(xF,xF+.02,y,y+.04,-.56,.56,SIL2);D.box(xF+.1,xF+.112,.48,.66,-.28,.28,PLATE);
  D.box(xB-.06,xB+.02,.45,.62,-hw+.05,hw-.05,SIL2);D.box(xB-.01,xB+.02,.9,2.4,-.75,.75,SIL);for(let y=1.04;y<2.35;y+=.16)D.box(xB-.016,xB,y,y+.025,-.72,.72,SIL2);
  return{paint:P,detail:D,brake:K,L,W,H:3.06};}
function amb(){const P=new B(),D=new B(),K=new B(),L=5.6,W=2.0,hw=W/2,xF=L/2,xB=-L/2,W1=[1,1,1],GR=H('#7fb93a'),gc=y=>{const t=Math.max(0,Math.min(1,(y-1.3)/.85));return[G0[0]+(G1[0]-G0[0])*t,G0[1]+(G1[1]-G0[1])*t,G0[2]+(G1[2]-G0[2])*t];};
  /* 승합차 꼴의 몸: 짧은 보닛, 기운 앞유리, 높은 지붕 */
  P.prism([[xB+.1,.32],[xF-.14,.32],[xF,.48],[xF,.98],[xF-.12,1.12],[xF-.62,1.22],[xF-1.3,2.12],[xF-1.5,2.4],[xB+.2,2.4],[xB,2.25],[xB,.48]],-hw,hw,W1,W1);
  {const a=[xF-.66,1.3,-hw+.12],b=[xF-.66,1.3,hw-.12],c=[xF-1.27,2.08,hw-.14],d=[xF-1.27,2.08,-hw+.14],n=[.79,.61,0];D.tri(b,a,d,gc(1.3),gc(1.3),gc(2.1),n,n,n);D.tri(b,d,c,gc(1.3),gc(2.1),gc(2.1),n,n,n);
    /* 앞유리 판을 몸에서 살짝 띄운다 */
    for(const p of[D.p])for(let i=p.length-18;i<p.length;i+=3){p[i]+=.016;p[i+1]+=.012;}}
  D.both(s=>{const z=s*(hw+.008),q=(x0,x1,y0,y1,c0,c1)=>{const a=[x0,y0,z],b=[x1,y0,z],c=[x1,y1,z],d=[x0,y1,z];if(s>0)D.quad(a,b,c,d,c0,c1||c0);else D.quad(b,a,d,c,c0,c1||c0);};
    /* 운전석 옆유리(앞쪽이 기운 꼴), 뒤칸 작은 유리 */
    {const a=[xF-2.0,1.32,z],b=[xF-.85,1.32,z],c=[xF-1.4,2.05,z],d=[xF-2.0,2.05,z];if(s>0)D.quad(a,b,c,d,gc(1.3),gc(2.05));else D.quad(b,a,d,c,gc(1.3),gc(2.05));}
    q(xB+.9,xB+1.9,1.45,2.0,gc(1.45),gc(2.0));q(xF-2.07,xF-2.04,.5,2.1,TRIM);q(xB+2.2,xB+2.23,.5,2.3,TRIM);q(xF-1.8,xF-1.6,1.15,1.2,CHROME);
    /* 연두 띠와 붉은 띠, 초록 십자 표시(코드로 그린 꾸밈) */
    q(xB+.05,xF-.7,.92,1.2,GR);q(xB+.05,xF-.9,1.2,1.27,RED);q(xB+.2,xB+.62,1.55,1.69,H('#2f9a4f'));q(xB+.34,xB+.48,1.41,1.83,H('#2f9a4f'));
    for(const wx of[xF-1.05,xB+1.25]){const r=.36;for(let k=0;k<10;k++){const a=k/10*Math.PI,b=(k+1)/10*Math.PI,ra=r+.07,p0=[wx,.34,z],p1=[wx+Math.cos(a)*ra,r+Math.sin(a)*ra,z],p2=[wx+Math.cos(b)*ra,r+Math.sin(b)*ra,z];if(s>0)D.tri(p0,p1,p2,DARK,DARK,DARK);else D.tri(p0,p2,p1,DARK,DARK,DARK);}D.wheel(wx,r,s*(hw-.11),r,.26,s);}
    D.box(xF-1.0,xF-.86,1.3,1.5,s>0?hw:-hw-.16,s>0?hw+.16:-hw,TRIM);
    D.box(xF-.07,xF+.014,.78,.98,s>0?hw-.5:-hw+.08,s>0?hw-.08:-hw+.5,LAMP);K.box(xB-.014,xB+.05,.9,1.5,s>0?hw-.22:-hw+.06,s>0?hw-.06:-hw+.22,RED);});
  D.box(xF-.03,xF+.014,.6,.92,-.52,.52,DARK);D.box(xF-.08,xF+.04,.3,.5,-hw+.04,hw-.04,TRIM);D.box(xF+.04,xF+.052,.34,.48,-.26,.26,PLATE);D.box(xB-.04,xB+.06,.3,.48,-hw+.04,hw-.04,TRIM);
  D.box(xF-1.9,xF-1.55,2.4,2.46,-.8,.8,H('#dfe3e8'));D.box(xF-1.88,xF-1.57,2.46,2.6,-.78,-.08,RED);D.box(xF-1.88,xF-1.57,2.46,2.6,.08,.78,RED);D.box(xB+.1,xB+.3,2.4,2.52,-.7,.7,RED);
  D.box(xB-.012,xB+.02,.6,2.2,-.02,.02,TRIM);D.box(xB-.014,xB+.02,1.45,2.05,-.8,-.12,gc(1.5));D.box(xB-.014,xB+.02,1.45,2.05,.12,.8,gc(1.5));
  return{paint:P,detail:D,brake:K,L,W,H:2.6};}

const cache={},gc2={};
function make(kind){if(cache[kind])return cache[kind];const v=kind==='fire'?fire():kind==='amb'?amb():kind==='police'?police():kind==='truck'?truck():car(SPEC[kind]||SPEC.sedan);return cache[kind]=v;}
/* 달리는 차용: 앞이 +z가 되게 (x,y,z) -> (-z,y,x) */
function toGeo(b){const n=b.p.length/3,p=new Float32Array(n*3),nn=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=-b.p[i*3+2];p[i*3+1]=b.p[i*3+1];p[i*3+2]=b.p[i*3];nn[i*3]=-b.n[i*3+2];nn[i*3+1]=b.n[i*3+1];nn[i*3+2]=b.n[i*3];}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(nn,3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(b.c),3));g.computeBoundingSphere();return g;}
function geos(kind){if(gc2[kind])return gc2[kind];const v=make(kind);return gc2[kind]={paint:toGeo(v.paint),detail:toGeo(v.detail),brake:toGeo(v.brake),L:v.L,W:v.W,H:v.H,tris:(v.paint.p.length+v.detail.p.length+v.brake.p.length)/9};}
/* 서 있는 꾸밈 차를 건물 묶음에 넣는다. color는 선형 0~255 [r,g,b](차체 칠) */
function put(G,kind,x,y,z,yaw,color){const v=make(kind),cs=Math.cos(yaw),sn=Math.sin(yaw);
  for(const[b,paint]of[[v.paint,true],[v.detail,false],[v.brake,false]]){const n=b.p.length/3;for(let i=0;i<n;i+=3){const k=[];for(let j=0;j<3;j++){const q=(i+j)*3,lx=b.p[q],ly=b.p[q+1],lz=b.p[q+2],nx=b.n[q],nz=b.n[q+2],c=paint?[b.c[q]*color[0],b.c[q+1]*color[1],b.c[q+2]*color[2]]:[b.c[q]*255,b.c[q+1]*255,b.c[q+2]*255];
        k.push(G.v(x+lx*cs+lz*sn,y+ly,z-lx*sn+lz*cs,nx*cs+nz*sn,b.n[q+1],-nx*sn+nz*cs,0,0,c));}G.i.push(k[0],k[1],k[2]);}}}
/* 41판: 버스 모형(js/bus.js)이 같은 틀(B)과 색을 쓴다 */
return{make,geos,put,B,toGeo,hex:H,PAL:{TIRE,DARK,TRIM,CHROME,LAMP,AMBER,PLATE,RED,G0,G1},kinds:['sedan','sedan2','suv','van','truck','ev','police']};
})();
