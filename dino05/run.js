import {creatures,skills,stages,xpFor,healthFor,biteFor} from './data.js?v=5';
import {POINTS_PER_LEVEL,skillPower} from './upgrade.js?v=5';

export class Run {
  constructor(index, progress, events) {
    this.index=index;
    this.stage=stages[index];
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
    this.springs=[...this.stage.springs];
  }
  emit(key,x,y,size,duration=.7,flip=false){
    this.effects.push({key,x,y,size,duration,flip,age:0});
  }
  addEnemy(type,x,face,rest,reinforce=false){
    const stats=creatures[type];
    const boss=Boolean(stats.boss)||['carno','allo','spino'].includes(type);
    const hp=Math.round(stats.hp*(this.stage.hpFactor??this.stage.bonus??1));
    this.enemies.push({type,x,face,hp,maxHp:hp,boss,wind:0,swing:0,hurt:0,rest,air:0,reinforce});
  }
  spawn() {
    while(this.waves.length&&this.waves[0][0]<this.hero.x+7){
      const [x,type,count=1,rear=false,reinforce=false]=this.waves.shift();
      for(let i=0;i<count;i++){
        const position=rear?this.hero.x-.85-i*.38:x+i*.68;
        this.addEnemy(type,position,rear?1:-1,.13+i*.14,reinforce);
      }
      if(rear) this.emit('warning',this.hero.x-1.28,.02,1.3,.76);
    }
    while(this.springs.length&&this.springs[0]<this.hero.x+7) this.items.push({type:1,x:this.springs.shift(),spring:true});
  }
  guard(){
    if(this.finished||this.over||this.guardCooldown>0||this.hero.skill>.28||this.hero.hp<=0) return false;
    this.guardTime=.76;
    this.guardCooldown=4.4;
    this.hero.attack=0;
    this.emit('guard',this.hero.x,.28,1.7,.48);
    return true;
  }
  takeHit(enemy,raw){
    const hero=this.hero;
    if(this.guardTime>0){
      this.blocks++;
      if(this.guardTime>.49){
        this.emit('counter',hero.x,.34,1.8,.54);
        this.hits.push({x:hero.x,label:'見切り',time:.81,heal:true});
        this.guardTime=.38;
        this.damage(enemy,Math.round(biteFor(this.progress.level)*1.02),true,false);
        return;
      }
      this.emit('guard',hero.x,.33,1.58,.50);
      raw=Math.ceil(raw*.24);
    }else{
      hero.hurt=.28;
      hero.stagger=enemy.boss?.23:.10;
      const push=enemy.boss?.63:creatures[enemy.type].rush?.46:.20;
      hero.x=Math.max(0,hero.x+(enemy.x>hero.x?-1:1)*push);
      this.emit('impact',hero.x,.24,enemy.boss?1.56:.82,.45,enemy.face<0);
    }
    hero.hp=Math.max(0,hero.hp-raw);
    this.received+=raw;
    this.hits.push({x:hero.x,label:raw,time:.70,hero:true});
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
      hero.hp=Math.min(nextHealth,hero.hp+(nextHealth-hero.maxHp)+12);
      hero.maxHp=nextHealth;
      this.emit('light',hero.x,0,2.4,.92);
      this.events.level(this.progress.level,skills.find(s=>s.level===this.progress.level));
    }
    this.events.save();
  }
  damage(enemy, amount, fromSkill=false, knockback=true) {
    const armor=enemy.type==='armor' && !fromSkill ? .60 : 1;
    const hit=Math.round(amount*armor);
    enemy.hp=Math.max(0,enemy.hp-hit);
    enemy.hurt=.29;
    this.hits.push({x:enemy.x,label:hit,time:.72});
    if(enemy.hp===0){
      enemy.dead=0;
      this.gain(creatures[enemy.type].xp);
      this.emit('smoke',enemy.x,-.08,1.15);
      if(enemy.boss) this.emit('blast',enemy.x,0,2.5,.85);
      if(enemy.boss || this.kills%5===4) this.items.push({x:enemy.x,type:enemy.boss?2:0});
      this.kills++;
      return;
    }
    if(enemy.reinforce&&!enemy.called&&enemy.hp<=enemy.maxHp*.53){
      enemy.called=true;
      const rear=this.stage.milestone;
      this.addEnemy('dilo',this.hero.x+(rear?-1.95:3.25),rear?1:-1,.34);
      this.addEnemy('raptor',enemy.x+2.4,-1,.49);
      this.emit('warning',this.hero.x+(rear?-2.5:2.4),0,1.75,.95);
    }
    if(fromSkill){
      enemy.wind=0;enemy.swing=0;enemy.rest=enemy.boss?1.13:.78;
      if(knockback)enemy.x+=(enemy.x<this.hero.x?-1:1)*(enemy.boss?.24:.60);
    }
  }
  cast(index) {
    const s=skills[index],hero=this.hero;
    if(!s||s.level>this.progress.level||this.cooldowns[index]>0||hero.hp<=0||hero.skill>.15||this.over) return false;
    this.guardTime=0;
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
    for(const enemy of [...this.enemies]){
      const distance=(enemy.x-hero.x)*hero.face;
      if(enemy.hp<=0||Math.abs(distance)>s.range||((index===0||index===3)&&distance<-.25)) continue;
      this.damage(enemy,skillPower(this.progress,index),true);
    }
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
    this.spawn();
    this.cooldowns=this.cooldowns.map(t=>Math.max(0,t-dt));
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
    const alive=this.enemies.filter(e=>e.hp>0);
    const target=alive.reduce((nearest,e)=>Math.abs(e.x-hero.x)<Math.abs((nearest?.x??Infinity)-hero.x)?e:nearest,null);
    const heroReach=target?.boss?1.69:1.15;
    hero.moving=false;
    if(hero.skill<=0&&this.guardTime===0&&hero.stagger===0){
      if(target&&Math.abs(target.x-hero.x)<=heroReach){
        if(!hero.attack){
          hero.face=target.x>=hero.x?1:-1;
          hero.attack=.57;
          this.damage(target,biteFor(this.progress.level));
          this.emit('slash',target.x,.36,.75,.25,hero.face<0);
        }
      }else if(!hero.attack){
        hero.face=1;
        hero.moving=true;
        const clearingFamiliarGround=hero.x<this.retryDistance;
        hero.x=Math.min(this.stage.length,hero.x+dt*this.stage.speed*(clearingFamiliarGround?1.28:1));
      }
    }
    for(const enemy of [...this.enemies]){
      if(enemy.dead!==undefined){enemy.dead+=dt;continue;}
      if(hero.hp<=0) break;
      this.updateEnemy(enemy,dt);
    }
    if(hero.hp<=0){
      this.over=dt;
      hero.air=0;
      this.emit('smoke',hero.x,-.04,1.8,.75);
    }
    for(const item of this.items){
      if(item.used||Math.abs(item.x-hero.x)>.66||hero.hp<=0) continue;
      item.used=true;
      if(item.type===1){
        hero.hp=Math.min(hero.maxHp,hero.hp+Math.ceil(hero.maxHp*(this.index<5?.27:.31)));
        this.hits.push({x:hero.x,label:'回復',time:.8,heal:true});
        this.emit('water',hero.x+.25,-.08,1.76,1);
      } else {
        this.gain(item.type===2?14:3);
        this.emit('light',hero.x,.13,1.1,.52);
      }
    }
    this.enemies=this.enemies.filter(e=>!(e.dead>.85));
    this.items=this.items.filter(i=>!i.used&&i.x>hero.x-8);
    this.advanceEffects(dt);
    for(const h of this.hits) h.time-=dt;
    this.hits=this.hits.filter(h=>h.time>0);
    this.furthest=Math.max(hero.x,this.furthest);
    this.camera+=(hero.x-this.camera)*Math.min(1,dt*7);
    if(hero.hp>0&&hero.x>=this.stage.length&&this.waves.length===0&&!this.enemies.some(e=>e.hp>0)){
      this.gain(18+this.index*12+(this.stage.milestone?120:0));
      this.end(true);
    }
  }
  advanceEffects(dt){
    for(const effect of this.effects) effect.age+=dt;
    this.effects=this.effects.filter(effect=>effect.age<effect.duration);
  }
  updateEnemy(enemy,dt) {
    const hero=this.hero,type=creatures[enemy.type];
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
    const attackReach=type.ranged?3.05:type.reach+(enemy.boss?.59:type.rush?.54:.20);
    if(enemy.wind>0){
      enemy.wind-=dt;
      if(enemy.wind>0) return;
      enemy.wind=0;
      enemy.swing=.32;
      enemy.rest=enemy.boss?.67:type.ranged?1.12:.64;
      if(enemy.boss||type.rush) {
        enemy.x+=enemy.face*Math.min(distance*.60,enemy.boss?.98:.66);
        this.emit('shock',enemy.x,.12,enemy.boss?2.05:1.48,.54,enemy.face<0);
      }
      if(type.ranged) this.emit('spray',enemy.x+enemy.face*distance*.6,.34,2.25,.49,enemy.face<0);
      if(Math.abs(hero.x-enemy.x)<attackReach+.24&&hero.air<.20){
        const pressure=this.stage.damageFactor??(this.stage.bonus??1)*(this.index===0?1:1.07);
        this.takeHit(enemy,Math.round(type.damage*pressure));
      }
      return;
    }
    if(enemy.swing>0) return;
    enemy.face=d<0?-1:1;
    if(enemy.type==='raptor'&&!enemy.jumped&&distance<1.42&&distance>.7&&hero.x<enemy.x){
      enemy.leap=.48;enemy.jumped=true;return;
    }
    if(distance<=attackReach){
      if(!enemy.rest){
        enemy.wind=type.wind*(enemy.boss?.94:.90);
        if(enemy.boss||type.rush)this.emit('warning',enemy.x,-.03,.92,enemy.wind);
      }
    }else if(distance<4.7||enemy.x<hero.x){
      const pursuit=enemy.x<hero.x ? Math.max(type.speed,this.stage.speed*1.47) : type.speed;
      enemy.x+=enemy.face*dt*pursuit;
      enemy.moving=true;
    }
  }
  end(win){
    this.finished=true;
    this.events.end(win);
  }
}
