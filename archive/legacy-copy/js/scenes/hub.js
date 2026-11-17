/* =========================================================
HubScene — главный класс.
Layout — в mapData.js.
Построение слоёв — в hub_layers.js (buildDomainLayer и т.д.).

v7.1.4:
- фикс диалогов;
- фикс утечек при смене слоёв;
- подготовка layerTweens для hub_layers.
========================================================= */
class HubScene extends Phaser.Scene{
    constructor(){ super("hub"); }

    init(d){
        this.startLayer = (d && d.layer) ? d.layer : "domain";
    }

    create(){
        this.busy = null;
        this.modal = null;
        this.nearObj = null;
        this.currentLayer = this.startLayer;

        this.godPos = {
            hall:   { ix:0,   iy:5  },
            domain: { ix:-14, iy:-14 },
            caves:  { ix:0,   iy:5  }
        };

        this.objects = [];
        this.heroNpcs = [];
        this.npcs = [];
        this.decorSprites = [];
        this.spies = [];
        this.ladders = [];
        this.loreItems = [];
        this.balcony = null;
        this.layerTweens = [];

        this.dialogOpen = false;
        this._dialogJustOpened = false;

        this.layerGroup = this.add.group();

        this.cameras.main.setBackgroundColor("#0a1218");

        this.setupInput();
        this.buildHud();

        this.pausePanel = null;

        this.buildLayer(this.currentLayer);

        if(window.AudioBus && AudioBus.ctx){
            AudioBus.playTrack("hub");
        }

        this.input.once("pointerdown", () => {
            if(window.AudioBus){
                AudioBus.init();
                AudioBus.playTrack("hub");
            }
        });

        if(META.runsCount > 0 && META.runsCount % 3 === 0 &&
           META.lastProphecy !== META.runsCount){
            META.lastProphecy = META.runsCount;
            saveMeta();
            this.time.delayedCall(900, () => this.showProphecy());
        }

        this.events.once("shutdown", () => {
            this.cleanupLayerExtras();
        });
    }

    /* ============================================================
       ОЧИСТКА СЛОЯ
    ============================================================ */
    cleanupLayerExtras(){
        if(this.layerTweens && this.layerTweens.length){
            this.layerTweens.forEach(tw => {
                if(tw && tw.stop) tw.stop();
            });
        }
        this.layerTweens = [];

        if(this.balcony){
            this.balcony.destroy();
            this.balcony = null;
        }

        if(this.god && this.god.o){
            this.god.o.destroy();
            this.god.o = null;
        }
    }

    /* ============================================================
       СЛОЙ — диспетчер. Строители — в hub_layers.js
    ============================================================ */
    buildLayer(name){
        this.cameras.main.stopFollow();

        if(this.spyTimer){
            this.spyTimer.remove(false);
            this.spyTimer = null;
        }

        this.cleanupLayerExtras();

        this.layerGroup.clear(true, true);

        this.objects = [];
        this.heroNpcs = [];
        this.npcs = [];
        this.decorSprites = [];
        this.spies = [];
        this.ladders = [];
        this.loreItems = [];

        const bg = name === "hall"  ? "#140a24"
                 : name === "caves" ? "#0d0508"
                 : "#0a1218";

        this.cameras.main.setBackgroundColor(bg);

        const p = this.godPos[name];
        this.god = { ix:p.ix, iy:p.iy, o:null };

        if(name === "domain"){
            buildDomainLayer.call(this);
        }else if(name === "hall"){
            buildHallLayer.call(this);
        }else if(name === "caves"){
            buildCavesLayer.call(this);
        }

        this.spawnGod();
        this.cameras.main.startFollow(this.god.o, true, 0.1, 0.1);
    }

    spawnGod(){
        const s = iso(this.god.ix, this.god.iy);
        this.god.o = this.add.image(s.x, s.y - 8, "god")
            .setDepth(this.god.ix + this.god.iy + 3)
            .setScale(1.05);
    }

    /* ============================================================
       ШПИОНЫ
    ============================================================ */
    startSpyTimer(){
        this.spyTimer = this.time.addEvent({
            delay: 9000 + Math.random() * 9000,
            loop: true,
            callback: () => this.spawnSpy()
        });
    }

