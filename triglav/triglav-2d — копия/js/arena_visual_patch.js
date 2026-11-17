/* =========================================================
ТРИГЛАВ v7.2 — PHASE 0.5 + PHASE 1 PATCH

Не меняет базовый arena.js.
Добавляет:
- 2.5D-поверхность арены;
- объёмные декоративные стены;
- контактные тени;
- локальный fake-light;
- camera follow + look-ahead;
- направленную атаку;
- мягкий auto-turn;
- lunge;
- dash-импульс вместо телепорта;
- dash trail;
- hitstop.

После теста patch-layer можно будет аккуратно перенести
в постоянную архитектуру проекта.
========================================================= */
(function(){
    "use strict";

    if(typeof ArenaScene === "undefined"){
        console.error("[Triglav v7.2] ArenaScene not found");
        return;
    }

    const Original = {
        create: ArenaScene.prototype.create,
        drawArena: ArenaScene.prototype.drawArena,
        drawDecor: ArenaScene.prototype.drawDecor,
        makePools: ArenaScene.prototype.makePools,
        createPlayerVisual: ArenaScene.prototype.createPlayerVisual,
        positionEnemy: ArenaScene.prototype.positionEnemy,
        deactivateEnemy: ArenaScene.prototype.deactivateEnemy,
        move: ArenaScene.prototype.move,
        doMelee: ArenaScene.prototype.doMelee,
        spawnSlash: ArenaScene.prototype.spawnSlash,
        dash: ArenaScene.prototype.dash,
        hitEnemy: ArenaScene.prototype.hitEnemy,
        update: ArenaScene.prototype.update
    };

    function makeTexture(scene, key, w, h, draw){
        if(scene.textures.exists(key)) return;
        const g = scene.add.graphics();
        try{
            draw(g, w, h);
            g.generateTexture(key, w, h);
        }catch(err){
            console.error("[Triglav v7.2] texture failed:", key, err);
        }
        g.destroy();
    }

    function diamond(g, w, h, fill, alpha){
        const cx = w/2, cy = h/2;
        g.fillStyle(fill, alpha == null ? 1 : alpha);
        g.beginPath();
        g.moveTo(cx, 0);
        g.lineTo(w, cy);
        g.lineTo(cx, h);
        g.lineTo(0, cy);
        g.closePath();
        g.fillPath();
    }

    function ensureVisualTextures(scene){
        const arenaTile = (top, bottom, rune, glow) => (g,w,h) => {
            const cx = w/2, cy = h/2;
            diamond(g, w, h, top, 1);

            g.fillStyle(bottom, .72);
            g.beginPath();
            g.moveTo(0, cy);
            g.lineTo(cx, h);
            g.lineTo(w, cy);
            g.lineTo(w-4, cy+2);
            g.lineTo(cx, h-3);
            g.lineTo(4, cy+2);
            g.closePath();
            g.fillPath();

            g.lineStyle(1, 0x000000, .5);
            g.beginPath();
            g.moveTo(cx, 1);
            g.lineTo(w-1, cy);
            g.lineTo(cx, h-1);
            g.lineTo(1, cy);
            g.closePath();
            g.strokePath();

            g.lineStyle(1, rune, .28);
            g.beginPath();
            g.moveTo(cx, 6);
            g.lineTo(w-10, cy);
            g.lineTo(cx, h-6);
            g.lineTo(10, cy);
            g.closePath();
            g.strokePath();

            g.fillStyle(glow, .26);
            g.fillCircle(w*.33, h*.43, 1.2);
            g.fillCircle(w*.65, h*.55, 1.1);
            g.fillCircle(w*.52, h*.68, .9);

            g.lineStyle(1.2, 0x080a10, .32);
            g.beginPath();
            g.moveTo(w*.22, h*.48);
            g.lineTo(w*.30, h*.55);
            g.lineTo(w*.27, h*.63);
            g.moveTo(w*.73, h*.37);
            g.lineTo(w*.66, h*.46);
            g.lineTo(w*.70, h*.58);
            g.strokePath();
        };

        makeTexture(scene, "tile_arena_a", 64, 32,
            arenaTile(0x323943, 0x252b34, 0x8793a4, 0xaab6c8));
        makeTexture(scene, "tile_arena_b", 64, 32,
            arenaTile(0x2d343e, 0x222831, 0x788697, 0x99a6b8));
        makeTexture(scene, "tile_arena_dark_a", 64, 32,
            arenaTile(0x1d2a26, 0x15201d, 0x4f806c, 0x6ba98b));
        makeTexture(scene, "tile_arena_dark_b", 64, 32,
            arenaTile(0x19251f, 0x121b18, 0x466b5c, 0x5d9a81));
        makeTexture(scene, "tile_arena_boss_a", 64, 32,
            arenaTile(0x30223c, 0x21152a, 0xa777c7, 0xd18be8));
        makeTexture(scene, "tile_arena_boss_b", 64, 32,
            arenaTile(0x281c32, 0x1c1224, 0x8b63a7, 0xb975d5));

        makeTexture(scene, "arena_wall", 64, 80, (g,w,h) => {
            const cx = w/2;

            g.fillStyle(0x5d6572, 1);
            g.beginPath();
            g.moveTo(cx,0);
            g.lineTo(w,14);
            g.lineTo(cx,28);
            g.lineTo(0,14);
            g.closePath();
            g.fillPath();
            g.lineStyle(2, 0x0a0a14, .9);
            g.strokePath();

            g.fillStyle(0x343b47, 1);
            g.beginPath();
            g.moveTo(0,14);
            g.lineTo(cx,28);
            g.lineTo(w,14);
            g.lineTo(w,62);
            g.lineTo(cx,h);
            g.lineTo(0,62);
            g.closePath();
            g.fillPath();
            g.lineStyle(2, 0x0a0a14, .95);
            g.strokePath();

            g.lineStyle(1, 0x77808e, .42);
            g.lineBetween(5,43,w-5,43);
            g.lineBetween(10,58,w-10,58);

            g.lineStyle(1.5, 0x9aa4b4, .25);
            g.beginPath();
            g.moveTo(18,22);
            g.lineTo(28,19);
            g.lineTo(23,30);
            g.moveTo(46,19);
            g.lineTo(54,24);
            g.lineTo(48,30);
            g.strokePath();

            g.fillStyle(0x000000, .22);
            g.fillEllipse(cx, h-2, 46, 7);
        });

        makeTexture(scene, "vfx_dash_trail", 80, 24, (g,w,h) => {
            g.fillStyle(0xffffff, .20);
            g.beginPath();
            g.moveTo(1,h*.5);
            g.lineTo(w*.78,h*.15);
            g.lineTo(w,h*.5);
            g.lineTo(w*.78,h*.85);
            g.closePath();
            g.fillPath();
            g.fillStyle(0xffffff, .10);
            g.fillEllipse(w*.52,h*.5,w*.62,h*.55);
        });
    }

    ArenaScene.prototype.create = function(){
        ensureVisualTextures(this);
        const result = Original.create.call(this);
        this.setupCombatCamera();
        return result;
    };

    ArenaScene.prototype.drawArena = function(){
        this.cameras.main.setBackgroundColor(this.preset.bg || "#081016");

        let tileA = "tile_arena_a";
        let tileB = "tile_arena_b";

        if(this.nodeType === "jungle_danger"){
            tileA = "tile_arena_dark_a";
            tileB = "tile_arena_dark_b";
        }
        if(this.nodeType === "boss"){
            tileA = "tile_arena_boss_a";
            tileB = "tile_arena_boss_b";
        }

        const N = this.ARENA;

        const back = this.add.graphics().setDepth(-1000);
        back.fillStyle(0x030509, 1);
        back.fillPoints([
            {x:W/2, y:H/2 - (N+1)*TILE_Y},
            {x:W/2 + (N+1)*TILE_X, y:H/2},
            {x:W/2, y:H/2 + (N+1)*TILE_Y},
            {x:W/2 - (N+1)*TILE_X, y:H/2}
        ], true);

        for(let x=-N; x<=N; x++){
            for(let y=-N; y<=N; y++){
                const s = iso(x,y);
                const key = ((x+y)&1) ? tileA : tileB;
                this.add.image(s.x, s.y, key).setDepth(x+y-100);
            }
        }

        const walls = new Set();
        for(let y=-N; y<=N; y++){
            walls.add(`${-N}:${y}`);
            walls.add(`${N}:${y}`);
        }
        for(let x=-N; x<=N; x++){
            walls.add(`${x}:${-N}`);
            walls.add(`${x}:${N}`);
        }

        walls.forEach(k => {
            const [xs,ys] = k.split(":");
            const x = Number(xs);
            const y = Number(ys);
            const s = iso(x,y);
            const wall = this.add.image(s.x, s.y + 14, "arena_wall")
                .setOrigin(.5,1)
                .setDepth(x+y+20);

            if(x === -N || y === N) wall.setTint(0x8a8f9c);
            else wall.setTint(0x6f7480);
        });

        [
            [W/2,24,W,48,.16],
            [W/2,H-24,W,48,.16],
            [24,H/2,48,H,.12],
            [W-24,H/2,48,H,.12]
        ].forEach(([x,y,w,h,a]) => {
            this.add.rectangle(x,y,w,h,0x000000,a)
                .setScrollFactor(0)
                .setDepth(2300);
        });
    };

    ArenaScene.prototype.drawDecor = function(){
        Original.drawDecor.call(this);

        const lights = [];
        if(this.nodeType === "training") lights.push([0,0]);
        if(this.nodeType === "boss") lights.push([5,5]);
        if(this.nodeType === "jungle_danger") lights.push([-4,3],[4,-4]);

        lights.forEach(([ix,iy]) => {
            const s = iso(ix,iy);
            this.add.circle(s.x,s.y+8,42,0xff9a4d,.045)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setDepth(ix+iy-2);
            this.add.circle(s.x,s.y+8,20,0xffd98d,.06)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setDepth(ix+iy-1);
        });
    };

    ArenaScene.prototype.makePools = function(){
        Original.makePools.call(this);

        this.enemies.forEach(e => {
            e.shadow = this.add.ellipse(0,0,30,9,0x000000,.14)
                .setVisible(false)
                .setActive(false)
                .setDepth(2050);
        });

        this.dashTrails = [];
        for(let i=0;i<12;i++){
            const o = this.add.image(0,0,"vfx_dash_trail")
                .setVisible(false)
                .setActive(false)
                .setDepth(2080);
            this.dashTrails.push({o,active:false,life:0,maxLife:.13});
        }
    };

    ArenaScene.prototype.createPlayerVisual = function(){
        Original.createPlayerVisual.call(this);
        const s = iso(this.p.ix,this.p.iy);
        this.p.shadow = this.add.ellipse(s.x,s.y+11,34,11,0x000000,.15)
            .setDepth(this.p.ix+this.p.iy+1);
    };

    ArenaScene.prototype.positionEnemy = function(e){
        Original.positionEnemy.call(this,e);
        if(e.shadow){
            const s = iso(e.ix,e.iy);
            e.shadow.setPosition(s.x,s.y+10)
                .setDepth(e.ix+e.iy+1)
                .setVisible(true)
                .setActive(true);
        }
    };

    ArenaScene.prototype.deactivateEnemy = function(e){
        Original.deactivateEnemy.call(this,e);
        if(e.shadow){
            e.shadow.setVisible(false).setActive(false);
        }
    };

    ArenaScene.prototype.setupCombatCamera = function(){
        if(!this.p || !this.p.o) return;
        const cam = this.cameras.main;
        cam.setRoundPixels(true);
        cam.setLerp(.10,.10);
        cam.startFollow(this.p.o,true,.10,.10);
        cam.setFollowOffset(0,0);
        this.camLookX = 0;
        this.camLookY = 0;
    };

    ArenaScene.prototype.updateCombatCamera = function(){
        if(!this.p || IS_TOUCH) return;
        const cam = this.cameras.main;
        const nx = clamp((this.mouse.x-W/2)/(W/2),-1,1);
        const ny = clamp((this.mouse.y-H/2)/(H/2),-1,1);
        const tx = nx*210;
        const ty = ny*115;
        const k = Math.min(1,this.dt*8);
        this.camLookX += (tx-this.camLookX)*k;
        this.camLookY += (ty-this.camLookY)*k;
        cam.setFollowOffset(Math.round(this.camLookX),Math.round(this.camLookY));
    };

    ArenaScene.prototype.computeAimVector = function(){
        const wm = this.cameras.main.getWorldPoint(this.mouse.x,this.mouse.y);
        const ps = iso(this.p.ix,this.p.iy);
        const dx = wm.x-ps.x;
        const dy = wm.y-ps.y;
        const u = dx/TILE_X;
        const v = -dy/TILE_Y;
        let x = (u+v)*.5;
        let y = (v-u)*.5;
        const l = Math.hypot(x,y) || 1;
        x /= l;
        y /= l;
        return {x,y};
    };

    ArenaScene.prototype.move = function(dt){
        let x=0,y=0;

        if(this.keys.W.isDown){x+=1;y+=1;}
        if(this.keys.S.isDown){x-=1;y-=1;}
        if(this.keys.A.isDown){x-=1;y+=1;}
        if(this.keys.D.isDown){x+=1;y-=1;}

        if(IS_TOUCH && this.touch?.vec){
            const sx=this.touch.vec.x;
            const sy=this.touch.vec.y;
            x=sx+sy;
            y=sy-sx;
        }

        const l=Math.hypot(x,y);
        if(l){x/=l;y/=l;}

        const speed=3.5*(this.p.slow>0?.6:1)*(this.p.root>0?0:1);
        const N=this.ARENA;
        let dx=x*speed*dt;
        let dy=y*speed*dt;

        if((this.p.dashMoveT||0)>0){
            const maxT=this.p.dashMoveMax||.15;
            const k=clamp(this.p.dashMoveT/maxT,0,1);
            const dashSpeed=28*k;
            dx+=(this.p.dashVx||0)*dashSpeed*dt;
            dy+=(this.p.dashVy||0)*dashSpeed*dt;
            this.p.dashMoveT=Math.max(0,this.p.dashMoveT-dt);
        }

        this.p.ix=clamp(this.p.ix+dx,-N+.6,N-.6);
        this.p.iy=clamp(this.p.iy+dy,-N+.6,N-.6);
    };

    ArenaScene.prototype.doMelee = function(){
        this.p.attackAngle=this.p.faceAngle;

        const targets=this.enemies.filter(e =>
            e.active && !e.dead && dist(e,this.p)<=this.p.range
        );
        if(!targets.length) return;

        const aim=this.computeAimVector();
        const inFront=[];

        targets.forEach(e=>{
            const dx=e.ix-this.p.ix;
            const dy=e.iy-this.p.iy;
            const d=Math.hypot(dx,dy)||1;
            const dot=(dx*aim.x+dy*aim.y)/d;
            e._aimDot=dot;
            e._aimDist=d;
            if(dot>=.5) inFront.push(e);
        });

        inFront.sort((a,b)=>a._aimDist-b._aimDist);

        let target=inFront[0]||null;
        let autoTurn=false;

        if(!target){
            const soft=targets
                .filter(e=>e._aimDot>.05)
                .sort((a,b)=>{
                    if(b._aimDot!==a._aimDot) return b._aimDot-a._aimDot;
                    return a._aimDist-b._aimDist;
                });

            if(soft.length===1){
                target=soft[0];
                autoTurn=true;
            }
        }

        if(!target) return;

        const dx=target.ix-this.p.ix;
        const dy=target.iy-this.p.iy;
        const d=Math.hypot(dx,dy)||1;
        const lunge=Math.min(.3,Math.max(0,d-.75));

        if(lunge>0){
            const N=this.ARENA;
            this.p.ix=clamp(this.p.ix+dx/d*lunge,-N+.6,N-.6);
            this.p.iy=clamp(this.p.iy+dy/d*lunge,-N+.6,N-.6);
        }

        if(autoTurn){
            const ts=iso(target.ix,target.iy);
            const ps=iso(this.p.ix,this.p.iy);
            this.p.attackAngle=Math.atan2(ts.y-ps.y,ts.x-ps.x);
        }else{
            this.p.attackAngle=this.p.faceAngle;
        }

        let damage=this.p.damage;
        if(this.p.combo===this.p.comboLen){
            damage*=1+(this.p.comboBonus||0);
        }
        if(this.p.bushCrit && this.p.hidden && this.p.bushAttackReady){
            damage*=2;
            this.p.bushAttackReady=false;
        }

        this.hitEnemy(target,damage,this.p.combo===this.p.comboLen);
        this.p.energy=clamp(this.p.energy+8*(this.p.energyMult||1),0,100);
    };

    ArenaScene.prototype.spawnSlash = function(){
        const s=this.slashes.find(x=>!x.active);
        if(!s) return;

        const p=iso(this.p.ix,this.p.iy);
        const ang=this.p.attackAngle ?? this.p.faceAngle;

        s.active=true;
        s.life=.16;
        s.o.setPosition(
            p.x+Math.cos(ang)*38,
            p.y-8+Math.sin(ang)*20
        )
        .setRotation(ang)
        .setScale(1)
        .setAlpha(1)
        .setVisible(true)
        .setActive(true);
    };

    ArenaScene.prototype.dash = function(){
        if(this.p.dashT>0 || this.p.dead) return;

        this.p.dashT=this.p.dashCdBase;

        let x=0,y=0;
        if(this.keys.W.isDown){x+=1;y+=1;}
        if(this.keys.S.isDown){x-=1;y-=1;}
        if(this.keys.A.isDown){x-=1;y+=1;}
        if(this.keys.D.isDown){x+=1;y-=1;}

        if(!x && !y){
            const aim=this.computeAimVector();
            x=aim.x;
            y=aim.y;
        }

        const l=Math.hypot(x,y)||1;
        x/=l;y/=l;

        this.p.dashMoveT=.15;
        this.p.dashMoveMax=.15;
        this.p.dashVx=x;
        this.p.dashVy=y;
        this.p.invuln=.25;

        this.spawnDashTrail();
        this.time.delayedCall(55,()=>{
            if(this.scene.isActive("arena")) this.spawnDashTrail();
        });

        if(this.p.dashShield){
            this.p.shield=Math.max(this.p.shield,this.p.dashShield);
        }

        if(this.p.fireDash){
            this.flashZone(this.p.ix,this.p.iy,1.5,0xff5b2e,2.5);
        }

        AudioBus.play("dash");
    };

    ArenaScene.prototype.spawnDashTrail = function(){
        const t=this.dashTrails.find(x=>!x.active);
        if(!t) return;

        const s=iso(this.p.ix,this.p.iy);
        t.active=true;
        t.life=t.maxLife;
        t.o.setPosition(s.x,s.y-6)
            .setRotation(this.p.faceAngle)
            .setTint(this.hero.color || 0x8fd3ff)
            .setScale(.85)
            .setAlpha(.45)
            .setVisible(true)
            .setActive(true);
    };

    ArenaScene.prototype.hitEnemy = function(){
        if(arguments[2]){
            this.hitStopT=Math.max(this.hitStopT||0,.05);
        }
        return Original.hitEnemy.apply(this,arguments);
    };

    ArenaScene.prototype.update = function(time,dtMs){
        if(this.p && !this.p.dead && (this.hitStopT||0)>0){
            this.dt=Math.min(.033,dtMs/1000);
            this.hitStopT=Math.max(0,this.hitStopT-this.dt);
            if(this.updateHUD) this.updateHUD();
            return;
        }

        Original.update.call(this,time,dtMs);

        if(!this.p || this.p.dead) return;

        this.updateCombatCamera();

        const s=iso(this.p.ix,this.p.iy);
        if(this.p.shadow){
            this.p.shadow.setPosition(s.x,s.y+11)
                .setDepth(this.p.ix+this.p.iy+1)
                .setAlpha(this.p.hidden?.08:.15);
        }

        this.dashTrails.forEach(t=>{
            if(!t.active) return;
            t.life-=this.dt;
            const k=1-(t.life/t.maxLife);
            t.o.setScale(.9+k*.2).setAlpha(.45*(1-k));
            if(t.life<=0){
                t.active=false;
                t.o.setVisible(false).setActive(false);
            }
        });
    };

    console.log("[Triglav v7.2] Phase 0.5 + Phase 1 visual/combat patch loaded");
})();