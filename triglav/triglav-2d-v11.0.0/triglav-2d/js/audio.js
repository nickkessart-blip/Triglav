/* Original composed MP3 score + procedural combat sound effects. */
const AudioBus={
ctx:null,master:null,music:null,sfx:null,noise:null,_currentTrack:null,
_buffers:new Map(),_requests:new Map(),_musicNode:null,_trackTicket:0,
init(){
 if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});return true;}
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
 try{this.ctx=new AC();}catch(e){return false;}
 this.master=this.ctx.createGain();this.music=this.ctx.createGain();this.sfx=this.ctx.createGain();
 const compressor=this.ctx.createDynamicsCompressor();compressor.threshold.value=-10;compressor.ratio.value=4;
 this.music.connect(this.master);this.sfx.connect(this.master);this.master.connect(compressor);compressor.connect(this.ctx.destination);
 this.noise=this.ctx.createBuffer(1,Math.floor(this.ctx.sampleRate*.6),this.ctx.sampleRate);
 const data=this.noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 this.setVols();return true;
},
setVols(){
 if(!this.ctx)return;const t=this.ctx.currentTime;
 for(const [node,value] of [[this.master,SETTINGS.volM],[this.music,SETTINGS.volMu*.48],[this.sfx,SETTINGS.volS*.55]]){
  node.gain.setTargetAtTime(Math.max(0,Math.min(1,value)),t,.035);
 }
},
async playTrack(track){
 if(!this.init())return;if(this._currentTrack===track)return;
 this._currentTrack=track;const ticket=++this._trackTicket;
 try{
  if(!this._requests.has(track)&&!this._buffers.has(track))this._requests.set(track,fetch('assets/music/'+track+'.mp3').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();}).then(b=>this.ctx.decodeAudioData(b)).then(b=>{this._buffers.set(track,b);return b;}).finally(()=>this._requests.delete(track)));
  const buffer=this._buffers.get(track)||await this._requests.get(track);
  if(ticket!==this._trackTicket)return;
  // Keep decoded music bounded on machines with 6 GB RAM. Sources own their crossfade buffer.
  for(const key of this._buffers.keys()){if(this._buffers.size<=3)break;if(key!==track)this._buffers.delete(key);}
  const source=this.ctx.createBufferSource(),fade=this.ctx.createGain(),now=this.ctx.currentTime;
  source.buffer=buffer;source.loop=true;source.connect(fade);fade.connect(this.music);
  fade.gain.setValueAtTime(0,now);fade.gain.linearRampToValueAtTime(1,now+.7);
  const previous=this._musicNode;
  if(previous){previous.fade.gain.cancelScheduledValues(now);previous.fade.gain.setValueAtTime(previous.fade.gain.value,now);previous.fade.gain.linearRampToValueAtTime(0,now+.7);try{previous.source.stop(now+.75);}catch(e){}}
  source.onended=()=>{source.disconnect();fade.disconnect();};source.start();this._musicNode={source,fade};
 }catch(e){if(ticket===this._trackTicket){this._currentTrack=null;console.warn('[audio] track unavailable:',track);}}
},
stopMusic(){
 this._trackTicket++;this._currentTrack=null;
 if(this._musicNode){try{this._musicNode.source.stop();}catch(e){}this._musicNode=null;}
},
diagnostics(){return this.ctx?'Аудио: '+this.ctx.state+' · '+(this._currentTrack||'—'):'Нажмите кнопку для включения звука';},
hardTest(){if(!this.init())return false;this.tone(660,.18,'sine',.14);return true;},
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
        case"guard": this.tone(360,.32,"sine",.22,720); this.tone(540,.2,"triangle",.08); break;
        case"warning": this.tone(180,.2,"triangle",.12,260); break;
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