/* 45판: 학교 정문 앞 파크릭스의 마당과 계단.
   선생님이 주신 모형 사진과 로드뷰 화면(눈으로만 보고 저장소에 넣지 않음), 말씀("중간에 동과 동을 이은 건물 아래에 계단이 있어. 학생들이 주로 거기로 등교해서")을 보고 만들었다.
     - 두 동을 잇는 유리 건물 밑의 마당, 뒤쪽 가운데의 넓은 계단(안마당으로), 양옆으로 내려가는 계단 → 참 → 계단 → 건물 밑 기둥 사이 바닥 → 앞길
     - 앞벽(밝은 돌판과 검은 벽돌 띠), 화단, 검은 세로살 난간, 유리 상자, 풀 지붕을 얹은 짙은 덩어리
     - 정문 앞 세 동의 벽(밝은 돌벽에 구멍처럼 뚫린 창, 짙은 띠, 그 위 흰 격자)
   자리와 치수는 data/overrides/apartments.json 의 bridges[0].plaza 에 있고, 사진을 보고 어림한 값이다.
   걸을 수 있는 자리의 높이는 at(x,z), 기둥으로 띄운 자리의 천장 높이는 ceil(x,z), 카메라가 뚫지 말아야 할 덩어리의 윗면은 top(x,z) 이 돌려준다 */
