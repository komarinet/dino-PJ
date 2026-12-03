import {Entrance} from './entrance.js?v=10';
import {creatures,biteFor,stages} from './data.js?v=10';
export const bossNames={raptor:'ヴェロキラプトルの群れ',compy:'コンプソグナトゥスの大群',giga:'巨大ギガノトサウルス'};
export const boneOrder=['small','carno','pachy','raptor','stego','allo','trike','dilo','bary','spino','para','compy','kentro','theri','iguano','mosa','ovi','cerato','armor','giga'];

const packs={raptor:[2,3,4,5],compy:[6,6,7,7]};
const approach=(from,to,step)=>from+Math.max(-step,Math.min(step,to-from));
const bodyWidths={raptor:1.06,compy:.86,mosa:1.92,giga:2.20,stego:1.77,trike:1.65};
export const bossGap=enemy=>bodyWidths[enemy.type]??(.58+creatures[enemy.type].size*.27);

export class Encounter {
  constructor(run,config){
    Object.assign(this,config);
    this.name=this.role==='big'?(bossNames[this.type]??creatures[this.type].name):creatures[this.type].name;
    this.decoy=!this.training&&this.role==='big'&&this.type==='compy';
    if(this.decoy)this.name=creatures.compy.name;
    this.run=run;
    this.elapsed=0;this.battle=0;this.phase='intro';this.wave=0;
    this.units=[];
    this.origin=run.hero.x;
    this.min=Math.max(0,this.origin-(this.type==='raptor'?4.0:1.8));
    this.max=this.origin+4.6;
    this.pack=this.role==='big'?packs[this.type]:null;
    this.totalHp=Math.round(biteFor(run.stage.level)*(this.role==='mid'?(run.index===9?43:46):this.type==='spino'?101:this.type==='carno'?124:this.type==='raptor'?111:this.type==='compy'?117:this.type==='mosa'?62:86));
    if(this.training){
      const scale=this.role==='mid'?18:this.pack?39:30;
      this.totalHp=Math.round(biteFor(Math.max(stages[this.sourceStage].level,run.progress.level-1))*scale);
    }
    this.packSize=this.pack?.reduce((sum,count)=>sum+count,0)??1;
    this.raptorTurn=1;
    run.guardTime=0;run.hero.moving=false;run.hero.skill=0;run.hero.attack=0;run.hero.air=0;run.hero.hurt=0;run.hero.stagger=0;
    delete run.hero.pending;
    if(this.decoy){
      const x=this.origin+2.15;
      const hp=biteFor(run.progress.level)*2;
      this.units.push(run.addEnemy(this.type,x,-1,1.4,false,{hp,arena:this,formation:1,entryX:x,hidden:true,decoy:true}));
    }else this.sendWave();
    this.entrance=new Entrance(this);
  }
  sendWave(){
    const r=this.run;
    const count=this.pack?.[this.wave]??1;
    const columns={1:0,[-1]:0};
    for(let i=0;i<count;i++){
      const side=this.type==='raptor'&&this.pack&&(i+Number(count===5))%2===1?-1:1;
      const order=columns[side]++;
      const distance=this.type==='raptor'?1.52+order*.53:this.type==='giga'?3.5:2.45+(this.pack?.15+order*.32:0);
      const x=this.origin+side*distance;
      const hp=Math.floor(this.totalHp/this.packSize)+Number(this.units.length<this.totalHp%this.packSize);
      const enemy=r.addEnemy(this.type,x,-side,.48+i*.19,false,{
        hp,arena:this,bonus:this.role==='big',formation:side,entryX:x,hidden:this.phase==='intro',
        rotationOrder:order,lane:this.pack?(order%3)*.16:0,lineSlot:order,
      });
      if(this.type==='mosa'){enemy.submerged=true;enemy.phaseCue=null;}
      if(this.phase==='reinforcements'||this.type==='compy'&&this.phase==='fight'){
        const edge=side<0?r.camera-(r.viewLeft??3):r.exitAt;
        enemy.x=edge+side*(1.65+order*.57);
        enemy.arrival={delay:(this.type==='raptor'?(side===this.raptorTurn?.22:.59):.05)+order*.11};
        enemy.hidden=true;
      }
      this.units.push(enemy);
    }
    this.wave++;
  }
  advanceArrivals(dt){
    const r=this.run;
    for(const enemy of this.units){
      if(!enemy.arrival)continue;
      enemy.arrival.delay-=dt;
      if(enemy.arrival.delay>0)continue;
      enemy.hidden=false;
      const ideal=enemy.formation===1?Math.max(enemy.entryX,r.hero.x+bossGap(enemy)+.18):
        Math.min(enemy.entryX,r.hero.x-bossGap(enemy)-.18);
      enemy.x=approach(enemy.x,ideal,dt*(this.type==='raptor'?11.3:9));
      enemy.moving=true;
      if(Math.abs(enemy.x-ideal)<.001){
        enemy.arrival=null;
        enemy.rest=.36;
      }
    }
  }
  organizeRaptors(dt){
    for(const side of [-1,1]){
      const line=this.units.filter(u=>u.hp>0&&u.formation===side&&!u.arrival)
        .sort((a,b)=>a.rotationOrder-b.rotationOrder);
      for(const [i,unit] of line.entries()){
        unit.lineSlot=i;
        unit.lane=approach(unit.lane,(i%3)*.16,dt*.57);
      }
    }
  }
  organizeCompys(dt){
    const line=this.units.filter(unit=>unit.hp>0&&!unit.arrival);
    for(const [i,unit] of line.entries()){
      unit.lineSlot=i;
      unit.lane=approach(unit.lane,(i%3)*.23,dt*.56);
    }
  }
  beginDive(enemy){
    const r=this.run,h=r.hero;
    this.phase='dive';this.elapsed=0;
    this.waterStart=h.x;
    this.mosa=enemy;
    r.guardTime=0;
    h.attack=0;h.skill=0;h.stagger=0;h.hurt=0;h.moving=false;h.face=1;
    delete h.pending;
    enemy.wind=0;enemy.swing=0;enemy.submerged=false;
    r.emit('water',h.x+.65,.05,3.04,.82);
    r.sound('mosa-bite-splash',true);
    r.shake=.32;
    r.events.refresh?.();
  }
  raptorStruck(enemy){
    const side=enemy.formation;
    const same=this.units.filter(u=>u.hp>0&&u.formation===side);
    enemy.rotationOrder=Math.max(enemy.rotationOrder,...same.map(u=>u.rotationOrder))+1;
    this.raptorTurn=this.units.some(u=>u.hp>0&&u.formation===-side)?-side:side;
  }
  step(dt){
    const r=this.run,h=r.hero;
    this.elapsed+=dt;
    if(this.phase==='intro'){
      if(this.entrance.step(dt)){
        if(this.type==='mosa'){this.battle=1.57;this.units[0].submerged=false;}
        this.phase='fight';this.elapsed=0;r.events.refresh?.();
      }
      return true;
    }
    if(this.phase==='reinforcements'){
      this.advanceArrivals(dt);
      if(this.elapsed>=.34&&!this.warningPlayed){
        this.warningPlayed=true;
        r.sound(this.raptorTurn<0?'raptor-approach-right':'raptor-approach-left',true);
      }
      if(this.units.every(unit=>!unit.arrival)){
        this.phase='fight';this.elapsed=0;
        r.events.refresh?.();
      }
      return true;
    }
    if(this.phase==='fight'){
      this.battle+=dt;
      if(this.nextWaveAt&&this.battle>=this.nextWaveAt){
        this.nextWaveAt=null;
        if(this.type==='raptor'){
          this.phase='reinforcements';this.elapsed=0;this.warningPlayed=false;
          this.raptorTurn=this.wave%2===0?1:-1;
          h.face=this.raptorTurn;h.moving=false;h.attack=0;h.air=0;
          r.sound(h.face<0?'raptor-approach-left':'raptor-approach-right',true);
          this.sendWave();
          r.events.refresh?.();
          return true;
        }
        this.sendWave();
        r.sound('compy-swarm');
      }
      if(this.type==='compy'&&!this.decoy&&this.pack&&this.wave<this.pack.length&&!this.nextWaveAt&&
         this.units.filter(unit=>unit.hp>0).length<=2)this.nextWaveAt=this.battle+.28;
      this.advanceArrivals(dt);
      if(this.type==='raptor'&&this.pack)this.organizeRaptors(dt);
      if(this.type==='compy'&&this.pack&&!this.decoy)this.organizeCompys(dt);
      return false;
    }
    if(this.phase==='dive'){
      const p=Math.min(1,this.elapsed/1.75);
      const enemy=this.mosa;
      r.waterDepth=p*p*(3-2*p);
      h.aquatic=true;enemy.aquatic=true;
      h.angle=Math.sin(Math.PI*p)*.46;
      h.x=approach(h.x,this.waterStart+1.1,dt*1.1);
      enemy.x=approach(enemy.x,h.x+2.18,dt*1.25);
      h.moving=true;enemy.moving=true;
      r.followFight(dt);
      if(p===1){
        this.phase='fight';this.elapsed=0;this.waterStartAt=this.battle;
        this.underwater=true;
        delete h.angle;
        enemy.phaseCue=null;
        r.events.refresh?.();
      }
      return true;
    }
    if(this.phase==='resurface'){
      const p=Math.min(1,this.elapsed/1.54);
      r.waterDepth=1-p*p*(3-2*p);
      h.angle=-Math.sin(p*Math.PI)*.55;
      h.moving=true;h.face=-1;
      h.x=approach(h.x,this.waterStart-.22,dt*1.25);
      r.followFight(dt);
      if(p>=.68&&!this.shoreSplash){
        this.shoreSplash=true;
        r.emit('water',h.x,.07,2.5,.81);
        r.sound('mosa-surface',true);
      }
      if(p===1){
        this.underwater=false;h.aquatic=false;delete h.angle;
        r.waterDepth=0;
        this.startVictoryRoar();
      }
      return true;
    }
    if(this.phase==='settle'){
      if(this.underwater){
        const fossil=r.fossils.find(bone=>bone.arena===this);
        if(fossil&&this.elapsed>=1.02)fossil.release=true;
        if(this.bonesLanded()){
          this.phase='resurface';this.elapsed=0;
          r.sound('mosa-dive');
        }
        return true;
      }
      if(this.type==='giga'){
        if(this.elapsed>.48&&this.elapsed<.74){h.face=1;h.moving=true;h.x=Math.max(this.min,h.x-dt*2.7);}
        if(this.elapsed>=.74){h.face=1;h.moving=true;h.x+=dt*8.5;}
        const fossil=r.fossils.find(f=>f.arena===this);
        if(fossil&&h.x>=fossil.x-1.32){
          fossil.release=true;fossil.drop=.38;
          r.emit('shock',fossil.x-1,0,4.3,.64);
          r.shake=.48;r.sound('club-impact');r.sound('fossil-break');
          this.elapsed=0;this.phase='debris';h.moving=false;
        }
      }else if(this.role==='mid'){
        if(this.elapsed>=1.15){this.elapsed=0;this.phase='walk';}
      }else if(this.bonesLanded())this.startVictoryRoar();
      return true;
    }
    if(this.phase==='debris'){
      if(this.bonesLanded())this.startVictoryRoar();
      return true;
    }
    if(this.phase==='roar'){
      h.victoryRoar=Math.max(0,.84-this.elapsed);
      if(this.elapsed>=.98){this.phase='walk';this.elapsed=0;}
      return true;
    }
    if(this.phase==='walk'){
      if(this.training&&this.elapsed>=.63){
        r.clearTrainingBoss();
        return true;
      }
      h.face=1;h.moving=true;h.x+=dt*3.55;
      const bone=r.fossils.find(f=>!f.water&&f.arena===this&&Math.abs(f.x-h.x)<1.17);
      h.air=bone?Math.cos((h.x-bone.x)/1.17*Math.PI/2)*.27:0;
      if(this.role==='mid'&&h.x>=this.origin+4.6){
        r.completedMid=true;
        r.encounter=null;
        h.air=0;
        r.events.refresh?.();
      }else if(this.decoy&&h.x>=r.exitAt-Math.min(2.6,(r.viewExit??9)*.31)){
        h.moving=false;h.air=0;
        this.revealSwarm();
      }else if(this.role==='big'&&h.x>=r.exitAt){
        r.finishHealth=h.hp/h.maxHp;
        r.gain(82+r.index*17);
        h.hp=h.maxHp;h.air=0;
        r.sound('stage-clear',true);
        r.end(true);
      }
      return true;
    }
    return true;
  }
  bonesLanded(){
    return this.run.fossils
      .filter(bone=>bone.arena===this)
      .every(bone=>bone.release&&(bone.drop??0)>=(bone.underwater?1.56:bone.water?1.77:1.16));
  }
  startVictoryRoar(){
    const r=this.run,h=r.hero;
    this.phase='roar';this.elapsed=0;
    h.face=1;h.air=0;h.moving=false;h.victoryRoar=.84;
    r.emit('roar',h.x+1,.68,1.92,.80);
    r.sound('skill-roar-start',true);
  }
  revealSwarm(){
    this.retreatFrom=this.run.hero.x;
    this.decoy=false;
    this.name=bossNames.compy;
    this.phase='intro';this.elapsed=0;this.battle=0;
    this.units=[];
    this.sendWave();
    this.entrance=new Entrance(this);
    this.run.events.refresh?.();
  }
  defeated(enemy){
    const r=this.run;
    r.fossils.push({x:enemy.x,type:enemy.type,face:enemy.face,age:0,size:creatures[enemy.type].size*(enemy.type==='giga'?1.85:1),water:enemy.type==='mosa',underwater:this.underwater,release:enemy.type!=='giga'&&!this.underwater,arena:this});
    if(this.units.some(e=>e.hp>0))return;
    if(enemy.decoy){this.finish();return;}
    if(this.pack&&this.wave<this.pack.length){
      this.nextWaveAt??=this.battle+(this.type==='compy'?.28:.48);
      return;
    }
    if(r.enemies.some(e=>e.hp>0&&e.support===this))return;
    this.finish();
  }
  finish(){
    if(this.phase!=='fight')return;
    const r=this.run;
    this.phase='settle';this.elapsed=0;
    r.hero.moving=false;r.hero.air=0;r.hero.skill=0;r.hero.attack=0;
    delete r.hero.pending;
    if(this.role==='mid'){r.midWon=true;r.sound('miniboss-defeat');r.sound('progress-mark');}
    else{
      if(!this.decoy)r.bigWon=true;
      r.sound('boss-defeat',true);
    }
    r.events.refresh?.();
  }
  get fraction(){
    if(this.decoy)return this.units[0].hp/this.units[0].maxHp;
    const remaining=this.packSize-this.units.length;
    const hp=remaining*Math.floor(this.totalHp/this.packSize)+Math.max(0,this.totalHp%this.packSize-this.units.length);
    return (this.units.reduce((sum,unit)=>sum+unit.hp,0)+hp)/this.totalHp;
  }
}

