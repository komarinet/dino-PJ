const profiles={
  0:{heights:[[0,0],[9,0],[22,.96],[34,.18],[43,.18],[62,0]],zones:[]},
  1:{heights:[[0,0],[20,.3],[26,0],[46,0],[59,.38],[67,0]],zones:[[26,45,'bridge'],[47,67,'forest']]},
  2:{heights:[[0,0],[11,0],[25,2.5],[33,2.5],[44,1.4],[65,1.4]],zones:[[14,45,'cliff']]},
  3:{heights:[[0,0],[8,0],[23,3.25],[29,3.25],[46,.12],[67,.12]],zones:[[7,28,'ridge'],[29,46,'tunnel']]},
  4:{heights:[[0,2.8],[9,2.8],[24,0],[65,0],[72,.28],[82,.28]],zones:[[6,24,'fog'],[24,69,'shallows']]},
  5:{heights:[[0,0],[17,0],[30,.36],[48,0]],zones:[[48,68,'grass']]},
  6:{heights:[[0,0],[12,0],[29,2.6],[44,2.6],[65,0]],zones:[[13,48,'cliff']]},
  7:{heights:[[0,1.8],[12,1.8],[28,0]],zones:[[22,46,'shallows']]},
  8:{heights:[[0,0],[25,.48],[45,.48],[60,0]],zones:[[13,28,'forest'],[46,60,'tunnel']]},
  9:{heights:[[0,0],[13,0],[33,3.3],[44,3.3],[66,0]],zones:[[18,59,'cliff']]},
};
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b));
const smooth=n=>{const t=clamp(n);return t*t*(3-2*t);};

export function groundHeight(index,x){
  const points=profiles[index]?.heights;
  if(!points)return 0;
  if(x<=points[0][0])return points[0][1];
  for(let i=1;i<points.length;i++){
    const [right,height]=points[i];
    if(x>right)continue;
    const [left,base]=points[i-1];
    return base+(height-base)*smooth((x-left)/(right-left));
  }
  return points.at(-1)[1];
}

export function terrainAt(index,x){
  return profiles[index]?.zones.find(([start,end])=>x>=start&&x<end)?.[2]??null;
}

const backgroundFor={ridge:'terrain-ridge',tunnel:'terrain-cave',fog:'terrain-mist',shallows:'terrain-mist',cliff:'terrain-cliff'};
export function sceneryBlend(index,x){
  return (profiles[index]?.zones??[]).flatMap(([start,end,kind])=>{
    const image=backgroundFor[kind];
    const amount=smooth((x-start+5)/8)*smooth((end+5-x)/8);
    return image&&amount>.002?[{image,amount:amount*(kind==='shallows'?.61:.95)}]:[];
  });
}

