const readings={
  '月明かり':'つきあかり','赤い岩':'あかいいわ','肉食恐竜':'にくしょくきょうりゅう',
  '草食恐竜':'そうしょくきょうりゅう','植物':'しょくぶつ','羽毛':'うもう',
  '中空':'ちゅうくう','体全体':'からだぜんたい','体当たり':'たいあたり',
  '図鑑':'ずかん','後ろ':'うしろ','曲がった':'まがった','沼':'ぬま','岩':'いわ',
  '帆':'ほ','歯':'は','骨':'ほね','鎌':'かま','尾':'お','角':'つの','首':'くび',
  '最終ステージ':'さいしゅうステージ','恐竜図鑑':'きょうりゅうずかん',
  '経験値':'けいけんち','必殺技':'ひっさつわざ','新記録':'しんきろく',
  '光の咆哮':'ひかりのほうこう','踏みつけ':'ふみつけ','ほえ声':'ほえごえ','夕焼け':'ゆうやけ',
  '一時停止':'いちじていし','読み込み中':'よみこみちゅう','到達':'とうたつ','習得':'しゅうとく',
  '出発':'しゅっぱつ','再挑戦':'さいちょうせん','再開':'さいかい','強化':'きょうか',
  '終了':'しゅうりょう','威力':'いりょく','最大':'さいだい','全画面':'ぜんがめん',
  '解除':'かいじょ','移動':'いどう','自動':'じどう','回復':'かいふく','成長':'せいちょう',
  '突破':'とっぱ','向き':'むき','新しい':'あたらしい','使える':'つかえる',
  '覚え':'おぼえ','倒れ':'たおれ','残る':'のこる','続き':'つづき','恐竜':'きょうりゅう',
  '力尽き':'ちからつき','爆発':'ばくはつ','噴水':'ふんすい','咆哮':'ほうこう',
  '入口':'いりぐち','次':'つぎ','谷':'たに','奥':'おく','森':'もり','横':'よこ',
  '煙':'けむり','秒':'びょう','火':'ひ','山':'やま','光':'ひかり','戻':'もど','休':'やす',
  '越':'こ','強':'つよ','敵':'てき',
};
const pattern=new RegExp(Object.keys(readings).join('|'),'g');

export function withRuby(element,text,extra=null){
  const parts=[];
  let offset=0;
  for(const match of text.matchAll(pattern)){
    const word=match[0];
    if(match.index>offset)parts.push(text.slice(offset,match.index));
    const ruby=document.createElement('ruby');
    const rt=document.createElement('rt');
    rt.textContent=readings[word];
    ruby.append(word,rt);
    parts.push(ruby);
    offset=match.index+word.length;
  }
  if(offset<text.length) parts.push(text.slice(offset));
  if(extra) parts.push(extra);
  element.replaceChildren(...parts);
}
