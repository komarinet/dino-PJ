import {Run} from './run.js?v=10';
import {skills,stages} from './data.js?v=10';

function trial(index,progress,role,style,seed){
  let outcome=null;
  const run=new Run(index,structuredClone(progress),{level(){},save(){},end(win){outcome=win;}});
  run.shortEntrances=new Set(['mid','big']);
  const random=()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  };
  let nextAction=.8+random();
  for(let steps=0;steps<6700&&outcome===null;steps++){
    const boss=run.encounter;
    const hero=run.hero;
    if(role==='mid'&&run.midWon)return {win:true,hp:hero.hp/hero.maxHp};
    if(style==='guard'&&boss?.phase==='fight'&&run.enemies.some(enemy=>
      enemy.hp>0&&!enemy.submerged&&!enemy.arrival&&
      Math.abs(enemy.x-hero.x)<2.85&&enemy.wind>0&&enemy.wind<.26))run.guard();
    if(run.time>nextAction){
      nextAction=run.time+(style==='easy'?2.8:1.02)+random()*.72;
      for(const [i,skill] of skills.entries()){
        if(style==='easy'&&i>0)break;
        if(run.enemies.some(enemy=>enemy.hp>0&&!enemy.submerged&&!enemy.arrival&&
          Math.abs(enemy.x-hero.x)<=skill.range&&((i!==0&&i!==3)||(enemy.x-hero.x)*hero.face>=-.25))&&run.cast(i))break;
      }
    }
    run.step(.04);
  }
  return {win:outcome===true,hp:outcome?run.finishHealth??0:0};
}

export function readiness(index,progress,role='big'){
  if(!stages[index])return null;
  const results=(style,count)=>Array.from({length:count},(_,i)=>trial(index,progress,role,style,18071+i*1847));
  if(results('easy',5).filter(result=>result.win&&result.hp>=.40).length>=4)return {rank:'easy'};
  const wins=results('normal',6).filter(result=>result.win).length;
  const guardWins=wins>=4?0:results('guard',4).filter(result=>result.win).length;
  return {rank:wins>=4?'normal':'hard',wins,guardHelps:guardWins>=3};
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
  self.onmessage=({data:{key,index,progress,role}})=>{
    try{self.postMessage({key,result:readiness(index,progress,role)});}
    catch{self.postMessage({key,result:null});}
  };
}