    spawnSpy(){
        if(this.currentLayer !== "domain") return;
        if(this.spies.length >= 2) return;

        const corners = HUB_MAPS.domain.spyCorners;
        const [ix, iy] = corners[Math.floor(Math.random() * corners.length)];
        const s = iso(ix, iy);

        const img = this.add.image(s.x, s.y - 8, "spy_shadow")
            .setDepth(ix + iy + 3)
            .setAlpha(0.75);

        this.layerGroup.add(img);

        this.spies.push({
            ix, iy, img,
            vx: (Math.random() - 0.5) * 0.6,
            vy: (Math.random() - 0.5) * 0.6,
            life: 12 + Math.random() * 6,
            alpha: 0.75
        });
    }

    updateSpies(dt){
        for(let i = this.spies.length - 1; i >= 0; i--){
            const sp = this.spies[i];

            sp.life -= dt;
            sp.ix += sp.vx * dt;
            sp.iy += sp.vy * dt;

            const d = Math.hypot(sp.ix - this.god.ix, sp.iy - this.god.iy);

            if(d < 5){
                const dx = sp.ix - this.god.ix;
                const dy = sp.iy - this.god.iy;
                const l = Math.hypot(dx, dy) || 1;

                sp.ix += dx / l * dt * 3;
                sp.iy += dy / l * dt * 3;
                sp.alpha = Math.max(0, sp.alpha - dt * 2);
            }

            sp.ix = clamp(sp.ix, -19, 19);
            sp.iy = clamp(sp.iy, -19, 19);

            const s = iso(sp.ix, sp.iy);

            sp.img.setPosition(s.x, s.y - 8)
                .setDepth(sp.ix + sp.iy + 3)
                .setAlpha(sp.alpha * Math.min(1, sp.life));

            if(sp.life <= 0 || sp.alpha <= 0){
                sp.img.destroy();
                this.spies.splice(i, 1);
            }
        }
    }

    /* ============================================================
       ПРОРОЧЕСТВО
    ============================================================ */
    showProphecy(){
        const pr = PROPHECIES[Math.floor(Math.random() * PROPHECIES.length)];

        const bg = this.add.rectangle(W - 220, H - 180, 380, 90, 0x1a0a1a, .94)
            .setStrokeStyle(2, 0xb75b5b)
            .setScrollFactor(0).setDepth(3300).setAlpha(0);

        const title = this.add.text(W - 220, H - 210, t("prophecyPrefix"),
            { fontSize:11, color:"#ff7b9b" })
            .setOrigin(.5).setScrollFactor(0).setDepth(3301).setAlpha(0);

        const txt = this.add.text(W - 220, H - 170, "«" + L(pr) + "»",
            { fontSize:14, color:"#ffd0d8", align:"center", fontStyle:"italic",
              wordWrap:{ width:340 } })
            .setOrigin(.5).setScrollFactor(0).setDepth(3301).setAlpha(0);

        this.tweens.add({ targets:[bg, title, txt], alpha:1, duration:500 });

        this.time.delayedCall(5000, () => {
            this.tweens.add({
                targets:[bg, title, txt],
                alpha:0,
                duration:800,
                onComplete: () => {
                    bg.destroy();
                    title.destroy();
                    txt.destroy();
                }
            });
        });
    }

    /* ============================================================
       ВВОД
    ============================================================ */
    setupInput(){
        this.keys = this.input.keyboard.addKeys("W,A,S,D,E,Q,Z,ESC");

        this.input.mouse.disableContextMenu();
        this.game.canvas.addEventListener("contextmenu", e => e.preventDefault());

        if(IS_TOUCH){
            this.touch = { active:false, id:null, ox:0, oy:0, vx:0, vy:0 };

            const bx = 140, by = H - 140;

            this.tBase = this.add.circle(bx, by, 64, 0x000000, .28)
                .setStrokeStyle(2, 0xffffff, .25)
                .setScrollFactor(0).setDepth(3000);

            this.tKnob = this.add.circle(bx, by, 28, 0xffffff, .35)
                .setScrollFactor(0).setDepth(3001);

            this.tBase.setInteractive();

            this.tBase.on("pointerdown", (p) => {
                this.touch.active = true;
                this.touch.id = p.id;
                this.touch.ox = p.x;
                this.touch.oy = p.y;
            });

            this.input.on("pointermove", (p) => {
                if(!this.touch.active || p.id !== this.touch.id) return;

                let dx = p.x - this.touch.ox;
                let dy = p.y - this.touch.oy;

                const l = Math.hypot(dx, dy) || 1;

                if(l > 64){
                    dx = dx / l * 64;
                    dy = dy / l * 64;
                }

                this.touch.vx = dx / 64;
                this.touch.vy = dy / 64;

                this.tKnob.setPosition(this.touch.ox + dx, this.touch.oy + dy);
            });

            this.input.on("pointerup", (p) => {
                if(p.id === this.touch.id){
                    this.touch.active = false;
                    this.touch.vx = 0;
                    this.touch.vy = 0;
                    this.tKnob.setPosition(bx, by);
                }
            });

            const mkBtn = (x, y, r, label, cb) => {
                const b = this.add.circle(x, y, r, 0x101827, .72)
                    .setStrokeStyle(2, 0xd9a441)
                    .setScrollFactor(0).setDepth(3000).setInteractive();

                this.add.text(x, y, label, { fontSize:26, color:"#ffd98d" })
                    .setOrigin(.5).setScrollFactor(0).setDepth(3001);

                b.on("pointerdown", cb);
            };

            mkBtn(W - 120, H - 120, 44, "E", () => this.tryInteract());
            mkBtn(W - 200, H - 120, 32, "Q", () => this.tryLadder("up"));
            mkBtn(W - 200, H - 52,  32, "Z", () => this.tryLadder("down"));
        }

        this.input.keyboard.on("keydown-E", () => this.tryInteract());
        this.input.keyboard.on("keydown-Q", () => this.tryLadder("up"));
        this.input.keyboard.on("keydown-Z", () => this.tryLadder("down"));
        this.input.keyboard.on("keydown-ESC", () => this.togglePause());
    }

