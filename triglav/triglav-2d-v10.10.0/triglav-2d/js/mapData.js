/* =========================================================
ТРИГЛАВ v7.1.4 — mapData.js
Вся раскладка хаба. Координаты в изометрии.

Изменения v7.1.4:
- Домен: N = 22, перестановка зданий, лагерей, NPC, декора;
- Пещеры: увеличены, подготовлены под диораму;
- совместимо с новым hub_layers.js.
========================================================= */

const HUB_MAPS = {

    /* ==========================================================
       ДОМЕН — LoL-style, синяя половина.
       Правило движения: ix + iy < -3.
    ========================================================== */
    domain: {
        N: 22,

        bounds: {
            minIX: -21,
            maxIX: 21,
            minIY: -21,
            maxIY: 21
        },

        tileA: "tile_grass_a",
        tileB: "tile_grass_b",
        tileDarkA: "tile_grass_dark_a",
        tileDarkB: "tile_grass_dark_b",

        river: {
            tile: "tile_river"
        },

        fog: {
            tile: "tile_fog"
        },

        /*
        Дороги теперь рисуются в hub_layers.js:
        - мид по диагонали;
        - топ по левому краю синей половины;
        - бот по нижнему краю синей половины.
        */

        buildings: [
            /* Сердце Домена — декоративный трон, дальняя часть базы */
            {
                ix: -18,
                iy: -18,
                key: "bld_throne",
                nameKey: "bldThrone",
                kind: "decor",
                maxLvl: 0
            },

            /* Портал забега — рядом со стартом божества */
            {
                ix: -12,
                iy: -13,
                key: "bld_portal",
                nameKey: "bldPortal",
                kind: "portal",
                maxLvl: 0
            },

            /* Кузня — правее и чуть выше */
            {
                ix: -10,
                iy: -17,
                key: "bld_forge",
                nameKey: "bldForge",
                kind: "building",
                metaKey: "forge",
                maxLvl: 3,
                descKeys: ["forge1", "forge2", "forge3"]
            },

            /* Святилище — левее и чуть ниже */
            {
                ix: -18,
                iy: -10,
                key: "bld_shrine",
                nameKey: "bldShrine",
                kind: "building",
                metaKey: "shrine",
                maxLvl: 3,
                descKeys: ["shrine1", "shrine2", "shrine3"]
            },

            /* Обитель Героев — между троном и кузней */
            {
                ix: -14,
                iy: -18,
                key: "bld_ossuary",
                nameKey: "bldOssuary",
                kind: "heroes",
                metaKey: "ossuary",
                maxLvl: 3,
                descKeys: ["ossuary1", "ossuary2", "ossuary3"]
            },

            /* Фонтан — между троном и святилищем */
            {
                ix: -18,
                iy: -14,
                key: "bld_fountain",
                nameKey: "bldFountain",
                kind: "building",
                metaKey: "fountain",
                maxLvl: 3,
                descKeys: ["fountain1", "fountain2", "fountain3"]
            },

            /* Магазин-заглушка — чуть вперёд к реке */
            {
                ix: -10,
                iy: -13,
                key: "bld_shop",
                nameKey: "bldShop",
                kind: "stub",
                maxLvl: 0
            },

            /* Декоративная башня на миде */
            {
                ix: -6,
                iy: -6,
                key: "bld_tower",
                nameKey: "bldTower",
                kind: "decor",
                maxLvl: 0
            }
        ],

        camps: [
            /*
            Лагеря стоят в лесу между линиями.
            Диагональ от базы к реке:
            охотники ближе к топу,
            алхимики в центре,
            жрецы ближе к боту.
            */
            {
                ix: -5,
                iy: -14,
                key: "camp_hunters",
                monKey: "enemy_grunt",
                nameKey: "campHunters",
                kind: "camp",
                metaKey: "hunters",
                maxLvl: 5,
                descKeys: [
                    "hunters1",
                    "hunters2",
                    "hunters3",
                    "hunters4",
                    "hunters5"
                ]
            },
            {
                ix: -9,
                iy: -11,
                key: "camp_alchemists",
                monKey: "enemy_bomber",
                nameKey: "campAlchemists",
                kind: "camp",
                metaKey: "alchemists",
                maxLvl: 5,
                descKeys: [
                    "alchemists1",
                    "alchemists2",
                    "alchemists3",
                    "alchemists4",
                    "alchemists5"
                ]
            },
            {
                ix: -13,
                iy: -8,
                key: "camp_priests",
                monKey: "enemy_shooter",
                nameKey: "campPriests",
                kind: "camp",
                metaKey: "priests",
                maxLvl: 5,
                descKeys: [
                    "priests1",
                    "priests2",
                    "priests3",
                    "priests4",
                    "priests5"
                ]
            }
        ],

        decor: [
            /* дальние деревья */
            ["deco_tree",  -21, -14],
            ["deco_tree2", -21, -16],
            ["deco_tree",  -21, -11],

            ["deco_tree",  -10, -21],
            ["deco_tree2", -14, -20],
            ["deco_tree",   -7, -20],
            ["deco_tree2",  -4, -19],

            /* средний лес */
            ["deco_tree",   -2, -13],
            ["deco_tree",   -3,  -9],
            ["deco_tree2",  -5, -17],

            /* камни */
            ["deco_rock",  -19,  -8],
            ["deco_rock",   -8,  -9],
            ["deco_rock",   -5, -12],
            ["deco_rock",  -16, -19],

            /* кусты и цветы вокруг базы */
            ["deco_bush",  -14, -13],
            ["deco_bush",  -12, -15],
            ["deco_flower",-13, -14],
            ["deco_flower",-15, -13],

            /* костёр возле импровизированной площади */
            ["deco_campfire", -15, -12],

            /* холмы и обрывы */
            ["deco_hill",   -6, -19],
            ["deco_hill",  -17, -20],
            ["deco_cliff", -21,  -7],
            ["deco_cliff",  -2, -18]
        ],

        /* Герои собираются у портала */
        heroBase: {
            ix: -15,
            iy: -13
        },

        npcSpawns: [
            {
                id: "merchant",
                ix: -11,
                iy: -14,
                amp: 1.3
            },
            {
                id: "guard",
                ix: -15,
                iy: -11,
                amp: 1.0
            },
            {
                id: "child",
                ix: -12,
                iy: -13,
                amp: 1.5
            }
        ],

        /* Тёмный трон врага за рекой */
        darkThrone: {
            ix: 9,
            iy: 9
        },

        /* Углы спавна шпионов на синей половине */
        spyCorners: [
            [-19, 2],
            [-19, 6],
            [-15, 2],
            [-19, -2]
        ],

        ladders: {
            /* В Чертог */
            up: {
                ix: -18,
                iy: -16,
                targetLayer: "hall",
                txtKey: "ladderToHall"
            },

            /* В Пещеры */
            down: {
                ix: -12,
                iy: -20,
                targetLayer: "caves",
                txtKey: "ladderToCaves"
            }
        }
    },

    /* ==========================================================
       ЧЕРТОГ — балкон на вершине башни.
    ========================================================== */
    hall: {
        N: 8,

        bounds: {
            minIX: -5,
            maxIX: 5,
            minIY: -4,
            maxIY: 9
        },

        tileA: "tile_hall_a",
        tileB: "tile_hall_b",

        /* Трон игрока на ближнем краю */
        ownThrone: {
            ix: 0,
            iy: 7
        },

        /* Тёмный трон врага напротив */
        darkThrone: {
            ix: 0,
            iy: -3
        },

        /* Книжный шкаф слева */
        bookcase: {
            ix: -4,
            iy: 8
        },

        /* Магазин-заглушка справа */
        shopStub: {
            ix: 4,
            iy: 8
        },

        /* Балкон-вид */
        balconyView: {
            triggerIY: 7,
            backdropOffsetY: 380
        },

        candles: [
            [-3, -2],
            [3, -2],
            [-3, 3],
            [3, 3],
            [-3, 6],
            [3, 6]
        ],

        ladders: {
            down: {
                ix: 0,
                iy: 9,
                targetLayer: "domain",
                txtKey: "ladderToDomain"
            }
        }
    },

    /* ==========================================================
       ПЕЩЕРЫ — увеличенная диорама.
       Водопад слева-сверху, река по центру,
       духи на верхнем берегу, тренировка и алтарь внизу.
    ========================================================== */
    caves: {
        N: 18,

        bounds: {
            minIX: -13,
            maxIX: 13,
            minIY: -9,
            maxIY: 9
        },

        tileA: "tile_cave_a",
        tileB: "tile_cave_b",

        /* Водопад слева-сверху, 5 вертикальных струй */
        waterfall: {
            ix: -11,
            iy: -7,
            count: 5
        },

        /* Река по центру */
        river: {
            tile: "tile_river"
        },

        /* 5 духов на верхнем берегу реки */
        spirits: [
            { id: "perun",   ix: -8, iy: -4 },
            { id: "veles",   ix: -4, iy: -4 },
            { id: "morana",  ix:  0, iy: -4 },
            { id: "stribog", ix:  4, iy: -4 },
            { id: "lada",    ix:  8, iy: -4 }
        ],

        /* Алтарь Испытаний справа-внизу */
        altar: {
            ix: 8,
            iy: 6
        },

        /* Тренировочная арена слева-внизу */
        training: {
            ix: -8,
            iy: 6
        },

        torches: [
            [-11, 0],
            [11, 0],
            [-11, 6],
            [11, 6],
            [-6, -8],
            [6, -8]
        ],

        ladders: {
            up: {
                ix: 0,
                iy: 8,
                targetLayer: "domain",
                txtKey: "ladderToDomain"
            }
        }
    }
};

window.HUB_MAPS = HUB_MAPS;
