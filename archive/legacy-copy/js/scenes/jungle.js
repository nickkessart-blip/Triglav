/* =========================================================
   JungleChoiceScene — выбор безопасный/древний лагерь
   ========================================================= */
class JungleChoiceScene extends Phaser.Scene{
    constructor(){ super("jungle"); }

    create(){
        this.cameras.main.setBackgroundColor("#071410");

        this.add.text(W/2, 80, t("chooseCamp"), {
            fontSize:32, color:"#7dff9a",
            stroke:"#000", strokeThickness:5
        }).setOrigin(.5);

        this.add.text(W/2, 140,
            "Лес шепчет. Выбери путь: осторожный или жадный.",
            { fontSize:15, color:"#8290a5" }).setOrigin(.5);

        addButton(this, W/2 - 220, 360, 360, 240,
            t("safeCamp") + "\n\n" + t("safeCampDesc"),
            () => {
                RUN.jungleMode = "safe";
                fadeTo(this, "arena",
                    { heroId:RUN.heroId, mode:"run", nodeType:"jungle_safe" });
            },
            { size:15, color:0x1a2f22, stroke:0x4f9c5f });

        addButton(this, W/2 + 220, 360, 360, 240,
            t("dangerCamp") + "\n\n" + t("dangerCampDesc"),
            () => {
                RUN.jungleMode = "danger";
                fadeTo(this, "arena",
                    { heroId:RUN.heroId, mode:"run", nodeType:"jungle_danger" });
            },
            { size:15, color:0x3a2020, stroke:0xb75b5b });

        addButton(this, W/2, 620, 220, 46, t("back"),
            () => fadeTo(this, "runmap"),
            { color:0x1c202b, size:15 });
    }
}