    buildHud(){
        this.layerT = this.add.text(36, 24, "", {
            fontSize:26, color:"#ffd98d", stroke:"#000", strokeThickness:5
        }).setScrollFactor(0).setDepth(3100);

        this.shardsT = this.add.text(38, 60, t("shards") + ": " + META.shards,
            { fontSize:17, color:"#44ffff" })
            .setScrollFactor(0).setDepth(3100);

        this.heroesT = this.add.text(W - 38, 24,
            t("heroes") + ": " + Object.values(META.unlocked).filter(Boolean).length + "/5",
            { fontSize:15, color:"#cfd6ea" })
            .setOrigin(1, 0).setScrollFactor(0).setDepth(3100);

        this.add.text(W/2, H - 38, t("hubMove") + "  •  " + t("layerHint"),
            { fontSize:13, color:"#7f8ca0" })
            .setOrigin(.5).setScrollFactor(0).setDepth(3100);

        this.promptBg = this.add.rectangle(W/2, H - 90, 380, 34, 0x05070d, .82)
            .setStrokeStyle(2, 0xffd98d)
            .setScrollFactor(0).setDepth(3100).setVisible(false);

        this.promptT = this.add.text(W/2, H - 90, "", { fontSize:15, color:"#ffd98d" })
            .setOrigin(.5).setScrollFactor(0).setDepth(3101).setVisible(false);

        this.toastBg = this.add.rectangle(W/2, H - 150, 440, 40, 0x05070d, .88)
            .setStrokeStyle(2, 0x7dff9a)
            .setScrollFactor(0).setDepth(3200).setVisible(false);

        this.toastT = this.add.text(W/2, H - 150, "", { fontSize:14, color:"#7dff9a" })
            .setOrigin(.5).setScrollFactor(0).setDepth(3201).setVisible(false);
    }

    toast(msg, color = 0x7dff9a){
        this.toastBg.setStrokeStyle(2, color).setVisible(true);
        this.toastT.setText(msg)
            .setColor("#" + color.toString(16).padStart(6, "0"))
            .setVisible(true);

        if(this.toastTimer) this.toastTimer.remove(false);

        this.toastTimer = this.time.delayedCall(1800, () => {
            this.toastBg.setVisible(false);
            this.toastT.setVisible(false);
        });
    }

