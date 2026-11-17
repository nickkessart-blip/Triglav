/* Fixed classes. No aspects; the run always begins in the Forest. */
class SelectScene extends Phaser.Scene{
 constructor(){super('select');}
 init(d={}){this.mode=d.mode||'run';this.fromLayer=d.layer||'domain';}
 create(){
  this._fading=false;Presentation.syncUnlocks();const P=Presentation;P.background(this,.89);
  P.text(this,48,35,this.mode==='training'?'ТРЕНИРОВОЧНАЯ АРЕНА':this.mode==='view'?'ОБИТЕЛЬ ГЕРОЕВ':'ВЫБЕРИ ГЕРОЯ',29);
  P.text(this,48,78,'Божество выбирает. Смертный проходит путь.',14,P.C.muted);
  const ids=Object.keys(HEROES);if(!this.selected||!HEROES[this.selected])this.selected=META.unlocked[RUN.heroId]?RUN.heroId:'warrior';
  ids.forEach((id,i)=>{
   const h=HEROES[id],y=159+i*91,unlocked=META.unlocked[id],selected=id===this.selected;
   addButton(this,169,y,250,76,'',()=>{this.selected=id;this.scene.restart({mode:this.mode,layer:this.fromLayer});},{depth:3001,color:selected?0x263a35:0x101b1f,stroke:selected?0xc7ad77:0x354b43});
   this.add.image(81,y,'hero_'+id).setDisplaySize(62,62).setAlpha(unlocked?1:.38).setDepth(3002);
   P.text(this,123,y-17,L(h.name),16,unlocked?P.C.bone:'#819087');P.text(this,123,y+9,unlocked?L(h.role):'Закрыт',12,unlocked?'#8abdaf':'#6d7d75');
  });
  const h=HEROES[this.selected],unlocked=META.unlocked[this.selected];
  P.panel(this,528,324,394,417,3000);
  this.add.ellipse(528,382,210,38,0x000000,.4).setDepth(3001);
  this.heroPreview=this.add.image(528,265,'portrait_'+this.selected).setDepth(3002).setAlpha(unlocked?1:.55);
  this.tweens.add({targets:this.heroPreview,y:262,duration:1800,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
  P.text(this,528,422,L(h.name),27).setOrigin(.5);P.text(this,528,463,L(h.desc).replace(' Пока закрыт.',''),14,P.C.muted).setOrigin(.5).setWordWrapWidth(330).setAlign('center');
  P.panel(this,989,324,472,417,3000);
  const skills=[['ЛКМ','Базовая атака',h.damage+' урона · Комбо '+h.comboLen],['ПКМ',L(h.abilities.skill.name),skillDesc(this.selected,'skill')],['Q',L(h.abilities.q.name),skillDesc(this.selected,'q')],['R',L(h.abilities.r.name),skillDesc(this.selected,'r')]];
  skills.forEach(([key,name,desc],i)=>{
   const y=146+i*94;P.text(this,779,y,key,13,'#c7ad77');P.text(this,841,y,name,17);
   const label=P.text(this,841,y+28,desc,12,P.C.muted);label.setWordWrapWidth(345);
   if(i>0)P.text(this,1189,y,[null,'25 ⚡ · 3 сек.','35 ⚡ · 8 сек.','60 ⚡ · 12 сек.'][i],10,'#75aaa5').setOrigin(1,0);
  });
  if(!unlocked)P.text(this,528,564,P.unlockText(this.selected),13,'#d5b57c').setOrigin(.5).setWordWrapWidth(430).setAlign('center');
  const route=['ЛЕС','БОЛОТО','КАМЕНЬ','ЛЁД'];route.forEach((name,i)=>{const x=810+i*112;P.text(this,x,568,(i===0?'◆ ':'◇ ')+name,12,i===0?'#dbbc82':'#6d8b80').setOrigin(.5);});
  P.text(this,980,599,'4 биома подряд · 5 комнат в каждом',12,P.C.muted).setOrigin(.5);
  let label=this.mode==='training'?'Тренироваться':this.mode==='view'?'Вернуться':'Начать забег';
  const canBuy=this.selected==='support'&&!unlocked&&META.bossesTotal>=5&&META.shards>=150;
  if(canBuy)label='Открыть за 150 ✦';else if(!unlocked)label='Герой закрыт';
  addButton(this,527,660,346,50,label,()=>{
   if(canBuy){if(META.unlocked.support||META.shards<150)return;META.shards-=150;META.unlocked.support=true;saveMeta();this.scene.restart({mode:this.mode,layer:this.fromLayer});return;}
   if(this.mode==='view'){fadeTo(this,'hub',{layer:this.fromLayer});return;}
   if(!META.unlocked[this.selected])return;
   RUN.heroId=this.selected;RUN.aspectId=null;
   if(this.mode==='training'){
    RUN.active=false;RUN.shardsEarned=0;RUN.regionIndex=0;RUN.region='forest';RUN.playerState=null;RUN.blessings=[];RUN.items=[];
    fadeTo(this,'arena',{heroId:this.selected,mode:'training',nodeType:'training',roomKind:'combat'});
   }else{
    RUN.reset(this.selected);if(META.buildings.fountain>=1)RUN.gold+=10;
    RUN.currentRoomKind='combat';RUN.currentRoomNodeType='lane';RUN.entrySide=null;
    fadeTo(this,'arena',{heroId:this.selected,mode:'run',nodeType:'lane',roomKind:'combat'});
   }
  },{depth:3003,color:0x243a32,stroke:0x90a27b,size:18,disabled:!unlocked&&!canBuy});
  addButton(this,989,660,300,48,'Назад',()=>fadeTo(this,'hub',{layer:this.fromLayer}),{depth:3003});
  this.input.keyboard.once('keydown-ESC',()=>fadeTo(this,'hub',{layer:this.fromLayer}));
 }
}
