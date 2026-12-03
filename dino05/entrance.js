const clamp=value=>Math.max(0,Math.min(1,value));
const progress=(time,start,end)=>clamp((time-start)/(end-start));
const ease=p=>p*p*(3-2*p);
const lerp=(from,to,p)=>from+(to-from)*p;

const middle=[
  ['footstep-rock','rocks',.18],['landing','bridge',.23],['volcano-rumble','ash',.28],
  ['footstep-rock','bend',.19],['splash','shallows',.20],['footstep-soil','dust',.24],
  ['tail-whoosh','rocks',.22],['landing','ledge',.23],['enemy-pounce','arch',.18],['club-impact','dust',.28],
];

// Timings are in seconds. Leave a quiet beat between each warning and the reveal.
const large=[
  {scene:'carno',entry:[1.93,2.91],beats:[[.2,'tail-whoosh'],[.67,'body-slam',.22],[1.36,'footstep-soil'],[2.22,'charge']]},
  {scene:'raptor',entry:[.45,2.65],beats:[[.29,'raptor-approach-right'],[1.66,'raptor-approach-left']]},
  {scene:'volcano',entry:[2.09,3.15],beats:[[.14,'volcano-rumble',.19],[.63,'volcano-eruption',.28,'blast',4.25],[1.54,'volcano-eruption',.19,'blast',3.73],[2.20,'volcano-subside']]},
  {scene:'earth',entry:[1.72,2.70],crack:.46,breakAt:1.80,beats:[[.46,'body-slam',.21],[.60,'ground-scrape'],[1.80,'red-clay-wall-break',.34,'smoke',4.05]]},
  {scene:'spino',entry:[.46,2.91],beats:[[.42,'water-retreat'],[2.28,'spino-shore-step',.29,'water',3.65]]},
  {scene:'compy',entry:[1.19,2.60],beats:[[.16,'compy-swarm',.14],[.82,'compy-swarm',.25,'smoke',4.2],[1.49,'compy-swarm',.22,'smoke',3.7]]},
  {scene:'woods',entry:[1.96,2.93],crack:.58,breakAt:2.08,beats:[[.37,'claw-first'],[.58,'branch-cut-fall'],[2.08,'branch-cut-fall',.22]]},
  {scene:'mosa',entry:[2.99,3.64],beats:[[.20,'footstep-soil'],[.78,'boss-intro'],[1.98,'mosa-swell'],[2.56,'mosa-bite-splash',.29],[3.20,'mosa-dive'],[3.54,'mosa-surface',.20]]},
  {scene:'stone',entry:[1.96,2.95],crack:1.49,breakAt:2.04,beats:[[.19,'raptor-approach-right'],[1.49,'footstep-rock',.15],[2.04,'stone-gate-collapse',.35,'smoke',4.1]]},
  {scene:'giga',entry:[1.25,2.96],beats:[[1.25,'giga-step',.46,'smoke',4.7],[2.34,'giga-breath']]},
];
const compyDecoy={scene:'compy-decoy',entry:[.68,1.66],beats:[[.19,'footstep-soil']]};

