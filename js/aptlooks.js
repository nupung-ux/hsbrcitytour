/* 아파트 동의 겉모습을 벽마다 정해 주는 그리기 (46판)
   선생님이 주신 하늘 사진·배치도·입체 항공 사진을 눈으로만 보고, 어느 벽의 어느 범위에 무슨 색 띠가 있는지를 숫자로 옮겨 적었다(사진은 저장소에 넣지 않음).
   자료는 data/overrides/buildings.json 의 opts.al 에 있다. 값의 뜻:
     w 벽 색 · sd 옆 벽(창 없는 벽) 색 · b [높이, 색] 아래층 돌벽 · r 옥상 색 · pc 난간 벽 색 · ph 난간 벽 높이 · m [앞 그림벽, 뒤 그림벽]
     low [[x0,z0,x1,z1], 높이] 선의 한쪽(왼쪽)만 층수가 낮은 동 · hut [[x,z,너비,깊이,높이,각도]] 옥상 기계실 · arch [x0,z0,x1,z1,너비,높이] 휜 덮개 지붕
     sol [[x0,z0,x1,z1,너비]] 옥상 태양광 판 줄 · slat [[x0,z0,x1,z1,개수,길이]] 지붕 끝의 세로 살
     E [[벽 가운데 x, z, 갈래, [덧붙이는 것들]]] 갈래 0 창 없는 옆면, 1 앞(큰 창), 2 뒤(작은 창)
   덧붙이는 것 (s 는 벽을 따라 서쪽 끝 0 ~ 동쪽 끝 1. 남북으로 선 벽은 북쪽 끝 0 ~ 남쪽 끝 1):
     ['p', s0, s1, y0, y1, 색, 그림벽|0, 내민 정도]  색 판
     ['f', [s…], 너비, 내민 정도, y0, y1, 색]  세로 기둥
     ['h', s0, s1, [y…], 높이, 내민 정도, 색]  가로 줄
     ['n', 번호, s, 아래 y, 글자 크기, 색(, 벽에서 나온 거리)]  동 번호 */
