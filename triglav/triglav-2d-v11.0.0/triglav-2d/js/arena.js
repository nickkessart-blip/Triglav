/* =========================================================
ТРИГЛАВ v10.9.2 — arena.js
Hades-flow, HUD-сетка сверху, регионы, ContentLoader-совместимость.
Оптимизация: HUD-кэш, depth-кэш, уменьшенные пулы.
========================================================= */

console.log("[Triglav v10.9.2] arena.js — loading");

window.ArenaScene = class ArenaScene extends Phaser.Scene{
    constructor(){ super("arena"); }

    init(d){
        this.heroId   = d.heroId || "warrior";
        this.mode     = d.mode || "run";
        this.nodeType = d.nodeType || "training";
        this.isTutorial = this.mode === "training";
        this.preset = ARENA_PRESETS[this.nodeType] || ARENA_PRESETS.training;
        this.ARENA = this.preset.size;
        this.region = (window.RUN && RUN.region) || "forest";
    }

    getAspectTint(){
        return null; // Aspects were cancelled in DESIGN_DOC v10.9.12.
        /* Legacy save IDs remain readable, but no longer alter the hero.
        const id = RUN.aspectId;
        if(!id) return null;
        if(id === "warrior_perun")   return 0x8fd3ff;
        if(id === "assassin_shadow") return 0xd18bff;
        if(id === "archer_storm")    return 0xa0ffc0;
        if(id === "support_bone")    return 0xdddddd;
        if(id === "mage_swarm")      return 0xc8f0ff;
        return null;
        */
    }

    create(){
        this.pausePanel = null;
        this.buildPanel = null;
        this.trainingDone = false;
        this.hitStopT = 0;
        this._fading = false;
        this.time.paused = false;
        this.physics.resume();
        if(!window.VFX){
            console.error("[Triglav] VFX module missing");
            return;
        }

        VFX.ensureTextures(this);
        this.hero = HEROES[this.heroId];

        if(!this.region){
            this.region = (window.RUN && RUN.region) || "forest";
        }

        this.makePools();
        this.drawArena();
        this.drawDecor();

        const h = this.hero;
        const p = this.p = this.player = {
            ix:0, iy:0, faceAngle:0,
            hp:120, maxHp:120, energy:50,
            combo:0, comboT:0, atkT:0, dashT:0,
            shield:0, invuln:0, slow:0, root:0,
            hidden:false, hiddenTime:0,
            fireDash:false, burn:false,
            comboBonus:0, killHeal:0, energyMult:1, lifesteal:0,
            armor:0, hitShield:0, dashShield:0, dashCdBase:.8,
            range:h.range, damage:h.damage,
            atkCd:h.atkCd, comboLen:h.comboLen,
            bodyR:h.bodyR, timeSinceAttack:99, dead:false,
            skillT:0, qT:0, ultT:0, defenseT:0, smokeT:0, reflectT:0,
            regenT:0, healMult:1, bushAttackReady:false,
            _lastDSum: -9999,
            _lastShadowDSum: -9999
        };

        if(this.mode === "run"){
            p.maxHp += RUN.hpBonus;
            p.energy = Math.min(100, 50 + META.buildings.shrine * 10);

            RUN.blessings.forEach(id => {
                const b = BLESSINGS.find(x => x.id === id);
                if(b) b.apply(p);
            });
            RUN.items.forEach(id => {
                const it = SHOP.find(x => x.id === id);
                if(it) it.apply(p);
            });

            const c = META.camps;
            p.skillMult=c.hunters>=2?1.1:1;
            let dmgMul = 1;
            if(c.hunters >= 1) dmgMul += .05;
            if(c.hunters >= 4) dmgMul += .05;
            p.damage = Math.round(p.damage * dmgMul);
            if(c.alchemists >= 1) p.maxHp += 10;
            if(c.alchemists >= 4) p.maxHp += 20;
            if(c.alchemists >= 2) p.healMult = 1.15;
            p.hp = clamp(p.hp, 1, p.maxHp);

            if(RUN.playerState){
                Object.assign(p,RUN.playerState);
                p.hp=clamp(p.hp,1,p.maxHp);
            } else p.hp=p.maxHp;
        }

        this.createPlayerVisual();
        this.createTowers();
        this.createBushes();
        this.spawnNode();
        this.setupInput();
        this.makeHUD();

                const arenaTrack = this.nodeType === "boss"
            ? "boss"
            : ("arena_" + (this.region || "forest"));
        if(window.AudioBus && AudioBus.ctx){
            AudioBus.playTrack(arenaTrack);
        }
        this.input.once("pointerdown", () => {
            if(window.AudioBus){
                AudioBus.init();
                AudioBus.playTrack(arenaTrack);
            }
        });

        this.setupCombatCamera();
    }

    setupCombatCamera(){
        if(!this.p || !this.p.o) return;
        const cam = this.cameras.main;
        cam.setRoundPixels(true);
        cam.setLerp(.10,.10);
        cam.startFollow(this.p.o,true,.10,.10);
        cam.setFollowOffset(0,0);
        this.camLookX = 0;
        this.camLookY = 0;
    }

    updateCombatCamera(){
        if(!this.p || IS_TOUCH) return;
        const cam = this.cameras.main;
        const nx = clamp((this.mouse.x-W/2)/(W/2),-1,1);
        const ny = clamp((this.mouse.y-H/2)/(H/2),-1,1);
        const tx = -nx*210;
        const ty = -ny*115;
        const k = Math.min(1,this.dt*8);
        this.camLookX += (tx-this.camLookX)*k;
        this.camLookY += (ty-this.camLookY)*k;
        cam.setFollowOffset(Math.round(this.camLookX),Math.round(this.camLookY));
    }

    makePools(){
        this.projectiles = [];
        for(let i = 0; i < 24; i++){
            const o = this.add.image(0, 0, "vfx_hit")
                .setScale(0.28)
                .setVisible(false).setActive(false).setDepth(2000);
            this.projectiles.push({ o, active:false, x:0, y:0, vx:0, vy:0, life:0, damage:0, team:0, effect:null });
        }
        this.zones = [];
        for(let i = 0; i < 12; i++){
            const o = this.add.circle(0, 0, 40, 0xff4422, .18)
                .setVisible(false).setActive(false).setDepth(1980);
            this.zones.push({ o, active:false, life:0, team:0, damage:0, tick:0, ix:0, iy:0, r:2, follow:false });
        }

        this.telegraphs = [];
        for(let i = 0; i < 16; i++){
            const o = this.add.image(0, 0, "vfx_telegraph")
                .setVisible(false).setActive(false).setDepth(1950);
            this.telegraphs.push({ o, active:false, life:0, maxLife:.5 });
        }

        this.dmgTexts = [];
        for(let i = 0; i < 16; i++){
            const o = this.add.text(0, 0, "", {
                fontSize:15, color:"#fff", stroke:"#000", strokeThickness:3
            }).setOrigin(.5).setVisible(false).setDepth(2200);
            this.dmgTexts.push({ o, active:false, life:0 });
        }

        this.hitFlashes = [];
        for(let i = 0; i < 12; i++){
            const o = this.add.image(0, 0, "vfx_hit")
                .setVisible(false).setActive(false).setDepth(2050);
            this.hitFlashes.push({ o, active:false, life:0 });
        }

        this.slashes = [];
        for(let i = 0; i < 8; i++){
            const o = this.add.image(0, 0, "vfx_slash")
                .setVisible(false).setActive(false).setDepth(2100);
            this.slashes.push({ o, active:false, life:0 });
        }

        this.arcs = [];
        for(let i = 0; i < 6; i++){
            const o = this.add.image(0, 0, "vfx_arc")
                .setVisible(false).setActive(false).setDepth(2055);
            this.arcs.push({ o, active:false, life:0, maxLife:.4 });
        }

        this.burnSparks = [];
        for(let i = 0; i < 12; i++){
            const o = this.add.image(0, 0, "vfx_burn_spark")
                .setVisible(false).setActive(false).setDepth(2100);
            this.burnSparks.push({ o, active:false, life:0, vy:0 });
        }

        this.critFlashes = [];
        for(let i = 0; i < 8; i++){
            const o = this.add.image(0, 0, "vfx_crit")
                .setVisible(false).setActive(false).setDepth(2060);
            this.critFlashes.push({ o, active:false, life:0, maxLife:.32 });
        }

        this.enemies = [];
        for(let i = 0; i < 14; i++){
            const o = this.add.sprite(0, 0, "enemy_grunt")
                .setVisible(false).setActive(false);
            const hpBg = this.add.rectangle(0, 0, 34, 6, 0x000000, .75)
                .setOrigin(0, .5).setVisible(false).setDepth(2050);
            const hp = this.add.rectangle(0, 0, 32, 4, 0x7dff9a)
                .setOrigin(0, .5).setVisible(false).setDepth(2051);
            const shBg = this.add.rectangle(0, 0, 34, 5, 0x000000, .75)
                .setOrigin(0, .5).setVisible(false).setDepth(2050);
            const sh = this.add.rectangle(0, 0, 32, 4, 0x63e6ff)
                .setOrigin(0, .5).setVisible(false).setDepth(2051);

            this.enemies.push({
                o, hp, hpBg, sh, shBg,
                active:false, type:"grunt",
                ix:0, iy:0, hpVal:0, maxHp:0, shield:0,
                atkT:0, wake:0, stun:0, slow:0, root:0,
                telegraph:false, dead:false,
                burnTime:0, burnTick:0,
                _lastDSum: -9999
            });
        }

        this.stunIcons = [];
        for(let i = 0; i < 14; i++){
            const o = this.add.image(0, 0, "vfx_stun_icon")
                .setVisible(false).setActive(false).setDepth(2150);
            this.stunIcons.push({ o });
        }

        VFX.createEnemyShadows(this);
        VFX.createDashTrails(this);
    }

    drawArena(){
        const regionId = (this.roomMap && this.roomMap.region)
                      || this.region || RUN.region || "forest";
        const R = REGIONS[regionId] || REGIONS.forest;
        this.region = regionId;

        const bgColor = this.preset.bg || R.bg || "#081016";
        this.cameras.main.setBackgroundColor(bgColor);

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
                const tile = this.add.image(s.x, s.y, key).setDepth(x+y-100);
                if(R.floorTint != null) tile.setTint(R.floorTint);
            }
        }

        const walls = new Set();
        for(let y=-N; y<=N; y++){ walls.add(`${-N}:${y}`); walls.add(`${N}:${y}`); }
        for(let x=-N; x<=N; x++){ walls.add(`${x}:${-N}`); walls.add(`${x}:${N}`); }

        walls.forEach(k => {
            const [xs,ys] = k.split(":");
            const x = Number(xs);
            const y = Number(ys);
            const s = iso(x,y);
            const wall = this.add.image(s.x, s.y + 14, "arena_wall")
                .setOrigin(.5,1).setDepth(x+y+20);
            if(R.wallTint != null){
                wall.setTint(R.wallTint);
            }else{
                if(x === -N || y === N) wall.setTint(0x8a8f9c);
                else wall.setTint(0x6f7480);
            }
        });

        [
            [W/2,24,W,48,.16], [W/2,H-24,W,48,.16],
            [24,H/2,48,H,.12], [W-24,H/2,48,H,.12]
        ].forEach(([x,y,w,h,a]) => {
            this.add.rectangle(x,y,w,h,0x000000,a)
                .setScrollFactor(0).setDepth(2300);
        });
    }

    drawDecor(){
        const nodes = [];
        const d = this.preset.decor;

        if(d === "forest"){
            nodes.push(["deco_tree", -7, -7], ["deco_tree2", -5, -8], ["deco_tree", -8, -5]);
            nodes.push(["deco_tree", 6, -6], ["deco_tree2", 8, -4], ["deco_tree", -3, -7]);
            nodes.push(["deco_tree", 4, 7], ["deco_tree2", 7, 4]);
            nodes.push(["deco_campfire", 0, 0]);
        }else if(d === "forest_dense"){
            nodes.push(["deco_tree", -8, -8], ["deco_tree2", -6, -9], ["deco_tree", -9, -6]);
            nodes.push(["deco_tree", -7, -7], ["deco_tree2", -5, -8]);
            nodes.push(["deco_tree", 7, -7], ["deco_tree2", 9, -5], ["deco_tree", -3, -8]);
            nodes.push(["deco_tree", 5, 8], ["deco_tree2", 8, 5], ["deco_tree", -8, 3]);
            nodes.push(["deco_tree", 6, 6], ["deco_tree2", -6, 6], ["deco_tree", 6, -6]);
            nodes.push(["deco_campfire", 0, 0], ["deco_rock", -4, 3], ["deco_rock", 4, -4]);
        }else if(d === "lane"){
            nodes.push(["deco_rock", -8, -6], ["deco_rock", -8, -4], ["deco_rock", -8, -2]);
            nodes.push(["deco_rock", 8, 6], ["deco_rock", 8, 4], ["deco_rock", 8, 2]);
            nodes.push(["deco_rock", -6, -8], ["deco_rock", 6, 8]);
        }else if(d === "boss"){
            nodes.push(["deco_rock", -7, -7], ["deco_rock", 7, 7]);
            nodes.push(["deco_tree", -7, -5], ["deco_tree", -8, -2], ["deco_tree", -5, -7]);
            nodes.push(["deco_campfire", 5, 5]);
        }

        nodes.forEach(([key, ix, iy]) => {
            const s = iso(ix, iy);
            this.add.image(s.x, s.y, key).setDepth(ix + iy);
        });

        const lights = [];
        if(this.nodeType === "training") lights.push([0,0]);
        if(this.nodeType === "boss") lights.push([5,5]);
        if(this.nodeType === "jungle_danger") lights.push([-4,3],[4,-4]);

        lights.forEach(([ix,iy]) => {
            const s = iso(ix,iy);
            this.add.circle(s.x,s.y+8,42,0xff9a4d,.045)
                .setBlendMode(Phaser.BlendModes.ADD).setDepth(ix+iy-2);
            this.add.circle(s.x,s.y+8,20,0xffd98d,.06)
                .setBlendMode(Phaser.BlendModes.ADD).setDepth(ix+iy-1);
        });
    }

    createPlayerVisual(){
        const s = iso(0, 0);
        const heroBaseKey = "hero_" + this.heroId;

        this.p.radiusRing = this.add.circle(s.x, s.y, this.p.range * 22,
            0xffd98d, 0).setStrokeStyle(2, 0xffd98d, .18).setDepth(1);
        this.p.shieldAura = this.add.image(s.x, s.y - 8, "vfx_shield_aura")
            .setScale(1.1).setVisible(false).setDepth(this.p.ix + this.p.iy + 1);

        let spriteObj = null;
        if(window.ContentLoader && typeof ContentLoader.makeCharacterSprite === "function"){
            spriteObj = ContentLoader.makeCharacterSprite(this, s.x, s.y - 8, heroBaseKey, "idle");
        }
        if(!spriteObj){
            spriteObj = this.add.image(s.x, s.y - 8, heroBaseKey);
        }
        this.p.o = spriteObj;
        this.p.o.setScale(this.p.bodyR).setDepth(this.p.ix + this.p.iy + 2);
        this.p.animBase = heroBaseKey;
        this.p.hasAnim = !!spriteObj.__hasAnim;

        const tint = this.getAspectTint();
        this._aspectTint = tint;
        if(tint && !this.p.hasAnim) this.p.o.setTint(tint);

        this.p.face = this.add.image(s.x, s.y - 8, "vfx_face_arrow")
            .setDepth(this.p.ix + this.p.iy + 3).setAlpha(.9);
        this.p.shBg = this.add.rectangle(s.x, s.y - 44, 50, 6, 0x000000, .75)
            .setOrigin(.5).setDepth(this.p.ix + this.p.iy + 4).setVisible(false);
        this.p.shFill = this.add.rectangle(s.x, s.y - 44, 48, 5, 0x63e6ff)
            .setOrigin(.5).setDepth(this.p.ix + this.p.iy + 5).setVisible(false);

        VFX.createPlayerShadow(this);
    }

    createTowers(){
        this.towers = [];
        (this.preset.towers || []).forEach(t => {
            const tw = { team:t.team, ix:t.ix, iy:t.iy, cd:0 };
            const s = iso(tw.ix, tw.iy);
            tw.o = this.add.image(s.x, s.y - 30, "bld_tower")
                .setTint(tw.team === 0 ? 0x3f9cff : 0xff5555)
                .setDepth(tw.ix + tw.iy + 1);
            tw.g = this.add.graphics().setDepth(2100);
            this.towers.push(tw);
        });
    }

    createBushes(){
        this.bushes = [];
        (this.preset.bushes || []).forEach(b => {
            this.bushes.push({ ix:b.ix, iy:b.iy });
            const s = iso(b.ix, b.iy);
            this.add.image(s.x, s.y, "deco_bush").setDepth(b.ix + b.iy + 2);
        });
    }

    spawnNode(){
        this.kills = 0;
        this.nodeComplete = false;
        this.boss = null;

        this.enemies.forEach(e => this.deactivateEnemy(e));

        if(window.WaveManager){
            WaveManager.init(this);
            WaveManager.startFirstWave(this);
        }else{
            const list = this.preset.enemies || [];
            list.forEach(([type, ix, iy]) => {
                const e = this.spawnEnemy(type, ix, iy);
                if(type === "boss") this.boss = e;
            });
        }
    }

    spawnEnemy(type, ix, iy){
        let realType = type;
        if(type === "boss" && window.BOSS_BY_REGION){
            realType = BOSS_BY_REGION[RUN.regionIndex | 0] || "boss_forest";
        }

        const e = this.enemies.find(x => !x.active);
        if(!e) return null;

        const d = ENEMIES[realType] || ENEMIES.boss;

        e.active = true;
        e.dead = false;
        e.type = realType;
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
        e._lastDSum = -9999;

        const spriteKey = realType.startsWith("boss") ? "enemy_boss" : ("enemy_" + realType);
        e.o.setTexture(spriteKey).setVisible(true).setActive(true).clearTint();
        if(realType.startsWith("boss") && d.tint){
            e.o.setTint(d.tint);
        }
        e.hp.setVisible(true);
        e.hpBg.setVisible(true);

        this.positionEnemy(e);
        return e;
    }

    deactivateEnemy(e){
        e.active = false;
        e.dead = true;
        e.o.setVisible(false).setActive(false).clearTint();
        e.hp.setVisible(false);
        e.hpBg.setVisible(false);
        e.sh.setVisible(false);
        e.shBg.setVisible(false);
        VFX.updateEnemyShadow(this, e);
    }

    positionEnemy(e){
        const s = iso(e.ix, e.iy);
        const dsum = e.ix + e.iy;

        e.o.setPosition(s.x, s.y - 8);

        if(e._lastDSum !== dsum){
            e._lastDSum = dsum;
            e.o.setDepth(dsum + 2);
        }

        const y = s.y - 38;
        e.hpBg.setPosition(s.x - 17, y);
        e.hp.setPosition(s.x - 16, y);

        const hpW = Math.max(0, 32 * clamp(e.hpVal / e.maxHp, 0, 1));
        if(Math.abs(e.hp.width - hpW) > 0.5){
            e.hp.setSize(hpW, 4);
        }

        if(e.shield > 0){
            e.shBg.setPosition(s.x - 17, y - 6).setVisible(true);
            e.sh.setPosition(s.x - 16, y - 6).setVisible(true);
            const shW = Math.max(0, 32 * clamp(e.shield / 40, 0, 1));
            if(Math.abs(e.sh.width - shW) > 0.5){
                e.sh.setSize(shW, 4);
            }
        }else{
            e.sh.setVisible(false);
            e.shBg.setVisible(false);
        }

        VFX.updateEnemyShadow(this, e);
    }

    setupInput(){
        this.keys = this.input.keyboard.addKeys("W,A,S,D,Q,R,SPACE,TAB");
        this.mouse = { x:W/2 + 80, y:H/2 };

        this.input.on("pointermove", p => { this.mouse = { x:p.x, y:p.y }; });
        this.input.on("pointerdown", p => {
            if(IS_TOUCH && p.wasTouch) return;
            if(p.leftButtonDown())  this.attack();
            if(p.rightButtonDown()) this.skill();
        });

        this.input.keyboard.on("keydown-TAB", e => { e.preventDefault(); this.toggleBuild(); });
        this.input.keyboard.on("keydown-Q", () => this.abilityQ());
        this.input.keyboard.on("keydown-R", () => this.ultimate());
        this.input.keyboard.on("keydown-SPACE", () => this.dash());
        this.input.keyboard.on("keydown-ESC", () => this.togglePause());

        this.input.mouse.disableContextMenu();

        if(IS_TOUCH) this.makeTouchControls();
    }

    makeTouchControls(){
        this.touch = { move:null, vec:null };

        this.tBase = this.add.circle(120, H - 210, 58, 0x000000, .28)
            .setStrokeStyle(2, 0xffffff, .25).setScrollFactor(0).setDepth(1910);
        this.tKnob = this.add.circle(120, H - 210, 27, 0xffffff, .35)
            .setScrollFactor(0).setDepth(1911);

        this.tBase.setInteractive();
        this.tBase.on("pointerdown", p => {
            this.touch.move = { id:p.id, x:p.x, y:p.y };
        });

        this.input.on("pointermove", p => {
            if(this.touch.move && p.id === this.touch.move.id){
                let dx = p.x - this.touch.move.x;
                let dy = p.y - this.touch.move.y;
                let l = Math.hypot(dx, dy) || 1;
                if(l > 58){ dx = dx / l * 58; dy = dy / l * 58; }
                this.touch.vec = { x:dx / 58, y:dy / 58 };
                this.tKnob.setPosition(this.touch.move.x + dx, this.touch.move.y + dy);
            }
        });

        this.input.on("pointerup", p => {
            if(this.touch.move && p.id === this.touch.move.id){
                this.touch.move = null;
                this.touch.vec = null;
                this.tKnob.setPosition(120, H - 210);
            }
        });

        const buttons = [
            ["ЛКМ", W - 80, H - 190, 40, () => this.attack()],
            ["ПКМ", W - 175, H - 210, 31, () => this.skill()],
            ["Q",   W - 90, H - 295, 31, () => this.abilityQ()],
            ["R",   W - 180, H - 300, 31, () => this.ultimate()],
            ["D",   W - 275, H - 220, 31, () => this.dash()],
            ["E", W/2, H-98, 29, () => this.roomCleared ? this.tryEnterGate() : this.tryInteract()],
            ["Ⅱ", W-42, 91, 22, () => this.togglePause()],
            ["Tab", W-106, 91, 22, () => this.toggleBuild()]
        ];

        buttons.forEach(a => {
            const r = a[3];
            const b = this.add.circle(a[1], a[2], r, 0x101827, .72)
                .setStrokeStyle(2, 0xd9a441)
                .setScrollFactor(0).setDepth(3200).setInteractive();
            this.add.text(a[1], a[2], a[0], {
                fontSize:Math.max(13, r * .45), color:"#ffd98d"
            }).setOrigin(.5).setScrollFactor(0).setDepth(3201);
            b.on("pointerdown", () => a[4]());
        });
    }

    computeFaceAngle(){
        const wm = this.cameras.main.getWorldPoint(this.mouse.x, this.mouse.y);
        const ps = iso(this.p.ix, this.p.iy);
        return Math.atan2(wm.y - (ps.y - 8), wm.x - ps.x);
    }

    computeAimVector(){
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
    }

    move(dt){
        let x = 0, y = 0;
        if(this.keys.W.isDown){ x += 1; y += 1; }
        if(this.keys.S.isDown){ x -= 1; y -= 1; }
        if(this.keys.A.isDown){ x -= 1; y += 1; }
        if(this.keys.D.isDown){ x += 1; y -= 1; }

        if(IS_TOUCH && this.touch?.vec){
            const sx = this.touch.vec.x;
            const sy = this.touch.vec.y;
            x = sx + sy;
            y = sy - sx;
        }

        const l = Math.hypot(x, y);
        if(l){ x /= l; y /= l; }

        const speed = 3.5 * (this.p.slow > 0 ? .6 : 1) * (this.p.root > 0 ? 0 : 1);
        const N = this.ARENA;

        this.p.ix = clamp(this.p.ix + x * speed * dt, -N + .6, N - .6);
        this.p.iy = clamp(this.p.iy + y * speed * dt, -N + .6, N - .6);
    }

    attack(){
        if(!this.canAct() || this.p.atkT > 0) return;
        this.p.smokeT = 0;
        this.p.atkT = this.p.atkCd;
        this.p.combo = this.p.combo >= this.p.comboLen ? 1 : this.p.combo + 1;
        this.p.comboT = .75;
        this.p.timeSinceAttack = 0;
        this.doMelee();
        this.spawnSlash();
        AudioBus.play("swing");
    }

    spawnSlash(){
        const s=this.slashes.find(x=>!x.active);
        if(!s) return;
        const p=iso(this.p.ix,this.p.iy);
        const ang=this.p.attackAngle ?? this.p.faceAngle;
        s.active=true; s.life=.16;
        s.o.setPosition(p.x+Math.cos(ang)*38, p.y-8+Math.sin(ang)*20)
            .setRotation(ang).setScale(1).setAlpha(1)
            .setVisible(true).setActive(true);
    }

    doMelee(){
        this.p.attackAngle=this.p.faceAngle;
        const targets=this.enemies.filter(e =>
            e.active && !e.dead && dist(e,this.p)<=this.p.range);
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
            const soft=targets.filter(e=>e._aimDot>.05).sort((a,b)=>{
                if(b._aimDot!==a._aimDot) return b._aimDot-a._aimDot;
                return a._aimDist-b._aimDist;
            });
            if(soft.length===1){ target=soft[0]; autoTurn=true; }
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
        if(this.p.combo===this.p.comboLen) damage*=1+(this.p.comboBonus||0);
        if(this.p.bushCrit && this.p.hidden && this.p.bushAttackReady){
            damage*=2;
            this.p.bushAttackReady=false;
        }

        const heavy = (this.p.combo === this.p.comboLen);
        this.hitEnemy(target, damage, heavy);
        this.p.energy=clamp(this.p.energy+8*(this.p.energyMult||1),0,100);
    }

    skill(){
        if(!this.canAct() || this.p.skillT > 0) return;
        if(this.p.energy < 25){ uiTone(false); return; }
        this.p.skillT = 3;
        this.p.timeSinceAttack = 0;
        this.p.smokeT = 0;
        this.p.energy -= 25;

        if(this.heroId === "assassin"){
            const ang = this.p.faceAngle;
            const tx = this.p.ix + Math.cos(ang) * 1.5;
            const ty = this.p.iy + Math.sin(ang) * 1.5;
            const target = this.enemies.filter(e => e.active && !e.dead)
                .find(e => Math.hypot(e.ix - tx, e.iy - ty) < 2.2);
            this.spawnArc(this.p.ix, this.p.iy, this.hero.color);
            if(target){
                for(let i = 0; i < 3; i++){
                    this.time.delayedCall(i * 90, () => {
                        if(target.active && !target.dead){
                            this.hitEnemy(target, this.p.damage * .6 * (this.p.skillMult||1), true, true);
                        }
                    });
                }
            }
        }else{
            this.flashZone(this.p.ix, this.p.iy, 1.8, 0x7dd3fc, .25, true);
            this.spawnArc(this.p.ix, this.p.iy, 0x7dd3fc);
            this.enemies.forEach(e => {
                if(e.active && !e.dead && dist(e, this.p) < 2.8){
                    this.hitEnemy(e, this.p.damage * 1.15 * (this.p.skillMult||1), true, true);
                }
            });
        }
        AudioBus.play("hitHeavy");
    }

    spawnArc(ix, iy, color){
        const a = this.arcs.find(x => !x.active);
        if(!a) return;
        a.active = true;
        a.life = a.maxLife;
        const s = iso(ix, iy);
        a.o.setPosition(s.x, s.y - 8).setTint(color)
            .setScale(.4).setAlpha(1).setVisible(true).setActive(true);
    }

    abilityQ(){
        if(this.p.energy < 35){ uiTone(false); return; }
        this.p.energy -= 35;

        if(this.heroId === "assassin"){
            const ang = this.p.faceAngle;
            let target = null, bestD = 7;
            this.enemies.forEach(e => {
                if(!e.active || e.dead) return;
                const dx = e.ix - this.p.ix;
                const dy = e.iy - this.p.iy;
                const d = Math.hypot(dx, dy);
                if(d > bestD) return;
                const dot = (dx * Math.cos(ang) + dy * Math.sin(ang)) / d;
                if(dot > 0.55){ target = e; bestD = d; }
            });
            if(target){
                this.hitEnemy(target, this.p.damage * 2.5, true, true);
                target.slow = 2.5;
                this.spawnArc(target.ix, target.iy, 0xb05cff);
            }else{
                this.flashZone(this.p.ix, this.p.iy, 1.5, 0xb05cff, .3);
            }
            AudioBus.play("hitHeavy");
        }else{
            const ang = this.p.faceAngle;
            for(let i = -1; i <= 1; i++){
                const a = ang + i * .35;
                this.spawnProjectile(this.p.ix, this.p.iy,
                    Math.cos(a), Math.sin(a), this.p.damage * 1.5, 0);
            }
        }
    }

    ultimate(){
        if(!this.canAct() || this.p.ultT > 0) return;
        if(this.p.energy < 60){ uiTone(false); return; }
        this.p.ultT = 12;
        this.p.smokeT = 0;
        this.p.timeSinceAttack = 0;
        this.p.energy -= 60;
        const col = this.heroId === "assassin" ? 0xb05cff : 0x9b5de5;
        this.flashZone(this.p.ix, this.p.iy, 3.2, col, .5);
        this.spawnArc(this.p.ix, this.p.iy, col);
        this.enemies.forEach(e => {
            if(e.active && !e.dead && dist(e, this.p) < 3.2){
                this.hitEnemy(e, this.p.damage * 2 * (this.p.skillMult||1), true, true);
                e.stun = 1.2;
            }
        });
        AudioBus.play("thunder");
    }

    dash(){
        if(!this.canAct() || this.p.dashT>0) return;
        this.p.dashT=this.p.dashCdBase;

        let x=0,y=0;
        if(this.keys.W.isDown){x+=1;y+=1;}
        if(this.keys.S.isDown){x-=1;y-=1;}
        if(this.keys.A.isDown){x-=1;y+=1;}
        if(this.keys.D.isDown){x+=1;y-=1;}

        if(!x && !y){
            const aim=this.computeAimVector();
            x=aim.x; y=aim.y;
        }

        const l=Math.hypot(x,y)||1;
        x/=l;y/=l;

        this.p.dashMoveT=.15;
        this.p.dashMoveMax=.15;
        this.p.dashVx=x;
        this.p.dashVy=y;
        this.p.invuln=.25;

        VFX.spawnDashTrail(this);
        this.time.delayedCall(55,()=>{
            if(this.scene.isActive("arena")) VFX.spawnDashTrail(this);
        });

        if(this.p.dashShield) this.p.shield=Math.max(this.p.shield,this.p.dashShield);
        if(this.p.fireDash) this.flashZone(this.p.ix,this.p.iy,1.5,0xff5b2e,2.5);

        AudioBus.play("dash");
    }

    spawnProjectile(ix, iy, dx, dy, damage, team){
        const p = this.projectiles.find(x => !x.active);
        if(!p) return;
        p.active = true;
        p.o.setVisible(true).setActive(true);
        const s = iso(ix, iy);
        p.o.setPosition(s.x, s.y - 8);
        p.vx = dx; p.vy = dy; p.x = ix; p.y = iy;
        p.life = 1.2; p.damage = damage; p.team = team;
    }

    flashZone(ix, iy, r, color, life, follow = false){
        const z = this.zones.find(x => !x.active);
        if(!z) return;
        z.active = true;
        z.o.setVisible(true).setActive(true).setFillStyle(color, .18).setRadius(r * 20);
        const s = iso(ix, iy);
        z.o.setPosition(s.x, s.y);
        z.life = life; z.team = 0;
        z.damage = this.p.damage * .35;
        z.tick = .25; z.ix = ix; z.iy = iy; z.r = r; z.follow = follow;
    }

    flashEnemyZone(e){
        const z = this.zones.find(x => !x.active);
        if(!z) return;
        z.active = true;
        z.o.setVisible(true).setActive(true).setFillStyle(0xff3b30, .28).setRadius(28);
        z.life = .9; z.team = 1; z.damage = 5; z.tick = .4;
        z.ix = e.ix; z.iy = e.iy; z.r = 1.3; z.follow = false;
        const s = iso(e.ix, e.iy);
        z.o.setPosition(s.x, s.y);
    }

    spawnTelegraph(ix, iy){
        const t = this.telegraphs.find(x => !x.active);
        if(!t) return;
        t.active = true;
        t.life = t.maxLife;
        const s = iso(ix, iy);
        t.o.setPosition(s.x, s.y - 8).setScale(.7).setAlpha(.95)
            .setVisible(true).setActive(true);
    }

    spawnCritFlash(ix, iy){
        const h = this.critFlashes.find(x => !x.active);
        if(!h) return;
        h.active = true;
        h.life = h.maxLife;
        const s = iso(ix, iy);
        h.o.setPosition(s.x, s.y - 8).setScale(.7).setAlpha(1)
            .setVisible(true).setActive(true);
    }

    hitEnemy(e, dmg, heavy = false, stun = false){
        if(!e.active || e.dead) return;
        if(heavy) this.hitStopT = Math.max(this.hitStopT || 0, .05);

        let critChance = heavy ? 0.2 : 0;
        if(META.buildings.forge >= 1 && heavy) critChance += 0.15;
        if(META.camps.hunters >= 3) critChance += 0.03;
        if(META.camps.hunters >= 5) critChance += 0.10;

        const crit = Math.random() < critChance;
        if(crit) dmg *= META.buildings.forge >= 2 ? 2 : 1.5;

        const wasBurning = e.burnTime > 0;
        e.hpVal -= dmg;
        e.stun = stun ? 1 : Math.max(e.stun, .15);

        if(this.p.lifesteal > 0){
            this.p.hp = clamp(this.p.hp + dmg * this.p.lifesteal * (this.p.healMult || 1), 0, this.p.maxHp);
        }
        if(this.p.storm && wasBurning){
            this.p.energy = clamp(this.p.energy + 6, 0, 100);
        }

        if(crit){
            this.spawnCritFlash(e.ix, e.iy);
            this.spawnHitFlash(e.ix, e.iy);
            if(SETTINGS.shake && heavy) this.cameras.main.shake(140, 0.0035);
            AudioBus.play("crit");
        }else{
            this.spawnHitFlash(e.ix, e.iy);
            if(SETTINGS.shake && heavy) this.cameras.main.shake(120, 0.003);
        }

        this.damageText(e.ix, e.iy, Math.round(dmg), crit);

        const shouldBurn = this.p.burn || (crit && META.buildings.forge >= 3);
        if(shouldBurn && e.hpVal > 0){
            e.burnTime = 3;
            if(e.burnTick <= 0) e.burnTick = .5;
        }

        if(e.hpVal <= 0) this.killEnemy(e);
        else this.positionEnemy(e);
    }

    spawnHitFlash(ix, iy){
        const h = this.hitFlashes.find(x => !x.active);
        if(!h) return;
        h.active = true;
        h.life = .18;
        const s = iso(ix, iy);
        h.o.setPosition(s.x, s.y - 8).setVisible(true).setActive(true)
            .setScale(.6).setAlpha(.9);
    }

    spawnBurnSpark(ix, iy){
        const s = this.burnSparks.find(x => !x.active);
        if(!s) return;
        const p = iso(ix, iy);
        s.active = true;
        s.life = .5;
        s.vy = 0;
        s.o.setPosition(p.x + (Math.random() - .5) * 20, p.y - 8)
            .setScale(.6 + Math.random() * .6).setAlpha(1)
            .setVisible(true).setActive(true);
    }

    killEnemy(e){
        e.dead = true;
        e.active = false;
        e.o.setVisible(false).setActive(false).clearTint();
        e.hp.setVisible(false);
        e.hpBg.setVisible(false);
        e.sh.setVisible(false);
        e.shBg.setVisible(false);
        VFX.updateEnemyShadow(this, e);
        this.kills++;

        if(this.mode === "run"){
            META.killsTotal = (META.killsTotal || 0) + 1;
        }
        this.p.energy = clamp(this.p.energy + 12, 0, 100);

        if(this.p.killHeal){
            this.p.hp = clamp(this.p.hp + this.p.killHeal * (this.p.healMult || 1), 0, this.p.maxHp);
        }
        if(META.camps.alchemists >= 3){
            this.p.hp = clamp(this.p.hp + 2 * (this.p.healMult || 1), 0, this.p.maxHp);
        }
        if(META.camps.alchemists >= 5) this.p.regenT = 3;

        if((e.type === "boss" || e.type.startsWith("boss")) && e === this.boss){
            this.completeNode();
            AudioBus.play("hit");
            return;
        }

        if(window.WaveManager && !WaveManager.allWavesComplete(this)){
            WaveManager.checkAdvance(this);
            AudioBus.play("hit");
            return;
        }

        const goal = this.preset.killGoal || 7;
        if(this.mode === "training" && this.kills >= goal){
            this.completeTraining();
        }else if(this.kills >= goal && this.nodeType !== "boss"){
            this.completeNode();
        }
        AudioBus.play("hit");
    }

    damageText(ix, iy, n, crit = false){
        const d = this.dmgTexts.find(x => !x.active);
        if(!d) return;
        const s = iso(ix, iy);
        d.active = true;
        d.life = crit ? .75 : .55;
        if(crit){
            d.o.setFontSize(22);
            d.o.setPosition(s.x, s.y - 36).setText("✦ " + n + "!")
                .setColor("#ffb347").setStroke("#7a2a00", 4).setVisible(true);
            this.tweens.add({ targets:d.o, y:s.y - 78, duration:750 });
        }else{
            d.o.setFontSize(15);
            d.o.setPosition(s.x, s.y - 30).setText("" + n)
                .setColor("#fff").setStroke("#000", 3).setVisible(true);
            this.tweens.add({ targets:d.o, y:s.y - 60, duration:550 });
        }
    }

    playerHidden(){
        const inBush = this.bushes.some(
            b => Math.hypot(this.p.ix - b.ix, this.p.iy - b.iy) < 1.35);
        if(!inBush){
            this.p.hidden = false;
            this.p.hiddenTime = 0;
            this.p.bushAttackReady = false;
            return false;
        }
        const near = this.enemies.some(
            e => e.active && !e.dead && dist(e, this.p) < 4.2);
        const active = this.p.atkT > 0 || this.p.invuln > 0 || this.p.timeSinceAttack < 2;
        if(near || active){
            this.p.hidden = false;
            this.p.hiddenTime = 0;
            this.p.bushAttackReady = false;
            return false;
        }
        this.p.hiddenTime += this.dt;
        this.p.hidden = this.p.hiddenTime >= .25;
        if(this.p.hidden && this.p.bushCrit) this.p.bushAttackReady = true;
        else if(!this.p.hidden) this.p.bushAttackReady = false;
        return this.p.hidden;
    }

    enemyAI(e, dt){
        if(!e.active || e.dead) return;
        const d = ENEMIES[e.type] || ENEMIES.grunt;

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
        }else if(e.o.isTinted && !e.type.startsWith("boss")){
            e.o.clearTint();
        }

        if(e.stun > 0) return;

        const dd = dist(e, this.p);
        const hidden = this.p.hidden;
        if(hidden && dd > 2.5) return;
        if(!hidden && dd < 7) e.wake = Math.max(0, e.wake - dt);
        if(e.wake > 0) return;

        const dx = this.p.ix - e.ix;
        const dy = this.p.iy - e.iy;
        const l = Math.hypot(dx, dy) || 1;
        const slowF = e.slow > 0 ? .5 : 1;

        if(e.type === "shooter"){
            if(dd > d.range){
                e.ix += dx / l * d.spd * dt * slowF;
                e.iy += dy / l * d.spd * dt * slowF;
            }else{
                e.atkT -= dt;
                if(e.atkT <= 0){
                    e.atkT = 1.8;
                    this.spawnProjectile(e.ix, e.iy, dx / l, dy / l, d.dmg, 1);
                    AudioBus.play("shoot");
                }
            }
        }else if(e.type === "charger"){
            if(dd < 6 && dd > 1.6){
                e.ix += dx / l * d.spd * 1.6 * dt * slowF;
                e.iy += dy / l * d.spd * 1.6 * dt * slowF;
            }else if(dd <= 1.7){
                this.enemyMelee(e, d.dmg);
            }
        }else if(e.type === "bomber"){
            if(dd < 2.2){
                this.enemyMelee(e, 8);
                if(!e.dead) this.flashEnemyZone(e);
            }else{
                e.ix += dx / l * d.spd * dt * slowF;
                e.iy += dy / l * d.spd * dt * slowF;
            }
        }else if(e.type.startsWith("boss")){
            this.bossAI(e, dt, dd, dx / l, dy / l);
        }else{
            if(dd > d.range){
                e.ix += dx / l * d.spd * dt * slowF;
                e.iy += dy / l * d.spd * dt * slowF;
            }else{
                this.enemyMelee(e, d.dmg);
            }
        }

        const N = this.ARENA;
        e.ix = clamp(e.ix, -N + .5, N - .5);
        e.iy = clamp(e.iy, -N + .5, N - .5);
        this.positionEnemy(e);
    }

    enemyMelee(e, dmg){
        e.atkT -= this.dt;
        if(e.atkT < .5 && !e.telegraph){
            e.telegraph = true;
            this.spawnTelegraph(e.ix, e.iy);
        }
        if(e.atkT <= 0){
            e.atkT = 1.1;
            e.telegraph = false;
            this.damagePlayer(dmg);
        }
    }

    bossAI(e, dt, dd, dx, dy){
        const bossData = ENEMIES[e.type] || ENEMIES.boss;
        e.atkT -= dt;

        if(dd > 2.4){
            e.ix += dx * bossData.spd * dt;
            e.iy += dy * bossData.spd * dt;
        }else if(e.atkT <= 0){
            e.atkT = e.hpVal < (bossData.hp * 0.3) ? .65 : 1.15;
            const phase = e.hpVal < (bossData.hp * 0.3) ? 3 :
                          e.hpVal < (bossData.hp * 0.6) ? 2 : 1;
            this.spawnTelegraph(e.ix, e.iy);

            if(phase === 1){
                this.damagePlayer(Math.round(bossData.dmg * 1.0));
            }
            if(phase === 2){
                this.spawnProjectile(e.ix, e.iy, dx, dy, 18, 1);
                this.spawnProjectile(e.ix, e.iy, dy, -dx, 18, 1);
                this.flashEnemyZone(e);
            }
            if(phase === 3){
                for(let i = 0; i < 3; i++){
                    const a = i * 2.1;
                    this.spawnProjectile(e.ix, e.iy, Math.cos(a), Math.sin(a), 20, 1);
                }
                this.damagePlayer(Math.round(bossData.dmg * 1.4));
            }
        }
    }

    damagePlayer(dmg){
        if(this.p.dead || this.p.invuln > 0) return;
        if(this.p.armor) dmg = Math.round(dmg * (1 - this.p.armor));
        if(this.p.shield > 0){
            const b = Math.min(this.p.shield, dmg);
            this.p.shield -= b;
            dmg -= b;
        }
        if(dmg <= 0) return;

        this.p.hp -= dmg;
        this.damageText(this.p.ix, this.p.iy, Math.round(dmg), false);
        AudioBus.play("hurt");
        if(this.p.hitShield > 0) this.p.shield = Math.max(this.p.shield, this.p.hitShield);
        if(SETTINGS.shake) this.cameras.main.shake(80, 0.002);

        if(this.p.hp <= 0){
            if(this.mode === "run" && RUN.revivesLeft > 0){
                RUN.revivesLeft--;
                this.p.hp = this.p.maxHp * 0.5;
                this.p.invuln = RUN.reviveInvuln || 1.5;
                this.p.energy = Math.min(100, this.p.energy + 30);
                AudioBus.play("levelUp");
                this.damageText(this.p.ix, this.p.iy, 0, false);
            }else{
                this.lose();
            }
        }
    }

    updateProjectiles(dt){
        this.projectiles.forEach(p => {
            if(!p.active) return;
            p.life -= dt;
            p.x += p.vx * dt * 4;
            p.y += p.vy * dt * 4;
            const s = iso(p.x, p.y);
            p.o.setPosition(s.x, s.y - 8);

            if(p.team === 0){
                const e = this.enemies.find(e => e.active && !e.dead &&
                    Math.hypot(e.ix - p.x, e.iy - p.y) < .7);
                if(e){ this.hitEnemy(e, p.damage, true); p.life = 0; }
            }else{
                if(Math.hypot(this.p.ix - p.x, this.p.iy - p.y) < .7){
                    this.damagePlayer(p.damage);
                    p.life = 0;
                }
            }
            if(p.life <= 0){
                p.active = false;
                p.o.setVisible(false).setActive(false);
            }
        });
    }

    updateZones(dt){
        this.zones.forEach(z => {
            if(!z.active) return;
            z.life -= dt;
            z.tick -= dt;
            if(z.follow){
                z.ix = this.p.ix;
                z.iy = this.p.iy;
                const s = iso(z.ix, z.iy);
                z.o.setPosition(s.x, s.y);
            }
            if(z.team === 0 && z.tick <= 0){
                z.tick = .45;
                this.enemies.forEach(e => {
                    if(e.active && !e.dead &&
                        Math.hypot(e.ix - z.ix, e.iy - z.iy) < z.r){
                        this.hitEnemy(e, z.damage, false);
                    }
                });
            }
            if(z.team === 1 && z.tick <= 0){
                z.tick = .6;
                if(Math.hypot(this.p.ix - z.ix, this.p.iy - z.iy) < z.r){
                    this.damagePlayer(z.damage);
                }
            }
            if(z.life <= 0){
                z.active = false;
                z.o.setVisible(false).setActive(false);
                z.follow = false;
            }
        });
    }

    updateTelegraphs(dt){
        this.telegraphs.forEach(t => {
            if(!t.active) return;
            t.life -= dt;
            const k = 1 - (t.life / t.maxLife);
            t.o.setScale(.7 + k * .5);
            t.o.setAlpha(.95 * (1 - k * .7));
            if(t.life <= 0){
                t.active = false;
                t.o.setVisible(false).setActive(false);
            }
        });
    }

    updateArcs(dt){
        this.arcs.forEach(a => {
            if(!a.active) return;
            a.life -= dt;
            const k = 1 - (a.life / a.maxLife);
            a.o.setScale(.4 + k * 1.2);
            a.o.setAlpha(1 - k * .8);
            if(a.life <= 0){
                a.active = false;
                a.o.setVisible(false).setActive(false);
            }
        });
    }

    updateBurnSparks(dt){
        this.burnSparks.forEach(s => {
            if(!s.active) return;
            s.life -= dt;
            s.o.y -= dt * 40;
            s.o.setAlpha(s.life / .5);
            if(s.life <= 0){
                s.active = false;
                s.o.setVisible(false).setActive(false);
            }
        });
    }

    updateCritFlashes(dt){
        this.critFlashes.forEach(h => {
            if(!h.active) return;
            h.life -= dt;
            const k = 1 - (h.life / h.maxLife);
            h.o.setScale(.7 + k * .9);
            h.o.setAlpha(1 - k);
            if(h.life <= 0){
                h.active = false;
                h.o.setVisible(false).setActive(false);
            }
        });
    }

    updateStunIcons(time){
        if(!this.stunIcons || !this.enemies) return;
        for(let i = 0; i < this.enemies.length && i < this.stunIcons.length; i++){
            const e = this.enemies[i];
            const si = this.stunIcons[i];
            if(e.active && !e.dead && e.stun > 0){
                const s = iso(e.ix, e.iy);
                si.o.setPosition(s.x, s.y - 62)
                    .setVisible(true)
                    .setRotation(Math.sin(time * 0.008) * 0.35);
            }else{
                si.o.setVisible(false);
            }
        }
    }

    updateTowers(dt){
        this.towers.forEach(tw => {
            tw.cd -= dt;
            tw.g.clear();
            if(tw.cd > 0) return;
            let target = null;
            if(tw.team === 0){
                target = this.enemies.find(e => e.active && !e.dead && dist(tw, e) < 3.5);
            }else if(!this.p.hidden && dist(tw, this.p) < 3.5){
                target = this.p;
            }
            if(target){
                tw.cd = 1.5;
                const s = iso(tw.ix, tw.iy);
                const q = iso(target.ix, target.iy);
                tw.g.lineStyle(5, tw.team === 0 ? 0x3fa9ff : 0xff4d4d, .75);
                tw.g.lineBetween(s.x, s.y - 20, q.x, q.y);
                if(target === this.p) this.damagePlayer(25);
                else this.hitEnemy(target, 20, true);
            }
        });
    }

    makeHUD(){
        this.add.rectangle(20, H - 90, 300, 22, 0x000000, .7)
            .setOrigin(0, .5).setStrokeStyle(2, 0x5a2020)
            .setScrollFactor(0).setDepth(1870);
        this.hpFill = this.add.rectangle(23, H - 90, 294, 16, 0xc0392b)
            .setOrigin(0, .5).setScrollFactor(0).setDepth(1871);
        this.hpT = this.add.text(26, H - 90, "", {
            fontSize:13, color:"#fff", stroke:"#000", strokeThickness:3
        }).setOrigin(0, .5).setScrollFactor(0).setDepth(1872);

        this.add.rectangle(20, H - 62, 300, 20, 0x000000, .7)
            .setOrigin(0, .5).setStrokeStyle(2, 0x1f3a5a)
            .setScrollFactor(0).setDepth(1870);
        this.enFill = this.add.rectangle(23, H - 62, 294, 14, 0x2e86de)
            .setOrigin(0, .5).setScrollFactor(0).setDepth(1871);
        this.enT = this.add.text(26, H - 62, "", {
            fontSize:13, color:"#fff", stroke:"#000", strokeThickness:3
        }).setOrigin(0, .5).setScrollFactor(0).setDepth(1872);

        const icons = [["ПКМ", "skill"], ["Q", "q"], ["R", "r"], ["SP", "space"]];
        this.skillIcons = [];

        icons.forEach((it, i) => {
            const x = W - 60 - (3 - i) * 70;
            const y = H - 60;

            this.add.rectangle(x, y, 56, 56, 0x0a1018, .9)
                .setStrokeStyle(2, 0x53607d)
                .setScrollFactor(0).setDepth(1870);
            this.add.text(x, y - 4, it[0], { fontSize:13, color:"#ffd98d" })
                .setOrigin(.5).setScrollFactor(0).setDepth(1871);
            const cd = this.add.rectangle(x, y, 56, 56, 0x000000, 0)
                .setScrollFactor(0).setDepth(1872);
            const cdT = this.add.text(x, y, "", {
                fontSize:16, color:"#ffd98d", stroke:"#000", strokeThickness:3
            }).setOrigin(.5).setScrollFactor(0).setDepth(1873);

            this.skillIcons.push({
                cd, cdT, key:it[1],
                _lastAlpha: -1, _lastT: ""
            });
        });

        /* 4 точки биомов (y=20) */
        this.regionDots = [];
        const dotY = 20;
        const startX = W/2 - 3 * 40;
        for(let i = 0; i < TOTAL_REGIONS; i++){
            const dot = this.add.circle(startX + i * 80, dotY, 12, 0x1a2433)
                .setStrokeStyle(2, 0x35445c)
                .setScrollFactor(0).setDepth(1870);
            this.regionDots.push(dot);
        }

        /* Название региона (y=44) */
        this.regionNameT = this.add.text(W/2, 44, "", {
            fontSize:14, color:"#8fd3ff",
            stroke:"#000", strokeThickness:3
        }).setOrigin(.5, 0).setScrollFactor(0).setDepth(1870);
        this.regionNameT._last = "";

        /* Цель комнаты (y=72) */
        this.goalT = this.add.text(W/2, 72, "", {
            fontSize:17, color:"#ffd98d",
            stroke:"#000", strokeThickness:3, align:"center"
        }).setOrigin(.5, 0).setScrollFactor(0).setDepth(1870);
        this.goalT._last = "";

        /* Полоса HP босса (y=130) */
        this.bossHpBg = this.add.rectangle(W/2, 130, 600, 20, 0x000000, .75)
            .setStrokeStyle(2, 0x9f4edd)
            .setScrollFactor(0).setDepth(1870).setVisible(false);
        this.bossHpFill = this.add.rectangle(W/2 - 298, 130, 596, 14, 0xb71c1c)
            .setOrigin(0, .5).setScrollFactor(0).setDepth(1871).setVisible(false);
        this.bossHpT = this.add.text(W/2, 130, "", {
            fontSize:14, color:"#fff", stroke:"#000", strokeThickness:3
        }).setOrigin(.5).setScrollFactor(0).setDepth(1872).setVisible(false);
        this.bossHpT._last = "";

        this.bushT = this.add.text(W/2, H - 100, "", {
            fontSize:16, color:"#7dff9a", stroke:"#000", strokeThickness:3
        }).setOrigin(.5).setScrollFactor(0).setDepth(1870);
        this.bushT._last = "";

        this.deadT = this.add.text(W/2, H/2, t("defeat"), {
            fontSize:40, color:"#ff6b6b", stroke:"#000", strokeThickness:6
        }).setOrigin(.5).setScrollFactor(0).setDepth(2000).setVisible(false);

        /* Подпись билда */
        this.buildT = this.add.text(W - 16, H - 16,
            window.BUILD_VERSION,
            { fontSize:11, color:"#3f485a" }
        ).setOrigin(1, 1).setScrollFactor(0).setDepth(1870);
    }

    updateHUD(){
        const p = this.p;

        if(this.regionDots){
            const cur = RUN.regionIndex | 0;
            for(let i = 0; i < this.regionDots.length; i++){
                const dot = this.regionDots[i];
                if(i < cur){
                    dot.setFillStyle(0x7dff9a).setStrokeStyle(2, 0x7dff9a);
                }else if(i === cur){
                    dot.setFillStyle(0xffd98d).setStrokeStyle(2, 0xffd98d);
                }else{
                    dot.setFillStyle(0x1a2433).setStrokeStyle(2, 0x35445c);
                }
            }
            const idx = clamp(cur, 0, TOTAL_REGIONS - 1);
            const reg = REGIONS[REGION_ORDER[idx]];
            if(reg){
                const txt = t("regionLabel") + " " + (idx + 1) + "/" + TOTAL_REGIONS +
                            " — " + L(reg.name).toUpperCase();
                if(this.regionNameT._last !== txt){
                    this.regionNameT._last = txt;
                    this.regionNameT.setText(txt);
                }
            }
        }

        const hr = clamp(p.hp / p.maxHp, 0, 1);
        this.hpFill.width = 294 * hr;
        const hpText = Math.ceil(p.hp) + " / " + p.maxHp;
        if(this.hpT._last !== hpText){
            this.hpT._last = hpText;
            this.hpT.setText(hpText);
        }

        const er = clamp(p.energy / 100, 0, 1);
        this.enFill.width = 294 * er;
        const enText = Math.floor(p.energy) + " / 100";
        if(this.enT._last !== enText){
            this.enT._last = enText;
            this.enT.setText(enText);
        }

        this.skillIcons.forEach(si => {
            let cd = 0;
            let ok = true;
            if(si.key === "skill") ok = p.energy >= 25;
            if(si.key === "q")     ok = p.energy >= 35;
            if(si.key === "r")     ok = p.energy >= 60;
            if(si.key === "space"){
                cd = p.dashT;
                ok = p.dashT <= 0;
            }
            const newAlpha = ok ? 0 : .55;
            if(si._lastAlpha !== newAlpha){
                si._lastAlpha = newAlpha;
                si.cd.setFillStyle(0x000000, newAlpha);
            }
            const newT = cd > 0 ? cd.toFixed(1) : "";
            if(si._lastT !== newT){
                si._lastT = newT;
                si.cdT.setText(newT);
            }
        });

        const goal = this.preset.killGoal || 7;
        let goalText = "";
        if(this.mode === "training"){
            goalText = "ТРЕНИРОВКА  " + this.kills + "/" + goal;
        }else if(this.nodeType === "lane"){
            goalText = t("laneGoal") + "  " + this.kills + "/" + goal;
        }else if(this.nodeType === "jungle_safe"){
            goalText = t("jungleGoal") + " [SAFE]  " + this.kills + "/" + goal;
        }else if(this.nodeType === "jungle_danger"){
            goalText = t("jungleGoal") + " [DANGER]  " + this.kills + "/" + goal;
        }else if(this.nodeType === "boss"){
            const bossName = this.boss && ENEMIES[this.boss.type] && ENEMIES[this.boss.type].name
                ? L(ENEMIES[this.boss.type].name).toUpperCase()
                : "БОСС";
            goalText = bossName + "  " +
                (this.boss && !this.boss.dead ? Math.ceil(this.boss.hpVal) : "✓");
        }
        if(this.goalT._last !== goalText){
            this.goalT._last = goalText;
            this.goalT.setText(goalText);
        }

        if(this.nodeType === "boss" && this.boss && !this.boss.dead){
            const r = clamp(this.boss.hpVal / this.boss.maxHp, 0, 1);
            const bossName = ENEMIES[this.boss.type] && ENEMIES[this.boss.type].name
                ? L(ENEMIES[this.boss.type].name).toUpperCase()
                : "БОСС";
            this.bossHpBg.setVisible(true);
            this.bossHpFill.setVisible(true);
            this.bossHpFill.width = 596 * r;
            this.bossHpT.setVisible(true);
            const bossText = bossName + "   " + Math.ceil(this.boss.hpVal) + " / " + this.boss.maxHp;
            if(this.bossHpT._last !== bossText){
                this.bossHpT._last = bossText;
                this.bossHpT.setText(bossText);
            }
        }else if(this.bossHpBg){
            this.bossHpBg.setVisible(false);
            this.bossHpFill.setVisible(false);
            this.bossHpT.setVisible(false);
        }

        const bushText = this.p.hidden ? t("bush") : "";
        if(this.bushT._last !== bushText){
            this.bushT._last = bushText;
            this.bushT.setText(bushText);
        }

        if(this.p.shield > 0){
            this.p.shieldAura.setVisible(true);
            this.p.shBg.setVisible(true);
            this.p.shFill.setVisible(true);
            this.p.shFill.setSize(48 * clamp(this.p.shield / 50, 0, 1), 5);
        }else{
            this.p.shieldAura.setVisible(false);
            this.p.shBg.setVisible(false);
            this.p.shFill.setVisible(false);
        }
    }

    toggleBuild(){
        if(this.buildPanel){
            this.buildPanel.forEach(o => o.destroy());
            this.buildPanel = null;
            return;
        }

        const bg = this.add.rectangle(W/2, H/2, 760, 560, 0x05070d, .96)
            .setStrokeStyle(2, 0x52627a).setScrollFactor(0).setDepth(1950);
        const title = this.add.text(W/2, 130, t("build"),
            { fontSize:28, color:"#ffd98d" })
            .setOrigin(.5).setScrollFactor(0).setDepth(1951);

        const lines = [
            t("hp") + ": " + Math.ceil(this.p.hp) + "/" + this.p.maxHp,
            t("energy") + ": " + Math.floor(this.p.energy) + "/100",
            "Damage: " + this.p.damage.toFixed(0),
            "Attack CD: " + this.p.atkCd.toFixed(2),
            "Dash CD: " + this.p.dashT.toFixed(1)
        ];
        const texts = [bg, title];

        lines.forEach((s, i) => {
            texts.push(this.add.text(380, 175 + i * 26, s,
                { fontSize:14, color:"#cfd6ea" })
                .setScrollFactor(0).setDepth(1951));
        });

        texts.push(this.add.text(380, 325, "БЛАГОСЛОВЕНИЯ:",
            { fontSize:14, color:"#ffd98d" })
            .setScrollFactor(0).setDepth(1951));

        if(!RUN.blessings.length){
            texts.push(this.add.text(380, 348, "— нет —",
                { fontSize:12, color:"#7f8ca0" })
                .setScrollFactor(0).setDepth(1951));
        }else{
            RUN.blessings.forEach((id, i) => {
                const b = BLESSINGS.find(x => x.id === id);
                if(!b) return;
                texts.push(this.add.text(380, 348 + i * 46,
                    "✦ " + L(b.name) + "\n   " + L(b.desc),
                    { fontSize:12, color:"#8fd3ff", wordWrap:{ width:480 } })
                    .setScrollFactor(0).setDepth(1951));
            });
        }

        const iy = 348 + Math.max(1, RUN.blessings.length) * 46 + 16;
        texts.push(this.add.text(380, iy, "ПРЕДМЕТЫ:",
            { fontSize:14, color:"#ffd98d" })
            .setScrollFactor(0).setDepth(1951));

        if(!RUN.items.length){
            texts.push(this.add.text(380, iy + 23, "— нет —",
                { fontSize:12, color:"#7f8ca0" })
                .setScrollFactor(0).setDepth(1951));
        }else{
            RUN.items.forEach((id, i) => {
                const it = SHOP.find(x => x.id === id);
                if(!it) return;
                texts.push(this.add.text(380, iy + 23 + i * 46,
                    "◆ " + L(it.name) + "\n   " + L(it.desc),
                    { fontSize:12, color:"#a6e3b6", wordWrap:{ width:480 } })
                    .setScrollFactor(0).setDepth(1951));
            });
        }

        this.buildPanel = texts;
    }

    togglePause(){
        if(this.pausePanel){
            this.pausePanel.forEach(o => o.destroy());
            this.pausePanel = null;
            if(this.keys) Object.values(this.keys).forEach(k => k.enabled = true);
            return;
        }
        if(this.keys) Object.values(this.keys).forEach(k => k.enabled = false);

        const bg = this.add.rectangle(W/2, H/2, 520, 300, 0x05070d, .97)
            .setStrokeStyle(2, 0x53607d)
            .setScrollFactor(0).setDepth(1980);
        const tx = this.add.text(W/2, 230, t("pause"),
            { fontSize:30, color:"#ffd98d" })
            .setOrigin(.5).setScrollFactor(0).setDepth(1981);
        const resume = addButton(this, W/2, 340, 200, 44, t("continue"),
            () => this.togglePause(), { size:15, depth:1985 });

        const hubData = this.mode === "training" ? { layer:"caves" } : null;
        const hub = addButton(this, W/2, 400, 200, 44, t("returnHub"),
            () => { RUN.active = false; fadeTo(this, "hub", hubData); },
            { size:15, color:0x3a2020, stroke:0xb75b5b, depth:1985 });

        this.pausePanel = [bg, tx, ...resume, ...hub];
    }

    completeTraining(){
        if(this.trainingDone) return;
        this.trainingDone = true;

        this.add.rectangle(W/2, H/2, W, H, 0x000000, .82).setDepth(2000);
        this.add.text(W/2, H/2, t("tutDone"), {
            fontSize:42, color:"#7dff9a", stroke:"#000", strokeThickness:6
        }).setOrigin(.5).setDepth(2001);
        AudioBus.play("levelUp");

        this.time.delayedCall(1500, () => {
            fadeTo(this, "hub", { layer:"caves" });
        });
    }

    update(time, dtMs){
        if(this.p && !this.p.dead && (this.hitStopT||0)>0){
            this.dt=Math.min(.033,dtMs/1000);
            this.hitStopT=Math.max(0,this.hitStopT-this.dt);
            if(this.updateHUD) this.updateHUD();
            this.updateStunIcons(time);
            return;
        }

        this.dt = Math.min(.033, dtMs / 1000);
        if(this.p.dead) return;

        this.p.atkT = Math.max(0, this.p.atkT - this.dt);
        this.p.dashT = Math.max(0, this.p.dashT - this.dt);
        this.p.invuln = Math.max(0, this.p.invuln - this.dt);
        this.p.comboT = Math.max(0, this.p.comboT - this.dt);
        this.p.timeSinceAttack = (this.p.timeSinceAttack ?? 99) + this.dt;
        this.p.slow = Math.max(0,this.p.slow-this.dt);
        this.p.root = Math.max(0,this.p.root-this.dt);
        for(const key of ['skillT','qT','ultT','defenseT','smokeT','reflectT']) this.p[key]=Math.max(0,(this.p[key]||0)-this.dt);

        if(this.p.regenT > 0){
            this.p.regenT -= this.dt;
            this.p.hp = clamp(this.p.hp + 2 * (this.p.healMult || 1) * this.dt, 0, this.p.maxHp);
        }

        this.move(this.dt);
        this.playerHidden();

        this.p.faceAngle = this.computeFaceAngle();
        this.p.energy = clamp(this.p.energy + 3 * this.dt, 0, 100);
        this.p.hp = clamp(this.p.hp + (this.heroId === "support" ? 1 : 0) * (this.p.healMult || 1) * this.dt, 0, this.p.maxHp);
        if(this.p.comboT <= 0) this.p.combo = 0;

        const s = iso(this.p.ix, this.p.iy);
        const dsum = this.p.ix + this.p.iy;
        const dChanged = this.p._lastDSum !== dsum;
        this.p._lastDSum = dsum;

        this.p.o.setPosition(s.x, s.y - 8)
            .setAlpha(this.p.hidden ? .55 : 1);
        this.p.face.setPosition(s.x, s.y - 8)
            .setRotation(this.p.faceAngle)
            .setAlpha(this.p.hidden ? .4 : 1);
        this.p.radiusRing.setPosition(s.x, s.y).setRadius(this.p.range * 22);
        this.p.shBg.setPosition(s.x, s.y - 44);
        this.p.shFill.setPosition(s.x, s.y - 44);
        this.p.shieldAura.setPosition(s.x, s.y - 8);

        if(dChanged){
            this.p.o.setDepth(dsum + 2);
            this.p.face.setDepth(dsum + 3);
            this.p.shBg.setDepth(dsum + 4);
            this.p.shFill.setDepth(dsum + 5);
            this.p.shieldAura.setDepth(dsum + 1);
        }

        VFX.updatePlayerShadow(this);

        this.enemies.forEach(e => this.enemyAI(e, this.dt));

        this.updateProjectiles(this.dt);
        this.updateZones(this.dt);
        this.updateTelegraphs(this.dt);
        this.updateArcs(this.dt);
        this.updateBurnSparks(this.dt);
        this.updateCritFlashes(this.dt);
        this.updateStunIcons(time);
        this.updateTowers(this.dt);

        this.dmgTexts.forEach(d => {
            if(!d.active) return;
            d.life -= this.dt;
            if(d.life <= 0){ d.active = false; d.o.setVisible(false); }
        });

        this.hitFlashes.forEach(h => {
            if(!h.active) return;
            h.life -= this.dt;
            const k = 1 - (h.life / .18);
            h.o.setScale(.6 + k * .6);
            h.o.setAlpha(.9 * (1 - k));
            if(h.life <= 0){ h.active = false; h.o.setVisible(false).setActive(false); }
        });

        this.slashes.forEach(sl => {
            if(!sl.active) return;
            sl.life -= this.dt;
            const k = 1 - (sl.life / .16);
            sl.o.setScale(1 + k * .4);
            sl.o.setAlpha(1 - k);
            if(sl.life <= 0){ sl.active = false; sl.o.setVisible(false).setActive(false); }
        });

        this.updateCombatCamera();
        VFX.updateDashTrails(this, this.dt);
        this.updateHUD();
    }
};

console.log("[Triglav v10.9.2] arena.js loaded");