export class Entrance {
  constructor(encounter){
    const {run,role,type}=encounter;
    this.encounter=encounter;
    this.run=run;
    this.actors=[];
    this.elapsed=0;
    this.nextBeat=0;
    this.banner=null;
    const short=run.shortEntrances?.has(role);
    if(encounter.training){
      this.plan={scene:'training',entry:[.28,1.06],beats:[[.17,'footstep-rock',.18]]};
    }else if(role==='mid'){
      const [cue,scene,shake]=middle[run.index];
      this.plan={scene,entry:[.82,1.72],beats:[[.12,cue,shake]]};
      if(scene==='ash'||scene==='dust')this.plan.beats.push([.53,'footstep-rock',0,'smoke',3.75]);
      if(scene==='shallows')this.plan.beats.push([1.18,'footstep-shallow',0,'water',3.65]);
      if(scene==='arch'||scene==='ledge')this.plan.beats.push([1.54,'landing',.17]);
    }else this.plan=encounter.decoy?compyDecoy:large[run.index];
    this.scene=this.plan.scene;
    this.entryEnd=this.plan.entry[1];
    this.finishAt=this.entryEnd+(role==='mid'?.87:1.16);
    this.speed=short?(type==='mosa'||type==='compy'?1.14:1.37):1;
    if(this.scene==='carno')this.actors.push(this.actor('small',1));
    if(this.scene==='mosa')this.actors.push(this.actor('carno',-1));
    if(this.scene==='stone')this.actors.push(this.actor('raptor',-1),this.actor('small',-1));
    if(this.scene==='compy')this.actors.push(...Array.from({length:8},()=>this.actor('compy',-1)));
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
    this.banner=this.realBanner?e.name:this.scene==='mosa'&&t>=.78&&t<2.15?'カルノタウルス':null;
    h.face=this.scene==='raptor'&&t>=1.82&&t<2.64?-1:1;
    h.lookUp=this.scene==='giga'&&t>=1.34&&t<2.68;
    if(this.scene==='compy'){
      const p=progress(t,.46,1.80);
      h.x=lerp(e.retreatFrom,e.origin,ease(p));
      h.moving=p>0&&p<1;
    }
    const edge=r.viewExit??9;
    this.cameraLeft=r.camera-(r.viewLeft??3);
    this.cameraRight=r.camera+edge;
    for(const [i,enemy] of e.units.entries()){
      let start=entry[0];
      let end=entry[1];
      if(this.scene==='raptor'){
        [start,end]=enemy.formation<0?[1.82,2.53]:[.45,1.20];
      }else if(this.scene==='compy'){
        start+=i*.10;
        end-=.10;
      }
      const p=progress(t,start,end);
      const from=enemy.formation<0?this.cameraLeft-1.4:e.origin+edge+(enemy.type==='giga'?5:1.5);
      enemy.x=lerp(from,enemy.entryX,ease(p));
      enemy.hidden=p===0;
      enemy.moving=p>0&&p<1;
      enemy.air=0;
      if(['arch','ledge'].includes(this.scene))enemy.air=p<1?Math.sin(p*Math.PI)*.83:0;
      if(this.scene==='giga')enemy.hidden=t<this.entryEnd;
      if(e.type==='mosa'){
        enemy.hidden=p===0;
        enemy.submerged=enemy.hidden;
        enemy.rise=p;
        enemy.x=enemy.entryX+(1-p)*.8;
      }
      if(this.scene==='spino'){
        const step=progress(t,1.68,this.entryEnd);
        enemy.hidden=t<1.68;
        enemy.air=-(1-step)*.55;
      }
    }
    this.stageActors(t,edge);
    if(t<this.finishAt)return false;
    for(const enemy of e.units){
      enemy.x=enemy.entryX;
      enemy.hidden=false;enemy.moving=false;enemy.air=0;enemy.rest=.70;
    }
    h.lookUp=false;h.moving=false;
    if(!e.decoy)r.shortEntrances?.add(e.role);
    return true;
  }
  stageActors(t,edge){
    const o=this.encounter.origin;
    const [first]=this.actors;
    switch(this.scene){
      case 'carno': {
        const p=progress(t,.16,.67);
        const flee=progress(t,1.36,2.18);
        first.hidden=t<.16||flee===1;
        first.x=lerp(o+edge+2,o+.98,p)-flee*(o-this.cameraLeft+2.1);
        first.air=Math.sin(Math.PI*p)*1.10;
        first.angle=(1-p)*1.68;
        first.pose=t<.95?'fall':null;
        first.moving=flee>0&&flee<1;
        first.face=t<1.36?1:-1;
        break;
      }
      case 'mosa':
        first.hidden=t<.12||t>=2.48;
        first.moving=t<.78;
        first.x=o+lerp(edge+1.8,2.9,ease(progress(t,.12,.78)));
        break;
      case 'stone':
        this.actors.forEach((actor,i)=>{
          const delay=.16+i*.12;
          const p=progress(t,delay,delay+1.08);
          actor.hidden=p===0||p===1;actor.moving=true;
          actor.x=lerp(o+4.8,this.cameraLeft-3,p);
        });
        break;
      case 'compy':
        this.actors.forEach((actor,i)=>{
          const delay=.82+i*.065;
          const p=progress(t,delay,delay+1.10);
          actor.hidden=p===0||p===1;actor.moving=true;
          actor.x=lerp(this.cameraRight+1.4,o+2.3+i*.04,p);
          actor.air=Math.sin(p*Math.PI)*((i%3)*.095);
        });
        break;
    }
  }
}
