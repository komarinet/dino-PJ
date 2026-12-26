'use strict';
// Fictional reward forms. Preserve the original IDs and discovery records.
const blackForms=[
 {id:22,base:3,count:3,name:'黒晶コンプソ'},
 {id:23,base:1,count:9,name:'黒晶ラプトル'},
 {id:24,base:6,count:18,name:'黒晶スピノ'}
];
function blackForm(id){return blackForms.find(f=>f.id===id)}
function registerBlackForms(){
 for(const f of blackForms){
  creatures.push({...f,asset:f.base,category:'rare',unlock:0,detail:
    'ブラックビューティーの黒い化石から生まれた、ゲームだけの特別な姿。もとの恐竜は '+creatures[f.base].name+'。'});
  creatureHeight.push(creatureHeight[f.base]);
 }
}
function grantForms(){
 const fresh=[];
 for(const f of blackForms){
  if(data.fossils.length<f.count||data.dex.includes(f.id))continue;
  data.dex.push(f.id);
  fresh.push(f.name);
 }
 return fresh;
}
function rewardShelf(){
 return '<section class="gem-shelf"><h3>ブラックビューティー コレクション</h3><small>化石を集めると もらえる ゲーム限定の姿</small><div>'+
 blackForms.map(f=>{
  const have=data.dex.includes(f.id);
  return '<button class="'+(have?'found':'sealed')+'" '+(have?'data-hunter="'+f.id+'"':'disabled')+'>'+
    pic(f.id)+'<strong>'+f.name+'</strong><span>'+(have?'主役にえらぶ ›':'化石 '+f.count+'こ　あと '+(f.count-data.fossils.length)+'こ')+'</span></button>';
 }).join('')+'</div></section>';
}
