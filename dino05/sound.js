const tracks=[
 '01-egg-valley','02-sunset-forest','03-beyond-fire-mountain','04-red-rock-road','05-moonlit-marsh',
 '06-valley-of-footsteps','07-thorn-crags','08-roaring-shore','09-wind-stone-gate','10-valley-of-giants',
];
const special={1:'13-raptor-pack',4:'14-spinosaurus',5:'15-compy-swarm',7:'16-mosasaurus',9:'17-giganotosaurus'};
const variants={'footstep-soil':4,'footstep-rock':4,'footstep-shallow':4,'bite-action':2,'bite-hit':3,'bite-hit-boss':2,'player-hurt-light':2,'player-hurt-heavy':2,'guard-success':2,'raptor-approach-left':2,'raptor-approach-right':2,'compy-swarm':3,'charge':2,'landing':2,'enemy-pounce':2,'splash':3};

export function trackFor(run,page){
  if(page==='intro'||page==='gallery'||page==='load')return '18-title';
  if(!run||page!=='play')return null;
  const fight=run.encounter;
  if(run.training){
    if(!fight)return '06-valley-of-footsteps';
    if(['settle','roar','walk','resurface'].includes(fight.phase))return null;
    return fight.role==='mid'?'11-miniboss-common':special[fight.sourceStage]??'12-boss-common';
  }
  if(fight?.type==='mosa'&&fight.phase==='dive')return '16-mosasaurus';
  if(!fight)return tracks[run.index];
  if(fight.phase==='intro'){
    if(!fight.decoy&&['mosa','compy'].includes(fight.type)){
      if(fight.entrance.realBanner)return special[run.index];
      if(fight.type==='compy')return null;
    }
    return tracks[run.index];
  }
  if(fight.phase!=='fight'&&fight.phase!=='reinforcements')return null;
  return fight.role==='mid'?'11-miniboss-common':fight.decoy?'12-boss-common':special[run.index]??'12-boss-common';
}
export class Sound {
  constructor(){
    this.music=new Audio();
    this.music.loop=true;this.music.volume=.50;
    this.slots=[];
    this.pool=new Map();this.counts=new Map();this.last=new Map();
    this.muted=false;this.enabled=false;
    this.duckUntil=0;this.requested=null;this.musicUrl=null;
  }
  activate(){
    this.enabled=true;
  }
  update(key,paused,entrance=false){
    this.requested=key;
    if(paused&&!this.blockEffects)for(const clip of this.slots)clip.pause();
    this.blockEffects=paused;
    this.music.volume=entrance?.13:performance.now()<this.duckUntil?.20:.50;
    if(!key||!this.enabled||this.muted||paused){
      this.music.pause();
      return;
    }
    if(this.musicUrl!==key){
      this.musicUrl=key;
      this.music.src='audio/bgm/'+key+'.ogg?v=7.1';
    }
    if(this.music.paused&&!this.pendingMusic){
      this.pendingMusic=true;
      this.music.play().catch(()=>{}).finally(()=>{this.pendingMusic=false;});
    }
  }
  cue(id,priority=false){
    if(!this.enabled||this.muted||this.blockEffects)return;
    const now=performance.now();
    const foot=id.startsWith('footstep-');
    const min=foot?180:id.startsWith('bite-')?110:85;
    if(now-(this.last.get(id)??-Infinity)<min)return;
    this.last.set(id,now);
    if(priority){this.duckUntil=now+470;this.music.volume=.20;}
    const idx=(this.counts.get(id)??0)%(variants[id]??1);
    this.counts.set(id,idx+1);
    const url='audio/sfx/'+id+'-'+String(idx+1).padStart(2,'0')+'.ogg';
    let clip=this.pool.get(url);
    if(!clip){
      clip=new Audio(url);this.pool.set(url,clip);this.slots.push(clip);
    }
    const live=this.slots.filter(candidate=>!candidate.paused&&!candidate.ended);
    if(live.length>=9&&!priority)return;
    if(live.length>=10)live[0].pause();
    clip.currentTime=0;clip.volume=foot?.17:priority?.84:.66;
    clip.play().catch(()=>{});
  }
  mute(muted){
    this.muted=muted;
    if(muted){this.music.pause();for(const clip of this.slots)clip.pause();}
  }
}
