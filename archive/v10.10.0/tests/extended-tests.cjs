const assert=require('assert/strict'),fs=require('fs');
const{launchGame}=require('./harness.cjs');
(async()=>{
 const q=await launchGame(),p=q.page,checks=[];
 const ok=(name,condition,details)=>{assert(condition,name+': '+JSON.stringify(details));checks.push({name,pass:true,details});console.log('PASS',name);};
 const go=async(kind='training',mode='training')=>{
  await p.evaluate(({kind,mode})=>{GAME.scene.getScenes(true).forEach(s=>GAME.scene.stop(s.scene.key));RUN.reset('warrior');GAME.scene.start('arena',{heroId:'warrior',mode,nodeType:kind,roomKind:'combat'});},{kind,mode});
  await p.waitForFunction(kind=>{const s=GAME.scene.getScene('arena');return s.scene.isActive()&&s.nodeType===kind&&s._runResources?.scene;},kind);
  await p.waitForTimeout(90);
 };
 try{
  for(const layer of ['domain','hall','caves']){
   await p.evaluate(layer=>{GAME.scene.getScenes(true).forEach(s=>GAME.scene.stop(s.scene.key));GAME.scene.start('hub',{layer});},layer);
   await p.waitForFunction(layer=>GAME.scene.getScene('hub').currentLayer===layer&&GAME.scene.getScene('hub').god?.o?.scene,layer);
   ok('Hub layer renders: '+layer,await p.evaluate(()=>{const s=GAME.scene.getScene('hub');return s.layerGroup.getChildren().some(o=>o.texture?.key==='hub_baked_'+s.currentLayer)&&s.god.o.texture.key==='god';}));
  }
  await p.evaluate(()=>{const s=GAME.scene.getScene('hub'),lad=s.ladders.find(l=>l.kind==='up');s.god.ix=lad.ix;s.god.iy=lad.iy;});
  await p.keyboard.press('q');await p.waitForTimeout(70);
  ok('Q at a cave staircase changes layer',await p.evaluate(()=>GAME.scene.getScene('hub').currentLayer==='domain'));
  await go();await p.waitForFunction(()=>GAME.scene.getScene('arena').enemies.some(e=>e.active));
  const obstacle=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.enemies.forEach(e=>s.deactivateEnemy(e));const o=s.roomObstacles.find(o=>o.type==='pillar');s.p.ix=o.ix-2;s.p.iy=o.iy;Physics.teleportPlayer(s.p,s.p.ix,s.p.iy);return {x:o.ix,y:o.iy,r:o.radius};});
  await p.keyboard.down('w');await p.keyboard.down('d');await p.waitForTimeout(850);await p.keyboard.up('w');await p.keyboard.up('d');
  const pos=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');return{x:s.p.ix,y:s.p.iy};});
  ok('Player cannot walk through a pillar',pos.x<=obstacle.x-obstacle.r-.36,{obstacle,pos});
  await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.p.slow=.2;});await p.waitForFunction(()=>GAME.scene.getScene('arena').p.slow===0,null,{timeout:5000});
  ok('Temporary slow expires',await p.evaluate(()=>GAME.scene.getScene('arena').p.slow===0));
  await go();await p.waitForFunction(()=>GAME.scene.getScene('arena').enemies.some(e=>e.active));
  await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.enemies.forEach(e=>s.deactivateEnemy(e));const b=s.bushes[0];s.p.ix=b.ix+.96;s.p.iy=b.iy;Physics.teleportPlayer(s.p,s.p.ix,s.p.iy);s.p.invuln=0;s.p.timeSinceAttack=0;s.playerHidden();s.flashZone(0,0,1,0x88aaaa,.3);});
  await p.waitForFunction(()=>GAME.scene.getScene('arena').zones.every(z=>!z.active),null,{timeout:5000});
  ok('Attacking prevents immediate bush invisibility',await p.evaluate(()=>!GAME.scene.getScene('arena').p.hidden));
  ok('Zone timers continue while player waits in bushes',await p.evaluate(()=>GAME.scene.getScene('arena').zones.every(z=>!z.active)));
  await p.waitForFunction(()=>GAME.scene.getScene('arena').p.hidden,null,{timeout:10000});
  ok('Bush stealth activates after the full delay',await p.evaluate(()=>GAME.scene.getScene('arena').p.hidden));
  await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.p.effect.poison=0;s.p.invuln=1;s.spawnProjectile(s.p.ix,s.p.iy,1,0,5,1,'poison');s.updateProjectiles(.001);});
  ok('Invulnerability blocks projectile poison as well as damage',await p.evaluate(()=>GAME.scene.getScene('arena').p.effect.poison===0));
  await p.evaluate(()=>{META.buildings.shrine=3;});await go('lane','run');
  const revive=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.p.hp=1;s.p.invuln=0;s.damagePlayer(1000);return{hp:s.p.hp,max:s.p.maxHp,left:RUN.revivesLeft,invuln:s.p.invuln};});
  ok('Shrine grants a revive and the full invulnerability upgrade',revive.hp===revive.max*.5&&revive.left===1&&revive.invuln===3.5,revive);
  await p.evaluate(()=>{META.camps.priests=3;META.buildings.shrine=0;});await go('lane','run');
  const first=await p.evaluate(()=>RUN.blessings.length);
  await p.evaluate(()=>startRoom(GAME.scene.getScene('arena'),{roomKind:'combat',nodeType:'jungle_safe'},null));await p.waitForTimeout(160);
  ok('Priest starting blessing is granted once per run',first===1&&await p.evaluate(()=>RUN.blessings.length===1));
  await p.evaluate(()=>{META.camps.priests=5;});await go('lane','run');
  await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.p.hp=40;s.p.invuln=999;});
  for(let i=0;i<4;i++){
   await p.waitForTimeout(650);await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.enemies.filter(e=>e.active).forEach(e=>s.hitEnemy(e,99999,false));});
   if(await p.evaluate(()=>GAME.scene.getScene('arena').roomCleared))break;
  }
  const gift=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');return{open:s._modalOpen,hp:s.p.hp,max:s.p.maxHp,used:RUN.priestGiftUsed,blessings:RUN.blessings.length};});
  ok('Priest tier 5 offers a bonus choice without a free full heal',gift.open&&gift.hp<gift.max&&!gift.used&&gift.blessings===1,gift);
  await p.waitForTimeout(70);await p.mouse.click(370,455);await p.waitForTimeout(50);
  ok('Priest bonus choice is consumed once',await p.evaluate(()=>RUN.priestGiftUsed&&RUN.blessings.length===2));
  // Exercise E at a real gate, including the distance test.
  await p.evaluate(()=>{const s=GAME.scene.getScene('arena'),g=s.roomGates.find(g=>g.option?.nodeType==='rest');s.p.ix=g.ix;s.p.iy=g.iy;if(g.side==='top')s.p.iy+=1.5;else if(g.side==='bottom')s.p.iy-=1.5;else if(g.side==='left')s.p.ix+=1.5;else s.p.ix-=1.5;Physics.teleportPlayer(s.p,s.p.ix,s.p.iy);});
  await p.keyboard.press('e');await p.waitForTimeout(180);
  ok('E enters an open gate from nearby',await p.evaluate(()=>GAME.scene.getScene('arena').nodeType==='rest'));
  await p.evaluate(()=>{GAME.scene.getScenes(true).forEach(s=>GAME.scene.stop(s.scene.key));META.bossesTotal=5;META.shards=200;META.unlocked.support=false;GAME.scene.getScene('select').selected='support';GAME.scene.start('select',{mode:'run'});});
  await p.waitForTimeout(120);await p.mouse.click(527,660);await p.waitForTimeout(100);
  ok('Black Idol unlock follows its price and boss requirement',await p.evaluate(()=>META.unlocked.support&&META.shards===50));
  await p.evaluate(()=>{META.lastRun={won:true};resetMeta();});
  ok('New game removes stale last-run state',await p.evaluate(()=>META.shards===0&&!META.lastRun&&META.bossesTotal===0));
  const mobile=await q.browser.newContext({hasTouch:true,viewport:{width:1280,height:720}}),m=await mobile.newPage();
  m.on('pageerror',e=>q.errors.push(e.stack||e.message));await m.goto(q.base);await m.waitForFunction(()=>window.GAME&&GAME.scene.isActive('title'));
  await m.evaluate(()=>{GAME.scene.stop('title');RUN.reset('warrior');GAME.scene.start('arena',{heroId:'warrior',mode:'training',nodeType:'training',roomKind:'combat'});});
  await m.waitForTimeout(180);
  ok('Touch mode exposes interaction and pause controls',await m.evaluate(()=>IS_TOUCH&&GAME.scene.getScene('arena').children.list.some(o=>o.type==='Text'&&o.text==='E')&&GAME.scene.getScene('arena').children.list.some(o=>o.type==='Text'&&o.text==='Ⅱ')));
  const cdp=await mobile.newCDPSession(m);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:120,y:510,id:0}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:120,y:560,id:0}]});await m.waitForTimeout(220);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const touchPos=await m.evaluate(()=>{const s=GAME.scene.getScene('arena');return{x:s.p.ix,y:s.p.iy};});
  ok('Downward touch movement moves down, not up',touchPos.x<0&&touchPos.y<0,touchPos);await mobile.close();
  ok('Extended checks have no JavaScript exceptions',q.errors.length===0,q.errors);
  ok('Extended checks have no missing runtime files',q.missing.length===0,q.missing);
  fs.writeFileSync(__dirname+'/extended-results.json',JSON.stringify({build:'v10.10.0',date:'2026-10-26',checks,errors:q.errors,missing:q.missing},null,2));console.log('EXTENDED PASSED',checks.length);
 }finally{await q.close();}
})().catch(e=>{console.error(e);process.exit(1)});
