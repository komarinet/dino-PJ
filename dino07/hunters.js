'use strict';
const hunters=[0,1,3,25,6,16,19,20,22,23,26,24,27];
function canLead(id){
 return hunters.includes(id)&&(id===0||data.dex.includes(id));
}
function selectedLead(){
 const id=journal().lead;
 return canLead(id)?id:0;
}
function chooseLead(id){
 if(!canLead(id))return;
 journal().lead=id;
 if(data.session)data.session.lead=id;
 save();
}
function growth(id){
 const lv=level(id);
 return lv<4?0:lv<7?1:lv<10?2:3;
}
function ageName(id){return ['赤ちゃん','幼体','成体','究極'][growth(id)]}
function leadButton(){
 const id=selectedLead();
 return '<button class="pick-lead" data-action="hunters"><span>'+creatures[id].name+'　Lv.'+level(id)+'</span><strong>主役をえらぶ　›</strong></button>';
}
function unlockTip(id){
 if(blackForm(id))return "化石を "+blackForm(id).count+"こ 集めよう";
 return {16:'ステージ3から まれに出会えるよ',19:'ひみつの谷を クリアしよう',20:'ステージ3から 雨の日に探そう'}[id]||'ステージ '+creatures[id].unlock+' を クリアしよう';
}
function hunterRoom(id=selectedLead()){
 cancelAnimationFrame(previewTick);
 if(!hunters.includes(id))return;
 const own=canLead(id), c=creatures[id];
 const cards=hunters.map(n=>`<button data-hunter="${n}" aria-pressed="${id===n}" class="${canLead(n)?'':'undiscovered'}">
 ${pic(n)}<span>${canLead(n)?creatures[n].name:'🔒 '+(creatures[n].unlock?'ステージ '+creatures[n].unlock:'レア')}</span>
 ${n===selectedLead()?'<i>主役</i>':''}</button>`).join('');
 screen('hunters',header('主役をえらぶ')+`<div class="roster">
 <section class="habitat ${own?'':'undiscovered'}">
 <h2>${own?c.name:'まだ 出会っていないよ'}</h2>
 <div class="specimen">${own?hunterCanvas(id):pic(id)}</div>
 <div class="pick-info">${own?'<span>Lv.'+level(id)+'　'+ageName(id)+'</span><button class="gold" data-select="'+id+'">'+(id===selectedLead()?'この子で つづける':'この子に 決定！')+'</button>':'<b>'+unlockTip(id)+'</b>'}</div>
 </section><div class="hunter-list">${cards}</div></div>
 <div class="room-foot">主役は 肉食恐竜から えらぼう。相棒は 図鑑で かえられるよ。<button data-action="dex">図鑑へ</button></div>`);
 if(own)previewHunter(id);
 const list=$('.hunter-list'),tile=$('[data-hunter="'+id+'"]');
 if(tile.offsetTop+tile.offsetHeight>list.offsetTop+list.clientHeight)list.scrollTop=tile.offsetTop-list.offsetTop;
}

function showGrowth(id){
 $('.battle').insertAdjacentHTML('beforeend','<b class="grew">'+creatures[id].name+'　'+ageName(id)+' に成長！</b>');
}

