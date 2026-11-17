(function(){
    "use strict";

    const SCALE = 10;

    const PLAYER_BODY_R = 0.5;
    const ENEMY_BODY_R  = 0.5;
    const WALL_THICKNESS = 1.2;
    const GATE_WIDTH = 1.0;

    function makeDynamicBody(scene, ix, iy, radius){
        const side = Math.max(4, radius * 2 * SCALE);
        const c = scene.add.rectangle(
            ix * SCALE, iy * SCALE,
            side, side,
            0x000000, 0
        );
        c.setVisible(false);
        scene.physics.add.existing(c);
        c.body.setCircle(side/2);
        return c;
    }

    function createPlayerBody(scene, player){
        const c = makeDynamicBody(scene, player.ix, player.iy, PLAYER_BODY_R);
        c.body.setCollideWorldBounds(true);
        player.bodyProxy = c;
        return c;
    }

    function createEnemyBody(scene, enemy){
        if(!scene.physics || !scene.physics.world) return null;
        const d = (typeof ENEMIES !== "undefined" && ENEMIES[enemy.type]) || { r: 1 };
        const r = (d.r || 1) * ENEMY_BODY_R;
        const c = makeDynamicBody(scene, enemy.ix, enemy.iy, r);
        c.body.enable = true;
        enemy.bodyProxy = c;
        return c;
    }

    function _addHorizontalWall(group, scene, y, isGated){
        const T = WALL_THICKNESS * SCALE;
        const half = group.halfUnits;
        const size = half * 2;
        const hg = (GATE_WIDTH * SCALE) / 2;
        const segLen = half - hg;

        if(isGated){
            const lx = -hg - segLen / 2;
            const rx = hg + segLen / 2;
            group.add(scene.add.rectangle(lx, y, segLen, T, 0x000000, 0));
            group.add(scene.add.rectangle(rx, y, segLen, T, 0x000000, 0));
        }else{
            group.add(scene.add.rectangle(0, y, size, T, 0x000000, 0));
        }
    }

    function _addVerticalWall(group, scene, x, isGated){
        const T = WALL_THICKNESS * SCALE;
        const half = group.halfUnits;
        const size = half * 2;
        const hg = (GATE_WIDTH * SCALE) / 2;
        const segLen = half - hg;

        if(isGated){
            const ty = -hg - segLen / 2;
            const by = hg + segLen / 2;
            group.add(scene.add.rectangle(x, ty, T, segLen, 0x000000, 0));
            group.add(scene.add.rectangle(x, by, T, segLen, 0x000000, 0));
        }else{
            group.add(scene.add.rectangle(x, 0, T, size, 0x000000, 0));
        }
    }

    function createBoundaries(scene, N, gateSides){
        const group = scene.physics.add.staticGroup();
        const half = (N + 1.5) * SCALE;
        group.halfUnits = half;

        const sides = gateSides || [];

        _addHorizontalWall(group, scene, -half, sides.indexOf("top") >= 0);
        _addHorizontalWall(group, scene,  half, sides.indexOf("bottom") >= 0);
        _addVerticalWall(group, scene, -half, sides.indexOf("left") >= 0);
        _addVerticalWall(group, scene,  half, sides.indexOf("right") >= 0);

        delete group.halfUnits;

        return group;
    }

    function createWallLineBodies(scene, walls, N){
        const group = scene.physics.add.staticGroup();
        const T = WALL_THICKNESS * SCALE;

        walls.forEach(w => {
            if(!w.solid) return;

            const from = Math.min(w.from, w.to);
            const to   = Math.max(w.from, w.to);
            const len  = (to - from + 1) * SCALE;
            const mid  = ((from + to) / 2) * SCALE;

            let cx, cy, ww, hh;

            if(w.side === "top"){
                cx = mid; cy = -N * SCALE;
                ww = len; hh = T;
            }else if(w.side === "bottom"){
                cx = mid; cy = N * SCALE;
                ww = len; hh = T;
            }else if(w.side === "left"){
                cx = -N * SCALE; cy = mid;
                ww = T; hh = len;
            }else{
                cx = N * SCALE; cy = mid;
                ww = T; hh = len;
            }

            const rect = scene.add.rectangle(cx, cy, ww, hh, 0x000000, 0);
            group.add(rect);
        });

        return group;
    }

    function createGateBody(scene, gate){
        if(!scene.physics || !scene.physics.world) return null;

        const T = WALL_THICKNESS * SCALE;
        const W = GATE_WIDTH * SCALE;

        let w, h;

        if(gate.side === "top" || gate.side === "bottom"){
            w = W; h = T;
        }else{
            w = T; h = W;
        }

        const rect = scene.add.rectangle(
            gate.ix * SCALE,
            gate.iy * SCALE,
            w, h, 0x000000, 0
        );
        scene.physics.add.existing(rect, true);
        rect.body.enable = !!gate.closed;
        gate.bodyProxy = rect;
        return rect;
    }

    function setGateCollision(gate, on){
        if(!gate || !gate.bodyProxy || !gate.bodyProxy.body) return;
        gate.bodyProxy.body.enable = !!on;
    }

    function createObstacleBodies(scene, obstacles){
        const group = scene.physics.add.staticGroup();

        obstacles.forEach(o => {
            const r = Math.max(0.2, o.radius || 0.5);
            const side = r * 2 * SCALE;
            const rect = scene.add.rectangle(
                o.ix * SCALE, o.iy * SCALE,
                side, side,
                0x000000, 0
            );
            group.add(rect);
            if(o.type !== 'pillar')rect.body.setCircle(side/2);
        });

        return group;
    }

    function syncFromBody(entity, bodyProxy){
        const body = bodyProxy.body;
        if(!body) return;
        entity.ix = body.center.x / SCALE;
        entity.iy = body.center.y / SCALE;
    }

    function applyVelocity(entity, dix, diy){
        if(!entity.bodyProxy || !entity.bodyProxy.body) return;
        entity.bodyProxy.body.setVelocity(dix * SCALE, diy * SCALE);
    }

    function teleportPlayer(player, ix, iy){
        if(!player.bodyProxy || !player.bodyProxy.body) return;
        player.bodyProxy.body.reset(ix * SCALE, iy * SCALE);
    }

    function teleportEnemy(enemy, ix, iy, radius){
        if(!enemy.bodyProxy || !enemy.bodyProxy.body) return;
        const body = enemy.bodyProxy.body;

        if(radius){
            const side = Math.max(4, radius * 2 * SCALE);
            if(body.width !== side || body.height !== side){
                body.setSize(side, side, true);
                body.setCircle(side/2,(enemy.bodyProxy.width-side)/2,(enemy.bodyProxy.height-side)/2);
            }
        }

        body.reset(ix * SCALE, iy * SCALE);
        body.enable = true;
    }

    window.Physics = {
        SCALE,
        PLAYER_BODY_R,
        ENEMY_BODY_R,
        WALL_THICKNESS,
        GATE_WIDTH,
        createPlayerBody,
        createEnemyBody,
        createBoundaries,
        createWallLineBodies,
        createGateBody,
        setGateCollision,
        createObstacleBodies,
        syncFromBody,
        applyVelocity,
        teleportPlayer,
        teleportEnemy
    };
})();
