/* =========================================================
RestScene — костёр. Лечение + 1 благословение.

v7.1.4:
- без дублей благословений, если есть неповторённые;
- если новых благословений нет, показываем "Продолжить";
- тексты через L();
- защита от RUN.hpRatio == null.
========================================================= */
class RestScene extends Phaser.Scene{
    constructor(){ super("rest"); }

    create(){
        this.cameras.main.setBackgroundColor("#1a0e08");

        /* костёр */
        this.add.image(W/2, 300, "deco_campfire").setScale(3);

        this.add.text(W/2, 80, t("restTitle"), {
            fontSize:36, color:"#ffd98d",
            stroke:"#000", strokeThickness:6
        }).setOrigin(.5);

        this.add.text(W/2, 140,
            L({
                ru:"Ты у костра. Пламя шепчет.",
                en:"You sit by the fire. The flames whisper."
            }),
            {
                fontSize:15,
                color:"#c0a080"
            }
        ).setOrigin(.5);

        /* HP */
        let healed = false;

        if(RUN.hpRatio == null){
            RUN.hpRatio = 1;
        }

        if(RUN.hpRatio < 1){
            RUN.hpRatio = clamp(RUN.hpRatio + 0.5, 0, 1);
            healed = true;
        }

        this.add.text(W/2, 500,
            healed
                ? t("restHealDone")
                : L({
                    ru:"Здоровье уже полное.",
                    en:"Health is already full."
                }),
            {
                fontSize:16,
                color: healed ? "#7dff9a" : "#7f8ca0"
            }
        ).setOrigin(.5);

        /*
        v7.1.4:
        Сначала берём только те благословения, которых ещё нет.
        Если новых осталось меньше трёх — показываем только их.
        Если новых уже нет — просто продолжаем забег.
        */
        const pool = BLESSINGS.filter(b => !RUN.blessings.includes(b.id));

        if(pool.length){
            this.add.text(W/2, 540, t("restChoose"), {
                fontSize:14, color:"#ffd98d"
            }).setOrigin(.5);

            const choices = Phaser.Utils.Array.Shuffle(pool.slice()).slice(0, 3);

            const spacing = 340;
            const startX = W/2 - (choices.length - 1) * spacing / 2;

            choices.forEach((b, i) => {
                const x = startX + i * spacing;

                addButton(this, x, 640, 300, 70,
                    L(b.name) + "\n" + L(b.desc),
                    () => {
                        RUN.blessings.push(b.id);
                        this.finish();
                    },
                    {
                        size:12,
                        color:0x131b29,
                        stroke:0x58677f
                    }
                );
            });
        }else{
            this.add.text(W/2, 540,
                L({
                    ru:"Все благословения уже собраны.",
                    en:"All blessings have already been collected."
                }),
                {
                    fontSize:14,
                    color:"#7f8ca0"
                }
            ).setOrigin(.5);

            addButton(this, W/2, 640, 300, 70, t("continue"), () => {
                this.finish();
            }, {
                size:14,
                color:0x131b29,
                stroke:0x58677f
            });
        }
    }

    finish(){
        RUN.rooms.push("rest");

        /* обновляем выбор следующей двери */
        if(RUN.rooms.length <= RUN.maxRooms){
            generateRunChoices();
        }

        fadeTo(this, "runmap");
    }
}