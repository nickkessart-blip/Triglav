/* =========================================================
RunMapScene — карта забега с дверями (Hades-style)

v7.1.4:
- победа/поражение начисляют мета-награду ровно один раз;
- защита от двойного вызова showVictory/showDefeat;
- после босса помечается heroCycles[heroId];
- кнопка «меню» корректно сбрасывает активный забег.
========================================================= */
class RunMapScene extends Phaser.Scene{
    constructor(){ super("runmap"); }

    create(){
        this.cameras.main.setBackgroundColor("#060912");

        /* ============================================================
           ПОБЕДА (босс убит)
        ============================================================ */
        if(RUN.rooms.length > RUN.maxRooms &&
           RUN.rooms[RUN.rooms.length - 1] === "boss" &&
           !RUN.won){
            this.showVictory();
            return;
        }

        /* ============================================================
           ПОРАЖЕНИЕ
        ============================================================ */
        if(RUN.lost){
            this.showDefeat();
            return;
        }

        /* ============================================================
           ОБЫЧНАЯ КАРТА — заголовок и прогресс
        ============================================================ */
        this.add.text(W/2, 30,
            t("run") + " — " + L(HEROES[RUN.heroId].name),
            {
                fontSize:26, color:"#ffd98d",
                stroke:"#000", strokeThickness:5
            }
        ).setOrigin(.5);

        this.add.text(W/2, 62,
            t("roomProgress") + " " + (RUN.rooms.length + 1) +
            " / " + (RUN.maxRooms + 1),
            { fontSize:14, color:"#8fd3ff" }
        ).setOrigin(.5);

        this.add.text(W/2, 86,
            t("gold") + ": " + RUN.gold +
            "   " +
            t("shards") + ": " + META.shards,
            { fontSize:13, color:"#8fd3ff" }
        ).setOrigin(.5);

        /* пройденный путь */
        const nameMap = {
            lane:   t("roomLane"),
            jungle: t("roomJungle"),
            event:  t("roomEvent"),
            rest:   t("roomRest"),
            boss:   t("roomBoss")
        };

        const doneTxt = RUN.rooms.length
            ? RUN.rooms.map(r => nameMap[r] || r).join(" → ")
            : "—";

        this.add.text(W/2, 112, doneTxt,
            { fontSize:11, color:"#7f8ca0" }
        ).setOrigin(.5);

        /* кнопка в главное меню */
        addButton(this, W/2, 680, 220, 40, t("menu"), () => {
            RUN.active = false;
            RUN.lost = false;
            RUN.won = false;
            fadeTo(this, "hub");
        }, { color:0x1c202b, size:13 });

        /* ============================================================
           БОСС-ДВЕРЬ
        ============================================================ */
        if(RUN.rooms.length >= RUN.maxRooms){
            this.add.text(W/2, 175, t("roomBoss"), {
                fontSize:34, color:"#ff6b6b",
                stroke:"#000", strokeThickness:6
            }).setOrigin(.5);

            this.add.text(W/2, 215, t("roomBossDesc"),
                { fontSize:14, color:"#c0a0c0" }
            ).setOrigin(.5);

            const b = this.add.rectangle(W/2, 420, 420, 220, 0x2a0a1a)
                .setStrokeStyle(4, 0xb71c1c)
                .setInteractive({ useHandCursor:true });

            this.add.text(W/2, 420, t("roomBoss"), {
                fontSize:56, color:"#ff4d4d",
                stroke:"#000", strokeThickness:7
            }).setOrigin(.5);

            b.on("pointerdown", () => {
                uiTone(true);
                fadeTo(this, "arena", {
                    heroId: RUN.heroId,
                    mode: "run",
                    nodeType: "boss"
                });
            });

            return;
        }

        /* ============================================================
           ДВЕ ДВЕРИ
        ============================================================ */
        this.add.text(W/2, 170, t("roomChoose"),
            { fontSize:22, color:"#cfd6ea" }
        ).setOrigin(.5);

        const pool = {
            lane: {
                name: t("roomLane"),
                desc: t("roomLaneDesc"),
                col: 0x14271e,
                stroke: 0x4fa76b,
                icon: "enemy_grunt"
            },
            jungle: {
                name: t("roomJungle"),
                desc: t("roomJungleDesc"),
                col: 0x1a2f22,
                stroke: 0x4f9c5f,
                icon: "deco_tree"
            },
            event: {
                name: t("roomEvent"),
                desc: t("roomEventDesc"),
                col: 0x2a2030,
                stroke: 0xa073c0,
                icon: "npc_merchant"
            },
            rest: {
                name: t("roomRest"),
                desc: t("roomRestDesc"),
                col: 0x302520,
                stroke: 0xd9a441,
                icon: "deco_campfire"
            }
        };

        RUN.choices.forEach((id, i) => {
            const x = W/2 - 280 + i * 560;
            const info = pool[id] || pool.lane;

            const door = this.add.rectangle(x, 400, 380, 280, info.col)
                .setStrokeStyle(4, info.stroke)
                .setInteractive({ useHandCursor:true });

            this.add.text(x, 285, info.name, {
                fontSize:28, color:"#ffd98d",
                stroke:"#000", strokeThickness:5
            }).setOrigin(.5);

            this.add.image(x, 355, info.icon)
                .setScale(1.4).setAlpha(.85);

            this.add.text(x, 460, info.desc, {
                fontSize:12, color:"#c1cad8",
                wordWrap:{ width:340 },
                align:"center"
            }).setOrigin(.5);

            door.on("pointerover", () => door.setStrokeStyle(5, 0xffd98d));
            door.on("pointerout",  () => door.setStrokeStyle(4, info.stroke));

            door.on("pointerdown", () => {
                uiTone(true);
                this.enter(id);
            });
        });
    }

