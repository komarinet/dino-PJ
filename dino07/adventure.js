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
 el.classList.toggle('awaken',s.lives===1&&!s.practice);
 el.classList.toggle('rage',!!g.rage);
 if(g.type==='boss'&&s.index===g.start)el.classList.add('arrival');
}
function impact(s,g,q){
 const el=$('.battle'), boss=g.type==='boss';
 const power=2+skillPower(s)+(s.combo>0&&s.combo%3===0?2:0)+(s.combo>0&&s.combo%5===0?3:0);
 const hit=Math.min(boss&&!g.rage&&g.end-s.index>1?g.hp-1:g.hp,power);
 g.hp-=hit;
 $('.hp meter').value=g.hp;$('.hp b').textContent=g.hp;
 let label=power>=5?'必殺！ ':power>2?'コンボ！ ':'';
 if(boss&&g.hp&&g.hp<=g.maxHp/2&&!g.rage){
  g.rage=true;label='第2形態！ ';el.classList.add('rage');audioCue('se','boss_roar');
 }
 if(!g.hp&&s.index+1<g.end){
  // A combo KO calls reinforcements. Never skip a multiplication.
  const next=s.index+1;
  const ids=g.ids.splice(next-g.start);
  s.groups.splice(s.groups.indexOf(g)+1,0,{start:next,end:g.end,type:'swarm',ids:ids.fill(3)});
  g.end=next;label='げきは！ 次は むれだ！ ';
 }
 if(!s.practice){
  const book=journal(), id=g.ids[s.index-g.start];
  const log=record(id);
  log.seen++; if(!g.hp||['double','triple'].includes(g.type))log.wins++;
  const ally=record(s.ally??0);
  ally.xp+=s.firstCorrect?2:1;
  if(s.combo&&s.combo%5===0&&[3,7].includes(s.ally))s.lives=Math.min(3,s.lives+1);
 }
 el.classList.add('impact');
 if(!g.hp)el.classList.add('knockout');
 el.insertAdjacentHTML('beforeend','<div class="damage">'+label+'−'+hit+'</div>');
}

function journal(){return data.journal??={ally:0,entries:{}}}
function record(id){return journal().entries[id]??={xp:0,seen:0,wins:0,fav:false}}
function level(id){return Math.min(10,1+Math.floor(record(id).xp/20))}
function rank(id){return [14,15,16,17].includes(id)?3:id>=6?2:1}
function ability(id){
 if([2,5].includes(id))return 'ミスを 1回 ガード';
 if([3,7].includes(id))return '5コンボごとに ♥ +1';
 if(id===6)return '雨の日は ダメージ +2';
 return id===1?'2コンボごとに +2':'3コンボごとに +2';
}
function skillPower(s){
 if(s.practice)return 0;
 const id=s.ally??0;
 const bonus=id===6?s.weather==='rain':[2,3,5,7].includes(id)?false:s.combo&&s.combo%(id===1?2:3)===0;
 return (bonus?2:0)+(level(id)>=5&&s.combo>=2?1:0);
}
function team(s){
 const id=s.ally=journal().ally;
 s.guard=!s.practice&&[2,5].includes(id);
 s.blessing=!s.practice&&data.fossils.length===18;
}
function loseHeart(s){
 if(s.guard){s.guard=false;return 'ガード！'}
 if(s.lives===1&&s.blessing){s.blessing=false;return '化石の力で ふっかつ！'}
 s.lives=Math.max(s.practice?1:0,s.lives-1);return '';
}
function allyArt(s){
 return s.ally?'<aside class="ally">'+pic(s.ally)+'<b>Lv.'+level(s.ally)+(s.guard?' 🛡':'')+'</b></aside>':'';
}
function collection(){
 const n=creatures.filter(c=>data.dex.includes(c.id)).length;
 return '<div class="collection"><b>発見 '+n+' / '+creatures.length+'</b><progress value="'+n+'" max="'+creatures.length+'"></progress><span>相棒　'+creatures[journal().ally].name+'</span><span>'+(n===creatures.length?'🏆 黄金の図鑑':'全部そろうと 黄金の図鑑に！')+'</span></div>';
}
function dossier(id){
 const rec=record(id),lv=level(id);
 const lengths=[12,1.8,9,1,9,8,14,6],mass=['約8t','約15kg','約6t','約3kg','約3t','約6t','約7t','約25kg'];
 const m=lengths[id], width=n=>100*n/Math.max(1.7,m);
 const scale=m?'<div class="scale">体重の目安　'+mass[id]+'<br>人の身長 1.7m<i style="width:'+width(1.7)+'%"></i>'+(id===7?'翼のはば':'全長')+' '+m+'m<i style="width:'+width(m)+'%"></i></div>':'';
 const stats=([ [9,6,5],[6,3,10],[7,10,4],[3,2,9],[7,8,3],[6,10,2],[10,5,5],[5,3,10] ][id]||[5+id%5,4+id%6,5+(id*3)%5]);
 return '<section class="profile">'+scale+'<b>ゲームの力　Lv.'+lv+'　'+(lv===10?'MAX':rec.xp%20+'/20 XP')+'</b>'+
 stats.map((v,i)=>'<label>'+['こうげき','まもり','はやさ'][i]+'<progress max="10" value="'+v+'"></progress></label>').join('')+
 '<p>出会い '+rec.seen+'　げきは '+rec.wins+'</p><p>'+ability(id)+'<br>Lv.5から 2コンボ以上で +1</p><div class="actions">'+
 '<button data-book="roar">🔊 鳴き声</button><button data-book="fav">'+(rec.fav?'★':'☆')+' お気に入り</button><button class="gold" data-book="ally">'+(journal().ally===id?'相棒だよ！':'相棒にする')+'</button></div></section>';
}
function bookAction(b){
 const id=Number(b.closest('[data-entry]').dataset.entry),r=record(id);
 if(b.dataset.book==='roar'){
  audioCue('se',rank(id)===3?'boss_roar':[8,9,10].includes(id)?'ufo':'roar');
  if(!data.settings.reduce)$('.dex-art').animate([{scale:1},{scale:1.08},{scale:1}],500);
  return;
 }
 if(b.dataset.book==='fav')r.fav=!r.fav;else journal().ally=id;
 save();const y=$('.dex-modal .panel').scrollTop;dex();creature(id);$('.dex-modal .panel').scrollTop=y;
}