export function specialMove(run,enemy,dt){
  if(!enemy.arena)return false;
  const time=enemy.arena.battle;
  const hero=run.hero;
  const cue=(id,urgent=false)=>{
    if(enemy.phaseCue===id)return;
    enemy.phaseCue=id;
    run.sound(id,urgent);
  };
  if(enemy.type==='mosa'){
    if(enemy.arena.underwater){
      const p=(time-enemy.arena.waterStartAt)%4.65;
      enemy.submerged=false;
      enemy.hurt=Math.max(0,enemy.hurt-dt);
      enemy.face=-1;
      enemy.moving=p<.68||p>=3.46;
      enemy.wind=p>=1.48&&p<2.52?2.52-p:0;
      enemy.swing=p>=2.52&&p<2.85?2.85-p:0;
      if(p<.68){
        enemy.x=approach(enemy.x,hero.x+2.6,dt*1.60);
        cue('mosa-taunt-breath');
      }else if(p>=1.48&&p<2.52){
        cue('mosa-bite-warning',true);
      }else if(p>=2.52&&p<2.85){
        enemy.x=approach(enemy.x,hero.x+bossGap(enemy),dt*4.9);
        if(enemy.phaseCue!=='mosa-bite-splash'){
          cue('mosa-bite-splash');
          run.emit('shock',hero.x+.8,.31,1.5,.44);
          if(enemy.x-hero.x<2.8)run.takeHit(enemy,Math.round(30*run.stage.damageFactor),true);
        }
      }else if(p>=3.46){
        enemy.x=approach(enemy.x,hero.x+2.72,dt*.86);
      }else if(p>=2.85){
        cue('mosa-taunt-breath');
      }
      return true;
    }
    const p=time%6.65;
    if(p<1.28){
      enemy.submerged=true;enemy.rise=0;enemy.wind=0;
      if(p>.56)cue('mosa-swell',true);
      return true;
    }
    enemy.submerged=false;
    enemy.rise=p<1.56?Math.min(1,(p-1.28)/.28):p>5.47?Math.max(0,(5.72-p)/.25):1;
    enemy.hurt=Math.max(0,enemy.hurt-dt);
    if(p<1.56){
      cue('mosa-surface',true);
      if(enemy.arena.battle-(enemy.lastSplash??-1)>.24){run.emit('water',enemy.x-1.1,.07,1.04,.28);enemy.lastSplash=time;}
      return true;
    }
    enemy.x=Math.min(enemy.x,enemy.arena.origin+2.45);
    if(p<3.16){
      cue('mosa-taunt-breath');
      enemy.rest=.14;
      return true;
    }
    if(p<4.03){cue('mosa-bite-warning',true);enemy.wind=Math.max(.02,4.03-p);return true;}
    if(p<4.46){
      if(enemy.phaseCue!=='mosa-bite-splash'){
        cue('mosa-bite-splash');enemy.wind=0;enemy.swing=.37;enemy.x=Math.max(hero.x+bossGap(enemy),enemy.x-.53);
        run.emit('water',enemy.x-1.25,.04,2.0,.64);
        if(Math.abs(enemy.x-hero.x)<2.78&&hero.air<.19)run.takeHit(enemy,Math.round(34*run.stage.damageFactor),true);
      }
      return true;
    }
    if(p<5.72){enemy.swing=Math.max(0,enemy.swing-dt);enemy.rest=.14;return true;}
    if(enemy.phaseCue!=='mosa-dive'){
      cue('mosa-dive');run.emit('water',enemy.x-1.1,0,1.6,.66);
    }
    enemy.submerged=true;enemy.wind=0;
    return true;
  }
  if(enemy.type==='spino'){
    const p=time%7.1;
    if(p<1.68){
      if(p<.40)cue('water-retreat',true);
      enemy.x=Math.min(enemy.arena.max,enemy.x+dt*.69);
      enemy.moving=true;enemy.wind=0;
      return true;
    }
    if(p<2.2&&enemy.phaseCue!=='spino-shore-step'){
      cue('spino-shore-step',true);run.emit('water',enemy.x,0,1.84,.63);
    }
  }
  if(enemy.type==='allo'){
    const p=time%8.5;
    if(p<1.65){
      cue(p<.85?'volcano-rumble':'volcano-eruption',true);
      if(p>.85&&time-(enemy.lastBlast??-1)>.32){run.emit('blast',enemy.arena.origin+3,0,2.2,.59);enemy.lastBlast=time;}
      enemy.x=Math.min(enemy.arena.max,enemy.x+dt*.70);enemy.wind=0;
      return true;
    }
    if(p<2.05)cue('volcano-subside');
  }
  if(enemy.type==='ovi'&&time%5.15<.7){
    if(enemy.phaseCue!=='enemy-pounce')cue('enemy-pounce');
    enemy.air=Math.sin(time%5.15/.7*Math.PI)*.52;
    return true;
  }
  if(enemy.type==='ovi'&&enemy.air>0){enemy.air=0;cue('landing');enemy.rest=.81;}
  return false;
}
