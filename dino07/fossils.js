'use strict';
// Anatomical teaching models. World axes: snout, up, left.
function fossilBones(kind){
 const rods=[];
 const add=(a,b,r,tone=0)=>rods.push({a,b,r,tone});
 const chain=(pts,r,tone=0)=>pts.slice(1).forEach((p,i)=>add(pts[i],p,Array.isArray(r)?r[i]:r,tone));
 const spine=x=>3.18+.26*Math.cos(x*.87)+Math.min(0,x+1)*.33;
 if(kind==='body'){
  for(let i=0;i<48;i++){
   const x=-6+i*.2,y=spine(x),r=Math.min(.165,.022+(x+6)*.032);
   add([x,y,0],[x+.185,spine(x+.185),0],r);
   add([x,y,0],[x-.085,y+r*2.1,0],r*.32);
   if(x<-.8)add([x,y,0],[x-.055,y-r*2.5,0],r*.27);
  }
  for(const s of [-1,1]){
   for(let j=0;j<13;j++){
    const x=-.32+j*.218,y=spine(x),a=.52+.48*Math.sin(.2+j*.24);
    const pts=Array.from({length:11},(_,k)=>[x-.44*k/10,y-1.68*a*(1-Math.cos(k*.265))*.5,s*.79*a*Math.sin(k*.265)]);
    chain(pts,.042);
   }
   // Pelvis, femur, tibia, metatarsals and three weight-bearing toes.
   const hip=[-.55,3,.43*s],knee=[.16+s*.36,1.93,.54*s],heel=[-.66+s*.63,.84,.51*s],ankle=[-.41+s*.61,.19,.53*s];
   chain([[-1.25,3.34,.27*s],hip,[.08,3.28,.29*s]],[.19,.16]);
   chain([hip,[.02,1.98,.22*s],[-.2,1.92,.17*s]],[.084,.11]);
   add(hip,[-1.18,2.08,.24*s],.083);
   chain([hip,knee,heel,ankle],[.19,.141,.094]);
   add(knee.map((v,i)=>i===2?v+.17*s:v),heel,.04);
   for(const p of [hip,knee,heel,ankle])add(p,p,p===knee?.22:.15);
   for(let d=-1;d<=1;d++){
    const [x,,z]=ankle;
    chain([ankle,[x+.25,.11,z+d*.14],[x+.48,.105,z+d*.23],[x+.69-.08*Math.abs(d),.04,z+d*.31]],[.076,.059,.038],1);
   }
   const shoulder=[2.02,2.53,.51*s],wrist=[2.16,1.99,.65*s];
   chain([[.88,3.11,.62*s],shoulder,[1.86,2.16,.68*s],wrist],[.1,.09,.067]);
   for(let d=0;d<2;d++)chain([wrist,[2.32,1.95,.66*s+d*.09],[2.36,1.8+d*.07,.64*s]],[.047,.026],1);
  }
  chain([[3.33,spine(3.33),0],[3.66,3.19,0],[3.89,3.44,0]],[.17,.18]);
 }
 if(kind==='leg'){
  const pts=[[0,3,0],[.34,2.8,0],[.15,2.25,.08],[.06,1.5,.09],[.12,.68,0],[.29,.32,0]];
  chain(pts,[.24,.19,.16,.17,.23]);
  for(let s of [-1,1]){
   add([.32,2.82,0],[.4,2.78,s*.2],.19);
   add([.22,.34,0],[.27,.32,s*.17],.2);
  }
  add([.04,2.05,.12],[-.04,1.68,.13],.09);
 }
 if(kind==='tooth'){
  for(let i=0;i<27;i++){
   const t=i/27,x=.94*t*t;
   add([x,3-2.8*t,0],[.94*((i+1)/27)**2,3-2.8*(i+1)/27,0],.035+.37*(1-t**1.6),i<7?0:1);
   if(i>6)add([x-.39*(1-t**1.6),3-2.8*t,0],[x-.425*(1-t**1.6),2.95-2.8*t,0],.03,0);
  }
 }
 if(kind==='body'||kind==='skull'){
  for(const s of [-1,1]){
   const p=(x,y,z)=>[x,y,z*s];
   const rear=p(3.78,3.64,.41),brow=p(4.14,3.8,.38),bridge=p(4.54,3.61,.3);
   const tip=p(5.34,3.38,.18),nose=p(5.37,3.16,.16),cheek=p(4.22,3.1,.37),joint=p(3.81,3,.43);
   chain([joint,rear,brow,bridge,tip,nose,cheek,joint],[.108,.17,.11,.103,.108,.085,.086]);
   chain([brow,p(4.05,3.3,.405),cheek],[.069,.083]);
   add(bridge,cheek,.072);add(bridge,p(4.8,3.11,.27),.053);
   add(rear,cheek,.06);add(p(4.92,3.5,.245),p(5.12,3.14,.218),.071);
   chain([joint,p(4.04,2.84,.38),p(4.67,2.71,.29),p(5.29,2.62,.11)],[.115,.087,.069]);
   add(joint,p(4.67,2.71,.29),.057);
   for(let j=0;j<12;j++){
    let x=4.3+.088*j,z=.36-j*.016,y=3.11+(x-4.3)*.043;
    const tooth=(h,d)=>chain([p(x,h,z),p(x-.005,h+d*.061,z),p(x-.033,h+d*(.106+.034*Math.sin(j)),z-.01)],[.034,.017],1);
    tooth(y,-1);tooth(2.8-(x-4.3)*.14,1);
   }
   for(const [x,y,z] of [rear,brow,bridge,tip,nose,joint,p(5.29,2.62,.11)])add([x,y,z],[x,y,0],.081);
  }
 }
 return rods;
}
let activeCase;
function openCase(kind='body'){
 const items={body:['全身骨格',[0,2,0],12],skull:['頭の骨',[4.55,3.22,0],3.4],leg:['太ももの骨',[.15,1.6,0],6.7],tooth:['歯',[.32,1.65,0],6.6]};
 const [title,center,span]=items[kind];
 const state=activeCase={yaw:-.26,pitch:.09,zoom:1,running:!data.settings.reduce&&!matchMedia('(prefers-reduced-motion: reduce)').matches};
 const bones=fossilBones(kind);
 screen('case',header('ブラックビューティー')+`<div class="case-tools">${Object.entries(items).map(([k,[name]])=>'<button aria-pressed="'+(kind===k)+'" data-part="'+k+'">'+name+'</button>').join('')}</div>
 <div class="case-stage"><canvas tabindex="0" aria-label="${title}。指で回転、矢印キーでも操作できます"></canvas>
 <small>復元イメージ ・ 実物のスキャンではありません</small><output></output></div>
 <div class="case-tools"><button data-action="museum">‹ 博物館</button><button data-spin="left" aria-label="左回転">↶</button><button data-spin="auto"></button><button data-spin="right" aria-label="右回転">↷</button><button data-spin="minus" aria-label="縮小">−</button><button data-spin="plus" aria-label="拡大">＋</button><button data-spin="reset">もどす</button></div>`);
 const canvas=$('.case-stage canvas'),ctx=canvas.getContext('2d'),auto=$('[data-spin="auto"]');
 const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
 const readout=$('.case-stage output');
 let last=0,dirty=true,drag;
 function draw(t){
  if(activeCase!==state||!canvas.isConnected)return;
  requestAnimationFrame(draw);
  if(document.hidden||t-last<33)return;
  const w=Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio)),h=Math.round(canvas.clientHeight*Math.min(2,devicePixelRatio));
  if(!w||!h)return;
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;dirty=true}
  if(!state.running&&!dirty)return;
  if(state.running)state.yaw+=Math.min(60,t-last)*.00032;
  last=t;dirty=false;
  const scale=Math.min(.92*w/span,h/(kind==='body'?5.1:span*.54))*state.zoom;
  const c=Math.cos(state.yaw),s=Math.sin(state.yaw),u=Math.cos(state.pitch),v=Math.sin(state.pitch);
  function project(point){
   const [x,y,z]=point.map((a,i)=>a-center[i]),d=x*s+z*c,depth=d*u+y*v,k=scale/(1-depth/(span*1.9));
   return [w*.5+(x*c-z*s)*k,h*.51-(y*u-d*v)*k,depth,k];
  }
  ctx.clearRect(0,0,w,h);
  ctx.lineCap='round';
  const rods=bones.map(({a,b,r,tone})=>{let A=project(a),B=project(b);return {A,B,r,tone,z:(A[2]+B[2])/2}}).sort((a,b)=>a.z-b.z);
  for(const {A,B,r,tone,z} of rods){
   const radius=Math.max(.7,(A[3]+B[3])*r/2);
   const light=clamp(1+z/span*.75,.55,1.3);
   const line=(dy,size,l)=>{
    ctx.strokeStyle='hsl('+(tone?39:30)+' '+(tone?35:16)+'% '+Math.min(92,l*light)+'%)';
    ctx.lineWidth=radius*size;ctx.beginPath();ctx.moveTo(A[0],A[1]+dy*radius);ctx.lineTo(B[0]+.01,B[1]+dy*radius);ctx.stroke();
   };
   line(0,2.12,9);line(-.09,1.8,tone?57:28);line(-.34,1.13,tone?79:48);line(-.62,.42,tone?91:70);
  }
  readout.textContent=Math.round((state.yaw*180/Math.PI%360+360)%360)%360+'°';
  auto.textContent=state.running?'回転をとめる':'自動回転';
 }
 function adjust(x,y=0){state.running=false;state.yaw+=x;state.pitch=clamp(state.pitch+y,-1.2,1.2);dirty=true}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e;adjust(0)};
 canvas.onpointermove=e=>{if(drag?.pointerId===e.pointerId){adjust((e.clientX-drag.clientX)*6.28/canvas.clientWidth,(e.clientY-drag.clientY)*.009);drag=e}};
 canvas.onlostpointercapture=()=>drag=null;
 canvas.onkeydown=e=>{const a={ArrowRight:[.15],ArrowLeft:[-.15],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[e.key];if(a){e.preventDefault();adjust(...a)}};
 for(const b of app.querySelectorAll('[data-part]'))b.onclick=()=>openCase(b.dataset.part);
 for(const b of app.querySelectorAll('[data-spin]'))b.onclick=()=>{
  const cmd=b.dataset.spin;
  if(cmd==='auto')state.running=!state.running;
  else if(cmd==='reset')Object.assign(state,{yaw:0,pitch:0,zoom:1,running:false});
  else if(cmd==='left'||cmd==='right')adjust(cmd==='left'?-.4:.4);
  else state.zoom=clamp(state.zoom*(cmd==='plus'?1.25:.8),.6,3.5);
  dirty=true;
 };
 requestAnimationFrame(draw);
}
