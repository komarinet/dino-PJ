import * as T from './assets/three.module.js';
import {GLTFLoader} from './assets/models/GLTFLoader.js';
import {KTX2Loader} from './assets/models/KTX2Loader.js';
import {MeshoptDecoder} from './assets/models/meshopt_decoder.module.js';
import {STAGES} from './config.js';
import {loadTextures,mesh,dinosaur,animateDino,fossilModel} from './models.js';
import {createWorld,center,ground,clamp} from './world.js';
import {updateTreeVisibility,visibleOccluders} from './visibility.js';
import {cloneRig} from './game-models.js';

const $=s=>document.querySelector(s),canvas=$('#preview'),message=$('#message');
let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}
catch{message.textContent='3D表示にはWebGL対応のブラウザが必要です。';throw new Error('WebGL unavailable');}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.5;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.1,500),hemi=new T.HemisphereLight(0xe5f3ff,0x9d9f90,3),sun=new T.DirectionalLight(0xffedcf,4.2);
const ktx2=new KTX2Loader().setTranscoderPath('./assets/models/basis/').detectSupport(renderer);
const loader=new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);
scene.add(hemi,sun,sun.target);sun.position.set(-11,22,-12);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=4;
const eyeLight=new T.PointLight(0xfff9e8,1.7,36);scene.add(eyeLight);
Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:80});
let root=new T.Group();scene.add(root);
const lists={
  hero:[['prototype','若いティラノ｜採用モデル','本編に採用した3Dモデル。歩行と噛みつきを確認できます。'],['parent','親ティラノ｜別原型','若いティラノとは独立した全身3Dモデル。静止造形の確認用で、動きは未制作。'],['rex','旧主人公ティラノ','比較用の旧仮造形。']],
  ally:[['raptor','ヴェロキラプトル｜本編採用','本編に採用した造形。歩行と攻撃の専用モーションは今後制作。'],['trike','トリケラトプス｜造形案','写実モデルで角・フリル・皮膚を確認。静止モデルで、動きは制作前です。'],['brachio','ブラキオサウルス｜造形案','長い首と四肢の輪郭を確認。静止モデルで、ゲームへの登場方法は検討中です。'],['bary','バリオニクス','湿原のオトモ · 現行の仮モデル'],['anky','アンキロサウルス','施設のオトモ · 現行の仮モデル'],['ptera','翼竜（プテロダクティル）｜本編採用','火山のオトモに採用した翼竜モデル。羽ばたきモーションは今後制作。'],['ptera_alt','翼竜の造形候補｜別種','プテロダクティルの写実モデル。プテラノドンとは別種で、翼の展開も未制作。'],['rex','若いティラノ','海岸のオトモ · 現行の仮モデル']],
  enemy:[['dilo','ディロフォサウルス｜素体','独立した3D原型。襟を含む一体型造形は制作待ちで、本編には未採用。'],['carno','カルノタウルス｜専用モデル待ち','共通ティラノから作った案を撤回。独立した全身原型の制作待ち。'],['spino','スピノサウルス｜本編採用','第3面ボスに採用した造形。攻撃の専用モーションは今後制作。'],['allo','アロサウルス｜専用モデル待ち','共通ティラノから作った案を撤回。独立した全身原型の制作待ち。'],['giga','ギガノトサウルス｜専用モデル待ち','共通ティラノから作った案を撤回。独立した全身原型の制作待ち。'],['indominus','インドミナス｜専用モデル待ち','共通ティラノから作った案を撤回。参照画像に合わせた独立した全身原型の制作待ち。']],
  environment:STAGES.map((c,i)=>[String(i),c.name,`${c.en} · 実際のステージ地形と素材`])
};
const reviewModels={raptor:['raptor-review.glb',5.6],trike:['trike-review.glb',8.5],spino:['spino-review.glb',10.5],brachio:['brachio-review.glb',13],dilo:['dilo-review.glb',6],parent:['parent-rex-mobile.glb',12],ptera:['pterodactyl-review.glb',6],ptera_alt:['pterodactyl-review.glb',6]};
const withdrawn=new Set(['carno','allo','giga','indominus']);
const reviewSources={raptor:'velociraptor',trike:'triceratops',spino:'spinosaurus',brachio:'brachiosaurus',ptera_alt:'pterodactyl',ptera:'pterodactyl'};
const modelCache=new Map();let requestId=0,assetType='',neckBones=[],headBone=null;
let category='hero',subject='prototype',actor=null,world=null,tree=null,under=false,rexAsset=null,mixer=null,clipKey='',frill=null;
let yaw=.65,pitch=.28,distance=10,time=0,focus=new T.Vector3(0,1.7,0),drag=new Map();
function clear(){if(mixer)mixer.stopAllAction();mixer=null;clipKey='';assetType='';neckBones=[];headBone=null;scene.remove(root);const geos=new Set(),mats=new Set();root.traverse(o=>{if(o.userData?.keepAsset)return;if(o.geometry)geos.add(o.geometry);if(o.material&&!o.material.userData?.shared)mats.add(o.material);});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());root=new T.Group();scene.add(root);actor=world=tree=frill=null;}
async function choose(categoryName,key){
  const id=++requestId;
  category=categoryName;subject=key;under=false;clear();
  message.classList.add('hidden');
  const item=lists[category].find(x=>x[0]===subject)||lists[category][0];
  $('#subjectName').textContent=item[1];$('#subjectNote').textContent=item[2];
  $('#subject').innerHTML=lists[category].map(x=>`<option value="${x[0]}">${x[1]}</option>`).join('');$('#subject').value=subject;
  document.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===category)));
  const button=$('#underTree');button.classList.add('hidden');const frillButton=$('#frillToggle');frillButton.classList.add('hidden');
  const credit=$('#credit');credit.classList.toggle('hidden',subject!=='prototype'&&!reviewModels[subject]);
  credit.innerHTML=subject==='parent'?'3D原型：<a href="https://grab3d.com/models/creatures/t-rex/" target="_blank" rel="noopener noreferrer">Grab3D T-Rex</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a>。独立した静止モデルを軽量化。'
    :subject==='dilo'?'3D原型：<a href="https://sketchfab.com/3d-models/dilophosaurus-d09b3aa874db4e1cbf29a14797ca351f" target="_blank" rel="noopener noreferrer">Marcel Schanz</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>。プレビュー用に軽量化。'
    :reviewSources[subject]?`3D原型：<a href="https://grab3d.com/models/creatures/${reviewSources[subject]}/" target="_blank" rel="noopener noreferrer">Grab3D</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a>。プレビュー用に軽量化。`
    :'3D原型：<a href="https://animalanimator.com/free-3d-animated-t-rex-reference/" target="_blank" rel="noopener noreferrer">AnimalAnimator.com</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>。配色・模様を変更。';
  $('#conceptOpen').classList.toggle('hidden',category!=='hero'||subject!=='prototype');
  $('#motion').disabled=Boolean(reviewModels[subject]||withdrawn.has(subject));$('#motion').title=reviewModels[subject]?'この造形案は静止モデルです':'';
  document.querySelectorAll('[data-jump]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.jump===`${category}:${subject}`)));
  if(category==='environment'){
    const n=Number(subject),c=STAGES[n];renderer.toneMappingExposure=1.35;hemi.intensity=2.8;sun.intensity=4;scene.background=new T.Color(c.sky).lerp(new T.Color(0xffffff),.16);scene.fog=new T.FogExp2(c.fog,.007);
    hemi.color.setHex(0xe8f2ed);hemi.groundColor.setHex(0xb8aaa0);sun.color.setHex(c.light);
    world=createWorld(root,n,c);
    actor=dinosaur('rex');root.add(actor);
    const z=220,x=center(z,n);actor.position.set(x,ground(x,z,n),z);
    const fossil=fossilModel(1);fossil.position.set(x+5,ground(x+5,z,n)+.15,z);root.add(fossil);
    const candidates=world.trees.filter(t=>Math.abs(t.z-z)<38);
    tree=candidates.sort((a,b)=>Math.abs(a.z-z)+Math.abs(a.x-x)-Math.abs(b.z-z)-Math.abs(b.x-x))[0]||null;
    if(tree){fossil.position.set(tree.x+1.8,ground(tree.x+1.8,tree.z+1,n)+.15,tree.z+1);
      button.classList.remove('hidden');button.textContent='木の下で確認';
      $('#subjectNote').textContent+=' · 木の下での見通しも試せます';}
    focus.set(actor.position.x,actor.position.y+2,actor.position.z);
    yaw=.48;pitch=.6;distance=31;
  }else{
    renderer.toneMappingExposure=subject==='prototype'?1.12:1.5;hemi.intensity=subject==='prototype'?2.1:3;sun.intensity=subject==='prototype'?3.1:4.2;
    scene.background=new T.Color(0xc5d5d2);scene.fog=null;hemi.color.setHex(0xe7f2ff);hemi.groundColor.setHex(0xa7a99c);sun.color.setHex(0xffedcf);
    const floor=mesh(root,new T.CircleGeometry(20,48),new T.MeshStandardMaterial({color:0xa9b6a8,roughness:1}));floor.rotation.x=-Math.PI/2;
    let review=null;
    if(reviewModels[subject]){
      message.textContent='3D造形を読み込んでいます…';message.classList.remove('hidden');
      try{
        if(!modelCache.has(subject))modelCache.set(subject,loader.loadAsync(`assets/models/${reviewModels[subject][0]}`));
        review=await modelCache.get(subject);
      }catch{if(id!==requestId)return;modelCache.delete(subject);message.textContent='造形を読み込めませんでした。再読み込みしてください。';return;}
      if(id!==requestId)return;
      review.scene.traverse(o=>{o.userData.keepAsset=true;if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
      message.classList.add('hidden');
    }
    if(withdrawn.has(subject)){
      message.textContent='共通モデルの流用案を撤回しました。専用の全身モデルを制作中です。';
      message.classList.remove('hidden');focus.set(0,1.9,.45);yaw=.65;pitch=.22;distance=18;
      $('#motion').value='idle';return;
    }
    actor=subject==='prototype'?rexAsset.scene:review?cloneRig(review.scene):dinosaur(subject,subject==='ptera'?1.35:1);
    root.add(actor);
    if(subject==='prototype'){
      assetType='rex';
      actor.scale.setScalar(10);actor.rotation.y=Math.PI;actor.position.set(0,0,0);
      const bounds=new T.Box3().setFromObject(actor);actor.position.y=-bounds.min.y;
      const fit=new T.Box3().setFromObject(actor);focus.copy(fit.getCenter(new T.Vector3()));
      mixer=new T.AnimationMixer(actor);
      actor.traverse(o=>{if(o.isBone&&o.name.startsWith('DEF-neck.'))neckBones.push(o);if(o.isBone&&o.name==='DEF-head')headBone=o;
        if(o.isMesh&&o.name.startsWith('Cornea.')&&!o.userData.reviewEyeAdjusted){o.material=o.material.clone();o.material.opacity=.42;o.material.roughness=.035;o.userData.reviewEyeAdjusted=true;}
        if(o.isMesh&&o.name.startsWith('Eye.')&&!o.userData.reviewEyeAdjusted){o.material=o.material.clone();o.material.roughness=.16;o.material.emissive=new T.Color(0x49300d);o.material.emissiveIntensity=.13;o.userData.reviewEyeAdjusted=true;}});
    }else if(review){
      assetType='static';const bounds=new T.Box3().setFromObject(actor),size=bounds.getSize(new T.Vector3());
      actor.scale.setScalar(reviewModels[subject][1]/Math.max(size.x,size.z));
      actor.rotation.y=Math.PI;
      const placed=new T.Box3().setFromObject(actor);actor.position.y=-placed.min.y;
      focus.copy(new T.Box3().setFromObject(actor).getCenter(new T.Vector3()));
    }else focus.set(0,1.9,.45);
    yaw=subject==='prototype'?.85:review?.65:1.12;pitch=.22;distance=subject==='brachio'?39:subject==='parent'?26:subject==='prototype'?21:review?18:subject==='ptera'?16:14;
  }
  $('#motion').value='idle';
}
document.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>choose(b.dataset.category,lists[b.dataset.category][0][0]));
document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{const [c,s]=b.dataset.jump.split(':');choose(c,s);});
$('#subject').onchange=e=>choose(category,e.target.value);
$('#frillToggle').onclick=()=>{if(!frill)return;frill.visible=!frill.visible;$('#frillToggle').textContent=frill.visible?'襟を閉じる':'襟を開く';$('#frillToggle').setAttribute('aria-pressed',String(frill.visible));};
$('#conceptOpen').onclick=()=>$('#conceptDialog').showModal();$('#conceptClose').onclick=()=>$('#conceptDialog').close();
$('#underTree').onclick=()=>{
  if(!tree||category!=='environment')return;
  under=!under;
  const n=Number(subject),z=under?tree.z:220,x=under?tree.x:center(220,n);
  actor.position.set(x,ground(x,z,n),z);
  $('#underTree').textContent=under?'木の外へ戻る':'木の下で確認';
};
$('#turnLeft').onclick=()=>yaw-=.35;$('#turnRight').onclick=()=>yaw+=.35;
$('#zoomIn').onclick=()=>distance=clamp(distance-2,4,70);
$('#zoomOut').onclick=()=>distance=clamp(distance+2,4,70);
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag.set(e.pointerId,[e.clientX,e.clientY]);});
canvas.addEventListener('pointermove',e=>{if(!drag.has(e.pointerId))return;const prev=drag.get(e.pointerId);if(drag.size===1){yaw-=(e.clientX-prev[0])*.008;pitch=clamp(pitch+(e.clientY-prev[1])*.006,.12,1.25);}else if(drag.size===2){const other=[...drag.entries()].find(([id])=>id!==e.pointerId)?.[1];if(other){const old=Math.hypot(prev[0]-other[0],prev[1]-other[1]),now=Math.hypot(e.clientX-other[0],e.clientY-other[1]);distance=clamp(distance+(old-now)*.06,4,70);}}drag.set(e.pointerId,[e.clientX,e.clientY]);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>drag.delete(e.pointerId));
canvas.addEventListener('wheel',e=>{e.preventDefault();distance=clamp(distance+Math.sign(e.deltaY)*1.4,4,70);},{passive:false});
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();
try{[rexAsset]=await Promise.all([new GLTFLoader().loadAsync('assets/models/juvenile-rex.glb'),loadTextures()]);rexAsset.scene.traverse(o=>{o.userData.keepAsset=true;if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});message.classList.add('hidden');choose('hero','prototype');}
catch{message.textContent='素材を読み込めませんでした。再読み込みしてください。';}
let last=performance.now();function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;
  if(!actor){camera.position.copy(focus).add(new T.Vector3(8,5,-14));camera.lookAt(focus);renderer.render(scene,camera);return;}
  const motion=$('#motion').value;
  if(mixer){const next=motion==='walk'?'02_Walk':motion==='bite'?'04_Attack':'01_Idle';if(next!==clipKey){mixer.stopAllAction();const source=rexAsset.animations.find(a=>a.name.startsWith(next));if(source){const clip=motion==='bite'?T.AnimationUtils.subclip(source,'Quick Bite',15,65,30):source;const action=mixer.clipAction(clip);action.reset().play();if(motion==='bite')action.timeScale=1.35;}clipKey=next;}mixer.update(dt);
    if(motion==='walk'){
      // Blend a visible, restrained neck follow-through onto the source gait.
      neckBones.forEach((bone,i)=>{bone.rotation.z+=Math.sin(time*4.19-i*.36)*(.026+i*.006);bone.rotation.x+=Math.sin(time*4.19-i*.45)*.012;});
      if(headBone)headBone.rotation.z+=Math.sin(time*4.19-1.5)*.032;
    }
  }
  else if(assetType!=='static')animateDino(actor,time,motion==='walk',motion==='bite'?'bite':'',motion==='bite'?(Math.sin(time*2)+1)/2:0);
  if(world){world.chunks.forEach(c=>c.visible=Math.abs(c.userData.z-actor.position.z)<95);updateTreeVisibility(world.trees,actor.position);}
  const target=category==='environment'?actor.position.clone().add(new T.Vector3(0,2,2)):focus;
  focus.lerp(target,1-Math.exp(-dt*6));
  const offset=new T.Vector3(Math.sin(yaw)*Math.cos(pitch)*distance,Math.sin(pitch)*distance,-Math.cos(yaw)*Math.cos(pitch)*distance);
  camera.position.copy(focus).add(offset);camera.lookAt(focus);
  eyeLight.position.copy(camera.position).lerp(focus,.25);
  if(world){const ray=new T.Raycaster(camera.position,focus.clone().sub(camera.position).normalize(),0,distance);
    const hit=new Set(ray.intersectObjects(visibleOccluders(world.occluders),false).map(x=>x.object));
    for(const o of world.occluders){if(hit.has(o)&&!o.userData.previewMat){o.userData.previewOriginal=o.material;o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.18;o.material.depthWrite=false;o.userData.previewMat=true;}
      else if(!hit.has(o)&&o.userData.previewMat){o.material.dispose();o.material=o.userData.previewOriginal;o.userData.previewMat=false;}}
  }
  sun.position.copy(focus).add(new T.Vector3(-16,26,-12));sun.target.position.copy(focus);
  renderer.render(scene,camera);
}requestAnimationFrame(frame);
