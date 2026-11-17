/* =========================================================
ТРИГЛАВ v10.8.0 — content-loader.js
Phase 2.2: реестр анимаций и хелперы для спрайтов.

Конвенция:
- Все спрайт-листы грузятся через asset-pack.json как
  { type: "spritesheet", key, url, frameConfig: { frameWidth, frameHeight } }.
- content.json описывает, какие кадры проигрывать и как.
- Если анимации нет — спрайт работает как обычная Image.
========================================================= */
(function(){
    "use strict";

    const CONTENT_KEY = "__content";

    /* =========================================================
       Чтение манифеста
    ========================================================= */
    function getContent(scene){
        if(!scene || !scene.cache || !scene.cache.json) return null;
        if(!scene.cache.json.exists(CONTENT_KEY)) return null;
        try{ return scene.cache.json.get(CONTENT_KEY); }
        catch(e){ return null; }
    }

    /* =========================================================
       Регистрация анимаций в Phaser.AnimationManager
       Структура content.json:
       {
         "anims": {
           "hero_warrior": {
             "idle":   { "key": "hero_warrior_idle",   "fps": 8,  "loop": true },
             "walk":   { "key": "hero_warrior_walk",   "fps": 10, "loop": true },
             "attack": { "key": "hero_warrior_attack", "fps": 12, "loop": false }
           }
         }
       }
    ========================================================= */
    function registerAnimations(scene, content){
        if(!scene || !scene.anims) return;
        content = content || getContent(scene);
        if(!content || !content.anims) return;

        let created = 0;

        Object.keys(content.anims).forEach(baseKey => {
            const group = content.anims[baseKey];
            if(!group || typeof group !== "object") return;

            Object.keys(group).forEach(animName => {
                const def = group[animName];
                if(!def) return;

                const texKey = def.key || (baseKey + "_" + animName);

                if(scene.anims.exists(texKey)) return;
                if(!scene.textures.exists(texKey)) return;

                const tex = scene.textures.get(texKey);
                if(!tex) return;

                /* frameTotal включает __BASE — вычитаем 1 */
                const frameCount = Math.max(0, (tex.frameTotal || 1) - 1);
                if(frameCount < 1) return;

                const frames = [];
                const frameNames = tex.getFrameNames(false);
                if(frameNames.length > 0){
                    frameNames.forEach(fn => {
                        frames.push({ key: texKey, frame: fn });
                    });
                }else{
                    for(let i = 0; i < frameCount; i++){
                        frames.push({ key: texKey, frame: i });
                    }
                }

                try{
                    scene.anims.create({
                        key: texKey,
                        frames: frames,
                        frameRate: def.fps || 10,
                        repeat: def.loop ? -1 : 0
                    });
                    created++;
                }catch(e){
                    console.warn("[content] anim create fail:", texKey, e);
                }
            });
        });

        if(created > 0){
            console.log("[content] animations registered: " + created);
        }
    }

    /* =========================================================
       Хелперы для работы с анимациями
    ========================================================= */
    function getAnims(scene, baseKey){
        const content = getContent(scene);
        if(!content || !content.anims) return null;
        return content.anims[baseKey] || null;
    }

    function getAnimKey(scene, baseKey, animName){
        const anims = getAnims(scene, baseKey);
        if(!anims || !anims[animName]) return null;
        return anims[animName].key || (baseKey + "_" + animName);
    }

    function hasAnim(scene, animKey){
        return !!(scene && scene.anims && scene.anims.exists(animKey));
    }

    /* Играем анимацию у спрайта (если есть). Возвращает true, если проиграли. */
    function playAnim(scene, sprite, baseKey, animName, ignoreIfPlaying){
        if(!sprite || !sprite.anims) return false;
        const animKey = getAnimKey(scene, baseKey, animName);
        if(!animKey) return false;
        if(!scene.anims.exists(animKey)) return false;
        sprite.play(animKey, ignoreIfPlaying !== false);
        return true;
    }

    /* =========================================================
       Создание персонажа (спрайт или image)
       - Если у базы есть анимация idle → создаём sprite и играем.
       - Иначе — обычная image (совместимо со старым кодом).
    ========================================================= */
    function makeCharacterSprite(scene, x, y, baseKey, defaultAnim){
        defaultAnim = defaultAnim || "idle";

        const idleKey = getAnimKey(scene, baseKey, defaultAnim);

        if(idleKey && scene.textures.exists(idleKey)){
            /* Есть анимация — это sprite, играющий idle */
            const sprite = scene.add.sprite(x, y, baseKey);
            sprite.play(idleKey);
            sprite.__baseKey = baseKey;
            sprite.__hasAnim = true;
            return sprite;
        }

        /* Нет анимации — обычная Image */
        const img = scene.add.image(x, y, baseKey);
        img.__baseKey = baseKey;
        img.__hasAnim = false;
        return img;
    }

    /* =========================================================
       Смена анимации по состоянию (walk / attack / hit / death)
       Безопасно работает и для Image (no-op).
    ========================================================= */
    function setAnimState(scene, sprite, baseKey, animName){
        if(!sprite || !sprite.__hasAnim) return false;
        return playAnim(scene, sprite, baseKey, animName);
    }

    /* =========================================================
       Публичный API
    ========================================================= */
    window.ContentLoader = {
        CONTENT_KEY,
        getContent,
        registerAnimations,
        getAnims,
        getAnimKey,
        hasAnim,
        playAnim,
        makeCharacterSprite,
        setAnimState
    };
})();