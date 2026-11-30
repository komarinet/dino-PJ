import {creatures} from './data.js?v=5';
import {landscapeLight,drift,burst} from './visuals.js?v=5';
const asset = file => new URL('assets/'+file, import.meta.url);
const loadImage = url => new Promise((resolve,reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(Error('Missing image '+url));
  image.src = url;
});
const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
const edgeOffsets=[[-3,0],[3,0],[0,-3],[0,3],[-2,-2],[2,-2],[-2,2],[2,2]];
const isDinosaur = key => key==='rex'||key==='rexskills'||key==='enemies'||key==='more'||key==='newdinos'||key==='fauna'||key.endsWith('-fall');

export class View {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', {alpha:false});
    this.dinosaurFrames = new Map();
  }
  async load() {
    const response = await fetch(asset('atlas.json?v=5'));
    if(!response.ok) throw Error('Atlas unavailable');
    this.atlas = await response.json();
    const keys = Object.keys(this.atlas);
    const biomes=['valley','forest','ash','badlands','wetlands'];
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
    const offset = (bw-w)*(run ? .11+.77*clamp(camera/run.stage.length,0,1) : .50);
    c.drawImage(b,-offset,clamp(g-bh*.79,h-bh,0),bw,bh);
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
    if(!run){
      const size=Math.min(this.h*1.12,this.w*.88);
      this.shadow(this.w*.71,this.ground,size);
      this.sprite(c,'rex',Math.floor(time*.95)%2===0?8:9,this.w*.73,this.ground,size,true);
    } else {
      const lead=Math.max(this.w*.25,this.unit*1.53);
      const screenX=x=>lead+(x-run.camera)*this.unit;
      for(const item of run.items){
        const x=screenX(item.x);
        if(item.used||x<-100||x>this.w+100) continue;
        const grow=1+.10*Math.sin(time*4+item.x);
        this.sprite(c,'items',item.type,x,this.ground-this.unit*.09+Math.sin(time*4+item.x)*4,this.unit*.47*grow);
      }
      for(const actor of [...run.enemies,run.hero]){
        const x=screenX(actor.x);
        const isHero=actor===run.hero;
        const type=creatures[actor.type];
        const size=this.unit*type.size;
        if(x<-size||x>this.w+size) continue;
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
        }else if((actor.hurt>.16||actor.dead!==undefined)&&this.atlas[type.art+'-fall']){
          art=type.art+'-fall';
          frame=type.row*2+Number(actor.dead!==undefined);
        }else{
          frame=type.row*4+this.enemyFrame(actor,time);
        }
        this.sprite(c,art,frame,x,y,size,isHero?actor.face===-1:actor.face===1);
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
    }
    this.props(run?.camera??0,this.h*1.17,1.24,.51);
    if(!run && intro){
      const vignette=c.createLinearGradient(0,this.h*.76,0,this.h);
      vignette.addColorStop(0,'#07191500');vignette.addColorStop(1,'#07191599');
      c.fillStyle=vignette;c.fillRect(0,this.h*.76,this.w,this.h*.24);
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
