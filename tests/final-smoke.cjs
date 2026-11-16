const assert=require('assert/strict'),fs=require('fs');
const{launchGame}=require('./harness.cjs');
(async()=>{
 const q=await launchGame(),p=q.page,checks=[];
 const ok=(name,value,details)=>{assert(value,name+': '+JSON.stringify(details));checks.push({name,pass:true,details});console.log('PASS',name);};
 try{
  for(const hero of ['warrior','assassin','archer','support','mage']){
   await p.evaluate(hero=>{GAME.scene.getScenes(true).forEach(s=>GAME.scene.stop(s.scene.key));RUN.reset(hero);GAME.scene.start('arena',{heroId:hero,mode:'training',nodeType:'training',roomKind:'combat'});},hero);
   await p.waitForFunction(hero=>{const s=GAME.scene.getScene('arena');return s.heroId===hero&&s._runResources?.scene;},hero);
   const r=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');s.p.energy=100;s.ultimate();return{cost:100-s.p.energy,cd:s.p.ultT,shield:s.p.invuln};});
   ok('Ultimate executes: '+hero,r.cost===60&&r.cd===12,r);
  }
  for(const region of ['forest','swamp','stone','ice']){
   await p.evaluate(region=>{GAME.scene.stop('arena');RUN.reset('warrior');RUN.region=region;RUN.regionIndex=REGION_ORDER.indexOf(region);GAME.scene.start('arena',{heroId:'warrior',mode:'run',nodeType:'lane',roomKind:'combat'});},region);
   await p.waitForFunction(region=>{const s=GAME.scene.getScene('arena');return s.region===region&&s._runResources?.scene;},region);
   await p.waitForFunction(()=>GAME.scene.getScene('arena').enemies.some(e=>e.active));
   const a=await p.evaluate(()=>{const s=GAME.scene.getScene('arena');return s.enemies.filter(e=>e.active).map(e=>({sprite:ENEMIES[e.type].sprite,texture:e.o.texture.key,animation:e.o.anims.currentAnim?.key}));});
   ok('Regional sprites and animation frames: '+region,a.length>0&&a.every(e=>e.sprite.endsWith('_'+region)&&e.animation?.startsWith(e.sprite)),a);
  }
  const warning=await p.evaluate(()=>{const s=GAME.scene.getScene('arena'),e=s.enemies.find(e=>e.active);const t=s.spawnTelegraph(0,0,1.65,e);const before=t.o.displayWidth;s.updateTelegraphs(.1);return {before,after:t.o.displayWidth,ratio:t.o.displayHeight/t.o.displayWidth,boundary:t.o.displayWidth*112/128,expected:1.65*2*Math.SQRT2*TILE_X};});
  ok('Telegraph boundary matches isometric damage radius',Math.abs(warning.before-warning.after)<.001&&Math.abs(warning.ratio-.5)<.001&&Math.abs(warning.boundary-warning.expected)<.001,warning);
  await p.evaluate(()=>{GAME.scene.stop('arena');META.started=true;META.shards=123;saveMeta();GAME.scene.start('title');});
  await p.waitForTimeout(100);await p.mouse.click(230,422);await p.waitForTimeout(80);await p.mouse.click(780,446);await p.waitForTimeout(50);
  ok('Cancel New Game preserves saved progress',await p.evaluate(()=>META.shards===123&&!GAME.scene.getScene('title').confirmOpen));
  const audio=await p.evaluate(async()=>{for(const name of ['title','hub','caves','arena_forest','arena_swamp','arena_stone','arena_ice','boss'])await AudioBus.playTrack(name);return {decoded:AudioBus._buffers.size,current:AudioBus._currentTrack,channels:[...AudioBus._buffers.values()].map(b=>b.numberOfChannels)};});
  ok('All eight music themes decode as stereo',audio.decoded===8&&audio.current==='boss'&&audio.channels.every(c=>c===2),audio);
  ok('Final asset smoke has no missing requests',q.missing.length===0,q.missing);
  ok('Final asset smoke has no JavaScript errors',q.errors.length===0,q.errors);
  fs.writeFileSync(__dirname+'/final-smoke-results.json',JSON.stringify({build:'v10.10.0',date:'2026-10-26',checks,errors:q.errors,missing:q.missing},null,2));console.log('FINAL SMOKE PASSED',checks.length);
 }finally{await q.close();}
})().catch(e=>{console.error(e);process.exit(1)});
