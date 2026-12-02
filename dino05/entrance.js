const clamp=(value)=>Math.max(0,Math.min(1,value));
const progress=(time,start,end)=>clamp((time-start)/(end-start));
const ease=(p)=>p*p*(3-2*p);
const lerp=(from,to,p)=>from+(to-from)*p;

const middle=[
  ['footstep-rock','rocks',.18],
  ['landing','bridge',.23],
  ['volcano-rumble','ash',.28],
  ['footstep-rock','bend',.19],
  ['splash','shallows',.20],
  ['footstep-soil','dust',.24],
  ['tail-whoosh','rocks',.22],
  ['landing','ledge',.23],
  ['enemy-pounce','arch',.18],
  ['club-impact','dust',.28],
];

const large=[
  {scene:'carno',entry:[.70,1.51],beats:[[.18,'tail-whoosh'],[.68,'body-slam',.27],[1.18,'charge']]},
  {scene:'raptor',entry:[.20,1.32],beats:[[.28,'raptor-approach-right'],[.64,'raptor-approach-left']]},
  {scene:'volcano',entry:[.65,1.62],beats:[[.11,'volcano-rumble',.26],[.40,'volcano-eruption',.34,'blast',3.75],[.87,'volcano-subside']]},
  {scene:'earth',entry:[.80,1.55],crack:.37,breakAt:.85,beats:[[.37,'ground-scrape'],[.85,'red-clay-wall-break',.34,'smoke',4.05]]},
  {scene:'spino',entry:[.36,1.73],beats:[[.24,'water-retreat'],[1.22,'spino-shore-step',.29,'water',3.65]]},
  {scene:'compy',entry:[.16,1.44],beats:[[.18,'footstep-soil'],[.52,'compy-swarm'],[1.00,'compy-swarm',.21,'smoke',3.7]]},
  {scene:'woods',entry:[.96,1.68],crack:.48,breakAt:1.04,beats:[[.2,'claw-first'],[.48,'branch-cut-fall'],[1.04,'branch-cut-fall',.22]]},
  {scene:'mosa',entry:[2.12,2.86],beats:[[.20,'footstep-soil'],[.72,'boss-intro'],[1.55,'mosa-swell'],[1.98,'mosa-bite-splash',.29],[2.42,'mosa-dive'],[2.78,'mosa-surface',.20]]},
  {scene:'stone',entry:[.85,1.69],crack:.50,breakAt:.94,beats:[[.18,'raptor-approach-right'],[.50,'footstep-rock',.15],[.94,'stone-gate-collapse',.35,'smoke',4.1]]},
  {scene:'giga',entry:[.76,1.76],beats:[[.58,'giga-step',.46,'smoke',4.7],[1.25,'giga-breath']]},
];

