/* 검증용 카메라(개발자용, 33판). 화면에는 단추가 없다.
   주소 끝에 ?cam=이름 을 붙이면 그 자리에서 시작한다. 예: index.html?cam=civic_front
   ?cam=x,z,yaw,pitch,dist,view 처럼 숫자로도 쓸 수 있다(view 0 뒤에서, 1 내 눈으로, 2 하늘에서).
   콘솔에서는 DevCam.list() 로 이름을 보고 DevCam.go('gate') 로 옮긴다. 비교 지점의 뜻은 docs/v33-verification.md 에 있다. */
window.DevCam=(function(){
const P={gate:[28,-62,3.14,.2,8,0],road5:[40,70,3.6,.22,10,0],south_road:[-60,116,1.57,.2,10,0],junction_se:[26,128,.5,.3,14,0],junction_big:[4,208,.9,.3,16,0],
  bigroad:[-230,226,-1.75,.22,12,0],park_steps:[-24,236,3.3,.25,10,0],park_road:[60,250,2.2,.25,12,0],apt_road:[100,-190,0,.22,10,0],bus_stop:[-126,212,1.2,.2,9,0],air_civic:[-80,200,0,.9,0,2]};
/* 건물 세 방향: 앞, 왼쪽 비스듬히, 오른쪽 비스듬히 */
function lm(k,side){const f=window.Landmarks&&Landmarks.fronts[k];if(!f)return null;const d=Math.max(20,f.L*.45),o=side*f.L*.42,x=f.x+f.nx*d+f.ux*o,z=f.z+f.nz*d+f.uz*o,tx=f.x-f.nx*4,tz=f.z-f.nz*4;return[x,z,Math.atan2(x-tx,z-tz),.14,13,0];}
function get(n){if(P[n])return P[n];const m=/^(civic|fire|post|police)_(front|left|right)$/.exec(n);if(m)return lm(m[1],m[2]==='front'?0:m[2]==='left'?-1:1);const a=String(n).split(',').map(Number);return a.length>=2&&!a.some(isNaN)?a:null;}
function go(n){const a=get(n),E=window.Explore;if(!a||!E)return false;E.go(a[0],a[1]);E.setView(a[5]||0);if(a[2]!==undefined)E.C.yaw=a[2];if(a[3]!==undefined)E.C.pitch=a[3];if(a[4])E.C.dist=E.C.d=a[4];return true;}
const list=()=>Object.keys(P).concat(['civic','fire','post','police'].flatMap(k=>['front','left','right'].map(s=>k+'_'+s)));
try{const q=new URLSearchParams(location.search).get('cam');if(q){const t=setInterval(()=>{if(window.Explore){clearInterval(t);setTimeout(()=>go(q),400);}},300);}}catch(e){}
return{P,get,go,list};
})();
