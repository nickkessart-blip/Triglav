(function(){
    "use strict";

    const CACHE = {};

    function parseMapData(json){
        if(!json || !json.layers) return null;

        const props = {};
        (json.properties || []).forEach(p => {
            props[p.name] = p.value;
        });

        const center = Math.floor((json.width || 23) / 2);
        const tileSize = json.tilewidth || 32;

        const result = {
            roomId: props.roomId || "unknown",
            size: props.sizeN || center,
            roomKind: props.roomKind || "combat",
            killGoal: props.killGoal ?? 7,
            bg: props.bg || null,
            region: props.region || null,
            floorA: props.floorA || null,
            floorB: props.floorB || null,
            floorOverride: [],
            obstacles: [],
            spawns: [],
            gates: [],
            walls: [],
            playerSpawns: {}
        };

        if(props.floorOverride && typeof props.floorOverride === "string"){
            props.floorOverride.split(";").forEach(chunk => {
                const raw = String(chunk).trim();
                if(!raw) return;
                const parts = raw.split(",").map(s => String(s).trim());
                if(parts.length !== 3) return;
                const ix = parseInt(parts[0], 10);
                const iy = parseInt(parts[1], 10);
                const tile = parts[2].trim();
                if(!isNaN(ix) && !isNaN(iy) && tile){
                    result.floorOverride.push({ ix, iy, tile });
                }
            });
        }

        const pxToIx = (px, pxSize) => {
            const half = (pxSize || 0) / 2;
            return Math.round((px + half) / tileSize) - center;
        };

        json.layers.forEach(layer => {
            if(layer.type !== "objectgroup") return;

            (layer.objects || []).forEach(obj => {
                const objProps = {};
                (obj.properties || []).forEach(p => {
                    objProps[p.name] = p.value;
                });

                const ix = pxToIx(obj.x, obj.width || 0);
                const iy = pxToIx(obj.y, obj.height || 0);

                if(obj.type === "TriglavObstacle"){
                    result.obstacles.push({
                        ix: ix,
                        iy: iy,
                        type: objProps.obstacleType || "rock",
                        radius: objProps.radius || 0.6
                    });
                }else if(obj.type === "TriglavSpawn"){
                    const spawnType = objProps.spawnType || "enemy";

                    if(spawnType === "player"){
                        const side = objProps.entrySide || "default";
                        result.playerSpawns[side] = { ix: ix, iy: iy };
                    }else{
                        result.spawns.push({
                            ix: ix,
                            iy: iy,
                            spawnType: spawnType,
                            enemyId: objProps.enemyId || "grunt"
                        });
                    }
                }else if(obj.type === "TriglavGate"){
                    result.gates.push({
                        ix: ix,
                        iy: iy,
                        side: objProps.side || "top"
                    });
                }else if(obj.type === "TriglavWallLine"){
                    const side = objProps.side || "top";
                    const from = objProps.from != null
                        ? parseInt(objProps.from, 10)
                        : -result.size;
                    const to = objProps.to != null
                        ? parseInt(objProps.to, 10)
                        : result.size;

                    result.walls.push({
                        side: side,
                        from: isNaN(from) ? -result.size : from,
                        to:   isNaN(to)   ?  result.size : to,
                        solid: objProps.solid !== false
                    });
                }
            });
        });

        return result;
    }

    function queueRoomMap(scene, roomId){
        if(!roomId) return;

        const key = "room_json_" + roomId;

        if(scene.cache.json.exists(key)) return;

        const path = "maps/rooms/" + roomId + ".json";

        try{
            scene.load.json(key, path);
        }catch(e){
            console.warn("[Triglav] map queue failed:", roomId, e);
        }
    }

    function loadRoomMap(scene, roomId){
        if(!roomId) return null;
        if(CACHE[roomId]) return CACHE[roomId];

        const key = "room_json_" + roomId;

        if(!scene.cache.json.exists(key)){
            return null;
        }

        try{
            const json = scene.cache.json.get(key);
            const parsed = parseMapData(json);
            if(parsed){
                CACHE[roomId] = parsed;
            }
            return parsed;
        }catch(e){
            console.warn("[Triglav] map parse failed:", roomId, e);
            return null;
        }
    }

    function hasRoomMap(scene, roomId){
        return scene.cache.json.exists("room_json_" + roomId);
    }

    window.MapLoader = {
        queueRoomMap,
        loadRoomMap,
        hasRoomMap,
        parseMapData
    };
})();
