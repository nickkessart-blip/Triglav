(function(){
    "use strict";

    function ensureTexture(scene,key,w,h,draw){
        if(scene.textures.exists(key)) return;
        const g = scene.add.graphics();
        try{
            draw(g,w,h);
            g.generateTexture(key,w,h);
        }catch(err){
            console.error("[Triglav VFX] texture failed:", key, err);
        }
        g.destroy();
    }

    function diamond(g,w,h,fill,alpha){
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

    function ensureTextures(scene){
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

        ensureTexture(scene, "tile_arena_a", 64, 32,
            arenaTile(0x323943, 0x252b34, 0x8793a4, 0xaab6c8));
        ensureTexture(scene, "tile_arena_b", 64, 32,
            arenaTile(0x2d343e, 0x222831, 0x788697, 0x99a6b8));
        ensureTexture(scene, "tile_arena_dark_a", 64, 32,
            arenaTile(0x1d2a26, 0x15201d, 0x4f806c, 0x6ba98b));
        ensureTexture(scene, "tile_arena_dark_b", 64, 32,
            arenaTile(0x19251f, 0x121b18, 0x466b5c, 0x5d9a81));
        ensureTexture(scene, "tile_arena_boss_a", 64, 32,
            arenaTile(0x30223c, 0x21152a, 0xa777c7, 0xd18be8));
        ensureTexture(scene, "tile_arena_boss_b", 64, 32,
            arenaTile(0x281c32, 0x1c1224, 0x8b63a7, 0xb975d5));

        ensureTexture(scene, "arena_wall", 64, 80, (g,w,h) => {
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

        ensureTexture(scene, "vfx_dash_trail", 80, 24, (g,w,h) => {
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

        ensureTexture(scene, "vfx_crit", 96, 96, (g,w,h) => {
            const cx = w/2, cy = h/2;

            g.fillStyle(0xffb347, .35);
            g.fillCircle(cx, cy, 40);
            g.fillStyle(0xffd166, .55);
            g.fillCircle(cx, cy, 26);
            g.fillStyle(0xff8a00, .85);
            g.fillCircle(cx, cy, 14);

            for(let i = 0; i < 8; i++){
                const a = i * Math.PI / 4;
                const x1 = cx + Math.cos(a) * 16;
                const y1 = cy + Math.sin(a) * 16;
                const x2 = cx + Math.cos(a) * 44;
                const y2 = cy + Math.sin(a) * 44;
                g.lineStyle(4, 0xffb347, .85);
                g.lineBetween(x1, y1, x2, y2);
            }

            g.fillStyle(0xffffff, 1);
            g.fillCircle(cx, cy, 6);
        });

        ensureTexture(scene, "vfx_wall_slam", 128, 128, (g,w,h) => {
            const cx = w/2, cy = h/2;

            g.fillStyle(0xffffff, .15);
            g.fillCircle(cx, cy, 60);
            g.lineStyle(6, 0xfff0a0, .9);
            g.strokeCircle(cx, cy, 54);
            g.lineStyle(4, 0xffffff, .75);
            g.strokeCircle(cx, cy, 40);
            g.lineStyle(3, 0xffd166, .9);
            g.strokeCircle(cx, cy, 24);
            g.fillStyle(0xffffff, .9);
            g.fillCircle(cx, cy, 8);
        });

        ensureTexture(scene, "vfx_stun_icon", 28, 28, (g,w,h) => {
            g.fillStyle(0xfff0a0, .95);
            g.fillCircle(w/2, 8, 3);
            g.lineStyle(2, 0x000000, .9);
            g.strokeCircle(w/2, 8, 3);

            g.fillStyle(0xfff0a0, .95);
            g.fillCircle(8, h/2 + 4, 3);
            g.strokeCircle(8, h/2 + 4, 3);

            g.fillStyle(0xfff0a0, .95);
            g.fillCircle(w - 8, h/2 + 4, 3);
            g.strokeCircle(w - 8, h/2 + 4, 3);
        });
    }

    function createPlayerShadow(scene){
        if(!scene.p || !scene.p.o) return;
        const s = iso(scene.p.ix, scene.p.iy);
        scene.p.shadow = scene.add.ellipse(s.x,s.y+11,34,11,0x000000,.15)
            .setDepth(scene.p.ix+scene.p.iy+1);
        scene.p._lastShadowDSum = scene.p.ix + scene.p.iy;
    }

    function updatePlayerShadow(scene){
        if(!scene.p || !scene.p.shadow) return;
        const s = iso(scene.p.ix, scene.p.iy);
        const dsum = scene.p.ix + scene.p.iy;
        const shadow = scene.p.shadow;

        shadow.setPosition(s.x,s.y+11)
            .setAlpha(scene.p.hidden?.08:.15);

        if(scene.p._lastShadowDSum !== dsum){
            scene.p._lastShadowDSum = dsum;
            shadow.setDepth(dsum + 1);
        }
    }

    function createEnemyShadows(scene){
        if(!scene.enemies) return;
        scene.enemies.forEach(e=>{
            e.shadow = scene.add.ellipse(0,0,30,9,0x000000,.14)
                .setVisible(false).setActive(false).setDepth(2050);
            e._lastShadowDSum = -9999;
        });
    }

    function updateEnemyShadow(scene, e){
        if(!e.shadow) return;
        if(!e.active || e.dead){
            e.shadow.setVisible(false).setActive(false);
            return;
        }
        const s = iso(e.ix, e.iy);
        const dsum = e.ix + e.iy;

        e.shadow.setPosition(s.x,s.y+10)
            .setVisible(true).setActive(true);

        if(e._lastShadowDSum !== dsum){
            e._lastShadowDSum = dsum;
            e.shadow.setDepth(dsum + 1);
        }
    }

    function createDashTrails(scene){
        scene.dashTrails = [];
        for(let i=0;i<12;i++){
            const o = scene.add.image(0,0,"vfx_dash_trail")
                .setVisible(false).setActive(false).setDepth(2080);
            scene.dashTrails.push({o,active:false,life:0,maxLife:.13});
        }
    }

    function spawnDashTrail(scene){
        if(!scene.dashTrails || !scene.p || !scene.hero) return;
        const t = scene.dashTrails.find(x=>!x.active);
        if(!t) return;
        const s = iso(scene.p.ix, scene.p.iy);
        t.active = true;
        t.life = t.maxLife;
        t.o.setPosition(s.x,s.y-6)
            .setRotation(scene.p.faceAngle)
            .setTint(scene.hero.color || 0x8fd3ff)
            .setScale(.85).setAlpha(.45)
            .setVisible(true).setActive(true);
    }

    function updateDashTrails(scene, dt){
        if(!scene.dashTrails) return;
        scene.dashTrails.forEach(t=>{
            if(!t.active) return;
            t.life -= dt;
            const k = 1-(t.life/t.maxLife);
            t.o.setScale(.9+k*.2).setAlpha(.45*(1-k));
            if(t.life<=0){
                t.active=false;
                t.o.setVisible(false).setActive(false);
            }
        });
    }

    window.VFX = {
        ensureTextures,
        createPlayerShadow,
        updatePlayerShadow,
        createEnemyShadows,
        updateEnemyShadow,
        createDashTrails,
        spawnDashTrail,
        updateDashTrails
    };
})();