'use strict';
window.AptLooks=(()=>{
const FH=2.9;
/* s(서→동, 북→남)와 벽의 처음~끝 비율 사이의 방향 */
const fwd=e=>{const dx=e[2]-e[0],dz=e[3]-e[1];return Math.abs(dx)<Math.abs(dz)*.3?dz>0:dx>0;};
function draw(A){const{b,g,C,edges,P}=A,o=b.o.al,h=b.h,w=C(o.w||'#f2f2f0'),sd=C(o.sd||o.w||'#f2f2f0'),B=o.b||[0,'#a3a09a'],bh=B[0],bc=C(B[1]),MT=o.m||['aptF','aptB'],low=o.low;
  const side=(x,z)=>low?(low[0][2]-low[0][0])*(z-low[0][1])-(low[0][3]-low[0][1])*(x-low[0][0]):-1,hAt=(x,z)=>side(x,z)>0?low[1]:h;
  const X=(e,t)=>e[0]+(e[2]-e[0])*t,Z=(e,t)=>e[1]+(e[3]-e[1])*t;
  /* 층수가 바뀌는 선에서 벽을 둘로 나눈다 */
  const parts=(e,t0,t1)=>{if(!low)return[[t0,t1,h]];const a=side(e[0],e[1]),c=side(e[2],e[3]);if(a*c>=0||Math.abs(a)<.3||Math.abs(c)<.3)return[[t0,t1,hAt(X(e,(t0+t1)/2),Z(e,(t0+t1)/2))]];
    const t=a/(a-c);return[[t0,Math.min(t1,t)],[Math.max(t0,t),t1]].filter(q=>q[1]-q[0]>1e-3).map(q=>[q[0],q[1],hAt(X(e,(q[0]+q[1])/2),Z(e,(q[0]+q[1])/2))]);};
  const wall=(e,t0,t1,y0,y1,m,col,off)=>{const u=Math.max(1,Math.round(e[4]/4.2)),q=m?g(m):off?g('plainO'+(off<.07?1:off<.12?2:off<.16?3:4)):P;
    for(const[a,c,H]of parts(e,t0,t1)){const y2=Math.min(y1,H);if(y2-y0<.05)continue;const fx=e[5]*(off||0),fz=e[6]*(off||0);
      if(m)q.wall(X(e,a)+fx,Z(e,a)+fz,X(e,c)+fx,Z(e,c)+fz,y0,y2,e[5],e[6],u*a/4,u*c/4,y0/FH/4,y2/FH/4,col);else q.wall(X(e,a)+fx,Z(e,a)+fz,X(e,c)+fx,Z(e,c)+fz,y0,y2,e[5],e[6],0,1,0,1,col);}};
  const q4=(a,y,ny,col)=>{const k=P.v(a[0],y,a[1],0,ny,0,0,0,col);P.v(a[2],y,a[3],0,ny,0,0,0,col);P.v(a[4],y,a[5],0,ny,0,0,0,col);P.v(a[6],y,a[7],0,ny,0,0,0,col);P.i.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2);};
  /* 벽에서 튀어나온 덩어리: 앞면, 양옆, 위아래 */
  const slab=(e,t0,t1,y0,y1,d,cf,nf)=>{const H=hAt(X(e,(t0+t1)/2),Z(e,(t0+t1)/2));y1=Math.min(y1,H+.4);if(y1-y0<.05)return;const cs=cf.map(v=>v*.8),dx=(e[2]-e[0])/e[4],dz=(e[3]-e[1])/e[4],ax=X(e,t0),az=Z(e,t0),bx=X(e,t1),bz=Z(e,t1),fx=e[5]*d,fz=e[6]*d;
    if(!nf)P.wall(ax+fx,az+fz,bx+fx,bz+fz,y0,y1,e[5],e[6],0,1,0,1,cf);P.wall(ax,az,ax+fx,az+fz,y0,y1,-dx,-dz,0,1,0,1,cs);P.wall(bx+fx,bz+fz,bx,bz,y0,y1,dx,dz,0,1,0,1,cs);
    const Q=[ax,az,bx,bz,bx+fx,bz+fz,ax+fx,az+fz];q4(Q,y1,1,cf);q4(Q,y0,-1,cs);};
  const spec=new Map();for(const q of o.E||[]){let be=null,bd=36;for(const e of edges){const d=((e[0]+e[2])/2-q[0])**2+((e[1]+e[3])/2-q[1])**2;if(d<bd){bd=d;be=e;}}if(be)spec.set(be,q);}
  let fr=null;
  for(const e of edges){const q=spec.get(e),L=e[4],k=q?q[2]:L>6&&!o.plain?(e[6]>-.35?1:2):0,F=fwd(e),T=(a,c)=>F?[a,c]:[1-c,1-a];
    if(k&&L>12&&(!fr||L>fr[4]))fr=e;
    /* 그림(창 무늬)이 든 판이 벽을 바짝 덮는 자리는 밑의 벽을 그리지 않는다: 몇 cm 사이로 겹친 두 면은 멀리서 번갈아 보여 깜박인다 */
    const cov=(q&&q[3]||[]).map((it,n)=>it[0]==='p'&&it[6]?[...T(it[1],it[2]),it[3],it[4],n]:0).filter(Boolean),base=(a0,c0,y0,y1,m,col,D,no)=>{let R=[[a0,c0,y0,y1]];
      for(const[a,c,u,v,n]of cov){if(n<=no)continue;const N=[];for(const r of R){const s0=Math.max(r[0],a),s1=Math.min(r[1],c),t0=Math.max(r[2],u),t1=Math.min(r[3],v);if(s1-s0<1e-4||t1-t0<.02){N.push(r);continue;}
        if(s0-r[0]>1e-4)N.push([r[0],s0,r[2],r[3]]);if(r[1]-s1>1e-4)N.push([s1,r[1],r[2],r[3]]);if(t0-r[2]>.02)N.push([s0,s1,r[2],t0]);if(r[3]-t1>.02)N.push([s0,s1,t1,r[3]]);}R=N;}
      for(const r of R)wall(e,r[0],r[1],r[2],r[3],m,col,D);},top=h+(low?60:0);
    if(k){const m=MT[k-1];if(bh)base(0,1,0,bh,m,bc,0,-1);base(0,1,bh,top,m,w,0,-1);}
    else{if(bh)base(0,1,0,bh,0,bc,0,-1);base(0,1,bh,top,0,sd,0,-1);}
    let ino=-1;for(const it of q&&q[3]||[]){const t=it[0];ino++;
      if(t==='p'){let u0=it[1],u1=it[2];/* 튀어나온 면의 끝이 세로 기둥 옆면과 거의 같은 자리면 기둥 속으로 넣는다(겹쳐 깜박이지 않게) */
        let D=it[7]||.05;const big=D>.3;if(big)for(const f of q[3])if(f[0]==='f'){const w=f[2]/2/L;for(const v of f[1]){if(v+w<u0-.15/L||v-w>u1+.15/L)continue;if(Math.abs(f[3]-D)<.09)D=f[3]+.1;
          const in0=Math.abs(u0-v+w)*L<.14,in1=Math.abs(u1-v-w)*L<.14,x0=Math.abs(u0-v-w)*L<.14,x1=Math.abs(u1-v+w)*L<.14;
          if(f[3]>D){if(in0||x0)u0=v;if(in1||x1)u1=v;}else{if(in0)u0=v-w-.15/L;if(in1)u1=v+w+.15/L;if(x0)u0=v;if(x1)u1=v;}}}
        const[a,c]=T(u0,u1);if(big)slab(e,a+.03/L,c-.03/L,it[3],it[4],D,C(it[5]),!!it[6]);if(it[6])base(a,c,it[3],it[4],it[6],C(it[5]),D,ino);else if(D<=.3)wall(e,a,c,it[3],it[4],0,C(it[5]),D);}
      else if(t==='f'){const c=C(it[6]),r=it[2]/2/L;for(const s of it[1]){const[a,d]=T(Math.max(0,s-r),Math.min(1,s+r));slab(e,a,d,it[4],it[5],it[3],c);}}
      else if(t==='h'){const c=C(it[6]),[a,d]=T(it[1],it[2]);for(const y of it[3])slab(e,a,d,y,y+it[4],it[5],c);}
      else if(t==='n'){const no=String(it[1]),s=it[4],l=s*no.length*.8,c0=F?it[2]:1-it[2],dg=g('digit'),col=C(it[5]||'#55585c'),of=it[6]||.14;
        for(let i=0;i<no.length;i++){const a=c0+(i*s*.8-l/2)/L,c=a+s*.8/L,d=+no[i];dg.wall(X(e,a)+e[5]*of,Z(e,a)+e[6]*of,X(e,c)+e[5]*of,Z(e,c)+e[6]*of,it[3],it[3]+s*1.25,e[5],e[6],(d+.08)/10,(d+.92)/10,0,1,col);}}}
    /* 옥상 난간 벽(바깥과 안쪽) */
    const ph=o.ph||1.1,pc=C(o.pc||'#e9e9e7'),ps=pc.map(v=>v*.86);for(const[a,c,H]of parts(e,0,1)){P.wall(X(e,a),Z(e,a),X(e,c),Z(e,c),H,H+ph,e[5],e[6],0,1,0,1,pc);P.wall(X(e,c)-e[5]*.25,Z(e,c)-e[6]*.25,X(e,a)-e[5]*.25,Z(e,a)-e[6]*.25,H,H+ph,-e[5],-e[6],0,1,0,1,ps);}}
  /* 옥상 바닥: 층수가 다르면 선을 따라 둘로 자르고, 높은 쪽의 드러난 벽을 세운다 */
  const rc=C(o.r||'#d5d7d7');
  if(!low)P.flat(b.g,h,rc);
  else{const p=b.g[0],n=p.length/2,clip=s=>{const r=[];for(let i=0;i<n;i++){const j=(i+1)%n,ax=p[i*2],az=p[i*2+1],bx=p[j*2],bz=p[j*2+1],a=side(ax,az)*s,c=side(bx,bz)*s;if(a>=0)r.push(ax,az);if(a*c<0){const t=a/(a-c);r.push(ax+(bx-ax)*t,az+(bz-az)*t);}}return r;};
    P.flat([clip(1)],low[1],rc);P.flat([clip(-1)],h,rc);
    const cr=[];for(let i=0;i<n;i++){const j=(i+1)%n,a=side(p[i*2],p[i*2+1]),c=side(p[j*2],p[j*2+1]);if(a*c<0){const t=a/(a-c);cr.push([p[i*2]+(p[j*2]-p[i*2])*t,p[i*2+1]+(p[j*2+1]-p[i*2+1])*t]);}}
    if(cr.length>1){const[a,c]=cr,l=Math.hypot(c[0]-a[0],c[1]-a[1])||1;let nx=(c[1]-a[1])/l,nz=-(c[0]-a[0])/l,mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;const s=side(mx+nx,mz+nz)>0?1:-1;nx*=s;nz*=s;const y0=Math.min(h,low[1]),y1=Math.max(h,low[1])+1.1,up=low[1]>h?-1:1;
      /* 낮은 쪽에서 보이는 벽 */const U=(c[0]-a[0])*nz*up-(c[1]-a[1])*nx*up;if(U>0)P.wall(a[0],a[1],c[0],c[1],y0,y1,nx*up,nz*up,0,1,0,1,w);else P.wall(c[0],c[1],a[0],a[1],y0,y1,nx*up,nz*up,0,1,0,1,w);}}
  /* 옥상 기계실 */
  for(const q of o.hut||[]){const y=hAt(q[0],q[1]),yaw=-(q[5]||0)*Math.PI/180;P.box(q[0],y,q[1],q[2],q[4],q[3],C(o.hc||o.w||'#f2f2f0'),yaw);P.box(q[0],y+q[4],q[1],q[2]+.3,.25,q[3]+.3,rc,yaw);P.box(q[0]+Math.cos(yaw)*q[2]*.2,y+q[4]+.25,q[1]-Math.sin(yaw)*q[2]*.2,1.5,.8,1.5,C('#a5aab0'),yaw);}
  /* 지붕 끝의 세로 살(난간 벽 대신 기둥이 늘어선 자리) */
  for(const q of o.slat||[]){const[x0,z0,x1,z1,n,dp]=q,dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz),yaw=-Math.atan2(dz,dx),y=hAt((x0+x1)/2,(z0+z1)/2),c=C('#e6e7e5');for(let i=0;i<n;i++){const t=(i+.5)/n;P.box(x0+dx*t,y+1.1,z0+dz*t,l/n*.45,.35,dp,c,yaw);}}
  /* 옥상 태양광 판: [x0,z0,x1,z1,너비] 선을 따라 6m 쯤씩 끊어 놓는다 */
  for(const q of o.sol||[]){const[x0,z0,x1,z1,dp]=q,dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz),n=Math.max(1,Math.round(l/6.4)),yaw=-Math.atan2(dz,dx),y=hAt((x0+x1)/2,(z0+z1)/2),c=C('#26364f'),e=C('#aeb6bd');for(let i=0;i<n;i++){const t=(i+.5)/n,X0=x0+dx*t,Z0=z0+dz*t;P.box(X0,y+1.15,Z0,l/n-.5,.18,dp,c,yaw);P.box(X0,y,Z0,l/n-1.6,1.15,.3,e,yaw);}}
  /* 휜(활 모양) 덮개 지붕과 그 밑의 짙은 유리 */
  if(o.arch){const[x0,z0,x1,z1,wd,ri]=o.arch,l=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/l,uz=(z1-z0)/l,vx=-uz,vz=ux,yaw=-Math.atan2(uz,ux),N=7,wh=C('#f0f1f0'),gl=C('#59636c'),y0=h+1.2;
    P.box((x0+x1)/2,h,(z0+z1)/2,l*.94,2.6,wd*.72,gl,yaw);for(let i=0;i<=8;i++){const t=i/8*l*.94-l*.47,cx=(x0+x1)/2+ux*t,cz=(z0+z1)/2+uz*t;P.box(cx,h,cz,.22,2.7,wd*.74,wh,yaw);}
    const pt=i=>{const a=i/N*Math.PI;return[-Math.cos(a)*wd/2,y0+Math.sin(a)*ri];};
    for(let i=0;i<N;i++){const[a,ya]=pt(i),[c,yc]=pt(i+1),am=(i+.5)/N*Math.PI,ny=Math.sin(am),nn=-Math.cos(am);for(const up of[1,-1]){const q=[[x0+vx*a,ya,z0+vz*a],[x1+vx*a,ya,z1+vz*a],[x1+vx*c,yc,z1+vz*c],[x0+vx*c,yc,z0+vz*c]],of=up>0?.16:0,k=P.p.length/3;for(const v of q)P.v(v[0],v[1]+of,v[2],vx*nn*up,ny*up,vz*nn*up,0,0,up>0?wh:wh.map(t=>t*.78));P.i.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2);}}}
  if(fr&&b.h>9){b.ent=null;}
  return true;}

