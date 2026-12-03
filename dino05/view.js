import {creatures} from './data.js?v=10';
import {boneOrder} from './encounters.js?v=10';
import {landscapeLight,drift,burst} from './visuals.js?v=10';
import {groundHeight,sceneryBlend,surfaceFrame,hitFlash} from './terrain.js?v=10';
const asset = file => new URL('assets/'+file, import.meta.url);
const loadImage = url => new Promise((resolve,reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(Error('Missing image '+url));
  image.src = url;
});
const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
const edgeOffsets=[[-3,0],[3,0],[0,-3],[0,3],[-2,-2],[2,-2],[-2,2],[2,2]];
const isDinosaur = key => key==='rex'||key==='rexskills'||key==='enemies'||key==='more'||key==='newdinos'||key==='fauna'||key==='boss-a'||key==='boss-b'||key==='mosa-head'||key.endsWith('-fall');

export class View {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', {alpha:false});
    this.dinosaurFrames = new Map();
  }
  async load() {
    const response = await fetch(asset('atlas.json?v=9'));
    if(!response.ok) throw Error('Atlas unavailable');
    this.atlas = await response.json();
    const layout=await fetch(asset('fossil-layout.json?v=7'));
    if(!layout.ok)throw Error('Fossil layout unavailable');
    this.fossilLayout=await layout.json();
    const keys = Object.keys(this.atlas);
    const biomes=['valley','forest','ash','badlands','wetlands','shore','terrain-ridge','terrain-cave','terrain-mist','terrain-cliff','training','underwater'];
    const files=[...keys,...biomes];
    const pictures=await Promise.all(files.map(key=>loadImage(asset(key+'.webp'))));
    this.images=Object.fromEntries(files.map((key,i)=>[key,pictures[i]]));
    this.background=this.images.valley;
  }
  resize() {
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    this.dpr = Math.min(2,devicePixelRatio || 1);
    this.canvas.width = Math.round(this.w*this.dpr);
    this.canvas.height = Math.round(this.h*this.dpr);
    this.unit = Math.min(this.h*.25,this.w/5.75);
    this.ground = this.h*.77;
  }
  dinosaurFrame(key,index,frame) {
    const id=key+':'+index;
    const cached=this.dinosaurFrames.get(id);
    if(cached) return cached;
    const [sx,sy,width,height]=frame;
    const image=this.images[key];
    const pad=5;
    const tintedMask=color=>{
      const mask=document.createElement('canvas');
      mask.width=width;
      mask.height=height;
      const ctx=mask.getContext('2d');
      ctx.drawImage(image,sx,sy,width,height,0,0,width,height);
      ctx.globalCompositeOperation='source-in';
      ctx.fillStyle=color;
      ctx.fillRect(0,0,width,height);
      return mask;
    };
    const sprite=document.createElement('canvas');
    sprite.width=width+pad*2;
    sprite.height=height+pad*2;
    const ctx=sprite.getContext('2d');
    const boundary=tintedMask('#171f21a0');
    const rim=tintedMask(key.startsWith('rex')?'#e5edbbbd':'#f4cc93ac');
    for(const [x,y] of edgeOffsets)ctx.drawImage(boundary,pad+x,pad+y);
    ctx.drawImage(rim,pad-1,pad-2);
    ctx.filter='saturate(1.12) brightness(1.09) contrast(1.04)';
    ctx.drawImage(image,sx,sy,width,height,pad,pad,width,height);
    const result={sprite,pad};
    this.dinosaurFrames.set(id,result);
    return result;
  }
  sprite(ctx, key, index, x, y, width, flip=false, angle=0) {
    const atlas = this.atlas[key];
    const frame = atlas?.frames[index];
    if(!frame) return;
    const [sx,sy,sw,sh] = frame;
    const scale = width/atlas.width;
    const pivot = atlas.pivot ?? .5;
    ctx.save();
    ctx.translate(x,y);
    if(flip) ctx.scale(-1,1);
    if(angle) ctx.rotate(angle);
    if(isDinosaur(key)){
      const {sprite,pad}=this.dinosaurFrame(key,index,frame);
      ctx.drawImage(sprite,(-sw*pivot-pad)*scale,(-sh-pad)*scale,sprite.width*scale,sprite.height*scale);
    }else{
      ctx.drawImage(this.images[key],sx,sy,sw,sh,-sw*scale*pivot,-sh*scale,sw*scale,sh*scale);
    }
    ctx.restore();
  }
  scenery(run, time) {
    const {ctx:c,w,h,ground:g} = this;
    const camera=run?.camera??0;
    c.fillStyle='#253833';c.fillRect(0,0,w,h);
    const arenaPan=run?.encounter?(camera-run.encounter.origin)*this.unit*.34:0;
    const shake=run?.shake>0?Math.sin(run.shake*92)*run.shake*13:0;
    const altitude=run?groundHeight(run.terrainIndex,run.hero.x)*this.unit*.14:0;
    const background=(key,amount=1)=>{
      const b=this.images[key];
      const scale=Math.max(w/b.width,h/b.height)*1.14;
      const bw=b.width*scale,bh=b.height*scale;
      const offset=clamp((bw-w)*(run?.stage?.length ? .15+.65*clamp(camera/(run.stage.length+8),0,1) : .50)+arenaPan-shake,0,bw-w);
      c.globalAlpha=amount;
      c.drawImage(b,-offset,clamp(g-bh*.79+altitude,h-bh,0),bw,bh);
    };
    background(run?.terrainIndex===4?'terrain-mist':run?.stage.biome??'valley');
    if(run?.terrainIndex!==4&&run)for(const scene of sceneryBlend(run.terrainIndex,run.hero.x))background(scene.image,scene.amount);
    c.globalAlpha=1;
    const fog = c.createLinearGradient(0,g-h*.36,0,g+h*.04);
    fog.addColorStop(0,'#728f8c00');
    fog.addColorStop(.44,'#627d7970');
    fog.addColorStop(.76,'#3b59566b');
    fog.addColorStop(1,'#34444100');
    c.fillStyle=fog; c.fillRect(0,g-h*.36,w,h*.40);
    landscapeLight(c,w,h,g,run?.stage.scenery);
    drift(c,w,h,time,camera,run?.stage.scenery);
    if(run)return;
    c.globalAlpha=.69;
    this.props(camera,g-.032*h,.48,.39);
    c.globalAlpha=1;
    const groundShade=c.createLinearGradient(0,g-h*.015,0,h);
    groundShade.addColorStop(0,'#282c2300'); groundShade.addColorStop(.18,'#3730243d'); groundShade.addColorStop(1,'#122322db');
    c.fillStyle=groundShade;c.fillRect(0,g-h*.015,w,h-g+h*.015);
    for(let i=0;i<21;i++){
      const x=((i*137-camera*this.unit*.84)%(w+70)+w+70)%(w+70)-30;
      const y=g+h*(.018+((i*43)%105)/700);
      c.fillStyle=i%2?'#bc986752':'#161c19b4';
      c.beginPath(); c.ellipse(x,y,2+i%7,1+i%2,0,0,Math.PI*2); c.fill();
    }
  }
  groundedScenery(run,screenX,height){
    const {ctx:c,unit:u,w}=this;
    const lead=screenX(run.camera);
    const foot=x=>height(run.camera+(x-lead)/u);
    const step=u*9,offset=run.camera*u*.34;
    const first=Math.floor(offset/step);
    c.globalAlpha=.67;
    for(let i=first-1;i<=first+Math.ceil(w/step)+1;i++){
      const x=(i+.7)*step-offset;
      if(!run.training)this.sprite(c,'structures',run.stage.scenery.structure,x,foot(x)-.025*u,u*(2.1+((i%3+3)%3)*.16));
    }
    this.props(run.camera,x=>foot(x)+.012*u,.48,.36);
    c.globalAlpha=1;
  }
  underwater(time,amount,camera){
    const {ctx:c,w,h,images}=this;
    const picture=images.underwater;
    const scale=Math.max(w/picture.width,h/picture.height);
    const dw=picture.width*scale,dh=picture.height*scale;
    c.save();
    c.globalAlpha=amount;
    c.drawImage(picture,-(dw-w)*(.45+.17*Math.sin(camera*.07)),-(dh-h)*.52,dw,dh);
    c.fillStyle='#08415c21';c.fillRect(0,0,w,h);
    for(let i=0;i<25;i++){
      const x=((i*83+Math.sin(time*.67+i)*17+camera*5)%w+w)%w;
      const y=h-((i*73+time*(12+i%8))%h);
      c.strokeStyle='#a6f1ed65';c.lineWidth=1;
      c.beginPath();c.ellipse(x,y,1+i%4,1.5+i%4,0,0,Math.PI*2);c.stroke();
    }
    c.restore();
  }
  props(camera, y, factor, size) {
    if(!this.images.terrain) return;
    const step=this.unit*2.65;
    const position=camera*this.unit*factor;
    const first=Math.floor(position/step);
    for(let i=first-1;i<first+Math.ceil(this.w/step)+2;i++){
      const index=(i*7%4+4)%4;
      const x=i*step-position;
      this.sprite(this.ctx,'terrain',index,x,typeof y==='function'?y(x):y,this.unit*size*(2+(index%3)*.45));
    }
  }
  shadow(x,y,width,angle=0) {
    const c=this.ctx;
    c.fillStyle='#121b16a0'; c.beginPath();
    c.ellipse(x,y,width*.32,width*.048,angle,0,Math.PI*2); c.fill();
  }
  render(run, time, intro) {
    if(!this.background || !this.w) return;
    const c=this.ctx;
    c.setTransform(this.dpr,0,0,this.dpr,0,0);
    const landUnit=this.unit;
    const depth=run?.waterDepth??0;
    const framedUnit=Math.min(landUnit,this.w/9.5);
    this.unit=landUnit+(framedUnit-landUnit)*depth;
    this.scenery(run,time);
    if(run){
      const lead=Math.max(this.w*.25,this.unit*1.53);
      run.viewExit=(this.w-lead)/this.unit+1.65;
      run.viewLeft=lead/this.unit;
      run.fightCenterOffset=(this.w*.5-lead)/this.unit;
    }
    if(!run){
      const size=Math.min(this.h*1.12,this.w*.88);
      this.shadow(this.w*.71,this.ground,size);
      this.sprite(c,'rex',Math.floor(time*.95)%2===0?8:9,this.w*.73,this.ground,size,true);
    } else {
      const lead=Math.max(this.w*.25,this.unit*1.53);
      const screenX=x=>lead+(x-run.camera)*this.unit;
      const terrain=surfaceFrame(this,run,screenX);
      const groundAt=x=>terrain.height(x)-this.h*.09*depth;
      const isWet=depth>.68;
      const swimY=actor=>actor.aquatic?(actor.type==='mosa'?.36:.25)*depth+
        Math.sin(time*(actor.type==='mosa'?3.2:4.1)+actor.x*.3)*.082*depth:0;
      const shake=run.shake>0?Math.sin(run.shake*92)*run.shake*13:0;
      c.save();c.translate(shake,0);
      this.groundedScenery(run,screenX,terrain.height);
      terrain.floor(time);
      if(depth>0)this.underwater(time,depth,run.camera);
      this.drawFossils(run,screenX,groundAt);
      const entrance=run.encounter?.entrance;
      const introducing=run.encounter?.phase==='intro';
      if(entrance&&depth<.2)this.drawEntrance(entrance,screenX,introducing,false,groundAt);
      for(const item of run.items){
        const x=screenX(item.x);
        if(item.used||x<-100||x>this.w+100) continue;
        const grow=1+.10*Math.sin(time*4+item.x);
        this.sprite(c,'items',item.type,x,groundAt(item.x)-this.unit*.09+Math.sin(time*4+item.x)*4,this.unit*.47*grow);
      }
      const actors=[...run.enemies,...(introducing?entrance.actors:[])].sort((a,b)=>(a.lane??0)-(b.lane??0));
      for(const actor of [...actors,run.hero]){
        const x=screenX(actor.x);
        const isHero=actor===run.hero;
        const type=creatures[actor.type];
        const size=this.unit*type.size*(actor.type==='giga'&&actor.arena?1.85:1);
        if(x<-size||x>this.w+size||actor.hidden||actor.submerged||actor.hp<=0&&actor.arena) continue;
        const footing=groundAt(actor.x)+(actor.lane??0)*this.unit*.62;
        const y=footing-((actor.air??0)+swimY(actor))*this.unit;
        const fade=actor.dead===undefined?1:Math.max(0,1-actor.dead/.85);
        c.globalAlpha=fade;
        if(!isWet&&!(actor.type==='mosa'&&actor.arena))this.shadow(x,footing,size,terrain.tilt(actor.x));
        if(actor.wind>0 && !isHero && actor.hp>0){
          const warning=clamp(1-actor.wind/type.wind,.08,1);
          c.strokeStyle=actor.boss?'#ffb46f':'#f4d285';c.lineWidth=2+warning*2;
          c.beginPath();c.ellipse(x,footing+.025*this.unit,size*.45,this.unit*.11,terrain.tilt(actor.x),0,7);c.stroke();
        }
        let art=type.art;
        let frame;
        if(isHero) {
          if(actor.skill>0&&(actor.skillKind===1||actor.skillKind===2)){
            art='rexskills';
            frame=(actor.skillKind-1)*4+Math.min(3,Math.floor((.64-actor.skill)/.16));
          }else{
            frame=this.heroFrame(actor,time,run.guardTime);
          }
        }else if((actor.hurt>.16||actor.dead!==undefined||actor.pose==='fall')&&this.atlas[type.art+'-fall']){
          art=type.art+'-fall';
          frame=type.row*2+Number(actor.dead!==undefined||actor.pose==='fall');
        }else{
          frame=type.row*4+this.enemyFrame(actor,time);
        }
        if(actor.type==='mosa'&&actor.arena&&!actor.aquatic){
          const rise=clamp(actor.rise??1,0,1);
          const waterline=footing+.05*this.unit;
          const pitch=.27+(1-rise)*.19;
          const bodyY=y+this.unit*(.35+(1-rise)*1.34);
          c.save();
          c.beginPath();c.rect(0,waterline,this.w,this.h-waterline);c.clip();
          c.globalAlpha=.45*fade;
          c.filter='brightness(.67) saturate(.75)';
          this.sprite(c,type.art,type.row*4+frame%4,x,bodyY,size,false,pitch);
          c.restore();
          c.save();
          c.beginPath();c.rect(0,0,this.w,waterline);c.clip();
          this.sprite(c,type.art,type.row*4+frame%4,x,bodyY,size,false,pitch);
          c.restore();
        }else{
          if(isHero&&run.guardTime>0){
            c.save();
            c.shadowColor='#81e2ff';
            c.shadowBlur=Math.max(7,this.dpr*this.unit*.11);
          }
          const flip=isHero?actor.face===-1:actor.face===1;
          const slope=terrain.tilt(actor.x)*(.78+Number(Boolean(actor.moving))*.10)*(1-depth);
          const gait=actor.moving&&Math.abs(slope)>.055?Math.sin(time*21+actor.x*1.6)*.024:0;
          const swim=actor.aquatic?(isHero?.10:.024)*Math.sin(time*5+actor.x)*depth:0;
          const pose=actor.angle??(actor.lookUp?-.085:swim);
          if(actor.aquatic&&actor.type==='mosa'){
            art=type.art;
            frame=type.row*4+(actor.swing>0?3:actor.wind>0?2:Math.floor(time*5)%2);
          }
          this.sprite(c,art,frame,x,y,size,flip,pose+(flip?-1:1)*(slope+gait));
          if(isHero&&run.guardTime>0)c.restore();
        }
        if(actor.hurt>0 && actor.hp>0 && (Math.floor(actor.hurt*35)%2===0)){
          c.globalAlpha=Math.min(.7,actor.hurt*2);
          this.sprite(c,'light',0,x,y-this.unit*.21,this.unit*.55);
        }
        c.globalAlpha=1;
        if(!isHero&&actor.hp>0&&!actor.boss&&actor.hp<actor.maxHp){
          c.fillStyle='#1d1913';c.fillRect(x-18,y-size*.49,36,4);
          c.fillStyle='#ef825e';c.fillRect(x-18,y-size*.49,36*actor.hp/actor.maxHp,4);
        }
      }
      if(entrance&&depth<.2)this.drawEntrance(entrance,screenX,introducing,true,groundAt);
      if(!isWet)terrain.foreground(time);
      for(const enemy of run.enemies){
        if(enemy.hidden||enemy.submerged||enemy.hp<=0||enemy.wind<=0)continue;
        c.save();
        c.globalAlpha=.69;
        c.strokeStyle=enemy.boss?'#ffb46f':'#f4d285';
        c.lineWidth=2;
        c.beginPath();c.ellipse(screenX(enemy.x),groundAt(enemy.x)+this.unit*.025,
          this.unit*creatures[enemy.type].size*.41,this.unit*.10,terrain.tilt(enemy.x),0,7);c.stroke();
        c.restore();
      }
      for(const effect of run.effects){
        const x=screenX(effect.x);
        const ground=groundAt(effect.x);
        if(effect.key==='hit-flash'){
          hitFlash(c,x,ground-effect.y*this.unit,this.unit,effect.age/effect.duration);
          continue;
        }
        if(!this.atlas[effect.key]){
          burst(c,effect,x,ground,this.unit);
          continue;
        }
        const age=effect.age/effect.duration;
        const index=Math.min(3,Math.floor(age*4));
        c.globalAlpha=age>.73?(1-age)/.27:1;
        if(effect.key==='roar'||effect.key==='beam') c.globalCompositeOperation='screen';
        this.sprite(c,effect.key,index,x,ground-this.unit*effect.y,this.unit*effect.size,effect.flip);
        c.globalCompositeOperation='source-over';
        c.globalAlpha=1;
      }
      if(run.hero.hp>0){
        for(const hit of run.hits){
          c.globalAlpha=Math.min(1,hit.time*2.5);
          c.font='900 '+Math.round(this.unit*.26)+'px system-ui';
          c.textAlign='center';c.lineWidth=3;c.strokeStyle='#201914';
          const y=groundAt(hit.x)-this.unit*(.88+(1-hit.time)*.46);
          c.strokeText(hit.label,screenX(hit.x),y);
          c.fillStyle=hit.heal?'#a8fac2':hit.hero?'#ff9274':'#ffe799';c.fillText(hit.label,screenX(hit.x),y);
        }
        c.globalAlpha=1;
      }
      c.restore();
    }
    this.unit=landUnit;
    if(!run)this.props(0,this.h*1.17,1.24,.51);
    if(!run && intro){
      const vignette=c.createLinearGradient(0,this.h*.76,0,this.h);
      vignette.addColorStop(0,'#07191500');vignette.addColorStop(1,'#07191599');
      c.fillStyle=vignette;c.fillRect(0,this.h*.76,this.w,this.h*.24);
    }
  }
  drawEntrance(entrance,screenX,introducing,front,groundAt){
    const c=this.ctx,u=this.unit;
    const {scene,elapsed:t,plan,encounter}=entrance;
    const g=groundAt(encounter.origin);
    const x=offset=>screenX(encounter.origin+offset);
    const prop=(frame,offset,y,width,flip=false,angle=0)=>this.sprite(c,'arrival-props',frame,x(offset),groundAt(encounter.origin+offset)-y*u,width*u,flip,angle);
    const p=(start,end)=>clamp((t-start)/(end-start),0,1);
    if(!front){
      if(scene==='raptor'&&introducing){
        const rustle=t>1.39&&t<1.82?Math.sin(t*58)*.10:0;
        prop(12,-2.35,-.08,1.62,true,rustle);
        prop(12,4.4,0,2.1);
      }
      if(scene==='volcano'&&introducing){
        const pulse=Math.max(0,1-Math.abs(t-.90)/.28,1-Math.abs(t-1.83)/.32);
        if(pulse>0){
          c.save();
          c.globalAlpha=pulse*.77;
          c.filter='brightness(.27) saturate(.48)';
          const allo=creatures.allo;
          this.sprite(c,allo.art,allo.row*4,x(t<1.3?5.44:4.2),g,u*allo.size*(t<1.3?.78:.94));
          c.restore();
        }
      }
      if(scene==='rocks'||scene==='bend'||scene==='arch'||scene==='ledge'){
        if(introducing)this.sprite(c,'terrain',scene==='arch'?3:1,x(scene==='rocks'?4.55:5.5),g,1.55*u);
      }
      if(scene==='spino'&&introducing&&t>.42&&t<1.86){
        prop(13,6.45-2.35*p(.42,1.86),-.10,1.10+1.16*p(.42,1.86));
      }
      if((scene==='mosa'||scene==='shallows'||scene==='spino')&&introducing){
        c.save();c.globalAlpha=.37;
        prop(9,3.75,-.02,scene==='mosa'?5.5:3.0);
        c.restore();
      }
      if(scene==='giga'&&introducing&&t<entrance.entryEnd){
        const shadow=p(.13,1.17);
        const shade=c.createRadialGradient(x(3.15),g,u*.19,x(3.15),g,u*(.3+shadow*3.9));
        shade.addColorStop(0,'#101611c4');
        shade.addColorStop(1,'#10161100');
        c.save();
        c.globalAlpha=shadow;
        c.translate(0,g);c.scale(1,.29);c.translate(0,-g);
        c.fillStyle=shade;c.fillRect(0,g-u*4.3,this.w,u*8.6);
        c.restore();
        if(t>.95)prop(16,4.72,4.0*(1-p(.95,1.25))**2,2.58);
        if(t>1.92)prop(17,3.96,.78+2.43*(1-p(1.92,2.78)),4.03);
      }
      return;
    }
    const obstacle={earth:[0,1,[20,21,22],4.12,3.8],woods:[2,3,[27,28],4.32,3.9],stone:[4,5,[23,24,25,26],4.45,3.2]}[scene];
    if(obstacle){
      const [whole,broken,fragments,offset,width]=obstacle;
      const brokenNow=t>=plan.breakAt;
      const crack=t>=plan.crack&&!brokenNow;
      c.save();
      if(crack){
        c.translate(Math.sin(t*74)*u*.03,0);
        c.filter='brightness(1.14)';
      }
      prop(brokenNow?broken:whole,offset,0,width);
      if(crack&&scene!=='woods'){
        c.strokeStyle=scene==='earth'?'#34180fe8':'#272321e6';c.lineWidth=u*.042;
        c.beginPath();c.moveTo(x(offset+.16),g-u*1.35);c.lineTo(x(offset-.11),g-u*1.07);
        c.lineTo(x(offset+.18),g-u*.84);c.lineTo(x(offset-.28),g-u*.48);
        c.stroke();
      }
      c.restore();
      if(crack&&scene==='woods'){
        const branch=p(plan.crack,plan.crack+.42);
        prop(27,offset-.48-branch*.5,(1-branch)*.86,1.14,false,.28+branch*.70);
        if(t>=1.11){
          const reveal=p(1.11,1.59);
          const theri=creatures.theri;
          c.save();
          c.beginPath();
          c.rect(x(offset-1.45),g-u*1.18,u*.98,u*.91);
          c.clip();
          this.sprite(c,theri.art,theri.row*4+3,x(offset+.96-reveal*.75),g,u*theri.size);
          c.restore();
        }
      }
      if(brokenNow){
        const fall=p(plan.breakAt,plan.breakAt+.74);
        for(let i=0;i<4;i++){
          const direction=i%2===0?-1:1;
          prop(fragments[i%fragments.length],offset+direction*(.21+fall*(.7+i*.15)),Math.max(0,(.4+i*.17)*(1-fall)+Math.sin(fall*Math.PI)*.58),.37+i*.06,direction<0,direction*fall*(.34+i*.44));
        }
      }
    }
    if(!introducing)return;
    if(scene==='mosa'){
      const scale=p(1.98,2.56);
      if(t>1.98&&t<3.57){
        c.save();c.beginPath();c.rect(0,0,this.w,g+u*.10);c.clip();
        if(t>=2.48&&t<3.47){
          const dive=p(2.82,3.47);
          prop(t<2.70?18:19,3.32+dive*.57,-dive*1.9,4.15,false,.22);
        }
        c.globalAlpha=t<2.48?scale*.37:Math.max(0,1-p(2.78,3.57))*.91;
        prop(t<2.48?15:10,3.3,-.08,1.05+scale*3.32);
        c.restore();
      }
    }
  }
  drawFossils(run,screenX,groundAt){
    const c=this.ctx;
    const sequence=['skull','ribcage','front-limbs','hind-limbs','tail-base','tail-tip'];
    for(const bone of run.fossils){
      const art=this.fossilLayout[bone.type];
      const index=boneOrder.indexOf(bone.type);
      if(!art||index<0||bone.water&&!bone.underwater&&(bone.drop??0)>.94)continue;
      const ground=groundAt(bone.x)-(bone.underwater?.34*this.unit:0);
      const x=screenX(bone.x),width=this.unit*bone.size;
      const [w,h]=art.size;
      if(x<-width||x>this.w+width)continue;
      const scale=width/w;
      const direction=bone.face===1?-1:1;
      const drop=bone.drop??0;
      if(drop<.38||!bone.release){
        if(bone.water&&!bone.underwater){
          c.save();c.beginPath();c.rect(0,0,this.w,ground+.12*this.unit);c.clip();
        }
        const frameWidth=this.atlas.fossils.width*scale;
        this.sprite(c,'fossils',index,x,ground+(bone.water&&!bone.underwater?.16*this.unit:0),frameWidth,direction<0);
        if(bone.water&&!bone.underwater)c.restore();
        continue;
      }
      for(const [frame,sx,sy,sw,sh,name] of art.parts){
        const order=sequence.indexOf(name);
        const delay=(name==='skull'&&bone.type==='giga'?.19:order*.024);
        const p=clamp((drop-.38-delay)/(bone.underwater?1.10:.57),0,1);
        const initialX=(sx+sw/2-w/2)*scale;
        const initialY=(sy+sh/2-h)*scale;
        const landX=initialX+(order%2===0?-1:1)*this.unit*(bone.type==='giga'?.43:.21);
        const landY=bone.water?this.unit*.24:-Math.min(sh*scale*.22,this.unit*.13);
        const fall=p*p;
        const px=x+direction*(initialX+(landX-initialX)*p);
        const destination=groundAt(bone.x+direction*landX/this.unit)-ground;
        const py=ground+initialY+(landY+destination-initialY)*fall;
        if(bone.water&&!bone.underwater&&py>ground+.07*this.unit)continue;
        if(bone.underwater)c.globalAlpha=1-p;
        this.sprite(c,'fossil-fragments',frame,px,py+sh*scale/2+(bone.underwater?p*p*this.unit*1.8:0),this.atlas['fossil-fragments'].width*scale,direction<0,p*((order%2?1:-1)*(.28+order*.10)));
        c.globalAlpha=1;
      }
    }
  }
  resultPose(canvas,progress=0){
    const c=canvas.getContext('2d');
    c.clearRect(0,0,canvas.width,canvas.height);
    const x=canvas.width*.5,y=canvas.height*.87;
    c.beginPath();
    c.ellipse(x,y+2,canvas.width*.33,canvas.height*.064,0,0,Math.PI*2);
    c.fillStyle='#0b15169c';
    c.fill();
    if(progress<.24){
      this.sprite(c,'rex',11,x,y,canvas.width*.85);
    }else if(progress<.52){
      this.sprite(c,'rexskills',4,x,y,canvas.width*.85);
    }else{
      this.sprite(c,'rex',progress<.74?10:8,x,y,canvas.width*.85);
    }
  }
  heroFrame(hero,time,guard) {
    if(hero.hp<=0) return 11;
    if(hero.victoryRoar>0)return hero.victoryRoar>.75?4:9;
    if(hero.skill>0) return hero.skill>.53?4:9;
    if(guard>0)return 4;
    if(hero.hurt>.14) return 10;
    if(hero.attack>0) return 4+Math.min(3,Math.floor((.57-hero.attack)*7.05));
    return hero.moving ? Math.floor(time*10)%4 : 8;
  }
  enemyFrame(actor,time) {
    if(actor.swing>0 || actor.dead!==undefined) return 3;
    if(actor.wind>0) return 2;
    return actor.moving? Math.floor(time*8+actor.x)%2 : 0;
  }
  guidePose(canvas,type){
    const c=canvas.getContext('2d');
    const atlas=this.atlas[type.art];
    const index=type.art==='rex'?8:type.row*4;
    const {width,height}=canvas;
    const [, , sw,sh]=atlas.frames[index];
    const pivot=atlas.pivot??.5;
    const scale=Math.min(width*.88/(sw+10),height*.85/(sh+10));
    c.clearRect(0,0,width,height);
    this.sprite(c,type.art,index,width/2+(pivot-.5)*sw*scale,height/2+sh*scale/2,atlas.width*scale);
  }
}
