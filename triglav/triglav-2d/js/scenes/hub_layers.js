/* =========================================================
hub_layers.js — три строителя слоёв хаба.
Вызываются из HubScene.buildLayer() через .call(this).
Данные берутся из HUB_MAPS (см. js/mapData.js).

v7.1.4:
- layerTweens для бесконечных твинов;
- панорама Чертога: здания игрока + красные точки врага;
- Домен: чище дороги, туман не скрывает тёмный трон;
- Пещеры: фон, скалы, сталагмиты, расширенная река.
========================================================= */

/* ============================================================
ВСПОМОГАТЕЛЬНОЕ
============================================================ */

/* добавить интерактивный объект (здание / лагерь / дух) */
function _addHubObject(o){
    const s = iso(o.ix, o.iy);

    o.img = this.add.image(s.x, s.y - 30, o.key)
        .setDepth(o.ix + o.iy + 5);

    o.ring = this.add.circle(s.x, s.y, 44, 0xffd98d, 0)
        .setStrokeStyle(2, 0xffd98d, 0)
        .setDepth(o.ix + o.iy + 4);

    o.lvlT = this.add.text(s.x, s.y - 70, "", {
        fontSize:11, color:"#ffd98d",
        stroke:"#000", strokeThickness:3
    }).setOrigin(.5).setDepth(o.ix + o.iy + 6);

    if(o.metaKey){
        const lvl = o.kind === "camp"
            ? (META.camps[o.metaKey] || 0)
            : (META.buildings[o.metaKey] || 0);

        o.lvlT.setText(lvl + " / " + o.maxLvl);
    }

    this.layerGroup.add(o.img);
    this.layerGroup.add(o.ring);
    this.layerGroup.add(o.lvlT);

    this.objects.push(o);

    return o;
}

