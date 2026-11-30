export const creatures = {
  rex:    {name:"ティラノサウルス", art:"rex", row:0, size:2.3, note:"谷を駆ける主人公。大きなあごと力強い咆哮。"},
  small:  {name:"コエロフィシス", art:"enemies", row:0, size:1.15, hp:29, damage:7, speed:.89, xp:6, reach:1.03, wind:.32, note:"素早い小型肉食恐竜。群れで迫る。"},
  raptor: {name:"ヴェロキラプトル", art:"enemies", row:1, size:1.48, hp:47, damage:10, speed:1.36, xp:10, reach:.94, wind:.48, note:"羽毛のある狩人。跳び越えて背後を狙う。"},
  armor:  {name:"アンキロサウルス", art:"enemies", row:2, size:2.15, hp:92, damage:13, speed:.32, xp:15, reach:.85, wind:.95, note:"分厚い装甲でかみつきを受け、尾のこん棒を振る。"},
  carno:  {name:"カルノタウルス", art:"enemies", row:3, size:3.35, hp:385, damage:35, speed:.58, xp:45, reach:1.25, wind:1.12, note:"二本角の谷の主。足を踏み鳴らしてから突進する。"},
  trike:  {name:"トリケラトプス", art:"more", row:0, size:2.45, hp:107, damage:15, speed:.48, xp:17, reach:.92, wind:.68, note:"大きな襟と角を構えて前から突く。"},
  stego:  {name:"ステゴサウルス", art:"more", row:1, size:2.75, hp:132, damage:17, speed:.40, xp:20, reach:1.04, wind:.8, note:"背に並ぶ骨板が目印。大きく尾を振る。"},
  allo:   {name:"アロサウルス", art:"more", row:2, size:3.72, hp:505, damage:35, speed:.69, xp:85, reach:1.38, wind:.94, note:"森の奥に巣くう巨体。大あごを開いて飛びかかる。"},
};
export const skills = [
  {name:"ほえ声", level:1, effect:"roar", damage:30, cooldown:8, range:4.3, icon:0},
  {name:"しっぽ", level:2, effect:"light", damage:38, cooldown:10, range:2.7, icon:2},
  {name:"踏みつけ", level:3, effect:"blast", damage:62, cooldown:14, range:3.5, icon:0},
  {name:"光の咆哮", level:6, effect:"beam", damage:95, cooldown:18, range:7.0, icon:2},
];
export const stages = [
  {name:"たまごの谷", biome:"valley", length:175, speed:2.65, enemies:[
    [13,"small",2], [30,"small",3], [47,"raptor"], [66,"small",2], [87,"raptor",2],
    [106,"armor"], [125,"small",3], [145,"raptor",2], [172,"carno"],
  ], springs:[53,119]},
  {name:"夕焼けの森", biome:"forest", length:279, speed:2.65, bonus:1.13, enemies:[
    [16,"small",3], [33,"raptor",2], [52,"trike"], [71,"raptor",2], [89,"stego"],
    [109,"small",4], [127,"armor",2], [147,"trike"], [165,"raptor",3], [184,"stego",2],
    [204,"carno"], [226,"trike",2], [249,"raptor",3], [276,"allo"],
  ], springs:[98,191,237]},
  {name:"火の山のむこう", biome:"ash", length:329, speed:2.70, bonus:1.8, enemies:[
    [16,"armor",2], [37,"raptor",3], [55,"stego",2], [74,"trike",2], [92,"carno"],
    [113,"small",5], [133,"armor",2], [152,"raptor",4], [174,"stego",2], [193,"allo"],
    [217,"trike",3], [239,"carno"], [264,"raptor",4], [287,"armor",3], [325,"allo"],
  ], springs:[81,161,250,300]},
];
export const xpFor = level => 22 + 18*(level-1) + 11*(level-1)**2;
export const healthFor = level => 88 + (level-1)*20;
export const biteFor = level => 20 + (level-1)*7;
