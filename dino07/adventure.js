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
 const power=2+(s.combo>0&&s.combo%3===0?2:0)+(s.combo>0&&s.combo%5===0?3:0);
 const hit=Math.min(g.hp,power);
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
 el.classList.add('impact');
 if(!g.hp)el.classList.add('knockout');
 el.insertAdjacentHTML('beforeend','<div class="damage">'+label+'−'+hit+'</div>');
}