const forms={1:1,3:3,6:6,20:6,22:3,23:1,24:6,25:25,26:25};
let previewTick=0;
function hunterCanvas(id){
 return '<canvas class="skin'+id+' size'+growth(id)+'" width="640" height="360" role="img" aria-label="'+creatures[id].name+'"></canvas>';
}
function hunterSheet(id,action){
 const form=forms[id];
 if(!form)return spriteImage(['baby','juvenile','adult','adult'][growth(id)],action);
 const key='hunter-'+form;
 if(!spriteCache.has(key)){
  const img=new Image();
  img.src='assets/motion/'+key+'.webp';
  spriteCache.set(key,img);
 }
 return spriteCache.get(key);
}
function hunterSprite(s){
 const id=s.lead??0;
 for(const a of ['walk','bite','special'])hunterSheet(id,a);
 return '<div class="player sprite predator" data-hunter-id="'+id+'">'+hunterCanvas(id)+'</div>';
}
// Bounding boxes include a shared ground line for each pose.
const frames={
 25:[[9,0,835,217],[900,0,835,217],[9,222,835,219],[900,222,835,219],
     [9,443,835,236],[900,431,835,248],[9,688,835,195],[900,684,835,199]],
 1:[[0,0,622,309],[628,0,625,309],[0,316,622,305],[628,316,625,305],
    [0,632,622,302],[628,624,625,310],[0,961,622,253],[628,961,625,265]],
 3:[[0,8,622,285],[628,8,625,285],[0,322,622,285],[628,322,625,285],
    [0,639,622,293],[628,630,625,305],[0,977,622,227],[628,977,625,235]],
 6:[[40,0,773,239],[933,0,773,239],[40,240,773,234],[933,241,773,234],
    [40,475,773,233],[933,451,773,254],[40,710,773,177],[933,698,773,189]]
};
const sequences={
 walk:[0,1,2,3],bite:[4,6,6,7,7,4,4,4],special:[6,5,5,6,7,7,5,4],
 hurt:[5,6,6,6,4,4,4,4],victory:[4,5,5,5,5,5,4,4],idle:[4]
};
function drawHunter(canvas,id,action,elapsed,duration,fast=false){
 const form=forms[id];
 const seq=sequences[action]||sequences.idle;
 const walking=action==='walk',rex=!form;
 const strip=action==='victory'?'special':['bite','special'].includes(action)?action:'walk';
 const img=hunterSheet(id,strip);
 if(!img.complete||!img.naturalWidth)return;
 const step=walking?Math.floor(elapsed/((fast?60:96)*(rex?1:1.65)))%(rex?8:4):
  Math.min(7,Math.floor(elapsed*8/(duration||850)));
 const index=rex?(action==='idle'||action==='hurt'?0:step):seq[step%seq.length];
 const key=img.src+'#'+index;
 if(canvas.frameKey===key)return;
 canvas.frameKey=key;
 const ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,640,360);
 if(rex){
  const w=img.naturalWidth/8;
  ctx.drawImage(img,w*index,0,w,img.naturalHeight,0,0,640,360);
 }else{
  const [x,y,w,h]=frames[form][index],ratio=636/w;
  // The sail and raised snout share a few scanlines with the next pose.
  ctx.save();
  if(form===25&&index===5){
   ctx.beginPath();ctx.rect(0,0,640,360);ctx.rect(0,354-h*ratio,459,14);ctx.clip('evenodd');
  }
  if(form===6){
   ctx.beginPath();ctx.rect(2,354-h*ratio,636,h*ratio);
   if(index===3)ctx.rect(430,354-21,206,22);
   if(index===5)ctx.rect(0,354-h*ratio,440,23);
   if(index===7)ctx.rect(385,354-h*ratio,255,10);
   ctx.clip('evenodd');
  }
  ctx.drawImage(img,x,y,w,h,2,354-h*ratio,636,h*ratio);
  ctx.restore();
 }
}
function previewHunter(id){
 const canvas=$('.specimen canvas'),start=performance.now();
 function play(t){
  if(!canvas.isConnected)return;
  const time=(t-start)%4400;
  const action=data.settings.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches?'idle':
   time<1350?'walk':time<1900?'idle':time<2750?'bite':time<3200?'idle':time<4050?'victory':'idle';
  drawHunter(canvas,id,action,time-(action==='bite'?1900:action==='victory'?3200:0),850);
  if(!canvas.frameKey||action!=='idle'||(!data.settings.reduce&&!matchMedia('(prefers-reduced-motion: reduce)').matches))previewTick=requestAnimationFrame(play);
 }
 play(start);
}

let shoreSheet;
function drawShore(time){
 const units=document.getElementsByClassName('garunera');
 if(!units.length)return;
 if(!shoreSheet){
  shoreSheet=new Image();
  shoreSheet.src='assets/motion/garunera.webp';
 }
 if(!shoreSheet.naturalWidth)return;
 const poses=[[0,0,623,506],[631,0,623,542],[0,631,580,620],[550,713,704,462]];
 for(const canvas of units){
  const enemy=canvas.closest('.enemy');
  const phase=canvas.closest('.battle')?.dataset.phase;
  const elapsed=time-animationStart;
  let frame=0;
  if(!data.settings.reduce&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   if(enemy?.classList.contains('striking')||enemy?.closest('.wounded'))frame=elapsed<190?2:3;
   else if(enemy?.classList.contains('hit'))frame=elapsed<320?1:2;
   else if(enemy&&phase==='travel')frame=Math.floor(elapsed/170)%2;
   else if(enemy||canvas.closest('.dex-art'))frame=[0,0,1,0,0,2,2,0][Math.floor(time/390)%8];
  }
  if(frame===canvas.pose)continue;
  canvas.pose=frame;
  const [x,y,w,h]=poses[frame],ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,720,620);
  ctx.save();
  if(frame===2){ctx.beginPath();ctx.rect(0,0,720,620);ctx.rect(575,258,145,170);ctx.clip('evenodd')}
  ctx.drawImage(shoreSheet,x,y,w,h,710-w,620-h,w,h);ctx.restore();
 }
}
