import * as T from './assets/three.module.js';
import {GLTFLoader} from './assets/models/GLTFLoader.js';

// Only the reviewed assets live here. Other characters retain their prototype
// geometry until their individual models have passed the design review.
const sources={
  rex:'juvenile-rex.glb',
  raptor:'raptor-review.glb',
  spino:'spino-review.glb',
  ptera:'pterodactyl-review.glb',
  parent:'parent-rex-mobile.glb'
};
const assets=new Map();
export async function loadApprovedModels(){
  const loader=new GLTFLoader();
  await Promise.all(Object.entries(sources).map(async ([kind,file])=>{
    try{assets.set(kind,await loader.loadAsync('assets/models/'+file));}
    catch(err){console.warn('3D model unavailable:',kind,err);}
  }));
}
export function cloneRig(source){
  const copy=source.clone(true),map=new Map();
  const original=[],cloned=[];
  source.traverse(o=>original.push(o));copy.traverse(o=>cloned.push(o));
  original.forEach((o,i)=>map.set(o,cloned[i]));
  original.forEach((o,i)=>{
    if(!o.isSkinnedMesh)return;
    const c=cloned[i];
    c.skeleton=new T.Skeleton(o.skeleton.bones.map(b=>map.get(b)),o.skeleton.boneInverses);
    c.bind(c.skeleton,o.bindMatrix);
  });
  return copy;
}
export function approvedDinosaur(kind,scale=1){
  const asset=assets.get(kind);if(!asset)return null;
  const actor=new T.Group(),visual=kind==='rex'?cloneRig(asset.scene):asset.scene.clone(true);
  actor.add(visual);visual.rotation.y=Math.PI;
  const size=new T.Box3().setFromObject(visual).getSize(new T.Vector3());
  const desired={rex:6.4,raptor:3.5,spino:9.4,ptera:5.6,parent:10}[kind]*scale;
  visual.scale.setScalar(desired/Math.max(size.x,size.z));
  const bounds=new T.Box3().setFromObject(visual);
  visual.position.y=-bounds.min.y;
  actor.userData.kind=kind;
  actor.userData.approved={visual,mixer:kind==='rex'?new T.AnimationMixer(visual):null,clips:asset.animations,action:'',last:0,phase:Math.random()*6,baseY:visual.position.y};
  visual.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.userData.keepAsset=true;}});
  return actor;
}
export function animateApproved(actor,time,moving=false,attack=''){
  const a=actor?.userData?.approved;if(!a)return false;
  if(a.mixer){
    const key=attack?'04_Attack':moving?'02_Walk':'01_Idle';
    if(a.action!==key){a.mixer.stopAllAction();const clip=a.clips.find(c=>c.name.startsWith(key));if(clip){const track=a.mixer.clipAction(clip);track.reset().play();if(attack)track.timeScale=1.4;}a.action=key;}
    a.mixer.update(Math.min(.06,Math.max(0,time-a.last)));a.last=time;
    if(moving)a.visual.traverse(o=>{if(o.isBone&&o.name.startsWith('DEF-neck.'))o.rotation.z+=Math.sin(time*4)*.012;});
  }else{
    a.visual.position.y=a.baseY+(moving?Math.sin(time*9+a.phase)*.08:Math.sin(time*2+a.phase)*.025);
    a.visual.rotation.z=moving?Math.sin(time*5+a.phase)*.025:0;
  }
  return true;
}