    /* ============================================================
       UPDATE
    ============================================================ */
    update(_, dtMs){
        const dt = Math.min(.033, dtMs / 1000);

        if(this.busy){
            this.promptBg.setVisible(false);
            this.promptT.setVisible(false);
            return;
        }

        const layerName = this.currentLayer === "hall"  ? t("layer_hall")
                        : this.currentLayer === "caves" ? t("layer_caves")
                        : t("layer_domain");

        this.layerT.setText(layerName);

        let x = 0, y = 0;

        if(this.keys.W.isDown){ x += 1; y += 1; }
        if(this.keys.S.isDown){ x -= 1; y -= 1; }
        if(this.keys.A.isDown){ x -= 1; y += 1; }
        if(this.keys.D.isDown){ x += 1; y -= 1; }

        if(IS_TOUCH && this.touch && this.touch.active){
            const sx = this.touch.vx;
            const sy = this.touch.vy;
            x += sx + sy;
            y += sy - sx;
        }

        const l = Math.hypot(x, y);
        if(l){
            x /= l;
            y /= l;
        }

        const spd = 4.4;

        const nx = this.god.ix + x * spd * dt;
        const ny = this.god.iy + y * spd * dt;

        const map = HUB_MAPS[this.currentLayer];
        const b = map.bounds;

        let ok = nx > b.minIX && nx < b.maxIX &&
                 ny > b.minIY && ny < b.maxIY;

        if(this.currentLayer === "domain" && ok){
            ok = (nx + ny) < -3;
        }

        if(ok){
            this.god.ix = nx;
            this.god.iy = ny;
        }

        const s = iso(this.god.ix, this.god.iy);

        this.god.o.setPosition(s.x, s.y - 8)
            .setDepth(this.god.ix + this.god.iy + 3);

        if(this.currentLayer === "hall" && this.balcony){
            const nearEdge = this.god.iy >= HUB_MAPS.hall.balconyView.triggerIY;
            const targetAlpha = nearEdge ? 1 : 0;

            this.balcony.alpha += (targetAlpha - this.balcony.alpha) * Math.min(1, dt * 3);
            this.balcony.setAlpha(this.balcony.alpha);
            this.balcony.setVisible(this.balcony.alpha > 0.01);
        }

        this.nearObj = null;
        let best = 1.9;

        this.objects.forEach(o => {
            if(o.kind === "decor") return;
            const d = Math.hypot(o.ix - this.god.ix, o.iy - this.god.iy);
            if(d < best){
                best = d;
                this.nearObj = { kind:"obj", target:o, d };
            }
        });

        this.heroNpcs.forEach(h => {
            const d = Math.hypot(h.ix - this.god.ix, h.iy - this.god.iy);
            if(d < best){
                best = d;
                this.nearObj = { kind:"hero", target:h, d };
            }
        });

        this.npcs.forEach(n => {
            const d = Math.hypot(n.ix - this.god.ix, n.iy - this.god.iy);
            if(d < best){
                best = d;
                this.nearObj = { kind:"npc", target:n, d };
            }
        });

        this.ladders.forEach(lad => {
            const d = Math.hypot(lad.ix - this.god.ix, lad.iy - this.god.iy);
            if(d < best){
                best = d;
                this.nearObj = { kind:"ladder", target:lad, d };
            }
        });

        this.loreItems.forEach(it => {
            const d = Math.hypot(it.ix - this.god.ix, it.iy - this.god.iy);
            if(d < best){
                best = d;
                this.nearObj = { kind:"lore", target:it, d };
            }
        });

        this.objects.forEach(o => {
            const isNear = this.nearObj && this.nearObj.kind === "obj" &&
                this.nearObj.target === o;
            if(o.ring) o.ring.setStrokeStyle(2, 0xffd98d, isNear ? 0.9 : 0);
        });

        this.heroNpcs.forEach(h => {
            const isNear = this.nearObj && this.nearObj.kind === "hero" &&
                this.nearObj.target === h;
            h.ring.setStrokeStyle(2, 0xffd98d, isNear ? 0.9 : 0);
        });

        this.npcs.forEach(n => {
            const isNear = this.nearObj && this.nearObj.kind === "npc" &&
                this.nearObj.target === n;
            n.ring.setStrokeStyle(2, 0xa6e3b6, isNear ? 0.9 : 0);
        });

        this.ladders.forEach(lad => {
            const isNear = this.nearObj && this.nearObj.kind === "ladder" &&
                this.nearObj.target === lad;
            lad.ring.setStrokeStyle(2, 0xffd98d, isNear ? 0.9 : 0);
        });

        this.loreItems.forEach(it => {
            const isNear = this.nearObj && this.nearObj.kind === "lore" &&
                this.nearObj.target === it;
            it.ring.setStrokeStyle(2, 0xffd98d, isNear ? 0.9 : 0);
        });

        if(this.nearObj){
            let label = "";
            const o = this.nearObj.target;

            if(this.nearObj.kind === "obj"){
                if(o.kind === "portal")        label = t("bldPortal");
                else if(o.kind === "stub")     label = L(STRINGS[o.nameKey]) + " · " + t("hubSoon");
                else if(o.kind === "camp")     label = L(STRINGS[o.nameKey]) + " · " + t("hubUpgrade");
                else if(o.kind === "building") label = L(STRINGS[o.nameKey]) + " · " + t("hubUpgrade");
                else if(o.kind === "heroes")   label = L(STRINGS[o.nameKey]);
                else if(o.kind === "spirit")   label = L(o.spirit.name) + " · " + t("cavesSpiritTalk");
                else if(o.kind === "altar")    label = t("cavesAltar") + " · " + t("hubSoon");
                else if(o.kind === "training") label = t("cavesTraining");
                else if(o.kind === "bookcase") label = t("hallLore");
                else if(o.kind === "shopstub") label = t("bldShop") + " · " + t("hubSoon");
                else                           label = L(STRINGS[o.nameKey]);
            }else if(this.nearObj.kind === "hero"){
                label = L(HEROES[o.id].name) + " · " + t("hubTalk");
            }else if(this.nearObj.kind === "npc"){
                label = t("hubTalk");
            }else if(this.nearObj.kind === "ladder"){
                label = t(o.txtKey || "ladderUp");
            }else if(this.nearObj.kind === "lore"){
                label = t("hallLore") + " · E";
            }

            this.promptBg.setVisible(true);
            this.promptT.setText(t("hubHint") + label).setVisible(true);
        }else{
            this.promptBg.setVisible(false);
            this.promptT.setVisible(false);
        }

        this.decorSprites.forEach(d => {
            d.phase += dt * 1.5;
            d.img.y = d.baseY + Math.sin(d.phase) * d.amp;
        });

        this.npcs.forEach(n => {
            n.t += dt * 0.4;
            const ix = n.base + Math.cos(n.t) * n.amp * 0.3;
            const iy = n.by   + Math.sin(n.t) * n.amp * 0.3;
            const s2 = iso(ix, iy);

            n.img.setPosition(s2.x, s2.y - 6).setDepth(ix + iy + 3);
            n.ring.setPosition(s2.x, s2.y).setDepth(ix + iy + 2);
        });

        if(this.currentLayer === "domain") this.updateSpies(dt);

        this.shardsT.setText(t("shards") + ": " + META.shards);
    }

