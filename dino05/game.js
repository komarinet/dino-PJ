import {creatures,skills,stages,xpFor} from './data.js?v=9';
import {Run} from './run.js?v=9';
import {View} from './view.js?v=9';
import {canPlay} from './layout.js';
import {MAX_SKILL_RANK,skillRank,skillPower,upgradeCost,upgradeSkill} from './upgrade.js?v=7';
import {withRuby} from './ruby.js';
import {Sound,trackFor} from './sound.js?v=9';
import {loadSlot,newProgress,saveSlot} from './save.js?v=7';
import {Guide} from './guide.js?v=7';

const $=id=>document.getElementById(id);
const slots={main:loadSlot('main',localStorage),extra:loadSlot('extra',localStorage)};
let slot='main',player=slots.main??newProgress();
const save=()=>{
  slots[slot]=player;
  saveSlot(slot,player,localStorage);
};
const seenEntrances=new Map();
const view=new View($('scene'));
const guide=new Guide(view,withRuby);
const sound=new Sound();
let ready=false,run=null,page='intro',manual=false,blocked=false,pendingRotation=false,notice=0;
let controls=[];
let resultMotion=null,pendingRetry=null,screenMessageTimer;
const root=$('game');
const fullscreenTarget=()=>document.fullscreenElement??document.webkitFullscreenElement;
const fullscreenButtons=[...document.querySelectorAll('[data-fullscreen]')];

function screenMessage(message){
  $('screenMessage').hidden=false;
  withRuby($('screenMessage'),message);
  clearTimeout(screenMessageTimer);
  screenMessageTimer=setTimeout(()=>{$('screenMessage').hidden=true;},4200);
}
function refreshFullscreen(){
  const active=Boolean(fullscreenTarget());
  for(const button of fullscreenButtons){
    const label=active?'全画面を解除':'全画面';
    if(button.classList.contains('fullscreen-toggle')){
      button.textContent=active?'↙':'⛶';
    }else if(button.dataset.currentLabel!==label){
      withRuby(button,label);
      button.dataset.currentLabel=label;
    }
    button.setAttribute('aria-label',label);
  }
}
async function toggleFullscreen(quiet=false){
  try{
    if(fullscreenTarget()){
      const exit=document.exitFullscreen??document.webkitExitFullscreen;
      if(!exit) throw Error('Fullscreen exit unavailable');
      await exit.call(document);
    }else{
      const enter=root.requestFullscreen??root.webkitRequestFullscreen;
      if(!enter) throw Error('Fullscreen unavailable');
      await enter.call(root);
    }
    refreshFullscreen();
    orientation();
  }catch{
    if(!quiet)screenMessage('全画面にできませんでした。Chromeなどのブラウザで開いて試してね。');
  }
}
for(const button of fullscreenButtons)button.addEventListener('click',()=>toggleFullscreen());
for(const event of ['fullscreenchange','webkitfullscreenchange']){
  document.addEventListener(event,()=>{refreshFullscreen();orientation();});
}
let last=performance.now(), ambience=0,hudAt=0;

function soundtrack(){
  const encounter=run?.encounter;
  const duck=encounter?.phase==='intro'&&!(!encounter.decoy&&['mosa','compy'].includes(encounter.type)&&encounter.entrance.realBanner);
  sound.update(trackFor(run,page),blocked||manual||document.hidden,duck);
}
function show(next){
  page=next;
  for(const id of ['intro','result','gallery','paused']) $(id).hidden=id!==next;
  $('hud').hidden=next!=='play'&&next!=='paused';
  $('controls').hidden=next!=='play';
  if(next!=='play') {$('bossEntrance').hidden=true;$('boss').hidden=true;$('notice').hidden=true;}
  soundtrack();
}