/* 동의 뒤쪽에 붙은 승강기·계단 탑과 그 앞의 1층 현관 상자. 바닥 모양은 앞뒤로 긴 네모이고, 앞쪽 pd m 는 1층 현관, 나머지가 탑이다.
   opts: c 탑 색, t 지붕 색, f 앞 방향, pd 현관 깊이, pw 현관 너비, pc 현관 색, win 작은 창 줄 수, hut 꼭대기 작은 상자 */
function core(b,G,A){const o=b.o||{},F=A.frontFrame(b,G,A,o.f||[0,-1]);if(!F)return false;const C=A.C,L=F.L,Dp=F.Dp,H=b.h,pd=o.pd===undefined?3.6:o.pd,pw=Math.min(L,o.pw||5),c=C(o.c||'#7e838d'),pc=C(o.pc||'#dcdcd8'),dk=C('#33383e'),rf=C(o.t||'#d5d7d7');
  F.box(0,L,pd,Dp,0,H,c);F.box(-.12,L+.12,pd-.12,Dp,H,H+.3,rf);
  const n=o.win===undefined?1:o.win;for(let k=0;k<n;k++){const a=L*(k+1)/(n+1);for(let y=5.2;y<H-2;y+=FH){/* 작은 창: 짙은 테 한 장과 그 앞의 유리 한 장. 탑이 369채라 창틀을 상자로 만들면 세모가 29만 개 넘게 늘어난다 */F.quad('plainO2','S',a-.52,a+.52,pd-.05,y-.1,y+.85,dk);F.glass('S',a-.42,a+.42,pd-.08,y,y+.75,1.2,.75);}}
  if(o.cap)F.slab('S',L*.3,L*.7,pd,H-1.6,H-.5,.06,C(o.cap));
  if(pd>.5){const a=(L-pw)/2,z=a+pw;F.box(a,z,0,pd,0,3.9,pc);F.box(a-.15,z+.15,-.3,pd,3.9,4.1,rf);F.slab('S',a+.7,z-.7,0,.05,2.9,.04,dk);F.slab('S',a+.95,(a+z)/2-.1,0,.12,2.75,.07,C('#8fa3b0'));F.slab('S',(a+z)/2+.1,z-.95,0,.12,2.75,.07,C('#8fa3b0'));F.box(a+.3,z-.3,-1.5,0,3.1,3.28,C('#8d8f92'));}
  else F.slab('S',L*.3,L*.7,pd,.05,2.5,.06,dk);
  return true;}