    /* ============================================================
       ВЗАИМОДЕЙСТВИЕ
    ============================================================ */
    tryInteract(){
        if(this.busy || !this.nearObj) return;

        const o = this.nearObj.target;

        if(this.nearObj.kind === "obj"){
            if(o.kind === "portal"){
                AudioBus.play("click");
                fadeTo(this, "select", { mode:"run" });
            }else if(o.kind === "stub" || o.kind === "shopstub"){
                AudioBus.play("error");
                this.toast(t("hubSoon"), 0xff9b9b);
            }else if(o.kind === "building" || o.kind === "camp"){
                this.openUpgradePanel(o);
            }else if(o.kind === "heroes"){
                this.openHeroesPanel();
            }else if(o.kind === "spirit"){
                this.openSpiritDialog(o.spirit);
            }else if(o.kind === "altar"){
                AudioBus.play("error");
                this.toast(t("cavesAltarSoon"), 0xff9b9b);
            }else if(o.kind === "training"){
                AudioBus.play("click");
                fadeTo(this, "select", { mode:"training" });
            }else if(o.kind === "bookcase"){
                this.openBookcase();
            }
        }else if(this.nearObj.kind === "hero"){
            this.openHeroDialog(o.id);
        }else if(this.nearObj.kind === "npc"){
            const lines = NPC_DIALOGUES[o.id] || ["..."];
            this.openSimpleDialog(lines[Math.floor(Math.random() * lines.length)]);
        }else if(this.nearObj.kind === "ladder"){
            this.tryLadder(o.kind);
        }else if(this.nearObj.kind === "lore"){
            this.openLoreNote(o);
        }
    }

    tryLadder(kind){
        if(this.busy) return;

        const found = this.ladders.find(l => l.kind === kind &&
            Math.hypot(l.ix - this.god.ix, l.iy - this.god.iy) < 1.9);

        if(!found) return;
        if(!found.targetLayer){
            uiTone(false);
            return;
        }

        AudioBus.play("river");

        this.currentLayer = found.targetLayer;
        this.buildLayer(this.currentLayer);
    }

