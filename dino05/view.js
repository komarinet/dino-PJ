import {creatures} from './data.js?v=7';
import {boneOrder} from './encounters.js?v=7';
import {landscapeLight,drift,burst} from './visuals.js?v=7';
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
    const response = await fetch(asset('atlas.json?v=7'));
    if(!response.ok) throw Error('Atlas unavailable');
    this.atlas = await response.json();
    const layout=await fetch(asset('fossil-layout.json?v=7'));
    if(!layout.ok)throw Error('Fossil layout unavailable');
    this.fossilLayout=await layout.json();
    const keys = Object.keys(this.atlas);
    const biomes=['valley','forest','ash','badlands','wetlands','shore'];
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
    const biome=run?.stage.biome??'valley';
    const b=this.images[biome];
    const camera = run?.camera ?? 0;
    c.fillStyle = '#253833'; c.fillRect(0,0,w,h);
    const scale = Math.max(w/b.width,h/b.height)*1.14;
    const bw = b.width*scale, bh=b.height*scale;
    const arenaPan=run?.encounter?(camera-run.encounter.origin)*this.unit*.34:0;
    const shake=run?.shake>0?Math.sin(run.shake*92)*run.shake*13:0;
    const offset=clamp((bw-w)*(run?.stage ? .15+.65*clamp(camera/(run.stage.length+8),0,1) : .50)+arenaPan-shake,0,bw-w);
    c.drawImage(b,-offset,clamp(g-bh*.79,h-bh,0),bw,bh);
    if(run?.index===4){
      const moonX=w*.67-camera*this.unit*.025;
      this.sprite(c,'arrival-props',8,moonX,h*.36,this.unit*.69);
      c.save();c.globalCompositeOperation='screen';c.globalAlpha=.52+.11*Math.sin(time*2.1);
      this.sprite(c,'arrival-props',9,moonX,g-h*.085,this.unit*2.12);
      c.restore();
    }
    const fog = c.createLinearGradient(0,g-h*.36,0,g+h*.04);
    fog.addColorStop(0,'#728f8c00');
    fog.addColorStop(.44,'#627d7970');
    fog.addColorStop(.76,'#3b59566b');
    fog.addColorStop(1,'#34444100');
    c.fillStyle=fog; c.fillRect(0,g-h*.36,w,h*.40);
    landscapeLight(c,w,h,g,run?.stage.scenery);
    drift(c,w,h,time,camera,run?.stage.scenery);
    if(run&&this.images.structures){
      const step=this.unit*9;
      const offset=camera*this.unit*.34;
      const first=Math.floor(offset/step);
      c.globalAlpha=.67;
      for(let i=first-1;i<=first+Math.ceil(w/step)+1;i++){
        const x=(i+.7)*step-offset;
        this.sprite(c,'structures',run.stage.scenery.structure,x,g-.045*h,this.unit*(2.1+((i%3+3)%3)*.16));
      }
      c.globalAlpha=1;
    }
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
  props(camera, y, factor, size) {
    if(!this.images.terrain) return;
    const step=this.unit*2.65;
    const position=camera*this.unit*factor;
    const first=Math.floor(position/step);
    for(let i=first-1;i<first+Math.ceil(this.w/step)+2;i++){
      const index=(i*7%4+4)%4;
      this.sprite(this.ctx,'terrain',index,i*step-position,y,this.unit*size*(2+(index%3)*.45));
    }
  }
  shadow(x,y,width) {
    const c=this.ctx;
    c.fillStyle='#121b16a0'; c.beginPath();
    c.ellipse(x,y,width*.32,width*.048,0,0,Math.PI*2); c.fill();
  }
  render(run, time, intro) {
    if(!this.background || !this.w) return;
    const c=this.ctx;
    c.setTransform(this.dpr,0,0,this.dpr,0,0);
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
      const shake=run.shake>0?Math.sin(run.shake*92)*run.shake*13:0;
      c.save();c.translate(shake,0);
      this.drawFossils(run,screenX);
      const entrance=run.encounter?.entrance;
      const introducing=run.encounter?.phase==='intro';
      if(entrance)this.drawEntrance(entrance,screenX,introducing,false);
      for(const item of run.items){
        const x=screenX(item.x);
        if(item.used||x<-100||x>this.w+100) continue;
        const grow=1+.10*Math.sin(time*4+item.x);
        this.sprite(c,'items',item.type,x,this.ground-this.unit*.09+Math.sin(time*4+item.x)*4,this.unit*.47*grow);
      }
      for(const actor of [...run.enemies,...(introducing?entrance.actors:[]),run.hero]){
        const x=screenX(actor.x);
        const isHero=actor===run.hero;
        const type=creatures[actor.type];
        const size=this.unit*type.size*(actor.type==='giga'&&actor.arena?1.85:1);
        if(x<-size||x>this.w+size||actor.hidden||actor.submerged||actor.hp<=0&&actor.arena) continue;
        const y=this.ground+(actor.air??0)*-this.unit;
        const fade=actor.dead===undefined?1:Math.max(0,1-actor.dead/.85);
        c.globalAlpha=fade;
        this.shadow(x,this.ground,size);
        if(actor.wind>0 && !isHero && actor.hp>0){
          const warning=clamp(1-actor.wind/type.wind,.08,1);
          c.strokeStyle=actor.boss?'#ffb46f':'#f4d285';c.lineWidth=2+warning*2;
          c.beginPath();c.ellipse(x,this.ground+.025*this.unit,size*.45,this.unit*.11,0,0,7);c.stroke();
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
        if(actor.type==='mosa'&&actor.arena){
          c.save();
          c.beginPath();c.rect(0,0,this.w,this.ground+this.unit*.09);c.clip();
          this.sprite(c,'mosa-head',frame%4,x-this.unit*.48,y+this.unit*.22,size*.68,false);
          c.restore();
        }else this.sprite(c,art,frame,x,y,size,isHero?actor.face===-1:actor.face===1,actor.angle??0);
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
      if(entrance)this.drawEntrance(entrance,screenX,introducing,true);
      for(const effect of run.effects){
        const x=screenX(effect.x);
        if(!this.atlas[effect.key]){
          burst(c,effect,x,this.ground,this.unit);
          continue;
        }
        const age=effect.age/effect.duration;
        const index=Math.min(3,Math.floor(age*4));
        c.globalAlpha=age>.73?(1-age)/.27:1;
        if(effect.key==='roar'||effect.key==='beam') c.globalCompositeOperation='screen';
        this.sprite(c,effect.key,index,x,this.ground-this.unit*effect.y,this.unit*effect.size,effect.flip);
        c.globalCompositeOperation='source-over';
        c.globalAlpha=1;
      }
      if(run.hero.hp>0){
        for(const hit of run.hits){
          c.globalAlpha=Math.min(1,hit.time*2.5);
          c.font='900 '+Math.round(this.unit*.26)+'px system-ui';
          c.textAlign='center';c.lineWidth=3;c.strokeStyle='#201914';
          const y=this.ground-this.unit*(.88+(1-hit.time)*.46);
          c.strokeText(hit.label,screenX(hit.x),y);
          c.fillStyle=hit.heal?'#a8fac2':hit.hero?'#ff9274':'#ffe799';c.fillText(hit.label,screenX(hit.x),y);
        }
        c.globalAlpha=1;
      }
      c.restore();
    }
    this.props(run?.camera??0,this.h*1.17,1.24,.51);
    if(!run && intro){
      const vignette=c.createLinearGradient(0,this.h*.76,0,this.h);
      vignette.addColorStop(0,'#07191500');vignette.addColorStop(1,'#07191599');
      c.fillStyle=vignette;c.fillRect(0,this.h*.76,this.w,this.h*.24);
    }
  }
  drawEntrance(entrance,screenX,introducing,front){
    const c=this.ctx,u=this.unit,g=this.ground;
    const {scene,elapsed:t,plan,encounter}=entrance;
    const x=offset=>screenX(encounter.origin+offset);
    const prop=(frame,offset,y,width,flip=false,angle=0)=>this.sprite(c,'arrival-props',frame,x(offset),g-y*u,width*u,flip,angle);
    const p=(start,end)=>clamp((t-start)/(end-start),0,1);
    if(!front){
      if(scene==='bridge'&&introducing){
        c.globalAlpha=.82;
        for(let i=0;i<4;i++)prop(14,1.8+i*.9,-.12,1.42);
        c.globalAlpha=1;
      }
      if(scene==='raptor'&&introducing){
        prop(12,-2.6,-.08,1.46,true);
        prop(12,4.4,0,2.1);
      }
      if(scene==='rocks'||scene==='bend'||scene==='arch'||scene==='ledge'){
        if(introducing)this.sprite(c,'terrain',scene==='arch'?3:1,x(scene==='rocks'?4.55:5.5),g,1.55*u);
      }
      if(scene==='spino'&&introducing&&t>.32&&t<1.24){
        prop(13,6.5-2.32*p(.32,1.24),-.10,.95+1.4*p(.32,1.24));
      }
      if((scene==='mosa'||scene==='shallows'||scene==='spino')&&introducing){
        c.save();c.globalAlpha=.37;
        prop(9,3.75,-.02,scene==='mosa'?5.5:3.0);
        c.restore();
      }
      if(scene==='giga'&&introducing&&t>=.06&&t<entrance.entryEnd){
        prop(16,4.72,3.9*(1-p(.08,.59))**2,2.58);
        if(t>.68)prop(17,3.96,.78+2.43*(1-p(.69,1.63)),4.03);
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
      if(crack&&scene==='woods')prop(27,offset-.48,.18,.99,false,.28+p(plan.crack,plan.breakAt)*.8);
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
      const scale=p(1.54,1.98);
      if(t>1.54&&t<2.77){
        c.save();c.beginPath();c.rect(0,0,this.w,g+u*.10);c.clip();
        if(t>=1.85&&t<2.66){
          const dive=p(2.12,2.66);
          prop(t<2.08?18:19,3.32+dive*.57,-dive*1.9,4.15);
        }
        c.globalAlpha=t<1.85?scale*.31:Math.max(0,1-p(2.06,2.77))*.91;
        prop(t<1.85?15:10,3.3,-.08,1.05+scale*3.32);
        c.restore();
      }
    }
  }
  drawFossils(run,screenX){
    const c=this.ctx;
    const sequence=['skull','ribcage','front-limbs','hind-limbs','tail-base','tail-tip'];
    for(const bone of run.fossils){
      const art=this.fossilLayout[bone.type];
      const index=boneOrder.indexOf(bone.type);
      if(!art||index<0||bone.water&&(bone.drop??0)>.94)continue;
      const x=screenX(bone.x),width=this.unit*bone.size;
      const [w,h]=art.size;
      if(x<-width||x>this.w+width)continue;
      const scale=width/w;
      const direction=bone.face===1?-1:1;
      const drop=bone.drop??0;
      if(drop<.38||!bone.release){
        if(bone.water){
          c.save();c.beginPath();c.rect(0,0,this.w,this.ground+.12*this.unit);c.clip();
        }
        const frameWidth=this.atlas.fossils.width*scale;
        this.sprite(c,'fossils',index,x,this.ground+(bone.water?.16*this.unit:0),frameWidth,direction<0);
        if(bone.water)c.restore();
        continue;
      }
      for(const [frame,sx,sy,sw,sh,name] of art.parts){
        const order=sequence.indexOf(name);
        const delay=(name==='skull'&&bone.type==='giga'?.19:order*.024);
        const p=Math.max(0,Math.min(1,(drop-.38-delay)/.57));
        const initialX=(sx+sw/2-w/2)*scale;
        const initialY=(sy+sh/2-h)*scale;
        const landX=initialX+(order%2===0?-1:1)*this.unit*(bone.type==='giga'?.43:.21);
        const landY=bone.water?this.unit*.24:-Math.min(sh*scale*.22,this.unit*.13);
        const fall=p*p;
        const px=x+direction*(initialX+(landX-initialX)*p);
        const py=this.ground+initialY+(landY-initialY)*fall;
        if(bone.water&&py>this.ground+.07*this.unit)continue;
        this.sprite(c,'fossil-fragments',frame,px,py+sh*scale/2,this.atlas['fossil-fragments'].width*scale,direction<0,p*((order%2?1:-1)*(.28+order*.10)));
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
