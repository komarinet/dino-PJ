import {creatures} from './data.js?v=10';

const facts={
  rex:'大きな頭とがっしりしたあごを持つ肉食恐竜。前あしには２本の指があり、太い尾で体のバランスを取っていたよ。',
  small:'細い体と長い尾を持つ小型の肉食恐竜。あしの骨が中空で、軽い体で動き回れたと考えられているよ。',
  raptor:'体に羽毛があった小型の肉食恐竜。後ろあしに、鎌のように曲がった大きなつめがあったよ。',
  armor:'背中をおおうかたい骨の板と、尾の先のこん棒が目印。植物を食べていたよ。',
  carno:'目の上に２本の角があり、前あしがとても短い肉食恐竜。顔を横から見ると角が見つけやすいよ。',
  trike:'顔に大きな３本の角と、首にえりのような骨がある草食恐竜。くちばしを使って植物を食べていたよ。',
  stego:'背中に大きな板が２列に並ぶ草食恐竜。長い尾の先にはとがったトゲがあるよ。',
  allo:'ノコギリのような歯と、大きなかぎづめを持つ肉食恐竜。目の上には小さな出っ張りがあるよ。',
  dilo:'頭に細長いとさかが２つ並ぶ肉食恐竜。とさかを何に使ったかは、まだわかっていないよ。',
  para:'頭の後ろに長くのびるとさかと、平たい口が目印。植物を食べていたよ。',
  pachy:'頭のてっぺんに丸く分厚い骨がある恐竜。横から見ると頭のまるみがよくわかるよ。',
  bary:'口が長く、前あしに大きなつめがある恐竜。魚を食べていた証拠も見つかっているよ。',
  giga:'南アメリカで見つかった、とても大きな肉食恐竜。長い頭と、大きな歯が目印だよ。',
  compy:'細い体と長い尾を持つ、小型の恐竜だよ。',
  kentro:'背中に小さな板があり、尾のほうには長いトゲが並ぶよ。',
  theri:'前あしの指に長い爪がある。横から見ると、その形がよくわかるよ。',
  iguano:'親指にトゲのような骨がある。くちばしにも注目してみよう。',
  ovi:'短いくちばしの形に注目してみよう。',
  cerato:'鼻の上に角を持つ肉食恐竜。横顔からその角がよくわかるよ。',
  mosa:'海でくらした大きなはちゅう類。ひれを持ち、長い尾で泳いだよ。',
  spino:'背中に帆のような形があり、口先が細長い肉食恐竜。魚も食べていたと考えられているよ。',
};

export class Guide {
  constructor(view,withRuby){
    this.view=view;
    this.withRuby=withRuby;
    this.list=document.getElementById('galleryList');
    this.detail=document.getElementById('guideDetail');
    this.name=document.getElementById('guideName');
    this.picture=document.getElementById('guidePicture');
    this.fact=document.getElementById('guideFact');
    this.note=document.getElementById('guideBattle');
    this.back=document.getElementById('guideBack');
    this.close=document.getElementById('closeGallery');
    this.title=document.getElementById('guideTitle');
    this.back.addEventListener('click',()=>this.showList());
  }
  build(){
    for(const [id,type] of Object.entries(creatures)){
      const button=document.createElement('button');
      button.className='guide-card';
      button.type='button';
      const art=document.createElement('canvas');
      art.width=360;art.height=192;
      art.setAttribute('aria-hidden','true');
      const label=document.createElement('strong');
      label.textContent=type.name;
      button.append(art,label);
      button.addEventListener('click',()=>this.showDinosaur(id,button));
      this.list.append(button);
      this.view.guidePose(art,type);
    }
  }
  showDinosaur(id,button){
    const type=creatures[id];
    this.activeButton=button;
    this.savedScroll=this.list.scrollTop;
    this.name.textContent=type.name;
    this.withRuby(this.fact,facts[id]);
    this.withRuby(this.note,type.note);
    this.view.guidePose(this.picture,type);
    this.list.hidden=true;
    this.title.hidden=true;
    this.close.hidden=true;
    this.detail.hidden=false;
    this.detail.scrollTop=0;
    this.back.focus({preventScroll:true});
  }
  showList(restore=true){
    this.detail.hidden=true;
    this.list.hidden=false;
    this.title.hidden=false;
    this.close.hidden=false;
    this.list.scrollTop=restore?(this.savedScroll??0):0;
    if(restore) this.activeButton?.focus({preventScroll:true});
    this.activeButton=null;
  }
}
