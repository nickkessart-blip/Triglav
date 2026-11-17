/* =========================================================
ТРИГЛАВ v7.1.4 — main.js
Только helpers + константы. Сцены — в js/scenes/.
========================================================= */

const W = 1280;
const H = 720;

const TILE_X = 32;
const TILE_Y = 16;

const IS_TOUCH = ("ontouchstart" in window) || navigator.maxTouchPoints > 0;

function L2(o){
    return o?.[LANG.cur] ?? o?.ru ?? "";
}

/* Изометрия.
   База игрока — нижний-левый, врага — верхний-правый. */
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
    localStorage.setItem("triglav_settings_v2", JSON.stringify(SETTINGS));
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
    }).setOrigin(.5).setDepth(depth).setScrollFactor(0);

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
    const c = scene.add.rectangle(W/2, H/2, W, H, 0x000000, 0)
        .setScrollFactor(0).setDepth(9999);

    scene.tweens.add({
        targets: c,
        alpha: 1,
        duration: 250,
        onComplete: () => scene.scene.start(target, data)
    });
}

/* =========================================================
ARENA PRESETS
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
    }
};

/* =========================================================
ГЕНЕРАЦИЯ ДВЕРЕЙ (Hades-style)

Правила:
- в одном выборе не может быть двух одинаковых;
- "rest" не может идти подряд с "rest";
- после maxRooms — босс всегда один из вариантов.
========================================================= */
function generateRunChoices(){
    const pool = ["lane", "jungle", "event", "rest"];
    let available = pool.slice();

    /* убираем rest, если предыдущая комната была rest */
    const last = RUN.rooms[RUN.rooms.length - 1];
    if(last === "rest"){
        available = available.filter(x => x !== "rest");
    }

    /* если босс уже пройден — не предлагаем */
    if(RUN.rooms.includes("boss")){
        available = available.filter(x => x !== "boss");
    }

    /* после maxRooms — дверь босса гарантирована */
    if(RUN.rooms.length >= RUN.maxRooms){
        let other = Phaser.Utils.Array.Shuffle(available.slice())[0] || "lane";
        RUN.choices = ["boss", other];
        return;
    }

    /* берём 2 разных варианта */
    const shuffled = Phaser.Utils.Array.Shuffle(available.slice());
    let a = shuffled[0] || "lane";
    let b = shuffled[1] || "jungle";

    if(a === b){
        b = "event"; /* защита */
    }

    RUN.choices = [a, b];
}

window.generateRunChoices = generateRunChoices;