(function(){
const GP=window.GatePlaza={};let F=[],PIL=[],BOX=[],Q=null,bb=null;
/* 계단: x(또는 z) 쪽으로 n 단. a 에서 b 로 가며 높이가 y0 에서 y1 로 바뀐다. 마지막 단은 다음 바닥과 같은 높이 */
const stair=(ax,x0,x1,z0,z1,n,y0,y1)=>F.push({ax,x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:Math.min(z0,z1),z1:Math.max(z0,z1),a:ax==='x'?x0:z0,b:ax==='x'?x1:z1,n,y0,y1});
const flat=(x0,x1,z0,z1,y,k)=>F.push({x0,x1,z0,z1,y,k});
GP.init=(q,wall)=>{Q=q;const w=q.west,e=q.east,b=q.back,[X0,X1]=q.x,[Z0,Z1]=q.z,Y=q.y,U=q.upper_y;
  /* 마당과 뒤 계단, 안마당으로 이어지는 윗판 */
  flat(X0,X1,Z0,Z1,Y,'court');const zb=Z0-b.steps*b.run;stair('z',b.x[0],b.x[1],Z0,zb,b.steps,Y,U);
  flat(b.x[0],b.x[1],q.glass[1],zb,U,'upper');flat(b.top_x[0],b.top_x[1],b.to_z,q.glass[1],U,'upper');
  /* 양옆 계단 */
  for(const s of[w,e]){const y1=Y-s.up*(Y-s.floor_y)/(s.up+s.low),[a,c,d,f,g]=s.xs;      /* a 마당 끝, c 참 시작, d 참 끝, f 아래 바닥 시작, g 바닥 끝 */
    stair('x',a,c,s.z[0],s.z[1],s.up,Y,y1);flat(Math.min(c,d),Math.max(c,d),s.z[0],s.z[1],y1,'land');stair('x',d,f,s.z[0],s.z[1],s.low,y1,s.floor_y);
    flat(Math.min(f,g),Math.max(f,g),s.floor_z,s.z[1],s.floor_y,'floor');flat(Math.min(...s.open),Math.max(...s.open),s.z[1],q.path_z,s.floor_y,'floor');s.y1=y1;
    PIL.push({x0:Math.min(s.pil[0],s.pil[1]),x1:Math.max(s.pil[0],s.pil[1]),z0:s.floor_z,z1:s.face_z,y:s.floor_y+s.ceil,far:g,s});}
  /* 화단의 흙과 풀 지붕: 걸을 수는 없고(둘레가 막혀 있다) 나무와 관목이 그 높이에 선다 */
  for(const p of[w.planter,e.planter])flat(p[0]+.2,p[2]-.2,p[1]+.2,p[3]-.2,p[4]-.12,'soil');for(const p of q.beds||[])flat(p[0]+.16,p[2]-.16,p[1]+.16,p[3]-.16,p[4]-.1,'soil');flat(q.mass[0],q.mass[2],q.mass[1],q.mass[3],Y+q.mass_h-.08,'soil');
  BOX=[[...q.glass,q.glass_top],[...q.mass,Y+q.mass_h]];if(q.annex)BOX.push([...q.annex.box,q.annex.top]);
  bb=[1e9,1e9,-1e9,-1e9];for(const f of F){bb[0]=Math.min(bb[0],f.x0);bb[1]=Math.min(bb[1],f.z0);bb[2]=Math.max(bb[2],f.x1);bb[3]=Math.max(bb[3],f.z1);}
  /* 막는 선: 앞 난간, 계단 옆 난간, 벽, 유리 상자, 짙은 덩어리, 기둥 */
  const rect=(x0,z0,x1,z1)=>{wall(x0,z0,x1,z0);wall(x1,z0,x1,z1);wall(x1,z1,x0,z1);wall(x0,z1,x0,z0);};
  wall(X0,Z1,X1,Z1);
  for(const s of[w,e]){const o=s.open,far=s.xs[4],near=Math.abs(o[0]-far)<Math.abs(o[1]-far)?o[1]:o[0];wall(s.xs[0],s.z[1],near,s.z[1]);wall(s.xs[0],s.z[1],s.xs[0],Z1);
    wall(far,s.floor_z,s.xs[0],s.floor_z);wall(far,s.floor_z,far,s.face_z);
    for(const c of s.cols)rect(c[0]-.2,s.face_z-.75,c[0]+.2,s.face_z-.35);
    const p=s.planter;rect(p[0],p[1],p[2],p[3]);}
  rect(q.glass[0],q.glass[1],q.glass[2],q.glass[3]);rect(q.mass[0],q.mass[1],q.mass[2],q.mass[3]);
  for(const p of q.beds||[])rect(p[0]+.3,p[1]+.3,p[2]-.3,p[3]-.3);if(q.annex)rect(...q.annex.box);
  return GP;};
const step=(f,v)=>{const t=(v-f.a)/(f.b-f.a);return Math.min(f.n,Math.floor(t*f.n)+1);};
/* 걸을 수 있는 자리의 높이. 그 밖은 undefined */
GP.at=(x,z)=>{if(!bb||x<bb[0]||x>bb[2]||z<bb[1]||z>bb[3])return undefined;let y;for(const f of F){if(x<f.x0||x>f.x1||z<f.z0||z>f.z1)continue;const v=f.ax?f.y0+(f.y1-f.y0)*step(f,f.ax==='x'?x:z)/f.n:f.y;if(y===undefined||v>y)y=v;}return y;};
/* 건물 밑을 기둥으로 띄운 자리: 건물 안으로 치지 않는다 */
GP.open=(x,z)=>{for(const p of PIL)if(x>p.x0-.9&&x<p.x1+.9&&Math.abs(x-p.far)>.4&&(x-p.far)*(p.x0+p.x1-2*p.far)>0&&z>p.z0+.4&&z<p.z1+1)return true;return false;};
GP.ceil=(x,z)=>{for(const p of PIL)if(x>p.x0&&x<p.x1&&z>p.z0&&z<p.z1+.3)return p.y;return undefined;};
/* 마당·계단·기둥 밑 자리인가(산울타리 따위를 놓지 않는다) */
GP.on=(x,z,m=.6)=>!!bb&&x>bb[0]-m&&x<bb[2]+m&&z>bb[1]-m&&z<bb[3]+m&&(GP.at(x,z)!==undefined||GP.open(x,z)||GP.at(x-m,z)!==undefined||GP.at(x+m,z)!==undefined||GP.at(x,z-m)!==undefined||GP.at(x,z+m)!==undefined||GP.top(x,z)!==undefined);
GP.top=(x,z)=>{for(const b of BOX)if(x>b[0]-.2&&x<b[2]+.2&&z>b[1]-.2&&z<b[3]+.2)return b[4];return undefined;};

/* ---------- 그리기 ---------- */
GP.textures=(tex)=>({
  /* 밝은 돌판 벽: 이음 줄만 옅게 */
  stW:()=>tex(256,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let j=0;j<4;j++)for(let i=0;i<4;i++){const v=236+Math.floor(19*(((i*7+j*13)*37)%11)/11);g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(i*64,j*64,64,64);}
    for(let k=0;k<900;k++){const x=(k*73.31)%256,y=(k*41.77)%256;g.fillStyle=k%2?'rgba(0,0,0,.05)':'rgba(255,255,255,.12)';g.fillRect(x,y,2,2);}g.fillStyle='rgba(0,0,0,.2)';for(let i=0;i<4;i++){g.fillRect(i*64,0,1.5,h);g.fillRect(0,i*64,w,1.5);}}),
  /* 검은 벽돌: 가로로 긴 벽돌 */
  bkW:()=>tex(256,256,(g,w,h)=>{g.fillStyle='#8a8a8a';g.fillRect(0,0,w,h);for(let j=0;j<16;j++)for(let i=-1;i<4;i++){const v=205+((i*31+j*17+99)%50);g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(i*64+(j%2)*32+1,j*16+1,62,14);}}),
  /* 바닥 돌: 잔 알갱이와 옅은 줄눈 */
  tlF:()=>tex(256,256,(g,w,h)=>{g.fillStyle='#ececec';g.fillRect(0,0,w,h);for(let k=0;k<5200;k++){const x=(k*73.317)%256,y=(k*k*.0173+k*41.77)%256,v=188+((k*29)%67);g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(x,y,2,2);}g.fillStyle='rgba(0,0,0,.16)';for(let i=0;i<4;i++){g.fillRect(i*64,0,1.5,h);g.fillRect(0,i*64,w,1.5);}})});
