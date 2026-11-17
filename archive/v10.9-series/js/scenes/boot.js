/* =========================================================
   BootScene — тихая загрузка + генерация заглушек.
   v10.8.0: грузим content.json (манифест анимаций).
   ========================================================= */
class BootScene extends Phaser.Scene{
    constructor(){ super("boot"); }

    preload(){
        this.load.on("loaderror", (file) => {
            const k = file && file.key ? file.key : "?";
            if(window.ContentLoader && k === ContentLoader.CONTENT_KEY){
                console.log("[content] content.json не найден — используются процедурные заглушки");
            }else{
                console.warn("[assets] missing:", k);
            }
        });

        try{ this.load.pack("assets", "asset-pack.json"); }
        catch(e){ console.warn("[assets] pack load failed:", e); }

        try{
            if(window.ContentLoader){
                this.load.json(ContentLoader.CONTENT_KEY, "content.json");
            }
        }catch(e){
            console.warn("[content] load failed:", e);
        }
    }

    create(){
        if(window.TriglavTextures){
            try{ window.TriglavTextures.generateAll(this); }
            catch(e){ console.error("[tex] generateAll failed:", e); }
        }

        if(window.ContentLoader){
            try{
                const content = ContentLoader.getContent(this);
                if(content){
                    ContentLoader.registerAnimations(this, content);
                }
            }catch(e){
                console.error("[content] register failed:", e);
            }
        }

        this.scene.start("title");
    }
}