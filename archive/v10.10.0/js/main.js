/* =========================================================
ТРИГЛАВ v9.0 — main.js
Hades-flow: комнаты как отдельные пространства.
========================================================= */

const W = 1280;
const H = 720;

const TILE_X = 32;
const TILE_Y = 16;

const IS_TOUCH = ("ontouchstart" in window) || navigator.maxTouchPoints > 0;

function L2(o){
    return o?.[LANG.cur] ?? o?.ru ?? "";
}

function iso(ix, iy){
    return {
        x: (ix - iy) * TILE_X + W/2,
        y: -(ix + iy) * TILE_Y + H/2
    };
}

function clamp(v, a, b){
    return Math.max(a, Math.min(b, v));
}

function dist(a, b){
    return Math.hypot(a.ix - b.ix, a.iy - b.iy);
}

function oppositeSide(side){
    if(side === "top") return "bottom";
    if(side === "bottom") return "top";
    if(side === "left") return "right";
    if(side === "right") return "left";
    return null;
}

function getExitSides(entrySide){
    const all = ["top", "bottom", "left", "right"];
    if(!entrySide) return all;
    return all.filter(s => s !== entrySide);
}

const FALLBACK_DESC = {
    warrior: {
        skill: "Широкий удар вокруг. Оглушает всех в радиусе.",
        q: "Три волны в направлении курсора.",
        r: "Мощный взрыв вокруг. Оглушает всех."
    },
    assassin: {
        skill: "Три быстрых удара по цели.",
        q: "Мощный удар по ближайшей цели + замедление.",
        r: "Круговой удар, оглушает всех вокруг."
    },
    _default: "Описание отсутствует."
};

function skillDesc(heroId, key){
    const h = HEROES[heroId];
    if(h && h.abilities && h.abilities[key] && h.abilities[key].desc){
        const d = L(h.abilities[key].desc);
        if(d && d !== "—") return d;
    }
    const f = FALLBACK_DESC[heroId] || {};
    return f[key] || FALLBACK_DESC._default;
}

function uiTone(ok = true){
    if(!window.AudioBus) return;
    AudioBus.init();
    AudioBus.play(ok ? "click" : "error");
}

function persistSettings(){
    SafeStorage.set("triglav_settings_v2", JSON.stringify(SETTINGS));
}

function addButton(scene, x, y, w, h, label, cb, opts = {}){
    const c = opts.color || 0x151a29;
    const stroke = opts.stroke || 0x53607d;
    const depth = opts.depth || 0;

    const b = scene.add.rectangle(x, y, w, h, c)
        .setStrokeStyle(2, stroke)
        .setInteractive({ useHandCursor:true })
        .setDepth(depth)
        .setScrollFactor(0);

    const tx = scene.add.text(x, y, label, {
        fontSize: opts.size || 17,
        color: opts.text || "#ffd98d",
        align: "center",
        wordWrap: { width: w - 20 }
    }).setOrigin(.5).setDepth(depth + .1).setScrollFactor(0);

    b.on("pointerover", () => b.setStrokeStyle(3, 0xd9a441));
    b.on("pointerout",  () => b.setStrokeStyle(2, stroke));
    b.on("pointerdown", () => { uiTone(true); cb(); });

    return [b, tx];
}

function addSlider(scene, x, y, w, label, getter, setter){
    scene.add.text(x - w/2 - 20, y, label, {
        fontSize:15, color:"#cfd6ea"
    }).setOrigin(1, .5);

    scene.add.rectangle(x, y, w, 8, 0x1a2130)
        .setStrokeStyle(1, 0x3c4a5f);

    const fill = scene.add.rectangle(x - w/2, y, w * getter(), 8, 0xd9a441)
        .setOrigin(0, .5);

    const knob = scene.add.circle(x - w/2 + w * getter(), y, 10, 0xffd98d)
        .setStrokeStyle(2, 0x9f7a36);

    const valueT = scene.add.text(x + w/2 + 20, y,
        Math.round(getter() * 100) + "%", {
            fontSize:15, color:"#ffd98d"
        }).setOrigin(0, .5);

    function redraw(v){
        v = clamp(v, 0, 1);
        fill.width = w * v;
        knob.x = x - w/2 + w * v;
        valueT.setText(Math.round(v * 100) + "%");
    }

    function apply(v){
        v = clamp(v, 0, 1);
        setter(v);
        redraw(v);
        if(window.AudioBus){ AudioBus.init(); AudioBus.setVols(); }
        persistSettings();
    }

    const hit = scene.add.rectangle(x, y, w, 28, 0x000000, 0)
        .setInteractive({ useHandCursor:true });

    hit.on("pointerdown", p => apply((p.x - (x - w/2)) / w));
    hit.on("pointermove", p => { if(p.isDown) apply((p.x - (x - w/2)) / w); });

    return { redraw, apply };
}

function fadeTo(scene, target, data){
    if(scene._fading) return;
    scene._fading = true;
    const c = scene.add.rectangle(W/2, H/2, W, H, 0x000000, 0)
        .setScrollFactor(0).setDepth(9999).setInteractive();
    scene.events.once('shutdown',()=>{scene._fading=false;});

    scene.tweens.add({
        targets: c,
        alpha: 1,
        duration: 250,
        onComplete: () => scene.scene.start(target, data)
    });
}