GP.draw=(o)=>{const{Geo,pour,C,lam,T,tex,plain,glassTex,ground,Gfx,scene}=o,q=Q,TX=GP.textures(tex),mW=lam(TX.stW()),mB=lam(TX.bkW()),mF=lam(TX.tlF()),
    gW=new Geo(),gB=new Geo(),gF=new Geo(),gP=new Geo(),gG=new Geo();for(const g of[gW,gB,gF,gP,gG])g.base=0;
  const ST=C('#cbccca'),ST2=C('#b5b6b4'),DK=C('#4b4e52'),DK2=C('#35383c'),BK=C('#54565a'),FL=C('#b7b6b2'),FL2=C('#c1c0bb'),RS=C('#8b8a87'),RL=C('#25272a'),CP=C('#e3e1da'),SO=C('#6b5038');
  /* 네모 판. 위를 보는 것과 옆을 보는 것 */
  const top=(g,x0,x1,z0,z1,y,col,s=.5)=>{const k=g.v(x0,y,z0,0,1,0,x0*s,z0*s,col);g.v(x1,y,z0,0,1,0,x1*s,z0*s,col);g.v(x1,y,z1,0,1,0,x1*s,z1*s,col);g.v(x0,y,z1,0,1,0,x0*s,z1*s,col);g.i.push(k,k+2,k+1,k,k+3,k+2);};
  const down=(g,x0,x1,z0,z1,y,col)=>{const k=g.v(x0,y,z0,0,-1,0,0,0,col);g.v(x1,y,z0,0,-1,0,0,0,col);g.v(x1,y,z1,0,-1,0,0,0,col);g.v(x0,y,z1,0,-1,0,0,0,col);g.i.push(k,k+1,k+2,k,k+2,k+3);};
  /* face 's' 남쪽(찻길 쪽)을 보는 벽 z, 'n' 북, 'e' 동, 'w' 서 */
  const side=(g,f,p,a,b,y0,y1,col,s=.4)=>{if(y1-y0<.005||b-a<.005)return;const v0=y0*s,v1=y1*s;if(f==='s')g.wall(a,p,b,p,y0,y1,0,1,a*s,b*s,v0,v1,col);else if(f==='n')g.wall(b,p,a,p,y0,y1,0,-1,b*s,a*s,v0,v1,col);else if(f==='e')g.wall(p,b,p,a,y0,y1,1,0,b*s,a*s,v0,v1,col);else g.wall(p,a,p,b,y0,y1,-1,0,a*s,b*s,v0,v1,col);};
  const box=(g,x0,x1,z0,z1,y0,y1,col,cap,s)=>{side(g,'s',z1,x0,x1,y0,y1,col,s);side(g,'n',z0,x0,x1,y0,y1,col,s);side(g,'e',x1,z0,z1,y0,y1,col,s);side(g,'w',x0,z0,z1,y0,y1,col,s);if(cap!==null)top(g,x0,x1,z0,z1,y1,cap||col,s);};
  const gy=(x,z)=>ground(x,z),lowG=2.2;
  /* 바닥과 계단 */
  for(const f of F){if(f.k==='soil')continue;if(!f.ax){top(gF,f.x0,f.x1,f.z0,f.z1,f.y+(f.k==='floor'?.03:f.k==='upper'?.02:0),f.k==='court'?FL2:FL);continue;}
    for(let i=0;i<f.n;i++){const a=f.a+(f.b-f.a)*i/f.n,b=f.a+(f.b-f.a)*(i+1)/f.n,y=f.y0+(f.y1-f.y0)*(i+1)/f.n,yp=f.y0+(f.y1-f.y0)*i/f.n;
      if(f.ax==='z'){top(gF,f.x0,f.x1,Math.min(a,b),Math.max(a,b),y,FL);side(gF,y>yp?'s':'n',a,f.x0,f.x1,Math.min(y,yp),Math.max(y,yp),RS);/* 단 끝의 어두운 미끄럼 막이 줄 */top(gP,f.x0+.1,f.x1-.1,a-.1,a-.04,y+.006,DK);}
      else{top(gF,Math.min(a,b),Math.max(a,b),f.z0,f.z1,y,FL);side(gF,(f.b>f.a)===(y<yp)?'e':'w',a,f.z0,f.z1,Math.min(y,yp),Math.max(y,yp),RS);const e=b-(b>a?1:-1)*.07;top(gP,Math.min(b,e),Math.max(b,e),f.z0+.1,f.z1-.1,y+.006,DK);
        /* 계단의 앞 옆면 */side(gW,'s',f.z1,Math.min(a,b),Math.max(a,b),lowG,y,ST);}}}
  const[X0,X1]=q.x,[Z0,Z1]=q.z,Y=q.y;
  /* 마당 앞벽: 밝은 돌판 바탕, 검은 벽돌 세로 띠, 루버 달린 검은 벽돌 판. 위에는 얇은 돌 덮개 */
  side(gW,'s',Z1,X0,X1,lowG,Y,ST);box(gP,X0-.05,X1+.05,Z1-.34,Z1+.06,Y,Y+.1,CP);
  for(const[a,b,y0,y1]of q.stripes)side(gB,'s',Z1+.03,a,b,Math.max(lowG,y0),Math.min(Y,y1),BK,.55);
  {const[a,b,y0,y1]=q.louver;side(gP,'s',Z1+.05,a-.07,b+.07,y0-.07,y1+.07,ST2);for(let y=y0;y<y1-.02;y+=.13)side(gP,'s',Z1+.07,a,b,y,y+.085,DK);side(gP,'s',Z1+.06,a,b,y0,y1,DK2);}
  for(const[s,sg]of[[q.west,-1],[q.east,1]]){const p=s.planter,zf=s.z[1],far=s.xs[4],xs=s.xs;
    /* 마당 옆면(앞벽과 계단 사이)과 참의 앞면 */
    side(gW,sg<0?'w':'e',sg<0?X0:X1,zf,Z1,lowG,Y,ST);side(gW,'s',zf,Math.min(xs[1],xs[2]),Math.max(xs[1],xs[2]),lowG,s.y1,ST);
    {const m=(xs[1]+xs[2])/2;side(gB,'s',zf+.03,m-.7,m+.1,lowG,s.y1,BK,.55);}
    /* 화단: 흰 벽돌 옆면, 흙 */
    box(gW,p[0],p[2],p[1],p[3],lowG,p[4],ST,null);for(const[a,b,c,d]of[[p[0],p[2],p[3]-.2,p[3]],[p[0],p[2],p[1],p[1]+.2],[p[0],p[0]+.2,p[1],p[3]],[p[2]-.2,p[2],p[1],p[3]]])top(gP,a,b,c,d,p[4]+.005,CP);top(gP,p[0]+.2,p[2]-.2,p[1]+.2,p[3]-.2,p[4]-.12,SO);
    {const c=sg<0?p[0]:p[2];side(gB,'s',p[3]+.02,sg<0?c:c-1.1,sg<0?c+1.1:c,lowG,p[4],BK,.55);}
    /* 바닥판의 앞 옆면 */
    side(gW,'s',zf,Math.min(s.xs[3],far),Math.max(s.xs[3],far),lowG,s.floor_y,ST2);
    /* 기둥으로 띄운 자리: 뒷벽, 끝벽, 천장, 기둥, 현관문 */
    const P=PIL.find(o=>o.s===s),yc=P.y,yb=s.floor_y-.5;side(gW,'s',P.z0,P.x0,P.x1,yb,yc-.75,C('#6a6c6f'));/* 천장 바로 밑은 늘 그늘이라 햇빛을 받지 않게 면의 방향을 아래로 적는다(그림자 가장자리가 톱니처럼 새지 않는다) */{const y0=yc-.75,c=C('#6a6c6f'),k=gW.v(P.x0,y0,P.z0,0,-1,0,P.x0*.4,y0*.4,c);gW.v(P.x1,y0,P.z0,0,-1,0,P.x1*.4,y0*.4,c);gW.v(P.x1,yc,P.z0,0,-1,0,P.x1*.4,yc*.4,c);gW.v(P.x0,yc,P.z0,0,-1,0,P.x0*.4,yc*.4,c);gW.i.push(k,k+1,k+2,k,k+2,k+3);}side(gW,sg<0?'e':'w',far,P.z0,P.z1,yb,yc,C('#77797c'));down(gP,P.x0,P.x1,P.z0,P.z1,yc,C('#a9aaa8'));
    for(const c of s.cols){const w=c[1]||.62;box(gW,c[0]-w/2,c[0]+w/2,s.face_z-.98,s.face_z-.08,yb,yc,c[2]?C('#66686b'):C('#727477'),null);}
    /* 천장의 등(밝은 네모) */
    for(let x=P.x0+1.6;x<P.x1-.6;x+=2.6)down(gP,x-.5,x+.5,(P.z0+P.z1)/2-.12,(P.z0+P.z1)/2+.12,yc-.02,C('#fff6dc'));
    {const[a,b]=s.door;side(gP,'s',P.z0+.05,a-.12,b+.12,s.floor_y,s.floor_y+2.72,C('#2b2e32'));side(gG,'s',P.z0+.08,a,b,s.floor_y+.05,s.floor_y+2.6,[120,150,170],.62);for(const x of[(a+b)/2])side(gP,'s',P.z0+.1,x-.04,x+.04,s.floor_y,s.floor_y+2.6,C('#c9ccce'));side(gP,'s',P.z0+.11,(a+b)/2-.28,(a+b)/2-.24,s.floor_y+.8,s.floor_y+1.4,C('#e4e6e8'));side(gP,'s',P.z0+.11,(a+b)/2+.24,(a+b)/2+.28,s.floor_y+.8,s.floor_y+1.4,C('#e4e6e8'));}}
  /* 두 화단 사이 앞쪽의 낮은 화단과 하얀 기계 상자(로드뷰에서 본 것) */
  for(const p of q.beds||[]){box(gW,p[0],p[2],p[1],p[3],lowG,p[4],ST,null);for(const[a,b,c,d]of[[p[0],p[2],p[3]-.16,p[3]],[p[0],p[2],p[1],p[1]+.16],[p[0],p[0]+.16,p[1],p[3]],[p[2]-.16,p[2],p[1],p[3]]])top(gP,a,b,c,d,p[4]+.005,CP);top(gP,p[0]+.16,p[2]-.16,p[1]+.16,p[3]-.16,p[4]-.1,SO);}
  if(q.unit){const[x,z]=q.unit,y=gy(x,z);box(gP,x-.45,x+.45,z-.3,z+.3,y,y+.95,C('#d9d8d2'),C('#c4c3bd'));side(gP,'s',z+.31,x-.36,x+.36,y+.1,y+.85,C('#bdbcb6'));}
  /* 유리 상자(다리 밑까지) */
  {const[x0,z0,x1,z1]=q.glass,t=q.glass_top,c=[92,116,142],s=1/1.55;side(gG,'s',z1,x0,x1,lowG,t,c,s);side(gG,'e',x1,z0,z1,lowG,t,c,s);side(gG,'n',z0,x0,x1,lowG,t,c,s);side(gG,'w',x0,z0,z1,lowG,t,c,s);
    for(const[x,z]of[[x0+.06,z1],[x1,z1],[x1,z0],[x0+.06,z0]])box(gP,x-.09,x+.09,z-.09,z+.09,lowG,t,DK2,null);box(gP,x0,x1+.06,z0-.06,z1+.06,t-.5,t,DK2,null);/* 윗면은 다리 바닥과 맞닿아 보이지 않는다(그리면 겹쳐 깜박인다) */}
  /* 짙은 덩어리와 풀 지붕 */
  {const[x0,z0,x1,z1]=q.mass,t=Y+q.mass_h;box(gW,x0,x1,z0,z1,lowG,t,C('#5d6064'),null);for(const[a,b,c,d]of[[x0,x1,z1-.3,z1],[x0,x1,z0,z0+.3],[x0,x0+.3,z0,z1],[x1-.3,x1,z0,z1]])top(gP,a,b,c,d,t+.004,DK);top(gP,x0+.3,x1-.3,z0+.3,z1-.3,t-.08,C('#7f8f45'));
    side(gP,'s',z1+.02,x0,x1,t-.62,t-.56,C('#8b8e91'));}
  /* 오른쪽 동 앞의 낮은 덩어리(모형 사진: 큰 네모 구멍이 뚫린 돌 틀과 그 위의 풀 지붕) */
  if(q.annex){const[x0,z0,x1,z1]=q.annex.box,t=q.annex.top,n=q.annex.holes||3,w=(x1-x0)/n;box(gW,x0,x1,z0,z1,lowG,t,ST2,null);for(let i=0;i<n;i++){side(gP,'s',z1+.03,x0+w*i+.55,x0+w*(i+1)-.55,q.annex.y0+.1,t-.75,DK2);for(let k=1;k<3;k++){const x=x0+w*i+.55+(w-1.1)*k/3;side(gP,'s',z1+.05,x-.03,x+.03,q.annex.y0+.1,t-.75,C('#7d8186'));}}
    for(const[a,b,c,d]of[[x0,x1,z1-.3,z1],[x0,x1,z0,z0+.1],[x0,x0+.3,z0,z1],[x1-.3,x1,z0,z1]])top(gP,a,b,c,d,t+.004,CP);top(gP,x0+.3,x1-.3,z0+.1,z1-.3,t-.06,C('#7f8f45'));}
  /* 검은 세로살 난간. pts 는 [x,z,y] 가 이어지는 선(두 점 사이는 곧게 기운다) */
  const rail=(pts,h=1.08)=>{for(let i=0;i+1<pts.length;i++){const[a,b,y0]=pts[i],[c,d,y1]=pts[i+1],l=Math.hypot(c-a,d-b);if(l<.05)continue;const ux=(c-a)/l,uz=(d-b)/l,nx=-uz,nz=ux,n=Math.max(1,Math.round(l/1.5)),at=t=>[a+ux*t,b+uz*t,y0+(y1-y0)*t/l];
      const bar=(t0,t1,o0,o1,w)=>{const p=at(t0),r=at(t1);for(const s of[1,-1]){const k=gP.v(p[0]+nx*w*s,p[2]+o0,p[1]+nz*w*s,nx*s,0,nz*s,0,0,RL);gP.v(r[0]+nx*w*s,r[2]+o0,r[1]+nz*w*s,nx*s,0,nz*s,0,0,RL);gP.v(r[0]+nx*w*s,r[2]+o1,r[1]+nz*w*s,nx*s,0,nz*s,0,0,RL);gP.v(p[0]+nx*w*s,p[2]+o1,p[1]+nz*w*s,nx*s,0,nz*s,0,0,RL);if(s>0)gP.i.push(k,k+1,k+2,k,k+2,k+3);else gP.i.push(k,k+2,k+1,k,k+3,k+2);}
        const k=gP.v(p[0]+nx*w,p[2]+o1,p[1]+nz*w,0,1,0,0,0,RL);gP.v(r[0]+nx*w,r[2]+o1,r[1]+nz*w,0,1,0,0,0,RL);gP.v(r[0]-nx*w,r[2]+o1,r[1]-nz*w,0,1,0,0,0,RL);gP.v(p[0]-nx*w,p[2]+o1,p[1]-nz*w,0,1,0,0,0,RL);gP.i.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2);};
      bar(0,l,h-.06,h,.028);bar(0,l,.12,.17,.02);
      const yaw=-Math.atan2(uz,ux);for(let k=0;k<=n;k++){const p=at(l*k/n);gP.box(p[0],p[2]-.02,p[1],.06,h+.02,.06,RL,yaw);}
      const m=Math.max(1,Math.round(l/.15));for(let k=1;k<m;k++){const p=at(l*k/m),ex=ux*.011,ez=uz*.011;for(const s of[1,-1])gP.wall(p[0]-ex*s,p[1]-ez*s,p[0]+ex*s,p[1]+ez*s,p[2]+.17,p[2]+h-.06,nx*s,nz*s,0,1,0,1,RL);}
      /* 먼 모습: 살 다섯 개를 굵은 하나로 */
      const m5=Math.max(1,Math.round(l/.75));for(let k=0;k<m5;k++){const p=at(l*(k+.5)/m5);gP.swap(p[0]-ux*.055,p[1]-uz*.055,p[0]+ux*.055,p[1]+uz*.055,p[2]+.17,p[2]+h-.06,nx,nz,RL);}}};
  if(q.annex){const[x0,z0,x1,z1]=q.annex.box,t=q.annex.top;rail([[x0+.12,z0,t],[x0+.12,z1-.12,t],[x1-.12,z1-.12,t],[x1-.12,z0,t]],.95);}
  {const zr=Z1-.14;rail([[X0,zr,Y+.1],[X1,zr,Y+.1]]);
    for(const s of[q.west,q.east]){const z=s.z[1]-.08,[a,c,d,f]=s.xs,o=s.open,far=s.xs[4],near=Math.abs(o[0]-far)<Math.abs(o[1]-far)?o[1]:o[0];rail([[a,zr,Y],[a,z,Y],[c,z,s.y1],[d,z,s.y1],[f,z,s.floor_y],[near,z,s.floor_y]]);
      /* 안쪽 손잡이(뒷벽 쪽 계단) */const z2=s.z[0]+.3;for(const[u,v,yu,yv]of[[a,c,Y,s.y1],[d,f,s.y1,s.floor_y]]){const l=Math.abs(v-u);gP.box(u,yu,z2,.05,.92,.05,RL);gP.box(v,yv,z2,.05,.92,.05,RL);const k=gP.v(u,yu+.92,z2-.03,0,1,0,0,0,RL);gP.v(v,yv+.92,z2-.03,0,1,0,0,0,RL);gP.v(v,yv+.92,z2+.03,0,1,0,0,0,RL);gP.v(u,yu+.92,z2+.03,0,1,0,0,0,RL);gP.v(u,yu+.86,z2+.03,0,0,1,0,0,RL);gP.v(v,yv+.86,z2+.03,0,0,1,0,0,RL);gP.i.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2,k+3,k+2,k+5,k+3,k+5,k+4,k+3,k+5,k+2,k+3,k+4,k+5);}}
    /* 뒤 계단 양옆의 손잡이 */const b=q.back,zb=Z0-b.steps*b.run;for(const x of[b.x[0]+.22,b.x[1]-.22])rail([[x,Z0,Y],[x,zb,q.upper_y]],.95);}
  pour(gW,mW,true,true,true);pour(gB,mB,true,false,true);pour(gF,mF,true,false,true);pour(gP,plain,true,true,true);
  const mg=gG.mesh(Gfx?Gfx.glassy(lam(glassTex)):lam(glassTex),true);if(mg){mg.castShadow=mg.receiveShadow=true;scene.add(mg);}
};

