// Battle state lives in the existing session so a reload keeps damage.
function prepareFight(s,g){
 if(g.hp>0)return;
 g.maxHp=g.hp=(g.end-s.index)*2;
 g.rage=false;
}
function enemyMeter(g){
 return '<span class="hp"> '+(g.rage?'激怒 ':'')+'HP <meter min="0" max="'+g.maxHp+'" value="'+g.hp+'"></meter> <b>'+g.hp+'</b>/'+g.maxHp+'</span>';
}
function styleFight(s,g){
 const el=$('.battle');
 delete s.freezeUntil;
 if(s.stage.shore)el.classList.add('shore-fight');
 if(s.index===s.rival)el.classList.add('rival');
 if(!s.practice&&!s.encounters?.includes(s.index)){
  (s.encounters??=[]).push(s.index);
  record(g.ids[s.index-g.start]).seen++;
 }
 el.classList.toggle('giant',s.giant===s.index);
 battleMusic(s);
 el.classList.toggle('rage',!!g.rage);
 phaseArt(s,g);
 if(g.type==='boss'&&s.index===g.start)el.classList.add('arrival');
}
function impact(s,g,q){
 const el=$('.battle'), boss=g.type==='boss';
 const support=skillPower(s);
 const power=2+support+(s.combo>0&&s.combo%3===0?2:0)+(s.combo>0&&s.combo%5===0?3:0);
 if(!data.settings.reduce){
  s.freezeUntil=performance.now()+85;
  if(s.combo&&s.combo%5===0)el.insertAdjacentHTML('beforeend','<div aria-hidden="true" class="cutin">'+pic(s.lead||0)+'<strong>必殺！</strong></div>');
 }
 // Enraged bosses block one bonus point, never the base hit.
 const damage=g.rage&&power>2?power-1:power;
 const hit=Math.min(boss&&!g.rage&&g.end-s.index>1?g.hp-1:g.hp,damage);
 const base=power-support;
 const extra=Math.max(0,hit-(g.rage?Math.max(2,base-1):base));
 if(extra)assist(s,'attack','れんけい +'+extra);
 g.hp-=hit;
 $('.hp meter').value=g.hp;$('.hp b').textContent=g.hp;
 let label=power>=5?'必殺！ ':power>2?'コンボ！ ':'';
 if(boss&&g.hp&&g.hp<=g.maxHp/2&&!g.rage){
  g.rage=true;label='第2形態！ ガード！ ';el.classList.add('rage');phaseArt(s,g);audioCue('se','boss_roar');
 }
 if(!g.hp&&s.index+1<g.end){
  // A combo KO calls reinforcements. Never skip a multiplication.
  const next=s.index+1;
  const ids=g.ids.splice(next-g.start);
  s.groups.splice(s.groups.indexOf(g)+1,0,{start:next,end:g.end,type:'swarm',ids:ids.fill(3)});
  g.end=next;label='げきは！ 次は むれだ！ ';
 }
 if(!s.practice){
  const id=g.ids[s.index-g.start];
  const log=record(id);
  if(!g.hp||['double','triple'].includes(g.type))log.wins++;
  const before=growth(s.lead??0),prev=level(s.ally??0);
  s.startXP??=record(s.ally??0).xp;
  if(s.index===s.rival&&s.firstCorrect){
   label='宿敵に 勝った！ +10 XP ';
   s.rivalWon=true; record(s.ally??0).xp+=10;
  }
  const ally=record(s.ally??0);
  const gain=s.firstCorrect?2:1;
  ally.xp+=gain;
  const lead=s.lead??0;
  if(lead!==(s.ally??0)){
   record(lead).xp+=gain;
   (s.heroGains??={})[lead]=(s.heroGains[lead]||0)+gain;
  }
  if(growth(lead)>before)showGrowth(lead);
  if(s.combo&&s.combo%5===0&&[3,7,22].includes(s.ally)&&s.lives<3){
   s.lives++;assist(s,'heal','かいふく ♥ +1');audioCue('se','heal');
  }
  if(level(s.ally??0)>prev)assist(s,'level','Lv.'+level(s.ally??0)+' にアップ！');
  $('.hud-score small').textContent='COMBO '+s.combo+'　'+'♥'.repeat(s.lives);
 }
 el.classList.add('impact');
 if(!g.hp)el.classList.add('knockout');
 el.insertAdjacentHTML('beforeend','<div class="damage">'+label+'−'+hit+'</div>');
}

