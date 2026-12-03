import {stages} from './data.js?v=10';
import {Run} from './run.js?v=10';
import {Encounter} from './encounters.js?v=10';

export const clearedStages=progress=>stages.flatMap((_,i)=>progress?.best?.[i]===100||i<(progress?.next??0)?[i]:[]);

function shuffle(entries,random){
  const shuffled=[...entries];
  for(let i=shuffled.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
  }
  return shuffled;
}

export class TrainingRun extends Run {
  constructor(index,progress,events,random=Math.random){
    super(index,progress,events);
    this.training=true;
    this.terrainIndex=-1;
    this.random=random;
    const unlocked=clearedStages(progress);
    this.pool=[...new Set(unlocked.flatMap(i=>stages[i].enemies.map(([,type])=>type)))];
    this.bosses=unlocked.flatMap(i=>stages[i].encounters.map(boss=>({...boss,sourceStage:i})));
    this.stage={...this.stage,name:'足あとの峡谷',biome:'training',length:0,scenery:{light:1,float:1,sun:.26,tint:'#7254301b',color:'#f7d58f'}};
    this.retryDistance=0;
    this.round=0;
    this.scheduleRound();
  }
  get waypoint(){return this.nextBoss.at;}
  scheduleRound(){
    const origin=this.hero.x;
    const group=shuffle(this.pool,this.random);
    this.round++;
    this.midWon=false;
    this.bigWon=false;
    this.waves=[0,1,2,3].map(i=>[origin+8+i*6,group[i%group.length],i%2?3:2]);
    if(!this.deck?.length)this.deck=shuffle(this.bosses,this.random);
    this.nextBoss={...this.deck.shift(),at:origin+33,training:true};
    this.stage.hpFactor=1+Math.min(.95,(this.progress.level-1)*.04);
    this.stage.damageFactor=Math.min(1.95,.90+this.round*.07+(this.progress.level-1)*.025);
    this.roundStart=origin;
  }
  spawn(){
    while(this.waves.length&&this.waves[0][0]<this.hero.x+7){
      const [x,type,count]=this.waves.shift();
      for(let i=0;i<count;i++)this.addEnemy(type,x+i*.84,-1,.2+i*.18);
    }
    if(this.hero.x>=this.waypoint-.01&&!this.enemies.some(enemy=>enemy.hp>0)){
      this.encounter=new Encounter(this,this.nextBoss);
      this.events.refresh?.();
    }
  }
  clearTrainingBoss(){
    this.encounter=null;
    this.hero.air=0;
    this.scheduleRound();
    this.events.refresh?.();
  }
  progressPercent(){
    return Math.min(100,Math.max(0,(this.hero.x-this.roundStart)/33*100));
  }
  gain(amount){super.gain(Math.round(amount*1.22));}
  stop(){
    if(this.finished)return;
    this.end(this.hero.hp>0);
  }
}
