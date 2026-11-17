/* =========================================================
   SettingsScene
   ========================================================= */
class SettingsScene extends Phaser.Scene{
    constructor(){ super("settings"); }
    init(d){ this.from = d.from || "title"; }

    create(){
        this.cameras.main.setBackgroundColor("#05070d");
        this.add.rectangle(W/2, H/2, W, H, 0x000000, .92);
        this.add.text(W/2, 50, t("settings"),
            { fontSize:30, color:"#ffd98d" }).setOrigin(.5);

        this.add.text(180, 105, t("setGraphics"), { fontSize:18, color:"#8fd3ff" });

        addButton(this, 640, 140, 320, 40,
            t("setFullscreen") + ": " + (SETTINGS.fullscreen ? t("on") : t("off")),
            () => {
                SETTINGS.fullscreen = !SETTINGS.fullscreen;
                if(SETTINGS.fullscreen) this.scale.startFullscreen();
                else this.scale.stopFullscreen();
                persistSettings();
                this.scene.restart();
            }, { size:14 });

        addButton(this, 640, 185, 320, 40,
            t("setParticles") + ": " +
            (SETTINGS.particles > 1 ? "HIGH" : SETTINGS.particles < 1 ? "LOW" : "MED"),
            () => {
                SETTINGS.particles = SETTINGS.particles < 1 ? 1 :
                                       SETTINGS.particles > 1 ? .5 : 1.5;
                persistSettings();
                this.scene.restart();
            }, { size:14 });

        addButton(this, 640, 235, 320, 40,
            t("setShake") + ": " + (SETTINGS.shake ? t("on") : t("off")),
            () => {
                SETTINGS.shake = !SETTINGS.shake;
                persistSettings();
                this.scene.restart();
            }, { size:14 });

        this.add.text(180, 320, t("setAudio"), { fontSize:18, color:"#8fd3ff" });

        addSlider(this, 640, 355, 320, t("master"),
            () => SETTINGS.volM, v => { SETTINGS.volM = v; });
        addSlider(this, 640, 400, 320, t("music"),
            () => SETTINGS.volMu, v => { SETTINGS.volMu = v; });
        addSlider(this, 640, 445, 320, t("sfx"),
            () => SETTINGS.volS, v => { SETTINGS.volS = v; });

        const diagT = this.add.text(W/2, 490, "", {
            fontSize:11, color:"#8fd3ff", align:"center",
            wordWrap:{ width:900 }, fontFamily:"monospace"
        }).setOrigin(.5);

        const refreshDiag = () => {
            if(!window.AudioBus){
                diagT.setText("❌ window.AudioBus не найден.");
                diagT.setColor("#ff9b9b"); return;
            }
            if(!AudioBus.ctx) AudioBus.init();
            diagT.setText(AudioBus.diagnostics());
            diagT.setColor(AudioBus.ctx && AudioBus.ctx.state === "running" ? "#7dff9a" : "#ffd98d");
        };
        refreshDiag();

        addButton(this, 540, 530, 320, 40, t("testSound"), () => {
            SETTINGS.volM = 1; SETTINGS.volMu = .8; SETTINGS.volS = 1;
            persistSettings();
            AudioBus.init(); AudioBus.setVols();
            AudioBus.playTrack("title");
            AudioBus.hardTest();
            refreshDiag();
        }, { size:14, color:0x1b2e20, stroke:0x4f9c5f });

        addButton(this, 640, 585, 320, 40, LANG.cur.toUpperCase(), () => {
            LANG.cur = LANG.cur === "ru" ? "en" : "ru";
            SETTINGS.lang = LANG.cur;
            persistSettings();
            this.scene.restart();
        }, { size:15 });

        addButton(this, W/2, 655, 220, 44, t("back"), () => {
            if(window.AudioBus){ AudioBus.init(); AudioBus.setVols(); }
            fadeTo(this, this.from);
        }, { size:16 });
    }
}