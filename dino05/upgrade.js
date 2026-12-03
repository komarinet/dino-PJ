import {skills} from './data.js?v=10';

export const POINTS_PER_LEVEL=2;
export const MAX_SKILL_RANK=5;

export function setupUpgrades(progress){
  const earned=(progress.level-1)*POINTS_PER_LEVEL;
  const points=Number.isSafeInteger(progress.points)?Math.max(0,Math.min(earned,progress.points)):earned;
  const ranks=skills.map((skill,index)=>{
    const rank=progress.skillRanks?.[index];
    return progress.level>=skill.level&&Number.isInteger(rank)?Math.max(1,Math.min(MAX_SKILL_RANK,rank)):1;
  });
  return {...progress,points,skillRanks:ranks};
}

export const skillRank=(progress,index)=>progress.skillRanks?.[index]??1;
export const upgradeCost=rank=>rank+1;
export function skillPower(progress,index,rank=skillRank(progress,index)){
  const power=skills[index].damage+(progress.level-1)*7;
  return Math.round(power*(1+.18*(rank-1)));
}

export function upgradeSkill(progress,index){
  const skill=skills[index];
  const rank=skillRank(progress,index);
  if(!skill||progress.level<skill.level||rank>=MAX_SKILL_RANK||progress.points<upgradeCost(rank)) return false;
  progress.points-=upgradeCost(rank);
  progress.skillRanks[index]=rank+1;
  return true;
}