    /* ============================================================
       ПАНЕЛИ
    ============================================================ */
    openUpgradePanel(o){
        if(this.busy) return;

        this.busy = "panel";
        AudioBus.play("click");

        const lvl = o.kind === "camp" ? META.camps[o.metaKey] : META.buildings[o.metaKey];
        const max = o.maxLvl;
        const cost = o.kind === "camp" ? (35 + 20 * lvl) : (40 + 25 * lvl);

        const bg = this.add.rectangle(W/2, H/2, W, H, 0x000000, .72)
            .setScrollFactor(0).setDepth(4000);

        const panel = this.add.rectangle(W/2, H/2, 600, 380, 0x0a0f19, .97)
            .setStrokeStyle(3, 0xffd98d)
            .setScrollFactor(0).setDepth(4001);

        const title = this.add.text(W/2, 300, L(STRINGS[o.nameKey]), {
            fontSize:28, color:"#ffd98d", stroke:"#000", strokeThickness:4
        }).setOrigin(.5).setScrollFactor(0).setDepth(4002);

        const lvlT = this.add.text(W/2, 345,
            t("hubLevel") + " " + lvl + " / " + max,
            { fontSize:16, color:"#8fd3ff" })
            .setOrigin(.5).setScrollFactor(0).setDepth(4002);

        const descT = this.add.text(W/2, 395,
            lvl >= max ? t("hubMax") : L(STRINGS[o.descKeys[lvl]]),
            { fontSize:15, color:"#cfd6ea", align:"center", wordWrap:{ width:520 } })
            .setOrigin(.5).setScrollFactor(0).setDepth(4002);

        const costT = this.add.text(W/2, 450,
            lvl >= max ? "" : (cost + " ✦    (" + META.shards + " " + t("shards") + ")"),
            { fontSize:15, color: cost <= META.shards ? "#44ffff" : "#ff9b9b" })
            .setOrigin(.5).setScrollFactor(0).setDepth(4002);

        const elements = [bg, panel, title, lvlT, descT, costT];

        if(lvl < max){
            const btns = addButton(this, W/2 - 130, 510, 220, 44, t("hubUpgrade"), () => {
                const c = o.kind === "camp" ? (35 + 20 * lvl) : (40 + 25 * lvl);

                if(META.shards < c){
                    AudioBus.play("error");
                    costT.setColor("#ff9b9b");
                    this.toast(t("hubNeedShards"), 0xff9b9b);
                    return;
                }

                META.shards -= c;

                if(o.kind === "camp") META.camps[o.metaKey]++;
                else META.buildings[o.metaKey]++;

                saveMeta();
                AudioBus.play("levelUp");

                o.lvlT.setText((o.kind === "camp" ? META.camps[o.metaKey]
                                                  : META.buildings[o.metaKey]) + " / " + max);

                this.closeModal();
                this.toast(L(STRINGS[o.nameKey]) + " — " + t("hubUpgrade") + "!", 0x7dff9a);
            }, { color:0x1b2e20, stroke:0x5bbf75, size:16, depth:4003 });

            elements.push(...btns);
        }

        const closeBtns = addButton(this, W/2 + 130, 510, 220, 44, t("close"),
            () => this.closeModal(), { color:0x20202b, size:16, depth:4003 });

        elements.push(...closeBtns);

        this.modal = { elements };
    }

    openHeroesPanel(){
        if(this.busy) return;

        this.busy = "heroes";
        AudioBus.play("click");

        const bg = this.add.rectangle(W/2, H/2, W, H, 0x000000, .85)
            .setScrollFactor(0).setDepth(4000);

        const panel = this.add.rectangle(W/2, H/2, 700, 520, 0x0a0f19, .97)
            .setStrokeStyle(3, 0xffd98d)
            .setScrollFactor(0).setDepth(4001);

        const title = this.add.text(W/2, 140, t("bldOssuary"), {
            fontSize:28, color:"#ffd98d", stroke:"#000", strokeThickness:4
        }).setOrigin(.5).setScrollFactor(0).setDepth(4002);

        const elements = [bg, panel, title];

        Object.keys(HEROES).forEach((id, i) => {
            const hero = HEROES[id];
            const y = 200 + i * 70;

            const unlocked = META.unlocked[id];
            const cycleDone = META.heroCycles[id];
            const secondUnlocked = cycleDone && (META.buildings.ossuary || 0) > 0;
            const cost = 80;

            const row = this.add.rectangle(W/2, y, 620, 60,
                unlocked ? 0x121a26 : 0x0c1118)
                .setStrokeStyle(1, 0x35445c)
                .setScrollFactor(0).setDepth(4002);

            elements.push(row);

            const icon = this.add.image(W/2 - 260, y, unlocked ? ("hero_" + id) : "ui_logo")
                .setScale(unlocked ? 0.7 : 0.9)
                .setAlpha(unlocked ? 1 : .4)
                .setScrollFactor(0).setDepth(4003);

            elements.push(icon);

            const nameT = this.add.text(W/2 - 220, y - 10,
                unlocked ? L(hero.name) : "???",
                { fontSize:15, color: unlocked ? "#ffd98d" : "#5b6576" })
                .setScrollFactor(0).setDepth(4003);

            elements.push(nameT);

            const statusT = this.add.text(W/2 - 220, y + 8,
                secondUnlocked ? t("aspectII") + ": " + t("on") :
                cycleDone ? t("aspectII") + ": " + t("hubUpgrade") :
                t("aspectLocked"),
                { fontSize:11, color: secondUnlocked ? "#7dff9a" :
                    cycleDone ? "#ffd98d" : "#7f8ca0" })
                .setScrollFactor(0).setDepth(4003);

            elements.push(statusT);

            if(cycleDone && !secondUnlocked){
                const btn = addButton(this, W/2 + 200, y, 140, 40, cost + " ✦", () => {
                    if(META.shards < cost){
                        this.toast(t("hubNeedShards"), 0xff9b9b);
                        return;
                    }

                    META.shards -= cost;
                    META.buildings.ossuary = Math.min(3, (META.buildings.ossuary || 0) + 1);
                    saveMeta();

                    AudioBus.play("levelUp");
                    this.closeModal();
                    this.toast(L(hero.name) + " — " + t("aspectII") + "!", 0x7dff9a);
                }, { color:0x1b2e20, stroke:0x5bbf75, size:13, depth:4003 });

                elements.push(...btn);
            }
        });

        const closeBtns = addButton(this, W/2, H - 80, 220, 44, t("close"),
            () => this.closeModal(), { color:0x20202b, size:16, depth:4003 });

        elements.push(...closeBtns);

        this.modal = { elements };
    }

