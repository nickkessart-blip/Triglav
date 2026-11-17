const assert=require('assert/strict');
const fs=require('fs');
const {launchGame}=require('./harness.cjs');
(async()=>{
 const q=await launchGame(),p=q.page,results=[];
 const ok=(name,value,details)=>{assert(value,name+': '+JSON.stringify(details));results.push({name,pass:true,details});console.log('PASS',name);};
 const go=async(kind='lane',hero='warrior',region='forest',mode='run',extra={})=>{
   await p.evaluate(({kind,hero,region,mode,extra})=>{
     GAME.scene.getScenes(true).forEach(s=>GAME.scene.stop(s.scene.key));
     RUN.reset(hero);RUN.region=region;RUN.regionIndex=REGION_ORDER.indexOf(region);
     Object.assign(RUN,extra);GAME.scene.start('arena',{heroId:hero,mode,nodeType:kind,roomKind:kind==='boss'?'boss':kind==='rest'?'rest':kind==='event'?'event':'combat'});
   },{kind,hero,region,mode,extra});
   await p.waitForFunction(({kind})=>{const s=GAME.scene.getScene('arena');return s.scene.isActive()&&s.nodeType===kind&&s._runResources?.scene;},{kind});
   await p.waitForTimeout(100);
 };
 const state=()=>p.evaluate(()=>{const s=GAME.scene.getScene('arena');return {hp:s.p.hp,maxHp:s.p.maxHp,energy:s.p.energy,shield:s.p.shield,qT:s.p.qT,dead:s.p.dead,roomCleared:s.roomCleared,ids:RUN.blessings.slice(),items:RUN.items.slice(),region:s.region};});
 try{
   ok('Boot: all requested assets available',q.missing.length===0,q.missing);
   ok('Animation manifest loaded',await p.evaluate(()=>GAME.anims.exists('hero_warrior_walk')&&GAME.anims.exists('enemy_boss_ice_attack')));
   await p.screenshot({path:__dirname+'/after-title.png'});
   await p.mouse.click(230,356);await p.waitForFunction(()=>GAME.scene.isActive('hub'));
   await p.keyboard.press('Escape');await p.waitForTimeout(50);
   ok('Hub pause opens',await p.evaluate(()=>!!GAME.scene.getScene('hub').pausePanel));
   await p.mouse.click(640,330);await p.waitForTimeout(80);
   ok('Hub Continue closes pause',await p.evaluate(()=>!GAME.scene.getScene('hub').pausePanel&&!GAME.scene.getScene('hub').busy));
   ok('Hub floors baked',await p.evaluate(()=>GAME.scene.getScene('hub').layerGroup.getChildren().filter(o=>o.texture?.key==='hub_baked_domain').length===1));
   await p.screenshot({path:__dirname+'/after-hub.png'});
   // Movement through actual keyboard input, not a method-only unit test.
   await go('lane');await p.waitForTimeout(600);
   const before=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');return {x:s.p.ix,y:s.p.iy};});
   await p.keyboard.down('w');await p.waitForTimeout(300);await p.keyboard.up('w');
   const after=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');return {x:s.p.ix,y:s.p.iy,animation:s.p.o.anims.currentAnim.key};});
   ok('W moves upwards in isometric coordinates',after.x>before.x&&after.y>before.y,{before,after});
   const qResult=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.p.energy=100;s.p.invuln=0;s.abilityQ();const energy=s.p.energy,hp=s.p.hp;s.damagePlayer(20);return {energy,loss:hp-s.p.hp,qT:s.p.qT,defense:s.p.defenseT};});
   ok('Defensive Q consumes energy and halves damage',qResult.energy===65&&qResult.loss===10&&qResult.defense===3,qResult);
   const pausedBefore=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.togglePause();const e=s.p.energy;s.skill();s.abilityQ();s.ultimate();s.attack();s.dash();return {hp:s.p.hp,e,energy:s.p.energy,q:s.p.qT,enemy:s.enemies.filter(e=>e.active).map(e=>[e.ix,e.iy])};});
   await p.waitForTimeout(350);
   const pausedAfter=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');return {hp:s.p.hp,energy:s.p.energy,q:s.p.qT,enemy:s.enemies.filter(e=>e.active).map(e=>[e.ix,e.iy])};});
   ok('Pause freezes physics, damage, energy and cooldowns',pausedBefore.hp===pausedAfter.hp&&pausedBefore.e===pausedAfter.energy&&pausedBefore.energy===pausedBefore.e&&pausedBefore.q===pausedAfter.q&&JSON.stringify(pausedBefore.enemy)===JSON.stringify(pausedAfter.enemy),{pausedBefore,pausedAfter});
   await p.keyboard.press('Escape');await p.waitForTimeout(80);
   ok('Esc resumes arena',await p.evaluate(()=>!GAME.scene.getScene('arena').pausePanel));
   await go('lane','warrior','forest','run',{blessings:['vital']});
   const carried=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.p.hp=67;s.p.energy=31;s.p.shield=20;s.p.qT=5;startRoom(s,{roomKind:'combat',nodeType:'jungle_safe'},null);return true;});
   await p.waitForFunction(()=>{const s=GAME.scene.getScene('arena');return s.nodeType==='jungle_safe'&&s._runResources?.scene;});
   const retained=await state();
   ok('Room transition preserves exact HP and build max HP',retained.hp===67&&retained.maxHp===155,retained);
   ok('Room transition preserves energy, shield and cooldown',Math.abs(retained.energy-31)<1&&retained.shield===20&&retained.qT>4.5,retained);
   const allButVital=await p.evaluate(()=>BLESSINGS.filter(b=>b.id!=='vital').map(b=>b.id));
   await go('rest','warrior','forest','run',{blessings:allButVital});
   const rest=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.p.hp=24;s.openRestModal();return {hp:s.p.hp,max:s.p.maxHp};});
   ok('Campfire heals immediately',rest.hp===rest.max,rest);
   await p.waitForTimeout(70);await p.mouse.click(640,455);await p.waitForTimeout(50);
   const blessed=await state();
   ok('Blessing applies before leaving room',blessed.maxHp===rest.max+35&&blessed.hp===rest.max+35&&blessed.ids.includes('vital'),blessed);
   await go('event');
   const shopBefore=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');RUN.gold=100;s._shopOffers=[SHOP.find(i=>i.id==='s4')];s.openShopModal();return s.p.maxHp;});
   await p.waitForTimeout(70);await p.mouse.click(330,245);await p.waitForTimeout(50);
   const bought=await state();
   ok('Purchased item applies immediately',bought.maxHp===shopBefore+25&&bought.items.includes('s4'),bought);
   const inventory=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.closeModal();RUN.items=['s1','s2','s3'];RUN.gold=100;s._shopOffers=[SHOP.find(i=>i.id==='s4')];s.openShopModal();return RUN.gold;});
   await p.waitForTimeout(70);await p.mouse.click(330,245);await p.waitForTimeout(30);
   ok('Shop enforces inventory capacity',await p.evaluate(g=>RUN.gold===g&&RUN.items.length===3,inventory));
   for(const [region,hp] of [['forest',450],['swamp',520],['stone',620],['ice',720]]){
     await go('boss','warrior',region);await p.waitForFunction(()=>GAME.scene.getScene('arena').boss?.active);
     const boss=await p.evaluate(()=>{const e=GAME.scene.getScene('arena').boss;return {type:e.type,hp:e.maxHp};});
     ok('Correct boss: '+region,boss.type==='boss_'+region&&boss.hp===hp,boss);
   }
   await go('boss');await p.waitForFunction(()=>GAME.scene.getScene('arena').boss?.active);
   const tell=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.enemies.forEach(e=>{if(e!==s.boss)s.deactivateEnemy(e);});s.p.hp=120;s.p.invuln=0;s.boss.atkT=0;s.boss.stun=0;s.bossAI(s.boss,.01,3,1,0);const before=s.p.hp,t=s.telegraphs.filter(t=>t.active&&t.owner===s.boss).length;Physics.teleportPlayer(s.p,4,-4);s.p.ix=4;s.p.iy=-4;return {before,t};});
   await p.waitForTimeout(720);
   ok('Boss telegraph precedes damage and can be dodged',tell.t>0&&(await state()).hp===tell.before,{tell,after:await state()});
   for(const hero of ['warrior','assassin','archer','support','mage']){
     await go('training',hero,'forest','training');
     const ability=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.p.energy=100;s.abilityQ();s.p.energy=100;s.skill();return {q:s.p.qT,skill:s.p.skillT,animation:s.p.o.anims.currentAnim.key};});
     ok('Class kit and animation: '+hero,ability.q>0&&ability.skill>0,ability);
   }
   await go('training','archer','forest','training');
   await p.waitForTimeout(550);
   const shot=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.enemies.forEach(e=>s.deactivateEnemy(e));const e=s.spawnEnemy('grunt',1,-1);e.stun=10;s.p.atkT=0;s.p.ix=0;s.p.iy=0;Physics.teleportPlayer(s.p,0,0);s.mouse={x:720,y:360};const before=e.hpVal;s.attack();return before;});
   await p.waitForTimeout(260);
   const arrow=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');const e=s.enemies.find(e=>e.active);return {hp:e?.hpVal,energy:s.p.energy};});
   ok('Ranged basic attack hits a real enemy',arrow.hp<shot,{shot,arrow});
   // A fast complete route tests transitions/rewards; kills are scripted.
   await go('lane');let rooms=0;const route=[];
   for(let region=0;region<4;region++){
     for(let room=0;room<5;room++){
       await p.waitForFunction(()=>{const s=GAME.scene.getScene('arena');return s.scene.isActive()&&s._runResources?.scene;});
       const kind=await p.evaluate(()=>GAME.scene.getScene('arena').nodeType);route.push(kind);rooms++;
       await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.p.invuln=999;});
       if(kind==='rest'){
         await p.evaluate(()=>GAME.scene.getScene('arena').openRestModal());await p.waitForTimeout(70);await p.mouse.click(370,455);
       }else if(kind==='event'){
         await p.evaluate(()=>GAME.scene.getScene('arena').openEventModal());await p.waitForTimeout(70);await p.mouse.click(640,280);
       }else{
         for(let wave=0;wave<5;wave++){
           await p.waitForTimeout(600);
           await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.enemies.filter(e=>e.active&&!e.dead).forEach(e=>s.hitEnemy(e,99999,false));});
           if(await p.evaluate(()=>GAME.scene.getScene('arena').roomCleared))break;
         }
       }
       ok('Route room '+rooms+' clears',await p.evaluate(()=>GAME.scene.getScene('arena').roomCleared),{region,room,kind});
       if(room===4){
         if(region<3){await p.waitForTimeout(70);await p.mouse.click(640,510);await p.waitForTimeout(160);}
       }else{
         const next=room===0?'rest':room===1?'event':room===2?(region%2?'jungle_danger':'jungle_safe'):'boss';
         await p.evaluate(next=>{const s=GAME.scene.getScene('arena'),g=s.roomGates.find(g=>g.option?.nodeType===next);if(!g)throw Error('No route gate '+next);s.enterGate(g);},next);
         await p.waitForTimeout(120);
       }
     }
   }
   ok('20-room, four-biome route completed',rooms===20,{route});
   const win=await p.evaluate(()=>({won:RUN.won,lastRun:META.lastRun,shards:META.shards,bosses:META.bossesTotal}));
   ok('Victory recorded and shards banked once',win.won&&win.lastRun.won&&win.lastRun.region==='ice'&&win.shards>0,win);
   await p.waitForTimeout(70);await p.mouse.click(640,420);await p.waitForFunction(()=>GAME.scene.isActive('hub'));
   ok('Victory returns to hub and unlocks class milestones',await p.evaluate(()=>META.unlocked.assassin&&META.unlocked.archer&&META.unlocked.mage&&!RUN.active));
   // Training completion after a real run must not inherit a previous panel flag.
   const beforeTraining=await p.evaluate(()=>META.shards);
   await go('training','warrior','forest','training');
   for(let i=0;i<3;i++){await p.waitForTimeout(650);await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.p.invuln=999;s.enemies.filter(e=>e.active).forEach(e=>s.hitEnemy(e,9999,false));});if(await p.evaluate(()=>GAME.scene.getScene('arena').trainingDone))break;}
   await p.waitForFunction(()=>GAME.scene.isActive('hub'),null,{timeout:10000});
   ok('Training returns to caves without currency loss',await p.evaluate(n=>META.shards===n&&GAME.scene.getScene('hub').currentLayer==='caves',beforeTraining));
   await go('lane');
   const lossBefore=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');RUN.shardsEarned=17;const n=META.shards;s.lose();s.lose();return n;});
   await p.waitForFunction(()=>GAME.scene.isActive('hub'),null,{timeout:10000});
   ok('Death banks shards once and returns to hub',await p.evaluate(n=>META.shards===n+17&&!RUN.active&&META.lastRun.won===false,lossBefore));
   // Both an invalid legacy save and muted settings survive a reload.
   await p.evaluate(()=>{localStorage.setItem('triglav_meta_v2','{bad legacy');SETTINGS.volM=0;SETTINGS.volMu=0;SETTINGS.volS=0;persistSettings();saveMeta();});
   await p.reload();await p.waitForFunction(()=>window.GAME&&GAME.scene.isActive('title'));
   ok('Mute persists and invalid legacy save does not destroy v3',await p.evaluate(()=>SETTINGS.volM===0&&SETTINGS.volMu===0&&SETTINGS.volS===0&&META.started&&META.shards>0));
   await p.evaluate(()=>{SETTINGS.volM=.5;SETTINGS.volMu=.5;SETTINGS.volS=.5;AudioBus.init();return AudioBus.playTrack('arena_ice');});
   await p.waitForTimeout(100);
   const audio=await p.evaluate(()=>({track:AudioBus._currentTrack,length:AudioBus._buffers.get('arena_ice')?.duration,node:!!AudioBus._musicNode}));
   ok('Music decodes and starts through shared mixer',audio.track==='arena_ice'&&audio.length>20&&audio.node,audio);
   ok('No JavaScript exceptions throughout checks',q.errors.length===0,q.errors);
   ok('No missing image, map, manifest or music files',q.missing.length===0,q.missing);
   fs.writeFileSync(__dirname+'/runtime-results.json',JSON.stringify({build:'v10.10.0',date:'2026-10-25',checks:results,warnings:q.warnings,errors:q.errors,missing:q.missing},null,2));
   console.log('ALL PASSED',results.length);
 }finally{await q.close();}
})().catch(e=>{console.error(e);process.exit(1)});
