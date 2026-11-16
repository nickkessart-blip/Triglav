(function(){
    "use strict";

    if(typeof ArenaScene === "undefined"){
        console.error("[Triglav] ArenaScene not found");
        return;
    }

    const prev = {
        init: ArenaScene.prototype.init,
        create: ArenaScene.prototype.create,
        setupInput: ArenaScene.prototype.setupInput,
        drawArena: ArenaScene.prototype.drawArena,
        drawDecor: ArenaScene.prototype.drawDecor,
        spawnEnemy: ArenaScene.prototype.spawnEnemy,
        deactivateEnemy: ArenaScene.prototype.deactivateEnemy,
        killEnemy: ArenaScene.prototype.killEnemy,
        enemyAI: ArenaScene.prototype.enemyAI,
        bossAI: ArenaScene.prototype.bossAI,
        completeNode: ArenaScene.prototype.completeNode,
        showBossLore: ArenaScene.prototype.showBossLore,
        showReward: ArenaScene.prototype.showReward,
        lose: ArenaScene.prototype.lose,
        update: ArenaScene.prototype.update
    };

    const OBSTACLE_INFO = {
        pillar:{ radius:.72, height:2.4, tex:"room_pillar" },
        barrel:{ radius:.50, height:1.1, tex:"room_barrel" },
        rock:{ radius:.62, height:1.0, tex:"room_rock" },
        rune:{ radius:.58, height:.2, tex:"room_rune" },
        bush:{ radius:.40, height:.9, tex:"deco_bush" }
    };

    const ROOM_LAYOUTS = {
        training:      { layout:"small" },
        lane:          { layout:"lane" },
        jungle_safe:   { layout:"small" },
        jungle_danger: { layout:"medium" },
        boss:          { layout:"large" },
        rest:          { layout:"rest" },
        event:         { layout:"event" }
    };

    const PROJECTILE_SPEED = 4;
    const GATE_INTERACT_DIST = 2.5;
    const OBJ_INTERACT_DIST = 1.7;

    const EFFECT_DURATION = {
        poison: 3.0,
        freeze: 0.8,
        burn:   3.0
    };
    const POISON_DPS = 3;
    const POISON_TICK = 0.5;
    const BURN_DPS = 8;
    const BURN_TICK = 0.5;

    const EFFECT_TINTS = {
        freeze: 0x88ccff,
        poison: 0x88ff88,
        burn:   0xff7b3a
    };

    function getTileMap(region){
        if(typeof REGION_TILE_MAP !== "undefined" && REGION_TILE_MAP[region]){
            return REGION_TILE_MAP[region];
        }
        return {
            floorA: "tile_arena_a",
            floorB: "tile_arena_b",
            darkA:  "tile_arena_dark_a",
            darkB:  "tile_arena_dark_b",
            bossA:  "tile_arena_boss_a",
            bossB:  "tile_arena_boss_b",
            wallTintLeft:  0x727987,
            wallTintRight: 0x5d6674
        };
    }

    function getDecorList(region){
        if(typeof REGION_DECOR_MAP !== "undefined" && REGION_DECOR_MAP[region]){
            return REGION_DECOR_MAP[region];
        }
        return { density: 0, list: [] };
    }

    function ensureTexture(scene,key,w,h,draw){
        if(scene.textures.exists(key)) return;
        const g = scene.add.graphics();
        try{ draw(g,w,h); g.generateTexture(key,w,h); }
        catch(err){ console.error("[Triglav roomManager] texture fail:", key, err); }
        g.destroy();
    }

    function ensureRoomTextures(scene){
        ensureTexture(scene,"room_wall",64,82,(g,w,h)=>{
            const cx=w/2;
            g.fillStyle(0x656d79,1);
            g.beginPath();
            g.moveTo(cx,0); g.lineTo(w,15); g.lineTo(cx,30); g.lineTo(0,15);
            g.closePath(); g.fillPath();
            g.lineStyle(2,0x090b11,.95); g.strokePath();
            g.fillStyle(0x353d49,1);
            g.beginPath();
            g.moveTo(0,15); g.lineTo(cx,30); g.lineTo(w,15); g.lineTo(w,62);
            g.lineTo(cx,h); g.lineTo(0,62);
            g.closePath(); g.fillPath();
            g.lineStyle(2,0x090b11,.95); g.strokePath();
            g.lineStyle(1,0x858e9e,.28);
            g.lineBetween(7,45,w-7,45);
            g.lineBetween(10,59,w-10,59);
            g.fillStyle(0x000000,.18);
            g.fillEllipse(cx,h-2,48,8);
        });
        ensureTexture(scene,"room_gate",72,72,(g,w,h)=>{
            const cx=w/2;
            g.fillStyle(0x1a101c,.98);
            g.fillRoundedRect(10,8,w-20,h-12,12);
            g.lineStyle(3,0xb36a8d,.9);
            g.strokeRoundedRect(10,8,w-20,h-12,12);
            g.fillStyle(0x7d365c,.32);
            g.fillCircle(cx,34,18);
            g.lineStyle(2,0xd692b1,.42);
            g.strokeCircle(cx,34,18);
            g.fillStyle(0xffd98d,.16);
            g.fillCircle(cx,34,8);
        });
        ensureTexture(scene,"room_pillar",54,92,(g,w,h)=>{
            const cx=w/2;
            g.fillStyle(0x000000,.22);
            g.fillEllipse(cx,h-3,44,8);
            g.fillStyle(0x626a76,1);
            g.fillRect(12,18,30,56);
            g.fillStyle(0x7b8492,1);
            g.fillRect(7,12,40,10);
            g.fillRect(8,72,38,10);
            g.lineStyle(2,0x0b0d13,.9);
            g.strokeRect(7,12,40,70);
        });
        ensureTexture(scene,"room_barrel",42,54,(g,w,h)=>{
            const cx=w/2;
            g.fillStyle(0x000000,.2);
            g.fillEllipse(cx,h-2,34,7);
            g.fillStyle(0x865c38,1);
            g.fillEllipse(cx,27,28,34);
            g.fillStyle(0xb28254,.9);
            g.fillEllipse(cx,11,25,12);
            g.fillStyle(0x5c3b23,.8);
            g.fillRect(7,19,30,4);
            g.fillRect(7,37,30,4);
            g.lineStyle(2,0x17110d,.9);
            g.strokeEllipse(cx,27,28,34);
        });
        ensureTexture(scene,"room_rock",52,48,(g,w,h)=>{
            const cx=w/2;
            g.fillStyle(0x000000,.2);
            g.fillEllipse(cx,h-2,42,8);
            g.fillStyle(0x59616d,1);
            g.beginPath();
            g.moveTo(4,34); g.lineTo(10,17); g.lineTo(24,7);
            g.lineTo(42,13); g.lineTo(50,30); g.lineTo(37,41); g.lineTo(17,43);
            g.closePath(); g.fillPath();
            g.lineStyle(2,0x10131a,.9);
            g.strokePath();
        });
        ensureTexture(scene,"room_rune",58,30,(g,w,h)=>{
            g.fillStyle(0x000000,.12);
            g.fillEllipse(w/2,h/2,46,12);
            g.lineStyle(2,0x8fd3ff,.52);
            g.beginPath();
            g.moveTo(8,15); g.lineTo(29,5); g.lineTo(50,15); g.lineTo(29,25);
            g.closePath(); g.strokePath();
        });
    }

    function buildObstacleList(layout){
        if(layout === "lane"){
            return [
                [-5,-4,"pillar"],[-5,-1,"pillar"],[-5,2,"rock"],
                [5,-2,"pillar"],[5,1,"pillar"],[5,4,"rock"],
                [-2,0,"barrel"],[2,0,"barrel"]
            ];
        }
        if(layout === "medium"){
            return [
                [-4,-3,"pillar"],[4,-3,"pillar"],
                [-4,3,"pillar"],[4,3,"pillar"],
                [-2,0,"barrel"],[2,0,"barrel"],
                [0,-3,"rock"],[0,3,"rock"]
            ];
        }
        if(layout === "large"){
            return [
                [-5,-4,"pillar"],[5,-4,"pillar"],
                [-5,4,"pillar"],[5,4,"pillar"],
                [-2,-1,"rock"],[2,-1,"rock"],
                [-2,3,"barrel"],[2,4,"barrel"],
                [0,-4,"rock"],[0,5,"rock"]
            ];
        }
        if(layout === "rest" || layout === "event"){
            return [
                [-3,-3,"rock"],[3,-3,"rock"],
                [-3,3,"rock"],[3,3,"rock"]
            ];
        }
        return [
            [-3,-2,"pillar"],[3,-2,"pillar"],
            [-3,2,"rock"],[3,2,"rock"],
            [0,-3,"barrel"],[0,3,"barrel"]
        ];
    }

    function isNearSpawn(scene,ix,iy){
        if(Math.hypot(ix,iy)<1.55) return true;
        const list=scene.preset?.enemies||[];
        return list.some(e => Math.hypot(ix-e[1],iy-e[2])<.95);
    }

    function enemyRadius(enemy){
        const d = ENEMIES[enemy.type] || ENEMIES.grunt;
        return (d.r || 1) * Physics.ENEMY_BODY_R;
    }

    function spawnPosForEntry(entrySide, N){
        if(!entrySide) return { ix:0, iy:0 };
        if(entrySide === "top")    return { ix:0, iy:-N+3 };
        if(entrySide === "bottom") return { ix:0, iy:N-3 };
        if(entrySide === "left")   return { ix:-N+3, iy:0 };
        if(entrySide === "right")  return { ix:N-3, iy:0 };
        return { ix:0, iy:0 };
    }

    function getPlayerSpawn(scene, entrySide, N){
        if(scene.roomMap && scene.roomMap.playerSpawns){
            const key = entrySide || "default";
            if(scene.roomMap.playerSpawns[key]) return scene.roomMap.playerSpawns[key];
            if(scene.roomMap.playerSpawns.default) return scene.roomMap.playerSpawns.default;
        }
        return spawnPosForEntry(entrySide, N);
    }

    /* =========================================================
       v10.9.6 — Bake arena floor в CanvasTexture.
       Canvas 2D: предсказуемые координаты сверху-вниз,
       без WebGL-флипов.
       ========================================================= */
    const BAKE_CACHE = { region: null, keys: [] };

    function bakeFloorTexture(scene, regionId, N, tileA, tileB){
        const key = "arena_floor_" + regionId + "_" + N + "_" + tileA + "_" + tileB;

        if(scene.textures.exists(key)) return key;

        const rtW = 128 * N + 64;
        const rtH = 64 * N + 32;
        const rtX = 640 - 64 * N - 32;
        const rtY = 360 - 32 * N - 16;

        let canvasTex = null;
        try{
            canvasTex = scene.textures.createCanvas(key, rtW, rtH);
        }catch(e){
            console.warn("[bake] createCanvas failed:", e);
            return null;
        }
        if(!canvasTex) return null;

        const ctx = canvasTex.getContext();
        if(!ctx) return null;

        const srcA = scene.textures.get(tileA).getSourceImage();
        const srcB = scene.textures.get(tileB).getSourceImage();

        for(let x = -N; x <= N; x++){
            for(let y = -N; y <= N; y++){
                const s = iso(x, y);
                const rx = s.x - 32 - rtX;
                const ry = s.y - 16 - rtY;
                const img = ((x + y) & 1) ? srcA : srcB;
                ctx.drawImage(img, rx, ry, 64, 32);
            }
        }

        canvasTex.refresh();

        BAKE_CACHE.keys.push(key);
        return key;
    }

    ArenaScene.prototype.preload = function(){
        if(window.MapLoader && this.nodeType){
            MapLoader.queueRoomMap(this, this.nodeType);
        }
    };

    ArenaScene.prototype.applyRoomMap = function(){
        if(!window.MapLoader) return false;
        const map = MapLoader.loadRoomMap(this, this.nodeType);
        if(!map) return false;

        this.roomMap = map;
        this.preset = Object.assign({}, this.preset);

        if(map.region) this.region = map.region;
        if(map.bg) this.preset.bg = map.bg;
        if(map.size){
            this.ARENA = map.size;
            this.preset.size = map.size;
        }
        if(map.killGoal != null) this.preset.killGoal = map.killGoal;

        if(map.spawns && map.spawns.length){
            const enemySpawns = map.spawns.filter(s => s.spawnType === "enemy");
            this.preset.enemies = enemySpawns.map(s => [s.enemyId, s.ix, s.iy]);
        }
        return true;
    };

    ArenaScene.prototype.init = function(data){
        prev.init.call(this, data);

        this.roomKind = data.roomKind || "combat";
        this.entrySide = data.entrySide || null;

        const layoutInfo = ROOM_LAYOUTS[this.nodeType] || ROOM_LAYOUTS.lane;
        this.layoutKey = layoutInfo.layout;

        this.exitSides = getExitSides(this.entrySide);
        this.ARENA = this.preset.size;
        this.roomMap = null;
        this.region = RUN.region || "forest";
    };

    ArenaScene.prototype.create = function(){
        this.applyRoomMap();

        if(!this.region){
            this.region = RUN.region || "forest";
        }

        this.roomCleared = false;
        this.roomOptions = [];
        this._switching = false;
        this._ePressed = false;
        this._colliders = [];
        this._shutdownRegistered = false;
        this._modalOpen = false;
        this._modalElements = [];
        this._roomInteractables = [];
        this._iceVel = { x: 0, y: 0 };
        this.spikeTimer = 3 + Math.random() * 2;

        ensureRoomTextures(this);

        const spawn = getPlayerSpawn(this, this.entrySide, this.ARENA);
        const result = prev.create.call(this);

        if(!this.p){
            console.warn("[roomManager] prev.create did not create player — skip physics setup");
            return result;
        }

        this.p.ix = spawn.ix;
        this.p.iy = spawn.iy;

        this.p.effect = {
            poison: 0,
            freeze: 0,
            burn: 0
        };
        this.p.poisonTick = 0;
        this.p.burnTick = 0;
        this._aspectTint = (typeof this.getAspectTint === "function")
            ? this.getAspectTint() : null;

        if(this.bushes && this.bushes.length){
            if(!this.roomObstacles) this.roomObstacles = [];
            if(!this.roomObstacleCells) this.roomObstacleCells = [];

            this.bushes.forEach(b => {
                const exists = this.roomObstacles.some(o =>
                    Math.abs(o.ix - b.ix) < 0.01 && Math.abs(o.iy - b.iy) < 0.01);
                if(exists) return;
                this.roomObstacles.push({
                    ix: b.ix, iy: b.iy, type: "bush",
                    radius: OBSTACLE_INFO.bush.radius
                });
                this.roomObstacleCells.push({
                    ix: b.ix, iy: b.iy,
                    radius: OBSTACLE_INFO.bush.radius
                });
            });
        }

        this.initRoomCollisionData();
        this.syncPlayerVisual();
        this.setupArcadePhysics();
        this.setupRoomKindContent();

        if(this.region === "swamp"){
            this.spawnPuddles();
        }

        if(this.mode === 'run' && (RUN.roomIndex | 0) === 0){
            this.showRegionBanner();
        }

        return result;
    };

    ArenaScene.prototype.applyPlayerEffect = function(type){
        if(!this.p || this.p.dead) return;
        if(!this.p.effect) this.p.effect = { poison:0, freeze:0, burn:0 };

        if(type === "poison"){
            this.p.effect.poison = Math.max(this.p.effect.poison, EFFECT_DURATION.poison);
            if(this.p.poisonTick <= 0) this.p.poisonTick = POISON_TICK;
        }else if(type === "freeze"){
            this.p.effect.freeze = Math.max(this.p.effect.freeze, EFFECT_DURATION.freeze);
        }else if(type === "burn"){
            this.p.effect.burn = Math.max(this.p.effect.burn, EFFECT_DURATION.burn);
            if(this.p.burnTick <= 0) this.p.burnTick = BURN_TICK;
        }
    };

    ArenaScene.prototype.updatePlayerEffects = function(dt){
        if(!this.p || this.p.dead) return;
        if(!this.p.effect) return;

        const fx = this.p.effect;

        if(fx.poison > 0){
            fx.poison -= dt;
            this.p.poisonTick -= dt;
            if(this.p.poisonTick <= 0){
                this.p.poisonTick = POISON_TICK;
                const dmg = Math.max(1, Math.round(POISON_DPS * POISON_TICK));
                this.damagePlayer(dmg);
                this.damageText(this.p.ix, this.p.iy, dmg, false);
                if(this.p.dead) return;
            }
        }

        if(fx.burn > 0){
            fx.burn -= dt;
            this.p.burnTick -= dt;
            if(this.p.burnTick <= 0){
                this.p.burnTick = BURN_TICK;
                const dmg = Math.max(1, Math.round(BURN_DPS * BURN_TICK));
                this.damagePlayer(dmg);
                this.damageText(this.p.ix, this.p.iy, dmg, false);
                if(this.p.dead) return;
            }
        }

        if(fx.freeze > 0){
            fx.freeze -= dt;
        }

        if(this.p.o && !this.p.hasAnim){
            if(fx.freeze > 0){
                this.p.o.setTint(EFFECT_TINTS.freeze);
            }else if(fx.poison > 0){
                this.p.o.setTint(EFFECT_TINTS.poison);
            }else if(fx.burn > 0){
                this.p.o.setTint(EFFECT_TINTS.burn);
            }else if(this._aspectTint){
                this.p.o.setTint(this._aspectTint);
            }else{
                this.p.o.clearTint();
            }
        }
    };

    ArenaScene.prototype.spawnShardBurst = function(ix, iy){
        const count = 3;
        for(let i = 0; i < count; i++){
            const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
            this.spawnProjectile(ix, iy,
                Math.cos(a), Math.sin(a),
                6, 1, null, "vfx_shard");
        }
    };

    ArenaScene.prototype.spawnPuddles = function(){
        this.puddles = [];
        const N = this.ARENA;
        const count = 5 + Math.floor(Math.random() * 3);

        for(let i = 0; i < count; i++){
            const ix = (Math.random() - 0.5) * 2 * (N - 3);
            const iy = (Math.random() - 0.5) * 2 * (N - 3);

            if(Math.hypot(ix, iy) < 2.5) continue;

            const r = 1.6 + Math.random() * 1.0;
            const s = iso(ix, iy);

            const el = this.add.ellipse(s.x, s.y + 3,
                r * 40, r * 18, 0x4a7a9a, 0.30)
                .setDepth(-1100)
                .setStrokeStyle(1, 0x8fbfdf, 0.35);

            this.puddles.push({ ix, iy, r });
        }
    };

    ArenaScene.prototype.showRegionBanner = function(){
        const idx = clamp(RUN.regionIndex | 0, 0, TOTAL_REGIONS - 1);
        const reg = REGIONS[REGION_ORDER[idx]];
        if(!reg) return;

        const label = t("regionLabel") + " " + (idx + 1) + "/" + TOTAL_REGIONS;
        const name  = L(reg.name).toUpperCase();

        const bg = this.add.rectangle(W/2, H/2 - 140, 460, 96, 0x05070d, .88)
            .setStrokeStyle(2, 0xffd98d)
            .setScrollFactor(0).setDepth(2350).setAlpha(0);

        const l1 = this.add.text(W/2, H/2 - 160, label, {
            fontSize:16, color:"#8fd3ff",
            stroke:"#000", strokeThickness:3
        }).setOrigin(.5).setScrollFactor(0).setDepth(2351).setAlpha(0);

        const l2 = this.add.text(W/2, H/2 - 128, name, {
            fontSize:32, color:"#ffd98d",
            stroke:"#000", strokeThickness:5
        }).setOrigin(.5).setScrollFactor(0).setDepth(2351).setAlpha(0);

        const els = [bg, l1, l2];
        this.tweens.add({ targets: els, alpha: 1, duration: 400 });

        this.time.delayedCall(2400, () => {
            this.tweens.add({
                targets: els,
                alpha: 0,
                duration: 600,
                onComplete: () => els.forEach(e => e.destroy && e.destroy())
            });
        });
    };

    ArenaScene.prototype.syncPlayerVisual = function(){
        if(!this.p || !this.p.o) return;
        const s = iso(this.p.ix, this.p.iy);
        this.p.o.setPosition(s.x, s.y - 8);
        if(this.p.face) this.p.face.setPosition(s.x, s.y - 8);
        if(this.p.radiusRing) this.p.radiusRing.setPosition(s.x, s.y);
        if(this.p.shadow) this.p.shadow.setPosition(s.x, s.y + 11);
    };

    ArenaScene.prototype.setupInput = function(){
        prev.setupInput.call(this);
        if(this.input && this.input.keyboard){
            this.keys.E = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
            this.input.keyboard.on('keydown-E',event=>{
                if(event.repeat||this.pausePanel||this.buildPanel||this._modalOpen||this._switching||this.p.dead)return;
                this._ePressed=true;
                if(this.roomCleared)this.tryEnterGate();else this.tryInteract();
            });
            this.input.keyboard.on('keyup-E',()=>{this._ePressed=false;});
        }
    };

    ArenaScene.prototype.setupArcadePhysics = function(){
        if(!this.physics || !this.physics.world){
            console.warn("[Triglav] Arcade Physics not available");
            return;
        }

        if(!this._shutdownRegistered){
            this._shutdownRegistered = true;
            this.events.once("shutdown", () => {
                if(this._colliders){
                    this._colliders.forEach(c => {
                        try{ if(c && c.destroy) c.destroy(); }catch(e){}
                    });
                    this._colliders = [];
                }
                this._shutdownRegistered = false;
                this.physicsWalls = null;
                this.physicsObstacles = null;
                this.gateBodies = null;
                this.enemyBodies = null;
            });
        }

        this.physics.world.setBounds(
            -(this.ARENA + 2) * Physics.SCALE,
            -(this.ARENA + 2) * Physics.SCALE,
            (this.ARENA + 2) * 2 * Physics.SCALE,
            (this.ARENA + 2) * 2 * Physics.SCALE
        );

        const wallsFromMap = this.roomMap &&
            this.roomMap.walls && this.roomMap.walls.length;

        if(wallsFromMap){
            this.physicsWalls = Physics.createWallLineBodies(
                this, this.roomMap.walls, this.ARENA);
        }else{
            this.physicsWalls = Physics.createBoundaries(
                this, this.ARENA, this.exitSides);
        }

        this.physicsObstacles = Physics.createObstacleBodies(
            this, this.roomObstacles || []);

        Physics.createPlayerBody(this, this.p);

        this.enemies.forEach(e => Physics.createEnemyBody(this, e));

        this.enemies.forEach(e => {
            if(!e.bodyProxy || !e.bodyProxy.body) return;
            if(e.active && !e.dead){
                Physics.teleportEnemy(e, e.ix, e.iy, enemyRadius(e));
            }else{
                e.bodyProxy.body.enable = false;
                e.bodyProxy.body.setVelocity(0, 0);
            }
        });

        (this.roomGates || []).forEach(g => Physics.createGateBody(this, g));

        const gateBodies = (this.roomGates || [])
            .map(g => g.bodyProxy).filter(x => x && x.body);
        const enemyBodies = this.enemies
            .map(e => e.bodyProxy).filter(x => x && x.body);

        this.gateBodies = gateBodies;
        this.enemyBodies = enemyBodies;

        if(this.p.bodyProxy && this.p.bodyProxy.body){
            if(this.physicsWalls){
                this._colliders.push(this.physics.add.collider(this.p.bodyProxy, this.physicsWalls));
            }
            if(this.physicsObstacles){
                this._colliders.push(this.physics.add.collider(this.p.bodyProxy, this.physicsObstacles));
            }
            if(gateBodies.length){
                this._colliders.push(this.physics.add.collider(this.p.bodyProxy, gateBodies));
            }
            if(enemyBodies.length){
                this._colliders.push(this.physics.add.collider(this.p.bodyProxy, enemyBodies));
            }
        }

        if(enemyBodies.length){
            if(this.physicsWalls){
                this._colliders.push(this.physics.add.collider(enemyBodies, this.physicsWalls));
            }
            if(this.physicsObstacles){
                this._colliders.push(this.physics.add.collider(enemyBodies, this.physicsObstacles));
            }
            this._colliders.push(this.physics.add.collider(enemyBodies, enemyBodies));
            if(gateBodies.length){
                this._colliders.push(this.physics.add.collider(enemyBodies, gateBodies));
            }
        }
    };

    ArenaScene.prototype.initRoomCollisionData = function(){
        this.roomObstacles = this.roomObstacles || [];
        this.roomObstacleCells = this.roomObstacleCells || [];
    };

    ArenaScene.prototype.setupRoomKindContent = function(){
        if(this.roomKind === "rest") this.setupRestRoom();
        else if(this.roomKind === "event") this.setupEventRoom();
        this.createRoomTitle();
    };

    ArenaScene.prototype.createRoomTitle = function(){
        let txt = "", color = "#ffd98d";
        if(this.roomKind === "rest"){ txt = t("restTitle"); }
        else if(this.roomKind === "event"){ txt = "СОБЫТИЕ"; color = "#c9a0ff"; }
        else if(this.roomKind === "boss"){ txt = "БОСС"; color = "#ff6b6b"; }
        else { txt = t("laneGoal") + "  " + (this.preset.killGoal || 7); }

        this.roomTitleT = this.add.text(W/2, 180, txt, {
            fontSize:20, color:color,
            stroke:"#000", strokeThickness:4
        }).setOrigin(.5, 0).setScrollFactor(0).setDepth(2300);
    };

    ArenaScene.prototype.setupRestRoom = function(){
        const s = iso(0, -1);
        const fire = this.add.image(s.x, s.y, "deco_campfire")
            .setScale(2.2).setDepth(5);
        const spirit = this.add.image(s.x + 60, s.y - 20, "spirit_perun")
            .setScale(1.2).setDepth(6);
        const spiritRing = this.add.circle(spirit.x, spirit.y + 12, 48, 0xffd98d, 0)
            .setStrokeStyle(2, 0xffd98d, .4).setDepth(4);

        this._roomInteractables.push({
            id: "spirit", ix: 0.5, iy: -1,
            img: spirit, ring: spiritRing,
            onInteract: () => this.openRestModal()
        });

        this.hintT = this.add.text(W/2, H - 50, "Подойди к духу и нажми E",
            { fontSize:14, color:"#c0a080", stroke:"#000", strokeThickness:3 })
            .setOrigin(.5).setScrollFactor(0).setDepth(2300);
    };

    ArenaScene.prototype.setupEventRoom = function(){
        const s = iso(0, -1);
        const npc = this.add.image(s.x, s.y - 10, "npc_merchant")
            .setScale(1.6).setDepth(6);
        const npcRing = this.add.circle(s.x, s.y, 48, 0xa073c0, 0)
            .setStrokeStyle(2, 0xa073c0, .4).setDepth(4);

        this._roomInteractables.push({
            id: "merchant", ix: 0, iy: -1,
            img: npc, ring: npcRing,
            onInteract: () => this.openEventModal()
        });

        this.hintT = this.add.text(W/2, H - 50, "Подойди к купцу и нажми E",
            { fontSize:14, color:"#c9a0ff", stroke:"#000", strokeThickness:3 })
            .setOrigin(.5).setScrollFactor(0).setDepth(2300);
    };

    ArenaScene.prototype.closeModal = function(){
        if(this._modalElements){
            this._modalElements.forEach(e => { if(e && e.destroy) e.destroy(); });
        }
        this._modalElements = [];
        this._modalOpen = false;
        if(this.hintT && !this.roomCleared) this.hintT.setVisible(false);
    };

    ArenaScene.prototype.openRestModal = function(){
        if(this._modalOpen || this.roomCleared) return;
        this._modalOpen = true;
        if(this.hintT) this.hintT.setVisible(false);

        const scene = this;
        const bg = this.add.rectangle(W/2, H/2, W, H, 0x000000, .9)
            .setScrollFactor(0).setDepth(2400);
        const title = this.add.text(W/2, 140, "ОТДЫХ У КОСТРА", {
            fontSize:28, color:"#ffd98d", stroke:"#000", strokeThickness:5
        }).setOrigin(.5).setScrollFactor(0).setDepth(2401);
        const sub = this.add.text(W/2, 190,
            "HP восстановлено. Возьми благословение.",
            { fontSize:14, color:"#c0a080" })
            .setOrigin(.5).setScrollFactor(0).setDepth(2401);

        RUN.hpRatio = 1;
        if(this.p) this.p.hp = this.p.maxHp;

        let pool = BLESSINGS.filter(b => !RUN.blessings.includes(b.id));
        if(pool.length < 3) pool = BLESSINGS.slice();
        const choices = Phaser.Utils.Array.Shuffle(pool).slice(0, 3);

        const elements = [bg, title, sub];

        choices.forEach((b, i) => {
            const x = W/2 - 300 + i * 300;
            const pair = addButton(scene, x, 400, 260, 220,
                L(b.name) + "\n\n" + L(b.desc),
                () => {
                    if(!RUN.blessings.includes(b.id)) RUN.blessings.push(b.id);
                    b.apply(scene.p);
                    AudioBus.play("levelUp");
                    scene.closeModal();
                    scene.completeNode();
                },
                { size:13, color:0x131b29, stroke:0x58677f, depth:2402 });
            elements.push(...pair);
        });

        this._modalElements = elements;
    };

    ArenaScene.prototype.openEventModal = function(){
        if(this._modalOpen || this.roomCleared) return;
        this._modalOpen = true;
        if(this.hintT) this.hintT.setVisible(false);

        const scene = this;
        const bg = this.add.rectangle(W/2, H/2, W, H, 0x000000, .94)
            .setScrollFactor(0).setDepth(2400);
        const title = this.add.text(W/2, 130, "СОБЫТИЕ", {
            fontSize:28, color:"#ffd98d", stroke:"#000", strokeThickness:5
        }).setOrigin(.5).setScrollFactor(0).setDepth(2401);
        const sub = this.add.text(W/2, 175, "«Ничего не бывает бесплатно»",
            { fontSize:16, color:"#cfd6ea", fontStyle:"italic",
              stroke:"#000", strokeThickness:3 })
            .setOrigin(.5).setScrollFactor(0).setDepth(2401);

        const elements = [bg, title, sub];
        const finish = () => { scene.closeModal(); scene.completeNode(); };

        const choices = [
            { name: "Сделка", desc: "+" + Math.round(20 * (META.camps.priests >= 2 ? 1.15 : 1)) + " золота",
              cb: () => { RUN.gold += Math.round(20 * (META.camps.priests >= 2 ? 1.15 : 1)); AudioBus.play("buy"); finish(); } },
            { name: "Отдых", desc: "Полное HP",
              cb: () => {
                  RUN.hpRatio = 1;
                  if(scene.p) scene.p.hp = scene.p.maxHp;
                  AudioBus.play("levelUp"); finish();
              } }
        ];

        const minCost = Math.min(...SHOP.map(s => s.cost));
        if(RUN.gold >= minCost){
            choices.push({ name: "Закалка", desc: "Магазин",
                cb: () => { scene.openShopModal(); } });
        }

        choices.forEach((c, i) => {
            const y = 280 + i * 100;
            const pair = addButton(scene, W/2, y, 480, 76, c.name, c.cb,
                { size:18, color:0x141b2a, depth:2402 });
            elements.push(pair[0]); elements.push(pair[1]);
            const dt = scene.add.text(W/2, y + 26, c.desc,
                { fontSize:12, color:"#7f8ca0" })
                .setOrigin(.5).setScrollFactor(0).setDepth(2402);
            elements.push(dt);
        });

        this._modalElements = elements;
    };

    ArenaScene.prototype.openShopModal = function(){
        if(this._modalElements){
            this._modalElements.forEach(e => { if(e && e.destroy) e.destroy(); });
        }
        this._modalElements = [];

        const scene = this;
        const elements = [];

        const bg = this.add.rectangle(W/2, H/2, W, H, 0x000000, .96)
            .setScrollFactor(0).setDepth(2500);
        elements.push(bg);
        const title = this.add.text(W/2, 70, "ЗАКУП", {
            fontSize:28, color:"#ffd98d", stroke:"#000", strokeThickness:5
        }).setOrigin(.5).setScrollFactor(0).setDepth(2501);
        elements.push(title);
        const goldT = this.add.text(W/2, 110, "Золото: " + RUN.gold,
            { fontSize:16, color:"#ffd98d" })
            .setOrigin(.5).setScrollFactor(0).setDepth(2501);
        elements.push(goldT);

        const slots = 3 + (META.buildings.forge || 0) +
            (META.buildings.fountain >= 3 ? 1 : 0);
        const offered = Phaser.Utils.Array.Shuffle(SHOP.slice()).slice(0, slots);
        const cols = Math.min(3, slots);
        const cellW = 300, cellH = 200;
        const startX = W/2 - (cols - 1) * cellW / 2;
        const startY = 300;

        offered.forEach((it, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = startX + col * cellW;
            const y = startY + row * (cellH + 20);
            const afford = RUN.gold >= it.cost;
            const label = L(it.name) + "\n\n" + it.cost + " зол.\n" + L(it.desc);

            const pair = addButton(scene, x, y, cellW - 20, cellH, label, () => {
                if(RUN.gold < it.cost){ uiTone(false); return; }
                RUN.gold -= it.cost;
                RUN.items.push(it.id);
                it.apply(scene.p);
                AudioBus.play("buy");
                scene.closeModal();
                scene.completeNode();
            }, {
                size:12,
                color: afford ? 0x151c29 : 0x201418,
                stroke: afford ? 0x56627d : 0x804040,
                depth:2502
            });

            elements.push(pair[0]); elements.push(pair[1]);
        });

        const backPair = addButton(scene, W/2, H - 60, 200, 40, "Назад", () => {
            if(scene._modalElements){
                scene._modalElements.forEach(e => { if(e && e.destroy) e.destroy(); });
                scene._modalElements = [];
            }
            scene._modalOpen = false;
            scene.openEventModal();
        }, { size:14, color:0x1c202b, depth:2502 });
        elements.push(...backPair);

        this._modalElements = elements;
        this._modalOpen = true;
    };

    ArenaScene.prototype.openGate = function(gate){
        if(!gate || !gate.closed) return;
        gate.closed = false;
        Physics.setGateCollision(gate, false);
        if(gate.o) gate.o.setAlpha(.35).setTint(0x7dff9a);
    };

    ArenaScene.prototype.closeGate = function(gate){
        if(!gate || gate.closed) return;
        gate.closed = true;
        Physics.setGateCollision(gate, true);
        if(gate.o) gate.o.setAlpha(.92).clearTint();
    };

    ArenaScene.prototype.spawnEnemy = function(type, ix, iy){
        const region = this.region || (window.RUN && RUN.region) || "forest";

        const realType = (typeof window.resolveEnemyId === "function")
            ? window.resolveEnemyId(type, region)
            : (type === "boss" && window.BOSS_BY_REGION
                ? (BOSS_BY_REGION[RUN.regionIndex | 0] || "boss_forest")
                : type);

        const e = this.enemies.find(x => !x.active);
        if(!e) return null;

        const d = ENEMIES[realType] || ENEMIES.grunt;

        e.active = true;
        e.dead = false;
        e.type = realType;
        e.baseType = d.baseType || realType;
        e.ix = ix;
        e.iy = iy;
        e.maxHp = d.hp;
        e.hpVal = e.maxHp;
        e.shield = 0;
        e.atkT = .7 + Math.random();
        e.wake = .4 + Math.random();
        e.stun = 0;
        e.slow = 0;
        e.root = 0;
        e.telegraph = false;
        e.burnTime = 0;
        e.burnTick = 0;
        e.spawnSerial = (e.spawnSerial || 0) + 1;
        e._attackPending = false;
        e._zoneT = 0;

        const spriteKey = d.sprite
            || (realType.startsWith("boss") ? "enemy_boss" : ("enemy_" + realType));

        e.o.setTexture(spriteKey).setVisible(true).setActive(true).clearTint();
        e.o.setScale(realType.startsWith('boss') ? 1 : (d.r || 1));
        if(window.ContentLoader) ContentLoader.bind(this,e.o,spriteKey);
        if(d.tint) e.o.setTint(d.tint);

        e.hp.setVisible(true);
        e.hpBg.setVisible(true);

        if(!e.bodyProxy || !e.bodyProxy.body){
            if(this.physics && this.physics.world) Physics.createEnemyBody(this, e);
        }
        if(e.bodyProxy && e.bodyProxy.body){
            Physics.teleportEnemy(e, ix, iy, enemyRadius(e));
        }

        this.positionEnemy(e);
        return e;
    };

    ArenaScene.prototype.deactivateEnemy = function(e){
        prev.deactivateEnemy.call(this, e);
        if(e.bodyProxy && e.bodyProxy.body){
            e.bodyProxy.body.setVelocity(0, 0);
            e.bodyProxy.body.enable = false;
        }
    };

    ArenaScene.prototype.killEnemy = function(e){
        if(!e.active || e.dead) return;
        const d = ENEMIES[e.type];
        const deathFx = d && d.onDeathEffect;

        prev.killEnemy.call(this, e);

        if(deathFx === "shardBurst"){
            this.spawnShardBurst(e.ix, e.iy);
        }

        if(e.bodyProxy && e.bodyProxy.body){
            e.bodyProxy.body.setVelocity(0, 0);
            e.bodyProxy.body.enable = false;
        }
    };

    ArenaScene.prototype.completeNode = function(){
        if(this.nodeComplete) return;
        this.nodeComplete = true;
        this.roomCleared = true;

        if(this.hintT) this.hintT.setVisible(false);
        if(this.roomTitleT) this.roomTitleT.setVisible(false);

        captureRunState(this.p);
        this.clearHostileEffects();
        this.deactivateTowers();

        if(this.roomKind === "boss"){
            META.bossesTotal = (META.bossesTotal || 0) + 1;
            META.unlocked.assassin = true;

            let loreText = "";
            const unfound = LORE.filter(l => !META.loreFound[l.id]);
            if(unfound.length){
                const lore = Phaser.Utils.Array.Shuffle(unfound)[0];
                META.loreFound[lore.id] = true;
                loreText = L(lore.title);
            }

            const nextIdx = (RUN.regionIndex | 0) + 1;

            if(nextIdx >= TOTAL_REGIONS){
                RUN.won = true;
                META.shards += RUN.shardsEarned;
                META.heroCycles[RUN.heroId] = true;
                META.enemyThrone = Math.max(0, (META.enemyThrone || 0) - 1);
                META.lastRun = {
                    heroId: RUN.heroId,
                    shards: RUN.shardsEarned || 0,
                    won: true,
                    timestamp: Date.now(),
                    region: RUN.region || "forest"
                };
                saveMeta();
                this.showRunVictory(loreText);
                return;
            }

            saveMeta();
            this.showBossRewardAndAdvance(nextIdx, loreText);
            return;
        }

        let shardBonus = 5;
        if(this.nodeType === "jungle_safe") shardBonus = 8;
        if(this.nodeType === "jungle_danger") shardBonus = 12;
        if(this.roomKind === "rest") shardBonus = 4;
        if(this.roomKind === "event") shardBonus = 6;

        if(META.buildings.fountain >= 2) shardBonus += 5;
        if(META.camps.priests >= 1) shardBonus = Math.round(shardBonus * 1.1);
        if(META.camps.priests >= 4) shardBonus = Math.round(shardBonus * 1.1);

        RUN.shardsEarned += shardBonus;
        this.setupDoors();
    };

    ArenaScene.prototype.deactivateTowers = function(){
        if(!this.towers) return;
        this.towers.forEach(tw => {
            tw.cd = 999999;
            if(tw.g) tw.g.clear();
            if(tw.o) tw.o.setAlpha(.35).setTint(0x666666);
        });
    };

    ArenaScene.prototype.showBossRewardAndAdvance = function(nextIdx, loreText){
        this._switching = true;
        const nextRegion = REGIONS[REGION_ORDER[nextIdx]];

        const bg = this.add.rectangle(W/2, H/2, W, H, 0x000000, .94)
            .setScrollFactor(0).setDepth(3000);

        const title = this.add.text(W/2, 150, t("bossDefeated"), {
            fontSize:46, color:"#7dff9a",
            stroke:"#000", strokeThickness:7
        }).setOrigin(.5).setScrollFactor(0).setDepth(3001);

        const curRegion = REGIONS[REGION_ORDER[RUN.regionIndex | 0]];
        this.add.text(W/2, 220,
            (curRegion ? L(curRegion.name).toUpperCase() : "") + " ПРОЙДЕН",
            { fontSize:20, color:"#8fd3ff",
              stroke:"#000", strokeThickness:4 }
        ).setOrigin(.5).setScrollFactor(0).setDepth(3001);

        this.add.text(W/2, 280,
            "Осколков накоплено: " + (RUN.shardsEarned || 0) + " ✦" +
            (loreText ? "\nЛор-записка: " + loreText : ""),
            { fontSize:16, color:"#ffd98d",
              stroke:"#000", strokeThickness:4,
              align:"center", wordWrap:{ width:800 } }
        ).setOrigin(.5).setScrollFactor(0).setDepth(3001);

        this.add.text(W/2, 380, t("nextBiomeTitle"), {
            fontSize:14, color:"#7f8ca0"
        }).setOrigin(.5).setScrollFactor(0).setDepth(3001);

        this.add.text(W/2, 414,
            (nextIdx + 1) + "/" + TOTAL_REGIONS + " — " +
            (nextRegion ? L(nextRegion.name).toUpperCase() : "???"),
            { fontSize:28, color:"#ffd98d",
              stroke:"#000", strokeThickness:5 }
        ).setOrigin(.5).setScrollFactor(0).setDepth(3001);

        addButton(this, W/2, 510, 340, 52, t("nextBiome"),
            () => {
                RUN.regionIndex = nextIdx;
                RUN.region = REGION_ORDER[nextIdx];
                RUN.roomIndex = -1;

                startRoom(this, {
                    id: "lane",
                    roomKind: "combat",
                    nodeType: "lane"
                }, null);
            },
            { color: 0x1a2e20, stroke: 0x5bbf75, size: 18, depth: 3002 }
        );

        AudioBus.play("levelUp");
    };

    ArenaScene.prototype.showRunVictory = function(loreText){
        this._switching = true;

        const bg = this.add.rectangle(W/2, H/2, W, H, 0x000000, .95)
            .setScrollFactor(0).setDepth(3000);

        const title = this.add.text(W/2, 140, t("runVictory"), {
            fontSize:52, color:"#7dff9a",
            stroke:"#000", strokeThickness:8
        }).setOrigin(.5).setScrollFactor(0).setDepth(3001);

        this.add.text(W/2, 220,
            "Все " + TOTAL_REGIONS + " биома пройдены.",
            { fontSize:18, color:"#8fd3ff",
              stroke:"#000", strokeThickness:4 }
        ).setOrigin(.5).setScrollFactor(0).setDepth(3001);

        this.add.text(W/2, 290,
            "Осколков накоплено: " + (RUN.shardsEarned || 0) + " ✦" +
            (loreText ? "\nЛор-записка: " + loreText : ""),
            { fontSize:18, color:"#ffd98d",
              stroke:"#000", strokeThickness:4,
              align:"center", wordWrap:{ width:800 } }
        ).setOrigin(.5).setScrollFactor(0).setDepth(3001);

        addButton(this, W/2, 420, 320, 54, t("returnHub"),
            () => {
                RUN.active = false;
                RUN.shardsEarned = 0;
                RUN.roomIndex = 0;
                RUN.regionIndex = 0;
                fadeTo(this, "hub");
            },
            { color: 0x203522, stroke: 0x5bbf75, size: 18, depth: 3002 }
        );

        AudioBus.play("levelUp");
    };

    ArenaScene.prototype.setupDoors = function(){
        const options = getNextStepOptions(RUN.roomIndex);

        if(!options.length){
            this.showRunVictory("");
            return;
        }

        this.roomOptions = options;
        const gates = this.roomGates || [];

        if(!gates.length){
            const opt = options[0];
            this.time.delayedCall(500, () => { startRoom(this, opt, null); });
            return;
        }

        const gatesShuffled = Phaser.Utils.Array.Shuffle(gates.slice());

        options.forEach((opt, i) => {
            const gate = gatesShuffled[i];
            if(!gate) return;
            gate.option = opt;
            gate.entered = false;
            this.openGate(gate);
            this.drawGateIcon(gate, opt);
        });

        if(this.gateHint) this.gateHint.destroy();
        this.gateHint = this.add.text(W/2, 104,
            options.length === 1 ? "Дверь открыта. Войди (E)." : "Выбери дверь (E).",
            { fontSize:18, color:"#7dff9a",
              stroke:"#000", strokeThickness:4 }
        ).setOrigin(.5).setScrollFactor(0).setDepth(2300);

        AudioBus.play("levelUp");
    };

    ArenaScene.prototype.drawGateIcon = function(gate, opt){
        const s = iso(gate.ix, gate.iy);
        const bg = this.add.circle(s.x, s.y - 68, 28, 0x0a0f19, .95)
            .setStrokeStyle(3, opt.color)
            .setDepth(gate.ix + gate.iy + 200);
        const txt = this.add.text(s.x, s.y - 68, opt.symbol || "?", {
            fontSize:26, color:"#ffffff",
            stroke:"#000", strokeThickness:3
        }).setOrigin(.5).setDepth(gate.ix + gate.iy + 201);
        const label = this.add.text(s.x, s.y - 102, opt.label || "", {
            fontSize:12, color:"#ffd98d",
            stroke:"#000", strokeThickness:3
        }).setOrigin(.5).setDepth(gate.ix + gate.iy + 202);

        gate.iconBg = bg;
        gate.iconTxt = txt;
        gate.iconLabel = label;
    };

    ArenaScene.prototype.tryEnterGate = function(){
        if(this._switching) return;
        if(this.p.dead) return;
        if(this._modalOpen) return;
        if(!this.roomOptions || !this.roomOptions.length) return;

        const nearGate = (this.roomGates || []).find(g =>
            !g.closed && g.option && !g.entered &&
            Math.hypot(g.ix - this.p.ix, g.iy - this.p.iy) < GATE_INTERACT_DIST);

        if(!nearGate) return;
        this.enterGate(nearGate);
    };

    ArenaScene.prototype.enterGate = function(gate){
        if(!gate || !gate.option || gate.entered) return;
        gate.entered = true;
        this._switching = true;

        const opt = gate.option;
        const exitEntry = oppositeSide(gate.side);
        startRoom(this, opt, exitEntry);
    };

    ArenaScene.prototype.tryInteract = function(){
        if(this._modalOpen || this.roomCleared) return;
        if(this.roomKind !== "rest" && this.roomKind !== "event") return;
        const near = this._roomInteractables.find(o =>
            Math.hypot(o.ix - this.p.ix, o.iy - this.p.iy) < OBJ_INTERACT_DIST);
        if(!near) return;
        near.onInteract();
    };

    ArenaScene.prototype.lose = function(){
        if(this.p.dead) return;
        this.p.dead = true;
        this.deadT.setVisible(true);
        AudioBus.play("playerDeath");

        if(this.mode === "training"){
            this.time.delayedCall(1200, () => {
                fadeTo(this, "hub", { layer:"caves" });
            });
            return;
        }

        META.shards += RUN.shardsEarned;
        META.enemyThrone = Math.min(6, (META.enemyThrone || 0) + 1);
        META.lastRun = {
            heroId: RUN.heroId,
            shards: RUN.shardsEarned || 0,
            won: false,
            timestamp: Date.now(),
            region: RUN.region || "forest"
        };
        saveMeta();

        RUN.lost = true;
        RUN.active = false;
        RUN.shardsEarned = 0;
        RUN.roomIndex = 0;
        RUN.regionIndex = 0;

        this.time.delayedCall(1500, () => { fadeTo(this, "hub"); });
    };

    ArenaScene.prototype.showReward = function(){ this.setupDoors(); };

    ArenaScene.prototype.projectileBlocked = function(ix, iy){
        const N = this.ARENA;
        if(ix < -N || ix > N || iy < -N || iy > N) return true;
        if(this.roomObstacleCells){
            for(const o of this.roomObstacleCells){
                if(Math.hypot(ix - o.ix, iy - o.iy) < o.radius) return true;
            }
        }
        if(this.roomGates){
            for(const g of this.roomGates){
                if(!g.closed) continue;
                if(Math.hypot(ix - g.ix, iy - g.iy) < Physics.GATE_WIDTH * .5) return true;
            }
        }
        return false;
    };

        ArenaScene.prototype.spawnProjectile = function(ix, iy, dx, dy, damage, team, effect, texture){
        const p = this.projectiles.find(x => !x.active);
        if(!p) return;
        p.active = true;
        p.o.setVisible(true).setActive(true);

        /* v10.9.9: всегда явно выставляем текстуру,
           иначе переиспользуется от предыдущего снаряда. */
        if(texture && this.textures.exists(texture)){
            p.o.setTexture(texture).setScale(0.28);
        }else{
            p.o.setTexture("vfx_hit").setScale(0.28);
        }

        const s = iso(ix, iy);
        p.o.setPosition(s.x, s.y - 8);
        p.vx = dx; p.vy = dy; p.x = ix; p.y = iy;
        p.life = 1.2; p.damage = damage; p.team = team;
        p.effect = effect || null;
    };

    ArenaScene.prototype.updateProjectiles = function(dt){
        if(!this.projectiles) return;
        this.projectiles.forEach(p => {
            if(!p.active) return;
            p.life -= dt;
            p.x += p.vx * dt * PROJECTILE_SPEED;
            p.y += p.vy * dt * PROJECTILE_SPEED;

            if(this.projectileBlocked(p.x, p.y)){
                p.active = false;
                p.o.setVisible(false).setActive(false);
                return;
            }

            const s = iso(p.x, p.y);
            p.o.setPosition(s.x, s.y - 8);

            if(p.team === 0){
                const e = this.enemies.find(e =>
                    e.active && !e.dead &&
                    Math.hypot(e.ix - p.x, e.iy - p.y) < .7);
                if(e){ this.hitEnemy(e, p.damage, true); p.life = 0; }
            }else{
                if(Math.hypot(this.p.ix - p.x, this.p.iy - p.y) < .7){
                    this.damagePlayer(p.damage);
                    if(!this.p.dead && p.effect){
                        this.applyPlayerEffect(p.effect);
                    }
                    p.life = 0;
                }
            }

            if(p.life <= 0){
                p.active = false;
                p.o.setVisible(false).setActive(false);
            }
        });
    };

    ArenaScene.prototype.enemyAI = function(e, dt){
        if(!e.active || e.dead) return;
        if(!e.bodyProxy || !e.bodyProxy.body) return;

        const d = ENEMIES[e.type] || ENEMIES.grunt;
        const aiType = e.baseType || d.baseType || e.type;

        e.stun = Math.max(0, e.stun - dt);
        e.slow = Math.max(0, e.slow - dt);

        if(e.burnTime > 0){
            e.burnTime -= dt;
            e.burnTick -= dt;
            e.o.setTint(0xff7b3a);
            if(e.burnTick <= 0){
                e.burnTick = .5;
                const burnDmg = 4;
                e.hpVal -= burnDmg;
                this.damageText(e.ix, e.iy, burnDmg, false);
                this.spawnBurnSpark(e.ix, e.iy);
                AudioBus.play("burn");
                if(e.hpVal <= 0){ this.killEnemy(e); return; }
            }
        }else if(e.o.isTinted){
            if(d.tint) e.o.setTint(d.tint);
            else e.o.clearTint();
        }

        if(e.stun > 0){
            Physics.applyVelocity(e, 0, 0);
            this.positionEnemy(e);
            return;
        }

        const dd = dist(e, this.p);
        const hidden = this.p.hidden;

        if(hidden && dd > 2.5){
            Physics.applyVelocity(e, 0, 0);
            this.positionEnemy(e);
            return;
        }
        if(!hidden && dd < 7) e.wake = Math.max(0, e.wake - dt);
        if(e.wake > 0){
            Physics.applyVelocity(e, 0, 0);
            this.positionEnemy(e);
            return;
        }

        const dx = this.p.ix - e.ix;
        const dy = this.p.iy - e.iy;
        const l = Math.hypot(dx, dy) || 1;
        const slowF = e.slow > 0 ? .5 : 1;

        let vx = 0, vy = 0;

        if(aiType === "shooter"){
            if(dd > d.range){
                vx = dx / l * d.spd * slowF;
                vy = dy / l * d.spd * slowF;
            }else{
                e.atkT -= dt;
                if(e.atkT <= 0){
                    e.atkT = 1.8;
                    this.spawnProjectile(e.ix, e.iy, dx / l, dy / l,
                        d.dmg, 1, d.effect || null,
                        d.effect === "poison" ? "vfx_poison" : null);
                    AudioBus.play("shoot");
                }
            }
        }else if(aiType === "charger"){
            if(dd < 6 && dd > 1.6){
                vx = dx / l * d.spd * 1.6 * slowF;
                vy = dy / l * d.spd * 1.6 * slowF;
            }else if(dd <= 1.7){
                this.enemyMelee(e, d.dmg, d.effect);
            }
        }else if(aiType === "bomber"){
            if(dd < 2.2){
                this.enemyMelee(e, 8, d.effect);
                if(!e.dead) this.flashEnemyZone(e);
            }else{
                vx = dx / l * d.spd * slowF;
                vy = dy / l * d.spd * slowF;
            }
        }else if(aiType === "boss"){
            this.bossAI(e, dt, dd, dx / l, dy / l);
            this.positionEnemy(e);
            return;
        }else{
            if(dd > d.range){
                vx = dx / l * d.spd * slowF;
                vy = dy / l * d.spd * slowF;
            }else{
                this.enemyMelee(e, d.dmg, d.effect);
            }
        }

        Physics.applyVelocity(e, vx, vy);
        this.positionEnemy(e);
    };

    ArenaScene.prototype.enemyMelee = function(e, dmg, effect){
        e.atkT -= this.dt;
        if(e.atkT < .5 && !e.telegraph){
            e.telegraph = true;
            this.spawnTelegraph(e.ix, e.iy);
        }
        if(e.atkT <= 0){
            e.atkT = 1.1;
            e.telegraph = false;
            this.damagePlayer(dmg);
            if(!this.p.dead && effect){
                this.applyPlayerEffect(effect);
            }
        }
    };

    ArenaScene.prototype.bossAI = function(e, dt, dd, dx, dy){
        const bossData = ENEMIES[e.type] || ENEMIES.boss;
        e.atkT -= dt;

        let vx = 0, vy = 0;

        if(dd > 2.4){
            vx = dx * bossData.spd;
            vy = dy * bossData.spd;
        }else if(e.atkT <= 0){
            e.atkT = e.hpVal < (bossData.hp * 0.3) ? .65 : 1.15;
            const phase = e.hpVal < (bossData.hp * 0.3) ? 3 :
                          e.hpVal < (bossData.hp * 0.6) ? 2 : 1;
            this.spawnTelegraph(e.ix, e.iy);

            if(phase === 1){
                this.damagePlayer(Math.round(bossData.dmg * 1.0));
                if(!this.p.dead && bossData.effect){
                    this.applyPlayerEffect(bossData.effect);
                }
            }
            if(phase === 2){
                this.spawnProjectile(e.ix, e.iy, dx, dy, 18, 1,
                    bossData.effect || null,
                    bossData.effect === "poison" ? "vfx_poison" : null);
                this.spawnProjectile(e.ix, e.iy, dy, -dx, 18, 1,
                    bossData.effect || null,
                    bossData.effect === "poison" ? "vfx_poison" : null);
                this.flashEnemyZone(e);
            }
            if(phase === 3){
                for(let i = 0; i < 3; i++){
                    const a = i * 2.1;
                    this.spawnProjectile(e.ix, e.iy,
                        Math.cos(a), Math.sin(a), 20, 1,
                        bossData.effect || null,
                        bossData.effect === "poison" ? "vfx_poison" : null);
                }
                this.damagePlayer(Math.round(bossData.dmg * 1.4));
                if(!this.p.dead && bossData.effect){
                    this.applyPlayerEffect(bossData.effect);
                }
            }
        }

        Physics.applyVelocity(e, vx, vy);
    };

    /* =========================================================
       Phase 2.2 — drawArena использует REGION_TILE_MAP
       v10.9.6 — пол запекается в CanvasTexture (1 draw call)
    ========================================================= */
    ArenaScene.prototype.drawArena = function(){
        ensureRoomTextures(this);

        const regionId = (this.roomMap && this.roomMap.region)
                      || this.region || RUN.region || "forest";
        const R = REGIONS[regionId] || REGIONS.forest;
        this.region = regionId;

        const TMAP = getTileMap(regionId);

        const bgColor = this.preset.bg || R.bg || "#081016";
        this.cameras.main.setBackgroundColor(bgColor);

        const N = this.ARENA;

        const back = this.add.graphics().setDepth(-2000);
        back.fillStyle(0x02050a, 1);
        back.fillPoints([
            {x:W/2, y:H/2-(N+1)*TILE_Y},
            {x:W/2+(N+1)*TILE_X, y:H/2},
            {x:W/2, y:H/2+(N+1)*TILE_Y},
            {x:W/2-(N+1)*TILE_X, y:H/2}
        ], true);

        let floorA, floorB;
        if(this.roomMap && this.roomMap.floorA && this.textures.exists(this.roomMap.floorA)){
            floorA = this.roomMap.floorA;
        }else if(this.textures.exists(TMAP.floorA)){
            floorA = TMAP.floorA;
        }else if(this.textures.exists("tile_arena_a")){
            floorA = "tile_arena_a";
        }else{
            floorA = "tile_grass_a";
        }

        if(this.roomMap && this.roomMap.floorB && this.textures.exists(this.roomMap.floorB)){
            floorB = this.roomMap.floorB;
        }else if(this.textures.exists(TMAP.floorB)){
            floorB = TMAP.floorB;
        }else if(this.textures.exists("tile_arena_b")){
            floorB = "tile_arena_b";
        }else{
            floorB = "tile_grass_b";
        }

        if(this.nodeType === "boss" && this.textures.exists(TMAP.bossA)){
            floorA = TMAP.bossA;
            floorB = TMAP.bossB;
        }else if(this.nodeType === "jungle_danger" && this.textures.exists(TMAP.darkA)){
            floorA = TMAP.darkA;
            floorB = TMAP.darkB;
        }

        /* --- v10.9.6: запекание пола в CanvasTexture --- */
        if(BAKE_CACHE.region !== regionId){
            BAKE_CACHE.keys.forEach(k => {
                if(this.textures.exists(k)) this.textures.remove(k);
            });
            BAKE_CACHE.keys = [];
            BAKE_CACHE.region = regionId;
        }

        if(R.floorTint == null){
            const bakeKey = bakeFloorTexture(this, regionId, N, floorA, floorB);
            if(bakeKey && this.textures.exists(bakeKey)){
                const rtX = 640 - 64 * N - 32;
                const rtY = 360 - 32 * N - 16;
                this.add.image(rtX, rtY, bakeKey)
                    .setOrigin(0, 0)
                    .setDepth(-1500);
            }else{
                for(let x=-N; x<=N; x++){
                    for(let y=-N; y<=N; y++){
                        const s = iso(x,y);
                        const key = ((x+y)&1)?floorA:floorB;
                        this.add.image(s.x, s.y, key).setDepth(x+y-1200);
                    }
                }
            }
        }else{
            for(let x=-N; x<=N; x++){
                for(let y=-N; y<=N; y++){
                    const s = iso(x,y);
                    const key = ((x+y)&1)?floorA:floorB;
                    const tile = this.add.image(s.x, s.y, key).setDepth(x+y-1200);
                    tile.setTint(R.floorTint);
                }
            }
        }

        if(this.roomMap && this.roomMap.floorOverride && this.roomMap.floorOverride.length){
            this.roomMap.floorOverride.forEach(o => {
                if(!this.textures.exists(o.tile)) return;
                const s = iso(o.ix, o.iy);
                this.add.image(s.x, s.y, o.tile).setDepth(o.ix + o.iy - 1199);
            });
        }

        this.roomObstacles = [];
        this.roomObstacleCells = [];

        let obstacleList;
        if(this.roomMap && this.roomMap.obstacles && this.roomMap.obstacles.length){
            obstacleList = this.roomMap.obstacles;
        }else{
            obstacleList = buildObstacleList(this.layoutKey).map(([ix,iy,type]) => {
                const info = OBSTACLE_INFO[type] || OBSTACLE_INFO.rock;
                return { ix, iy, type, radius: info.radius };
            });
        }

        obstacleList.forEach(o => {
            const ix = o.ix, iy = o.iy, type = o.type, radius = o.radius;
            if(Math.abs(ix)>=N-1 || Math.abs(iy)>=N-1) return;
            if(isNearSpawn(this,ix,iy)) return;

            const info = OBSTACLE_INFO[type] || OBSTACLE_INFO.rock;
            const s = iso(ix,iy);
            const shadow = this.add.ellipse(s.x, s.y+3, 38, 10, 0x000000, .18)
                .setDepth(ix+iy-1);
            const obj = this.add.image(s.x, s.y-info.height*10, info.tex)
                .setDepth(ix+iy+2);

            this.roomObstacles.push({ix, iy, type, radius, object:obj, shadow});
            this.roomObstacleCells.push({ix, iy, radius});
        });

        this.roomGates = [];

        const wallsFromMap = this.roomMap && this.roomMap.walls && this.roomMap.walls.length;

        if(wallsFromMap){
            this.roomMap.walls.forEach(w => {
                const from = Math.min(w.from, w.to);
                const to = Math.max(w.from, w.to);

                for(let i = from; i <= to; i++){
                    let ix, iy;
                    if(w.side === "top"){ ix = i; iy = -N; }
                    else if(w.side === "bottom"){ ix = i; iy = N; }
                    else if(w.side === "left"){ ix = -N; iy = i; }
                    else { ix = N; iy = i; }
                    if(Math.abs(ix) === N && Math.abs(iy) === N) continue;

                    const s = iso(ix, iy);
                    const wall = this.add.image(s.x, s.y+6, "room_wall")
                        .setOrigin(.5,1).setDepth(ix+iy+100);
                    if(w.side === "left" || w.side === "bottom"){
                        wall.setTint(TMAP.wallTintLeft);
                    }else{
                        wall.setTint(TMAP.wallTintRight);
                    }
                }
            });
        }else{
            const isExit = (side, index) => {
                if(index !== 0) return false;
                return this.exitSides.includes(side);
            };
            const drawWallEdge = (side, index) => {
                let ix, iy;
                if(side === "top"){ ix = index; iy = -N; }
                else if(side === "bottom"){ ix = index; iy = N; }
                else if(side === "left"){ ix = -N; iy = index; }
                else { ix = N; iy = index; }
                if(Math.abs(ix) === N && Math.abs(iy) === N) return;
                if(isExit(side, index)) return;

                const s = iso(ix, iy);
                const wall = this.add.image(s.x, s.y+6, "room_wall")
                    .setOrigin(.5,1).setDepth(ix+iy+100);
                if(side === "left" || side === "bottom"){
                    wall.setTint(TMAP.wallTintLeft);
                }else{
                    wall.setTint(TMAP.wallTintRight);
                }
            };
            for(let i=-N; i<=N; i++){
                drawWallEdge("top", i);
                drawWallEdge("bottom", i);
                drawWallEdge("left", i);
                drawWallEdge("right", i);
            }
        }

        this.exitSides.forEach(side => {
            let ix = 0, iy = 0;
            if(side === "top") iy = -N;
            if(side === "bottom") iy = N;
            if(side === "left") ix = -N;
            if(side === "right") ix = N;

            const s = iso(ix, iy);
            const g = this.add.image(s.x, s.y-4, "room_gate")
                .setDepth(ix+iy+120).setAlpha(.92);
            // Upright sprites are never rotated on the floor plane.

            this.roomGates.push({
                side, ix, iy, o:g,
                closed: true, option: null, entered: false,
                iconBg: null, iconTxt: null, iconLabel: null
            });
        });
    };

    ArenaScene.prototype.drawDecor = function(){
        prev.drawDecor.call(this);
        if(!this.roomObstacles) return;
        const N = this.ARENA;
        const edge = this.add.graphics().setDepth(-900);
        edge.lineStyle(3, 0x000000, .24);
        edge.beginPath();
        edge.moveTo(W/2, H/2-(N+1)*TILE_Y);
        edge.lineTo(W/2+(N+1)*TILE_X, H/2);
        edge.lineTo(W/2, H/2+(N+1)*TILE_Y);
        edge.lineTo(W/2-(N+1)*TILE_X, H/2);
        edge.closePath();
        edge.strokePath();

        const regionId = this.region || "forest";
        const RD = getDecorList(regionId);
        if(!RD || !RD.list || !RD.list.length) return;

        const density = (typeof RD.density === "number") ? RD.density : 1;

        RD.list.forEach(([key, ix, iy]) => {
            if(Math.random() > density) return;
            if(!this.textures.exists(key)) return;
            if(Math.abs(ix) >= N - 1 || Math.abs(iy) >= N - 1) return;

            if(isNearSpawn(this, ix, iy)) return;

            const s = iso(ix, iy);
            const shadow = this.add.ellipse(s.x, s.y + 4, 32, 8, 0x000000, .16)
                .setDepth(ix + iy - 1);
            const img = this.add.image(s.x, s.y - 6, key)
                .setDepth(ix + iy + 2);

            if(key === "deco_reed"){
                this.tweens.add({
                    targets: img,
                    angle: { from: -1.5, to: 1.5 },
                    duration: 1600 + Math.random() * 600,
                    yoyo: true,
                    repeat: -1,
                    ease: "Sine.easeInOut"
                });
            }
        });
    };

    ArenaScene.prototype.move = function(dt){
        if(!this.p.bodyProxy || !this.p.bodyProxy.body) return;
        if(this._switching || this._modalOpen) {
            Physics.applyVelocity(this.p, 0, 0);
            return;
        }

        if(this.p.effect && this.p.effect.freeze > 0){
            Physics.applyVelocity(this.p, 0, 0);
            return;
        }

        let x = 0, y = 0;
        if(this.keys.W.isDown){ x += 1; y += 1; }
        if(this.keys.S.isDown){ x -= 1; y -= 1; }
        if(this.keys.A.isDown){ x -= 1; y += 1; }
        if(this.keys.D.isDown){ x += 1; y -= 1; }

        if(IS_TOUCH && this.touch && this.touch.vec){
            const sx = this.touch.vec.x;
            const sy = this.touch.vec.y;
            x = sx - sy;
            y = -sx - sy;
        }

        const l = Math.hypot(x, y);
        if(l){ x /= l; y /= l; }

        const speed = 3.5 * (this.p.slow > 0 ? .6 : 1) * (this.p.root > 0 ? 0 : 1);
        let dix = x * speed;
        let diy = y * speed;

        if(this.region === "ice"){
            if(!this._iceVel) this._iceVel = { x: 0, y: 0 };

            if(x === 0 && y === 0){
                this._iceVel.x *= 0.94;
                this._iceVel.y *= 0.94;
                if(Math.abs(this._iceVel.x) < 0.05) this._iceVel.x = 0;
                if(Math.abs(this._iceVel.y) < 0.05) this._iceVel.y = 0;
                dix = this._iceVel.x;
                diy = this._iceVel.y;
            }else{
                this._iceVel.x += (dix - this._iceVel.x) * 0.15;
                this._iceVel.y += (diy - this._iceVel.y) * 0.15;
                dix = this._iceVel.x;
                diy = this._iceVel.y;
            }
        }

        if((this.p.dashMoveT || 0) > 0){
            const maxT = this.p.dashMoveMax || .15;
            const k = clamp(this.p.dashMoveT / maxT, 0, 1);
            const dashSpeed = 28 * k;
            dix += (this.p.dashVx || 0) * dashSpeed;
            diy += (this.p.dashVy || 0) * dashSpeed;
            this.p.dashMoveT = Math.max(0, this.p.dashMoveT - dt);
        }

        Physics.applyVelocity(this.p, dix, diy);
    };

    ArenaScene.prototype.update = function(time, dtMs){
        const blocking=!!(this.pausePanel||this.buildPanel||this._modalOpen||this._switching);
        this.time.paused=blocking;
        if(blocking || this.p?.dead || this.trainingDone){
            if(this.physics?.world) this.physics.pause();
            return;
        }
        if((this.hitStopT||0)>0){
            this.physics.pause();
            this.hitStopT=Math.max(0,this.hitStopT-Math.min(.033,dtMs/1000));
            this.updateHUD();
            return;
        }
        this.physics.resume();
        if(this.p && this.p.bodyProxy && this.p.bodyProxy.body){
            Physics.syncFromBody(this.p, this.p.bodyProxy);
        }
        if(this.enemies){
            this.enemies.forEach(e => {
                if(e.active && !e.dead && e.bodyProxy && e.bodyProxy.body && e.bodyProxy.body.enable){
                    Physics.syncFromBody(e, e.bodyProxy);
                }
            });
        }

        const result = prev.update.call(this, time, dtMs);

        if(!this.p.dead){
            this.updatePlayerEffects(this.dt);
        }

        if(this.region === "swamp" && this.puddles && !this.p.dead){
            const inPuddle = this.puddles.some(p =>
                Math.hypot(this.p.ix - p.ix, this.p.iy - p.iy) < p.r);
            if(inPuddle) this.p.slow = Math.max(this.p.slow, 0.1);
        }

        if(this.region === "stone" && !this.roomCleared && !this.p.dead){
            this.spikeTimer = (this.spikeTimer == null ? 3 : this.spikeTimer) - this.dt;
            if(this.spikeTimer <= 0){
                this.spikeTimer = 4 + Math.random() * 2;
                this.spawnSpikeWave();
            }
        }

        if(this._roomInteractables && this._roomInteractables.length && !this.roomCleared && !this._modalOpen){
            const near = this._roomInteractables.find(o =>
                Math.hypot(o.ix - this.p.ix, o.iy - this.p.iy) < OBJ_INTERACT_DIST);
            this._roomInteractables.forEach(o => {
                if(o.ring){
                    const isNear = (o === near);
                    o.ring.setStrokeStyle(2, o.ring.strokeColor, isNear ? .95 : .3);
                }
            });
            if(this.hintT) this.hintT.setVisible(!!near);
        }

        if(this.roomCleared && this.roomOptions && this.roomOptions.length && !this._switching && !this._modalOpen){
            const nearGate = (this.roomGates || []).find(g =>
                !g.closed && g.option && !g.entered &&
                Math.hypot(g.ix - this.p.ix, g.iy - this.p.iy) < GATE_INTERACT_DIST);

            if(nearGate && this.gateHint){
                this.gateHint.setText("E — " + (nearGate.option.label || "войти"));
            }else if(this.gateHint && this.roomOptions.length > 1){
                this.gateHint.setText("Выбери дверь (E).");
            }else if(this.gateHint){
                this.gateHint.setText("Дверь открыта. Войди (E).");
            }
        }

        if(this.keys && this.keys.E && this.keys.E.isDown && !this._ePressed){
            this._ePressed = true;
            if(this._modalOpen && (!this._modalElements || this._modalElements.length === 0)){
                this._modalOpen = false;
            }
            if(this.roomCleared || (this.roomOptions && this.roomOptions.length)){
                this.tryEnterGate();
            }else if(this._roomInteractables && this._roomInteractables.length){
                this.tryInteract();
            }
        }
        if(this.keys && this.keys.E && !this.keys.E.isDown){
            this._ePressed = false;
        }

        return result;
    };

    ArenaScene.prototype.spawnSpikeWave = function(){
        const N = this.ARENA;
        const spikes = [];

        for(let i = 0; i < 3; i++){
            const ix = (Math.random() - 0.5) * 2 * (N - 2);
            const iy = (Math.random() - 0.5) * 2 * (N - 2);
            if((this.roomObstacles||[]).some(o=>Math.hypot(o.ix-ix,o.iy-iy)<(o.radius||.5)+1.2))continue;
            spikes.push({ ix, iy });
        }

        spikes.forEach(({ ix, iy }) => {
            const t = this.telegraphs.find(x => !x.active);
            if(t){
                t.active = true;
                t.life = 0.6;
                t.maxLife = 0.6;
                t.owner=null;
                t.targetWidth=1.2*2*Math.SQRT2*TILE_X*128/112;
                t.targetHeight=1.2*2*Math.SQRT2*TILE_Y*128/112;
                const s = iso(ix, iy);
                t.o.setPosition(s.x, s.y).setTintFill(0xf77c65).setAlpha(.95)
                    .setVisible(true).setActive(true);
            }
        });

        this.time.delayedCall(600, () => {
            if(!this.scene || !this.scene.isActive("arena")) return;
            if(this.p.dead || this.roomCleared) return;

            spikes.forEach(({ ix, iy }) => {
                if(Math.hypot(this.p.ix - ix, this.p.iy - iy) < 1.2){
                    this.damagePlayer(12);
                }
                this.spawnHitFlash(ix, iy);
            });
            AudioBus.play("hit");
        });
    };

    console.log("[Triglav v10.9.6] roomManager.js — floor baked via CanvasTexture");
})();