    openBookcase(){
        if(this.busy) return;

        this.busy = "bookcase";
        AudioBus.play("click");

        const bg = this.add.rectangle(W/2, H/2, W, H, 0x000000, .9)
            .setScrollFactor(0).setDepth(4500);

        const panel = this.add.rectangle(W/2, H/2, 800, 520, 0x1a1230, .98)
            .setStrokeStyle(3, 0xffd98d)
            .setScrollFactor(0).setDepth(4501);

        const title = this.add.text(W/2, 130, t("hallLore"), {
            fontSize:26, color:"#ffd98d", stroke:"#000", strokeThickness:4
        }).setOrigin(.5).setScrollFactor(0).setDepth(4502);

        const elements = [bg, panel, title];

        const found = LORE.filter(l => META.loreFound[l.id]).length;

        elements.push(this.add.text(W/2, 165,
            t("hallLoreFound") + ": " + found + " / " + LORE.length,
            { fontSize:14, color:"#8fd3ff" })
            .setOrigin(.5).setScrollFactor(0).setDepth(4502));

        if(found === 0){
            elements.push(this.add.text(W/2, H/2,
                "— " + t("hallLoreEmpty") + " —\n\n" +
                t("roomBossDesc"),
                { fontSize:14, color:"#7f8ca0", align:"center" })
                .setOrigin(.5).setScrollFactor(0).setDepth(4502));
        }else{
            LORE.forEach((l, i) => {
                if(!META.loreFound[l.id]) return;

                const y = 220 + i * 38;

                const btn = this.add.rectangle(W/2, y, 640, 32, 0x24202e)
                    .setStrokeStyle(1, 0x5c4a7a)
                    .setScrollFactor(0).setDepth(4502)
                    .setInteractive({ useHandCursor:true });

                const txt = this.add.text(W/2 - 310, y,
                    (i + 1) + ". " + L(l.title),
                    { fontSize:14, color:"#ffd98d" })
                    .setOrigin(0, .5).setScrollFactor(0).setDepth(4503);

                btn.on("pointerdown", () => {
                    uiTone(true);
                    this.showLoreText(l);
                });

                elements.push(btn);
                elements.push(txt);
            });
        }

        const closeBtns = addButton(this, W/2, H - 70, 200, 42, t("close"),
            () => this.closeModal(), { size:15, depth:4503 });

        elements.push(...closeBtns);

        this.modal = { elements };
    }