export class Entrance {
  constructor(encounter){
    const {run,role,type}=encounter;
    this.encounter=encounter;
    this.run=run;
    this.actors=[];
    this.elapsed=0;
    this.nextBeat=0;
    this.banner=null;
    this.short=run.shortEntrances?.has(role);
    if(role==='mid'){
      const [cue,scene,shake]=middle[run.index];
      this.plan={scene,entry:[.36,1.18],beats:[[.10,cue,shake]]};
      if(scene==='shallows')this.plan.beats.push([.73,'footstep-shallow',0,'water',3.65]);
      if(scene==='ash'||scene==='dust')this.plan.beats.push([.43,'footstep-rock',0,'smoke',3.75]);
      if(scene==='arch'||scene==='ledge')this.plan.beats.push([.97,'landing',.17]);
    }else this.plan=large[run.index];
    this.scene=this.plan.scene;
    this.entryEnd=this.plan.entry[1];
    this.finishAt=this.entryEnd+(role==='mid'?.80:.98);
    this.speed=this.short?(type==='mosa'?1.23:1.53):1;
    if(role==='big'&&type==='carno')this.actors.push(this.actor('small',1));
    if(type==='mosa')this.actors.push(this.actor('carno',-1));
    if(type==='cerato')this.actors.push(this.actor('raptor',1),this.actor('small',1));
    if(type==='compy')this.actors.push(...Array.from({length:3},()=>this.actor('compy',-1)));
  }
  actor(type,face){return {type,face,hp:1,air:0,hidden:true};}
  step(dt){
    const e=this.encounter,r=this.run,h=r.hero;
    this.elapsed+=dt*this.speed;
    const t=this.elapsed;
    const {entry,beats}=this.plan;
    while(this.nextBeat<beats.length&&beats[this.nextBeat][0]<=t){
      const [,cue,shake,effect,x]=beats[this.nextBeat++];
      r.sound(cue,!cue.startsWith('footstep-'));
      if(shake)r.shake=shake;
      if(effect)r.emit(effect,e.origin+x,.01,effect==='blast'?3.6:2.2,.78);
    }
    if(!this.realBanner&&t>=this.entryEnd){
      this.realBanner=true;
      r.sound(e.role==='big'?'boss-intro':'miniboss-intro',true);
    }
    this.banner=this.realBanner?e.name:this.scene==='mosa'&&t>=.72&&t<1.62?'カルノタウルス':null;
    h.face=1;
    const edge=r.viewExit??9;
    for(const [i,enemy] of e.units.entries()){
      const start=entry[0]+(this.scene==='raptor'&&enemy.formation<0?.30:this.scene==='compy'?i*.09:0);
      const end=entry[1]-(this.scene==='compy'?.13:0);
      const p=progress(t,start,end);
      const from=e.origin+(enemy.formation<0?-(r.viewLeft??3)-1.4:edge+(enemy.type==='giga'?5:2));
      enemy.x=lerp(from,enemy.entryX,ease(p));
      enemy.hidden=p===0;
      enemy.moving=p>0&&p<1;
      enemy.air=0;
      if(['arch','ledge'].includes(this.scene))enemy.air=p<1?Math.sin(p*Math.PI)*.83:0;
      if(this.scene==='giga')enemy.hidden=t<this.entryEnd;
      if(this.scene==='mosa'){
        enemy.hidden=t<this.entryEnd;
        enemy.submerged=enemy.hidden;
      }
      if(this.scene==='spino'){
        const step=progress(t,1.02,this.entryEnd);
        enemy.hidden=t<1.02;
        enemy.air=-(1-step)*.55;
      }
    }
    this.stageActors(t,edge);
    if(t<this.finishAt)return false;
    for(const enemy of e.units){
      enemy.x=enemy.entryX;
      enemy.hidden=false;enemy.moving=false;enemy.air=0;enemy.rest=.70;
    }
    r.shortEntrances?.add(e.role);
    return true;
  }
  stageActors(t,edge){
    const o=this.encounter.origin;
    const [first]=this.actors;
    switch(this.scene){
      case 'carno': {
        const p=progress(t,.16,.68);
        first.hidden=t<.16||t>1.38;
        first.x=o+lerp(edge+2,.92,p);
        first.air=Math.sin(Math.PI*p)*1.18;
        first.angle=(1-p)*1.68;
        first.pose=p<1?'air':'fall';
        break;
      }
      case 'mosa': {
        first.hidden=t<.12||t>=1.85;
        first.moving=t<.72;
        first.x=o+lerp(edge+1.8,2.9,ease(progress(t,.12,.72)));
        break;
      }
      case 'stone':
        this.actors.forEach((actor,i)=>{
          const delay=.16+i*.12;
          const p=progress(t,delay,delay+.94);
          actor.hidden=p===0||p===1;actor.moving=true;actor.face=-1;
          actor.x=o+lerp(4.8,-(this.run.viewLeft??3)-3,p);
        });
        break;
      case 'compy':
        this.actors.forEach((actor,i)=>{
          const delay=.23+i*.20;
          const p=progress(t,delay,delay+.93);
          actor.hidden=p===0||p===1;actor.moving=true;
          actor.x=o+lerp(edge+1.4,2.05+i*.15,p);
        });
        break;
    }
  }
}