/* 힐스테이트동탄 정문 남쪽의 흰 건물(유치원으로 봄): 길 쪽(서쪽) 면을 앞으로 본다. 북쪽 덩어리(주황 세로 판 둘), 가운데 높은 계단 탑, 남쪽 덩어리(네모난 발코니 구멍과 나뭇빛 창).
   옥상은 잔디밭과 흰 난간. 입체 항공 사진 1장을 눈으로 보고 지었고 창의 크기와 높이는 어림 */
function kinder(b,G,A){const o=b.o||{},F=A.frontFrame(b,G,A,o.front||[-1,0]);if(!F)return false;const C=A.C,L=F.L,Dp=F.Dp,H=b.h,wh=C('#eeeeeb'),gy=C('#cfd1d2'),or=C('#c4622c'),dk=C('#55616b'),gr=C('#5f8a3c'),wd=C('#c99a5c'),a1=L*.46,a2=L*.58;
  F.box(0,a1,0,Dp,0,H,gy);F.box(a1,a2,1.2,Dp-1,0,H+2.2,C('#b9bcbf'));F.box(a2,L,0,Dp-1,0,H-.4,wh);
  F.parapet(0,a1,0,Dp,H,1.1,wh,.3);F.parapet(a2,L,0,Dp-1,H-.4,1.1,wh,.3);F.box(.35,a1-.35,.35,Dp-.35,H,H+.12,gr);F.box(a2+.35,L-.35,Dp*.45,Dp-1.4,H-.4,H-.28,gr);F.box(a2+.35,L-.35,.35,Dp*.45,H-.4,H-.34,C('#b78d63'));F.box(a1+.2,a2-.2,1.4,Dp-1.2,H+2.2,H+2.32,gr);
  for(const[x,z]of[[.05,2.4],[6.2,8.4]])F.slab('S',x,z,0,2.2,H,.12,or);F.slab('S',2.4,6.2,0,H-1,H,.12,C('#e3dccb'));
  F.slab('S',2.6,6,0,3.9,5,.06,dk);F.slab('S',2.6,6,0,6.6,7.9,.06,dk);for(const x of[9.6,12.2]){F.slab('S',x,x+1.2,0,1.2,2.3,.06,dk);F.slab('S',x,x+1.2,0,5.4,6.2,.06,dk);}
  F.slab('S',a1+1,a2-1,1.2,5.6,H+.6,.06,wd);F.slab('S',a1+1.2,a2-1.2,1.2,1.4,3,.06,dk);
  /* 발코니 구멍: 짙은 안쪽과 흰 틀, 유리 난간 */
  F.slab('S',a2+.9,a2+7.2,0,4.6,7.9,.05,dk);for(const[x,z,y0,y1]of[[a2+.5,a2+7.6,4.2,4.6],[a2+.5,a2+7.6,7.9,8.3],[a2+.5,a2+.9,4.2,8.3],[a2+7.2,a2+7.6,4.2,8.3]])F.slab('S',x,z,0,y0,y1,.4,wh);F.slab('S',a2+.9,a2+7.2,0,4.6,5.6,.3,C('#a9b8c0'));
  F.slab('S',L-4.2,L-1.2,0,4.4,8.2,.06,wd);F.slab('S',L-3.9,L-1.5,0,5.6,6.9,.1,dk);for(const x of[a2+1.2,a2+4.4,L-4.4])F.slab('S',x,x+2,0,1.3,2.3,.06,dk);
  for(const[s,d]of[['N',Dp],['N2',Dp-1]])for(let k=0;k<3;k++){const q=s==='N'?[1.2+k*4.4,3.6]:[a2+1+k*4,3];F.glass('N',q[0],Math.min(s==='N'?a1-.5:L-.5,q[0]+q[1]),d,.3,2.9,1.2,2.5,[190,208,218]);F.slab('N',q[0],Math.min(s==='N'?a1-.5:L-.5,q[0]+q[1]),d,4.6,6.6,.05,dk);}
  for(const[s,d]of[['W',0],['E',L]])for(const x of[2.6,7.4]){F.win(s,x,x+2,d,1.1,2.5,dk,.06);F.win(s,x,x+2,d,4.6,6.2,dk,.06);}
  return true;}
