const rows=[
  ['たまごの谷','valley','small','carno',1,[[10,'small',2],[24,'small',2]],[[49,'small',2],[56,'small',2],[63,'small',2]],'敵の足元が光ったら「まもる」！'],
  ['夕焼けの森','forest','pachy','raptor',3,[[11,'small',2],[25,'raptor',2]],[[49,'small',2],[56,'dilo',2],[64,'raptor',2]],'ボスは左右から来るよ。ティラノは近い敵へ向き直るよ。'],
  ['火の山のむこう','ash','stego','allo',5,[[12,'pachy'],[25,'dilo',2]],[[49,'stego'],[56,'small',2],[64,'small',3]],'地鳴りのあと、火が引いたら攻めよう。'],
  ['赤い岩の道','badlands','trike','dilo',6,[[11,'dilo',2],[24,'armor']],[[49,'trike'],[56,'pachy',2],[64,'dilo',3]],'短い踏み込みのあとの、もう一歩に気をつけよう。'],
  ['月明かりの沼','wetlands','bary','spino',8,[[11,'bary'],[25,'armor',2]],[[49,'bary'],[56,'small',3],[64,'raptor',2]],'スピノが浅瀬から陸に上がったときが攻めどき。'],
  ['小さな足音の谷','valley','para','compy',10,[[12,'compy',3],[25,'small',3]],[[49,'compy',2],[56,'compy',2],[64,'compy',3]],'小さな敵は、引きつけてまとめて押し返そう。'],
  ['とげの岩場','badlands','kentro','theri',11,[[12,'stego'],[25,'pachy',2]],[[49,'kentro'],[56,'dilo',2],[64,'pachy',2]],'長い爪は二連撃。二撃目のあとが攻めどき。'],
  ['海鳴りの岸','shore','iguano','mosa',13,[[12,'bary'],[25,'iguano']],[[49,'para'],[56,'small',3],[64,'bary']], '水辺では、水面の動きに注目。'],
  ['風の石門','forest','ovi','cerato',14,[[12,'ovi',2],[25,'dilo',2]],[[49,'cerato'],[56,'ovi',2],[64,'raptor',2]],'大ボスが仲間を呼んだら、まとめて押し返そう。'],
  ['巨影の谷','ash','armor','giga',16,[[12,'armor',2],[25,'trike']],[[49,'kentro'],[56,'small',3],[64,'cerato',2]],'ギガノトが頭を下げたときに噛みつけるよ。'],
];
export const stages=rows.map(([name,biome,mid,boss,level,before,after,hint],i)=>({
  name,biome,level,hint,speed:3.4,length:76,
  enemies:[...before,...after],
  encounters:[{at:36,type:mid,role:'mid'},{at:76,type:boss,role:'big'}],
  damageFactor:1+i*.055,hpFactor:1+i*.16,
  scenery:{light:i%5,structure:Math.floor(i/2)%4,float:i%4,color:i===7?'#b0dbff':'#ffc57b',tint:i===7?'#17335641':'#7a49351d',sun:i%2?.72:.28},
}));
