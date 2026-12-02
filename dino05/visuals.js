export function landscapeLight(c,w,h,ground,scenery){
  if(!scenery)return;
  c.fillStyle=scenery.tint;
  c.fillRect(0,0,w,h);
  const x=w*scenery.sun,y=h*.13,r=w*.56;
  const light=c.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,scenery.color+'72');
  light.addColorStop(.45,scenery.color+'22');
  light.addColorStop(1,scenery.color+'00');
  c.fillStyle=light;
  c.fillRect(0,0,w,ground);
  if(scenery.light===3||scenery.light===1){
    c.fillStyle=scenery.color+'1d';
    for(let i=0;i<3;i++){
      c.beginPath();c.moveTo(x+i*19,0);c.lineTo(x+30+i*19,0);
      c.lineTo(x-w*.29+i*61,ground);c.lineTo(x-w*.47+i*65,ground);c.fill();
    }
  }
}
export function drift(c,w,h,time,camera,scenery){
  const kind=scenery?.float??0;
  for(let i=0;i<18;i++){
    const speed=kind===1?14:kind===2?5:8;
    const domain=w+120;
    const x=((i*91+time*(speed+i%4)-camera*9)%domain+domain)%domain-60;
    const y=h*.19+((i*79)%101)/101*h*.53+Math.sin(time*.9+i)*(kind===1?13:7);
    if(kind===2){
      c.fillStyle='#b4d6cd15';
      c.beginPath();c.ellipse(x,y,w*.044,h*.009,0,0,Math.PI*2);c.fill();
    }else if(kind===1){
      c.fillStyle=i%2?'#b0b4769c':'#e5ac5790';
      c.beginPath();c.ellipse(x,y,3.3,1.2,Math.sin(time*2+i),0,Math.PI*2);c.fill();
    }else{
      c.fillStyle=kind===3?'#ff906bac':i%2?'#ffe5999c':'#d5e9dc88';
      c.fillRect(x,y,i%3+1,i%3+1);
    }
  }
}
export function burst(c,e,x,ground,unit){
  const p=Math.min(1,e.age/e.duration);
  const r=unit*e.size*.44;
  const colors={guard:'#7ff9d3',counter:'#ffe299',shock:'#f4ab65',slash:'#ffde9f',impact:'#ff9270',warning:'#ffc575',spray:'#8adbf4'};
  c.save();
  c.translate(x,ground-e.y*unit);
  if(e.flip)c.scale(-1,1);
  c.globalAlpha=1-p;
  c.strokeStyle=colors[e.key];
  c.fillStyle=colors[e.key];
  c.lineWidth=Math.max(1.5,unit*.047*(1-p));
  c.lineCap='round';
  if(e.key==='guard'||e.key==='warning'||e.key==='shock'){
    const radius=r*(.30+.82*p);
    const height=e.key==='guard'?radius*.8:radius*.21;
    c.beginPath();c.ellipse(0,0,radius,height,0,0,Math.PI*2);c.stroke();
  }
  if(e.key==='slash'||e.key==='counter'){
    c.beginPath();c.ellipse(0,0,r*(.6+p*.34),r*.34,-.46,-1.68,1.46);c.stroke();
  }
  const particles=e.key==='warning'?0:e.key==='spray'?11:7;
  for(let i=0;i<particles;i++){
    const angle=(i+.6)*2.39996;
    const distance=r*(.18+.91*p)*(.60+(i%3)*.22);
    const px=Math.cos(angle)*distance;
    const py=Math.sin(angle)*distance*.59+(e.key==='spray'?p*p*r*.21:0);
    c.beginPath();c.arc(px,py,Math.max(1,r*.065*(1-p)),0,Math.PI*2);c.fill();
  }
  c.restore();
}
