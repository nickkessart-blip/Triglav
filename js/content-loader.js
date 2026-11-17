/* Explicit frame manifests. Animated characters retain their base identity. */
(function(){
    'use strict';
    const CONTENT_KEY='__content';
    function getContent(scene){return scene?.cache.json.get(CONTENT_KEY)||null;}
    function getAnims(scene,base){return getContent(scene)?.anims?.[base]||null;}
    function getAnimKey(scene,base,state){return getAnims(scene,base)?.[state]?.key||null;}
    function registerAnimations(scene,content){
        for(const [base,states] of Object.entries((content||getContent(scene))?.anims||{})){
            for(const [state,def] of Object.entries(states)){
                const key=def.key||base+'_'+state,texture=def.texture||key;
                if(scene.anims.exists(key)||!scene.textures.exists(texture))continue;
                const frames=(def.frames||scene.textures.get(texture).getFrameNames(false)).map(frame=>({key:texture,frame}));
                if(frames.length)scene.anims.create({key,frames,frameRate:def.fps||10,repeat:def.loop?-1:0});
            }
        }
    }
    function playAnim(scene,sprite,base,state,ignoreIfPlaying=true){
        const key=getAnimKey(scene,base,state);
        if(!sprite?.anims||!key||!scene.anims.exists(key))return false;
        sprite.play(key,ignoreIfPlaying);return true;
    }
    function bind(scene,sprite,base){
        sprite.__baseKey=base;sprite.__hasAnim=!!getAnimKey(scene,base,'idle');sprite._actionUntil=0;
        if(sprite.__hasAnim)playAnim(scene,sprite,base,'idle');
        return sprite;
    }
    function makeCharacterSprite(scene,x,y,base,defaultAnim='idle'){
        const sprite=scene.add.sprite(x,y,base);bind(scene,sprite,base);playAnim(scene,sprite,base,defaultAnim);return sprite;
    }
    function action(scene,sprite,state='attack',ms=240){
        if(!sprite?.__hasAnim)return;
        sprite._actionUntil=scene.time.now+ms;playAnim(scene,sprite,sprite.__baseKey,state,false);
    }
    function locomotion(scene,sprite,moving,faceRight){
        if(!sprite)return;
        if(typeof faceRight==='boolean')sprite.setFlipX(!faceRight);
        if(scene.time.now<(sprite._actionUntil||0))return;
        playAnim(scene,sprite,sprite.__baseKey,moving?'walk':'idle');
    }
    window.ContentLoader={CONTENT_KEY,getContent,getAnims,getAnimKey,registerAnimations,playAnim,bind,action,locomotion,
        hasAnim:(s,k)=>!!s?.anims.exists(k),makeCharacterSprite,
        setAnimState:(s,o,b,a)=>playAnim(s,o,b,a)};
})();
