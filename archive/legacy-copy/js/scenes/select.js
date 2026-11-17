/* =========================================================
SelectScene — выбор героя, аспекта, скина (v7.2), реликвии (v7.2)

v7.1.4:
- Фонтан 1: +10 стартового золота;
- возврат из тренировки в Пещеры;
- режим тренировки не сбрасывается при перезапуске экрана;
- аспект проверяется на принадлежность выбранному герою.
========================================================= */
class SelectScene extends Phaser.Scene{
    constructor(){ super("select"); }

    init(d){
        this.mode = d.mode || "run";
        this.fromLayer = d.layer || null;
    }

    create(){
        this.cameras.main.setBackgroundColor("#05070d");

        this.add.text(W/2, 32, t("chooseHero"), {
            fontSize:28, color:"#ffd98d", stroke:"#000", strokeThickness:5
        }).setOrigin(.5);

        const ids = Object.keys(HEROES);

        if(!this.selected || !HEROES[this.selected]){
            this.selected = RUN.heroId || "warrior";
        }

        /*
        Если аспект не выбран или остался от другого героя,
        берём базовый аспект текущего героя.
        */
        const initialAspects = ASPECTS[this.selected] || [];

        if(!this.aspectId || !initialAspects.some(a => a.id === this.aspectId)){
            this.aspectId = initialAspects[0]?.id || null;
        }

        /* ============================================================
           КОЛОНКА ГЕРОЕВ СЛЕВА
        ============================================================ */
        ids.forEach((id, i) => {
            const unlocked = META.unlocked[id];
            const y = 130 + i * 90;

            const bg = this.add.rectangle(90, y, 72, 72,
                unlocked ? 0x1a2433 : 0x10141c)
                .setStrokeStyle(2, this.selected === id ? 0xffd98d : 0x35445c)
                .setInteractive({ useHandCursor:true });

            this.add.image(90, y, unlocked ? ("hero_" + id) : "ui_logo")
                .setScale(unlocked ? 0.72 : 0.9)
                .setAlpha(unlocked ? 1 : .4);

            if(!unlocked){
                this.add.text(90, y, "?", {
                    fontSize:30, color:"#5b6576",
                    stroke:"#000", strokeThickness:4
                }).setOrigin(.5);
            }

            bg.on("pointerdown", () => {
                if(unlocked){
                    uiTone(true);

                    this.selected = id;
                    RUN.heroId = id;

                    /*
                    При смене героя аспект сбрасывается на базовый
                    для этого героя.
                    */
                    this.aspectId = (ASPECTS[id] || [])[0]?.id || null;

                    /*
                    v7.1.4:
                    перезапускаем экран с сохранением режима,
                    чтобы тренировка не превращалась в забег.
                    */
                    this.scene.restart({
                        mode: this.mode,
                        layer: this.fromLayer
                    });
                }else{
                    uiTone(false);
                }
            });
        });

        /* ============================================================
           ЦЕНТРАЛЬНАЯ КАРТОЧКА ГЕРОЯ
        ============================================================ */
        const h = HEROES[this.selected];
        const unlocked = META.unlocked[this.selected];

        this.add.rectangle(420, 300, 240, 440, 0x0c1220, .85)
            .setStrokeStyle(2, 0x35445c);

        this.add.image(420, 210, unlocked ? ("hero_" + this.selected) : "ui_logo")
            .setScale(2.4)
            .setAlpha(unlocked ? 1 : .35);

        this.add.text(420, 330, unlocked ? L(h.name) : "???", {
            fontSize:24, color: unlocked ? "#ffd98d" : "#5b6576"
        }).setOrigin(.5);

        this.add.text(420, 362, L(h.role), {
            fontSize:14, color:"#82b7e8"
        }).setOrigin(.5);

        this.add.text(420, 400, unlocked ? L(h.desc) : t("unlockAfterBoss"), {
            fontSize:12, color:"#c1cad8", align:"center",
            wordWrap:{ width:210 }
        }).setOrigin(.5, 0);

        /* ============================================================
           НАВЫКИ СПРАВА
        ============================================================ */
        const xr = 740;

        this.add.rectangle(xr, 240, 340, 360, 0x0c1220, .85)
            .setStrokeStyle(2, 0x35445c);

        this.add.text(xr, 80, t("skills"), {
            fontSize:15, color:"#ffd98d"
        }).setOrigin(.5);

        const sk = [
            [
                "ЛКМ",
                "Базовая атака",
                "Урон " + h.damage + " • Комбо " + h.comboLen
            ],
            [
                "ПКМ",
                L(h.abilities.skill.name) + "  " + h.abilities.skill.cost + "⚡",
                skillDesc(this.selected, "skill")
            ],
            [
                "Q",
                L(h.abilities.q.name) + "  " + h.abilities.q.cost + "⚡",
                skillDesc(this.selected, "q")
            ],
            [
                "R",
                L(h.abilities.r.name) + "  " + h.abilities.r.cost + "⚡",
                skillDesc(this.selected, "r")
            ]
        ];

        sk.forEach((s, i) => {
            const y = 115 + i * 76;

            this.add.rectangle(xr - 140, y, 32, 32, 0x1a2433)
                .setStrokeStyle(2, 0x35445c);

            this.add.text(xr - 140, y, s[0], {
                fontSize:11, color:"#ffd98d"
            }).setOrigin(.5);

            this.add.text(xr - 115, y - 14, s[1], {
                fontSize:12, color:"#cfd6ea",
                wordWrap:{ width:200 }
            }).setOrigin(0, 0);

            this.add.text(xr - 115, y + 4, s[2], {
                fontSize:10, color:"#7f8ca0",
                wordWrap:{ width:200 }
            }).setOrigin(0, 0);
        });

        /* ============================================================
           АСПЕКТ
        ============================================================ */
        const xa = 1060;

        this.add.rectangle(xa, 180, 220, 180, 0x0c1220, .85)
            .setStrokeStyle(2, 0x35445c);

        this.add.text(xa, 100, t("chooseAspect"), {
            fontSize:15, color:"#ffd98d"
        }).setOrigin(.5);

        const aspects = ASPECTS[this.selected] || [];

        aspects.forEach((a, i) => {
            const y = 140 + i * 70;
            const isBase = (i === 0);
            const cycleOk = META.heroCycles[this.selected];
            const unlockedA = isBase || (cycleOk && (META.buildings.ossuary || 0) > 0);
            const isSel = this.aspectId === a.id;

            const bg = this.add.rectangle(xa, y, 200, 60,
                isSel ? 0x30251a : 0x151c29)
                .setStrokeStyle(2, isSel ? 0xffd98d : 0x35445c)
                .setInteractive({ useHandCursor:unlockedA });

            this.add.text(xa, y - 14, L(a.name), {
                fontSize:11, color: unlockedA ? "#ffd98d" : "#5b6576",
                wordWrap:{ width:190 }, align:"center"
            }).setOrigin(.5);

            this.add.text(xa, y + 8, unlockedA ? L(a.desc) : t("aspectLocked"), {
                fontSize:9, color: unlockedA ? "#8fd3ff" : "#5b6576",
                wordWrap:{ width:190 }, align:"center"
            }).setOrigin(.5);

            bg.on("pointerdown", () => {
                if(!unlockedA){
                    uiTone(false);
                    return;
                }

                uiTone(true);
                this.aspectId = a.id;

                /*
                v7.1.4:
                сохраняем режим экрана после выбора аспекта.
                */
                this.scene.restart({
                    mode: this.mode,
                    layer: this.fromLayer
                });
            });
        });

        /* ============================================================
           ЗАГЛУШКИ: реликвия и скины
        ============================================================ */
        this.add.text(xa, 290, t("chooseRelic"), {
            fontSize:13, color:"#ffd98d"
        }).setOrigin(.5);

        this.add.text(xa, 312, t("relicSoon"), {
            fontSize:11, color:"#7f8ca0"
        }).setOrigin(.5);

        this.add.text(xa, 350, t("skins"), {
            fontSize:13, color:"#ffd98d"
        }).setOrigin(.5);

        this.add.text(xa, 372, t("skinSoon"), {
            fontSize:11, color:"#7f8ca0"
        }).setOrigin(.5);

        /* ============================================================
           КНОПКИ ВНИЗУ
        ============================================================ */

        /* Старт / тренировка / назад */
        addButton(this, W/2 - 150, 650, 240, 46,
            this.mode === "training" ? t("startTraining") :
            this.mode === "run"      ? t("startRun") : t("back"),
            () => {
                if(this.mode === "view"){
                    fadeTo(this, "hub", this.fromLayer ? { layer:this.fromLayer } : undefined);
                    return;
                }

                if(!META.unlocked[this.selected]){
                    uiTone(false);
                    return;
                }

                RUN.heroId = this.selected;
                RUN.aspectId = this.aspectId;

                if(this.mode === "training"){
                    /*
                    Тренировка:
                    - не начинает забег;
                    - не трогает мета-прогрессию;
                    - сбрасывает возможные остатки прошлого забега.
                    */
                    RUN.active = false;
                    RUN.shardsEarned = 0;

                    fadeTo(this, "arena", {
                        heroId: this.selected,
                        mode: "training",
                        nodeType: "training"
                    });
                }else{
                    /*
                    Обычный забег:
                    1. Сбрасываем RUN.
                    2. Добавляем стартовое золото.
                    3. Фонтан ур.1 даёт +10 золота.
                    */
                    RUN.reset(this.selected);

                    if(META.buildings.fountain >= 1){
                        RUN.gold += 10;
                    }

                    fadeTo(this, "runmap");
                }
            });

        /* Назад */
        addButton(this, W/2 + 150, 650, 240, 46, t("back"), () => {
            /*
            v7.1.4:
            если пришли из тренировки, возвращаемся в Пещеры.
            Иначе — в обычный слой хаба.
            */
            if(this.mode === "training"){
                fadeTo(this, "hub", { layer: this.fromLayer || "caves" });
            }else{
                fadeTo(this, "hub", this.fromLayer ? { layer:this.fromLayer } : undefined);
            }
        });
    }
}