function journal(){return data.journal??={ally:0,entries:{}}}
function record(id){return journal().entries[id]??={xp:0,seen:0,wins:0,fav:false}}
function level(id){return Math.min(10,1+Math.floor(record(id).xp/20))}
function rank(id){return [14,15,16,17,19,20,21].includes(id)?3:id>=6?2:1}
function ability(id){
 id=blackForm(id)?.base??id;
 if([2,5].includes(id))return 'ミスを 1回 ガード';
 if([3,7].includes(id))return '5コンボごとに ♥ +1';
 if(id===25)return '4コンボごとに +3';
 if(id===6)return '雨の日は ダメージ +2';
 return id===1?'2コンボごとに +2':'3コンボごとに +2';
}
function skillPower(s){
 if(s.practice)return 0;
 const id=s.ally??0;
 const base=blackForm(id)?.base??id;
 if(base===25)return (s.combo&&s.combo%4===0?3:0)+(level(id)>=5&&s.combo>=2?1:0);
 const bonus=base===6?s.weather==='rain':[2,3,5,7].includes(base)?false:s.combo&&s.combo%(base===1?2:3)===0;
 return (bonus?2:0)+(level(id)>=5&&s.combo>=2?1:0);
}
function team(s){
 s.lead=selectedLead();
 const id=s.ally=journal().ally;
 s.startXP=record(id).xp;
 s.guard=!s.practice&&[2,5].includes(id);
 s.blessing=!s.practice&&data.fossils.length===18;
}
function loseHeart(s){
 if(s.guard){assist(s,'guard','ガード！');s.guard=false;return 'ガード！'}
 if(s.lives===1&&s.blessing){s.blessing=false;return '化石の力で ふっかつ！'}
 s.lives=Math.max(s.practice?1:0,s.lives-1);return '';
}
function allyArt(s){
 return s.ally&&s.ally!==s.lead?'<aside class="ally">'+pic(s.ally)+'<b>Lv.'+level(s.ally)+(s.guard?' 🛡':'')+'</b></aside>':'';
}
function collection(){
 const n=creatures.filter(c=>data.dex.includes(c.id)).length;
 return '<div class="collection"><button class="lab-btn" data-action="lab">大きさくらべ</button><b>発見 '+n+' / '+creatures.length+'</b><progress value="'+n+'" max="'+creatures.length+'"></progress><span>主役　'+creatures[journal().lead||0].name+'</span><span>相棒　'+creatures[journal().ally].name+'</span><span>'+(creatures.slice(0,21).every(c=>data.dex.includes(c.id))?'🏆 黄金の図鑑':'全部そろうと 黄金の図鑑に！')+'</span></div>';
}
function dossier(id){
 const rec=record(id),lv=level(id);
 const lengths=bodyLength,mass=['約8t','約15kg','約6t','約3kg','約3t','約6t','約7t','約25kg'];
 mass[25]='約6〜8t';
 const m=lengths[id], width=n=>100*n/Math.max(1.7,m);
 const scale=m?'<div class="scale">体重の目安　'+mass[id]+'<br>人の身長 1.7m<i style="width:'+width(1.7)+'%"></i>'+(id===7?'翼のはば':'全長')+' '+m+'m<i style="width:'+width(m)+'%"></i></div>':'';
 const stats=([ [9,6,5],[6,3,10],[7,10,4],[3,2,9],[7,8,3],[6,10,2],[10,5,5],[5,3,10] ][id]||[5+id%5,4+id%6,5+(id*3)%5]);
 return '<section class="profile">'+scale+'<b>ゲームの力　Lv.'+lv+'　'+(lv===10?'MAX':rec.xp%20+'/20 XP')+'</b>'+
 stats.map((v,i)=>'<label>'+['こうげき','まもり','はやさ'][i]+'<progress max="10" value="'+v+'"></progress></label>').join('')+
 '<p>出会い '+rec.seen+'　げきは '+rec.wins+'</p><p>'+ability(id)+'<br>Lv.5から 2コンボ以上で +1</p><div class="actions">'+
 '<button data-book="roar">🔊 鳴き声（想像）</button><button data-book="fav">'+(rec.fav?'★':'☆')+' お気に入り</button>'+(canLead(id)?'<button data-book="lead">'+((journal().lead||0)===id?'★ 主役':'主役にする')+'</button>':'')+'<button class="gold" data-book="ally">'+(journal().ally===id?'相棒だよ！':'相棒にする')+'</button></div></section>';
}
function bookAction(b){
 const id=Number(b.closest('[data-entry]').dataset.entry),r=record(id);
 if(b.dataset.book==='roar'){
  stopCall();
  const sample=id===16?0:creatures[id].asset;
  playingCall=playAudio('se',sample<8?'call'+sample:rank(id)===3?'boss_roar':[8,9,10].includes(id)?'ufo':'roar');
  if(!data.settings.reduce)$('.dex-art').animate([{scale:1},{scale:1.08},{scale:1}],500);
  return;
 }
 if(b.dataset.book==='lead')chooseLead(id);else if(b.dataset.book==='fav')r.fav=!r.fav;else journal().ally=id;
 save();const y=$('.dex-modal .panel').scrollTop;dex();creature(id);$('.dex-modal .panel').scrollTop=y;
}

