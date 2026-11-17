/* =========================================================
EventScene — безликий кузнец.

v7.1.4:
- награда за событие: 5 осколков, как за узел;
- Фонтан 2: +5 осколков;
- Жрецы 1/4: +10% осколков;
- Жрецы 2: сделка даёт +15% золота;
- магазин учитывает Фонтан 3;
- после покупки событие завершается.
========================================================= */
class EventScene extends Phaser.Scene{
    constructor(){ super("event"); }

    create(){
        this.cameras.main.setBackgroundColor("#080a12");
        this.uiElements = [];
        this.drawMenu();
    }

    /* ============================================================
       ВСПОМОГАТЕЛЬНЫЕ
    ============================================================ */
    push(o){
        this.uiElements.push(o);
        return o;
    }

    clearUI(){
        this.uiElements.forEach(o => o && o.destroy && o.destroy());
        this.uiElements = [];
    }

    /* ============================================================
       ГЛАВНОЕ МЕНЮ СОБЫТИЯ
    ============================================================ */
    drawMenu(){
        this.clearUI();

        const gold = RUN.gold;
        const minCost = Math.min(...SHOP.map(s => s.cost));
        const canShop = gold >= minCost;

        this.push(this.add.rectangle(W/2, 30, W, 60, 0x000000, .45));

        this.push(this.add.text(40, 30, t("gold") + ": " + gold, {
            fontSize:20, color:"#ffd98d", stroke:"#000", strokeThickness:4
        }).setOrigin(0, .5));

        this.push(this.add.text(W - 40, 30, t("shards") + ": " + META.shards, {
            fontSize:16, color:"#44ffff"
        }).setOrigin(1, .5));

        this.push(this.add.text(W/2, 110, t("event"), {
            fontSize:32, color:"#ffd98d"
        }).setOrigin(.5));

        this.push(this.add.text(W/2, 160,
            L({ ru:"«Ничего не бывает бесплатно»", en:"“Nothing is ever free.”" }),
            { fontSize:22, color:"#cfd6ea" }
        ).setOrigin(.5));

        this.push(this.add.text(W/2, 200,
            L({
                ru:"Кузнец без лица предлагает изменить путь твоего героя.",
                en:"A faceless blacksmith offers to change your hero's path."
            }),
            { fontSize:14, color:"#8290a5" }
        ).setOrigin(.5));

        const choices = [
            {
                name: L({ ru:"Сделка", en:"Deal" }),
                desc: L({ ru:"Получить золото.", en:"Gain gold." }),
                cb: () => {
                    let gain = 15;

                    /* Жрецы, уровень 2: +15% золота за узел */
                    if(META.camps.priests >= 2){
                        gain = Math.round(gain * 1.15);
                    }

                    RUN.gold += gain;
                    this.finish();
                }
            },
            {
                name: L({ ru:"Отдых", en:"Rest" }),
                desc: L({ ru:"Восстановить здоровье.", en:"Restore health." }),
                cb: () => {
                    RUN.hpRatio = 1;
                    this.finish();
                }
            }
        ];

        if(canShop){
            choices.push({
                name: L({ ru:"Закалка", en:"Tempering" }),
                desc: L({ ru:"Купить эффект за золото.", en:"Buy an effect for gold." }),
                cb: () => this.drawShop()
            });
        }

        choices.forEach((c, i) => {
            const y = 280 + i * 100;

            const btns = addButton(this, W/2, y, 500, 68, c.name, c.cb, {
                size:18,
                color:0x141b2a
            });

            this.push(btns[0]);
            this.push(btns[1]);

            this.push(this.add.text(W/2, y + 25, c.desc, {
                fontSize:12, color:"#7f8ca0"
            }).setOrigin(.5));
        });

        this.drawInventory(620);

        const back = addButton(this, W/2, 680, 200, 36, t("menu"), () => {
            RUN.active = false;
            fadeTo(this, "hub");
        }, { size:13 });

        this.push(back[0]);
        this.push(back[1]);
    }