/* =========================================================
ARENA PRESETS — боевые комнаты
========================================================= */
const ARENA_PRESETS = {
    training: {
        size: 9,
        decor: "forest",
        bg: "#0a1418",
        towers: [],
        bushes: [
            { ix:-4, iy:0 },
            { ix:4,  iy:0 }
        ],
        enemies: [
            ["grunt",   -3, 0],
            ["grunt",    3, 0],
            ["charger",  0, 3]
        ],
        killGoal: 3
    },
    lane: {
        size: 11,
        decor: "lane",
        bg: "#081016",
        towers: [
            { team:0, ix:-9, iy:2 },
            { team:1, ix:9,  iy:-2 }
        ],
        bushes: [
            { ix:-6, iy:2 },
            { ix:6,  iy:-2 },
            { ix:-4, iy:-1 },
            { ix:4,  iy:1 }
        ],
        enemies: [
            ["grunt",   4, 2],
            ["grunt",   5, 2],
            ["grunt",   6, 2],
            ["shooter", 6, 4],
            ["charger", 2, 5],
            ["bomber",  0, 6],
            ["grunt",  -3, 3]
        ],
        killGoal: 7
    },
    jungle_safe: {
        size: 9,
        decor: "forest",
        bg: "#071410",
        towers: [],
        bushes: [
            { ix:-3, iy:1 },
            { ix:3,  iy:-1 },
            { ix:0,  iy:3 }
        ],
        enemies: [
            ["grunt",   -3, -3],
            ["grunt",   -4, -3],
            ["grunt",   -3, -4],
            ["charger",  3,  3],
            ["shooter",  4,  3]
        ],
        killGoal: 5
    },
    jungle_danger: {
        size: 11,
        decor: "forest_dense",
        bg: "#0a0f0a",
        towers: [],
        bushes: [
            { ix:-3, iy:1 },
            { ix:3,  iy:-1 },
            { ix:0,  iy:3 },
            { ix:-5, iy:-4 }
        ],
        enemies: [
            ["grunt",   -3, -3],
            ["grunt",   -4, -3],
            ["grunt",   -3, -4],
            ["grunt",   -5, -3],
            ["charger",  3,  3],
            ["charger",  4,  4],
            ["shooter",  4,  3],
            ["bomber",   3,  5]
        ],
        killGoal: 8
    },
    boss: {
        size: 9,
        decor: "boss",
        bg: "#120810",
        towers: [],
        bushes: [],
        enemies: [
            ["boss",    3,  2],
            ["grunt",  -3, -2],
            ["shooter",-4, -1]
        ],
        killGoal: 1
    },
    rest: {
        size: 9,
        decor: null,
        bg: "#1a0e08",
        towers: [],
        bushes: [],
        enemies: [],
        killGoal: 0
    },
    event: {
        size: 9,
        decor: null,
        bg: "#080a12",
        towers: [],
        bushes: [],
        enemies: [],
        killGoal: 0
    }
};

/* =========================================================
RUN_STEPS
RUN_STEPS[i] = какие двери открываются ПОСЛЕ i пройденных комнат.
Последний шаг всегда ведёт к боссу.
========================================================= */

const RUN_STEPS = [
    [],
    [
        {
            id: "rest",
            roomKind: "rest",
            nodeType: "rest",
            symbol: "☕",
            label: "Костёр",
            desc: "Отдых. Восстановление HP.",
            color: 0xd9a441
        },
        {
            id: "lane2",
            roomKind: "combat",
            nodeType: "lane",
            symbol: "⚔",
            label: "Драка",
            desc: "Волна врагов.",
            color: 0xff9b3a
        }
    ],
    [
        {
            id: "event",
            roomKind: "event",
            nodeType: "event",
            symbol: "?",
            label: "Событие",
            desc: "Встреча с NPC.",
            color: 0xa073c0
        }
    ],
    [
        {
            id: "camp_safe",
            roomKind: "combat",
            nodeType: "jungle_safe",
            symbol: "🌿",
            label: "Лагерь",
            desc: "5 врагов.",
            color: 0x7dff9a
        },
        {
            id: "camp_danger",
            roomKind: "combat",
            nodeType: "jungle_danger",
            symbol: "☠",
            label: "Древний лагерь",
            desc: "8 врагов, +осколки.",
            color: 0xff5555
        }
    ],
    [
        {
            id: "boss",
            roomKind: "boss",
            nodeType: "boss",
            symbol: "☠",
            label: "БОСС",
            desc: "Финальная битва.",
            color: 0xff2a4d
        }
    ]
];

function getNextStepOptions(roomsPassed){
    return RUN_STEPS[roomsPassed + 1] || [];
}

function getStepInfo(roomsPassed){
    if(roomsPassed <= 0) return null;
    const step = RUN_STEPS[roomsPassed];
    return step && step[0] ? step[0] : null;
}

function startRoom(scene, opt, entrySide){
    if(scene.mode === "run" && scene.p) captureRunState(scene.p);
    RUN.roomIndex++;
    RUN.entrySide = entrySide || null;
    RUN.currentRoomKind = opt.roomKind;
    RUN.currentRoomNodeType = opt.nodeType;

    const data = {
        heroId: RUN.heroId,
        mode: "run",
        nodeType: opt.nodeType,
        roomKind: opt.roomKind,
        entrySide: entrySide || null
    };

    scene.scene.restart(data);
}

window.oppositeSide = oppositeSide;
window.getExitSides = getExitSides;
window.getNextStepOptions = getNextStepOptions;
window.getStepInfo = getStepInfo;
window.startRoom = startRoom;

function captureRunState(p){
    RUN.playerState = {};
    for(const k of ['hp','energy','shield','dashT','skillT','qT','ultT','defenseT','smokeT','reflectT','invuln']){
        RUN.playerState[k] = Number.isFinite(p[k]) ? p[k] : 0;
    }
    RUN.hpRatio = clamp(p.hp / p.maxHp,0,1);
}