/* 큰길가의 1층 가게 줄: 유리 가게 앞과 글자 없는 색 간판, 옥상은 회색 포장과 흰 난간(가게 이름은 적지 않는다) */
function shops(b,G,A){const o=b.o||{},F=A.frontFrame(b,G,A,o.front||[0,1]);if(!F)return false;const C=A.C,L=F.L,Dp=F.Dp,H=b.h,w=C(o.wall||'#c9c6bf'),dk=C('#3a3e43'),SG=['#46647f','#8c4a3c','#5d7350','#7b6f95','#b08a45','#566069'];
  F.box(0,L,0,Dp,0,H-.3,w);F.box(-.2,L+.2,-.9,Dp+.2,H-.3,H,C('#dedcd6'));F.parapet(-.2,L+.2,-.9,Dp+.2,H,.9,C('#d3d2cc'),.2);F.box(.1,L-.1,-.6,Dp-.1,H,H+.04,C('#aeb0ae'));
  const n=Math.max(1,Math.round(L/5)),u=L/n;for(let i=0;i<n;i++){const a=i*u,z=a+u;F.glass('S',a+.35,z-.35,0,.15,2.95,1.35,2.8,[196,212,220]);F.slab('S',a+.3,z-.3,0,3.1,3.95,.14,C(SG[(i*5+Math.round(L))%6]));F.slab('S',a-.05,a+.3,0,0,H-.3,.16,C('#b3aea5'));F.slab('S',a+u*.42,a+u*.42+1,0,.1,2.5,.05,dk);}
  F.slab('S',L-.3,L,0,0,H-.3,.16,C('#b3aea5'));return true;}
