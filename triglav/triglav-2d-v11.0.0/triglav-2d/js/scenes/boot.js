/* =========================================================
   BootScene — тихая загрузка + генерация заглушек.
   v10.8.0: грузим content.json (манифест анимаций).
   ========================================================= */
class BootScene extends Phaser.Scene{
    constructor(){ super("boot"); }

    preload(){
        this.add.text(640,296,"ТРИГЛАВ",{fontFamily:"Georgia, serif",fontSize:42,color:"#e8d8b8"}).setOrigin(.5);
        const bar=this.add.rectangle(400,385,0,3,0x74b4aa).setOrigin(0,.5);
        this.add.rectangle(640,385,480,5,0x2b3d36).setDepth(-1);
        const progress=this.add.text(640,425,"Подготовка Домена…",{fontSize:14,color:"#8ea197"}).setOrigin(.5);
        this.load.on("progress",v=>{bar.width=480*v;progress.setText("Подготовка Домена  "+Math.round(v*100)+"%");});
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

        if(window.Presentation) Presentation.prepare(this);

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