    enter(id){
        if(id === "lane"){
            fadeTo(this, "arena", {
                heroId: RUN.heroId,
                mode: "run",
                nodeType: "lane"
            });
        }else if(id === "jungle"){
            fadeTo(this, "jungle");
        }else if(id === "boss"){
            fadeTo(this, "arena", {
                heroId: RUN.heroId,
                mode: "run",
                nodeType: "boss"
            });
        }else if(id === "rest"){
            fadeTo(this, "rest");
        }else if(id === "event"){
            fadeTo(this, "event", { nodeType:"event" });
        }
    }

    /* ============================================================
       ПОБЕДА — финальный экран забега
    ============================================================ */
    showVictory(){
        RUN.won = true;

        this.add.text(W/2, 190, t("victory"), {
            fontSize:48, color:"#7dff9a",
            stroke:"#000", strokeThickness:7
        }).setOrigin(.5);

        this.add.text(W/2, 255,
            "+" + RUN.shardsEarned + " " + t("shards"),
            { fontSize:22, color:"#44ffff" }
        ).setOrigin(.5);

        /*
        v7.1.4:
        Мета-награда начисляется только здесь.
        arena.js больше не трогает META при победе.
        */
        META.shards += RUN.shardsEarned;
        META.heroCycles[RUN.heroId] = true;
        META.enemyThrone = Math.max(0, (META.enemyThrone || 0) - 1);
        META.bossesTotal = (META.bossesTotal || 0) + 1;
        saveMeta();

        RUN.active = false;
        RUN.rooms = [];

        addButton(this, W/2, 400, 300, 52, t("returnHub"),
            () => fadeTo(this, "hub"),
            { color:0x203522, stroke:0x5bbf75, size:18 });
    }

    /* ============================================================
       ПОРАЖЕНИЕ
    ============================================================ */
    showDefeat(){
        this.add.text(W/2, 190, t("defeat"), {
            fontSize:48, color:"#ff6b6b",
            stroke:"#000", strokeThickness:7
        }).setOrigin(.5);

        this.add.text(W/2, 260,
            t("shards") + ": +" + RUN.shardsEarned,
            { fontSize:22, color:"#44ffff" }
        ).setOrigin(.5);

        /*
        v7.1.4:
        arena.lose() больше не начисляет осколки и не растит трон.
        Всё делается только здесь, один раз.
        */
        META.shards += RUN.shardsEarned;
        META.enemyThrone = Math.min(6, (META.enemyThrone || 0) + 1);
        saveMeta();

        RUN.active = false;
        RUN.lost = false;

        addButton(this, W/2, 400, 300, 52, t("returnHub"),
            () => fadeTo(this, "hub"),
            { color:0x3a2020, stroke:0xb75b5b, size:18 });
    }
}