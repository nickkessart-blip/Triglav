/* v10.10.0: defensive Q, action guards, fair telegraphs, ranged classes.
   Rules live here; room geometry remains in Tiled/mapLoader.
   New cooldown values are tuning defaults, not approved final balance. */
(function(){
 'use strict';
 const A=ArenaScene.prototype;
 const aim=A.computeAimVector,face=A.computeFaceAngle;
 A.computeAimVector=function(){
   if(!IS_TOUCH)return aim.call(this);
   const target=this.enemies.filter(e=>e.active&&!e.dead).sort((a,b)=>dist(a,this.p)-dist(b,this.p))[0];
   if(!target)return aim.call(this);
   const x=target.ix-this.p.ix,y=target.iy-this.p.iy,l=Math.hypot(x,y)||1;return{x:x/l,y:y/l};
 };
 A.computeFaceAngle=function(){
   if(!IS_TOUCH)return face.call(this);
   const v=this.computeAimVector();return Math.atan2(-(v.x+v.y)*16,(v.x-v.y)*32);
 };
 A.canAct=function(){return !!this.p&&!this.p.dead&&!this.trainingDone&&!this.pausePanel&&!this.buildPanel&&!this._modalOpen&&!this._switching&&!this._fading;};
 function action(scene){ContentLoader.action(scene,scene.p.o,'attack',220);}
 function gain(scene){scene.p.energy=clamp(scene.p.energy+8*(scene.p.energyMult||1),0,100);}
 function moveSafely(scene,ix,iy){
   const n=scene.ARENA-1.3;ix=clamp(ix,-n,n);iy=clamp(iy,-n,n);
   if((scene.roomObstacles||[]).some(o=>Math.hypot(ix-o.ix,iy-o.iy)<(o.radius||.5)+.52))return;
   scene.p.ix=ix;scene.p.iy=iy;Physics.teleportPlayer(scene.p,ix,iy);
 }
 A.doMelee=function(){
   const p=this.p,aim=this.computeAimVector();p.attackAngle=p.faceAngle;action(this);
   if(this.heroId==='archer'||this.heroId==='mage'){
     const shot=this.spawnProjectile(p.ix,p.iy,aim.x,aim.y,p.damage,0,null,this.heroId==='mage'?'vfx_shard':null);
     if(shot)shot.grantEnergy=true;
     return;
   }
   const targets=this.enemies.filter(e=>e.active&&!e.dead&&dist(e,p)<=p.range).sort((a,b)=>dist(a,p)-dist(b,p));
   let hits=targets.filter(e=>((e.ix-p.ix)*aim.x+(e.iy-p.iy)*aim.y)/(dist(e,p)||1)>=.5);
   if(!hits.length && targets.length===1){
     const e=targets[0],dot=((e.ix-p.ix)*aim.x+(e.iy-p.iy)*aim.y)/(dist(e,p)||1);
     if(dot>.05)hits=[e];
   }
   if(!hits.length)return;
   const target=hits[0],dx=target.ix-p.ix,dy=target.iy-p.iy,d=Math.hypot(dx,dy)||1;
   const lunge=Math.min(.3,Math.max(0,d-.85));
   moveSafely(this,p.ix+dx/d*lunge,p.iy+dy/d*lunge);
   if(hits.length===1){const s=iso(target.ix,target.iy),v=iso(p.ix,p.iy);p.attackAngle=Math.atan2(s.y-v.y,s.x-v.x);}
   let damage=p.damage;
   if(p.combo===p.comboLen)damage*=1+(p.comboBonus||0);
   if(p.bushCrit&&p.hidden&&p.bushAttackReady){damage*=2;p.bushAttackReady=false;}
   for(const e of hits)this.hitEnemy(e,damage,p.combo===p.comboLen);
   gain(this);
 };
 const oldSkill=A.skill;
 A.skill=function(){
   if(!this.canAct()||this.p.skillT>0)return;
   if(this.heroId==='warrior'||this.heroId==='assassin'){oldSkill.call(this);if(this.p.skillT>0)action(this);return;}
   if(this.p.energy<25){uiTone(false);return;}
   this.p.energy-=25;this.p.skillT=3;this.p.timeSinceAttack=0;this.p.smokeT=0;action(this);
   const aim=this.computeAimVector();
   if(this.heroId==='archer'){
     const shot=this.spawnProjectile(this.p.ix,this.p.iy,aim.x,aim.y,this.p.damage*2*(this.p.skillMult||1),0);
     if(shot){shot.pierce=true;shot.life=1.1;}
   }else if(this.heroId==='mage'){
     const shot=this.spawnProjectile(this.p.ix,this.p.iy,aim.x,aim.y,this.p.damage*1.8*(this.p.skillMult||1),0,null,'vfx_shard');
     if(shot)shot.splash=1.8;
   }else{
     this.flashZone(this.p.ix,this.p.iy,2,0x74cbd0,.3);
     this.enemies.forEach(e=>{if(e.active&&!e.dead&&dist(e,this.p)<2.5)this.hitEnemy(e,this.p.damage*1.1*(this.p.skillMult||1),true,true);});
     this.p.hp=clamp(this.p.hp+12*(this.p.healMult||1),0,this.p.maxHp);
   }
   AudioBus.play('hitHeavy');
 };
 A.abilityQ=function(){
   const p=this.p;if(!this.canAct()||p.qT>0)return;
   if(p.energy<35){uiTone(false);return;}p.energy-=35;p.qT=8;
   if(this.heroId==='warrior')p.defenseT=3;
   else if(this.heroId==='assassin'){p.smokeT=3;this.flashZone(p.ix,p.iy,1.2,0x65527f,.2);}
   else if(this.heroId==='archer'){
     const v=this.computeAimVector();p.dashMoveT=.15;p.dashMoveMax=.15;p.dashVx=-v.x;p.dashVy=-v.y;p.invuln=.4;VFX.spawnDashTrail(this);
   }else if(this.heroId==='support')p.shield=Math.max(p.shield,60);
   else{p.shield=Math.max(p.shield,40);p.reflectT=3;}
   this.spawnArc(p.ix,p.iy,this.hero.color);AudioBus.play('guard');
 };
 const oldUlt=A.ultimate;
 A.ultimate=function(){
   if(!this.canAct()||this.p.ultT>0)return;
   if(this.heroId==='warrior'||this.heroId==='assassin'){oldUlt.call(this);if(this.p.ultT>0)action(this);return;}
   const p=this.p;if(p.energy<60){uiTone(false);return;}p.energy-=60;p.ultT=12;p.timeSinceAttack=0;action(this);
   if(this.heroId==='support'){p.invuln=Math.max(p.invuln,3);this.spawnArc(p.ix,p.iy,0x9cf0e2);}
   else if(this.heroId==='mage'){
     for(let i=0;i<12;i++){const a=i*Math.PI/6;this.spawnProjectile(p.ix,p.iy,Math.cos(a),Math.sin(a),p.damage*1.7*(p.skillMult||1),0,null,'vfx_shard');}
   }else{
     const aim=this.computeAimVector(),cx=p.ix+aim.x*3,cy=p.iy+aim.y*3;
     this.flashZone(cx,cy,3,0x99c8a5,2.8);
     this.enemies.forEach(e=>{if(e.active&&!e.dead&&Math.hypot(e.ix-cx,e.iy-cy)<3)this.hitEnemy(e,p.damage*2*(p.skillMult||1),true);});
   }
   AudioBus.play('thunder');
 };
 const hidden=A.playerHidden;
 A.playerHidden=function(){if(this.p.smokeT>0){this.p.hidden=true;return true;}return hidden.call(this);};
 A.clearHostileEffects=function(){
   for(const group of [this.projectiles,this.zones,this.telegraphs])for(const e of group||[]){
     if(group===this.projectiles&&e.team===0)continue;
     e.active=false;e.o.setVisible(false).setActive(false);
   }
   for(const e of this.enemies||[]){e._attackPending=false;e.spawnSerial=(e.spawnSerial||0)+1;}
 };
 const kill=A.killEnemy;
 A.killEnemy=function(e){
   if(!e.active||e.dead)return;
   // A separate display object may finish the death animation after pool release.
   const ghost=this.add.image(e.o.x,e.o.y,e.o.texture.key,e.o.frame.name).setScale(e.o.scaleX,e.o.scaleY).setFlipX(e.o.flipX).setDepth(e.o.depth);
   this.tweens.add({targets:ghost,alpha:0,y:ghost.y+12,rotation:.18,duration:260,onComplete:()=>ghost.destroy()});
   for(const t of this.telegraphs||[]){if(t.owner===e){t.active=false;t.o.setVisible(false);}}
   for(const z of this.zones||[]){if(z.owner===e){z.active=false;z.o.setVisible(false);}}
   kill.call(this,e);
 };
 A.spawnTelegraph=function(ix,iy,radius=1.35,owner=null){
   const t=this.telegraphs.find(x=>!x.active);if(!t)return null;
   t.active=true;t.life=.64;t.maxLife=.64;t.owner=owner;
   const r=owner?radius:.75;
   t.targetWidth=r*2*Math.SQRT2*TILE_X*128/112;t.targetHeight=r*2*Math.SQRT2*TILE_Y*128/112;
   const s=iso(ix,iy);t.o.setPosition(s.x,s.y).setDisplaySize(t.targetWidth,t.targetHeight).setAlpha(.8).setTintFill(owner?0xf77c65:0x76c9c3).setVisible(true).setActive(true);
   return t;
 };
 A.updateTelegraphs=function(dt){
   for(const t of this.telegraphs){if(!t.active)continue;t.life-=dt;
     if(t.life<=0){t.active=false;t.owner=null;t.o.setVisible(false).setActive(false);continue;}
     // Keep the boundary at the actual damage radius; only opacity pulses.
     t.o.setDisplaySize(t.targetWidth||96,t.targetHeight||48).setAlpha(.45+.5*(1-t.life/t.maxLife));
   }
 };
 A.enemyMelee=function(e,dmg,effect){
   if(this.roomCleared||e._attackPending||e.atkT>0)return;
   const d=ENEMIES[e.type]||ENEMIES.grunt,ix=e.ix,iy=e.iy,serial=e.spawnSerial;
   e._attackPending=true;e.atkT=1.35;
   this.spawnTelegraph(ix,iy,d.range+.3,e);ContentLoader.action(this,e.o,'attack',500);
   this.time.delayedCall(480,()=>{
     if(e.spawnSerial!==serial||!e.active||e.dead)return;e._attackPending=false;
     if(this.roomCleared||this.p.dead||e.stun>0)return;
     if(Math.hypot(this.p.ix-ix,this.p.iy-iy)<=d.range+.3){
       const landed=this.damagePlayer(dmg);if(landed&&effect)this.applyPlayerEffect(effect);
     }
   });
 };
 const ai=A.enemyAI;
 A.enemyAI=function(e,dt){
   if(!e.active||e.dead)return;
   const d=ENEMIES[e.type]||ENEMIES.grunt,type=e.baseType||d.baseType;
   if(!['boss','shooter'].includes(type))e.atkT=Math.max(0,e.atkT-dt);
   e._zoneT=Math.max(0,(e._zoneT||0)-dt);
   if(this.roomCleared){Physics.applyVelocity(e,0,0);return;}
   const oldX=e.ix,oldY=e.iy;ai.call(this,e,dt);
   const body=e.bodyProxy?.body;
   if(body&&body.speed>.2&&!e._attackPending&&e.stun<=0){
     const target={x:body.velocity.x/Physics.SCALE,y:body.velocity.y/Physics.SCALE};
     const speed=Math.hypot(target.x,target.y),nx=target.x/(speed||1),ny=target.y/(speed||1);
     const obstacle=(this.roomObstacles||[]).find(o=>{
       const x=o.ix-e.ix,y=o.iy-e.iy;
       return x*nx+y*ny>0&&Math.hypot(x,y)<(o.radius||.5)+(d.r||1)*.5+.75;
     });
     if(obstacle){
       const ox=e.ix-obstacle.ix,oy=e.iy-obstacle.iy,l=Math.hypot(ox,oy)||1;
       if(e._avoidObstacle!==obstacle){e._avoidObstacle=obstacle;e._avoidSign=((this.p.ix-e.ix)*(-oy)+(this.p.iy-e.iy)*ox)>=0?1:-1;}
       const sx=(-oy/l*e._avoidSign+.2*ox/l),sy=(ox/l*e._avoidSign+.2*oy/l),len=Math.hypot(sx,sy)||1;
       Physics.applyVelocity(e,sx/len*speed,sy/len*speed);
     }else e._avoidObstacle=null;
   }
   if(e._attackPending)Physics.applyVelocity(e,0,0);
   ContentLoader.locomotion(this,e.o,(body?.speed||0)>.5,(this.p.ix-this.p.iy)>(oldX-oldY));
 };
 A.bossAI=function(e,dt,dd,dx,dy){
   const d=ENEMIES[e.type]||ENEMIES.boss;e.atkT-=dt;
   if(e._attackPending){Physics.applyVelocity(e,0,0);return;}
   if(dd>5){Physics.applyVelocity(e,dx*d.spd,dy*d.spd);return;}
   if(e.atkT>0){Physics.applyVelocity(e,dd>2.2?dx*d.spd*.7:0,dd>2.2?dy*d.spd*.7:0);return;}
   e._attackPending=true;e.atkT=e.hpVal<d.hp*.3?1.5:2.1;
   const phase=e.hpVal<d.hp*.3?3:e.hpVal<d.hp*.6?2:1;
   const ix=this.p.ix,iy=this.p.iy,serial=e.spawnSerial;
   this.spawnTelegraph(ix,iy,phase===3?2.1:1.65,e);ContentLoader.action(this,e.o,'attack',640);AudioBus.play('warning');
   this.time.delayedCall(620,()=>{
     if(e.spawnSerial!==serial||!e.active||e.dead)return;e._attackPending=false;
     if(this.roomCleared||this.p.dead||e.stun>0)return;
     this.spawnHitFlash(ix,iy);
     if(Math.hypot(this.p.ix-ix,this.p.iy-iy)<(phase===3?2.1:1.65)){
       const landed=this.damagePlayer(Math.round(d.dmg*(phase===3?1.4:1)));if(landed&&d.effect)this.applyPlayerEffect(d.effect);
     }
     if(phase>=2)for(let i=0;i<phase+2;i++){
       const a=i*Math.PI*2/(phase+2);this.spawnProjectile(e.ix,e.iy,Math.cos(a),Math.sin(a),d.dmg*.7,1,d.effect||null);
     }
   });
   Physics.applyVelocity(e,0,0);
 };
 A.flashEnemyZone=function(e){
   if(e._zoneT>0||this.roomCleared)return;e._zoneT=2.2;
   const z=this.zones.find(x=>!x.active);if(!z)return;
   Object.assign(z,{active:true,life:1.15,team:1,damage:5,tick:.6,ix:e.ix,iy:e.iy,r:1.3,follow:false,owner:e});
   const s=iso(e.ix,e.iy);z.o.setVisible(true).setActive(true).setFillStyle(0xff634a,.2).setRadius(z.r*Math.SQRT2*TILE_X).setScale(1,.5).setPosition(s.x,s.y);
 };
 const flashZone=A.flashZone;
 A.flashZone=function(){flashZone.apply(this,arguments);for(const z of this.zones)if(z.active&&z.team===0){z.owner=null;z.o.setRadius(z.r*Math.SQRT2*TILE_X).setScale(1,.5);}};
 A.spawnProjectile=function(ix,iy,dx,dy,damage,team,effect,texture){
   const p=this.projectiles.find(x=>!x.active);if(!p)return null;
   const l=Math.hypot(dx,dy)||1;
   Object.assign(p,{active:true,x:ix,y:iy,vx:dx/l,vy:dy/l,damage,team,effect:effect||null,life:team===0?Math.max(1,this.p.range/10+.2):1.65,pierce:false,splash:0,grantEnergy:false,hit:new Set()});
   const s=iso(ix,iy);p.o.setTexture(texture&&this.textures.exists(texture)?texture:'vfx_hit').setDisplaySize(team?14:18,team?9:10).setPosition(s.x,s.y-8).setRotation(Math.atan2(-(dx+dy)*16,(dx-dy)*32)).setTint(team?0xff9a7a:0xb4f5e7).setVisible(true).setActive(true);
   return p;
 };
 A.updateProjectiles=function(dt){
   for(const p of this.projectiles){if(!p.active)continue;
     p.life-=dt;const speed=p.team===0?10:5,steps=Math.max(1,Math.ceil(speed*dt/.2));
     for(let step=0;step<steps&&p.life>0;step++){
       p.x+=p.vx*speed*dt/steps;p.y+=p.vy*speed*dt/steps;
       if(this.projectileBlocked(p.x,p.y)){p.life=0;break;}
       if(p.team===0){
         for(const e of this.enemies){if(!e.active||e.dead||p.hit.has(e))continue;
           if(Math.hypot(e.ix-p.x,e.iy-p.y)>.7)continue;p.hit.add(e);
           this.hitEnemy(e,p.damage,false);if(p.grantEnergy)gain(this);
           if(p.splash){this.spawnArc(p.x,p.y,0xd8d2be);this.enemies.forEach(t=>{if(t!==e&&t.active&&!t.dead&&Math.hypot(t.ix-p.x,t.iy-p.y)<p.splash)this.hitEnemy(t,p.damage*.65,true);});}
           if(!p.pierce){p.life=0;break;}
         }
       }else if(Math.hypot(this.p.ix-p.x,this.p.iy-p.y)<.65){
         const landed=this.damagePlayer(p.damage);if(landed&&p.effect)this.applyPlayerEffect(p.effect);p.life=0;
       }
     }
     const s=iso(p.x,p.y);p.o.setPosition(s.x,s.y-8);
     if(p.life<=0){p.active=false;p.o.setVisible(false).setActive(false);}
   }
 };
 const damage=A.damagePlayer;
 A.damagePlayer=function(amount){
   const p=this.p;if(!p||p.dead||p.invuln>0||this.roomCleared||!this.canAct())return false;
   const before=p.hp+p.shield;
   damage.call(this,Math.max(1,amount*(p.defenseT>0?.5:1)));
   const landed=p.hp+p.shield<before;
   if(landed){
     p.invuln=Math.max(p.invuln,.28);ContentLoader.action(this,p.o,'hit',150);
     if(p.reflectT>0){const e=this.enemies.find(e=>e.active&&!e.dead&&dist(e,p)<3);if(e)this.hitEnemy(e,amount*.25);}
   }
   return landed;
 };
 const update=A.update;
 A.update=function(time,dt){
   update.call(this,time,dt);if(!this.p||this.pausePanel||this.buildPanel||this._modalOpen||this._switching||this.p.dead)return;
   const body=this.p.bodyProxy?.body,moving=(body?.speed||0)>.5;
   ContentLoader.locomotion(this,this.p.o,moving,Math.cos(this.p.faceAngle)>=0);
   this.p.o.y+=Math.sin(time*(moving?.014:.003))*(moving?1.2:.35);
   const fx=this.p.effect||{};
   const tint=fx.freeze>0?0x9edaff:fx.poison>0?0xb8ed99:fx.burn>0?0xffb383:this.p.defenseT>0?0xb4dcef:null;
   if(tint)this.p.o.setTint(tint);else this.p.o.clearTint();
   for(const si of this.skillIcons||[]){
     const cd=si.key==='space'?this.p.dashT:this.p[{skill:'skillT',q:'qT',r:'ultT'}[si.key]]||0;
     si.cdT.setText(cd>0?cd.toFixed(1):'');
     si.cd.setFillStyle(0x000000,cd>0?.6:(this.p.energy<({skill:25,q:35,r:60}[si.key]||0)?.55:0));
   }
 };
})();
