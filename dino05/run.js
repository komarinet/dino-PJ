import {creatures,skills,stages,xpFor,healthFor,biteFor} from './data.js?v=4';
import {POINTS_PER_LEVEL,skillPower} from './upgrade.js?v=4';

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
  spawn() {
    while(this.waves.length&&this.waves[0][0]<this.hero.x+7){
      const [x,type,count=1]=this.waves.shift();
      const stats=creatures[type];
      const boss=type==='carno'||type==='allo'||type==='spino';
      for(let i=0;i<count;i++){
        const hp=Math.round(stats.hp*(this.stage.bonus??1));
        this.enemies.push({type,x:x+i*.68,face:-1,hp,maxHp:hp,boss,wind:0,swing:0,hurt:0,rest:.2+i*.22,air:0});
      }
    }
    while(this.springs.length&&this.springs[0]<this.hero.x+7) this.items.push({type:1,x:this.springs.shift(),spring:true});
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
  damage(enemy, amount, fromSkill=false) {
    const armor=enemy.type==='armor' && !fromSkill ? .66 : 1;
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
    if(fromSkill){
      enemy.wind=0;enemy.swing=0;enemy.rest=enemy.boss?1.25:1;
      enemy.x+=(enemy.x<this.hero.x?-1:1)*(enemy.boss?.24:.60);
    }
  }
  cast(index) {
    const s=skills[index],hero=this.hero;
    if(!s||s.level>this.progress.level||this.cooldowns[index]>0||hero.hp<=0||hero.skill>.15||this.over) return false;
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
    if(index===2) this.emit('smoke',hero.x,0,3.05,.92);
    for(const enemy of this.enemies){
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
    if(hero.skill<=0){
      if(target&&Math.abs(target.x-hero.x)<=heroReach){
        if(!hero.attack){
          hero.face=target.x>=hero.x?1:-1;
          hero.attack=.50;
          this.damage(target,biteFor(this.progress.level));
          this.emit('light',target.x,.31,.49,.27);
        }
      }else if(!hero.attack){
        hero.face=1;
        hero.moving=true;
        const clearingFamiliarGround=hero.x<this.retryDistance;
        hero.x+=dt*this.stage.speed*(clearingFamiliarGround?1.28:1);
      }
    }
    for(const enemy of this.enemies){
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
        hero.hp=Math.min(hero.maxHp,hero.hp+Math.ceil(hero.maxHp*.27));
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
      this.gain(18+this.index*12);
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
    if(enemy.wind>0){
      enemy.wind-=dt;
      if(enemy.wind>0) return;
      enemy.wind=0;
      enemy.swing=.40;
      enemy.rest=enemy.boss?.95:.73;
      if(enemy.boss) {
        enemy.x+=enemy.face*Math.min(distance*.7,1.02);
        this.emit('smoke',enemy.x,-.05,1.47,.65);
      }
      if(Math.abs(hero.x-enemy.x)<type.reach+(enemy.boss?.55:.28)&&hero.air<.19){
        const hit=Math.round(type.damage*(this.stage.bonus??1));
        hero.hp=Math.max(0,hero.hp-hit);hero.hurt=.29;
        this.emit('light',hero.x,.34,.49,.26);
        this.hits.push({x:hero.x,label:hit,time:.70,hero:true});
      }
      return;
    }
    if(enemy.swing>0) return;
    enemy.face=d<0?-1:1;
    if(enemy.type==='raptor'&&!enemy.jumped&&distance<1.42&&distance>.7&&hero.x<enemy.x){
      enemy.leap=.48;enemy.jumped=true;return;
    }
    if(distance<=type.reach||(enemy.boss&&distance<=type.reach+.59)){
      if(!enemy.rest){
        enemy.wind=type.wind;
        if(enemy.boss) this.emit('smoke',enemy.x,-.04,.85,.45);
      }
    }else if(distance<4.7){
      enemy.x+=enemy.face*dt*type.speed;
      enemy.moving=true;
    }
  }
  end(win){
    this.finished=true;
    this.events.end(win);
  }
}