function orientation(){
  const previous=blocked;
  const segments=window.viewport?.segments ?? window.getWindowSegments?.();
  const segmented=(segments?.length??0)>1 ||
    matchMedia('(horizontal-viewport-segments: 2), (vertical-viewport-segments: 2)').matches;
  blocked=!canPlay({width:innerWidth,height:innerHeight,screenWidth:screen.width,screenHeight:screen.height,segmented});
  $('rotation').hidden=!blocked||page==='gallery'||(page==='result'&&pendingRetry===null);
  const hint=pendingRetry!==null?'横向きに戻すと、再挑戦できます。':run?'横向きに戻すと、続きから再開します。':slots.main||slots.extra?'横向きにすると、タイトルから遊べます。':'横向きにすると出発します。';
  if($('rotationText').dataset.hint!==hint){
    withRuby($('rotationText'),hint);
    $('rotationText').dataset.hint=hint;
  }
  if(blocked&&page==='intro') pendingRotation=true;
  if(!blocked&&pendingRetry!==null){start(pendingRetry);}
  else if(previous&&!blocked&&pendingRotation&&ready&&page==='intro'){autoStart();}
  view.resize();
  soundtrack();
}
function label(text){
  withRuby($('notice'),text);
  $('notice').hidden=false;
  notice=3.2;
}
function renderControls(){
  $('skills').replaceChildren();
  controls=skills.flatMap((skill,index)=>{
    if(skill.level>player.level) return [];
    const button=document.createElement('button');
    button.type='button';button.className='skill';button.dataset.skill=String(index);
    button.innerHTML='<img alt="" src="assets/item-'+skill.icon+'.webp"><span><strong></strong><small></small></span>';
    withRuby(button.querySelector('strong'),skill.name);
    button.addEventListener('click',()=>cast(index));
    $('skills').append(button);
    return [{button,index,skill,status:button.querySelector('small')}];
  });
}
function renderStageChoice(){
  const select=$('stageChoice');
  select.replaceChildren();
  const continuation=slots.main??slots.extra;
  const next=continuation?.next??0;
  for(let i=0;i<=next;i++){
    const option=document.createElement('option');
    option.value=String(i);
    option.textContent=(i+1)+' / '+stages.length+'　'+stages[i].name;
    select.append(option);
  }
  select.value=String(next);
  $('stagePicker').hidden=next===0;
}
function refreshTitle(){
  const continuation=slots.main??slots.extra;
  withRuby($('start'),continuation?'続きから':'出発する');
  $('fresh').hidden=!continuation;
  $('extraContinue').hidden=!(slots.main&&slots.extra);
  renderStageChoice();
}
function chooseSlot(selected,progress){
  slot=selected;
  player=progress;
}
function autoStart(){
  // With a save present the player chooses between continuing and restarting.
  pendingRotation=false;
  if(!slots.main&&!slots.extra)start(0);
}
function start(index){
  if(!ready||blocked) return;
  pendingRotation=false;
  pendingRetry=null;
  resultMotion=null;
  manual=false;
  run=new Run(index,player,{
    save,sound:(cue,priority)=>sound.cue(cue,priority),refresh:updateHud,level(level,skill){
      label(skill?'必殺技「'+skill.name+'」を覚えた！':'レベル '+level+' にアップ！');
      renderControls();
    },
    end:finish
  });
  const entranceKey=slot+':'+index;
  if(!seenEntrances.has(entranceKey))seenEntrances.set(entranceKey,new Set());
  run.shortEntrances=seenEntrances.get(entranceKey);
  withRuby($('stage'),(index+1)+' / '+stages.length+'　'+run.stage.name);
  renderControls();
  show('play');
  label(run.stage.hint??(index===0?'敵の足元が光ったら「まもる」！':run.stage.name));
  updateHud();
}
function finish(win){
  const percent=Math.floor(run.progressPercent());
  const previous=player.best[run.index]??0;
  player.best[run.index]=Math.max(previous,win?100:percent);
  const next=run.index+1;
  if(!win)sound.cue('game-over',true);
  if(win&&next<stages.length) player.next=Math.max(player.next,next);
  save();
  resultMotion=null;
  $('result').dataset.loss=String(!win);
  $('result').classList.remove('exiting');
  withRuby($('resultTitle'),win?'ステージクリア！':'ゲームオーバー');
  $('resultHint').hidden=win;
  $('resultDino').hidden=win;
  $('upgrade').hidden=win;
  withRuby($('resultBody'),'経験値 ＋'+run.earned+'　・　到達 '+percent+'％　・　受けたダメージ '+run.received+(!win&&percent>previous?'（新記録）':''));
  const unlocked=skills.filter(s=>s.level>run.startLevel&&s.level<=player.level);
  const growth=unlocked.length?'習得　'+unlocked.map(s=>s.name).join('・'):run.startLevel<player.level?'レベル '+player.level+' に成長！':'';
  withRuby($('resultUnlock'),[growth,run.pointsEarned?'SP ＋'+run.pointsEarned:''].filter(Boolean).join('　'));
  const retry=$('resultAction'), quit=$('resultHome');
  withRuby(retry,win?(next<stages.length?'次のステージへ':'最終ステージに再挑戦'):'リトライ');
  withRuby(quit,win?'タイトルへ':'ゲーム終了');
  retry.disabled=false;
  quit.disabled=false;
  quit.classList.toggle('end-run',!win);
  retry.onclick=()=>win?continueWhenReady(next<stages.length?next:run.index):animateResult('retry');
  quit.onclick=()=>win?home():animateResult('exit');
  if(!win){
    view.resultPose($('resultDino'));
    $('upgradeStatus').textContent='';
    renderUpgrades();
  }
  $('result').querySelector('.panel').scrollTop=0;
  show('result');
  orientation();
}
function continueWhenReady(index){
  if(blocked){
    pendingRetry=index;
    orientation();
  }else{
    start(index);
  }
}
function renderUpgrades(){
  $('points').textContent='SP '+player.points;
  $('upgradeList').replaceChildren();
  for(const [index,skill] of skills.entries()){
    if(skill.level>player.level) continue;
    const rank=skillRank(player,index);
    const row=document.createElement('div');row.className='upgrade-row';
    const description=document.createElement('div');
    const name=document.createElement('strong');
    const power=document.createElement('small');
    withRuby(name,skill.name+' Lv. '+rank);
    const capped=rank===MAX_SKILL_RANK;
    const current=skillPower(player,index);
    withRuby(power,'威力 '+current+(capped?'':' → '+skillPower(player,index,rank+1)));
    description.append(name,power);
    const button=document.createElement('button');
    button.type='button';
    const cost=upgradeCost(rank);
    const price=document.createElement('span');
    if(!capped) price.textContent=cost+' SP';
    withRuby(button,capped?'最大':'強化',capped?null:price);
    button.disabled=capped||player.points<cost||Boolean(resultMotion);
    button.setAttribute('aria-label',skill.name+(capped?' 最大':'を強化 '+cost+' SP'));
    button.addEventListener('click',()=>{
      if(resultMotion||!upgradeSkill(player,index)) return;
      save();
      sound.cue('sp-upgrade');
      $('upgradeStatus').textContent=skill.name+' がレベル '+skillRank(player,index)+' に上がった！';
      renderUpgrades();
      const upgraded=$('upgradeList').children[index]?.querySelector('button');
      (upgraded&&!upgraded.disabled?upgraded:$('resultAction')).focus({preventScroll:true});
    });
    row.append(description,button);
    $('upgradeList').append(row);
  }
}
function animateResult(kind){
  if(resultMotion) return;
  resultMotion={kind,startedAt:performance.now()};
  if(kind==='retry')sound.cue('retry-rise');
  $('resultAction').disabled=true;
  $('resultHome').disabled=true;
  renderUpgrades();
  if(kind==='exit') $('result').classList.add('exiting');
}
function cast(index){
  if(page==='play'&&!blocked&&!document.hidden) run.cast(index);
}
function updateHud(){
  if(!run||page!=='play') return;
  const guard=$('guard');
  const guardCaption=run.guardTime>0?'ガード中':run.guardCooldown>0?Math.ceil(run.guardCooldown)+'秒':'使える';
  if($('guardStatus').dataset.caption!==guardCaption){
    withRuby($('guardStatus'),guardCaption);
    $('guardStatus').dataset.caption=guardCaption;
    guard.setAttribute('aria-label','まもる '+guardCaption);
    guard.setAttribute('aria-disabled',String(run.guardCooldown>0));
    guard.classList.toggle('ready',run.guardCooldown===0);
  }
  const hero=run.hero;
  $('level').textContent='Lv. '+player.level;
  $('hpText').textContent=hero.hp+' / '+hero.maxHp;
  $('hp').style.width=(hero.hp/hero.maxHp*100)+'%';
  $('xp').style.width=(player.xp/xpFor(player.level)*100)+'%';
  $('progress').style.width=run.progressPercent()+'%';
  $('midMark').classList.toggle('cleared',run.midWon);
  $('bigMark').classList.toggle('cleared',run.bigWon);
  const encounter=run.encounter;
  const inEntrance=encounter?.phase==='intro';
  if(inEntrance)$('notice').hidden=true;
  const banner=inEntrance?encounter.entrance.banner:null;
  $('bossEntrance').hidden=!banner;
  if(banner){
    $('bossEntrance').dataset.role=encounter.role;
    const role=encounter.role==='mid'?'中ボス':'大ボス';
    if($('bossRole').dataset.role!==role){
      withRuby($('bossRole'),role);$('bossRole').dataset.role=role;
    }
    if($('bossTitle').dataset.banner!==banner){
      withRuby($('bossTitle'),banner);
      $('bossTitle').dataset.banner=banner;
      const display=$('bossEntrance');
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        display.getAnimations().forEach(animation=>animation.cancel());
        display.animate([{opacity:0,scale:'.9'},{opacity:1,scale:'1'}],{duration:270,easing:'ease-out'});
      }
    }
  }else delete $('bossTitle').dataset.banner;
  const fight=encounter?.phase==='fight';
  const showBoss=fight||encounter?.phase==='reinforcements';
  $('boss').hidden=!showBoss;
  $('controls').hidden=Boolean(encounter&&!fight);
  if(showBoss){
    $('bossName').textContent=encounter.name;
    $('bossHp').style.width=(encounter.fraction*100)+'%';
  }
  for(const {button,index,skill,status} of controls){
    const time=Math.ceil(run.cooldowns[index]);
    const available=!time&&hero.hp>0;
    button.classList.toggle('ready',available);
    button.setAttribute('aria-disabled',String(!available));
    const caption=time?time+'秒':'使える';
    if(status.dataset.caption!==caption){
      withRuby(status,caption);
      status.dataset.caption=caption;
      button.setAttribute('aria-label',skill.name+' '+caption);
    }
  }
  soundtrack();
}
function home(){
  run=null;manual=false;resultMotion=null;pendingRetry=null;show('intro');
  $('result').classList.remove('exiting');
  refreshTitle();
  orientation();
}
function frame(now){
  const dt=Math.min(.044,(now-last)/1000);
  last=now;
  if(!blocked&&!document.hidden){
    if(page==='play'){
      const active=run;
      active.step(dt);
      if(page==='play'&&run===active){
        if(notice>0){notice-=dt;if(notice<=0)$('notice').hidden=true;}
        if(now>=hudAt){updateHud();hudAt=now+95;}
      }
    }
    if(!manual&&page!=='result') ambience+=dt;
  }
  if(resultMotion&&!document.hidden){
    const motion=resultMotion;
    const elapsed=(now-motion.startedAt)/1000;
    if(motion.kind==='retry'){
      view.resultPose($('resultDino'),Math.min(1,elapsed/.8));
      if(elapsed>=.8){
        resultMotion=null;
        continueWhenReady(run.index);
      }
    }else if(elapsed>=.48){
      home();
    }
  }
  if(ready){
    view.render(run,run?.time??ambience,page==='intro');
  }
  requestAnimationFrame(frame);
}
function startFromTitle(index){
  sound.activate();
  if(matchMedia('(pointer: coarse)').matches&&!fullscreenTarget())toggleFullscreen(true);
  start(index);
}
$('start').addEventListener('click',()=>{
  if(!ready||blocked)return;
  if(slots.main)chooseSlot('main',slots.main);
  else if(slots.extra)chooseSlot('extra',slots.extra);
  startFromTitle(Number($('stageChoice').value)||0);
});
$('fresh').addEventListener('click',()=>{
  if(!ready||blocked)return;
  if(slots.main&&slots.extra){
    const dialog=$('restartConfirm');
    dialog.returnValue='cancel';
    if(typeof dialog.showModal==='function')dialog.showModal();
    else if(window.confirm('新しく始めた冒険の記録を入れ替えますか？'))restart();
  }else restart();
});
function restart(){
  if(!ready||blocked)return;
  chooseSlot(slots.main?'extra':'main',newProgress());
  for(const key of seenEntrances.keys()){
    if(key.startsWith(slot+':'))seenEntrances.delete(key);
  }
  save();
  startFromTitle(0);
}
$('restartConfirm').addEventListener('close',event=>{
  if(event.currentTarget.returnValue==='restart')restart();
});
$('extraContinue').addEventListener('click',()=>{
  if(!ready||blocked||!slots.extra)return;
  chooseSlot('extra',slots.extra);
  startFromTitle(player.next);
});
$('guard').addEventListener('click',()=>{if(page==='play'&&!blocked&&!document.hidden)run.guard();});
$('pause').addEventListener('click',()=>{manual=true;show('paused');});
$('resume').addEventListener('click',()=>{manual=false;show('play');});
$('pauseHome').addEventListener('click',home);
function openGuide(){
  if(!ready) return;
  show('gallery');
  guide.showList(false);
  orientation();
  $('closeGallery').focus({preventScroll:true});
}
for(const key of ['encyclopedia','portraitGuide']) $(key).addEventListener('click',openGuide);
$('closeGallery').addEventListener('click',()=>{
  home();
  $(blocked?'portraitGuide':'encyclopedia').focus({preventScroll:true});
});
document.addEventListener('pointerdown',()=>{if(!sound.enabled){sound.activate();soundtrack();}},{passive:true});
$('soundToggle').addEventListener('click',()=>{sound.mute(!sound.muted);$('soundToggle').textContent=sound.muted?'音声：オフ':'音声：オン';soundtrack();});
document.addEventListener('keydown',e=>{
  if(e.repeat) return;
  if(e.code==='Escape'&&page==='gallery'){if(guide.detail.hidden)$('closeGallery').click();else guide.showList();return;}
  if(blocked) return;
  if(e.code==='Space'&&page==='play'&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();cast(0);}
  if(e.code==='KeyG')$('guard').click();
  if(/^Digit[1-4]$/.test(e.code)) cast(Number(e.code.at(-1))-1);
  if(e.code==='Escape'&&page==='play') $('pause').click();
  else if(e.code==='Escape'&&page==='paused') $('resume').click();
});
for(const name of ['resize','orientationchange']) window.addEventListener(name,orientation,{passive:true});
screen.orientation?.addEventListener('change',orientation);
window.visualViewport?.addEventListener('resize',orientation,{passive:true});
document.addEventListener('visibilitychange',()=>{last=performance.now();orientation();});

for(const selector of ['.intro h1','.lede','#introHelp','#encyclopedia','#portraitGuide','#start','#fresh','#extraContinue','#restartTitle','#restartMessage','#restartOK','#resultHint','.upgrade h3','#resume','#closeGallery','#guideTitle','#guideBack','#rotation h2']){
  const element=document.querySelector(selector);
  withRuby(element,element.textContent);
}
refreshFullscreen();
orientation();
view.load().then(()=>{
  guide.build();
  ready=true;
  $('start').disabled=false;
  refreshTitle();
  $('start').onclick=null;
  if(pendingRotation&&!blocked&&page==='intro')autoStart();
  requestAnimationFrame(now=>{last=now;frame(now);});
}).catch(error=>{
  console.error(error);
  $('start').disabled=false;
  $('start').textContent='読み込みをやり直す';
  $('start').onclick=()=>location.reload();
  $('introHelp').textContent='画像を読み込めませんでした。もう一度お試しください。';
  if(blocked) $('rotation').hidden=true;
});