function variants(){

 for(const [id,name,asset,detail] of [[19,'黄金のティラノ',0,'ひみつの谷の宝を守る、金色のティラノ。'],[20,'あまぐものスピノ',6,'雨の日に川から現れる、青いスピノサウルス。']]){
  creatures.push({id,name,asset,unlock:0,category:'rare',detail});
  creatureHeight.push(creatureHeight[asset]);
 }
 creatures.push({id:21,name:'潮騒獣ガルネラ',category:'monster',asset:21,unlock:0,detail:'海の底で 貝がらを まとった 巨大なカニ。青く光る ハサミを 振り上げたら、大波が 来るぞ！'});
 creatureHeight.push(82);registerBlackForms();
}
function expedition(s){
 if(s.practice)return;
 const history=stats();
 let score=1;
 s.queue.forEach((q,i)=>{
  const t=history.find(x=>x.a===q.a&&x.b===q.b);
  if(t&&t.retry>score){score=t.retry;s.rival=i}
 });
 if(s.stage.shore){
  s.scene=1;s.weather='clear';s.rare=21;
  s.groups=[{start:0,end:s.queue.length,type:'boss',ids:s.queue.map(()=>21)}];
 }else if(s.stage.secret){
  s.rare=19;s.weather='sunset';
  s.groups=[{start:0,end:s.queue.length,type:'boss',ids:s.queue.map(()=>19)}];
 }else if(s.weather==='rain'&&s.rare===null&&s.stage.id>=3){
  const g=s.groups.find(x=>x.start>0&&x.type==='normal');
  if(g){g.ids[0]=20;s.rare=20}
 }
 if(Math.random()<.08)s.giant=s.groups.find(x=>x.type==='normal')?.start;
}
function secret(){
 if(data.cleared.includes(4))start({...stages[17],min:1,max:4,count:6,secret:true});
}
function treasure(i){
 const area=stages.filter(s=>s.area===i);
 const open=area.every(s=>data.cleared.includes(s.id));
 const claimed=journal().chests?.includes(i);
 return '<button class="treasure" data-chest="'+i+'" '+(!open||claimed?'disabled':'')+'>'+(claimed?'✓ 宝箱':open?'🎁 宝箱を あける':'🔒 あと '+area.filter(s=>!data.cleared.includes(s.id)).length)+' </button>';
}
function rewards(b){
 const i=+b.dataset.chest;
 if(journal().chests?.includes(i)||!stages.filter(s=>s.area===i).every(s=>data.cleared.includes(s.id)))return;
 (journal().chests??=[]).push(i);
 record(journal().ally).xp+=20;save();map();audioCue('se','fossil_get');
 modal('<h2>宝箱を あけた！</h2><p>'+creatures[journal().ally].name+'　+20 XP</p><button data-action="close">やった！</button>');
}
function ecology(scene,weather){
 const sky=weather==='night'?'stars':scene>=4?'embers':'pollen';
 return '<div aria-hidden="true" class="wild '+sky+' zone'+scene+'">'+
 '<img src="assets/creature7.webp" alt="">'+
 Array.from({length:14},(_,i)=>'<i style="left:'+i*7+'%;top:'+((i*37)%94)+'%;animation-delay:-'+i*.71+'s"></i>').join('')+
 '<span></span></div>';
}

function timeScore(s){
 if(!s.stage.timed)return null;
 const ms=s.results.reduce((sum,x)=>sum+x.durationMs,0)+s.mistakes*3000;
 const score=Math.max(.01,Math.round(ms/10)/100);
 journal().best=Math.min(journal().best||Infinity,score);
 return score;
}

