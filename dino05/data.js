export {stages} from './stages.js?v=10';

export const creatures = {
  rex:    {name:"ティラノサウルス", art:"rex", row:0, size:2.3, note:"谷を駆ける主人公。大きなあごと力強い咆哮。"},
  small:  {name:"コエロフィシス", art:"enemies", row:0, size:1.15, hp:29, damage:7, speed:.89, xp:6, reach:1.03, wind:.32, note:"素早い小型肉食恐竜。群れで迫る。"},
  raptor: {name:"ヴェロキラプトル", art:"enemies", row:1, size:1.48, hp:47, damage:10, speed:1.36, xp:10, reach:.94, wind:.48, note:"羽毛のある狩人。跳び越えて背後を狙う。"},
  armor:  {name:"アンキロサウルス", art:"enemies", row:2, size:2.15, hp:92, damage:13, speed:.32, xp:15, reach:.85, wind:.95, note:"分厚い装甲でかみつきを受け、尾のこん棒を振る。"},
  carno:  {name:"カルノタウルス", art:"enemies", row:3, size:3.35, hp:385, damage:35, speed:.58, xp:45, reach:1.25, wind:1.12, note:"二本角の谷の主。足を踏み鳴らしてから突進する。"},
  trike:  {name:"トリケラトプス", art:"more", row:0, size:2.45, hp:107, damage:15, speed:.48, xp:17, reach:.92, wind:.68, note:"大きな襟と角を構えて前から突く。"},
  stego:  {name:"ステゴサウルス", art:"more", row:1, size:2.75, hp:132, damage:17, speed:.40, xp:20, reach:1.04, wind:.8, note:"背に並ぶ骨板が目印。大きく尾を振る。"},
  allo:   {name:"アロサウルス", art:"more", row:2, size:3.72, hp:505, damage:35, speed:.69, xp:85, reach:1.38, wind:.94, note:"森の奥に巣くう巨体。大あごを開いて飛びかかる。"},
  dilo:   {name:"ディロフォサウルス", art:"newdinos", row:0, size:2.10, hp:110, damage:13, speed:1.2, xp:21, reach:1.11, wind:.49, note:"赤い岩の道に現れ、何頭かで走り寄ってくるよ。ほえ声でまとめて押し返そう。"},
  para:   {name:"パラサウロロフス", art:"newdinos", row:1, size:2.69, hp:168, damage:18, speed:.76, xp:24, reach:1.14, wind:.75, note:"かぶりを振って、横から体当たりするよ。構えに入ったら必殺技を当ててみよう。"},
  spino:  {name:"スピノサウルス", art:"newdinos", row:2, size:4.15, hp:710, damage:40, speed:.70, xp:118, reach:1.53, wind:1.38, note:"月明かりの沼を守るボス。口を大きく開いたら、長いあごで大きく踏み込んでくるよ。"},
  pachy:  {name:"パキケファロサウルス", art:"fauna", row:0, size:1.95, hp:98, damage:16, speed:1.08, xp:22, reach:1.05, wind:.62, rush:true, note:"丸い頭をひいてから体当たり。光る足元が合図だよ。"},
  bary:   {name:"バリオニクス", art:"fauna", row:1, size:2.66, hp:120, damage:15, speed:.73, xp:27, reach:1.06, wind:.81, ranged:true, note:"離れたところから水しぶきを飛ばすよ。ほかの恐竜の後ろにいるときは、光の咆哮が届きやすいよ。"},
  giga:   {name:"ギガノトサウルス", art:"fauna", row:2, size:4.13, hp:620, damage:34, speed:.74, xp:120, reach:1.43, wind:1.18, boss:true, note:"大きなあごで踏み込んでくるボス。節目の面では体力が減ると仲間を呼ぶよ。"},
  compy: {name:"コンプソグナトゥス",art:"boss-a",row:0,size:.92,hp:40,damage:8,speed:1.33,xp:4,reach:.79,wind:.36,note:"小さな体で何波にも分かれて押しよせる。"},
  kentro: {name:"ケントロサウルス",art:"boss-a",row:1,size:2.64,hp:155,damage:19,speed:.62,xp:24,reach:1.22,wind:.88,note:"尾のトゲをふり、ふり切ったあとにすきができる。"},
  theri: {name:"テリジノサウルス",art:"boss-a",row:2,size:3.34,hp:450,damage:29,speed:.65,xp:70,reach:1.43,wind:.83,note:"長い爪で二度続けて攻める。二撃目が終わったら近づこう。"},
  iguano: {name:"イグアノドン",art:"boss-a",row:3,size:2.77,hp:205,damage:20,speed:.70,xp:31,reach:1.05,wind:.85,note:"前あしを持ち上げたあとで踏みこむ。"},
  ovi: {name:"オヴィラプトル",art:"boss-b",row:0,size:1.68,hp:102,damage:13,speed:1.12,xp:20,reach:.92,wind:.57,note:"跳んで攻撃をかわす。着地するとしばらく動けない。"},
  cerato: {name:"ケラトサウルス",art:"boss-b",row:1,size:3.03,hp:403,damage:28,speed:.82,xp:63,reach:1.25,wind:.86,note:"仲間を先に呼び、その後ろから突っこんでくる。"},
  mosa: {name:"モササウルス",art:"boss-b",row:2,size:4.89,hp:660,damage:38,speed:.60,xp:112,reach:1.74,wind:1.03,note:"水の中から頭を出したときが、噛みつくチャンス。"},
};
export const skills = [
  {name:"ほえ声", level:1, effect:"roar", damage:30, cooldown:8, range:4.3, icon:0},
  {name:"しっぽ", level:2, effect:"light", damage:38, cooldown:10, range:2.7, icon:2},
  {name:"踏みつけ", level:3, effect:"blast", damage:62, cooldown:14, range:3.5, icon:0},
  {name:"光の咆哮", level:6, effect:"beam", damage:95, cooldown:18, range:7.0, icon:2},
];
export const xpFor = level => 22 + 18*(level-1) + 11*Math.min(level-1,19)**2 + Math.max(0,level-20)*178;
export const healthFor = level => 88 + (level-1)*20;
export const biteFor = level => 20 + (level-1)*7;
