import {creatures,skills,stages,xpFor,healthFor,biteFor} from './data.js?v=10';
import {Encounter,bossGap,specialMove} from './encounters.js?v=10';
import {terrainAt} from './terrain.js?v=10';
import {POINTS_PER_LEVEL,skillPower} from './upgrade.js?v=10';

export class Run {
  constructor(index, progress, events) {
    this.index=index;
    this.stage=stages[index];
    this.terrainIndex=index;
    this.progress=progress;
    this.events=events;
    this.startLevel=progress.level;
    this.earned=0;
    this.pointsEarned=0;
    this.kills=0;
    this.received=0;
    this.blocks=0;
    this.guardTime=0;
    this.guardCooldown=0;
    this.camera=0;
    this.furthest=0;
    this.retryDistance=(progress.best?.[index]??0)/100*this.stage.length;
    this.time=0;
    this.over=0;
    this.enemies=[];
    this.effects=[];
    this.hits=[];
    this.items=[];
    this.cooldowns=skills.map(()=>0);
    this.hero={type:'rex', x:0, face:1, hp:healthFor(progress.level), maxHp:healthFor(progress.level), attack:0, skill:0, hurt:0, air:0};
    this.waves=[...this.stage.enemies];
    this.fossils=[];this.encounter=null;this.midWon=false;this.completedMid=false;this.bigWon=false;this.shake=0;
  }
  get exitAt(){return this.camera+(this.viewExit??9);}
  sound(id,priority=false){this.events.sound?.(id,priority);}
  emit(key,x,y,size,duration=.7,flip=false){
    this.effects.push({key,x,y,size,duration,flip,age:0});
  }
  addEnemy(type,x,face,rest,reinforce=false,setup={}){
    const stats=creatures[type];
    const hp=setup.hp??Math.round(stats.hp*this.stage.hpFactor);
    const enemy={type,x,face,hp,maxHp:hp,boss:Boolean(setup.arena),wind:0,swing:0,hurt:0,rest,air:0,reinforce,...setup};
    this.enemies.push(enemy);
    return enemy;
  }
  get waypoint(){return this.stage.encounters[this.completedMid?1:0].at;}
  spawn() {
    const waypoint=this.waypoint;
    while(this.waves.length&&this.waves[0][0]<this.hero.x+7&&this.waves[0][0]<waypoint){
      const [x,type,count=1]=this.waves.shift();
      for(let i=0;i<count;i++)this.addEnemy(type,x+i*.68,-1,.13+i*.14);
    }
    if(this.hero.x>=waypoint-.01&&!this.enemies.some(e=>e.hp>0)){
      this.encounter=new Encounter(this,this.stage.encounters[this.completedMid?1:0]);
      this.events.refresh?.();
    }
  }
  guard(){
    if(this.finished||this.over||this.encounter&&this.encounter.phase!=='fight'||this.guardCooldown>0||this.hero.skill>.28||this.hero.hp<=0) return false;
    this.guardTime=.76;
    this.guardCooldown=4.4;
    this.hero.attack=0;
    this.emit('guard',this.hero.x,.28,1.7,.48);this.sound('guard-ready');
    return true;
  }
  takeHit(enemy,raw,heavy=false){
    const hero=this.hero;
    if(this.guardTime>0){
      this.blocks++;
      if(this.guardTime>.49){
        this.sound('parry-counter',true);
        this.emit('counter',hero.x,.34,1.8,.54);
        this.hits.push({x:hero.x,label:'見切り',time:.81,heal:true});
        this.guardTime=.38;
        this.damage(enemy,Math.round(biteFor(this.progress.level)*1.02),true,false);
        return;
      }
      this.emit('guard',hero.x,.33,1.58,.50);this.sound('guard-success');
      raw=Math.ceil(raw*.24);
    }else{
      hero.hurt=.28;
      hero.stagger=heavy?.23:.10;
      const push=enemy.boss?(heavy?.77:0):creatures[enemy.type].rush?.46:.20;
      this.moveHero((enemy.x>hero.x?-1:1)*push);
      this.sound(heavy?'player-hurt-heavy':'player-hurt-light');
      this.emit('impact',hero.x,.24,enemy.boss?1.56:.82,.45,enemy.face<0);
    }
    hero.hp=Math.max(0,hero.hp-raw);
    this.received+=raw;
    this.hits.push({x:hero.x,label:raw,time:.70,hero:true});
    this.coverFlash((hero.x*3+enemy.x)*.25,.52);
  }
  gain(amount) {
    this.earned+=amount;
    const oldLevel=this.progress.level;
    this.progress.xp+=amount;
    while(this.progress.xp>=xpFor(this.progress.level)){
      this.progress.xp-=xpFor(this.progress.level);
      this.progress.level++;
    }
    if(this.progress.level>oldLevel){
      const reward=(this.progress.level-oldLevel)*POINTS_PER_LEVEL;
      this.pointsEarned+=reward;
      this.progress.points=(this.progress.points??0)+reward;
      const hero=this.hero;
      const nextHealth=healthFor(this.progress.level);
      hero.hp=nextHealth;
      this.sound('level-up',true);
      hero.maxHp=nextHealth;
      this.emit('light',hero.x,0,2.4,.92);
      this.events.level(this.progress.level,skills.find(s=>s.level===this.progress.level));
    }
    this.events.save();
  }
  damage(enemy, amount, fromSkill=false, knockback=true) {
    if(enemy.hp<=0||enemy.submerged||enemy.arrival)return false;
    const armor=(enemy.type==='armor'||enemy.type==='kentro'&&enemy.wind>0) && !fromSkill ? .57 : 1;
    const hit=Math.max(1,Math.round(amount*armor));
    if(armor<1)this.sound('armor-deflect');
    const arena=enemy.arena;
    if(arena?.type==='mosa'&&arena.phase!=='fight')return false;
    const surfaceMosa=arena?.type==='mosa'&&!arena.underwater;
    enemy.hp=Math.max(surfaceMosa?Math.ceil(enemy.maxHp/2):0,enemy.hp-hit);
    enemy.hurt=.29;
    this.hits.push({x:enemy.x,label:hit,time:.72});
    this.coverFlash((enemy.x*3+this.hero.x)*.25,.48);
    if(surfaceMosa&&enemy.hp===Math.ceil(enemy.maxHp/2)){
      arena.beginDive(enemy);
      return true;
    }
    if(enemy.hp===0){
      enemy.dead=0;
      if(!enemy.decoy)this.gain(enemy.arena?(enemy.arena.pack?creatures[enemy.type].xp:Math.round(75+this.index*31)):creatures[enemy.type].xp);
      if(enemy.arena)enemy.arena.defeated(enemy);
      else{
        this.sound(creatures[enemy.type].size>2.3?'enemy-down-large':'enemy-down-small');
        this.emit('smoke',enemy.x,-.08,1.15);
        if(this.kills%5===4)this.items.push({x:enemy.x,type:0});
      }
      this.kills++;
      return true;
    }
    if(enemy.arena&&enemy.type==='cerato'&&!enemy.called&&enemy.hp<enemy.maxHp*.50){
      enemy.called=true;
      this.addEnemy('raptor',Math.min(enemy.arena.max,enemy.x+1),-1,.35,false,{support:enemy.arena,formation:1});
      this.addEnemy('small',Math.min(enemy.arena.max,enemy.x+1.5),-1,.60,false,{support:enemy.arena,formation:1});
      this.emit('warning',enemy.x,0,1.6,.8);
      this.sound('raptor-approach-right');
    }
    if(fromSkill){
      enemy.wind=0;enemy.swing=0;enemy.rest=enemy.boss?1.13:.78;
      if(knockback)enemy.x+=(enemy.formation??(enemy.x<this.hero.x?-1:1))*(enemy.boss?.24:.60);
    }
    return true;
  }
  coverFlash(x,y){
    const terrain=terrainAt(this.terrainIndex,x);
    if(terrain==='forest'||terrain==='fog'||terrain==='grass')this.emit('hit-flash',x,y,1,.19);
  }
  footsteps(actor,dt){
    if(this.waterDepth>.2||!actor.moving||actor.hidden||actor.submerged||actor.air>.12)return;
    actor.foot=(actor.foot??0)-dt;
    if(actor.foot>0)return;
    actor.foot=actor===this.hero?.30:.43;
    const terrain=terrainAt(this.terrainIndex,actor.x);
    if(terrain==='shallows'){
      this.emit('water',actor.x,-.02,actor===this.hero?.57:Math.min(1.10,creatures[actor.type].size*.36),.43);
      this.sound('footstep-shallow');
    }else if(actor===this.hero){
      const hard=['ridge','tunnel','cliff'].includes(terrain)||['ash','badlands'].includes(this.stage.biome);
      this.sound(terrain==='bridge'?'landing':hard?'footstep-rock':'footstep-soil');
    }
  }
  cast(index) {
    const s=skills[index],hero=this.hero;
    if(!s||this.encounter&&this.encounter.phase!=='fight'||s.level>this.progress.level||this.cooldowns[index]>0||hero.hp<=0||hero.skill>.15||this.over) return false;
    this.guardTime=0;
    this.sound(['skill-roar-start','skill-tail-start','skill-stomp-start','skill-light-roar-start'][index]);
    this.cooldowns[index]=s.cooldown;
    hero.skill=.64;
    hero.skillKind=index;
    hero.attack=0;
    hero.moving=false;
    if(index===2) hero.air=.12;
    hero.pending=index;
    return true;
  }
  strikeSkill(index) {
    const s=skills[index];
    const hero=this.hero;
    this.emit(s.effect,hero.x+([1.72,0,.55,3.15][index])*hero.face,[.51,.03,0,.48][index],[2.12,3.3,3.72,5.1][index],.72,hero.face===-1);
    if(index===2){this.emit('smoke',hero.x,0,3.05,.92);this.emit('shock',hero.x,0,3.9,.72);}
    if(index===1)this.emit('slash',hero.x,.21,2.2,.44,hero.face<0);
    let landed=false;
    for(const enemy of [...this.enemies]){
      const distance=(enemy.x-hero.x)*hero.face;
      if(enemy.hp<=0||Math.abs(distance)>s.range||((index===0||index===3)&&distance<-.25)) continue;
      landed=this.damage(enemy,skillPower(this.progress,index),true)||landed;
    }
    if(landed)this.sound(['skill-roar-hit','skill-tail-hit','skill-stomp-hit','skill-light-roar-hit'][index]);
  }
  step(dt) {
    if(this.finished) return;
    this.time+=dt;
    const hero=this.hero;
    if(this.over>0){
      this.over+=dt;
      this.advanceEffects(dt);
      if(this.over>.84) this.end(false);
      return;
    }
    this.advanceFossils(dt);
    this.shake=Math.max(0,this.shake-dt);
    if(!this.encounter)this.spawn();
    if(this.encounter?.step(dt)){
      this.footsteps(hero,dt);
      for(const enemy of this.enemies)if(enemy.hp>0)this.footsteps(enemy,dt);
      this.advanceEffects(dt);
      this.enemies=this.enemies.filter(e=>e.hp>0);
      if(this.encounter?.phase==='intro'&&this.encounter.entrance.elapsed>0)this.followFight(dt);
      return;
    }
    const wasCooling=this.cooldowns;
    this.cooldowns=wasCooling.map(t=>Math.max(0,t-dt));
    if(wasCooling.some((time,index)=>time>0&&this.cooldowns[index]===0))this.sound('skill-ready');
    this.guardTime=Math.max(0,this.guardTime-dt);
    this.guardCooldown=Math.max(0,this.guardCooldown-dt);
    hero.stagger=Math.max(0,(hero.stagger??0)-dt);
    hero.hurt=Math.max(0,hero.hurt-dt);
    hero.attack=Math.max(0,hero.attack-dt);
    hero.skill=Math.max(0,hero.skill-dt);
    hero.air=hero.skillKind===2 && hero.skill>.23 ? Math.sin((.64-hero.skill)/.41*Math.PI)*.5 : 0;
    if(hero.pending!==undefined&&hero.skill<=(hero.pending===2?.25:.51)){
      this.strikeSkill(hero.pending);
      delete hero.pending;
    }
    if(this.encounter?.phase==='dive'){this.advanceEffects(dt);return;}
    const alive=this.enemies.filter(e=>e.hp>0&&!e.submerged&&!e.arrival);
    const target=alive.reduce((nearest,e)=>Math.abs(e.x-hero.x)<Math.abs((nearest?.x??Infinity)-hero.x)?e:nearest,null);
    const reach=target?.arena?Math.max(1.69,bossGap(target)+.43):target?.support?1.30:1.15;
    const direction=target&&target.x<hero.x?-1:1;
    hero.moving=false;
    if(hero.skill<=0&&this.guardTime===0&&hero.stagger===0&&!hero.attack){
      if(target&&Math.abs(target.x-hero.x)<=reach){
        hero.face=direction;hero.attack=.57;
        this.sound('bite-action');
        if(this.damage(target,biteFor(this.progress.level)))this.sound(target.boss?'bite-hit-boss':'bite-hit');
        this.emit('slash',target.x,.36,.75,.25,hero.face<0);
      }else if(!this.encounter||target){
        hero.face=this.encounter?direction:1;
        const clearingFamiliarGround=hero.x<this.retryDistance&&!this.encounter;
        hero.moving=true;
        this.moveHero(hero.face*dt*this.stage.speed*(clearingFamiliarGround?1.28:1));
        if(!this.encounter)hero.x=Math.min(this.waypoint,hero.x);
      }
    }
    this.footsteps(hero,dt);
    for(const enemy of [...this.enemies]){
      if(enemy.dead!==undefined){enemy.dead+=dt;continue;}
      if(hero.hp<=0||this.encounter&&this.encounter.phase!=='fight') break;
      if(enemy.arrival)continue;
      this.updateEnemy(enemy,dt);
      if((enemy.arena||enemy.support)&&enemy.hp>0)this.keepArenaSpacing(enemy);
      this.footsteps(enemy,dt);
    }
    if(hero.hp<=0){
      this.over=dt;
      hero.air=0;
      this.emit('smoke',hero.x,-.04,1.8,.75);
    }
    for(const item of this.items){
      if(item.used||Math.abs(item.x-hero.x)>.66||hero.hp<=0) continue;
      item.used=true;
      const gained=item.type===2?14:3;
      this.gain(gained);
      this.hits.push({x:hero.x,label:'経験値 ＋'+gained,time:.96,heal:true});
      this.emit('light',hero.x,.13,1.1,.52);
    }
    this.enemies=this.enemies.filter(e=>!(e.dead>.85));
    this.items=this.items.filter(i=>!i.used&&i.x>hero.x-8);
    this.advanceEffects(dt);
    this.furthest=Math.max(hero.x,this.furthest);
    if(this.encounter){
      hero.x=Math.max(this.encounter.min,Math.min(this.encounter.max,hero.x));
      for(const enemy of this.enemies){
        if(!enemy.arrival&&enemy.hp>0&&(enemy.arena||enemy.support))this.keepArenaSpacing(enemy);
      }
      if(this.encounter.phase==='fight'&&!this.encounter.nextWaveAt&&this.encounter.units.every(e=>e.hp<=0)&&!this.enemies.some(e=>e.hp>0))this.encounter.finish();
      if(this.encounter.phase==='fight')this.followFight(dt);
    }else this.camera+=(hero.x-this.camera)*Math.min(1,dt*7);
  }
  moveHero(delta){
    const h=this.hero;
    const arena=this.encounter;
    if(!arena){h.x=Math.max(0,h.x+delta);return;}
    const direction=Math.sign(delta);
    let distance=Math.abs(delta);
    for(const enemy of this.enemies){
      if(enemy.hp<=0||enemy.submerged||enemy.arrival||enemy.formation!==direction||
         (enemy.arena!==arena&&enemy.support!==arena))continue;
      distance=Math.min(distance,Math.max(0,(enemy.x-h.x)*direction-bossGap(enemy)));
    }
    h.x=Math.max(arena.min,Math.min(arena.max,h.x+direction*distance));
  }
  keepArenaSpacing(enemy){
    const arena=enemy.arena??enemy.support;
    const x=Math.max(arena.min-.16,Math.min(arena.max,enemy.x));
    const edge=this.hero.x+enemy.formation*bossGap(enemy);
    enemy.x=enemy.formation>0?Math.max(x,edge):Math.min(x,edge);
  }
  followFight(dt){
    const e=this.encounter;
    const hero=this.hero.x;
    const live=e.units.filter(enemy=>enemy.hp>0&&!enemy.arrival);
    const targets=e.phase==='intro'?live.map(enemy=>enemy.entryX):
      live.map(enemy=>enemy.type==='mosa'&&enemy.submerged?e.origin+2.45:enemy.x);
    const midpoint=(Math.min(hero,...targets)+Math.max(hero,...targets))*.5;
    const introScene=e.phase==='intro'?e.entrance.scene:null;
    if(introScene==='compy'&&e.entrance.elapsed<.46)return;
    const center=introScene==='mosa'?e.origin+1.65:midpoint;
    const target=Math.max(0,center-(this.fightCenterOffset??1.55));
    const delta=target-this.camera;
    if(Math.abs(delta)>.045)this.camera+=(delta-Math.sign(delta)*.045)*(1-Math.exp(-dt*4.4));
  }
  progressPercent(){
    if(this.bigWon)return 100;
    if(this.midWon)return Math.max(46,Math.min(94,this.furthest/this.stage.length*94));
    return Math.min(45,this.furthest/this.stage.encounters[0].at*45);
  }
  advanceFossils(dt){
    for(const fossil of this.fossils){
      const prior=fossil.drop??0;
      fossil.age+=dt;
      if(fossil.release)fossil.drop=(fossil.drop??0)+dt;
      if(prior<.88&&(fossil.drop??0)>=.88&&fossil.release){
        if(fossil.underwater)this.sound('fossil-break');
        else if(fossil.water){this.emit('water',fossil.x-.7,0,2.9,.88);this.sound('mosa-bite-splash');}
        else this.sound('fossil-fall');
      }
    }
  }
  advanceEffects(dt){
    for(const effect of this.effects) effect.age+=dt;
    this.effects=this.effects.filter(effect=>effect.age<effect.duration);
    for(const hit of this.hits)hit.time-=dt;
    this.hits=this.hits.filter(hit=>hit.time>0);
  }
  updateEnemy(enemy,dt) {
    const hero=this.hero,type=creatures[enemy.type];
    if(specialMove(this,enemy,dt))return;
    const d=hero.x-enemy.x, distance=Math.abs(d);
    enemy.hurt=Math.max(0,enemy.hurt-dt);
    enemy.rest=Math.max(0,enemy.rest-dt);
    enemy.swing=Math.max(0,enemy.swing-dt);
    enemy.moving=false;
    if(enemy.leap>0){
      enemy.leap=Math.max(0,enemy.leap-dt);
      enemy.air=Math.sin(enemy.leap/.48*Math.PI)*.67;
      enemy.x+=enemy.face*dt*4.6;
      if(!enemy.leap) enemy.rest=.40;
      return;
    }
    const gap=enemy.arena||enemy.support?bossGap(enemy):0;
    const baseReach=type.ranged?(enemy.arena?1.92:3.05):type.reach+(enemy.boss?.59:type.rush?.54:.20);
    const attackReach=Math.max(gap+(enemy.type==='compy'?.70:.19),baseReach);
    const arena=enemy.arena;
    const raptorPack=arena?.type==='raptor'&&arena.pack;
    const swarm=arena?.type==='compy'&&!arena.decoy&&arena.pack;
    if(swarm&&!enemy.wind&&!enemy.swing){
      const stop=bossGap(enemy)+.09+(enemy.lineSlot??0)*.25;
      if(Math.abs(distance-stop)>.065){
        enemy.x+=enemy.formation*Math.sign(stop-distance)*Math.min(Math.abs(distance-stop),dt*2.30);
        enemy.moving=true;
        enemy.face=-enemy.formation;
        return;
      }
      if(enemy.lineSlot>=3)return;
    }
    const stand=raptorPack?gap+.26+(enemy.lineSlot??0)*.55:gap+.23+(enemy.packingOffset??0);
    if(raptorPack&&!enemy.wind&&!enemy.swing&&Math.abs(distance-stand)>.09){
      enemy.x+=enemy.formation*Math.sign(stand-distance)*Math.min(Math.abs(distance-stand),dt*(distance>stand?2.15:1.78));
      enemy.moving=true;
      return;
    }
    if(gap&&!raptorPack&&enemy.boss&&!enemy.wind&&!enemy.swing&&enemy.rest>0&&distance<stand-.04){
      enemy.x+=enemy.formation*Math.min(stand-distance,dt*1.45);
      enemy.moving=true;
      return;
    }
    if(enemy.wind>0){
      enemy.wind-=dt;
      if(enemy.wind>0) return;
      enemy.wind=0;
      if(enemy.arena?.role==='big'&&enemy.type==='dilo'&&!enemy.followup){
        enemy.followup=true;
        enemy.x+=enemy.face*Math.min(.27,distance*.15);
        enemy.rest=.38;
        this.sound('ground-scrape');
        return;
      }
      enemy.followup=false;
      enemy.swing=.32;
      enemy.rest=enemy.boss?(enemy.type==='theri'&&!enemy.second?.21:1.85):type.ranged?1.12:.64;
      if(enemy.type==='theri') {this.sound(enemy.second?'claw-final':'claw-first');enemy.second=!enemy.second;}
      if(enemy.type==='giga')this.sound('giga-bite');
      if(['carno','cerato','dilo'].includes(enemy.type))this.sound('charge');
      if(['para','trike','iguano'].includes(enemy.type))this.sound('body-slam');
      if(enemy.boss||type.rush) {
        enemy.x+=enemy.face*Math.min(distance*.60,enemy.boss?.98:.66,Math.max(0,distance-gap));
        this.emit('shock',enemy.x,.12,enemy.boss?2.05:1.48,.54,enemy.face<0);
      }
      if(type.ranged) this.emit('spray',enemy.x+enemy.face*distance*.6,.34,2.25,.49,enemy.face<0);
      if(Math.abs(hero.x-enemy.x)<attackReach+.24&&hero.air<.20){
        const pressure=this.stage.damageFactor*(enemy.boss?(enemy.type==='spino'?1.16:enemy.type==='allo'?.47:this.index===0?.34:enemy.type==='raptor'&&this.index===1?.43:enemy.type==='compy'?.45:enemy.type==='theri'?.49:enemy.type==='giga'?.52:.62):.84);
        const heavy=enemy.boss&&(
          ['carno','spino','giga','trike','armor','cerato'].includes(enemy.type)||
          enemy.type==='theri'&&!enemy.second||
          enemy.type==='dilo'
        );
        this.takeHit(enemy,Math.round(type.damage*pressure),heavy);
      }
      if(raptorPack&&enemy.hp>0)arena.raptorStruck(enemy);
      return;
    }
    if(enemy.swing>0) return;
    enemy.face=d<0?-1:1;
    if(!enemy.arena&&!enemy.support&&!(this.index===1&&this.completedMid)&&enemy.type==='raptor'&&!enemy.jumped&&distance<1.42&&distance>.7&&hero.x<enemy.x){
      enemy.leap=.48;enemy.jumped=true;return;
    }
    if(distance<=attackReach){
      const attackTurn=!raptorPack||enemy.lineSlot===0&&(enemy.formation===arena.raptorTurn||
        !arena.units.some(unit=>unit.hp>0&&unit.formation===arena.raptorTurn));
      if(!enemy.rest&&attackTurn){
        enemy.wind=type.wind*(enemy.boss?.94:.90);
        if(enemy.boss||type.rush)this.emit('warning',enemy.x,-.03,.92,enemy.wind);
        const cue={small:'enemy-pounce',carno:'ground-scrape',pachy:'headbutt',stego:'tail-whoosh',kentro:'tail-whoosh',armor:'club-impact',giga:'giga-breath',trike:'ground-scrape'}[enemy.type];
        if(cue)this.sound(cue,enemy.boss);
      }
    }else if(distance<4.7||enemy.x<hero.x){
      const pursuit=enemy.x<hero.x ? Math.max(type.speed,this.stage.speed*1.47) : type.speed;
      enemy.x+=enemy.face*dt*pursuit;
      enemy.moving=true;
      if(enemy.type==='giga'&&enemy.arena.battle-(enemy.lastStep??-1)>.7){this.sound('giga-step');enemy.lastStep=enemy.arena.battle;}
    }
  }
  end(win){
    this.finished=true;
    this.events.end(win);
  }
}
