import {Entrance} from './entrance.js?v=8';
import {creatures,biteFor} from './data.js?v=7';
export const bossNames={raptor:'ヴェロキラプトルの群れ',compy:'コンプソグナトゥスの大群',giga:'巨大ギガノトサウルス'};
export const boneOrder=['small','carno','pachy','raptor','stego','allo','trike','dilo','bary','spino','para','compy','kentro','theri','iguano','mosa','ovi','cerato','armor','giga'];

const packs={raptor:[2,2,2],compy:[6,6,7,7]};
export class Encounter {
  constructor(run,config){
    Object.assign(this,config);
    this.name=this.role==='big'?(bossNames[this.type]??creatures[this.type].name):creatures[this.type].name;
    this.decoy=this.role==='big'&&this.type==='compy';
    if(this.decoy)this.name=creatures.compy.name;
    this.run=run;
    this.elapsed=0;this.battle=0;this.phase='intro';this.wave=0;
    this.units=[];
    this.origin=run.hero.x;
    this.min=Math.max(0,this.origin-1.8);
    this.max=this.origin+4.6;
    this.pack=this.role==='big'?packs[this.type]:null;
    this.totalHp=Math.round(biteFor(run.stage.level)*(this.role==='mid'?(run.index===9?43:46):this.type==='spino'?101:this.type==='carno'?124:this.type==='raptor'?111:this.type==='compy'?117:this.type==='mosa'?62:86));
    this.hpLeft=this.totalHp;
    this.breakAge=0;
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
    const run=this.run;
    let n=this.pack?.[this.wave]??1;
    let hp=this.pack?Math.ceil(this.totalHp/this.pack.reduce((a,b)=>a+b,0)):this.totalHp;
    for(let j=0;j<n;j++){
      const left=this.type==='raptor'&&this.pack&&j%2===1;
      const step=this.pack?(.22+(j%3)*.33):0;
      const x=this.origin+(left?-1.12-step:(this.type==='giga'?3.5:2.45)+step);
      const enemy=run.addEnemy(this.type,x,left?1:-1,.48+j*.19,false,{hp,arena:this,bonus:this.role==='big',formation:left?-1:1});
      enemy.entryX=x;
      enemy.hidden=this.phase==='intro';
      if(this.type==='mosa'){enemy.submerged=true;enemy.phaseCue=null;}
      this.units.push(enemy);
    }
    if(this.pack&&this.phase!=='intro'){
      if(this.type==='raptor'){run.sound('raptor-approach-left');run.sound('raptor-approach-right');}
      else run.sound('compy-swarm');
    }
    this.wave++;
  }
  step(dt){
    const r=this.run,h=r.hero;
    this.elapsed+=dt;
    if(this.phase==='intro'){
      if(this.entrance.step(dt)){
        if(this.type==='mosa')this.battle=1.57;
        this.phase='fight';this.elapsed=0;r.events.refresh?.();
      }
      return true;
    }
    if(this.phase==='fight'){
      this.battle+=dt;
      if(this.nextWaveAt&&this.battle>=this.nextWaveAt){
        this.nextWaveAt=0;
        this.sendWave();
      }
      return false;
    }
    if(this.phase==='settle'){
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
      .every(bone=>bone.release&&(bone.drop??0)>=(bone.water?1.77:1.16));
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
    r.fossils.push({x:enemy.x,type:enemy.type,face:enemy.face,age:0,size:creatures[enemy.type].size*(enemy.type==='giga'?1.85:1),water:enemy.type==='mosa',release:enemy.type!=='giga',arena:this});
    if(this.units.some(e=>e.hp>0))return;
    if(enemy.decoy){this.finish();return;}
    if(this.pack&&this.wave<this.pack.length){
      this.nextWaveAt=this.battle+(this.type==='compy'?1.55:1.3);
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
    const past=this.pack?.slice(this.wave).reduce((a,b)=>a+b,0)??0;
    const n=this.pack?.reduce((a,b)=>a+b,0)??1;
    return Math.min(1,(this.units.reduce((a,e)=>a+e.hp,0)+past*Math.ceil(this.totalHp/n))/this.totalHp);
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
    const p=time%6.65;
    if(p<1.28){
      enemy.submerged=true;
      if(p>.56)cue('mosa-swell',true);
      return true;
    }
    enemy.submerged=false;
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
        cue('mosa-bite-splash');enemy.wind=0;enemy.swing=.37;enemy.x=Math.max(hero.x+1.26,enemy.x-.53);
        run.emit('water',enemy.x-1.25,.04,2.0,.64);
        if(Math.abs(enemy.x-hero.x)<2.78&&hero.air<.19)run.takeHit(enemy,Math.round(34*run.stage.damageFactor),true);
      }
      return true;
    }
    if(p<5.72){enemy.swing=Math.max(0,enemy.swing-dt);enemy.rest=.14;return true;}
    if(enemy.phaseCue!=='mosa-dive'){
      cue('mosa-dive');run.emit('water',enemy.x-1.1,0,1.6,.66);
    }
    enemy.submerged=true;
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
