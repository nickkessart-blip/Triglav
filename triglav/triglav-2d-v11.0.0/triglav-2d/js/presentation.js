/* Shared native UI, terrain rendering and presentation hooks. No remote assets. */
(function(){
 'use strict';
 const C={ink:0x080e12,panel:0x101c20,line:0x405650,gold:0xc9a56b,bone:'#f1e6ce',muted:'#99ada7',cyan:0x73c6bf};
 function text(s,x,y,label,size=16,color=C.bone,depth=3001){return s.add.text(x,y,label,{fontFamily:'Arial, sans-serif',fontSize:size,color,lineSpacing:5,wordWrap:{width:1000}}).setDepth(depth).setScrollFactor(0);}
 function panel(s,x,y,w,h,depth=3000){
   const g=s.add.graphics().setDepth(depth).setScrollFactor(0);
   g.fillStyle(C.ink,.96);g.fillRoundedRect(x-w/2,y-h/2,w,h,8);
   g.lineStyle(1,C.line,.9);g.strokeRoundedRect(x-w/2,y-h/2,w,h,8);
   g.lineStyle(1,C.gold,.55);g.lineBetween(x-w/2+18,y-h/2,x+w/2-18,y-h/2);return g;
 }
 function backdrop(s,depth=4000,alpha=.88){return s.add.rectangle(W/2,H/2,W,H,C.ink,alpha).setInteractive().setDepth(depth).setScrollFactor(0);}
 window.addButton=function(s,x,y,w,h,label,cb,opts={}){
   const depth=opts.depth||0,container=s.add.container(x,y).setDepth(depth).setScrollFactor(0);
   const g=s.add.graphics();
   const draw=hover=>{
     g.clear();g.fillStyle(opts.color||C.panel,.98);
     const points=[{x:-w/2+8,y:-h/2},{x:w/2-8,y:-h/2},{x:w/2,y:-h/2+8},{x:w/2,y:h/2-8},{x:w/2-8,y:h/2},{x:-w/2+8,y:h/2},{x:-w/2,y:h/2-8},{x:-w/2,y:-h/2+8}];
     g.fillPoints(points,true);g.lineStyle(hover?2:1,hover?0xe9c68a:(opts.stroke||C.line),1);g.strokePoints(points,true);
     g.lineStyle(1,0xffffff,.045);g.lineBetween(-w/2+12,-h/2+4,w/2-12,-h/2+4);
   };draw(false);
   const tx=s.add.text(0,0,label,{fontFamily:'Arial, sans-serif',fontSize:opts.size||17,color:opts.text||C.bone,align:'center',lineSpacing:5,wordWrap:{width:w-28}}).setOrigin(.5);
   container.add([g,tx]);container.setSize(w,h).setInteractive(new Phaser.Geom.Rectangle(-w/2,-h/2,w,h),Phaser.Geom.Rectangle.Contains);
   container.input.cursor='pointer';
   container.on('pointerover',()=>draw(true));container.on('pointerout',()=>draw(false));
   container.on('pointerdown',()=>{if(opts.disabled||s._fading)return;uiTone(true);cb();});
   if(opts.disabled)container.setAlpha(.4);
   return [container,tx];
 };
 function dust(s,depth=2,count=18){
   if(SETTINGS.particles<1)count=Math.ceil(count/2);
   for(let i=0;i<count;i++){
     const p=s.add.circle(60+Math.random()*(W-120),Math.random()*H,Math.random()<.6?1:2,0xd2bc87,.14+Math.random()*.25).setScrollFactor(0).setDepth(depth);
     s.tweens.add({targets:p,y:p.y-100,alpha:0,duration:7000+Math.random()*6000,delay:Math.random()*4000,repeat:-1,onRepeat:()=>{p.y=H+20;}});
   }
 }
 function background(s,dim=.55){
   const img=s.add.image(W/2,H/2,'menu_art').setDepth(-20);img.setScale(Math.max(W/img.width,H/img.height));
   s.add.rectangle(W/2,H/2,W,H,C.ink,dim).setDepth(-19);return img;
 }
 function prepare(scene){
   const color=n=>'#'+n.toString(16).padStart(6,'0');
   const specs={tile_grass_a:[0x243a30,'grass'],tile_grass_b:[0x253b31,'grass'],tile_grass_dark_a:[0x192b27,'grass'],tile_grass_dark_b:[0x1a2c28,'grass'],
    tile_arena_a:[0x283a32,'grass'],tile_arena_b:[0x293b33,'grass'],tile_arena_dark_a:[0x1e302a,'grass'],tile_arena_dark_b:[0x1f312b,'grass'],
    tile_arena_boss_a:[0x292832,'stone'],tile_arena_boss_b:[0x2a2933,'stone'],tile_swamp_a:[0x293a30,'grass'],tile_swamp_b:[0x2a3b31,'grass'],
    tile_stone_a:[0x343b40,'stone'],tile_stone_b:[0x353c41,'stone'],tile_ice_a:[0x3b5960,'ice'],tile_ice_b:[0x3c5a61,'ice'],
    tile_path:[0x766f55,'stone'],tile_stone:[0x4a5352,'stone'],tile_cave_a:[0x273032,'stone'],tile_cave_b:[0x283133,'stone'],tile_hall_a:[0x313b3e,'stone'],tile_hall_b:[0x323c3f,'stone'],tile_river:[0x1e414b,'water']};
   for(const [key,[fill,kind]] of Object.entries(specs)){
     if(scene.textures.exists(key))scene.textures.remove(key);
     const tex=scene.textures.createCanvas(key,64,32),ctx=tex.getContext();
     ctx.beginPath();ctx.moveTo(32,0);ctx.lineTo(64,16);ctx.lineTo(32,32);ctx.lineTo(0,16);ctx.closePath();ctx.fillStyle=color(fill);ctx.fill();ctx.save();ctx.clip();
     let seed=key.split('').reduce((s,c)=>s+c.charCodeAt(0),7);const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
     for(let i=0;i<(kind==='water'?0:25);i++){
       const x=random()*64,y=random()*32;ctx.strokeStyle=kind==='grass'?'rgba(132,153,106,.14)':kind==='ice'?'rgba(167,215,214,.16)':'rgba(167,173,154,.12)';
       ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2+random()*5,y-(kind==='grass'?2:1));ctx.stroke();
     }
     if(kind==='stone'){ctx.strokeStyle='rgba(10,15,19,.18)';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(9,18);ctx.lineTo(24,11);ctx.lineTo(32,15);ctx.stroke();}
     if(kind==='water'){ctx.strokeStyle='rgba(121,178,176,.17)';ctx.lineWidth=.8;for(let y=5;y<32;y+=10){ctx.beginPath();ctx.moveTo(-5,y);ctx.bezierCurveTo(14,y-6,37,y+7,69,y-2);ctx.stroke();}}
     ctx.restore();tex.refresh();
   }
 }
 function syncUnlocks(){
   let changed=false;
   for(const [id,condition] of [['assassin',META.bossesTotal>=1],['archer',META.bossesTotal>=3],['mage',Object.values(META.heroCycles).some(Boolean)]]){
     if(condition&&!META.unlocked[id]){META.unlocked[id]=true;changed=true;}
   }
   if(changed)saveMeta();
 }
 const unlockText=id=>({warrior:'Доступен',assassin:'Победите первого босса',archer:'Победите 3 боссов · '+(META.bossesTotal||0)+'/3',support:'5 боссов и 150 осколков',mage:'Завершите все 4 биома за один забег'})[id];
 window.Presentation={C,text,panel,backdrop,dust,background,prepare,syncUnlocks,unlockText};

 // Ground cells are baked after the spatial layer is built. Objects stay separate.
 const build=HubScene.prototype.buildLayer;
 HubScene.prototype.buildLayer=function(name){
   build.call(this,name);
   const floor=this.layerGroup.getChildren().filter(o=>o.type==='Image'&&/^tile_(grass|path|stone|cave|hall|river)/.test(o.texture.key));
   if(floor.length){
     const minX=Math.floor(Math.min(...floor.map(o=>o.x-o.displayWidth/2))),minY=Math.floor(Math.min(...floor.map(o=>o.y-o.displayHeight/2)));
     const maxX=Math.ceil(Math.max(...floor.map(o=>o.x+o.displayWidth/2))),maxY=Math.ceil(Math.max(...floor.map(o=>o.y+o.displayHeight/2)));
     const key='hub_baked_'+name;
     if(this.textures.exists(key))this.textures.remove(key);
     const tex=this.textures.createCanvas(key,maxX-minX,maxY-minY),ctx=tex.getContext();
     floor.sort((a,b)=>a.depth-b.depth);
     for(const o of floor){ctx.globalAlpha=o.alpha;ctx.drawImage(o.texture.getSourceImage(),o.x-o.displayWidth/2-minX,o.y-o.displayHeight/2-minY,o.displayWidth,o.displayHeight);this.layerGroup.remove(o,true,true);}
     ctx.globalAlpha=1;tex.refresh();this.layerGroup.add(this.add.image(minX,minY,key).setOrigin(0).setDepth(-500));
   }
   for(const o of this.objects){
     o.img.setOrigin(.5,.90);o.img.y=iso(o.ix,o.iy).y+6;
     const shadow=this.add.ellipse(o.img.x,iso(o.ix,o.iy).y+6,62,17,0x000000,.25).setDepth(o.img.depth-2);this.layerGroup.add(shadow);
     o.lvlT.setY(o.img.y-o.img.displayHeight*.9-10);
     if(o.kind==='portal'){
       const halo=this.add.ellipse(o.img.x,o.img.y-12,88,32,0x66cfcb,.10).setDepth(o.img.depth-1);this.layerGroup.add(halo);
       this.layerTweens.push(this.tweens.add({targets:[halo,o.img],alpha:{from:.75,to:1},duration:1500,yoyo:true,repeat:-1}));
     }
   }
   this.god.o.setOrigin(.5,.75);
   AudioBus.playTrack(name==='caves'?'caves':'hub');
 };
 const hubCreate=HubScene.prototype.create;
 HubScene.prototype.create=function(){this._fading=false;syncUnlocks();hubCreate.call(this);AudioBus.playTrack(this.currentLayer==='caves'?'caves':'hub');};
 const hubHud=HubScene.prototype.buildHud;
 HubScene.prototype.buildHud=function(){
   panel(this,640,50,1240,84,3050);panel(this,640,682,980,44,3050);
   hubHud.call(this);
   this.layerT.setFontFamily('Georgia, serif').setFontSize(24);
   text(this,640,32,'ЧЕРТОГ  /  ДОМЕН  /  ПЕЩЕРЫ',12,C.muted,3101).setOrigin(.5);
   text(this,640,54,'Q / Z — у лестницы     ·     E — взаимодействие',11,'#748f87',3101).setOrigin(.5);
 };
 const hubUpdate=HubScene.prototype.update;
 HubScene.prototype.update=function(time,dt){
   hubUpdate.call(this,time,dt);if(!this.god?.o||this.busy)return;
   const moving=this.keys.W.isDown||this.keys.A.isDown||this.keys.S.isDown||this.keys.D.isDown;
   this.god.o.y+=Math.sin(time*.003)*2;
   this.god.o.setFlipX(this.keys.A.isDown);
   for(const o of this.objects){if(o.lvlT)o.lvlT.setAlpha(Math.hypot(o.ix-this.god.ix,o.iy-this.god.iy)<5?1:.3);}
 };
 HubScene.prototype.openHeroesPanel=function(){
   const o=this.objects.find(o=>o.metaKey==='ossuary');
   // Do not sell tiers whose advertised system is still on the roadmap.
   if(o){o.maxLvl=Math.max(1,META.buildings.ossuary||0);this.openUpgradePanel(o);}
 };

 const A=ArenaScene.prototype;
 const create=A.create;
 A.create=function(){
   create.call(this);if(!this.p)return;
   this.p.o.setOrigin(.5,.75);this.p.face.setAlpha(.38);
   for(const e of this.enemies)e.o.setOrigin(.5,.75);
   for(const o of this.roomObstacles||[]){if(o.object){o.object.setOrigin(.5,.9);o.object.y=iso(o.ix,o.iy).y+4;}}
   this._runResources=text(this,W-30,27,'',14,C.bone,3105).setOrigin(1,0);
   this._roomCounter=text(this,32,52,'',12,C.muted,3105);
   this._navigation=[];
   if(this.mode==='training'){
     const tip=panel(this,640,562,680,42,1860);
     const tx=text(this,640,562,'ЛКМ — удар   ·   ПКМ — дуга   ·   Q — защита   ·   Space — рывок',13,C.muted,1861).setOrigin(.5);
     this.time.delayedCall(10000,()=>{tip.destroy();tx.destroy();});
   }
 };
 A.makeHUD=function(){
   const d=3100;
   panel(this,212,H-65,400,104,d);panel(this,W-169,H-65,312,104,d);
   this.add.image(56,H-65,'hero_'+this.heroId).setScale(.82).setDepth(d+1).setScrollFactor(0);
   this.add.rectangle(98,H-76,296,16,0x1e1418).setOrigin(0,.5).setDepth(d+1).setScrollFactor(0);
   this.hpFill=this.add.rectangle(99,H-76,294,14,0xb65750).setOrigin(0,.5).setScrollFactor(0).setDepth(d+2);
   this.hpT=text(this,103,H-76,'',12,'#fff3db',d+3).setOrigin(0,.5);
   this.enFill=this.add.rectangle(99,H-49,294,9,0x70bdbd).setOrigin(0,.5).setScrollFactor(0).setDepth(d+2);
   this.enT=text(this,103,H-29,'',11,C.muted,d+3).setOrigin(0,.5);
   this.skillIcons=[];
   const defs=[['ПКМ','skill','↯',25],['Q','q','◈',35],['R','r','✦',60],['Space','space','➤',0]];
   defs.forEach(([key,id,glyph,cost],i)=>{
     const x=W-278+i*72,y=H-68;
     this.add.rectangle(x,y,58,70,0x142328).setStrokeStyle(1,0x425951).setDepth(d+1).setScrollFactor(0);
     text(this,x,y-10,glyph,27,'#d6bd8e',d+2).setOrigin(.5);
     text(this,x,y+23,key,key==='Space'?10:12,C.bone,d+3).setOrigin(.5);
     if(cost)text(this,x+22,y-27,String(cost),10,'#78b7b1',d+3).setOrigin(1,.5);
     const cd=this.add.rectangle(x,y,56,68,0x000000,0).setDepth(d+4).setScrollFactor(0);
     const cdT=text(this,x,y-4,'',17,C.bone,d+5).setOrigin(.5);
     this.skillIcons.push({cd,cdT,key:id,_lastAlpha:-1,_lastT:''});
   });
   panel(this,640,35,410,56,d-1);
   this.regionDots=[];for(let i=0;i<4;i++){
     const x=520+i*80;this.regionDots.push(this.add.circle(x,23,5,0x34413d).setDepth(d).setScrollFactor(0));
     text(this,x,43,['ЛЕС','БОЛОТО','КАМЕНЬ','ЛЁД'][i],10,'#9aaca5',d).setOrigin(.5);
   }
   this.regionNameT=text(this,32,26,'',14,'#c7c5a5',d);this.regionNameT._last='';
   this.goalT=text(this,640,83,'',16,C.bone,d).setOrigin(.5);this.goalT._last='';
   this.bossHpBg=this.add.rectangle(640,130,600,15,C.ink).setScrollFactor(0).setDepth(d).setVisible(false);
   this.bossHpFill=this.add.rectangle(342,130,596,9,0xae5b76).setOrigin(0,.5).setScrollFactor(0).setDepth(d+1).setVisible(false);
   this.bossHpT=text(this,640,153,'',12,C.bone,d+2).setOrigin(.5).setVisible(false);this.bossHpT._last='';
   this.bushT=text(this,640,H-136,'',14,'#b5dba1',d).setOrigin(.5);this.bushT._last='';
   this.deadT=text(this,640,360,t('defeat'),38,'#f29580',3002).setOrigin(.5).setVisible(false);
   this.buildT=text(this,W-20,H-10,BUILD_VERSION,10,'#668278',d).setOrigin(1,1);
   text(this,640,H-18,'Tab — билд     Esc — пауза',11,'#738d83',d).setOrigin(.5);
 };
 A.createRoomTitle=function(){
   this.roomTitleT=text(this,640,178,this.roomKind==='rest'?'Отдых у костра':this.roomKind==='event'?'Встреча с купцом':'',16,C.muted,3102).setOrigin(.5);
 };
 const update=A.update;
 A.update=function(time,dt){
   update.call(this,time,dt);if(!this.p)return;
   if(this._runResources)this._runResources.setText(this.mode==='training'?'ТРЕНИРОВКА':RUN.gold+' зол.    '+RUN.shardsEarned+' ✦');
   if(this._roomCounter)this._roomCounter.setText(this.mode==='run'?'Комната '+((RUN.roomIndex||0)+1)+'/5':'Без потери осколков');
   if(this.roomCleared&&this.goalT)this.goalT.setText('Комната пройдена');
   // Direction hints make off-screen exits discoverable without choosing for the player.
   if(this.roomCleared&&!this._switching&&!this._modalOpen){
     if(this._navigation.length!==this.roomOptions.length){
       this._navigation.forEach(o=>o.destroy());this._navigation=[];
       this.roomOptions.forEach((opt,i)=>this._navigation.push(text(this,640+(i-(this.roomOptions.length-1)/2)*310,118,'',13,'#9ad9bd',3110).setOrigin(.5)));
     }
     this.roomOptions.forEach((opt,i)=>{
       const g=this.roomGates.find(g=>g.option===opt);if(!g)return;
       const p=iso(g.ix,g.iy),cam=this.cameras.main,sx=p.x-cam.scrollX,sy=p.y-cam.scrollY;
       const arrow=Math.abs(sx-640)>Math.abs(sy-360)?(sx>640?'→':'←'):(sy>360?'↓':'↑');
       this._navigation[i].setText(arrow+' '+opt.label+'   ·   E у двери');
     });
   }
 };
 A.toggleBuild=function(){
   if(this.buildPanel){this.buildPanel.forEach(o=>o.destroy());this.buildPanel=null;this.time.paused=false;return;}
   if(this.pausePanel||this._modalOpen||this._switching||this.p.dead)return;
   const es=[backdrop(this,4000),panel(this,640,360,1040,570,4001),text(this,170,113,'БИЛД ГЕРОЯ',27,C.bone,4002)];
   es.push(text(this,170,163,L(this.hero.name)+'  ·  '+Math.ceil(this.p.hp)+'/'+this.p.maxHp+' HP  ·  Урон '+Math.round(this.p.damage)+'  ·  Рывок '+this.p.dashCdBase.toFixed(1)+' сек.',14,C.muted,4002));
   es.push(text(this,170,214,'БЛАГОСЛОВЕНИЯ',13,'#d6bd8e',4002),text(this,680,214,'ПРЕДМЕТЫ',13,'#d6bd8e',4002));
   for(const [list,data,x] of [[RUN.blessings,BLESSINGS,170],[RUN.items,SHOP,680]]){
     if(!list.length)es.push(text(this,x,254,'Пока нет',14,C.muted,4002));
     list.forEach((id,i)=>{const it=data.find(b=>b.id===id);if(!it)return;const tx=text(this,x,250+i*31,L(it.name)+' — '+L(it.desc),12,C.bone,4002);tx.setWordWrapWidth(420);es.push(tx);});
   }
   es.push(...addButton(this,640,590,250,42,'Закрыть  ·  Tab',()=>this.toggleBuild(),{depth:4003}));this.buildPanel=es;
 };
 A.togglePause=function(){
   if(this.buildPanel){this.toggleBuild();return;}
   if(this.pausePanel){this.pausePanel.forEach(o=>o.destroy());this.pausePanel=null;this.time.paused=false;return;}
   if(this._modalOpen||this._switching||this.p.dead)return;
   const es=[backdrop(this,4100),panel(this,640,360,520,340,4101),text(this,640,245,'ПАУЗА',30,C.bone,4102).setOrigin(.5)];
   es.push(...addButton(this,640,335,320,52,'Продолжить',()=>this.togglePause(),{depth:4103}));
   es.push(...addButton(this,640,405,320,48,this.mode==='training'?'Вернуться в пещеры':'Завершить забег',()=>{
     this.togglePause();if(this.mode==='training')fadeTo(this,'hub',{layer:'caves'});else this.lose();
   },{depth:4103,stroke:0x92574f}));
   es.push(text(this,640,475,this.mode==='training'?'Прогресс тренировки не сохраняется':'Заработанные осколки сохранятся',12,C.muted,4102).setOrigin(.5));this.pausePanel=es;
 };
 A.openRestModal=function(options={}){
   if(this._modalOpen||(this.roomCleared&&!options.bonus))return;this._modalOpen=true;
   if(!options.bonus)this.p.hp=this.p.maxHp;
   const es=[backdrop(this,4000),text(this,640,118,options.bonus?'ДАР ЖРЕЦОВ':'ПОДАРОК ПОКРОВИТЕЛЯ',29,C.bone,4001).setOrigin(.5),text(this,640,165,options.bonus?'Бесплатный выбор один раз за забег.':'Здоровье восстановлено. Выберите одно благословение.',14,C.muted,4001).setOrigin(.5)];
   const count=3+(META.buildings.ossuary>=1?1:0),pool=Phaser.Utils.Array.Shuffle(BLESSINGS.filter(b=>!RUN.blessings.includes(b.id))).slice(0,count);
   pool.forEach((b,i)=>{
     const x=640+(i-(pool.length-1)/2)*270;
     es.push(panel(this,x,348,250,300,4001));
     es.push(this.add.image(x,275,'spirit_'+b.god).setDisplaySize(82,82).setScrollFactor(0).setDepth(4002));
     es.push(text(this,x,342,L(b.name),18,C.bone,4002).setOrigin(.5).setWordWrapWidth(220).setAlign('center'));
     es.push(text(this,x,390,L(b.desc),13,C.muted,4002).setOrigin(.5).setWordWrapWidth(210).setAlign('center'));
     es.push(...addButton(this,x,455,208,42,'Принять',()=>{RUN.blessings.push(b.id);b.apply(this.p);this.closeModal();if(options.bonus)RUN.priestGiftUsed=true;else this.completeNode();AudioBus.play('levelUp');},{depth:4003,stroke:0x648e7c}));
   });
   if(!pool.length)es.push(...addButton(this,640,390,320,50,'Все благословения получены · дальше',()=>{this.closeModal();if(options.bonus)RUN.priestGiftUsed=true;else this.completeNode();},{depth:4003}));
   this._modalElements=es;
 };
 A.openShopModal=function(){
   this.closeModal();this._modalOpen=true;
   const capacity=3+(META.buildings.forge||0)+(META.buildings.fountain>=3?1:0);
   if(!this._shopOffers)this._shopOffers=Phaser.Utils.Array.Shuffle(SHOP.slice()).slice(0,6);
   const es=[backdrop(this,4000),text(this,640,75,'ТОВАРЫ КУПЦА',29,C.bone,4001).setOrigin(.5),text(this,640,120,RUN.gold+' золота  ·  Предметы '+RUN.items.length+'/'+capacity,15,'#cfb279',4001).setOrigin(.5)];
   this._shopOffers.forEach((it,i)=>{
     const x=330+(i%3)*310,y=245+Math.floor(i/3)*175,owned=RUN.items.includes(it.id),full=RUN.items.length>=capacity,afford=RUN.gold>=it.cost;
     const label=L(it.name)+'\n'+L(it.desc)+'\n'+(owned?'Куплено':full?'Нет свободного слота':it.cost+' золота');
     es.push(...addButton(this,x,y,284,148,label,()=>{
       if(owned||full||RUN.gold<it.cost){uiTone(false);return;}
       RUN.gold-=it.cost;RUN.items.push(it.id);it.apply(this.p);AudioBus.play('buy');this.openShopModal();
     },{size:15,depth:4002,stroke:owned?0x547f69:afford&&!full?0x9f8b61:0x3c514a,disabled:owned||full||!afford}));
   });
   es.push(...addButton(this,640,570,300,48,'Завершить встречу',()=>{this.closeModal();this.completeNode();},{depth:4003}));this._modalElements=es;
 };
 const complete=A.completeNode;
 A.completeNode=function(){
   const wasCleared=this.roomCleared;complete.call(this);
   if(!wasCleared&&this.roomCleared&&this.mode==='run'&&this.roomKind!=='boss'&&META.camps.priests>=5&&!RUN.priestGiftUsed)this.openRestModal({bonus:true});
 };
})();
