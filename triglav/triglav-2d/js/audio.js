/* =========================================================
   ТРИГЛАВ v10.9.8 — audio.js
   Phase 2.3: процедурная музыка биомов.
   4 региона × своя мелодия/темп/тембр/фильтр.
   mp3-файлы (если есть) подхватываются вперёд процедурного фоллбэка.
   ========================================================= */

const AudioBus={
ctx:null,master:null,music:null,sfx:null,noise:null,
_music:null,_musicNode:null,_musicTimer:null,_musicStep:0,
_currentTrack:null,

diagnostics(){
    if(!window.AudioContext&&!window.webkitAudioContext)
        return "AudioContext API отсутствует";
    if(!this.ctx)return "AudioBus: не инициализирован";
    return "AudioBus: "+this.ctx.state+
        " | sr="+this.ctx.sampleRate+
        " | track="+(this._currentTrack||"—")+
        " | master="+(this.master?.gain.value??"?")+
        " | sfx="+(this.sfx?.gain.value??"?");
},

init(){
    if(this.ctx){
        if(this.ctx.state==="suspended"){try{this.ctx.resume();}catch(e){}}
        return true;
    }
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return false;
    try{this.ctx=new AC();}catch(e){return false;}

    this.master=this.ctx.createGain();
    this.master.gain.value=1;
    this.master.connect(this.ctx.destination);

    this.music=this.ctx.createGain();
    this.music.gain.value=.8;
    this.music.connect(this.master);

    this.sfx=this.ctx.createGain();
    this.sfx.gain.value=1;
    this.sfx.connect(this.master);

    const len=Math.floor(this.ctx.sampleRate*.3);
    this.noise=this.ctx.createBuffer(1,len,this.ctx.sampleRate);
    const d=this.noise.getChannelData(0);
    for(let i=0;i<len;i++)d[i]=Math.random()*2-1;

    if(this.ctx.state==="suspended"){try{this.ctx.resume();}catch(e){}}
    this.setVols();
    return true;
},

setVols(){
    if(!this.ctx)return;
    this.master.gain.value=SETTINGS.volM??1;
    this.music.gain.value=SETTINGS.volMu??.8;
    this.sfx.gain.value=SETTINGS.volS??1;
},

/* ===== ТРЕКИ ===== */
/* track: "title" | "hub" | "arena_forest" | "arena_swamp" |
          "arena_stone" | "arena_ice" | "boss" */
playTrack(track){
    if(!this.ctx)this.init();
    if(!this.ctx)return;
    if(this._currentTrack===track && (this._music||this._musicNode))return;
    this.stopMusic();
    this._currentTrack=track;

    /* mp3-попытка */
    const audio=new Audio();
    audio.src="assets/music/"+track+".mp3";
    audio.loop=true;
    audio.volume=SETTINGS.volMu??.8;
    audio.addEventListener("canplaythrough",()=>{
        this._musicNode=audio;
        audio.play().catch(()=>{});
    });
    audio.addEventListener("error",()=>{
        /* fallback — процедурный */
        if(!this._music)this._startProcedural(track);
    });
    audio.load();
},

_startProcedural(track){
    if(!this.ctx||this._music)return;

    /* =========================================================
       CFG — 8 треков.
       step   — длина шага в секундах (темп).
       mVol   — громкость мелодии, bVol — баса.
       fCut   — cutoff lowpass-фильтра мелодии.
       mType  — тембр осциллятора мелодии.
       ========================================================= */
    const CFG={
        title:{
            melody:[110,130.81,164.81,146.83,130.81,110,98,110],
            bass:[55,55,55,55,55,55,55,55],
            step:1.1, mVol:.07, bVol:.04, fCut:900, mType:"triangle"
        },
        hub:{
            melody:[146.83,164.81,196,174.61,164.81,146.83,130.81,146.83],
            bass:[73.42,73.42,73.42,73.42,65.41,65.41,65.41,65.41],
            step:1.35, mVol:.055, bVol:.035, fCut:1100, mType:"sine"
        },

        /* Фоллбэк для арены — если регион не определился. */
        arena:{
            melody:[110,110,146.83,138.59,110,110,98,87.31],
            bass:[55,55,55,55,49,49,49,49],
            step:.75, mVol:.09, bVol:.05, fCut:1400, mType:"sawtooth"
        },

        /* --- Phase 2.3 — треки биомов --- */

        /* ЛЕС — тревожный, средний темп, минорная пентатоника. */
        arena_forest:{
            melody:[196.00, 233.08, 261.63, 311.13,
                    349.23, 311.13, 261.63, 233.08],
            bass:[98.00, 98.00, 98.00, 98.00,
                  87.31, 87.31, 87.31, 87.31],
            step:1.00, mVol:.075, bVol:.045, fCut:1300, mType:"triangle"
        },

        /* БОЛОТО — вязко, медленно, низкий регистр. */
        arena_swamp:{
            melody:[146.83, 155.56, 146.83, 130.81,
                    116.54, 130.81, 146.83, 155.56],
            bass:[73.42, 73.42, 73.42, 73.42,
                  65.41, 65.41, 65.41, 65.41],
            step:1.70, mVol:.065, bVol:.055, fCut:700, mType:"sine"
        },

        /* КАМЕНЬ — марш, чёткий ритм, square. */
        arena_stone:{
            melody:[110.00, 110.00, 146.83, 110.00,
                    130.81, 130.81, 146.83, 164.81],
            bass:[55.00, 55.00, 55.00, 55.00,
                  55.00, 55.00, 55.00, 55.00],
            step:0.60, mVol:.090, bVol:.050, fCut:1500, mType:"square"
        },

        /* ЛЁД — быстро, звонко, высокие ноты, sine. */
        arena_ice:{
            melody:[523.25, 659.25, 783.99, 880.00,
                    783.99, 659.25, 587.33, 659.25],
            bass:[130.81, 130.81, 146.83, 146.83,
                  164.81, 164.81, 146.83, 130.81],
            step:0.45, mVol:.060, bVol:.040, fCut:2400, mType:"sine"
        },

        /* БОСС — тот же, что был. */
        boss:{
            melody:[82.41,82.41,110,103.83,82.41,73.42,65.41,55],
            bass:[41.20,41.20,41.20,41.20,36.71,36.71,36.71,36.71],
            step:.62, mVol:.11, bVol:.06, fCut:1600, mType:"sawtooth"
        }
    };
    const c=CFG[track]||CFG.title;

    try{
        let step=0;
        const playStep=()=>{
            if(!this.ctx||!this._music)return;
            const t=this.ctx.currentTime;

            const o=this.ctx.createOscillator();
            const g=this.ctx.createGain();
            const f=this.ctx.createBiquadFilter();
            f.type="lowpass";f.frequency.value=c.fCut;
            o.type=c.mType;
            o.frequency.value=c.melody[step%c.melody.length];
            g.gain.setValueAtTime(0,t);
            g.gain.linearRampToValueAtTime(c.mVol,t+.05);
            g.gain.exponentialRampToValueAtTime(.001,t+c.step*.9);
            o.connect(f);f.connect(g);g.connect(this.music);
            o.start(t);o.stop(t+c.step);

            const ob=this.ctx.createOscillator();
            const gb=this.ctx.createGain();
            ob.type="sine";
            ob.frequency.value=c.bass[step%c.bass.length];
            gb.gain.setValueAtTime(0,t);
            gb.gain.linearRampToValueAtTime(c.bVol,t+.1);
            gb.gain.exponentialRampToValueAtTime(.001,t+c.step*1.1);
            ob.connect(gb);gb.connect(this.music);
            ob.start(t);ob.stop(t+c.step);

            step++;
        };

        playStep();
        this._musicTimer=setInterval(playStep,c.step*1000);
        this._music={procedural:true,track:track};
    }catch(e){}
},

stopMusic(){
    if(this._musicTimer){clearInterval(this._musicTimer);this._musicTimer=null;}
    if(this._musicNode){try{this._musicNode.pause();}catch(e){}this._musicNode=null;}
    this._music=null;
    this._currentTrack=null;
},

hardTest(){
    if(!this.ctx&&!this.init())return false;
    try{
        if(this.ctx.state==="suspended")this.ctx.resume();
        const o=this.ctx.createOscillator();
        const g=this.ctx.createGain();
        o.type="sine";o.frequency.value=880;g.gain.value=.35;
        o.connect(g);g.connect(this.ctx.destination);
        o.start();o.stop(this.ctx.currentTime+.4);
        return true;
    }catch(e){return false;}
},

tone(f,dur,type,vol,slide){
    if(!this.ctx)return;
    try{
        if(this.ctx.state==="suspended")this.ctx.resume();
        const o=this.ctx.createOscillator();
        const g=this.ctx.createGain();
        o.type=type;
        o.frequency.setValueAtTime(f,this.ctx.currentTime);
        if(slide)o.frequency.exponentialRampToValueAtTime(slide,this.ctx.currentTime+dur);
        g.gain.setValueAtTime(vol,this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(.001,this.ctx.currentTime+dur);
        o.connect(g);g.connect(this.sfx);
        o.start();o.stop(this.ctx.currentTime+dur);
    }catch(e){}
},

burst(dur,vol,ff){
    if(!this.ctx)return;
    try{
        if(this.ctx.state==="suspended")this.ctx.resume();
        const s=this.ctx.createBufferSource();s.buffer=this.noise;
        const g=this.ctx.createGain();
        const f=this.ctx.createBiquadFilter();
        f.type="lowpass";f.frequency.value=ff||1200;
        g.gain.setValueAtTime(vol,this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(.001,this.ctx.currentTime+dur);
        s.connect(f);f.connect(g);g.connect(this.sfx);
        s.start();s.stop(this.ctx.currentTime+dur);
    }catch(e){}
},

play(n){
    if(!this.ctx)this.init();
    if(!this.ctx)return;
    switch(n){
        case"click":    this.tone(880,.08,"sine",.25); break;
        case"error":    this.tone(180,.12,"square",.25,120); break;
        case"swing":    this.tone(340,.12,"triangle",.22,140); break;
        case"hit":      this.tone(180,.09,"square",.28,120); this.burst(.08,.3,1500); break;
        case"hitHeavy": this.tone(120,.18,"square",.32,60); this.tone(260,.13,"triangle",.2,90); this.burst(.16,.35,1100); break;
        case"crit":     this.tone(880,.12,"triangle",.34,1400); this.tone(1320,.1,"sine",.22,900); this.burst(.08,.22,2200); break;
        case"wallSlam": this.tone(80,.28,"sawtooth",.4,42); this.tone(180,.16,"square",.3,80); this.burst(.26,.42,700); break;
        case"hurt":     this.tone(150,.2,"sawtooth",.32,60); break;
        case"dash":     this.tone(260,.15,"sine",.22,540); break;
        case"shoot":    this.tone(500,.1,"sine",.2,240); break;
        case"thunder":  this.burst(.5,.45,500); this.tone(80,.5,"sawtooth",.32,40); break;
        case"playerDeath":this.tone(130,.5,"sawtooth",.35,40); this.burst(.4,.28,500); break;
        case"buy":      this.tone(900,.15,"sine",.28,1300); break;
        case"levelUp":  this.tone(560,.18,"triangle",.28,760); this.tone(760,.24,"sine",.22,1100); break;
        case"burn":     this.burst(.15,.18,800); break;
        case"warmup":   this.tone(700,.15,"sine",.25,1000); break;
        case"river":    this.tone(420,.25,"sine",.2,320); this.burst(.2,.15,600); break;
    }
}
};

window.AudioBus = AudioBus;