    showLoreText(lore){
        const bg = this.add.rectangle(W/2, H/2, W, H, 0x000000, .95)
            .setScrollFactor(0).setDepth(4600);

        const panel = this.add.rectangle(W/2, H/2, 700, 400, 0x0a0812, .98)
            .setStrokeStyle(3, 0xffd98d)
            .setScrollFactor(0).setDepth(4601);

        const title = this.add.text(W/2, H/2 - 140, L(lore.title), {
            fontSize:26, color:"#ffd98d", stroke:"#000", strokeThickness:4
        }).setOrigin(.5).setScrollFactor(0).setDepth(4602);

        const txt = this.add.text(W/2, H/2, L(lore.text), {
            fontSize:16, color:"#cfd6ea", align:"center", lineSpacing:6,
            wordWrap:{ width:600 }
        }).setOrigin(.5).setScrollFactor(0).setDepth(4602);

        const closeBtns = addButton(this, W/2, H/2 + 160, 200, 42, t("close"), () => {
            bg.destroy();
            panel.destroy();
            title.destroy();
            txt.destroy();
            closeBtns.forEach(b => b.destroy && b.destroy());
        }, { size:15, depth:4602 });
    }

    openLoreNote(item){
        if(this.busy) return;

        const lore = LORE[item.index];
        if(!lore) return;

        if(!META.loreFound[lore.id]){
            META.loreFound[lore.id] = true;
            saveMeta();
            if(item.scroll){
                item.scroll.setAlpha(1).setScale(1);
            }
        }

        this.showLoreText(lore);
    }

    openSpiritDialog(spirit){
        const lines = [L(spirit.line), L(spirit.line2)];
        const txt = lines[Math.floor(Math.random() * lines.length)];
        this.openSimpleDialog(L(spirit.name) + ": «" + txt + "»", spirit.color);
    }

    openHeroDialog(id){
        const lines = HERO_DIALOGUES[id] || ["..."];
        const line = lines[Math.floor(Math.random() * lines.length)];
        this.openSimpleDialog(L(HEROES[id].name) + ": «" + line + "»");
    }

    openSimpleDialog(text, color = 0xffd98d){
        if(this.busy && this.busy !== "dialog") return;
        if(this.dialogOpen) return;

        this.busy = "dialog";
        this.dialogOpen = true;
        this._dialogJustOpened = true;

        this.time.delayedCall(120, () => {
            this._dialogJustOpened = false;
        });

        AudioBus.play("click");

        const bg = this.add.rectangle(W/2, H - 160, 900, 120, 0x05070d, .92)
            .setStrokeStyle(2, color)
            .setScrollFactor(0).setDepth(4000);

        const tx = this.add.text(W/2, H - 160, text, {
            fontSize:17, color:"#cfd6ea", align:"center",
            wordWrap:{ width:820 }
        }).setOrigin(.5).setScrollFactor(0).setDepth(4001);

        const hint = this.add.text(W/2, H - 105, "E / Esc — " + t("close"),
            { fontSize:12, color:"#7f8ca0" })
            .setOrigin(.5).setScrollFactor(0).setDepth(4001);

        let closed = false;

        const closeDialog = () => {
            if(closed) return;
            closed = true;

            this.dialogOpen = false;

            this.input.keyboard.off("keydown", keyHandler);
            this.input.off("pointerdown", pointerHandler);

            bg.destroy();
            tx.destroy();
            hint.destroy();

            this.busy = null;
        };

        const keyHandler = (ev) => {
            if(ev.keyCode === 69 && this._dialogJustOpened) return;
            if(ev.keyCode === 69 || ev.keyCode === 27) closeDialog();
        };

        const pointerHandler = () => {
            closeDialog();
        };

        this.input.keyboard.on("keydown", keyHandler);
        this.input.on("pointerdown", pointerHandler);
    }

    closeModal(){
        if(this.modal){
            this.modal.elements.forEach(e => e.destroy && e.destroy());
            this.modal = null;
        }
        this.busy = null;
    }

    togglePause(){
        if(this.busy) return;

        if(this.pausePanel){
            this.pausePanel.forEach(e => e.destroy && e.destroy());
            this.pausePanel = null;
            this.busy = null;
            return;
        }

        this.busy = "pause";

        const bg = this.add.rectangle(W/2, H/2, 520, 300, 0x05070d, .97)
            .setStrokeStyle(2, 0x53607d)
            .setScrollFactor(0).setDepth(4500);

        const tx = this.add.text(W/2, 230, t("pause"),
            { fontSize:30, color:"#ffd98d" })
            .setOrigin(.5).setScrollFactor(0).setDepth(4501);

        const resume = addButton(this, W/2, 330, 240, 44, t("resume"),
            () => this.togglePause(), { size:15, depth:4502 });

        const menu = addButton(this, W/2, 390, 240, 44, t("mainMenu"),
            () => { fadeTo(this, "title"); },
            { size:15, color:0x2a2028, stroke:0xb75b5b, depth:4502 });

        this.pausePanel = [bg, tx, ...resume, ...menu];
    }
}