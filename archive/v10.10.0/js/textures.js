/* =========================================================
   ТРИГЛАВ v10.9.0 — textures.js
   Phase 2.2: тайлы и декор биомов (swamp/stone/ice).
   ========================================================= */

(function(){
"use strict";

const OUT = 0x0a0a14;
const OW  = 3;
const OW2 = 2;

const PAL = {
    skin:0xf5e3c8, skinD:0xd8b48a,
    bone:0xefe6d2, bone2:0xe0d8c0,
    shadow:0x1a1230,
    blue:0x4f8cff, blueD:0x2b5ba8,
    purple:0xb05cff, purpleD:0x6e2fa8,
    green:0x39d98a, greenD:0x1f7a4a,
    cyan:0x24b9d6, cyanD:0x156e80,
    maggot:0xd8d2be, maggotD:0xa39e88,
    red:0xb94b4b, redD:0x7c2b2b,
    orange:0xe59b42, orangeD:0xa86520,
    orangeR:0xc96c45, orangeRD:0x8a3f20,
    violet:0x9b5de5, violetD:0x5c2fa8,
    bossP:0x9f4edd, bossPD:0x5a2b8a,
    gold:0xffd98d, goldD:0xbf9240,
    stone:0x5c5c66, stoneD:0x38383f,
    wood:0x6a4a2a, woodD:0x3f2915,
    fire:0xff7b3a, fireY:0xffd166,
    blood:0xc0392b,
    water:0x2a6a8a, waterD:0x1a4a6a
};

/* =========================================================
   Phase 2.1.2 — темы биомов (для врагов и боссов)
   ========================================================= */
const REGION_THEMES = {
    forest: {
        enemy: {
            body:0xb94b4b, bodyD:0x7c2b2b,
            accent:0xe0d8c0,
            deco: null
        },
        boss: {
            body:0x9f4edd, bodyD:0x5a2b8a,
            accent:0xe0d8e8, skin:0xf5e3c8,
            deco: null
        }
    },
    swamp: {
        enemy: {
            body:0x4a8a5a, bodyD:0x2a5a3a,
            accent:0xd8f0d8,
            deco: (g) => {
                g.fillStyle(0x8aff8a, .78);
                g.fillCircle(20, 46, 2.5);
                g.fillCircle(44, 44, 2.0);
                g.fillCircle(32, 52, 1.8);
                g.fillCircle(14, 38, 1.6);
            }
        },
        boss: {
            body:0x2a6a4a, bodyD:0x1a4028,
            accent:0x8aff8a, skin:0xa8d8a8,
            deco: (g) => {
                g.fillStyle(0x8aff8a, .72);
                g.fillCircle(16, 52, 2.5);
                g.fillCircle(48, 50, 2.0);
                g.fillCircle(24, 58, 1.6);
                g.fillCircle(40, 56, 1.8);
                g.lineStyle(1.5, 0x6a9a6a, .7);
                g.strokeCircle(40, 30, 4);
            }
        }
    },
    stone: {
        enemy: {
            body:0x8a8a9a, bodyD:0x5a5a6a,
            accent:0xd8d8e0,
            deco: (g) => {
                g.lineStyle(1.5, 0x2a2a3a, .85);
                g.lineBetween(24, 32, 30, 38);
                g.lineBetween(34, 30, 40, 36);
                g.lineBetween(28, 44, 36, 48);
                g.lineBetween(16, 24, 20, 28);
            }
        },
        boss: {
            body:0x7a7a8a, bodyD:0x3a3a4a,
            accent:0xc8c8d0, skin:0xc0c0c8,
            deco: (g) => {
                g.lineStyle(1.6, 0x2a2a3a, .9);
                g.lineBetween(24, 30, 30, 38);
                g.lineBetween(36, 26, 42, 34);
                g.lineBetween(20, 46, 32, 52);
                g.lineBetween(38, 48, 46, 52);
                g.fillStyle(0x5a5a6a, .55);
                g.fillCircle(22, 56, 3);
                g.fillCircle(44, 54, 2.5);
            }
        }
    },
    ice: {
        enemy: {
            body:0x8ad8e8, bodyD:0x4a88a8,
            accent:0xe0f8ff,
            deco: (g) => {
                g.fillStyle(0xc8f0ff, .92);
                g.fillTriangle(16, 20, 20, 10, 24, 20);
                g.fillTriangle(40, 22, 44, 12, 48, 22);
                g.fillTriangle(26, 12, 30, 4, 34, 12);
            }
        },
        boss: {
            body:0x5ab8d8, bodyD:0x2a6888,
            accent:0xc8f0ff, skin:0xd8f0ff,
            deco: (g) => {
                g.fillStyle(0xc8f0ff, .95);
                g.fillTriangle(14, 22, 18, 6, 22, 22);
                g.fillTriangle(26, 18, 32, 2, 38, 18);
                g.fillTriangle(42, 22, 46, 8, 50, 22);
                g.fillStyle(0xe0f8ff, .7);
                g.fillCircle(16, 52, 1.8);
                g.fillCircle(48, 50, 1.6);
                g.fillCircle(30, 58, 1.5);
            }
        }
    }
};

/* =========================================================
   ХЕЛПЕРЫ
   ========================================================= */
function mk(scene, key, w, h, draw){
    if(!scene || !scene.textures || scene.textures.exists(key)) return;
    let g = null;
    try{
        g = scene.add.graphics();
        draw(g, w, h);
        g.generateTexture(key, w, h);
    }catch(e){ console.warn("[tex] fail:", key, e); }
    if(g) g.destroy();
}

function body(g, cx, cy, rx, ry, fill, ow){
    g.fillStyle(fill, 1);
    g.fillEllipse(cx, cy, rx*2, ry*2);
    g.lineStyle(ow||OW, OUT, 1);
    g.strokeEllipse(cx, cy, rx*2, ry*2);
}

function head(g, cx, cy, r, fill, ow){
    g.fillStyle(fill, 1);
    g.fillCircle(cx, cy, r);
    g.lineStyle(ow||OW, OUT, 1);
    g.strokeCircle(cx, cy, r);
}

function eyes(g, cx, cy, r, angry){
    const dx = r*1.05, eR = r, pR = Math.max(1.6, r*0.42);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(cx-dx, cy, eR);
    g.fillCircle(cx+dx, cy, eR);
    g.lineStyle(2, OUT, 1);
    g.strokeCircle(cx-dx, cy, eR);
    g.strokeCircle(cx+dx, cy, eR);
    g.fillStyle(OUT, 1);
    g.fillCircle(cx-dx, cy, pR);
    g.fillCircle(cx+dx, cy, pR);
    if(angry){
        g.lineStyle(2, OUT, 1);
        g.lineBetween(cx-dx-eR, cy-eR*1.05, cx-dx+eR*0.9, cy-eR*0.55);
        g.lineBetween(cx+dx-eR*0.9, cy-eR*0.55, cx+dx+eR, cy-eR*1.05);
    }
}

function horns(g, cx, cy, spread, h, fill){
    g.fillStyle(fill, 1);
    g.lineStyle(OW, OUT, 1);
    g.beginPath();
    g.moveTo(cx-spread, cy);
    g.lineTo(cx-spread-h*0.35, cy-h*0.55);
    g.lineTo(cx-spread*0.35, cy-h);
    g.lineTo(cx-spread*0.15, cy-h*0.25);
    g.closePath(); g.fillPath(); g.strokePath();
    g.beginPath();
    g.moveTo(cx+spread, cy);
    g.lineTo(cx+spread+h*0.35, cy-h*0.55);
    g.lineTo(cx+spread*0.35, cy-h);
    g.lineTo(cx+spread*0.15, cy-h*0.25);
    g.closePath(); g.fillPath(); g.strokePath();
}

function hood(g, cx, cy, r, fill){
    g.fillStyle(fill, 1);
    g.beginPath();
    g.arc(cx, cy, r, Math.PI, 0, false);
    g.closePath(); g.fillPath();
    g.lineStyle(OW, OUT, 1);
    g.beginPath();
    g.arc(cx, cy, r, Math.PI, 0, false);
    g.strokePath();
    g.lineBetween(cx-r, cy, cx+r, cy);
}

function sword(g, x, y, len, bladeW, color){
    const half = bladeW/2;
    g.fillStyle(color||0xc8c8d0, 1);
    g.fillRect(x-half, y, bladeW, len);
    g.lineStyle(OW2, OUT, 1);
    g.strokeRect(x-half, y, bladeW, len);
    g.fillStyle(color||0xc8c8d0, 1);
    g.fillTriangle(x-half, y, x+half, y, x, y-8);
    g.lineStyle(OW2, OUT, 1);
    g.strokeTriangle(x-half, y, x+half, y, x, y-8);
    g.fillStyle(PAL.gold, 1);
    g.fillRect(x-half*3, y+len, bladeW*3, 4);
    g.lineStyle(OW2, OUT, 1);
    g.strokeRect(x-half*3, y+len, bladeW*3, 4);
    g.fillStyle(PAL.wood, 1);
    g.fillRect(x-half, y+len+4, bladeW, 8);
    g.lineStyle(OW2, OUT, 1);
    g.strokeRect(x-half, y+len+4, bladeW, 8);
}

function diamond(g, w, h, fill, strokeColor, alpha){
    const cx = w/2, cy = h/2;
    g.fillStyle(fill, alpha??1);
    g.beginPath();
    g.moveTo(cx, 0); g.lineTo(w, cy);
    g.lineTo(cx, h); g.lineTo(0, cy);
    g.closePath(); g.fillPath();
    if(strokeColor!==null && strokeColor!==undefined){
        g.lineStyle(1, strokeColor, 1);
        g.beginPath();
        g.moveTo(cx, 0); g.lineTo(w, cy);
        g.lineTo(cx, h); g.lineTo(0, cy);
        g.closePath(); g.strokePath();
    }
}

/* =========================================================
   HEROES
   ========================================================= */
function heroWarrior(g){
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(32, 58, 36, 8);
    body(g, 24, 50, 6, 9, PAL.blueD);
    body(g, 40, 50, 6, 9, PAL.blueD);
    body(g, 32, 38, 15, 15, PAL.blue);
    body(g, 16, 32, 7, 7, PAL.gold);
    body(g, 48, 32, 7, 7, PAL.gold);
    head(g, 32, 20, 11, PAL.skin);
    g.fillStyle(PAL.blue, 1);
    g.beginPath();
    g.arc(32, 20, 12, Math.PI*1.05, Math.PI*1.95, false);
    g.closePath(); g.fillPath();
    g.lineStyle(OW, OUT, 1);
    g.beginPath();
    g.arc(32, 20, 12, Math.PI*1.05, Math.PI*1.95, false);
    g.strokePath();
    horns(g, 32, 12, 12, 10, PAL.gold);
    eyes(g, 32, 21, 3.2, false);
    sword(g, 48, 5, 24, 3, 0xd8d8e0);
}

function heroAssassin(g){
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(32, 58, 30, 7);
    body(g, 27, 51, 5, 8, PAL.purpleD);
    body(g, 37, 51, 5, 8, PAL.purpleD);
    body(g, 32, 40, 11, 13, PAL.purple);
    g.fillStyle(PAL.purpleD, 1);
    g.beginPath();
    g.moveTo(20, 30); g.lineTo(44, 30);
    g.lineTo(48, 56); g.lineTo(16, 56);
    g.closePath(); g.fillPath();
    g.lineStyle(OW2, OUT, 0.7);
    g.strokePath();
    head(g, 32, 22, 10, PAL.skin);
    hood(g, 32, 24, 12, PAL.purpleD);
    g.fillStyle(0xd18bff, 1);
    g.fillCircle(28, 22, 2.2);
    g.fillCircle(36, 22, 2.2);
    g.lineStyle(1.5, OUT, 1);
    g.strokeCircle(28, 22, 2.2);
    g.strokeCircle(36, 22, 2.2);
    g.fillStyle(0xe0e0e8, 1);
    g.fillTriangle(14, 40, 20, 44, 16, 24);
    g.lineStyle(OW2, OUT, 1);
    g.strokeTriangle(14, 40, 20, 44, 16, 24);
    g.fillTriangle(50, 40, 44, 44, 48, 24);
    g.strokeTriangle(50, 40, 44, 44, 48, 24);
}

function heroArcher(g){
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(32, 58, 30, 7);
    body(g, 27, 50, 5, 8, PAL.greenD);
    body(g, 37, 50, 5, 8, PAL.greenD);
    body(g, 32, 39, 12, 13, PAL.green);
    head(g, 32, 22, 10, PAL.skin);
    hood(g, 32, 24, 11, PAL.greenD);
    eyes(g, 32, 23, 3);
    g.lineStyle(4, PAL.woodD, 1);
    g.beginPath();
    g.arc(48, 38, 12, -Math.PI*0.6, Math.PI*0.6);
    g.strokePath();
    g.lineStyle(1.5, 0xf0e0c0, 0.9);
    g.lineBetween(48+12*Math.cos(-Math.PI*0.6), 38+12*Math.sin(-Math.PI*0.6),
                  48+12*Math.cos(Math.PI*0.6), 38+12*Math.sin(Math.PI*0.6));
    g.fillStyle(PAL.wood, 1);
    g.fillRect(12, 30, 8, 18);
    g.lineStyle(OW2, OUT, 1);
    g.strokeRect(12, 30, 8, 18);
    g.fillStyle(0xf0e0c0, 1);
    g.fillRect(13, 26, 1.5, 6);
    g.fillRect(17, 26, 1.5, 6);
}

function heroSupport(g){
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(32, 58, 38, 8);
    body(g, 23, 50, 7, 9, PAL.cyanD);
    body(g, 41, 50, 7, 9, PAL.cyanD);
    body(g, 32, 38, 17, 16, PAL.cyan);
    head(g, 32, 20, 11, PAL.skin);
    g.fillStyle(PAL.cyanD, 1);
    g.beginPath();
    g.arc(32, 20, 12, Math.PI*1.05, Math.PI*1.95, false);
    g.closePath(); g.fillPath();
    g.lineStyle(OW, OUT, 1);
    g.beginPath();
    g.arc(32, 20, 12, Math.PI*1.05, Math.PI*1.95, false);
    g.strokePath();
    eyes(g, 32, 21, 3.2);
    g.fillStyle(0x506a80, 1);
    g.fillRect(0, 22, 14, 28);
    g.lineStyle(OW, OUT, 1);
    g.strokeRect(0, 22, 14, 28);
    g.lineStyle(2, PAL.gold, 1);
    g.lineBetween(7, 26, 7, 46);
    g.lineBetween(2, 36, 12, 36);
    g.fillStyle(PAL.wood, 1);
    g.fillRect(52, 30, 4, 22);
    g.lineStyle(OW2, OUT, 1);
    g.strokeRect(52, 30, 4, 22);
    g.fillStyle(PAL.stone, 1);
    g.fillRect(46, 22, 16, 12);
    g.lineStyle(OW2, OUT, 1);
    g.strokeRect(46, 22, 16, 12);
}

function heroMage(g){
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(32, 58, 30, 7);
    g.fillStyle(PAL.maggot, 1);
    g.beginPath();
    g.moveTo(32, 20); g.lineTo(48, 58); g.lineTo(16, 58);
    g.closePath(); g.fillPath();
    g.lineStyle(OW, OUT, 1);
    g.strokePath();
    head(g, 32, 22, 10, PAL.bone2);
    g.fillStyle(PAL.shadow, 1);
    g.fillCircle(28, 22, 3);
    g.fillCircle(36, 22, 3);
    g.lineStyle(1.5, OUT, 1);
    g.strokeCircle(28, 22, 3);
    g.strokeCircle(36, 22, 3);
    g.fillStyle(0x6ec8ff, 1);
    g.fillCircle(28, 22, 1.4);
    g.fillCircle(36, 22, 1.4);
    g.lineStyle(1, OUT, 1);
    g.lineBetween(29, 28, 35, 28);
    g.lineBetween(31, 28, 31, 30);
    g.lineBetween(33, 28, 33, 30);
    g.fillStyle(PAL.woodD, 1);
    g.fillRect(50, 12, 4, 46);
    g.lineStyle(OW2, OUT, 1);
    g.strokeRect(50, 12, 4, 46);
    g.fillStyle(0x6ec8ff, 1);
    g.fillCircle(52, 10, 7);
    g.lineStyle(OW2, OUT, 1);
    g.strokeCircle(52, 10, 7);
}

/* =========================================================
   ENEMIES — принимают palette P
   ========================================================= */
function enemyGrunt(g, P){
    P = P || REGION_THEMES.forest.enemy;
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(32, 58, 30, 7);
    body(g, 28, 50, 5, 8, P.bodyD);
    body(g, 36, 50, 5, 8, P.bodyD);
    body(g, 32, 38, 13, 14, P.body);
    head(g, 32, 22, 11, P.body);
    horns(g, 32, 14, 11, 9, P.accent);
    eyes(g, 32, 22, 3.2, true);
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(28, 30, 30, 33, 32, 30);
    g.fillTriangle(32, 30, 34, 33, 36, 30);
    g.lineStyle(2.5, OUT, 1);
    g.lineBetween(14, 44, 6, 48);
    g.lineBetween(50, 44, 58, 48);
    if(P.deco) P.deco(g);
}

function enemyShooter(g, P){
    P = P || REGION_THEMES.forest.enemy;
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(32, 58, 28, 7);
    body(g, 28, 50, 5, 7, P.bodyD);
    body(g, 36, 50, 5, 7, P.bodyD);
    body(g, 32, 39, 11, 13, P.body);
    head(g, 32, 22, 10, P.body);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(32, 22, 5);
    g.lineStyle(2, OUT, 1);
    g.strokeCircle(32, 22, 5);
    g.fillStyle(OUT, 1);
    g.fillCircle(32, 22, 2);
    g.lineStyle(3, PAL.woodD, 1);
    g.beginPath();
    g.arc(48, 40, 10, -Math.PI*0.5, Math.PI*0.7);
    g.strokePath();
    g.lineStyle(1.5, 0xf0e0c0, 0.9);
    g.lineBetween(48, 30, 48, 50);
    g.fillStyle(0xffffff, 1);
    g.fillRect(28, 30, 2, 3);
    g.fillRect(32, 30, 2, 3);
    if(P.deco) P.deco(g);
}

function enemyCharger(g, P){
    P = P || REGION_THEMES.forest.enemy;
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(32, 58, 36, 8);
    g.fillStyle(P.bodyD, 1);
    g.fillRect(18, 48, 5, 12);
    g.fillRect(28, 48, 5, 12);
    g.fillRect(38, 48, 5, 12);
    g.fillRect(46, 48, 5, 12);
    g.lineStyle(OW2, OUT, 1);
    g.strokeRect(18, 48, 5, 12);
    g.strokeRect(28, 48, 5, 12);
    g.strokeRect(38, 48, 5, 12);
    g.strokeRect(46, 48, 5, 12);
    body(g, 32, 38, 20, 13, P.body);
    head(g, 32, 22, 12, P.body);
    horns(g, 32, 12, 14, 14, P.accent);
    eyes(g, 32, 22, 3.2, true);
    g.lineStyle(2, PAL.gold, 1);
    g.strokeCircle(32, 30, 3);
    if(P.deco) P.deco(g);
}

function enemyBomber(g, P){
    P = P || REGION_THEMES.forest.enemy;
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(32, 58, 36, 8);
    body(g, 25, 54, 5, 5, P.bodyD);
    body(g, 39, 54, 5, 5, P.bodyD);
    body(g, 32, 40, 18, 16, P.body);
    head(g, 32, 18, 10, P.body);
    horns(g, 32, 12, 9, 7, P.accent);
    eyes(g, 32, 20, 3.2, true);
    g.fillStyle(0x1a1a1a, 1);
    g.fillCircle(50, 42, 9);
    g.lineStyle(OW2, OUT, 1);
    g.strokeCircle(50, 42, 9);
    g.lineStyle(2, PAL.gold, 1);
    g.lineBetween(50, 33, 54, 28);
    g.fillStyle(PAL.fireY, 1);
    g.fillCircle(54, 27, 2.5);
    if(P.deco) P.deco(g);
}

function enemyBoss(g, P){
    P = P || REGION_THEMES.forest.boss;
    g.fillStyle(0x000000, 0.3);
    g.fillEllipse(32, 58, 38, 8);
    body(g, 26, 50, 6, 9, P.bodyD);
    body(g, 38, 50, 6, 9, P.bodyD);
    g.fillStyle(P.body, 1);
    g.beginPath();
    g.moveTo(32, 14); g.lineTo(50, 54); g.lineTo(14, 54);
    g.closePath(); g.fillPath();
    g.lineStyle(OW, OUT, 1);
    g.strokePath();
    head(g, 32, 20, 11, P.skin);
    g.fillStyle(P.bodyD, 1);
    g.beginPath();
    g.arc(32, 20, 13, Math.PI*1.0, Math.PI*2.0, false);
    g.lineTo(45, 42); g.lineTo(19, 42);
    g.closePath(); g.fillPath();
    g.lineStyle(OW2, OUT, 1);
    g.strokePath();
    g.fillStyle(0xff3355, 1);
    g.fillCircle(28, 21, 3);
    g.fillCircle(36, 21, 3);
    g.lineStyle(1.5, OUT, 1);
    g.strokeCircle(28, 21, 3);
    g.strokeCircle(36, 21, 3);
    g.fillStyle(P.accent, 1);
    g.fillTriangle(12, 34, 20, 38, 8, 8);
    g.lineStyle(OW2, OUT, 1);
    g.strokeTriangle(12, 34, 20, 38, 8, 8);
    g.fillTriangle(52, 34, 44, 38, 56, 8);
    g.strokeTriangle(52, 34, 44, 38, 56, 8);
    if(P.deco) P.deco(g);
}

/* =========================================================
   HUB CHARS
   ========================================================= */
function godFigure(g){
    g.fillStyle(0x000000, 0.28);
    g.fillEllipse(32, 60, 42, 9);
    g.fillStyle(0x201828, 1);
    g.beginPath();
    g.moveTo(32, 14); g.lineTo(52, 62); g.lineTo(12, 62);
    g.closePath(); g.fillPath();
    g.lineStyle(OW, OUT, 1);
    g.strokePath();
    g.lineStyle(2, PAL.gold, 1);
    g.beginPath();
    g.moveTo(20, 58); g.lineTo(44, 58);
    g.strokePath();
    head(g, 32, 22, 10, PAL.bone2);
    g.lineStyle(3, PAL.bone2, 1);
    g.beginPath();
    g.moveTo(24, 16); g.lineTo(14, 8);
    g.moveTo(16, 12); g.lineTo(8, 6);
    g.moveTo(18, 10); g.lineTo(14, 2);
    g.strokePath();
    g.beginPath();
    g.moveTo(40, 16); g.lineTo(50, 8);
    g.moveTo(48, 12); g.lineTo(56, 6);
    g.moveTo(46, 10); g.lineTo(50, 2);
    g.strokePath();
    g.fillStyle(0xffd98d, 1);
    g.fillCircle(28, 22, 2.5);
    g.fillCircle(36, 22, 2.5);
    g.lineStyle(1, OUT, 1);
    g.strokeCircle(28, 22, 2.5);
    g.strokeCircle(36, 22, 2.5);
    g.fillStyle(PAL.woodD, 1);
    g.fillRect(56, 18, 3, 44);
    g.lineStyle(1.5, OUT, 1);
    g.strokeRect(56, 18, 3, 44);
    g.fillStyle(0x6ec8ff, 1);
    g.fillCircle(57, 15, 5);
    g.lineStyle(1.5, OUT, 1);
    g.strokeCircle(57, 15, 5);
}

function npcMerchant(g){
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(24, 45, 30, 6);
    g.fillStyle(PAL.wood, 1);
    g.beginPath();
    g.moveTo(24, 14); g.lineTo(38, 46); g.lineTo(10, 46);
    g.closePath(); g.fillPath();
    g.lineStyle(OW2, OUT, 1);
    g.strokePath();
    head(g, 24, 18, 8, PAL.skin, OW2);
    hood(g, 24, 20, 10, PAL.woodD);
    eyes(g, 24, 19, 2.2);
    g.fillStyle(PAL.gold, 1);
    g.fillCircle(36, 34, 5);
    g.lineStyle(1.5, OUT, 1);
    g.strokeCircle(36, 34, 5);
}

function npcGuard(g){
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(24, 45, 30, 6);
    g.fillStyle(PAL.stone, 1);
    g.fillRect(19, 32, 4, 12);
    g.fillRect(25, 32, 4, 12);
    g.lineStyle(1.5, OUT, 1);
    g.strokeRect(19, 32, 4, 12);
    g.strokeRect(25, 32, 4, 12);
    body(g, 24, 26, 10, 10, PAL.stone, OW2);
    head(g, 24, 14, 8, PAL.stone, OW2);
    g.fillStyle(OUT, 1);
    g.fillRect(20, 13, 8, 2);
    g.fillStyle(0xe0e0e8, 1);
    g.fillRect(37, 14, 3, 22);
    g.lineStyle(1.5, OUT, 1);
    g.strokeRect(37, 14, 3, 22);
}

function npcChild(g){
    g.fillStyle(0x000000, 0.22);
    g.fillEllipse(24, 45, 22, 5);
    body(g, 24, 34, 8, 9, 0xd8c0a0, OW2);
    head(g, 24, 20, 9, PAL.skin, OW2);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(20, 20, 3);
    g.fillCircle(28, 20, 3);
    g.lineStyle(1.5, OUT, 1);
    g.strokeCircle(20, 20, 3);
    g.strokeCircle(28, 20, 3);
    g.fillStyle(OUT, 1);
    g.fillCircle(20, 20, 1.4);
    g.fillCircle(28, 20, 1.4);
    g.lineStyle(1, OUT, 1);
    g.beginPath();
    g.arc(24, 25, 3, 0.1*Math.PI, 0.9*Math.PI, false);
    g.strokePath();
}

/* =========================================================
   BUILDINGS
   ========================================================= */
function bldThrone(g){
    g.fillStyle(PAL.stone, 1);
    g.fillRect(20, 60, 56, 22);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(20, 60, 56, 22);
    g.fillStyle(PAL.stoneD, 1);
    g.fillRect(16, 78, 64, 10);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(16, 78, 64, 10);
    g.fillStyle(PAL.stone, 1);
    g.fillRect(24, 20, 48, 42);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(24, 20, 48, 42);
    g.fillStyle(PAL.bone2, 1);
    g.fillCircle(48, 40, 14);
    g.lineStyle(4, OUT, 1);
    g.strokeCircle(48, 40, 14);
    g.fillStyle(0xffd98d, 1);
    g.fillCircle(43, 38, 3);
    g.fillCircle(53, 38, 3);
    g.lineStyle(2, OUT, 1);
    g.strokeCircle(43, 38, 3);
    g.strokeCircle(53, 38, 3);
    g.lineStyle(1.5, OUT, 1);
    for(let i=0;i<5;i++) g.lineBetween(42+i*3, 48, 42+i*3, 52);
    g.fillStyle(0xffd98d, 0.18);
    g.fillCircle(48, 40, 26);
}

function bldPortal(g){
    g.fillStyle(PAL.stone, 1);
    g.fillRect(20, 40, 12, 46);
    g.fillRect(64, 40, 12, 46);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(20, 40, 12, 46);
    g.strokeRect(64, 40, 12, 46);
    g.lineStyle(4, PAL.stone, 1);
    g.beginPath();
    g.arc(48, 40, 28, Math.PI, 0, false);
    g.strokePath();
    g.fillStyle(PAL.purple, 0.9);
    g.beginPath();
    g.arc(48, 40, 22, Math.PI, 0, false);
    g.lineTo(70, 78); g.lineTo(26, 78);
    g.closePath(); g.fillPath();
    g.lineStyle(2, OUT, 0.9);
    g.strokePath();
    g.fillStyle(0xd18bff, 0.9);
    g.fillEllipse(48, 60, 26, 32);
    g.fillStyle(0xffffff, 0.5);
    g.fillEllipse(48, 60, 12, 20);
}

function bldForge(g){
    g.fillStyle(PAL.stone, 1);
    g.fillRect(16, 50, 64, 36);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(16, 50, 64, 36);
    g.fillStyle(PAL.wood, 1);
    g.beginPath();
    g.moveTo(10, 52); g.lineTo(48, 24); g.lineTo(86, 52);
    g.closePath(); g.fillPath();
    g.lineStyle(4, OUT, 1);
    g.strokePath();
    g.fillStyle(PAL.woodD, 1);
    g.fillRect(40, 64, 16, 22);
    g.lineStyle(2.5, OUT, 1);
    g.strokeRect(40, 64, 16, 22);
    g.fillStyle(PAL.stoneD, 1);
    g.fillRect(70, 20, 8, 22);
    g.lineStyle(2.5, OUT, 1);
    g.strokeRect(70, 20, 8, 22);
    g.fillStyle(0x888888, 0.5);
    g.fillCircle(74, 14, 5);
    g.fillCircle(78, 10, 4);
    g.fillStyle(PAL.fire, 1);
    g.fillTriangle(26, 76, 34, 76, 30, 58);
    g.fillStyle(PAL.fireY, 1);
    g.fillTriangle(29, 76, 31, 76, 30, 64);
}

function bldShrine(g){
    g.fillStyle(PAL.stone, 1);
    g.fillRect(20, 60, 56, 26);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(20, 60, 56, 26);
    g.fillStyle(PAL.stoneD, 1);
    g.fillRect(14, 80, 68, 12);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(14, 80, 68, 12);
    g.fillStyle(PAL.stone, 1);
    g.fillRect(30, 40, 36, 24);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(30, 40, 36, 24);
    g.fillStyle(PAL.bone2, 1);
    g.fillCircle(48, 34, 12);
    g.lineStyle(3, OUT, 1);
    g.strokeCircle(48, 34, 12);
    g.fillStyle(0x6ec8ff, 1);
    g.fillCircle(44, 33, 2.5);
    g.fillCircle(52, 33, 2.5);
    g.lineStyle(1.5, OUT, 1);
    g.strokeCircle(44, 33, 2.5);
    g.strokeCircle(52, 33, 2.5);
    g.fillStyle(PAL.bone2, 1);
    g.fillRect(24, 50, 4, 14);
    g.fillRect(68, 50, 4, 14);
    g.lineStyle(2, OUT, 1);
    g.strokeRect(24, 50, 4, 14);
    g.strokeRect(68, 50, 4, 14);
    g.fillStyle(PAL.fireY, 1);
    g.fillCircle(26, 48, 2.5);
    g.fillCircle(70, 48, 2.5);
}

function bldOssuary(g){
    g.fillStyle(PAL.stoneD, 1);
    g.fillRect(14, 50, 68, 36);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(14, 50, 68, 36);
    g.fillStyle(PAL.stone, 1);
    g.beginPath();
    g.arc(48, 50, 34, Math.PI, 0, false);
    g.closePath(); g.fillPath();
    g.lineStyle(4, OUT, 1);
    g.beginPath();
    g.arc(48, 50, 34, Math.PI, 0, false);
    g.strokePath();
    g.fillStyle(PAL.bone2, 1);
    g.fillCircle(48, 40, 14);
    g.lineStyle(3, OUT, 1);
    g.strokeCircle(48, 40, 14);
    g.fillStyle(OUT, 1);
    g.fillCircle(43, 38, 3);
    g.fillCircle(53, 38, 3);
    g.lineStyle(1.5, OUT, 1);
    g.lineBetween(44, 46, 52, 46);
    g.lineBetween(46, 46, 46, 50);
    g.lineBetween(48, 46, 48, 50);
    g.lineBetween(50, 46, 50, 50);
    g.fillStyle(0x0a0a14, 1);
    g.fillRect(40, 66, 16, 20);
    g.lineStyle(2.5, OUT, 1);
    g.strokeRect(40, 66, 16, 20);
}

function bldFountain(g){
    g.fillStyle(PAL.stone, 1);
    g.fillEllipse(48, 66, 68, 24);
    g.lineStyle(4, OUT, 1);
    g.strokeEllipse(48, 66, 68, 24);
    g.fillStyle(0x6ec8ff, 0.9);
    g.fillEllipse(48, 64, 56, 16);
    g.fillStyle(0x9ce8ff, 0.85);
    g.fillRect(46, 30, 4, 34);
    g.fillCircle(48, 28, 5);
    g.fillStyle(0x9ce8ff, 0.65);
    g.fillCircle(40, 24, 3);
    g.fillCircle(56, 24, 3);
    g.fillCircle(44, 18, 2);
    g.fillCircle(52, 18, 2);
    g.fillStyle(PAL.stoneD, 1);
    g.fillRect(28, 74, 40, 12);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(28, 74, 40, 12);
}

function bldShop(g){
    g.fillStyle(0x903020, 1);
    g.beginPath();
    g.moveTo(48, 20); g.lineTo(86, 60); g.lineTo(10, 60);
    g.closePath(); g.fillPath();
    g.lineStyle(4, OUT, 1);
    g.strokePath();
    g.lineStyle(2, PAL.gold, 1);
    g.lineBetween(48, 20, 48, 60);
    g.lineBetween(30, 40, 66, 40);
    g.fillStyle(0x2a0f08, 1);
    g.beginPath();
    g.moveTo(48, 30); g.lineTo(66, 60); g.lineTo(30, 60);
    g.closePath(); g.fillPath();
    g.fillStyle(PAL.wood, 1);
    g.fillRect(20, 62, 56, 18);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(20, 62, 56, 18);
    g.fillStyle(PAL.gold, 1);
    g.fillCircle(48, 71, 6);
    g.lineStyle(2, OUT, 1);
    g.strokeCircle(48, 71, 6);
}

function bldTower(g){
    g.fillStyle(PAL.stone, 1);
    g.fillRect(34, 30, 28, 54);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(34, 30, 28, 54);
    for(let i=0;i<5;i++){
        g.fillStyle(PAL.stone);
        g.fillRect(32 + i*6, 22, 4, 10);
        g.lineStyle(2, OUT, 1);
        g.strokeRect(32 + i*6, 22, 4, 10);
    }
    g.fillStyle(0x1a1a24, 1);
    g.fillRect(44, 44, 8, 12);
    g.lineStyle(2, OUT, 1);
    g.strokeRect(44, 44, 8, 12);
    g.fillStyle(PAL.fireY, 0.9);
    g.fillCircle(48, 50, 2);
    g.lineStyle(2, OUT, 1);
    g.lineBetween(48, 22, 48, 10);
    g.fillStyle(PAL.red, 1);
    g.fillTriangle(48, 10, 62, 14, 48, 18);
    g.strokeTriangle(48, 10, 62, 14, 48, 18);
}

function bldAltar(g){
    g.fillStyle(PAL.stone, 1);
    g.fillRect(16, 62, 64, 24);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(16, 62, 64, 24);
    g.fillStyle(PAL.stoneD, 1);
    g.fillRect(10, 82, 76, 10);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(10, 82, 76, 10);
    g.fillStyle(PAL.stoneD, 1);
    g.fillRect(30, 34, 36, 30);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(30, 34, 36, 30);
    g.fillStyle(PAL.fire, 1);
    g.fillTriangle(48, 12, 38, 48, 58, 48);
    g.fillStyle(PAL.fireY, 1);
    g.fillTriangle(48, 22, 43, 48, 53, 48);
    g.lineStyle(2, 0x000000, 0.5);
    g.strokeTriangle(48, 12, 38, 48, 58, 48);
    g.fillStyle(PAL.bone2, 1);
    g.fillCircle(22, 56, 6);
    g.lineStyle(2, OUT, 1);
    g.strokeCircle(22, 56, 6);
    g.fillStyle(OUT, 1);
    g.fillCircle(20, 55, 1.5);
    g.fillCircle(24, 55, 1.5);
    g.fillStyle(PAL.bone2, 1);
    g.fillCircle(74, 56, 6);
    g.lineStyle(2, OUT, 1);
    g.strokeCircle(74, 56, 6);
    g.fillStyle(OUT, 1);
    g.fillCircle(72, 55, 1.5);
    g.fillCircle(76, 55, 1.5);
}

function bldTraining(g){
    g.fillStyle(PAL.stone, 1);
    g.fillRect(18, 50, 10, 36);
    g.fillRect(68, 50, 10, 36);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(18, 50, 10, 36);
    g.strokeRect(68, 50, 10, 36);
    g.lineStyle(4, PAL.stone, 1);
    g.beginPath();
    g.arc(48, 50, 22, Math.PI, 0, false);
    g.strokePath();
    g.fillStyle(0x39d98a, 0.85);
    g.beginPath();
    g.arc(48, 50, 18, Math.PI, 0, false);
    g.lineTo(66, 80); g.lineTo(30, 80);
    g.closePath(); g.fillPath();
    g.lineStyle(2, OUT, 0.9);
    g.strokePath();
    g.fillStyle(0xe0e0e8, 1);
    g.fillRect(46, 30, 4, 22);
    g.lineStyle(2, OUT, 1);
    g.strokeRect(46, 30, 4, 22);
    g.fillStyle(PAL.gold, 1);
    g.fillRect(40, 50, 16, 3);
    g.strokeRect(40, 50, 16, 3);
}

/* =========================================================
   CAMPS
   ========================================================= */
function campHunters(g){
    g.fillStyle(PAL.wood, 1);
    g.beginPath();
    g.moveTo(48, 30); g.lineTo(82, 72); g.lineTo(14, 72);
    g.closePath(); g.fillPath();
    g.lineStyle(4, OUT, 1);
    g.strokePath();
    g.fillStyle(PAL.woodD, 1);
    g.beginPath();
    g.moveTo(48, 42); g.lineTo(64, 72); g.lineTo(32, 72);
    g.closePath(); g.fillPath();
    g.fillStyle(PAL.bone2, 1);
    g.fillCircle(48, 40, 8);
    g.lineStyle(2, OUT, 1);
    g.strokeCircle(48, 40, 8);
    g.fillStyle(OUT, 1);
    g.fillCircle(45, 39, 1.8);
    g.fillCircle(51, 39, 1.8);
    g.fillStyle(PAL.bone2, 1);
    g.fillTriangle(42, 33, 46, 30, 46, 36);
    g.fillTriangle(54, 33, 50, 30, 50, 36);
    g.lineStyle(2, OUT, 1);
    g.strokeTriangle(42, 33, 46, 30, 46, 36);
    g.strokeTriangle(54, 33, 50, 30, 50, 36);
    g.fillStyle(PAL.fire, 1);
    g.fillTriangle(76, 80, 84, 80, 80, 68);
    g.fillStyle(PAL.fireY, 1);
    g.fillTriangle(78, 80, 82, 80, 80, 72);
}

function campAlchemists(g){
    g.fillStyle(PAL.stoneD, 1);
    g.beginPath();
    g.arc(48, 58, 22, Math.PI, 0, false);
    g.closePath(); g.fillPath();
    g.lineStyle(4, OUT, 1);
    g.beginPath();
    g.arc(48, 58, 22, Math.PI, 0, false);
    g.strokePath();
    g.lineBetween(26, 58, 70, 58);
    g.lineStyle(3, OUT, 1);
    g.lineBetween(32, 76, 28, 86);
    g.lineBetween(64, 76, 68, 86);
    g.fillStyle(0x7dc97d, 1);
    g.fillEllipse(48, 58, 40, 12);
    g.fillStyle(0xa8ff9c, 0.85);
    g.fillCircle(42, 54, 3);
    g.fillCircle(52, 52, 2.5);
    g.fillCircle(56, 56, 2);
    g.fillStyle(0xd06060, 1);
    g.beginPath();
    g.arc(20, 72, 10, Math.PI, 0, false);
    g.closePath(); g.fillPath();
    g.lineStyle(2.5, OUT, 1);
    g.beginPath();
    g.arc(20, 72, 10, Math.PI, 0, false);
    g.strokePath();
    g.lineBetween(10, 72, 30, 72);
    g.fillStyle(PAL.bone2, 1);
    g.fillRect(18, 72, 4, 10);
    g.lineStyle(2, OUT, 1);
    g.strokeRect(18, 72, 4, 10);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(16, 68, 1.5);
    g.fillCircle(22, 70, 1.5);
}

function campPriests(g){
    g.fillStyle(PAL.stone, 1);
    g.fillRect(30, 56, 36, 30);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(30, 56, 36, 30);
    g.fillStyle(PAL.stoneD, 1);
    g.fillRect(24, 82, 48, 8);
    g.lineStyle(4, OUT, 1);
    g.strokeRect(24, 82, 48, 8);
    g.fillStyle(PAL.bone2, 1);
    g.fillRect(22, 50, 3, 12);
    g.fillRect(70, 50, 3, 12);
    g.lineStyle(2, OUT, 1);
    g.strokeRect(22, 50, 3, 12);
    g.strokeRect(70, 50, 3, 12);
    g.fillStyle(PAL.fireY, 1);
    g.fillCircle(23, 48, 2.5);
    g.fillCircle(71, 48, 2.5);
    g.fillStyle(0xd8e8ff, 0.8);
    g.beginPath();
    g.arc(48, 30, 14, Math.PI, 0, false);
    g.lineTo(62, 52); g.lineTo(56, 48);
    g.lineTo(52, 54); g.lineTo(44, 48);
    g.lineTo(40, 54); g.lineTo(34, 52);
    g.closePath(); g.fillPath();
    g.lineStyle(2, 0xa8c0e0, 0.9);
    g.strokePath();
    g.fillStyle(OUT, 0.8);
    g.fillCircle(43, 28, 2);
    g.fillCircle(53, 28, 2);
}

/* =========================================================
   TILES
   ========================================================= */
function tileSolid(color1, color2){
    return (g,w,h)=>{
        diamond(g, w, h, color1, null);
        if(color2){
            g.fillStyle(color2, 0.55);
            g.fillCircle(w*0.35, h*0.4, 1.5);
            g.fillCircle(w*0.6, h*0.55, 1.5);
            g.fillCircle(w*0.5, h*0.7, 1);
        }
        g.lineStyle(1, OUT, 0.35);
        const cx = w/2, cy = h/2;
        g.beginPath();
        g.moveTo(cx, 0); g.lineTo(w, cy);
        g.lineTo(cx, h); g.lineTo(0, cy);
        g.closePath(); g.strokePath();
    };
}

/* Phase 2.2 — тематические тайлы (параметризованные) */
function tileThemed(baseColor, dot1Color, dot2Color, edgeColor){
    return (g,w,h)=>{
        diamond(g, w, h, baseColor, null, 1);

        g.fillStyle(dot1Color, 0.55);
        g.fillCircle(w*0.30, h*0.40, 2);
        g.fillCircle(w*0.60, h*0.55, 1.5);
        g.fillCircle(w*0.50, h*0.70, 1);

        g.fillStyle(dot2Color, 0.72);
        g.fillCircle(w*0.72, h*0.35, 1.2);
        g.fillCircle(w*0.38, h*0.62, 1.0);
        g.fillCircle(w*0.55, h*0.28, 0.9);

        g.lineStyle(1, edgeColor, 0.42);
        const cx = w/2, cy = h/2;
        g.beginPath();
        g.moveTo(cx, 0); g.lineTo(w, cy);
        g.lineTo(cx, h); g.lineTo(0, cy);
        g.closePath(); g.strokePath();
    };
}

const TILE_SWAMP_A = tileThemed(0x2a4030, 0x1a2820, 0x4a7a4a, 0x0a1014);
const TILE_SWAMP_B = tileThemed(0x263a2a, 0x16221a, 0x40683e, 0x08100a);
const TILE_STONE_A = tileThemed(0x3a3a42, 0x2a2a32, 0x5a5a62, 0x0a0a14);
const TILE_STONE_B = tileThemed(0x33333a, 0x232329, 0x505058, 0x080810);
const TILE_ICE_A   = tileThemed(0x3a5a72, 0x2a4a62, 0x6a9ac2, 0x0a1420);
const TILE_ICE_B   = tileThemed(0x335068, 0x234058, 0x5a8ab2, 0x08101a);

function tileRiver(g,w,h){
    diamond(g, w, h, PAL.water, null, 0.85);
    g.fillStyle(0x3a8aaa, 0.5);
    g.fillCircle(w*0.3, h*0.5, 2);
    g.fillCircle(w*0.7, h*0.4, 1.5);
    g.lineStyle(1, OUT, 0.4);
    const cx = w/2, cy = h/2;
    g.beginPath();
    g.moveTo(cx, 0); g.lineTo(w, cy);
    g.lineTo(cx, h); g.lineTo(0, cy);
    g.closePath(); g.strokePath();
}

function tileCave(g,w,h){
    diamond(g, w, h, 0x1a0a15, null, 1);
    g.fillStyle(0x2a1420, 0.6);
    g.fillCircle(w*0.35, h*0.4, 2);
    g.fillCircle(w*0.6, h*0.6, 1.5);
    g.lineStyle(1, 0x000000, 0.5);
    const cx = w/2, cy = h/2;
    g.beginPath();
    g.moveTo(cx, 0); g.lineTo(w, cy);
    g.lineTo(cx, h); g.lineTo(0, cy);
    g.closePath(); g.strokePath();
}

function tileHall(g,w,h){
    diamond(g, w, h, 0x1a1230, null, 1);
    g.fillStyle(0x2a1e4a, 0.5);
    g.fillCircle(w*0.5, h*0.5, 1.5);
    g.lineStyle(1, 0x000000, 0.5);
    const cx = w/2, cy = h/2;
    g.beginPath();
    g.moveTo(cx, 0); g.lineTo(w, cy);
    g.lineTo(cx, h); g.lineTo(0, cy);
    g.closePath(); g.strokePath();
}

function decoHill(g){
    g.fillStyle(0x3a5a3a, 0.6);
    g.fillEllipse(32, 40, 48, 24);
    g.lineStyle(2, OUT, 0.4);
    g.strokeEllipse(32, 40, 48, 24);
    g.fillStyle(0x4a6a4a, 0.5);
    g.fillEllipse(32, 34, 30, 16);
}

function decoCliff(g){
    g.fillStyle(PAL.stoneD, 1);
    g.beginPath();
    g.moveTo(10, 50); g.lineTo(20, 20); g.lineTo(44, 16);
    g.lineTo(54, 40); g.lineTo(48, 54);
    g.closePath(); g.fillPath();
    g.lineStyle(OW, OUT, 1);
    g.strokePath();
    g.fillStyle(0x6a6a7a, 0.6);
    g.fillTriangle(22, 24, 32, 22, 28, 36);
}

/* =========================================================
   DECOR — Phase 2.2: элементы регионального декора
   ========================================================= */
function decoReed(g){
    /* 5 стеблей камыша на фоне земли */
    const stems = [
        { x: 12, yTop: 18 },
        { x: 20, yTop: 12 },
        { x: 30, yTop: 16 },
        { x: 40, yTop: 14 },
        { x: 50, yTop: 20 }
    ];

    g.lineStyle(3, 0x3a5a3a, 1);
    stems.forEach(s => {
        g.lineBetween(s.x, 58, s.x, s.yTop);
    });
    g.lineStyle(2, OUT, 0.75);
    stems.forEach(s => {
        g.lineBetween(s.x, 58, s.x, s.yTop);
    });

    /* головки камыша */
    g.fillStyle(0x6a4a2a, 1);
    stems.forEach((s, i) => {
        g.fillCircle(s.x, s.yTop + 2, 3);
        g.lineStyle(1.5, OUT, 0.85);
        g.strokeCircle(s.x, s.yTop + 2, 3);
    });

    /* листик слева */
    g.fillStyle(0x4a7a4a, .8);
    g.fillTriangle(8, 44, 14, 32, 14, 48);
}

function decoStalagmite(g){
    const draw = (cx, baseY, w, h, color) => {
        g.fillStyle(color, 1);
        g.beginPath();
        g.moveTo(cx, baseY - h);
        g.lineTo(cx - w/2, baseY);
        g.lineTo(cx + w/2, baseY);
        g.closePath(); g.fillPath();
        g.lineStyle(2, OUT, 1);
        g.strokePath();
    };

    draw(18, 56, 16, 34, 0x5a5a6a);
    draw(36, 56, 20, 44, 0x4a4a5a);
    draw(48, 56, 12, 26, 0x6a6a7a);

    /* блики */
    g.fillStyle(0x9a9aa8, .55);
    g.fillTriangle(33, 20, 36, 20, 36, 50);
    g.fillStyle(0x8a8a9a, .4);
    g.fillTriangle(16, 32, 18, 32, 18, 52);
}

function decoIcicle(g){
    const draw = (cx, yTop, w, h, color) => {
        g.fillStyle(color, .92);
        g.beginPath();
        g.moveTo(cx - w/2, yTop);
        g.lineTo(cx + w/2, yTop);
        g.lineTo(cx, yTop + h);
        g.closePath(); g.fillPath();
        g.lineStyle(2, OUT, .9);
        g.strokePath();
    };

    draw(16, 4, 12, 38, 0x9ad0e8);
    draw(32, 4, 14, 46, 0xaad8f0);
    draw(48, 4, 10, 32, 0x8ac0dc);

    /* блики */
    g.fillStyle(0xe0f4ff, .7);
    g.fillTriangle(30, 8, 34, 8, 32, 40);
    g.fillStyle(0xc8e8f8, .55);
    g.fillTriangle(14, 8, 17, 8, 16, 30);
}

/* =========================================================
   DECOR — базовый набор
   ========================================================= */
function decoTree(g){
    g.fillStyle(PAL.wood, 1);
    g.fillRect(28, 38, 8, 22);
    g.lineStyle(OW, OUT, 1);
    g.strokeRect(28, 38, 8, 22);
    g.fillStyle(0x2f5c37, 1);
    g.fillCircle(32, 30, 18);
    g.fillStyle(0x3f7c47, 1);
    g.fillCircle(32, 24, 14);
    g.fillStyle(0x4d9a58, 1);
    g.fillCircle(32, 20, 8);
    g.lineStyle(OW, OUT, 1);
    g.strokeCircle(32, 30, 18);
    g.fillStyle(0x1a1a14, 0.4);
    g.fillCircle(42, 34, 4);
}

function decoTree2(g){
    g.fillStyle(0x3a2418, 1);
    g.fillRect(29, 36, 6, 24);
    g.lineStyle(OW, OUT, 1);
    g.strokeRect(29, 36, 6, 24);
    g.lineStyle(3, 0x3a2418, 1);
    g.beginPath();
    g.moveTo(32, 40); g.lineTo(18, 26);
    g.moveTo(32, 36); g.lineTo(46, 22);
    g.moveTo(24, 32); g.lineTo(14, 22);
    g.moveTo(40, 30); g.lineTo(50, 20);
    g.strokePath();
}

function decoBush(g){
    g.fillStyle(0x254d35, 1);
    g.fillCircle(20, 44, 12);
    g.fillCircle(44, 44, 12);
    g.fillStyle(0x3c7a4e, 1);
    g.fillCircle(32, 38, 14);
    g.fillStyle(0x4d9a58, 1);
    g.fillCircle(32, 32, 8);
    g.lineStyle(OW, OUT, 1);
    g.strokeCircle(32, 38, 14);
    g.strokeCircle(20, 44, 12);
    g.strokeCircle(44, 44, 12);
    g.fillStyle(0xd04040, 1);
    g.fillCircle(26, 44, 2);
    g.fillCircle(40, 42, 2);
}

function decoRock(g){
    g.fillStyle(PAL.stone, 1);
    g.beginPath();
    g.moveTo(8, 52); g.lineTo(18, 22); g.lineTo(34, 18);
    g.lineTo(56, 30); g.lineTo(56, 52);
    g.closePath(); g.fillPath();
    g.lineStyle(OW, OUT, 1);
    g.strokePath();
    g.fillStyle(0x8888a0, 0.7);
    g.fillTriangle(20, 26, 30, 24, 24, 34);
    g.fillStyle(0x4d9a58, 0.6);
    g.fillCircle(20, 44, 3);
    g.fillCircle(46, 44, 3);
}

function decoCampfire(g){
    g.fillStyle(PAL.wood, 1);
    g.fillRect(18, 44, 28, 6);
    g.fillRect(20, 50, 24, 6);
    g.lineStyle(2, OUT, 1);
    g.strokeRect(18, 44, 28, 6);
    g.strokeRect(20, 50, 24, 6);
    g.fillStyle(PAL.fire, 1);
    g.fillTriangle(32, 12, 22, 48, 42, 48);
    g.fillStyle(PAL.fireY, 1);
    g.fillTriangle(32, 22, 27, 48, 37, 48);
    g.lineStyle(2, 0x000000, 0.4);
    g.strokeTriangle(32, 12, 22, 48, 42, 48);
}

function decoFlower(g){
    g.fillStyle(0x4d9a58, 1);
    g.fillRect(31, 40, 2, 18);
    g.lineStyle(1.5, OUT, 1);
    g.strokeRect(31, 40, 2, 18);
    g.fillStyle(0x3f7c47, 1);
    g.fillEllipse(24, 48, 10, 5);
    g.fillStyle(0xd060c0, 1);
    g.fillCircle(32, 34, 5);
    g.fillCircle(26, 34, 5);
    g.fillCircle(38, 34, 5);
    g.fillCircle(32, 28, 5);
    g.fillCircle(32, 40, 5);
    g.lineStyle(1.5, OUT, 1);
    g.strokeCircle(32, 34, 5);
    g.fillStyle(PAL.fireY, 1);
    g.fillCircle(32, 34, 3);
}

function decoTorch(g){
    g.fillStyle(PAL.wood, 1);
    g.fillRect(28, 24, 8, 34);
    g.lineStyle(OW, OUT, 1);
    g.strokeRect(28, 24, 8, 34);
    g.fillStyle(PAL.fire, 1);
    g.fillTriangle(32, 4, 22, 26, 42, 26);
    g.fillStyle(PAL.fireY, 1);
    g.fillTriangle(32, 10, 27, 26, 37, 26);
    g.lineStyle(2, 0x000000, 0.5);
    g.strokeTriangle(32, 4, 22, 26, 42, 26);
    g.fillStyle(0xfff5c0, 0.9);
    g.fillCircle(32, 16, 2);
}

/* =========================================================
   SPIRITS / LADDER / LORE / SPY / DARK THRONE
   ========================================================= */
function ladder(g){
    g.fillStyle(PAL.wood, 1);
    g.fillRect(18, 6, 5, 54);
    g.fillRect(41, 6, 5, 54);
    g.lineStyle(OW2, OUT, 1);
    g.strokeRect(18, 6, 5, 54);
    g.strokeRect(41, 6, 5, 54);
    for(let i=0;i<5;i++){
        const y = 12 + i*10;
        g.fillStyle(PAL.woodD, 1);
        g.fillRect(22, y, 20, 4);
        g.lineStyle(1.5, OUT, 1);
        g.strokeRect(22, y, 20, 4);
    }
    g.fillStyle(PAL.gold, 1);
    g.fillTriangle(32, 0, 26, 6, 38, 6);
    g.lineStyle(1.5, OUT, 1);
    g.strokeTriangle(32, 0, 26, 6, 38, 6);
}

function spyShadow(g){
    g.fillStyle(0x000000, 0.55);
    g.beginPath();
    g.fillEllipse(32, 48, 28, 16);
    g.fillPath();
    g.fillStyle(0x1a0a2a, 0.9);
    g.beginPath();
    g.moveTo(32, 6);
    g.lineTo(50, 46);
    g.lineTo(14, 46);
    g.closePath(); g.fillPath();
    g.lineStyle(2, 0x000000, 0.95);
    g.strokePath();
    g.fillStyle(0xff3b3b, 1);
    g.fillCircle(28, 22, 2);
    g.fillCircle(36, 22, 2);
    g.fillStyle(0xff9090, 0.5);
    g.fillCircle(28, 22, 4);
    g.fillCircle(36, 22, 4);
}

function darkThrone(g){
    g.fillStyle(0x0a0510, 1);
    g.fillRect(20, 60, 56, 22);
    g.lineStyle(4, 0x000000, 1);
    g.strokeRect(20, 60, 56, 22);
    g.fillStyle(0x150820, 1);
    g.fillRect(16, 78, 64, 10);
    g.lineStyle(4, 0x000000, 1);
    g.strokeRect(16, 78, 64, 10);
    g.fillStyle(0x150820, 1);
    g.fillRect(24, 20, 48, 42);
    g.lineStyle(4, 0x000000, 1);
    g.strokeRect(24, 20, 48, 42);
    g.fillStyle(0x8a7a9a, 1);
    g.fillCircle(48, 40, 14);
    g.lineStyle(3, 0x000000, 1);
    g.strokeCircle(48, 40, 14);
    g.fillStyle(0xff1a3a, 1);
    g.fillCircle(43, 38, 3);
    g.fillCircle(53, 38, 3);
    g.lineStyle(2, 0x000000, 1);
    g.strokeCircle(43, 38, 3);
    g.strokeCircle(53, 38, 3);
    g.lineStyle(1, 0x000000, 0.8);
    g.lineBetween(38, 30, 44, 34);
    g.lineBetween(52, 46, 58, 50);
    g.lineBetween(30, 44, 36, 48);
    g.fillStyle(0xff1a3a, 0.12);
    g.fillCircle(48, 40, 28);
    g.fillStyle(0x0a0510, 1);
    g.fillTriangle(24, 20, 18, 4, 30, 20);
    g.fillTriangle(72, 20, 78, 4, 66, 20);
    g.fillTriangle(48, 20, 42, 0, 54, 0);
    g.lineStyle(2, 0x000000, 1);
    g.strokeTriangle(24, 20, 18, 4, 30, 20);
    g.strokeTriangle(72, 20, 78, 4, 66, 20);
    g.strokeTriangle(48, 20, 42, 0, 54, 0);
}

function loreScroll(g){
    g.fillStyle(0xf0e0c0, 1);
    g.fillRect(10, 10, 44, 44);
    g.lineStyle(3, OUT, 1);
    g.strokeRect(10, 10, 44, 44);
    g.fillStyle(0xc8a870, 1);
    g.fillRect(8, 8, 48, 6);
    g.fillRect(8, 50, 48, 6);
    g.lineStyle(2, OUT, 1);
    g.strokeRect(8, 8, 48, 6);
    g.strokeRect(8, 50, 48, 6);
    g.lineStyle(1.5, 0x5a4020, 0.9);
    g.lineBetween(16, 22, 48, 22);
    g.lineBetween(16, 28, 44, 28);
    g.lineBetween(16, 34, 46, 34);
    g.lineBetween(16, 40, 40, 40);
    g.fillStyle(0xffd98d, 0.18);
    g.fillCircle(32, 32, 26);
}

function spiritBase(g,color){
    g.fillStyle(color, 0.28);
    g.beginPath();
    g.moveTo(32, 4);
    g.lineTo(56, 50);
    g.lineTo(48, 58);
    g.lineTo(38, 52);
    g.lineTo(32, 60);
    g.lineTo(26, 52);
    g.lineTo(16, 58);
    g.lineTo(8, 50);
    g.closePath(); g.fillPath();
    g.fillStyle(color, 0.85);
    g.beginPath();
    g.moveTo(32, 8);
    g.lineTo(50, 46);
    g.lineTo(42, 52);
    g.lineTo(32, 46);
    g.lineTo(22, 52);
    g.lineTo(14, 46);
    g.closePath(); g.fillPath();
    g.lineStyle(OW, 0x000000, 1);
    g.strokePath();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(26, 24, 4);
    g.fillCircle(38, 24, 4);
    g.lineStyle(2, 0x000000, 1);
    g.strokeCircle(26, 24, 4);
    g.strokeCircle(38, 24, 4);
    g.fillStyle(0x000000, 1);
    g.fillCircle(26, 24, 1.8);
    g.fillCircle(38, 24, 1.8);
    g.fillStyle(color, 0.08);
    g.fillCircle(32, 32, 32);
}

function spiritPerun(g){ spiritBase(g, 0x7db9ff);
    g.lineStyle(3, 0xffffff, 1);
    g.beginPath();
    g.moveTo(48, 6); g.lineTo(44, 18); g.lineTo(50, 18); g.lineTo(44, 30);
    g.strokePath();
}
function spiritVeles(g){ spiritBase(g, 0x9c6f2a);
    g.lineStyle(3, 0x5a3a10, 1);
    g.beginPath();
    g.moveTo(20, 10); g.lineTo(10, 4);
    g.moveTo(44, 10); g.lineTo(54, 4);
    g.strokePath();
}
function spiritMorana(g){ spiritBase(g, 0x6b4fa8);
    g.fillStyle(0xffffff, 0.7);
    g.fillTriangle(20, 12, 26, 2, 32, 12);
    g.fillTriangle(32, 12, 38, 2, 44, 12);
}
function spiritStribog(g){ spiritBase(g, 0x7dd3b3);
    g.lineStyle(2, 0xc0ffe8, 0.7);
    g.beginPath();
    g.moveTo(6, 30); g.lineTo(20, 26);
    g.moveTo(6, 36); g.lineTo(18, 34);
    g.strokePath();
}
function spiritLada(g){ spiritBase(g, 0xffb980);
    g.fillStyle(0xffffff, 0.8);
    g.fillCircle(50, 12, 3);
    g.fillCircle(46, 10, 3);
    g.fillCircle(54, 10, 3);
    g.fillCircle(50, 6, 3);
    g.fillCircle(50, 14, 3);
}

/* =========================================================
   VFX
   ========================================================= */
function vfxSlash(g){
    g.fillStyle(0xffffff, 0.95);
    g.fillEllipse(64, 16, 120, 16);
    g.lineStyle(2, PAL.gold, 0.85);
    g.strokeEllipse(64, 16, 120, 16);
    g.fillStyle(0xfff8d0, 0.85);
    g.fillEllipse(64, 16, 60, 8);
}

function vfxHit(g){
    g.fillStyle(0xffffff, 0.18);
    g.fillCircle(32, 32, 26);
    g.lineStyle(3, 0xffffff, 0.9);
    g.strokeCircle(32, 32, 24);
    g.lineStyle(2, PAL.gold, 0.7);
    g.strokeCircle(32, 32, 20);
}

function vfxArc(g){
    g.fillStyle(0xd18bff, 0.22);
    g.fillCircle(64, 64, 56);
    g.lineStyle(5, 0xd18bff, 0.9);
    g.strokeCircle(64, 64, 54);
    g.lineStyle(3, 0xffffff, 0.7);
    g.strokeCircle(64, 64, 48);
}

function vfxBurnSpark(g){
    g.fillStyle(0xff7b3a, 0.95);
    g.fillCircle(16, 16, 8);
    g.fillStyle(0xffd166, 0.95);
    g.fillCircle(16, 16, 4);
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(16, 16, 1.6);
}

function vfxTelegraph(g){
    g.fillStyle(0xff2a2a, 0.12);
    g.fillCircle(64, 64, 58);
    g.lineStyle(4, 0xff5555, 0.95);
    g.strokeCircle(64, 64, 56);
}

function vfxFaceArrow(g){
    g.fillStyle(PAL.gold, 0.95);
    g.fillTriangle(0, 8, 18, 1, 18, 15);
    g.lineStyle(1.5, OUT, 0.8);
    g.strokeTriangle(0, 8, 18, 1, 18, 15);
}

function vfxShieldAura(g){
    g.fillStyle(0x63e6ff, 0.1);
    g.fillCircle(64, 64, 58);
    g.lineStyle(4, 0x63e6ff, 0.65);
    g.strokeCircle(64, 64, 56);
    g.lineStyle(2, 0xffffff, 0.4);
    g.strokeCircle(64, 64, 48);
}

function vfxPoison(g){
    g.fillStyle(0x3aaa3a, 0.22);
    g.fillCircle(32, 32, 24);
    g.fillStyle(0x5ac05a, 0.65);
    g.fillCircle(32, 32, 18);
    g.fillStyle(0x8aff8a, 0.95);
    g.fillCircle(32, 32, 12);
    g.lineStyle(2.5, OUT, 0.9);
    g.strokeCircle(32, 32, 18);
    g.fillStyle(0xffffff, 0.85);
    g.fillCircle(28, 28, 3);
    g.fillCircle(36, 36, 2);
    g.fillStyle(0xd8ffd8, 0.7);
    g.fillCircle(36, 27, 2);
}

function vfxFreeze(g){
    const cx = 32, cy = 32;
    g.fillStyle(0xaaeaff, 0.25);
    g.fillCircle(cx, cy, 26);
    g.fillStyle(0xd8f4ff, 0.55);
    g.fillCircle(cx, cy, 18);

    g.lineStyle(3, 0xe8f8ff, 0.95);
    for(let i = 0; i < 6; i++){
        const a = i * Math.PI / 3;
        const x1 = cx + Math.cos(a) * 24;
        const y1 = cy + Math.sin(a) * 24;
        g.lineBetween(cx, cy, x1, y1);
        const ba1 = a + Math.PI * 0.7;
        const ba2 = a - Math.PI * 0.7;
        const bx = cx + Math.cos(a) * 14;
        const by = cy + Math.sin(a) * 14;
        g.lineBetween(bx, by,
            bx + Math.cos(ba1) * 8, by + Math.sin(ba1) * 8);
        g.lineBetween(bx, by,
            bx + Math.cos(ba2) * 8, by + Math.sin(ba2) * 8);
    }
    g.fillStyle(0xffffff, 0.95);
    g.fillCircle(cx, cy, 5);
    g.lineStyle(2, OUT, 0.55);
    g.strokeCircle(cx, cy, 20);
}

function vfxShard(g){
    g.fillStyle(0x8a8a9a, 1);
    g.beginPath();
    g.moveTo(16, 4);
    g.lineTo(28, 12);
    g.lineTo(24, 28);
    g.lineTo(8, 24);
    g.lineTo(4, 12);
    g.closePath(); g.fillPath();
    g.lineStyle(2, OUT, 1);
    g.strokePath();

    g.lineStyle(1.5, 0x3a3a4a, 0.9);
    g.lineBetween(12, 10, 20, 18);
    g.lineBetween(14, 22, 22, 14);

    g.fillStyle(0xc8c8d0, 0.65);
    g.fillTriangle(10, 8, 16, 6, 12, 12);
}

/* =========================================================
   UI
   ========================================================= */
function uiShard(g){
    g.fillStyle(0x44ffff, 1);
    g.beginPath();
    g.moveTo(16, 4); g.lineTo(26, 16); g.lineTo(16, 28); g.lineTo(6, 16);
    g.closePath(); g.fillPath();
    g.lineStyle(2, OUT, 1);
    g.strokePath();
    g.fillStyle(0xffffff, 0.7);
    g.fillTriangle(16, 8, 20, 14, 16, 16);
}

function uiGold(g){
    g.fillStyle(PAL.gold, 1);
    g.fillCircle(16, 16, 12);
    g.lineStyle(2, OUT, 1);
    g.strokeCircle(16, 16, 12);
    g.fillStyle(PAL.goldD, 1);
    g.fillCircle(16, 16, 7);
    g.fillStyle(0xfff0b0, 0.85);
    g.fillCircle(12, 12, 3);
}

function uiSpark(g){
    g.fillStyle(0xff9b3a, 1);
    g.beginPath();
    g.moveTo(16, 2); g.lineTo(19, 13); g.lineTo(30, 16);
    g.lineTo(19, 19); g.lineTo(16, 30); g.lineTo(13, 19);
    g.lineTo(2, 16); g.lineTo(13, 13);
    g.closePath(); g.fillPath();
    g.lineStyle(1.5, OUT, 1);
    g.strokePath();
    g.fillStyle(0xfff5c0, 0.95);
    g.fillCircle(16, 16, 3);
}

function uiBone(g){
    g.fillStyle(PAL.bone2, 1);
    g.fillRect(8, 14, 16, 4);
    g.lineStyle(2, OUT, 1);
    g.strokeRect(8, 14, 16, 4);
    g.fillStyle(PAL.bone2, 1);
    g.fillCircle(8, 13, 5);
    g.fillCircle(8, 19, 5);
    g.fillCircle(24, 13, 5);
    g.fillCircle(24, 19, 5);
    g.lineStyle(2, OUT, 1);
    g.strokeCircle(8, 13, 5);
    g.strokeCircle(8, 19, 5);
    g.strokeCircle(24, 13, 5);
    g.strokeCircle(24, 19, 5);
}

function uiGift(g){
    g.fillStyle(0xff7bb5, 1);
    g.fillRect(6, 12, 20, 16);
    g.lineStyle(2, OUT, 1);
    g.strokeRect(6, 12, 20, 16);
    g.fillStyle(0xff9bce, 1);
    g.fillRect(4, 8, 24, 6);
    g.lineStyle(2, OUT, 1);
    g.strokeRect(4, 8, 24, 6);
    g.fillStyle(PAL.gold, 1);
    g.fillRect(14, 8, 4, 20);
    g.lineStyle(1.5, OUT, 0.7);
    g.strokeRect(14, 8, 4, 20);
    g.fillStyle(PAL.gold, 1);
    g.fillCircle(12, 6, 3);
    g.fillCircle(20, 6, 3);
    g.lineStyle(1.5, OUT, 1);
    g.strokeCircle(12, 6, 3);
    g.strokeCircle(20, 6, 3);
}

function uiLogo(g){
    g.fillStyle(0x1a2230, 1);
    g.beginPath();
    g.moveTo(16, 2); g.lineTo(30, 16); g.lineTo(16, 30); g.lineTo(2, 16);
    g.closePath(); g.fillPath();
    g.lineStyle(2, PAL.gold, 1);
    g.beginPath();
    g.moveTo(16, 2); g.lineTo(30, 16); g.lineTo(16, 30); g.lineTo(2, 16);
    g.closePath(); g.strokePath();
    g.lineStyle(2, PAL.gold, 1);
    g.beginPath();
    g.moveTo(16, 8); g.lineTo(12, 16); g.lineTo(20, 16); g.lineTo(16, 24);
    g.strokePath();
}

function uiKeyGeneric(g){
    g.fillStyle(0x1a2230, 1);
    g.fillRect(2, 4, 28, 24);
    g.lineStyle(2, PAL.gold, 0.9);
    g.strokeRect(2, 4, 28, 24);
    g.fillStyle(0x2a3240, 1);
    g.fillRect(4, 6, 24, 20);
    g.lineStyle(1, OUT, 0.5);
    g.strokeRect(4, 6, 24, 20);
}

/* =========================================================
   EXPORT
   ========================================================= */
window.TriglavTextures = {
    REGION_THEMES,

    generateAll(scene){
        /* ГЕРОИ */
        mk(scene, "hero_warrior",  64, 64, heroWarrior);
        mk(scene, "hero_assassin", 64, 64, heroAssassin);
        mk(scene, "hero_archer",   64, 64, heroArcher);
        mk(scene, "hero_support",  64, 64, heroSupport);
        mk(scene, "hero_mage",     64, 64, heroMage);

        /* ВРАГИ — базовые */
        const F = REGION_THEMES.forest.enemy;
        const FB = REGION_THEMES.forest.boss;

        mk(scene, "enemy_grunt",   64, 64, (g,w,h) => enemyGrunt(g, F));
        mk(scene, "enemy_shooter", 64, 64, (g,w,h) => enemyShooter(g, F));
        mk(scene, "enemy_charger", 64, 64, (g,w,h) => enemyCharger(g, F));
        mk(scene, "enemy_bomber",  64, 64, (g,w,h) => enemyBomber(g, F));
        mk(scene, "enemy_boss",    64, 64, (g,w,h) => enemyBoss(g, FB));

        /* Региональные варианты (16 спрайтов) */
        const ENEMY_DRAW = {
            grunt:   enemyGrunt,
            shooter: enemyShooter,
            charger: enemyCharger,
            bomber:  enemyBomber
        };
        const KINDS = ["grunt", "shooter", "charger", "bomber"];
        const REGS = ["forest", "swamp", "stone", "ice"];

        REGS.forEach(reg => {
            KINDS.forEach(kind => {
                mk(scene,
                   "enemy_" + kind + "_" + reg,
                   64, 64,
                   (g,w,h) => ENEMY_DRAW[kind](g, REGION_THEMES[reg].enemy));
            });
            mk(scene,
               "enemy_boss_" + reg,
               64, 64,
               (g,w,h) => enemyBoss(g, REGION_THEMES[reg].boss));
        });

        /* ХАБ */
        mk(scene, "god",           64, 64, godFigure);
        mk(scene, "npc_merchant",  48, 48, npcMerchant);
        mk(scene, "npc_guard",     48, 48, npcGuard);
        mk(scene, "npc_child",     48, 48, npcChild);

        /* ЗДАНИЯ */
        mk(scene, "bld_throne",    96, 96, bldThrone);
        mk(scene, "bld_portal",    96, 96, bldPortal);
        mk(scene, "bld_forge",     96, 96, bldForge);
        mk(scene, "bld_shrine",    96, 96, bldShrine);
        mk(scene, "bld_ossuary",   96, 96, bldOssuary);
        mk(scene, "bld_fountain",  96, 96, bldFountain);
        mk(scene, "bld_shop",      96, 96, bldShop);
        mk(scene, "bld_tower",     96, 96, bldTower);
        mk(scene, "bld_altar",     96, 96, bldAltar);
        mk(scene, "bld_training",  96, 96, bldTraining);

        /* ЛАГЕРЯ */
        mk(scene, "camp_hunters",    96, 96, campHunters);
        mk(scene, "camp_alchemists", 96, 96, campAlchemists);
        mk(scene, "camp_priests",    96, 96, campPriests);

        /* ХАБ / ЛОР */
        mk(scene, "ladder",        64, 64, ladder);
        mk(scene, "spy_shadow",    64, 64, spyShadow);
        mk(scene, "dark_throne",   96, 96, darkThrone);
        mk(scene, "lore_scroll",   64, 64, loreScroll);
        mk(scene, "spirit_perun",  64, 64, spiritPerun);
        mk(scene, "spirit_veles",  64, 64, spiritVeles);
        mk(scene, "spirit_morana", 64, 64, spiritMorana);
        mk(scene, "spirit_stribog",64, 64, spiritStribog);
        mk(scene, "spirit_lada",   64, 64, spiritLada);
        mk(scene, "deco_torch",    64, 64, decoTorch);

        /* ТАЙЛЫ — базовые */
        mk(scene, "tile_grass_a",      64, 32, tileSolid(0x2a4a2a, 0x3a5a3a));
        mk(scene, "tile_grass_b",      64, 32, tileSolid(0x264425, 0x365236));
        mk(scene, "tile_grass_dark_a", 64, 32, tileSolid(0x1a2f1e, 0x28402c));
        mk(scene, "tile_grass_dark_b", 64, 32, tileSolid(0x172a1b, 0x243a28));
        mk(scene, "tile_path",         64, 32, tileSolid(0x6a5c46, 0x7c6d54));
        mk(scene, "tile_stone",        64, 32, tileSolid(0x4a4a52, 0x5a5a62));
        mk(scene, "tile_boss_a",       64, 32, tileSolid(0x241636, 0x34224a));
        mk(scene, "tile_boss_b",       64, 32, tileSolid(0x1e112d, 0x2e1c40));
        mk(scene, "tile_river",        64, 32, tileRiver);
        mk(scene, "tile_cave_a",       64, 32, tileCave);
        mk(scene, "tile_cave_b",       64, 32, tileSolid(0x150810, 0x241018));
        mk(scene, "tile_hall_a",       64, 32, tileHall);
        mk(scene, "tile_hall_b",       64, 32, tileSolid(0x16102a, 0x241a3e));
        mk(scene, "tile_fog",          64, 32, (g,w,h)=>{
            diamond(g, w, h, 0x05060a, null, 0.82);
            g.fillStyle(0x1a1a2a, 0.5);
            g.fillCircle(w*0.4, h*0.5, 3);
            g.fillCircle(w*0.62, h*0.35, 2);
        });

        /* ТАЙЛЫ — Phase 2.2: биомы */
        mk(scene, "tile_swamp_a", 64, 32, TILE_SWAMP_A);
        mk(scene, "tile_swamp_b", 64, 32, TILE_SWAMP_B);
        mk(scene, "tile_stone_a", 64, 32, TILE_STONE_A);
        mk(scene, "tile_stone_b", 64, 32, TILE_STONE_B);
        mk(scene, "tile_ice_a",   64, 32, TILE_ICE_A);
        mk(scene, "tile_ice_b",   64, 32, TILE_ICE_B);

        /* ДЕКОР — базовый */
        mk(scene, "deco_tree",     64, 64, decoTree);
        mk(scene, "deco_tree2",    64, 64, decoTree2);
        mk(scene, "deco_bush",     64, 64, decoBush);
        mk(scene, "deco_rock",     64, 64, decoRock);
        mk(scene, "deco_campfire", 64, 64, decoCampfire);
        mk(scene, "deco_flower",   64, 64, decoFlower);
        mk(scene, "deco_hill",     64, 64, decoHill);
        mk(scene, "deco_cliff",    64, 64, decoCliff);

        /* ДЕКОР — Phase 2.2: биомы */
        mk(scene, "deco_reed",        64, 64, decoReed);
        mk(scene, "deco_stalagmite",  64, 64, decoStalagmite);
        mk(scene, "deco_icicle",      64, 64, decoIcicle);

        /* VFX */
        mk(scene, "vfx_slash",       128, 32,  vfxSlash);
        mk(scene, "vfx_hit",          64, 64,  vfxHit);
        mk(scene, "vfx_arc",         128, 128, vfxArc);
        mk(scene, "vfx_burn_spark",   32, 32,  vfxBurnSpark);
        mk(scene, "vfx_telegraph",   128, 128, vfxTelegraph);
        mk(scene, "vfx_face_arrow",   20, 16,  vfxFaceArrow);
        mk(scene, "vfx_shield_aura", 128, 128, vfxShieldAura);
        mk(scene, "vfx_poison",       64, 64,  vfxPoison);
        mk(scene, "vfx_freeze",       64, 64,  vfxFreeze);
        mk(scene, "vfx_shard",        32, 32,  vfxShard);

        /* UI */
        mk(scene, "ui_logo",    32, 32, uiLogo);
        mk(scene, "ui_shard",   32, 32, uiShard);
        mk(scene, "ui_gold",    32, 32, uiGold);
        mk(scene, "ui_spark",   32, 32, uiSpark);
        mk(scene, "ui_bone",    32, 32, uiBone);
        mk(scene, "ui_gift",    32, 32, uiGift);
        mk(scene, "ui_key_lmb",   32, 32, uiKeyGeneric);
        mk(scene, "ui_key_rmb",   32, 32, uiKeyGeneric);
        mk(scene, "ui_key_q",     32, 32, uiKeyGeneric);
        mk(scene, "ui_key_r",     32, 32, uiKeyGeneric);
        mk(scene, "ui_key_space", 32, 32, uiKeyGeneric);
        mk(scene, "ui_key_esc",   32, 32, uiKeyGeneric);

        console.log("[tex] v10.9.0 — Phase 2.2: тайлы и декор биомов " +
            "(swamp/stone/ice + reed/stalagmite/icicle)");
    }
};

})();