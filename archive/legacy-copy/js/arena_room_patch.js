/* =========================================================
ТРИГЛАВ v7.2 — PHASE 2: ROOM FOUNDATION

Добавляет поверх текущего v7.1.4 + Phase 0.5/1:
- Room archetypes: camera / lane;
- размеры S/M/L: 9 / 11 / 13;
- реальные границы комнаты;
- закрытые ворота/выходы;
- процедурные препятствия;
- 2.5D-объекты препятствий и тени;
- коллизии героя с препятствиями;
- коллизии врагов с препятствиями;
- базовую блокировку снарядов об препятствия;
- разные раскладки комнат.

НЕ добавляет:
- Wall Slam;
- волны;
- награды;
- двери-награды;
- новый RunManager.

Это отдельный patch-layer, чтобы Phase 2 можно было
тестировать и откатывать независимо.
========================================================= */
(function(){
    "use strict";

    if(typeof ArenaScene === "undefined"){
        console.error("[Triglav v7.2] ArenaScene not found");
        return;
    }

    const prev = {
        init: ArenaScene.prototype.init,
        create: ArenaScene.prototype.create,
        drawArena: ArenaScene.prototype.drawArena,
        drawDecor: ArenaScene.prototype.drawDecor,
        move: ArenaScene.prototype.move,
        enemyAI: ArenaScene.prototype.enemyAI,
        updateProjectiles: ArenaScene.prototype.updateProjectiles
    };

    const ROOM_CONFIG = {
        training: {
            archetype:"camera",
            size:9,
            exits:["top","bottom","left","right"],
            layout:"small"
        },
        lane: {
            archetype:"lane",
            size:11,
            exits:["left","right"],
            layout:"lane"
        },
        jungle_safe: {
            archetype:"camera",
            size:9,
            exits:["top","bottom","left","right"],
            layout:"small"
        },
        jungle_danger: {
            archetype:"camera",
            size:11,
            exits:["top","bottom","left","right"],
            layout:"medium"
        },
        boss: {
            archetype:"camera",
            size:13,
            exits:["top","bottom","left","right"],
            layout:"large"
        }
    };

    const OBSTACLE_INFO = {
        pillar:{ radius:.72, height:2.4, tex:"room_pillar" },
        barrel:{ radius:.50, height:1.1, tex:"room_barrel" },
        rock:{ radius:.62, height:1.0, tex:"room_rock" },
        rune:{ radius:.58, height:.2, tex:"room_rune" }
    };

    function ensureTexture(scene,key,w,h,draw){
        if(scene.textures.exists(key)) return;

        const g = scene.add.graphics();

        draw(g,w,h);

        g.generateTexture(key,w,h);
        g.destroy();
    }

    function ensureRoomTextures(scene){
        const floorA = scene.textures.exists("tile_arena_a")
            ? "tile_arena_a"
            : "tile_grass_a";

        const floorB = scene.textures.exists("tile_arena_b")
            ? "tile_arena_b"
            : "tile_grass_b";

        scene._roomFloorA = floorA;
        scene._roomFloorB = floorB;

        ensureTexture(scene,"room_wall",64,82,(g,w,h)=>{
            const cx=w/2;

            g.fillStyle(0x656d79,1);
            g.beginPath();
            g.moveTo(cx,0);
            g.lineTo(w,15);
            g.lineTo(cx,30);
            g.lineTo(0,15);
            g.closePath();
            g.fillPath();

            g.lineStyle(2,0x090b11,.95);
            g.strokePath();

            g.fillStyle(0x353d49,1);
            g.beginPath();
            g.moveTo(0,15);
            g.lineTo(cx,30);
            g.lineTo(w,15);
            g.lineTo(w,62);
            g.lineTo(cx,h);
            g.lineTo(0,62);
            g.closePath();
            g.fillPath();

            g.lineStyle(2,0x090b11,.95);
            g.strokePath();

            g.lineStyle(1,0x858e9e,.28);
            g.lineBetween(7,45,w-7,45);
            g.lineBetween(10,59,w-10,59);

            g.lineStyle(1.2,0x0c1018,.32);
            g.lineBetween(13,33,51,53);
            g.lineBetween(51,33,13,53);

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

            g.lineStyle(1,0xaab2bf,.25);
            g.lineBetween(18,27,35,27);
            g.lineBetween(18,44,35,44);
            g.lineBetween(18,61,35,61);

            g.lineStyle(1.2,0x242a33,.65);
            g.lineBetween(23,18,23,75);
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
            g.moveTo(4,34);
            g.lineTo(10,17);
            g.lineTo(24,7);
            g.lineTo(42,13);
            g.lineTo(50,30);
            g.lineTo(37,41);
            g.lineTo(17,43);
            g.closePath();
            g.fillPath();

            g.lineStyle(2,0x10131a,.9);
            g.strokePath();

            g.lineStyle(1.2,0x99a2b1,.22);
            g.lineBetween(13,21,24,13);
            g.lineBetween(31,17,41,27);
            g.lineBetween(21,35,34,32);
        });

        ensureTexture(scene,"room_rune",58,30,(g,w,h)=>{
            g.fillStyle(0x000000,.12);
            g.fillEllipse(w/2,h/2,46,12);

            g.lineStyle(2,0x8fd3ff,.52);
            g.beginPath();
            g.moveTo(8,15);
            g.lineTo(29,5);
            g.lineTo(50,15);
            g.lineTo(29,25);
            g.closePath();
            g.strokePath();

            g.lineStyle(1,0xd18bff,.4);
            g.lineBetween(22,14,29,8);
            g.lineBetween(29,8,36,14);
            g.lineBetween(29,8,29,20);
        });
    }

    function buildObstacleList(scene, layout){
        if(layout === "lane"){
            return [
                [-5,-4,"pillar"],
                [-5,-1,"pillar"],
                [-5,2,"rock"],
                [5,-2,"pillar"],
                [5,1,"pillar"],
                [5,4,"rock"],
                [-2,0,"barrel"],
                [2,0,"barrel"]
            ];
        }

        if(layout === "medium"){
            return [
                [-4,-3,"pillar"],
                [4,-3,"pillar"],
                [-4,3,"pillar"],
                [4,3,"pillar"],
                [-2,0,"barrel"],
                [2,0,"barrel"],
                [0,-3,"rock"],
                [0,3,"rock"]
            ];
        }

        if(layout === "large"){
            return [
                [-5,-4,"pillar"],
                [5,-4,"pillar"],
                [-5,4,"pillar"],
                [5,4,"pillar"],
                [-2,-1,"rock"],
                [2,-1,"rock"],
                [-2,3,"barrel"],
                [2,4,"barrel"],
                [0,-4,"rock"],
                [0,5,"rock"]
            ];
        }

        return [
            [-3,-2,"pillar"],
            [3,-2,"pillar"],
            [-3,2,"rock"],
            [3,2,"rock"],
            [0,-3,"barrel"],
            [0,3,"barrel"]
        ];
    }

    function isNearSpawn(scene,ix,iy){
        if(Math.hypot(ix,iy)<1.55) return true;

        const list=scene.preset?.enemies||[];

        return list.some(e =>
            Math.hypot(ix-e[1],iy-e[2])<.95
        );
    }

    function makeRoomSpec(nodeType){
        return ROOM_CONFIG[nodeType] || ROOM_CONFIG.training;
    }

    ArenaScene.prototype.init = function(data){
        prev.init.call(this,data);

        this.roomSpec = makeRoomSpec(this.nodeType);
        this.ARENA = this.roomSpec.size;
    };

    ArenaScene.prototype.create = function(){
        ensureRoomTextures(this);

        const result = prev.create.call(this);

        this.initRoomCollisionData();

        return result;
    };

    ArenaScene.prototype.initRoomCollisionData = function(){
        this.roomObstacles = this.roomObstacles || [];
        this.roomObstacleCells = this.roomObstacleCells || [];
    };

    ArenaScene.prototype.drawArena = function(){
        ensureRoomTextures(this);

        this.cameras.main.setBackgroundColor(
            this.preset.bg || "#081016"
        );

        const N=this.ARENA;

        const back=this.add.graphics()
            .setDepth(-2000);

        back.fillStyle(0x02050a,1);

        back.fillPoints([
            {x:W/2,y:H/2-(N+1)*TILE_Y},
            {x:W/2+(N+1)*TILE_X,y:H/2},
            {x:W/2,y:H/2+(N+1)*TILE_Y},
            {x:W/2-(N+1)*TILE_X,y:H/2}
        ],true);

        let floorA=this._roomFloorA;
        let floorB=this._roomFloorB;

        if(
            this.nodeType === "boss" &&
            this.textures.exists("tile_arena_boss_a")
        ){
            floorA="tile_arena_boss_a";
            floorB="tile_arena_boss_b";
        }
        else if(
            this.nodeType === "jungle_danger" &&
            this.textures.exists("tile_arena_dark_a")
        ){
            floorA="tile_arena_dark_a";
            floorB="tile_arena_dark_b";
        }

        for(let x=-N;x<=N;x++){
            for(let y=-N;y<=N;y++){
                const s=iso(x,y);

                this.add.image(
                    s.x,
                    s.y,
                    ((x+y)&1)?floorA:floorB
                ).setDepth(x+y-1200);
            }
        }

        this.roomObstacles=[];
        this.roomObstacleCells=[];

        const layout=this.roomSpec.layout;
        const raw=buildObstacleList(this,layout);

        raw.forEach(([ix,iy,type])=>{
            if(Math.abs(ix)>=N-1 || Math.abs(iy)>=N-1) return;
            if(isNearSpawn(this,ix,iy)) return;

            const info=OBSTACLE_INFO[type]||OBSTACLE_INFO.rock;
            const s=iso(ix,iy);

            const shadow=this.add.ellipse(
                s.x,
                s.y+3,
                38,
                10,
                0x000000,
                .18
            ).setDepth(ix+iy-1);

            const o=this.add.image(
                s.x,
                s.y-info.height*10,
                info.tex
            ).setDepth(ix+iy+2);

            if(type==="pillar"){
                o.setTint(
                    this.nodeType==="boss"
                        ? 0x817090
                        : 0x6f7888
                );
            }

            if(type==="rock"){
                o.setTint(
                    this.nodeType==="jungle_danger"
                        ? 0x4c685b
                        : 0x777f8d
                );
            }

            if(type==="barrel"){
                o.setTint(
                    this.nodeType==="boss"
                        ? 0x6b4e70
                        : 0x9b7045
                );
            }

            this.roomObstacles.push({
                ix,
                iy,
                type,
                radius:info.radius,
                object:o,
                shadow
            });

            this.roomObstacleCells.push({
                ix,
                iy,
                radius:info.radius
            });
        });

        this.roomGates=[];

        const gates=this.roomSpec.exits||[];

        const drawWallEdge=(side,index)=>{
            let ix,iy;

            if(side==="top"){
                ix=index;
                iy=-N;
            }
            else if(side==="bottom"){
                ix=index;
                iy=N;
            }
            else if(side==="left"){
                ix=-N;
                iy=index;
            }
            else{
                ix=N;
                iy=index;
            }

            const s=iso(ix,iy);

            const isGate=(
                (side==="top" || side==="bottom") && index===0
            ) || (
                (side==="left" || side==="right") && index===0
            );

            if(isGate && gates.includes(side)) return;

            const wall=this.add.image(
                s.x,
                s.y+12,
                "room_wall"
            )
            .setOrigin(.5,1)
            .setDepth(ix+iy+100);

            if(side==="left" || side==="bottom"){
                wall.setTint(0x727987);
            }else{
                wall.setTint(0x5d6674);
            }
        };

        for(let i=-N;i<=N;i++){
            drawWallEdge("top",i);
            drawWallEdge("bottom",i);
            drawWallEdge("left",i);
            drawWallEdge("right",i);
        }

        gates.forEach(side=>{
            let ix=0;
            let iy=0;

            if(side==="top") iy=-N;
            if(side==="bottom") iy=N;
            if(side==="left") ix=-N;
            if(side==="right") ix=N;

            const s=iso(ix,iy);

            const g=this.add.image(
                s.x,
                s.y-4,
                "room_gate"
            )
            .setDepth(ix+iy+120)
            .setAlpha(.92);

            if(side==="top") g.setRotation(Math.PI);
            if(side==="left") g.setRotation(-Math.PI/2);
            if(side==="right") g.setRotation(Math.PI/2);

            this.roomGates.push({
                side,
                ix,
                iy,
                o:g,
                closed:true
            });
        });
    };

    ArenaScene.prototype.drawDecor = function(){
        prev.drawDecor.call(this);

        if(!this.roomObstacles) return;

        const N=this.ARENA;

        const edge=this.add.graphics()
            .setDepth(-900);

        edge.lineStyle(3,0x000000,.24);

        edge.beginPath();

        edge.moveTo(
            W/2,
            H/2-(N+1)*TILE_Y
        );

        edge.lineTo(
            W/2+(N+1)*TILE_X,
            H/2
        );

        edge.lineTo(
            W/2,
            H/2+(N+1)*TILE_Y
        );

        edge.lineTo(
            W/2-(N+1)*TILE_X,
            H/2
        );

        edge.closePath();
        edge.strokePath();
    };

    ArenaScene.prototype.isRoomBlocked = function(ix,iy,r=.45){
        const N=this.ARENA;

        if(
            ix < -N+.58+r ||
            ix > N-.58-r ||
            iy < -N+.58+r ||
            iy > N-.58-r
        ){
            return true;
        }

        if(!this.roomObstacleCells) return false;

        for(const o of this.roomObstacleCells){
            const rr=o.radius+r;

            if(
                Math.hypot(
                    ix-o.ix,
                    iy-o.iy
                ) < rr
            ){
                return true;
            }
        }

        return false;
    };

    ArenaScene.prototype.move = function(dt){
        const beforeX=this.p.ix;
        const beforeY=this.p.iy;

        prev.move.call(this,dt);

        const px=this.p.ix;
        const py=this.p.iy;

        if(this.isRoomBlocked(px,py,.38)){
            this.p.ix=px;
            this.p.iy=beforeY;

            if(this.isRoomBlocked(
                this.p.ix,
                this.p.iy,
                .38
            )){
                this.p.ix=beforeX;
                this.p.iy=beforeY;
            }
        }

        if(this.isRoomBlocked(
            this.p.ix,
            this.p.iy,
            .38
        )){
            this.p.ix=beforeX;
            this.p.iy=beforeY;
        }
    };

    ArenaScene.prototype.enemyAI = function(e,dt){
        const beforeX=e.ix;
        const beforeY=e.iy;

        prev.enemyAI.call(this,e,dt);

        if(!e.active || e.dead) return;

        if(this.isRoomBlocked(
            e.ix,
            e.iy,
            .38
        )){
            e.ix=beforeX;
            e.iy=beforeY;
            this.positionEnemy(e);
        }
    };

    ArenaScene.prototype.updateProjectiles = function(dt){
        if(!this.projectiles){
            return prev.updateProjectiles.call(this,dt);
        }

        this.projectiles.forEach(p=>{
            if(!p.active) return;

            p.life-=dt;

            p.x+=p.vx*dt*4;
            p.y+=p.vy*dt*4;

            if(this.isRoomBlocked(p.x,p.y,.08)){
                p.active=false;
                p.o.setVisible(false).setActive(false);
                return;
            }

            const s=iso(p.x,p.y);

            p.o.setPosition(
                s.x,
                s.y-8
            );

            if(p.team===0){
                const e=this.enemies.find(e=>
                    e.active &&
                    !e.dead &&
                    Math.hypot(
                        e.ix-p.x,
                        e.iy-p.y
                    ) < .7
                );

                if(e){
                    this.hitEnemy(
                        e,
                        p.damage,
                        true
                    );

                    p.life=0;
                }
            }
            else{
                if(
                    Math.hypot(
                        this.p.ix-p.x,
                        this.p.iy-p.y
                    ) < .7
                ){
                    this.damagePlayer(p.damage);
                    p.life=0;
                }
            }

            if(p.life<=0){
                p.active=false;
                p.o.setVisible(false).setActive(false);
            }
        });
    };

    console.log(
        "[Triglav v7.2] Phase 2 Room Foundation loaded"
    );
})();