function battleMusic(s){
 const awake=s.lives===1&&!s.practice;
 $('.battle').classList.toggle('awaken',awake);
 const song=awake?'rally':s.practice?'training':s.stage.type==='final'?(s.stage.id===17?'midboss':'finalboss'):'stage_'+s.scene;
 if(requestedBgm!==song)audioCue('bgm',song);
}
// Normalized eye positions in the original, uncropped portraits.
function portraitArt(id){
 if(blackForm(id))return pic(id);
 const eye=[[.882,.103],[.154,.07],[.245,.383],[.113,.096],[.088,.576],[.133,.456],[.182,.235],[.28,.186]][creatures[id].asset];
 if(!eye)return pic(id);
 return '<div class="living">'+pic(id)+'<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><ellipse cx="'+eye[0]*100+'" cy="'+eye[1]*100+'" rx="1.6" ry="1.7" /></svg></div>';
}
function fitPortrait(){
 const box=$('.living');if(!box)return;
 const img=box.querySelector('img'),svg=box.querySelector('svg');
 function fit(){
  if(!img.naturalWidth)return;
  const ratio=Math.min(img.clientWidth/img.naturalWidth,img.clientHeight/img.naturalHeight);
  svg.style.width=img.naturalWidth*ratio+'px';
  svg.style.height=img.naturalHeight*ratio+'px';
 }
 img.addEventListener('load',fit,{once:true});fit();
}

const bodyLength=[12,1.8,9,1,9,8,14,6];
bodyLength[25]=12.5;
function lab(a,b){
 const ids=[0,1,2,3,4,5,6,25].filter(i=>data.dex.includes(i));
 if(ids.length<2){
  modal('<h2>大きさくらべ</h2><p>恐竜を 2しゅるい 発見すると、ならべて 見られるよ！</p><button data-action="close">とじる</button>');
  return;
 }
 if(!ids.includes(a))a=ids[0];
 if(!ids.includes(b)||a===b)b=ids.find(i=>i!==a);
 const diff=Math.round(Math.abs(bodyLength[a]-bodyLength[b])*10)/10;
 const max=Math.max(bodyLength[a],bodyLength[b]);
 const panel=(id,other,side)=>`<article>
 <select aria-label="${side}の恐竜" data-side="${side}">${ids.map(i=>'<option value="'+i+'" '+(id===i?'selected':i===other?'disabled':'')+'>'+creatures[i].name+'</option>').join('')}</select>
 <div class="measure"><div style="width:${100*bodyLength[id]/max}%">${pic(id)}</div></div>
 <strong>約 ${bodyLength[id]} m</strong>
 <small>${dinosaurFacts[id][2]} ・ ${dinosaurFacts[id][3]}</small>
 <button data-creature="${id}">くわしく見る</button></article>`;
 screen('lab','<div class="lab-head"><button data-action="dex">‹ 図鑑</button><b>大きさくらべ</b><span>'+(diff?'全長の差　約 '+diff+' m':'ほぼ 同じ長さ！')+'</span></div><div class="pair">'+panel(a,b,'左')+panel(b,a,'右')+'</div><p class="lab-note">全長の目安を 同じ縮尺の線で 表したよ。絵は ポーズや 角度によって 見え方が ちがうよ。</p>');
 app.querySelectorAll('[data-side]').forEach(sel=>sel.onchange=()=>lab(...Array.from(app.querySelectorAll('[data-side]'),x=>Number(x.value))));
}

function assist(s,kind,message){
 const field=$('.battle');
 field.querySelector('.support')?.remove();
 field.insertAdjacentHTML('beforeend','<div role="status" class="support '+kind+'">'+pic(s.ally??0)+'<b>'+message+'</b></div>');
 const ally=field.querySelector('.ally');
 if(ally&&!data.settings.reduce&&kind==='attack'){
  ally.animate([{translate:'0 0'},{translate:'40vw -6vh',offset:.4},{translate:'0 0'}],{duration:650,easing:'ease-in-out'});
 }
}
function stageAwards(s){
 if(s.practice)return null;
 const id=s.ally??0,log=record(id),index=s.stage.shore?'shore':s.stage.secret?'valley':s.stage.id;
 const medals=journal().medals??={};
 const previous=medals[index]||0;
 const earned=1|(s.best>=5?2:0)|(s.mistakes===0?4:0);
 const fresh=earned&~previous;
 medals[index]=previous|earned;
 const bonus=[1,2,4].filter(bit=>fresh&bit).length*5;
 log.xp+=bonus;
 return {id,heroes:s.heroGains,earned,fresh,bonus,xp:log.xp-(s.startXP??(log.xp-bonus)),lv:level(id)};
}
function report(a){
 if(!a)return '';
 return Object.entries(a.heroes||{}).map(([n,g])=>'<p>主役　'+creatures[n].name+'　+'+g+' XP</p>').join('')+'<section class="awards">'+pic(a.id)+'<div><b>'+creatures[a.id].name+'　Lv.'+a.lv+'　+'+a.xp+' XP</b><div>'+
 ['クリア','5コンボ','ミスなし'].map((name,i)=>'<span class="'+(a.earned&(1<<i)?'won':'')+'">'+(a.fresh&(1<<i)?'✦ ':a.earned&(1<<i)?'✓ ':'◇ ')+name+'</span>').join('')+
 '</div><small>'+(a.bonus?'初回ボーナス +'+a.bonus+' XP をふくむ':'初めてのメダルは 1こ +5 XP')+'</small></div></section>';
}
function medalRow(id){
 const mask=journal().medals?.[id]||0;
 if(!mask)return '';
 return '<span class="medals" aria-label="メダル">'+[1,2,4].map(bit=>mask&bit?'★':'☆').join('')+'</span>';
}

