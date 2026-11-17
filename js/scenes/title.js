/* Illustrated menu. Save deletion always requires a concrete confirmation. */
class TitleScene extends Phaser.Scene{
 constructor(){super('title');}
 create(){
  this._fading=false;this.confirmOpen=false;
  const P=Presentation;P.background(this,0);
  this.add.rectangle(230,360,530,720,0x081115,.6);
  P.text(this,76,108,'ОСКОЛКИ МИРА',13,'#bea572').setLetterSpacing(5);
  this.add.text(70,147,'ТРИГЛАВ',{fontFamily:'Georgia, serif',fontSize:64,fontStyle:'bold',color:'#efe3c7',stroke:'#10191b',strokeThickness:3}).setDepth(3001);
  P.text(this,76,236,'Мир расколот. Твой Домен ещё жив.',16,'#abb8ab');
  this.add.rectangle(77,286,56,2,0xc9a56b).setOrigin(0).setDepth(3001);
  if(META.started){
   addButton(this,230,356,310,54,'Продолжить',()=>fadeTo(this,'hub'),{depth:3002,color:0x243b35,stroke:0x8d9f78,size:19});
   addButton(this,230,422,310,48,'Новая игра',()=>this.tryNewGame(),{depth:3002});
  }else{
   addButton(this,230,356,310,56,'Войти в Домен',()=>this.tryNewGame(),{depth:3002,color:0x243b35,stroke:0x8d9f78,size:19});
   P.text(this,230,407,'Один герой. Четыре биома. Один путь.',12,'#788f83',3002).setOrigin(.5);
  }
  addButton(this,230,484,310,46,'Настройки',()=>fadeTo(this,'settings',{from:'title'}),{depth:3002});
  addButton(this,230,542,310,44,'Об игре',()=>this.credits(),{depth:3002});
  P.text(this,76,632,'WASD  движение     E  взаимодействие',12,'#7c9286');
  P.text(this,76,657,'ЛКМ  удар     Q  защита     Space  рывок',12,'#7c9286');
  P.text(this,W-32,H-28,BUILD_VERSION+'  ·  '+BUILD_DATE,11,'#8a9586').setOrigin(1,1);
  P.dust(this,20,20);
  AudioBus.playTrack('title');
  this.input.keyboard.once('keydown-ENTER',()=>{if(!this.confirmOpen){if(META.started)fadeTo(this,'hub');else this.tryNewGame();}});
 }
 tryNewGame(){if(META.started){this.openConfirmNewGame();return;}resetMeta();RUN.active=false;fadeTo(this,'hub');}
 openConfirmNewGame(){
  if(this.confirmOpen)return;this.confirmOpen=true;
  const P=Presentation,es=[P.backdrop(this,5000),P.panel(this,640,360,630,320,5001),P.text(this,640,255,'НАЧАТЬ ЗАНОВО?',26,P.C.bone,5002).setOrigin(.5),P.text(this,640,326,'Герои, улучшения и осколки этого сохранения будут сброшены.',16,P.C.muted,5002).setOrigin(.5).setWordWrapWidth(500).setAlign('center')];
  const close=()=>{es.forEach(o=>o.destroy());this.confirmOpen=false;};
  es.push(...addButton(this,500,446,236,48,'Начать заново',()=>{close();resetMeta();RUN.active=false;fadeTo(this,'hub');},{depth:5003,stroke:0xaa7160}));
  es.push(...addButton(this,780,446,236,48,'Отмена',close,{depth:5003}));
 }
 credits(){
  if(this.confirmOpen)return;this.confirmOpen=true;const P=Presentation;
  const es=[P.backdrop(this,5000),P.panel(this,640,360,740,430,5001),P.text(this,640,210,'ТРИГЛАВ: ОСКОЛКИ МИРА',28,P.C.bone,5002).setOrigin(.5),P.text(this,640,335,'Dark action roguelite × MOBA\nЧетыре биома и три слоя Домена.\n\nОригинальная графика создана с imagegen.\nМузыка сочинена и синтезирована для игры.\nДвижок: Phaser (MIT).',16,P.C.muted,5002).setOrigin(.5).setAlign('center')];
  es.push(...addButton(this,640,520,250,44,'Закрыть',()=>{es.forEach(o=>o.destroy());this.confirmOpen=false;},{depth:5003}));
 }
}