/* ============================================================
ДОМЕН — LoL-style карта, ходим по синей половине
============================================================ */
function buildDomainLayer(){
    this.layerTweens = this.layerTweens || [];

    const map = HUB_MAPS.domain;
    const N = map.N;

    /* --- ТАЙЛЫ --- */
    for(let x = -N; x <= N; x++){
        for(let y = -N; y <= N; y++){
            const isDark = (x < -1 && y < -9) ||
                           (x < 4 && y < -4 && y > -11);

            let key;

            if(isDark){
                key = ((x + y) & 1) ? map.tileDarkA : map.tileDarkB;
            }else{
                key = ((x + y) & 1) ? map.tileA : map.tileB;
            }

            const s = iso(x, y);
            const img = this.add.image(s.x, s.y, key)
                .setDepth(x + y - 200);

            this.layerGroup.add(img);
        }
    }

    /* --- РЕКА --- */
    for(let x = -N; x <= N; x++){
        for(let y = -N; y <= N; y++){
            if(Math.abs(x + y) < 2.5){
                const s = iso(x, y);
                const img = this.add.image(s.x, s.y, map.river.tile)
                    .setDepth(x + y - 185);

                this.layerGroup.add(img);
            }
        }
    }

    /* --- ДОРОГИ --- */
    const path = (ix, iy) => {
        const s = iso(ix, iy);
        const img = this.add.image(s.x, s.y, "tile_path")
            .setDepth(ix + iy - 190);

        this.layerGroup.add(img);
    };

    /*
    v7.1.4:
    - мид рисуем только по синей половине;
    - топ/бот идут вдоль краёв синей половины;
    - лишние параллельные дороги убраны.
    */
    for(let i = -N; i <= -2; i++){
        path(i, i);
    }

    for(let i = -N + 3; i <= N - 6; i++){
        path(-N + 2, i);
    }

    for(let i = -N + 3; i <= N - 6; i++){
        path(i, -N + 2);
    }

    /* --- ЗДАНИЯ --- */
    map.buildings.forEach(b => _addHubObject.call(this, { ...b }));

    /* --- ЛАГЕРЯ --- */
    map.camps.forEach(camp => {
        const o = { ...camp };
        const s = iso(o.ix, o.iy);

        o.img = this.add.image(s.x, s.y - 24, o.key)
            .setDepth(o.ix + o.iy + 6);

        o.ring = this.add.circle(s.x, s.y, 48, 0x7dff9a, 0)
            .setStrokeStyle(2, 0x7dff9a, 0)
            .setDepth(o.ix + o.iy + 5);

        o.lvlT = this.add.text(s.x, s.y - 70, "", {
            fontSize:11, color:"#7dff9a",
            stroke:"#000", strokeThickness:3
        }).setOrigin(.5).setDepth(o.ix + o.iy + 7);

        const mkMon = (dx, dy) => {
            const p = iso(o.ix + dx, o.iy + dy);
            const im = this.add.image(p.x, p.y - 6, o.monKey)
                .setScale(.72)
                .setDepth(o.ix + o.iy + 8);

            this.layerGroup.add(im);
        };

        mkMon(-.9, -.2);
        mkMon(.9, .2);

        o.lvlT.setText((META.camps[o.metaKey] || 0) + " / " + o.maxLvl);

        this.layerGroup.add(o.img);
        this.layerGroup.add(o.ring);
        this.layerGroup.add(o.lvlT);

        this.objects.push(o);
    });

    /* --- ДЕКОР --- */
    map.decor.forEach(([k, ix, iy]) => {
        const s = iso(ix, iy);
        const img = this.add.image(s.x, s.y - 8, k)
            .setDepth(ix + iy + 1);

        this.layerGroup.add(img);

        if(k === "deco_tree" || k === "deco_tree2"){
            this.decorSprites.push({
                img,
                baseY:img.y,
                phase:Math.random() * 6.28,
                amp:1.5
            });
        }
    });

    /* --- ГЕРОИ у портала --- */
    const ids = Object.keys(HEROES).filter(id => META.unlocked[id]);
    const base = map.heroBase;

    ids.forEach((id, i) => {
        const ang = (i / Math.max(1, ids.length)) * Math.PI * 0.6 - Math.PI * 0.3;
        const ix = base.ix + Math.cos(ang) * 1.8 + 1.2;
        const iy = base.iy + Math.sin(ang) * 1.8 + 0.8;
        const s = iso(ix, iy);

        const img = this.add.image(s.x, s.y - 8, "hero_" + id)
            .setScale(.85)
            .setDepth(ix + iy + 3);

        const ring = this.add.circle(s.x, s.y, 32, 0xffd98d, 0)
            .setStrokeStyle(2, 0xffd98d, 0)
            .setDepth(ix + iy + 2);

        this.layerGroup.add(img);
        this.layerGroup.add(ring);

        this.heroNpcs.push({ ix, iy, id, img, ring });
    });

    /* --- NPC --- */
    map.npcSpawns.forEach(n => {
        const s = iso(n.ix, n.iy);

        const img = this.add.image(s.x, s.y - 6, "npc_" + n.id)
            .setDepth(n.ix + n.iy + 3);

        const ring = this.add.circle(s.x, s.y, 32, 0xa6e3b6, 0)
            .setStrokeStyle(2, 0xa6e3b6, 0)
            .setDepth(n.ix + n.iy + 2);

        this.layerGroup.add(img);
        this.layerGroup.add(ring);

        this.npcs.push({
            ...n,
            base:n.ix,
            by:n.iy,
            img,
            ring,
            t:Math.random() * Math.PI * 2
        });
    });

    /* --- ТУМАН на вражеской половине --- */
    /*
    v7.1.4:
    глубина тумана снижена, а тёмный трон рисуется поверх него.
    */
    for(let x = -N; x <= N; x++){
        for(let y = -N; y <= N; y++){
            if(x + y < -3) continue;

            const s = iso(x, y);
            const img = this.add.image(s.x, s.y, map.fog.tile)
                .setDepth(x + y + 250);

            this.layerGroup.add(img);
        }
    }

    /* --- ТЁМНЫЙ ТРОН ВРАГА --- */
    const dt = map.darkThrone;
    const sDt = iso(dt.ix, dt.iy);

    const dtImg = this.add.image(sDt.x, sDt.y - 40, "dark_throne")
        .setDepth(dt.ix + dt.iy + 500)
        .setScale(1 + (META.enemyThrone || 0) * 0.08);

    this.layerGroup.add(dtImg);

    const dtT = this.add.text(sDt.x, sDt.y - 110,
        (META.enemyThrone || 0) >= 3
            ? t("hallDarkThroneBig")
            : t("hallDarkThroneSmall"),
        {
            fontSize:11, color:"#ff9bb0",
            stroke:"#000", strokeThickness:3,
            wordWrap:{ width:160 }, align:"center"
        })
        .setOrigin(.5)
        .setDepth(dt.ix + dt.iy + 501);

    this.layerGroup.add(dtT);

    /* --- ЛЕСТНИЦЫ --- */
    _buildLaddersFrom.call(this, map.ladders);

    /* --- ШПИОНЫ --- */
    this.startSpyTimer();
}

