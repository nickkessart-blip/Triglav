(function(){
    "use strict";

    console.log("[Triglav v10.0] waveManager.js — loading");

    const TELEGRAPH_TIME = 0.5;
    const WAVE_1_SHARE = 0.6;
    const NEXT_WAVE_DELAY = 300;

    function init(scene){
        scene.waveState = {
            waves: [],
            currentWave: -1,
            transitioning: false,
            spawning: false
        };

        const list = scene.preset.enemies || [];

        console.log("[WaveManager] init, enemies in preset:", list.length);

        if(!list.length){
            console.log("[WaveManager] empty enemy list — nothing to do");
            return;
        }

        if(scene.nodeType === "boss"){
            scene.waveState.waves = [list.slice()];
            console.log("[WaveManager] boss room — single wave");
            return;
        }

        if(list.length < 2){
            scene.waveState.waves = [list.slice()];
            console.log("[WaveManager] too few enemies (<2) — single wave");
            return;
        }

        const byGroup = {};
        const ungrouped = [];

        list.forEach(e => {
            if(e.length >= 4 && typeof e[3] === "string"){
                const g = e[3];
                if(!byGroup[g]) byGroup[g] = [];
                byGroup[g].push(e);
            }else{
                ungrouped.push(e);
            }
        });

        if(ungrouped.length){
            if(ungrouped.length < 2){
                byGroup.wave_1 = ungrouped.slice();
            }else{
                const split = Math.max(1, Math.ceil(ungrouped.length * WAVE_1_SHARE));
                if(split >= ungrouped.length){
                    byGroup.wave_1 = ungrouped.slice();
                }else{
                    byGroup.wave_1 = ungrouped.slice(0, split);
                    byGroup.wave_2 = ungrouped.slice(split);
                }
            }
        }

        const order = Object.keys(byGroup).sort((a, b) => {
            const na = parseInt(a.replace(/[^0-9]/g, "")) || 0;
            const nb = parseInt(b.replace(/[^0-9]/g, "")) || 0;
            return na - nb;
        });

        scene.waveState.waves = order.map(k => byGroup[k]).filter(g => g.length);

        console.log("[WaveManager] waves distribution:", scene.waveState.waves.map(w => w.length));
    }

    function startFirstWave(scene){
        if(!scene.waveState || !scene.waveState.waves.length){
            console.log("[WaveManager] startFirstWave: no waves");
            return;
        }
        scene.waveState.currentWave = 0;
        console.log("[WaveManager] startFirstWave — spawning wave 0");
        spawnWave(scene, 0);
    }

    function spawnWave(scene, index){
        const ws = scene.waveState;
        if(!ws) return;

        const wave = ws.waves[index];
        if(!wave || !wave.length) return;
        ws.spawning = true;

        console.log("[WaveManager] spawnWave", index, "— size", wave.length);

        wave.forEach(spawn => {
            const [type, ix, iy] = spawn;
            scene.spawnTelegraph(ix, iy);
        });

        scene.time.delayedCall(TELEGRAPH_TIME * 1000, () => {
            if(!scene.scene || !scene.scene.isActive("arena")) return;
            if(scene.p && scene.p.dead) return;
            if(scene.roomCleared) return;
            ws.spawning = false;

            console.log("[WaveManager] spawning enemies, wave", index);

            wave.forEach(spawn => {
                const [type, ix, iy] = spawn;
                const e = scene.spawnEnemy(type, ix, iy);
                if(type === "boss") scene.boss = e;
            });
        });
    }

    function aliveCount(scene){
        if(!scene.enemies) return 0;
        let n = 0;
        scene.enemies.forEach(e => {
            if(e.active && !e.dead) n++;
        });
        return n;
    }

    function checkAdvance(scene){
        const ws = scene.waveState;
        if(!ws) return;
        if(ws.currentWave < 0) return;
        if(ws.transitioning) return;
        if(ws.spawning) return;
        if(aliveCount(scene) > 0) return;

        const next = ws.currentWave + 1;
        if(next >= ws.waves.length) return;

        ws.transitioning = true;
        console.log("[WaveManager] checkAdvance → wave", next, "in", NEXT_WAVE_DELAY, "ms");

        scene.time.delayedCall(NEXT_WAVE_DELAY, () => {
            if(!scene.scene || !scene.scene.isActive("arena")) return;
            if(scene.p && scene.p.dead) return;

            ws.currentWave = next;
            ws.transitioning = false;
            spawnWave(scene, next);
        });
    }

    function allWavesComplete(scene){
        const ws = scene.waveState;
        if(!ws) return true;
        if(!ws.waves.length) return true;
        if(ws.transitioning) return false;
        if(ws.spawning) return false;
        if(ws.currentWave < ws.waves.length - 1) return false;
        return aliveCount(scene) === 0;
    }

    window.WaveManager = {
        TELEGRAPH_TIME,
        NEXT_WAVE_DELAY,
        init,
        startFirstWave,
        checkAdvance,
        allWavesComplete,
        aliveCount
    };

    console.log("[Triglav v10.0] waveManager.js loaded");
})();
