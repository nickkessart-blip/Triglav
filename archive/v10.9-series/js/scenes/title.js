/* =========================================================
TitleScene — главное меню.
New Game / Continue / Settings / Credits.
Фаза 1.1: система сохранений.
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

        const hasSave = !!META.started;

        /* Новая игра */
        addButton(this, W/2, 400, 340, 52, t("newGame"),
            () => this.tryNewGame(hasSave),
            { color:0x26351f, stroke:0x5bbf75, size:19 });

        /* Продолжить */
        const contBtns = addButton(this, W/2, 464, 340, 52, t("continueGame"),
            () => {
                if(!META.started){
                    uiTone(false);
                    return;
                }
                uiTone(true);
                fadeTo(this, "hub");
            },
            {
                color: hasSave ? 0x1a2433 : 0x10141c,
                stroke: hasSave ? 0x4f7fb8 : 0x35445c,
                size:19,
                text: hasSave ? "#ffd98d" : "#5b6576"
            });

        if(!hasSave){
            const hint = this.add.text(W/2, 500, "— " + t("noSaveYet") + " —", {
                fontSize:12, color:"#5b6576"
            }).setOrigin(.5);
        }

        /* Настройки */
        addButton(this, W/2, 528, 340, 44, t("settings"),
            () => fadeTo(this, "settings", { from:"title" }),
            { size:16 });

        /* Авторы */
        addButton(this, W/2, 580, 340, 44, t("credits"),
            () => this.credits(),
            { size:16 });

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

        if(window.AudioBus && AudioBus.ctx){
            AudioBus.playTrack("title");
        }
    }

    tryNewGame(hasSave){
        if(!hasSave){
            /* Нет сохранения — стартуем сразу. */
            resetMeta();
            fadeTo(this, "hub");
            return;
        }

        this.openConfirmNewGame();
    }

    openConfirmNewGame(){
        if(this.confirmOpen) return;
        this.confirmOpen = true;

        const bg = this.add.rectangle(W/2, H/2, W, H, 0x000000, .78)
            .setDepth(5000).setScrollFactor(0);

        const panel = this.add.rectangle(W/2, H/2, 620, 300, 0x0a0f19, .98)
            .setStrokeStyle(3, 0xffd98d)
            .setDepth(5001).setScrollFactor(0);

        const title = this.add.text(W/2, H/2 - 100, t("confirmNewTitle"), {
            fontSize:24, color:"#ffd98d",
            stroke:"#000", strokeThickness:4
        }).setOrigin(.5).setDepth(5002).setScrollFactor(0);

        const body = this.add.text(W/2, H/2 - 20, t("confirmNewBody"), {
            fontSize:14, color:"#cfd6ea", align:"center",
            lineSpacing:6, wordWrap:{ width:520 }
        }).setOrigin(.5).setDepth(5002).setScrollFactor(0);

        const elements = [bg, panel, title, body];

        const close = () => {
            elements.forEach(e => e.destroy && e.destroy());
            this.confirmOpen = false;
        };

        const yes = addButton(this, W/2 - 140, H/2 + 90, 240, 46,
            t("confirmYes"),
            () => {
                close();
                resetMeta();
                fadeTo(this, "hub");
            },
            { color:0x3a1a1a, stroke:0xb75b5b, size:15, depth:5003 });

        const no = addButton(this, W/2 + 140, H/2 + 90, 240, 46,
            t("confirmNo"),
            () => close(),
            { color:0x1c202b, size:15, depth:5003 });

        elements.push(...yes);
        elements.push(...no);

        this.confirmElements = elements;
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