/* ============================================================
ЧЕРТОГ — балкон на вершине башни
============================================================ */
function buildHallLayer(){
    this.layerTweens = this.layerTweens || [];

    const map = HUB_MAPS.hall;
    const N = map.N;

    /* --- ПЛАТФОРМА --- */
    for(let x = -N; x <= N; x++){
        for(let y = -N; y <= N; y++){
            if(Math.abs(x) > 5 || y < -6 || y > 10) continue;

            const key = ((x + y) & 1) ? map.tileA : map.tileB;
            const s = iso(x, y);

            const img = this.add.image(s.x, s.y, key)
                .setDepth(x + y - 200);

            this.layerGroup.add(img);
        }
    }

    /* --- ЗАДНИК БАЛКОНА --- */
    const balconyY = HUB_MAPS.hall.balconyView.backdropOffsetY;

    const balconyContainer = this.add.container(0, 0)
        .setScrollFactor(0)
        .setDepth(-500)
        .setAlpha(0);

    /* 1) фон */
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x1a1838, 0x2a1a3a, 0x0a0a20, 0x14101a, 1);
    bg.fillRect(0, 0, W, H);
    balconyContainer.add(bg);

    /* 2) силуэт карты */
    const g = this.add.graphics();

    g.fillStyle(0x0a1420, 1);
    g.fillRect(W/2 - 500, balconyY + 60, 1000, 320);

    /* река / туман */
    g.fillStyle(0x1a3a5a, 0.55);
    g.fillEllipse(W/2, balconyY + 240, 900, 220);

    /* база игрока */
    g.fillStyle(0x1a3a6a, 0.5);
    g.fillEllipse(W/2 - 320, balconyY + 320, 220, 120);

    /* база врага */
    g.fillStyle(0x3a1a5a, 0.5);
    g.fillEllipse(W/2 + 320, balconyY + 160, 220, 120);

    /* тёмный трон врага */
    g.fillStyle(0x0a0510, 0.9);
    g.fillRect(W/2 + 300, balconyY + 100, 40, 40);

    balconyContainer.add(g);

    /* 3) огоньки Домена: здания игрока + красные точки врага */
    const domainToPanorama = (ix, iy) => {
        const px = W/2 + (ix - iy) * 7;
        const py = balconyY + 360 - (ix + iy + 44) * 2.95;

        return {
            x: clamp(px, W/2 - 470, W/2 + 470),
            y: clamp(py, balconyY + 90, balconyY + 380)
        };
    };

    const addPanoramaLight = (px, py, color, radius = 2.5, speed = null) => {
        const dot = this.add.circle(px, py, radius, color, .8);
        balconyContainer.add(dot);

        const tw = this.tweens.add({
            targets: dot,
            alpha: { from:.35, to:1 },
            duration: speed || (1200 + Math.random() * 1400),
            yoyo: true,
            repeat: -1
        });

        this.layerTweens.push(tw);
    };

    const colorForBuilding = (b) => {
        if(b.kind === "portal") return 0x63e6ff;
        if(b.metaKey === "forge") return 0xffa05a;
        if(b.metaKey === "shrine") return 0x8fd3ff;
        if(b.metaKey === "ossuary") return 0xd18bff;
        if(b.metaKey === "fountain") return 0xa8e8ff;
        if(b.kind === "camp") return 0x7dff9a;
        if(b.key === "bld_throne") return 0xffd98d;
        if(b.kind === "stub" || b.kind === "shopstub") return 0xffd98d;
        return 0x5a6a8a;
    };

    /* здания игрока */
    HUB_MAPS.domain.buildings.forEach(b => {
        const p = domainToPanorama(b.ix, b.iy);
        addPanoramaLight(p.x, p.y, colorForBuilding(b));
    });

    /* лагеря */
    HUB_MAPS.domain.camps.forEach(c => {
        const p = domainToPanorama(c.ix, c.iy);
        addPanoramaLight(p.x, p.y, 0x7dff9a, 2.2);
    });

    /* тёмный трон врага */
    const enemyThronePos = domainToPanorama(
        HUB_MAPS.domain.darkThrone.ix,
        HUB_MAPS.domain.darkThrone.iy
    );

    addPanoramaLight(enemyThronePos.x, enemyThronePos.y, 0xff2a4d, 3.5, 700);

    /* красные шпионы/присутствие врага */
    const redCount = clamp(1 + Math.floor((META.enemyThrone || 0) / 2), 1, 4);

    for(let i = 0; i < redCount; i++){
        const px = W/2 + 180 + Math.random() * 260;
        const py = balconyY + 110 + Math.random() * 150;
        addPanoramaLight(px, py, 0xff4d6d, 2.2, 650 + Math.random() * 500);
    }

    /* 4) туман вдали */
    const mist = this.add.rectangle(W/2, balconyY + 380, W, 200, 0x0a0510, .55);
    balconyContainer.add(mist);

    /* 5) подпись */
    const label = this.add.text(W/2, balconyY + 500, t("hubEnemy"), {
        fontSize:13, color:"#8fd3ff",
        stroke:"#000", strokeThickness:3,
        fontStyle:"italic"
    }).setOrigin(.5);

    balconyContainer.add(label);

    this.balcony = balconyContainer;

    /* --- ТРОН ИГРОКА --- */
    const own = map.ownThrone;
    const sOwn = iso(own.ix, own.iy);

    const ownImg = this.add.image(sOwn.x, sOwn.y - 40, "bld_throne")
        .setScale(1.2)
        .setDepth(own.ix + own.iy + 5);

    this.layerGroup.add(ownImg);

    const ownT = this.add.text(sOwn.x, sOwn.y - 120, t("hallThroneSelf"), {
        fontSize:13, color:"#ffd98d",
        stroke:"#000", strokeThickness:4
    }).setOrigin(.5).setDepth(own.ix + own.iy + 6);

    this.layerGroup.add(ownT);

    /* --- ТЁМНЫЙ ТРОН ВРАГА --- */
    const dt = map.darkThrone;
    const sDt = iso(dt.ix, dt.iy);

    const dtImg = this.add.image(sDt.x, sDt.y - 40, "dark_throne")
        .setScale(.9 + (META.enemyThrone || 0) * 0.06)
        .setDepth(dt.ix + dt.iy + 5);

    this.layerGroup.add(dtImg);

    const dtT = this.add.text(sDt.x, sDt.y - 110, t("hallDarkThrone"), {
        fontSize:11, color:"#ff9bb0",
        stroke:"#000", strokeThickness:3
    }).setOrigin(.5).setDepth(dt.ix + dt.iy + 6);

    this.layerGroup.add(dtT);

    /* --- КНИЖНЫЙ ШКАФ --- */
    const bc = map.bookcase;
    const sBc = iso(bc.ix, bc.iy);

    const shelfBg = this.add.rectangle(sBc.x, sBc.y - 30, 60, 80, 0x3a2418)
        .setStrokeStyle(3, 0x0a0a14)
        .setDepth(bc.ix + bc.iy + 5);

    const shelf1 = this.add.rectangle(sBc.x, sBc.y - 50, 52, 14, 0x2a1a10)
        .setStrokeStyle(1, 0x1a0a08)
        .setDepth(bc.ix + bc.iy + 6);

    const shelf2 = this.add.rectangle(sBc.x, sBc.y - 30, 52, 14, 0x2a1a10)
        .setStrokeStyle(1, 0x1a0a08)
        .setDepth(bc.ix + bc.iy + 6);

    const shelf3 = this.add.rectangle(sBc.x, sBc.y - 10, 52, 14, 0x2a1a10)
        .setStrokeStyle(1, 0x1a0a08)
        .setDepth(bc.ix + bc.iy + 6);

    const bookColors = [0xa04040, 0x4060a0, 0xa08040, 0x40a060, 0xa04080];

    for(let i = 0; i < 5; i++){
        const bx = sBc.x - 22 + i * 10;
        const by = sBc.y - 50 + (i % 3) * 20;

        const book = this.add.rectangle(bx, by, 5, 10, bookColors[i], 1)
            .setStrokeStyle(1, 0x0a0a14)
            .setDepth(bc.ix + bc.iy + 7);

        this.layerGroup.add(book);
    }

    this.layerGroup.add(shelfBg);
    this.layerGroup.add(shelf1);
    this.layerGroup.add(shelf2);
    this.layerGroup.add(shelf3);

    const bcRing = this.add.circle(sBc.x, sBc.y, 42, 0xffd98d, 0)
        .setStrokeStyle(2, 0xffd98d, 0)
        .setDepth(bc.ix + bc.iy + 4);

    this.layerGroup.add(bcRing);

    this.objects.push({
        ix:bc.ix,
        iy:bc.iy,
        kind:"bookcase",
        img:shelfBg,
        ring:bcRing,
        lvlT:this.add.text(0, 0, "").setVisible(false),
        maxLvl:0,
        metaKey:null,
        nameKey:"hallLore"
    });

    this.layerGroup.add(this.objects[this.objects.length - 1].lvlT);

    /* --- МАГАЗИН-ЗАГЛУШКА --- */
    const sh = map.shopStub;
    const sSh = iso(sh.ix, sh.iy);

    const shImg = this.add.image(sSh.x, sSh.y - 30, "bld_shop")
        .setDepth(sh.ix + sh.iy + 5);

    const shRing = this.add.circle(sSh.x, sSh.y, 44, 0xb75b5b, 0)
        .setStrokeStyle(2, 0xb75b5b, 0)
        .setDepth(sh.ix + sh.iy + 4);

    this.layerGroup.add(shImg);
    this.layerGroup.add(shRing);

    this.objects.push({
        ix:sh.ix,
        iy:sh.iy,
        kind:"shopstub",
        img:shImg,
        ring:shRing,
        lvlT:this.add.text(0, 0, "").setVisible(false),
        maxLvl:0,
        metaKey:null,
        nameKey:"bldShop"
    });

    this.layerGroup.add(this.objects[this.objects.length - 1].lvlT);

    /* --- СВЕЧИ --- */
    map.candles.forEach(([ix, iy]) => {
        const s = iso(ix, iy);
        const c = this.add.image(s.x, s.y - 8, "deco_campfire")
            .setScale(.6)
            .setDepth(ix + iy + 1);

        this.layerGroup.add(c);
    });

    /* --- ЛЕСТНИЦЫ --- */
    _buildLaddersFrom.call(this, map.ladders);
}