function dig(reset=false){
 if(!data.fossils.length)return;
 const j=journal();
 if(reset||!j.puzzle){
  const tiles=[0,1,2,3,4,5];
  do{shuffle(tiles)}while(tiles.every((v,i)=>v===i));
  j.puzzle={tiles,moves:0};
  save();
 }
 const {tiles,moves}=j.puzzle;
 const done=tiles.every((v,i)=>v===i);
 const pieces=tiles.map((v,i)=>'<button data-bone="'+i+'" aria-pressed="false" aria-label="左から '+(i+1)+' 番目" style="background-position:'+v*20+'% center" '+(done?'disabled':'')+'></button>').join('');
 screen('dig','<div class="dig-top"><button data-action="museum">‹ 博物館</button><b>化石パズル</b><span>'+moves+' 手</span></div>'+
 '<div class="bones '+(done?'complete':'')+'">'+pieces+'</div><div class="dig-foot" aria-live="polite">'+
 (done?'<b>🏆 復元成功！ ベスト '+j.restored+' 手</b><button data-action="mix">もう一度</button>':
 '<span>2つ えらんで 入れかえよう！</span><button data-action="hint">お手本</button>')+'</div>');
}
function moveBone(button){
 if(view!=='dig')return;
 const selected=$('.bones [aria-pressed="true"]');
 if(!selected||selected===button){button.setAttribute('aria-pressed',String(!selected));return}
 const j=journal(),p=j.puzzle,a=+selected.dataset.bone,b=+button.dataset.bone;
 [p.tiles[a],p.tiles[b]]=[p.tiles[b],p.tiles[a]];
 p.moves++;
 if(p.tiles.every((v,i)=>v===i)){
  j.restored=Math.min(j.restored||Infinity,p.moves);
  audioCue('se','fossil_get');
 }
 save();dig();
}
function hintBones(){
 modal('<h2>お手本</h2><img style="width:100%;max-height:44vh;object-fit:contain" src="assets/fossil.webp" alt="骨格のお手本"><button data-action="close">とじる</button>');
}

function leadArt(id){
 const action=[2,5].includes(id)?'ram':[4,6,20].includes(id)?'swing':[1,3,7].includes(id)?'pounce':'bite';
 return '<div class="player sprite leader '+action+'">'+pic(id)+'</div>';
}
function titleLead(){
 const id=journal().lead||0;
 return pic(id,'player title-lead');
}

let playingCall;
function stopCall(){
 playingCall?.pause();
 playingCall=null;
}

function phaseArt(s,g){
 if(!g.rage||g.type!=='boss')return;
 const id=g.ids[s.index-g.start];
 if(id!==14&&id!==15)return;
 const kind=id===14?'magma':'thunder';
 const el=$('.battle'),img=el.querySelector('.enemy img');
 el.dataset.fury=kind;
 img.src='assets/'+kind+'.webp';
 img.alt=creatures[id].name+' 第2形態';
 el.querySelector('.enemyname').textContent=id===14?'溶岩のよろい':'天雷のつばさ';
}
function counterStrike(s){
 const el=$('.battle'),kind=el.dataset.fury;
 if(!kind||data.settings.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const fx=document.createElement('div');
 fx.className='fury-fx';
 fx.setAttribute('aria-hidden','true');
 fx.innerHTML=kind==='thunder'?
 '<svg viewBox="0 0 800 250" preserveAspectRatio="none"><path d="M560 80 407 136 432 92 172 173 381 64 362 107Z M329 116 271 168 280 148 193 210 287 129 282 151Z"/></svg>':
 '<i></i><i></i><i></i><i></i><i></i>';
 el.querySelector('.fury-fx')?.remove();
 el.append(fx);
 fx.addEventListener('animationend',e=>{if(e.target===fx)fx.remove()});
}