    /* ============================================================
       ИНВЕНТАРЬ
    ============================================================ */
    drawInventory(y0){
        this.push(this.add.text(40, y0, t("inventory"), {
            fontSize:14, color:"#ffd98d"
        }));

        if(!RUN.items.length){
            this.push(this.add.text(40, y0 + 22, t("empty"), {
                fontSize:12, color:"#7f8ca0"
            }));
            return;
        }

        RUN.items.forEach((id, i) => {
            const it = SHOP.find(x => x.id === id);
            if(!it) return;

            const col = i % 2;
            const row = Math.floor(i / 2);

            this.push(this.add.text(
                40 + col * 600,
                y0 + 22 + row * 20,
                "◆ " + L(it.name) + " — " + L(it.desc),
                {
                    fontSize:11,
                    color:"#a6e3b6",
                    wordWrap:{ width:560 }
                }
            ));
        });
    }

    /* ============================================================
       МАГАЗИН
    ============================================================ */
    drawShop(){
        this.clearUI();

        this.push(this.add.rectangle(W/2, H/2, W, H, 0x000000, .92));

        this.push(this.add.text(W/2, 70, t("shop"), {
            fontSize:30, color:"#ffd98d"
        }).setOrigin(.5));

        const slots = 3 + META.buildings.forge +
            (META.buildings.fountain >= 3 ? 1 : 0);

        this.push(this.add.text(W/2, 110,
            t("gold") + ": " + RUN.gold +
            "   •   " +
            L({ ru:"Слотов", en:"Slots" }) + ": " + slots,
            {
                fontSize:16,
                color:"#ffd98d",
                stroke:"#000",
                strokeThickness:3
            }
        ).setOrigin(.5));

        /* инвентарь справа */
        this.push(this.add.text(W - 40, 160, t("inventory"), {
            fontSize:14, color:"#ffd98d"
        }).setOrigin(1, 0));

        if(!RUN.items.length){
            this.push(this.add.text(W - 40, 185, t("empty"), {
                fontSize:12, color:"#7f8ca0"
            }).setOrigin(1, 0));
        }else{
            RUN.items.slice(0, 8).forEach((id, i) => {
                const it = SHOP.find(x => x.id === id);
                if(!it) return;

                this.push(this.add.text(W - 40, 185 + i * 22,
                    "◆ " + L(it.name),
                    { fontSize:11, color:"#a6e3b6" }
                ).setOrigin(1, 0));
            });
        }

        const offered = Phaser.Utils.Array.Shuffle(SHOP.slice()).slice(0, slots);

        const cols = Math.min(4, slots);
        const cellW = 200;
        const cellH = 170;
        const startX = W/2 - (cols - 1) * cellW / 2 - 40;
        const startY = 280;

        offered.forEach((it, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);

            const x = startX + col * cellW;
            const y = startY + row * (cellH + 20);

            const afford = RUN.gold >= it.cost;

            const label = L(it.name) + "\n\n" +
                it.cost + " " + t("gold") + "\n" +
                L(it.desc);

            const btns = addButton(this, x, y, cellW - 20, cellH, label, () => {
                if(RUN.gold < it.cost){
                    uiTone(false);
                    return;
                }

                RUN.gold -= it.cost;
                RUN.items.push(it.id);

                AudioBus.play("buy");

                /*
                После покупки предмета событие завершается.
                Это сохраняем из фикса v7.1.1.
                */
                this.finish();
            }, {
                size:12,
                color: afford ? 0x151c29 : 0x201418,
                stroke: afford ? 0x56627d : 0x804040,
                depth:52
            });

            this.push(btns[0]);
            this.push(btns[1]);
        });

        /* Назад — вернуться в меню события без покупки */
        const back = addButton(this, W/2, H - 60, 200, 40, t("back"), () => {
            this.drawMenu();
        }, { size:14, depth:52 });

        this.push(back[0]);
        this.push(back[1]);
    }

    /* ============================================================
       ЗАВЕРШЕНИЕ УЗЛА
    ============================================================ */
    finish(){
        RUN.rooms.push("event");

        /*
        v7.1.4:
        Событие — это полноценный узел.
        Базовая награда: 5 осколков.
        Фонтан 2 даёт ещё +5.
        Жрецы 1/4 дают +10% каждый.
        */
        let reward = 5;

        if(META.buildings.fountain >= 2){
            reward += 5;
        }

        if(META.camps.priests >= 1){
            reward = Math.round(reward * 1.1);
        }

        if(META.camps.priests >= 4){
            reward = Math.round(reward * 1.1);
        }

        RUN.shardsEarned += reward;

        if(RUN.rooms.length <= RUN.maxRooms){
            generateRunChoices();
        }

        fadeTo(this, "runmap");
    }
}