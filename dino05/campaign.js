const regions=[
  ['valley','谷',['small','raptor','armor'],'carno'],
  ['forest','森',['raptor','dilo','pachy'],'allo'],
  ['ash','火山',['pachy','trike','stego'],'giga'],
  ['badlands','岩場',['dilo','pachy','para'],'carno'],
  ['wetlands','沼',['bary','para','armor'],'spino'],
];
const lights=[
  ['夕暮れ','#ffc57b','#763c2533',.23],
  ['朝もや','#ffdf9b','#b7c8ab28',.77],
  ['月影','#a3d4ff','#193e8254',.67],
  ['斜光','#fff3ba','#88704226',.34],
  ['嵐','#bbdcdf','#25465269',.81],
];
const landmarks=['立石','石の門','大きな化石','見張り台'];
const floats=['光の粒','葉','霧','火の粉'];
const encounters=[
  {hint:'群れを引きつけ、まとめて押し返そう。',lead:'swarm'},
  {hint:'後ろにも敵が来るよ。足元の合図を見よう。',lead:'rear'},
  {hint:'大きな敵の後ろからも攻撃が来るよ。',lead:'ranged'},
  {hint:'体当たりが来る前に、身をまもろう。',lead:'charge'},
  {hint:'ボスは体力が減ると仲間を呼ぶよ。',lead:'boss'},
];

export function campaign(opening){
  return Array.from({length:100},(_,index)=>{
    const [biome,region,locals,regionBoss]=regions[index%5];
    const light=Math.floor(index/5)%5;
    const structure=Math.floor(index/25);
    const float=(index+light*2+structure)%floats.length;
    const scenery={light,structure,float,color:lights[light][1],tint:lights[light][2],sun:lights[light][3]};
    if(opening[index])return {...opening[index],scenery};
    const mode=(Math.floor(index/5)+index%5+structure)%encounters.length;
    const {hint,lead}=encounters[mode];
    const count=[7,8,7,8,9][mode];
    const length=146+count*7+(index%5)*7+(index%10===9?22:0);
    const enemies=Array.from({length:count},(_,wave)=>{
      const x=Math.round(13+wave*(length-41)/count);
      const local=locals[(wave+Math.floor(index/5))%locals.length];
      const rear=lead==='rear'&&wave%3===1;
      const type=rear?'raptor':lead==='ranged'&&wave%3===1?'bary':lead==='charge'&&wave%3===0?'pachy':local;
      const size=lead==='swarm'&&wave%2===0?3:wave%3===0?2:1;
      return [x,type,size,rear];
    });
    const milestone=index%10===9;
    const boss=milestone&&index>=19?'giga':mode===4&&index%5!==4?'allo':regionBoss;
    enemies.push([length-3,boss,1,false,lead==='boss'||milestone]);
    return {
      name:lights[light][0]+'の'+region+'・'+landmarks[structure],
      biome,scenery,length,speed:2.95,
      bonus:1.08+index*.023,
      hpFactor:1.20+index*.048,
      damageFactor:1.12+index*.019,
      enemies,springs:[Math.round(length*.30),Math.round(length*.59),Math.round(length*.87)],
      hint,milestone,
    };
  });
}