/* ---------- 정문 앞 세 동의 벽 ----------
   a = {P: 민무늬 묶음, W: 그림 벽을 붙이는 함수, g, e: 벽들, h, C, y0}. 높이는 건물 바닥에서 잰 값(m).
   아래부터: 돌벽(기둥으로 띄운 자리는 비움) → 창 없는 돌벽 한 층 → 구멍처럼 뚫린 창 다섯 층 → 짙은 띠 한 층 → 흰 격자 */
GP.apt=(a)=>{const{P,g,C,h,edges,o}=a,q=Q.facade,F3=q.pilotis_m,B1=q.blank_m,B2=q.band_m,fh=2.9,B3=B2+fh,st=C(q.stone),sd=C(q.stone_dark),bd=C(q.band),wt=C(q.white),SW=g('stW');
  const W=(m,e,t0,t1,y0,y1,col)=>{if(y1-y0<.05||t1-t0<1e-4)return;const X=t=>e[0]+(e[2]-e[0])*t,Z=t=>e[1]+(e[3]-e[1])*t,L=e[4],s=.4;if(m==='stW'||m==='plain')(m==='plain'?P:SW).wall(X(t0),Z(t0),X(t1),Z(t1),y0,y1,e[5],e[6],L*t0*s,L*t1*s,y0*s,y1*s,col);
    else{const u=Math.max(1,Math.round(L/4.2));g(m).wall(X(t0),Z(t0),X(t1),Z(t1),y0,y1,e[5],e[6],u*t0/4,u*t1/4,(y0-B1)/fh/4,(y1-B1)/fh/4,col);}};
  for(const e of edges){const win=e[4]>8.8,L=e[4],dark=o.dark&&e[5]*o.dark[0]+e[6]*o.dark[1]>.9,sc=dark?sd:st;
    /* 기둥으로 띄운 자리는 벽을 비운다(남쪽 벽에서 x 범위 o.gap) */
    let t0=2,t1=2;if(o.gap&&e[6]>.9&&L>10){const f=x=>(x-e[0])/(e[2]-e[0]);t0=Math.max(0,Math.min(f(o.gap[0]),f(o.gap[1])));t1=Math.min(1,Math.max(f(o.gap[0]),f(o.gap[1])));}
    let u0=2,u1=2;if(o.gapE&&e[5]*o.gapE[0]>.9){const f=z=>(z-e[1])/(e[3]-e[1]);u0=Math.max(0,Math.min(f(o.gapE[1]),f(o.gapE[2])));u1=Math.min(1,Math.max(f(o.gapE[1]),f(o.gapE[2])));}
    const c0=t0<2?t0:u0,c1=t0<2?t1:u1;for(const[a0,a1]of c0<2?[[0,c0],[c1,1]]:[[0,1]]){W('stW',e,a0,a1,0,F3,sc);
      /* 아래층: 세로로 긴 짙은 창 */if(win&&e[6]>.9&&(a1-a0)*L>5){const n=Math.floor((a1-a0)*L/2.7);for(let k=0;k<n;k++){const c=a0+(a1-a0)*(k+.5)/n,w=.62/L,X=t=>e[0]+(e[2]-e[0])*t+e[5]*.05,Z=t=>e[1]+(e[3]-e[1])*t+e[6]*.05;g('plainO1').wall(X(c-w),Z(c-w),X(c+w),Z(c+w),.35,F3-.35,e[5],e[6],0,1,0,1,C('#3b4046'));}}}
    W('stW',e,0,1,F3,B1,sc);
    if(win&&!dark){W('aptP',e,0,1,B1,B2,sc);W('aptP',e,0,1,B2,B3,bd);W('aptGrid',e,0,1,B3,h,wt);}else{W('stW',e,0,1,B1,B2,sc);W('stW',e,0,1,B2,B3,bd);W('stW',e,0,1,B3,h,wt);
      /* 좁은 벽의 창 한 줄 */if(L>5&&!dark)for(let y=B1+.75;y<h-1.2;y+=fh){const w=.75/L,X=t=>e[0]+(e[2]-e[0])*t+e[5]*.05,Z=t=>e[1]+(e[3]-e[1])*t+e[6]*.05;if(y>B2-.5&&y<B3)continue;g('plainO1').wall(X(.5-w),Z(.5-w),X(.5+w),Z(.5+w),y,y+1.5,e[5],e[6],0,1,0,1,C('#4b5660'));}}
    /* 띠 위아래의 얇은 돌림 */
    for(const y of[B2,B3]){const X=t=>e[0]+(e[2]-e[0])*t+e[5]*.06,Z=t=>e[1]+(e[3]-e[1])*t+e[6]*.06;g('plainO1').wall(X(0),Z(0),X(1),Z(1),y-.09,y+.09,e[5],e[6],0,1,0,1,C('#8e8d89'));}}
  /* 띄운 자리의 둘레: 벽 아랫단의 짙은 줄 */
};
})();
