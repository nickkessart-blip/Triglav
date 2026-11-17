/* =========================================================
   TitleScene — главное меню
   ========================================================= */
class TitleScene extends Phaser.Scene{
    constructor(){ super("title"); }

    create(){
        this.cameras.main.setBackgroundColor("#05070d");

        this.add.image(W/2, 120, "ui_logo").setScale(3).setAlpha(.9);
        this.add.text(W/2, 180, t("title"), {
            fontSize:64, fontStyle:"bold", color:"#ffd98d",
            stroke:"#000", strokeThickness:8
        }).setOrigin(.5);
        this.add.text(W/2, 242, t("sub"), { fontSize:18, color:"#aeb9cc" }).setOrigin(.5);

        addButton(this, W/2, 440, 340, 56, t("start"),
            () => fadeTo(this, "hub"),
            { color:0x26351f, stroke:0x5bbf75, size:20 });
        addButton(this, W/2, 510, 340, 48, t("settings"),
            () => fadeTo(this, "settings", { from:"title" }));
        addButton(this, W/2, 570, 340, 48, t("credits"),
            () => this.credits());

        this.add.text(W/2, 670, t("controls"), {
            fontSize:13, color:"#718096", align:"center",
            wordWrap:{ width:900 }
        }).setOrigin(.5);

        this.input.once("pointerdown", () => {
            if(window.AudioBus){
                AudioBus.init();
                AudioBus.playTrack("title");
            }
        });
    }

    credits(){
        const m = this.add.rectangle(W/2, H/2, W, H, 0x000000, .92).setDepth(10);
        const x = this.add.text(W/2, 180, t("creditText"), {
            fontSize:22, color:"#cfd6ea", align:"center", lineSpacing:8
        }).setOrigin(.5).setDepth(11);
        const btn = addButton(this, W/2, 560, 220, 46, t("close"), () => {
            m.destroy(); x.destroy(); btn.forEach(v => v.destroy());
        }, { depth:11 });
    }
}