export function surfaceFrame(view,run,screenX){
  const {ctx:c,unit:u,ground:g,w,h}=view;
  const index=run.terrainIndex;
  const anchor=groundHeight(index,run.hero.x);
  const xAt=p=>run.camera+(p-screenX(run.camera))/u;
  const height=x=>g-(groundHeight(index,x)-anchor)*u;
  const tilt=x=>Math.atan2(height(x+.4)-height(x-.4),u*.8);
  const visible=(start,end)=>screenX(end)>-4*u&&screenX(start)<w+4*u;
  const prop=(frame,x,y,width,angle=0,flip=false)=>view.sprite(c,'terrain-layers',frame,screenX(x),y,u*width,flip,angle);

  function path(offset=0){
    const offsetAt=typeof offset==='function'?offset:()=>offset;
    const step=Math.max(12,u*.23);
    c.beginPath();
    c.moveTo(-step,height(xAt(-step))+offsetAt(xAt(-step)));
    for(let px=0;px<=w+step;px+=step)c.lineTo(px,height(xAt(px))+offsetAt(xAt(px)));
  }

  function floor(time){
    const substrate=view.images[index===3?'terrain-ridge':index===4?'terrain-mist':run.stage.biome];
    const sw=substrate.width,sh=substrate.height;
    const earth=c.createLinearGradient(0,g-u*.45,0,h);
    earth.addColorStop(0,'#504639');
    earth.addColorStop(.41,'#4b4030');
    earth.addColorStop(1,'#192923');
    path(1);
    c.lineTo(w+40,h+30);c.lineTo(-40,h+30);c.closePath();
    c.fillStyle=earth;c.fill();
    c.save();c.clip();
    for(let i=Math.floor(xAt(-u)/2.4);i<=Math.ceil(xAt(w+u)/2.4);i++){
      const x=i*2.4;
      const seed=(i*71%19+19)%19/19;
      c.save();
      c.translate(screenX(x),height(x));
      c.rotate(tilt(x));
      c.drawImage(substrate,sw*seed*.69,sh*.845,sw*.27,sh*.15,-u*1.23,-u*.18,u*2.62,u*1.07);
      c.restore();
    }
    const shadow=c.createLinearGradient(0,g-u*.3,0,h);
    shadow.addColorStop(0,'#17282300');shadow.addColorStop(1,'#152623c9');
    c.fillStyle=shadow;c.fillRect(0,0,w,h);
    c.restore();

    for(let i=Math.floor(xAt(-u)*2);i<Math.ceil(xAt(w+u)*2);i++){
      const x=i*.5;
      if(['bridge','shallows'].includes(terrainAt(index,x)))continue;
      const n=Math.abs((i*197+19)%89)/89;
      const y=height(x)+u*(.035+n*.27);
      c.fillStyle=i%2?'#a4917470':'#241e1888';
      c.beginPath();c.ellipse(screenX(x),y,u*(.013+n*.044),u*(.008+n*.020),tilt(x),0,7);c.fill();
    }
    for(const [start,end,kind] of profiles[index]?.zones??[]){
      if(!visible(start,end))continue;
      if(kind==='bridge')bridge(start,end,time);
      if(kind==='cliff'||kind==='ridge'){
        c.save();c.globalAlpha=.49;
        for(let x=start+.8;x<end;x+=2.15)if(visible(x,x))prop(5,x,height(x)+u*.09,.29+(Math.abs(x*13%3))*.10,tilt(x));
        c.restore();
      }
      if(kind==='tunnel'){
        c.save();c.globalAlpha=.68;
        for(let x=start+.55;x<end;x+=3)prop(3,x,height(x)-u*1.69,4.7);
        c.restore();
      }
    }
  }

  function bridge(start,end,time){
    const x=screenX(start),right=screenX(end),y=height(start);
    const water=c.createLinearGradient(0,y,0,h);
    water.addColorStop(0,'#152f34');
    water.addColorStop(.45,'#356269');
    water.addColorStop(1,'#213e41');
    c.fillStyle=water;c.fillRect(x,y,right-x,h-y);
    const river=view.images['terrain-mist'];
    c.save();
    c.beginPath();c.rect(x,y,right-x,h-y);c.clip();
    c.globalAlpha=.65;
    const span=u*5.4;
    for(let px=x+Math.max(0,Math.floor((-span-x)/span))*span;px<Math.min(right,w+span);px+=span){
      c.drawImage(river,river.width*.16,river.height*.65,river.width*.73,river.height*.18,px,y,span+.75,Math.max(1,h-y));
    }
    c.restore();
    waterRings(start,end,-u*.49,time,.37);
    c.fillStyle='#4e3a2a';c.fillRect(x,y-u*.025,right-x,u*.13);
    const segments=Math.ceil((end-start)/2.1);
    const length=(end-start)/segments;
    const deckDepth=u*(length+.12)*view.atlas['terrain-layers'].frames[0][3]/view.atlas['terrain-layers'].width;
    for(let i=0;i<segments;i++)prop(0,start+(i+.5)*length,y+deckDepth,length+.12);
    prop(5,start-.26,height(start)+u*.10,.95);
    prop(5,end+.32,height(end)+u*.10,1.06,0,true);
  }

  function waterRings(start,end,offset,time,alpha){
    c.save();c.globalAlpha=alpha;c.strokeStyle='#d0efed';c.lineWidth=Math.max(1,u*.009);
    for(let j=Math.floor(Math.max(start,xAt(-u))*2);j<=Math.ceil(Math.min(end,xAt(w+u))*2);j++){
      const x=j*.5+(Math.sin(time*1.05+j)*.14);
      if(x<start||x>end)continue;
      const y=height(x)-offset+u*(.024+j%5*.033);
      c.beginPath();c.ellipse(screenX(x),y,u*(.2+j%4*.082),u*.022,0,.2,Math.PI*.94);c.stroke();
    }
    c.restore();
  }

  function foreground(time){
    for(const [start,end,kind] of profiles[index]?.zones??[]){
      if(!visible(start,end))continue;
      const left=Math.max(-u,screenX(start)),right=Math.min(w+u,screenX(end));
      c.save();
      c.beginPath();c.rect(left,0,right-left,h);c.clip();
      if(kind==='shallows'){
        const tint=c.createLinearGradient(0,g-u*.15,0,h);
        tint.addColorStop(0,'#91c9ca16');
        tint.addColorStop(.49,'#4a838769');
        tint.addColorStop(1,'#2d626b9b');
        path(x=>{
          const depth=smooth(Math.min(x-start,end-x)/1.75);
          return (1-depth)*(h-g+u*.35)-u*.105;
        });
        c.lineTo(w+40,h);c.lineTo(-40,h);c.closePath();
        c.fillStyle=tint;c.fill();
        waterRings(start,end,u*.04,time,.38);
      }else if(kind==='fog'){
        const band=c.createLinearGradient(0,g-u*.72,0,g+u*.17);
        band.addColorStop(0,'#cce3df00');band.addColorStop(.57,'#b9d8d47b');band.addColorStop(1,'#bddddc08');
        c.fillStyle=band;c.fillRect(left,g-u*.72,right-left,u*.89);
        for(let x=start+1.6;x<end;x+=4.25){
          if(!visible(x,x))continue;
          c.globalAlpha=.51;
          prop(2,x+Math.sin(time*.71+x)*.92,height(x)+u*.07,5.1);
        }
      }else if(kind==='forest'||kind==='grass'){
        const branch=kind==='forest';
        for(let x=start+1.45;x<end;x+=branch?3.1:1.86){
          if(!visible(x,x))continue;
          const active=[run.hero,...run.enemies].some(actor=>actor.hp>0&&Math.abs(actor.x-x)<1.42);
          c.globalAlpha=active?(branch?.30:.45):(branch?.78:.66);
          const wave=Math.sin(time*(branch?1.32:2.5)+x);
          prop(branch?1:4,x,height(x)+u*(branch?.11:.14),branch?2.7:1.89,wave*(branch?.037:.12),Math.floor(x)%2===0);
        }
      }
      c.restore();
    }
  }
  return {height,tilt,floor,foreground};
}

export function hitFlash(c,x,y,u,age){
  c.save();
  c.translate(x,y);
  c.scale(1+age*.90,1+age*.90);
  c.globalAlpha=(1-age)*.94;
  c.beginPath();
  for(let i=0;i<24;i++){
    const turn=i*Math.PI/12;
    const r=(i%2===0?.29+(i%3)*.023:.069)*u;
    const px=Math.cos(turn)*r,py=Math.sin(turn)*r;
    if(i===0)c.moveTo(px,py);else c.lineTo(px,py);
  }
  c.closePath();c.strokeStyle='#33271f';c.lineWidth=Math.max(1,u*.017);c.stroke();
  c.fillStyle='#fff5df';c.fill();
  c.restore();
}