/* ============================================================
ПЕЩЕРЫ — диорама с водопадом и рекой
============================================================ */
function buildCavesLayer(){
    this.layerTweens = this.layerTweens || [];

    const map = HUB_MAPS.caves;
    const b = map.bounds;

    /* --- ФОН ДИОРАМЫ --- */
    const bg = this.add.rectangle(W/2, H/2, W, H, 0x050308)
        .setScrollFactor(0)
        .setDepth(-1000);

    this.layerGroup.add(bg);

    /* --- ТАЙЛЫ --- */
    for(let x = b.minIX; x <= b.maxIX; x++){
        for(let y = b.minIY; y <= b.maxIY; y++){
            const key = ((x + y) & 1) ? map.tileA : map.tileB;
            const s = iso(x, y);

            const img = this.add.image(s.x, s.y, key)
                .setDepth(x + y - 200);

            this.layerGroup.add(img);
        }
    }

    /* --- ВНЕШНИЕ СКАЛЫ / ГРАНИЦА ДИОРАМЫ --- */
    for(let x = b.minIX - 1; x <= b.maxIX + 1; x += 2){
        const top = iso(x, b.minIY - 1);
        const bottom = iso(x, b.maxIY + 1);

        const tImg = this.add.image(top.x, top.y - 12, "deco_cliff")
            .setDepth(x + b.minIY - 1 + 4)
            .setAlpha(.9);

        const bImg = this.add.image(bottom.x, bottom.y - 12, "deco_cliff")
            .setDepth(x + b.maxIY + 1 + 4)
            .setAlpha(.9);

        this.layerGroup.add(tImg);
        this.layerGroup.add(bImg);
    }

    for(let y = b.minIY; y <= b.maxIY; y += 2){
        const left = iso(b.minIX - 1, y);
        const right = iso(b.maxIX + 1, y);

        const lImg = this.add.image(left.x, left.y - 12, "deco_rock")
            .setDepth(b.minIX - 1 + y + 4)
            .setAlpha(.9);

        const rImg = this.add.image(right.x, right.y - 12, "deco_rock")
            .setDepth(b.maxIX + 1 + y + 4)
            .setAlpha(.9);

        this.layerGroup.add(lImg);
        this.layerGroup.add(rImg);
    }

    /* --- РЕКА --- */
    for(let x = b.minIX + 2; x <= b.maxIX - 2; x++){
        for(let y = -1; y <= 1; y++){
            if(y < b.minIY || y > b.maxIY) continue;

            const s = iso(x, y);
            const img = this.add.image(s.x, s.y, map.river.tile)
                .setDepth(x + y - 185);

            this.layerGroup.add(img);
        }
    }

    /* --- ВОДОПАД --- */
    for(let i = 0; i < map.waterfall.count; i++){
        const wx = map.waterfall.ix;
        const wy = map.waterfall.iy + i;
        const s = iso(wx, wy);

        const w = this.add.rectangle(s.x, s.y - 24, 34, 74, 0x6ec8ff, .5)
            .setStrokeStyle(2, 0x9ce8ff, .75)
            .setDepth(wx + wy + 5);

        const wl = this.add.rectangle(s.x - 7, s.y - 34, 5, 36, 0xffffff, .42)
            .setDepth(wx + wy + 6);

        this.layerGroup.add(w);
        this.layerGroup.add(wl);

        const tw = this.tweens.add({
            targets:[w, wl],
            alpha:{ from:.55, to:.95 },
            duration:700 + i * 120,
            yoyo:true,
            repeat:-1
        });

        this.layerTweens.push(tw);
    }

    /* --- ВНУТРЕННИЕ СТАЛАГМИТЫ / КАМНИ --- */
    const rocks = [
        [b.minIX + 2, b.minIY + 2],
        [b.maxIX - 2, b.minIY + 2],
        [b.minIX + 2, b.maxIY - 2],
        [b.maxIX - 2, b.maxIY - 2],
        [0, b.minIY + 1],
        [-5, b.maxIY - 2],
        [5, b.maxIY - 2]
    ];

    rocks.forEach(([ix, iy], i) => {
        const s = iso(ix, iy);
        const key = i % 2 ? "deco_rock" : "deco_cliff";

        const img = this.add.image(s.x, s.y - 14, key)
            .setDepth(ix + iy + 3)
            .setAlpha(.95);

        this.layerGroup.add(img);
    });

    /* --- 5 ДУХОВ --- */
    map.spirits.forEach(spData => {
        const sp = SPIRITS.find(s => s.id === spData.id);
        if(!sp) return;

        const s = iso(spData.ix, spData.iy);

        const img = this.add.image(s.x, s.y - 14, "spirit_" + sp.id)
            .setDepth(spData.ix + spData.iy + 3)
            .setAlpha(0.92);

        const ring = this.add.circle(s.x, s.y, 38, sp.color, 0)
            .setStrokeStyle(2, sp.color, 0)
            .setDepth(spData.ix + spData.iy + 2);

        const glow = this.add.circle(s.x, s.y + 8, 26, sp.color, .18)
            .setDepth(spData.ix + spData.iy + 1);

        this.layerGroup.add(img);
        this.layerGroup.add(ring);
        this.layerGroup.add(glow);

        const lvlT = this.add.text(s.x, s.y - 60, "", { fontSize:1 })
            .setDepth(0);

        this.layerGroup.add(lvlT);

        this.objects.push({
            ix:spData.ix,
            iy:spData.iy,
            kind:"spirit",
            spirit:sp,
            img,
            ring,
            lvlT,
            nameKey:null,
            maxLvl:0,
            metaKey:null
        });
    });

    /* --- АЛТАРЬ --- */
    const alt = map.altar;
    const sAlt = iso(alt.ix, alt.iy);

    const aImg = this.add.image(sAlt.x, sAlt.y - 32, "bld_altar")
        .setDepth(alt.ix + alt.iy + 4);

    const aRing = this.add.circle(sAlt.x, sAlt.y, 46, 0xb75b5b, 0)
        .setStrokeStyle(2, 0xb75b5b, 0)
        .setDepth(alt.ix + alt.iy + 3);

    this.layerGroup.add(aImg);
    this.layerGroup.add(aRing);

    const altLvl = this.add.text(0, 0, "").setVisible(false);
    this.layerGroup.add(altLvl);

    this.objects.push({
        ix:alt.ix,
        iy:alt.iy,
        kind:"altar",
        img:aImg,
        ring:aRing,
        lvlT:altLvl,
        nameKey:"bldAltar",
        maxLvl:0,
        metaKey:null
    });

    /* --- ТРЕНИРОВКА --- */
    const tr = map.training;
    const sTr = iso(tr.ix, tr.iy);

    const tImg = this.add.image(sTr.x, sTr.y - 32, "bld_training")
        .setDepth(tr.ix + tr.iy + 4);

    const tRing = this.add.circle(sTr.x, sTr.y, 46, 0x39d98a, 0)
        .setStrokeStyle(2, 0x39d98a, 0)
        .setDepth(tr.ix + tr.iy + 3);

    this.layerGroup.add(tImg);
    this.layerGroup.add(tRing);

    const trLvl = this.add.text(0, 0, "").setVisible(false);
    this.layerGroup.add(trLvl);

    this.objects.push({
        ix:tr.ix,
        iy:tr.iy,
        kind:"training",
        img:tImg,
        ring:tRing,
        lvlT:trLvl,
        nameKey:"bldTraining",
        maxLvl:0,
        metaKey:null
    });

    /* --- ФАКЕЛЫ --- */
    map.torches.forEach(([ix, iy]) => {
        const s = iso(ix, iy);

        const img = this.add.image(s.x, s.y - 16, "deco_torch")
            .setDepth(ix + iy + 1);

        const light = this.add.circle(s.x, s.y - 30, 40, 0xff9b3a, .12)
            .setDepth(ix + iy);

        this.layerGroup.add(img);
        this.layerGroup.add(light);
    });

    /* --- ВИНИЕТКА ДИОРАМЫ --- */
    const vg = this.add.graphics()
        .setScrollFactor(0)
        .setDepth(850);

    vg.fillStyle(0x000000, .34);
    vg.fillRect(0, 0, 110, H);
    vg.fillRect(W - 110, 0, 110, H);
    vg.fillRect(0, H - 80, W, 80);

    this.layerGroup.add(vg);

    /* --- ЛЕСТНИЦЫ --- */
    _buildLaddersFrom.call(this, map.ladders);
}

/* ============================================================
ЛЕСТНИЦЫ — общий код для всех слоёв
============================================================ */
function _buildLaddersFrom(ladders){
    if(!ladders) return;

    const put = (def, kind) => {
        if(!def) return;

        const s = iso(def.ix, def.iy);

        const img = this.add.image(s.x, s.y - 8, "ladder")
            .setDepth(def.ix + def.iy + 4);

        const ring = this.add.circle(s.x, s.y, 36, 0xffd98d, 0)
            .setStrokeStyle(2, 0xffd98d, 0)
            .setDepth(def.ix + def.iy + 3);

        this.layerGroup.add(img);
        this.layerGroup.add(ring);

        this.ladders.push({
            ix:def.ix,
            iy:def.iy,
            kind,
            targetLayer:def.targetLayer,
            txtKey:def.txtKey,
            img,
            ring
        });
    };

    put(ladders.up, "up");
    put(ladders.down, "down");
}