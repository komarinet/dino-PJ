'use strict';
// Project world-space meshes behind the 2D characters. Positive z points away.
function terrainMesh(scene,shore){
 let seed=731+scene;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const stone=shore?[68,67,67]:[[74,72,48],[81,81,68],[112,79,63],[74,86,65],[67,51,53],[64,67,96]][scene];
 const objects=[];
 function rock(x,z,r,h){
  const sides=7,faces=[],rings=[];
  for(let j=0;j<3;j++){
   const row=[];
   for(let i=0;i<sides;i++){
    let t=(i+j*.13)*Math.PI*2/sides,d=(.88+random()*.24)*[1,.84,.53][j];
    row.push([r*d*Math.cos(t),h*([-.24,.44,1][j]+random()*.18),r*d*.74*Math.sin(t)]);
   }
   rings.push(row);
  }
  function tri(a,b,c){
   const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
   const X=uy*vz-uz*vy,Y=uz*vx-ux*vz,Z=ux*vy-uy*vx;
   const light=.5+Math.max(0,(-X*.53+Y*.8+Z*.3)/Math.hypot(X,Y,Z))*.96+random()*.18;
   const color=stone.map((v,i)=>Math.round(v*light+(i===0?14:4)*light*light));
   faces.push({points:[a,b,c],color:'rgb('+color+')',depth:a[2]+b[2]+c[2]});
  }
  for(let i=0;i<sides;i++){
   const k=(i+1)%sides;
   for(let j=0;j<2;j++){
    let a=rings[j],b=rings[j+1];
    tri(a[i],b[i],a[k]);tri(b[i],b[k],a[k]);
   }
   tri(rings[2][k],rings[2][i],[0,h*1.15,0]);
  }
  faces.sort((a,b)=>b.depth-a.depth);
  objects.push({x,z,r,faces});
 }
 for(let i=0;i<32;i++){
  const z=4.2+random()*3.7,x=random()*32;
  const r=.17+random()**2*.72;
  rock(x,z,r,r*(.5+random()*.6));
  rock(x+r,z-.06,r*.39,r*.31);
 }
 for(let i=0;i<30;i++)rock(random()*32,2.8+random()*.5,.045+random()*.14,.035+random()*.105);
 return objects.sort((a,b)=>b.z-a.z);
}
function drawDepth(field,s,time){
 const canvas=field.querySelector('.terrain');
 if(!canvas)return;
 const reduced=data.settings.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const distance=reduced?0:s.distance||0;
 const width=canvas.clientWidth,height=canvas.clientHeight;
 if(!width||!height)return;
 const key=[width,height,distance,field.classList.contains('rage')].join('/');
 if(canvas.frame===key)return;
 canvas.frame=key;
 const pixel=Math.min(1.5,devicePixelRatio);
 canvas.width=width*pixel;canvas.height=height*pixel;
 const ctx=canvas.getContext('2d');
 ctx.scale(pixel,pixel);
 const objects=canvas.mesh??=terrainMesh(s.scene,s.stage.shore);
 const focal=height*1.28,camX=distance*3.55/focal,base=height*.56;
 for(const ob of objects){
  const x=(ob.x-camX%32+48)%32-16;
  const sx=width*.5+focal*x/ob.z;
  const r=focal*ob.r/ob.z;
  if(sx< -2*r||sx>width+2*r)continue;
  const sy=base+focal/ob.z;
  ctx.globalAlpha=.54;
  ctx.fillStyle='#131420';ctx.beginPath();ctx.ellipse(sx+r*.24,sy,r*1.34,r*.22,0,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=1;
  for(const f of ob.faces){
   ctx.beginPath();
   for(const [px,py,pz] of f.points){
    const k=focal/(ob.z+pz);
    ctx.lineTo(width*.5+(x+px)*k,base+(1-py)*k);
   }
   ctx.closePath();ctx.fillStyle=ctx.strokeStyle=f.color;ctx.lineWidth=.6;ctx.fill();ctx.stroke();
  }
 }
}
