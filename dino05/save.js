import {stages} from './data.js?v=10';
import {setupUpgrades} from './upgrade.js?v=10';

const keys={main:'tyranno-valley-progress-v1',extra:'tyranno-valley-progress-extra'};
export const newProgress=()=>setupUpgrades({level:1,xp:0,next:0,resume:0,best:[],lastLoss:[],campaign:6});

export function loadSlot(slot,storage){
  try{
    const old=JSON.parse(storage.getItem(keys[slot]));
    if(!old||!Number.isInteger(old.level)||old.level<1||!Number.isFinite(old.xp)||old.xp<0)return null;
    const oldBest=Array.isArray(old.best)?old.best:[];
    const best=old.campaign===6?oldBest.slice(0,stages.length):oldBest.slice(0,5);
    const limit=old.campaign===6?stages.length-1:5;
    let next=Math.max(0,Math.min(limit,Number.isInteger(old.next)?old.next:0));
    while(next<stages.length-1&&best[next]===100)next++;
    return setupUpgrades({level:old.level,xp:old.xp,points:old.points,skillRanks:old.skillRanks,next,best,campaign:6,
      resume:Math.min(next,Math.max(0,Number.isInteger(old.resume)?old.resume:next)),
      lastLoss:Array.from({length:stages.length},(_,i)=>old.lastLoss?.[i]==='mid'?'mid':old.lastLoss?.[i]==='big'?'big':null),
      updatedAt:Number.isFinite(old.updatedAt)?old.updatedAt:0});
  }catch{
    return null;
  }
}

export function saveSlot(slot,progress,storage){
  progress.updatedAt=Date.now();
  try{storage.setItem(keys[slot],JSON.stringify(progress));}catch{}
}