/* 뜰 아래 지하주차장의 넓은 들머리: 돌벽에 뚫린 어두운 입구들과 그 위의 풀밭·관목. opts: front 입구 쪽, wall 벽 색, open [[처음, 끝]…] 벽을 따라 입구가 뚫린 범위(0~1) */
function deck(b,G,A){const o=b.o||{},F=A.frontFrame(b,G,A,o.front||[0,1]);if(!F)return false;const C=A.C,L=F.L,Dp=F.Dp,H=b.h,w=C(o.wall||'#a3a5aa'),dk=C('#2b2e33'),ed=C(o.edge||'#d3d3cf'),top=3.1;
  let p=0;const op=(o.open||[[.06,.46],[.54,.94]]).map(q=>[q[0]*L,q[1]*L]);for(const[a,z]of op){if(a>p)F.box(p,a,0,Dp,0,H-.2,w);F.box(a,z,Math.min(3.2,Dp*.6),Dp,0,top,dk);F.box(a,z,0,Dp,top,H-.2,w);F.slab('S',a+.2,z-.2,0,top-.02,top+.34,.1,ed);for(let x=a+3.4;x<z-1.5;x+=3.4)F.box(x-.2,x+.2,1.2,1.7,0,top,C('#8d8f92'));p=z;}
  if(p<L)F.box(p,L,0,Dp,0,H-.2,w);F.box(-.15,L+.15,-.15,Dp+.15,H-.2,H,ed);F.box(.35,L-.35,.35,Dp-.35,H,H+.14,C('#6f9a45'));
  for(let x=1.2;x<L-1;x+=2.1)F.box(x,x+1.5,.7,1.6,H+.1,H+.85,C(x%4.2<2.1?'#4f7a3a':'#5b8743'));return true;}
return{draw,core,kinder,shops,deck};
})();
if(window.Landmarks){const ff=k=>(b,G,A)=>AptLooks[k](b,G,{...A,frontFrame:Landmarks.frontFrame});Landmarks.aptcore=ff('core');Landmarks.hskinder=ff('kinder');Landmarks.hsshops=ff('shops');Landmarks.hsdeck=ff('deck');}
