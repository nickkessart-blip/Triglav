/* =========================================================
   BootScene — тихая загрузка + генерация заглушек
   ========================================================= */
class BootScene extends Phaser.Scene{
    constructor(){ super("boot"); }

    preload(){
        this.load.on("loaderror", (file) => {
            console.warn("[assets] missing:", file.key || "?");
        });
        try{ this.load.pack("assets", "assets/asset-pack.json"); }
        catch(e){ console.warn("[assets] pack load failed:", e); }
    }

    create(){
        if(window.TriglavTextures){
            try{ window.TriglavTextures.generateAll(this); }
            catch(e){ console.error("[tex] generateAll failed:", e); }
        }
        this.scene.start("title");
    }
}