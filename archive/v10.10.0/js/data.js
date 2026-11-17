/* =========================================================
ТРИГЛАВ v10.9.0 — data.js
Phase 2.2: тайлы и декор биомов.
========================================================= */

window.BUILD_VERSION = "v10.10.0";
window.BUILD_DATE    = "2026-10-26";
// Some browsers disallow storage. A failed save must never stop the game.
window.SafeStorage = {
    get(key){ try { return localStorage.getItem(key); } catch(e){ return null; } },
    set(key,value){ try { localStorage.setItem(key,value); return true; } catch(e){ return false; } }
};

window.LANG = { cur: "ru" };
/* test-patch-ok-v3 */
/* test-patch-ok */

function L(o){
    return o?.[LANG.cur] ?? o?.ru ?? "";
}

function t(k){
    return STRINGS[k]?.[LANG.cur] ?? STRINGS[k]?.ru ?? k;
}

/* =========================================================
STRINGS
========================================================= */
const STRINGS = {
    title:       { ru:"ТРИГЛАВ",               en:"TRIGLAV" },
    sub:         { ru:"Осколки Мира",          en:"Shards of the World" },
    start:       { ru:"Войти в домен",         en:"Enter the domain" },
    newGame:     { ru:"Новая игра",            en:"New game" },
    continueGame:{ ru:"Продолжить",            en:"Continue" },
    settings:    { ru:"Настройки",             en:"Settings" },
    credits:     { ru:"Авторы",                en:"Credits" },
    back:        { ru:"Назад",                 en:"Back" },
    close:       { ru:"Закрыть",               en:"Close" },
    menu:        { ru:"Главное меню",          en:"Main menu" },
    mainMenu:    { ru:"В главное меню",        en:"To main menu" },
    hub:         { ru:"ДОМЕН",                 en:"DOMAIN" },
    shards:      { ru:"Осколки",               en:"Shards" },
    run:         { ru:"Забег",                 en:"Run" },
    training:    { ru:"Тренировка",            en:"Training" },
    heroes:      { ru:"Герои",                 en:"Heroes" },
    max:         { ru:"МАКС",                  en:"MAX" },
    chooseHero:  { ru:"ГЕРОИ",                 en:"HEROES" },
    startRun:    { ru:"Начать забег",          en:"Start run" },
    startTraining:{ ru:"Тренироваться",        en:"Train" },
    gold:        { ru:"Золото",                en:"Gold" },
    inventory:   { ru:"ИНВЕНТАРЬ",             en:"INVENTORY" },
    empty:       { ru:"— пусто —",             en:"— empty —" },
    controls:    {
        ru:"WASD — движение • ЛКМ — атака • ПКМ — навык • Q — способность • R — ульта • Space — рывок • Tab — билд • Esc — меню",
        en:"WASD — move • LMB — attack • RMB — skill • Q — ability • R — ultimate • Space — dash • Tab — build • Esc — menu"
    },
    hp:          { ru:"Здоровье",              en:"Health" },
    energy:      { ru:"Энергия",               en:"Energy" },
    build:       { ru:"БИЛД",                  en:"BUILD" },
    lane:        { ru:"Линия",                 en:"Lane" },
    jungle:      { ru:"Лес",                   en:"Jungle" },
    event:       { ru:"Событие",               en:"Event" },
    shop:        { ru:"Закуп",                 en:"Shop" },
    boss:        { ru:"Герой-босс",            en:"Hero boss" },
    complete:    { ru:"Узел завершён",         en:"Node complete" },
    choosePath:  { ru:"Выбери следующий узел", en:"Choose the next node" },
    laneGoal:    { ru:"Разбей волну",          en:"Break the wave" },
    jungleGoal:  { ru:"Зачисти лагерь",        en:"Clear the camp" },
    bossGoal:    { ru:"Победи босса",          en:"Defeat the boss" },
    continue:    { ru:"Продолжить",            en:"Continue" },
    victory:     { ru:"ПОБЕДА",                en:"VICTORY" },
    defeat:      { ru:"ЗАБЕГ ОКОНЧЕН",         en:"RUN ENDED" },
    returnHub:   { ru:"Вернуться в домен",     en:"Return to domain" },
    newHero:     { ru:"Мара открыта",          en:"Mara unlocked" },
    bush:        { ru:"СКРЫТ В КУСТАХ",        en:"HIDDEN IN BUSHES" },
    tutDone:     { ru:"ТРЕНИРОВКА ЗАВЕРШЕНА",  en:"TRAINING COMPLETE" },
    noShards:    { ru:"Не хватает Осколков",   en:"Not enough Shards" },
    skills:      { ru:"НАВЫКИ",                en:"ABILITIES" },
    skins:       { ru:"СКИНЫ",                 en:"SKINS" },
    skinsSoon:   { ru:"Скины — V7.2",          en:"Skins — V7.2" },
    unlockAfterBoss:{
        ru:"Откроется после победы над первым боссом",
        en:"Unlocked after defeating the first boss"
    },
    setGraphics:  { ru:"Графика",       en:"Graphics" },
    setAudio:     { ru:"Звук",          en:"Audio" },
    setLanguage:  { ru:"Язык",          en:"Language" },
    setFullscreen:{ ru:"Полный экран",  en:"Fullscreen" },
    setParticles: { ru:"Эффекты",       en:"Effects" },
    setShake:     { ru:"Тряска",        en:"Screen shake" },
    master:       { ru:"Общая",         en:"Master" },
    music:        { ru:"Музыка",        en:"Music" },
    sfx:          { ru:"Эффекты",       en:"SFX" },
    testSound:    { ru:"Проверить звук",en:"Test sound" },
    on:           { ru:"ВКЛ",           en:"ON" },
    off:          { ru:"ВЫКЛ",          en:"OFF" },
    buildUpgrades:{ ru:"УЛУЧШЕНИЯ ДОМЕНА", en:"DOMAIN UPGRADES" },
    nodeProgress: { ru:"Узел",           en:"Node" },
    chooseCamp:   { ru:"ВЫБЕРИ ЛАГЕРЬ", en:"CHOOSE THE CAMP" },
    safeCamp:     { ru:"БЕЗОПАСНЫЙ ЛАГЕРЬ", en:"SAFE CAMP" },
    safeCampDesc: {
        ru:"5 врагов. Стандартные награды (5 ✦).",
        en:"5 enemies. Standard rewards (5 ✦)."
    },
    dangerCamp:   { ru:"ДРЕВНИЙ ЛАГЕРЬ", en:"ANCIENT CAMP" },
    dangerCampDesc:{
        ru:"8 врагов. +50% осколков (8 ✦) и +1 предмет в SHOP.",
        en:"8 enemies. +50% shards (8 ✦) and +1 SHOP item."
    },
    creditText: {
        ru:"ТРИГЛАВ: Осколки Мира\nPhase 2.2 — v10.9.4\n\nMOBA × Hades × мрачная мифология.",
        en:"TRIGLAV: Shards of the World\nPhase 2.2 — v10.9.4\n\nMOBA × Hades × dark mythology."
    },

    hubHint:     { ru:"E — ",         en:"E — " },
    hubUpgrade:  { ru:"Улучшить",     en:"Upgrade" },
    hubLevel:    { ru:"Ур.",          en:"Lv." },
    hubMax:      { ru:"МАКС",         en:"MAX" },
    hubNeedShards:{ ru:"Не хватает Осколков", en:"Not enough Shards" },
    hubTalk:     { ru:"E — поговорить", en:"E — talk" },
    hubSoon:     { ru:"Скоро — V7.2", en:"Soon — V7.2" },
    hubFog:      { ru:"Территория врага", en:"Enemy territory" },
    hubYou:      { ru:"ВАША БАЗА",    en:"YOUR BASE" },
    hubHeart:    { ru:"СЕРДЦЕ ДОМЕНА",en:"HEART OF DOMAIN" },
    hubEnemy:    { ru:"ВРАЖЕСКИЙ ДОМЕН", en:"ENEMY DOMAIN" },
    hubMove:     {
        ru:"WASD — идти • E — взаимодействовать • Esc — пауза",
        en:"WASD — walk • E — interact • Esc — pause"
    },

    layer_domain: { ru:"ДОМЕН",   en:"DOMAIN" },
    layer_hall:   { ru:"ЧЕРТОГ",  en:"HALL" },
    layer_caves:  { ru:"ПЕЩЕРЫ",  en:"CAVES" },
    layerHint: {
        ru:"Q — вверх (Чертог) • Z — вниз (Пещеры)",
        en:"Q — up (Hall) • Z — down (Caves)"
    },
    ladderUp:       { ru:"Лестница вверх",       en:"Ladder up" },
    ladderDown:     { ru:"Лестница вниз",        en:"Ladder down" },
    ladderToHall:   { ru:"Подняться в Чертог",   en:"Climb to Hall" },
    ladderToDomain: { ru:"Спуститься в Домен",   en:"Descend to Domain" },
    ladderToCaves:  { ru:"Спуститься в Пещеры",  en:"Descend to Caves" },
    layerLocked:    { ru:"Слой закрыт",          en:"Layer locked" },

    hallStats:      { ru:"СТАТИСТИКА",            en:"STATISTICS" },
    hallRuns:       { ru:"Забегов",               en:"Runs" },
    hallKills:      { ru:"Убийств",               en:"Kills" },
    hallBosses:     { ru:"Боссов побеждено",      en:"Bosses defeated" },
    hallLore:       { ru:"ЛОР-ЗАПИСКИ",           en:"LORE NOTES" },
    hallLoreFound:  { ru:"Найдено",               en:"Found" },
    hallLoreEmpty:  { ru:"— пусто —",             en:"— empty —" },
    hallVoices:     { ru:"Голоса-покровители",    en:"Patron voices" },
    hallVoicesSoon: { ru:"Скоро — V7.2",          en:"Soon — V7.2" },
    hallDarkThrone: { ru:"Тёмный трон врага",     en:"Enemy's dark throne" },
    hallDarkThroneBig:{
        ru:"Трон растёт. Враг силён.",
        en:"The throne grows. The enemy is strong."
    },
    hallDarkThroneSmall:{
        ru:"Трон трещит. Враг слабеет.",
        en:"The throne cracks. The enemy weakens."
    },
    hallThroneSelf: { ru:"Сердце Домена",         en:"Heart of Domain" },

    cavesSpiritsTitle:{ ru:"ДУХИ-ПОКРОВИТЕЛИ",   en:"SPIRIT PATRONS" },
    cavesSpiritTalk: { ru:"E — говорить",         en:"E — talk" },
    cavesAltar:      { ru:"Алтарь Испытаний",     en:"Altar of Trials" },
    cavesAltarSoon:  { ru:"Скоро — V7.3",         en:"Soon — V7.3" },
    cavesTraining:   { ru:"Тренировочная арена",  en:"Training arena" },
    cavesTrainingDesc:{
        ru:"Свободный бой. Без последствий.",
        en:"Free fight. No consequences."
    },
    spiritsHint: {
        ru:"Духи внимательно смотрят на тебя",
        en:"The spirits watch you carefully"
    },

    spyAlert:       { ru:"Враг подглядывает...", en:"The enemy is watching..." },
    prophecyPrefix: { ru:"Голос врага:",         en:"Enemy's voice:" },

    roomChoose:   { ru:"Выбери дверь",        en:"Choose the door" },
    roomProgress: { ru:"Комната",             en:"Room" },
    roomLane:     { ru:"Линия",               en:"Lane" },
    roomLaneDesc: {
        ru:"Волна мобов. Стандартная награда.",
        en:"Wave of mobs. Standard reward."
    },
    roomJungle:   { ru:"Лес",                 en:"Jungle" },
    roomJungleDesc:{
        ru:"Элитный лес. Выбор safe/danger.",
        en:"Elite jungle. Choice safe/danger."
    },
    roomEvent:    { ru:"Событие",             en:"Event" },
    roomEventDesc:{
        ru:"Встреча с NPC. 1 из 3.",
        en:"NPC encounter. 1 of 3."
    },
    roomRest:     { ru:"Костёр",              en:"Campfire" },
    roomRestDesc: {
        ru:"Отдых. Восстановление HP.",
        en:"Rest. HP restore."
    },
    roomBoss:     { ru:"БОСС",                en:"BOSS" },
    roomBossDesc: {
        ru:"Финальный враг биома.",
        en:"Final enemy of the biome."
    },
    restTitle:    { ru:"ОТДЫХ У КОСТРА",      en:"REST AT CAMPFIRE" },
    restHealDone: {
        ru:"Ты отдохнул. HP восстановлено.",
        en:"You rested. HP restored."
    },
    restChoose:   { ru:"Возьми благословение", en:"Take a blessing" },

    biomeCleared:     { ru:"БИОМ ПРОЙДЕН",        en:"BIOME CLEARED" },
    runVictory:       { ru:"ЗАБЕГ ЗАВЕРШЁН",      en:"RUN COMPLETE" },
    nextBiome:        { ru:"В следующий регион",  en:"To the next biome" },
    nextBiomeTitle:   { ru:"СЛЕДУЮЩИЙ РЕГИОН",    en:"NEXT BIOME" },
    regionLabel:      { ru:"РЕГИОН",              en:"REGION" },
    bossDefeated:     { ru:"БОСС ПОВЕРЖЕН",       en:"BOSS DEFEATED" },

    chooseAspect: { ru:"АСПЕКТ",              en:"ASPECT" },
    aspectLocked: { ru:"Закрыт",              en:"Locked" },
    aspectII:     { ru:"Аспект II",           en:"Aspect II" },
    chooseRelic:  { ru:"РЕЛИКВИЯ",            en:"RELIC" },
    relicSoon:    { ru:"Реликвии — V7.2",     en:"Relics — V7.2" },
    skinSoon:     { ru:"Скины — V7.2",        en:"Skins — V7.2" },

    bldThrone:    { ru:"Сердце Домена",       en:"Heart of Domain" },
    bldPortal:    { ru:"Портал Забега",       en:"Run Portal" },
    bldForge:     { ru:"Кузня",               en:"Forge" },
    bldShrine:    { ru:"Святилище",           en:"Shrine" },
    bldOssuary:   { ru:"Обитель Героев",      en:"Hall of Heroes" },
    bldFountain:  { ru:"Фонтан",              en:"Fountain" },
    bldShop:      { ru:"Магазин",             en:"Shop" },
    bldTower:     { ru:"Декоративная башня",  en:"Decorative tower" },
    bldAltar:     { ru:"Алтарь Испытаний",    en:"Altar of Trials" },
    bldTraining:  { ru:"Тренировочная арена", en:"Training arena" },
    campHunters:  { ru:"Лагерь Охотников",    en:"Hunters' Camp" },
    campAlchemists:{ ru:"Лагерь Алхимиков",   en:"Alchemists' Camp" },
    campPriests:  { ru:"Лагерь Жрецов",       en:"Priests' Camp" },

    forge1:  { ru:"Третья атака: +15% к шансу крита.", en:"Third attack: +15% crit chance." },
    forge2:  { ru:"Крит наносит x2 вместо x1.5.", en:"Crit deals x2 instead of x1.5." },
    forge3:  { ru:"Криты поджигают цель.",         en:"Crits ignite the target." },
    shrine1: { ru:"Одно возрождение за забег.",    en:"One revive per run." },
    shrine2: { ru:"+2 сек неуязвимости после возрождения.", en:"+2s invuln after revive." },
    shrine3: { ru:"Второе возрождение.",           en:"Second revive." },
    ossuary1:{ ru:"+1 вариант благословения на выбор. Heroic — в разработке.", en:"+1 blessing choice. Heroic is in development." },
    ossuary2:{ ru:"Следующий этап: Heroic (в разработке).", en:"Next stage: Heroic (in development)." },
    ossuary3:{ ru:"Следующий этап: классовые Heroic (в разработке).", en:"Next stage: class Heroic (in development)." },
    fountain1:{ ru:"+10 стартового золота за забег.", en:"+10 starting gold per run." },
    fountain2:{ ru:"+5 осколков за каждый узел.",   en:"+5 shards per node." },
    fountain3:{ ru:"+1 слот предметов.",             en:"+1 item slot." },

    hunters1: { ru:"+5% урона атакой.",                en:"+5% attack damage." },
    hunters2: { ru:"+10% урона способностей.",         en:"+10% ability damage." },
    hunters3: { ru:"+3% шанс крита.",                  en:"+3% crit chance." },
    hunters4: { ru:"+5% урона атакой.",                en:"+5% attack damage." },
    hunters5: { ru:"+10% шанс крита.",                 en:"+10% crit chance." },
    alchemists1:{ ru:"+10 макс. HP.",                  en:"+10 max HP." },
    alchemists2:{ ru:"+15% эффективность лечения.",    en:"+15% heal effect." },
    alchemists3:{ ru:"Убийства дают +2 HP.",           en:"Kills give +2 HP." },
    alchemists4:{ ru:"+20 макс. HP.",                  en:"+20 max HP." },
    alchemists5:{
        ru:"После убийства 3 сек регенерации 2 HP/сек.",
        en:"After kill: 3s of 2 HP/s regen."
    },
    priests1: { ru:"+10% осколков за узел.",           en:"+10% shards per node." },
    priests2: { ru:"+15% золота за узел.",             en:"+15% gold per node." },
    priests3: { ru:"+1 стартовое благословение.",      en:"+1 starting blessing." },
    priests4: { ru:"+10% осколков за узел.",           en:"+10% shards per node." },
    priests5: {
        ru:"Раз за забег — бесплатный выбор благословения.",
        en:"Once per run: free blessing choice."
    },

    pause:  { ru:"ПАУЗА",      en:"PAUSED" },
    resume: { ru:"Продолжить", en:"Resume" },

    confirmNewTitle: { ru:"НАЧАТЬ НОВУЮ ИГРУ?", en:"START NEW GAME?" },
    confirmNewBody:  {
        ru:"Текущий прогресс будет стёрт:\nосколки, здания, открытые герои, лор.",
        en:"Current progress will be erased:\nshards, buildings, unlocked heroes, lore."
    },
    confirmYes: { ru:"Да, стереть", en:"Yes, erase" },
    confirmNo:  { ru:"Отмена",      en:"Cancel" },
    noSaveYet:  { ru:"Сохранений нет", en:"No save yet" }
};

/* =========================================================
HEROES
========================================================= */
const HEROES = {
    warrior: {
        name: { ru:"Воевода", en:"Voevoda" },
        role: { ru:"Воин",    en:"Warrior" },
        desc: {
            ru:"Тяжёлый меч. Контроль пространства, мощные третьи удары.",
            en:"Heavy sword. Space control, powerful third hits."
        },
        color: 0x4f8cff,
        bodyR: 1.15,
        range: 1.9,
        atkCd: .42,
        comboLen: 3,
        damage: 28,
        abilities: {
            skill: {
                name: { ru:"Дуга", en:"Arc" },
                cost: 25,
                desc: {
                    ru:"Широкий удар вокруг героя. Оглушает всех в радиусе.",
                    en:"Wide strike. Stuns all nearby."
                }
            },
            q: {
                name: { ru:"Каменная кожа", en:"Stone skin" },
                cost: 35,
                desc: {
                    ru:"Снижает входящий урон на 50% на 3 сек. Перезарядка 8 сек.",
                    en:"Reduces incoming damage by 50% for 3s. Cooldown 8s."
                }
            },
            r: {
                name: { ru:"Перунов гнев", en:"Perun's wrath" },
                cost: 60,
                desc: {
                    ru:"Мощный взрыв вокруг, оглушает всех.",
                    en:"Powerful explosion, stuns all."
                }
            }
        }
    },
    assassin: {
        name: { ru:"Мара", en:"Mara" },
        role: { ru:"Убийца", en:"Assassin" },
        desc: {
            ru:"Быстрые клинки. Комбо из 4 ударов. Рывки к цели.",
            en:"Fast blades. 4-hit combo. Dashes to target."
        },
        color: 0xb05cff,
        bodyR: .92,
        range: 1.55,
        atkCd: .18,
        comboLen: 4,
        damage: 22,
        abilities: {
            skill: {
                name: { ru:"Тройной порез", en:"Triple cut" },
                cost: 25,
                desc: {
                    ru:"Три быстрых удара по цели впереди.",
                    en:"Three fast hits on target ahead."
                }
            },
            q: {
                name: { ru:"Дымовая завеса", en:"Smoke veil" },
                cost: 35,
                desc: {
                    ru:"Скрывает от врагов на 3 сек. Атака раскрывает. Перезарядка 8 сек.",
                    en:"Hides from enemies for 3s. Attacking reveals you. Cooldown 8s."
                }
            },
            r: {
                name: { ru:"Кровавый вихрь", en:"Blood vortex" },
                cost: 60,
                desc: {
                    ru:"Круговой удар, оглушает всех вокруг.",
                    en:"Circular strike, stuns all around."
                }
            }
        }
    },
    archer: {
        name: { ru:"Лиходей", en:"Likhodei" },
        role: { ru:"Стрелок", en:"Ranger" },
        desc: { ru:"Точный дальний бой. Стрелы и контроль дистанции.", en:"Precise ranged combat and distance control." },
        color: 0x39d98a,
        bodyR: 1,
        range: 8,
        atkCd: .34,
        comboLen: 1,
        damage: 25,
        locked: true,
        abilities: {
            skill: { name:{ ru:"Пробивающая стрела", en:"Piercing arrow" }, cost:25, desc:{ ru:"Мощная классовая атака. Перезарядка 3 сек.", en:"Powerful class attack. Cooldown 3s." } },
            q:     { name:{ ru:"Ускользание", en:"Evasion" }, cost:35, desc:{ ru:"Рывок назад и 0.4 сек. неуязвимости. Перезарядка 8 сек.", en:"Leap backwards; 0.4s invulnerability. Cooldown 8s." } },
            r:     { name:{ ru:"Ливень стрел",       en:"Arrow rain" },     cost:60, desc:{ ru:"Ультимативная способность класса. Перезарядка 12 сек.", en:"Class ultimate. Cooldown 12s." } }
        }
    },
    support: {
        name: { ru:"Чёрный Идол", en:"Black Idol" },
        role: { ru:"Страж", en:"Guardian" },
        desc: { ru:"Тяжёлый страж. Щиты, молот и лечение.", en:"Heavy guardian. Shields, hammer and healing." },
        color: 0x24b9d6,
        bodyR: 1.3,
        range: 2,
        atkCd: .5,
        comboLen: 2,
        damage: 34,
        locked: true,
        abilities: {
            skill: { name:{ ru:"Удар + лечение",  en:"Strike + heal" },   cost:25, desc:{ ru:"Мощная классовая атака. Перезарядка 3 сек.", en:"Powerful class attack. Cooldown 3s." } },
            q:     { name:{ ru:"Бастион", en:"Bastion" }, cost:35, desc:{ ru:"Даёт щит 60 HP. Перезарядка 8 сек.", en:"Grants a 60 HP shield. Cooldown 8s." } },
            r:     { name:{ ru:"Полог бессмертия",en:"Immortal veil" },   cost:60, desc:{ ru:"Ультимативная способность класса. Перезарядка 12 сек.", en:"Class ultimate. Cooldown 12s." } }
        }
    },
    mage: {
        name: { ru:"Чернокост", en:"Chernokost" },
        role: { ru:"Маг", en:"Mage" },
        desc: { ru:"Костяная магия. Снаряды и отражение урона.", en:"Bone magic, projectiles and damage reflection." },
        color: 0xd8d2be,
        bodyR: 1,
        range: 8.5,
        atkCd: .3,
        comboLen: 1,
        damage: 24,
        locked: true,
        abilities: {
            skill: { name:{ ru:"Костяная сфера", en:"Bone orb" },  cost:25, desc:{ ru:"Мощная классовая атака. Перезарядка 3 сек.", en:"Powerful class attack. Cooldown 3s." } },
            q:     { name:{ ru:"Костяной панцирь", en:"Bone carapace" }, cost:35, desc:{ ru:"Щит 40 HP и отражение 25% урона на 3 сек. Перезарядка 8 сек.", en:"40 HP shield; reflects 25% damage for 3s. Cooldown 8s." } },
            r:     { name:{ ru:"Стая костей",    en:"Bone swarm" },cost:60, desc:{ ru:"Ультимативная способность класса. Перезарядка 12 сек.", en:"Class ultimate. Cooldown 12s." } }
        }
    }
};

/* =========================================================
ENEMIES — v10.9.0
effect       — что враг накладывает при атаке/снаряде
onDeathEffect — что происходит при смерти врага
========================================================= */
const ENEMIES = {
    /* --- Базовые (тренировка, fallback) --- */
    grunt:   { hp:50,  spd:1.2,  dmg:6,  range:1.25, color:0xb94b4b, r:1,
               baseType:"grunt",   sprite:"enemy_grunt" },
    shooter: { hp:40,  spd:.95,  dmg:5,  range:6,    color:0xe59b42, r:.9,
               baseType:"shooter", sprite:"enemy_shooter" },
    charger: { hp:70,  spd:1.6,  dmg:10, range:1.4,  color:0xc96c45, r:1.05,
               baseType:"charger", sprite:"enemy_charger" },
    bomber:  { hp:45,  spd:1.1,  dmg:8,  range:1.1,  color:0x9b5de5, r:1,
               baseType:"bomber",  sprite:"enemy_bomber" },
    boss:    { hp:450, spd:1.35, dmg:14, range:2,    color:0x9f4edd, r:1.55,
               baseType:"boss",    sprite:"enemy_boss" },

    /* --- БИОМ 1: ЛЕС --- */
    forest_grunt:   { hp:50,  spd:1.2,  dmg:6,  range:1.25, color:0xb94b4b, r:1,
                      baseType:"grunt",   sprite:"enemy_grunt_forest",
                      region:"forest",
                      name:{ ru:"Лесной дух", en:"Forest spirit" } },
    forest_shooter: { hp:40,  spd:.95,  dmg:5,  range:6,    color:0xe59b42, r:.9,
                      baseType:"shooter", sprite:"enemy_shooter_forest",
                      region:"forest",
                      name:{ ru:"Лучник",     en:"Archer" } },
    forest_charger: { hp:70,  spd:1.6,  dmg:10, range:1.4,  color:0xc96c45, r:1.05,
                      baseType:"charger", sprite:"enemy_charger_forest",
                      region:"forest",
                      name:{ ru:"Кабан",      en:"Boar" } },
    forest_bomber:  { hp:45,  spd:1.1,  dmg:8,  range:1.1,  color:0x9b5de5, r:1,
                      baseType:"bomber",  sprite:"enemy_bomber_forest",
                      region:"forest",
                      effect:"burn",
                      name:{ ru:"Гниль",      en:"Rot" } },

    /* --- БИОМ 2: БОЛОТО --- */
    swamp_grunt:   { hp:65,  spd:0.9,  dmg:7,  range:1.3,  color:0x4a8a5a, r:1.10,
                     baseType:"grunt",   sprite:"enemy_grunt_swamp",
                     region:"swamp",
                     name:{ ru:"Тина",       en:"Slimeling" } },
    swamp_shooter: { hp:50,  spd:.8,   dmg:6,  range:5.5,  color:0x4a8a5a, r:.95,
                     baseType:"shooter", sprite:"enemy_shooter_swamp",
                     region:"swamp",
                     effect:"poison",
                     name:{ ru:"Плеватель",  en:"Spitter" } },
    swamp_charger: { hp:80,  spd:1.4,  dmg:12, range:1.5,  color:0x4a8a5a, r:1.10,
                     baseType:"charger", sprite:"enemy_charger_swamp",
                     region:"swamp",
                     name:{ ru:"Топляк",     en:"Drowner" } },
    swamp_bomber:  { hp:55,  spd:.9,   dmg:10, range:1.2,  color:0x4a8a5a, r:1,
                     baseType:"bomber",  sprite:"enemy_bomber_swamp",
                     region:"swamp",
                     name:{ ru:"Гадина",     en:"Vermin" } },

    /* --- БИОМ 3: КАМЕНЬ --- */
    stone_grunt:   { hp:80,  spd:1.0,  dmg:9,  range:1.25, color:0x8a8a9a, r:1.10,
                     baseType:"grunt",   sprite:"enemy_grunt_stone",
                     region:"stone",
                     name:{ ru:"Каменюка",   en:"Stonehusk" } },
    stone_shooter: { hp:55,  spd:.85,  dmg:8,  range:6,    color:0x8a8a9a, r:.95,
                     baseType:"shooter", sprite:"enemy_shooter_stone",
                     region:"stone",
                     name:{ ru:"Камнемёт",   en:"Rockthrower" } },
    stone_charger: { hp:100, spd:1.5,  dmg:14, range:1.4,  color:0x8a8a9a, r:1.15,
                     baseType:"charger", sprite:"enemy_charger_stone",
                     region:"stone",
                     name:{ ru:"Обвал",      en:"Landslide" } },
    stone_bomber:  { hp:65,  spd:1.0,  dmg:11, range:1.1,  color:0x8a8a9a, r:1,
                     baseType:"bomber",  sprite:"enemy_bomber_stone",
                     region:"stone",
                     onDeathEffect:"shardBurst",
                     name:{ ru:"Осколок",    en:"Shardling" } },

    /* --- БИОМ 4: ЛЁД --- */
    ice_grunt:   { hp:40,  spd:1.4,  dmg:6,  range:1.25, color:0x8ad8e8, r:1,
                   baseType:"grunt",   sprite:"enemy_grunt_ice",
                   region:"ice",
                   name:{ ru:"Морозец",       en:"Frostling" } },
    ice_shooter: { hp:35,  spd:1.1,  dmg:6,  range:6.5,  color:0x8ad8e8, r:.9,
                   baseType:"shooter", sprite:"enemy_shooter_ice",
                   region:"ice",
                   name:{ ru:"Ледяной лучник",en:"Ice archer" } },
    ice_charger: { hp:55,  spd:1.9,  dmg:11, range:1.4,  color:0x8ad8e8, r:1.05,
                   baseType:"charger", sprite:"enemy_charger_ice",
                   region:"ice",
                   effect:"freeze",
                   name:{ ru:"Стужак",        en:"Frost runner" } },
    ice_bomber:  { hp:40,  spd:1.2,  dmg:9,  range:1.1,  color:0x8ad8e8, r:1,
                   baseType:"bomber",  sprite:"enemy_bomber_ice",
                   region:"ice",
                   name:{ ru:"Сосулька",      en:"Icicle" } },

    /* --- БОССЫ БИОМОВ --- */
    boss_forest: { hp:450, spd:1.35, dmg:14, range:2.0, color:0x9f4edd, r:1.55,
                   baseType:"boss", sprite:"enemy_boss_forest", region:"forest",
                   name:{ru:"Мара",    en:"Mara"} },
    boss_swamp:  { hp:520, spd:1.20, dmg:16, range:2.1, color:0x4a8a5a, r:1.60,
                   baseType:"boss", sprite:"enemy_boss_swamp", region:"swamp",
                   effect:"poison",
                   name:{ru:"Тина",    en:"Tina"} },
    boss_stone:  { hp:620, spd:1.00, dmg:18, range:2.2, color:0x8a8a9a, r:1.70,
                   baseType:"boss", sprite:"enemy_boss_stone", region:"stone",
                   onDeathEffect:"shardBurst",
                   name:{ru:"Гранит",  en:"Granit"} },
    boss_ice:    { hp:720, spd:1.55, dmg:20, range:2.0, color:0x8ad8e8, r:1.65,
                   baseType:"boss", sprite:"enemy_boss_ice", region:"ice",
                   effect:"freeze",
                   name:{ru:"Вьюга",   en:"Vyuga"} }
};

const BOSS_BY_REGION = ["boss_forest", "boss_swamp", "boss_stone", "boss_ice"];

/* Карта базовых типов → региональных версий */
const REGION_ENEMY_MAP = {
    forest: { grunt:"forest_grunt", shooter:"forest_shooter",
              charger:"forest_charger", bomber:"forest_bomber" },
    swamp:  { grunt:"swamp_grunt",  shooter:"swamp_shooter",
              charger:"swamp_charger", bomber:"swamp_bomber" },
    stone:  { grunt:"stone_grunt",  shooter:"stone_shooter",
              charger:"stone_charger", bomber:"stone_bomber" },
    ice:    { grunt:"ice_grunt",    shooter:"ice_shooter",
              charger:"ice_charger", bomber:"ice_bomber" }
};

function resolveEnemyId(type, region){
    if(!type) return "grunt";

    if(type === "boss"){
        if(typeof BOSS_BY_REGION !== "undefined"){
            const idx = (typeof REGION_ORDER !== "undefined")
                ? REGION_ORDER.indexOf(region) : 0;
            return BOSS_BY_REGION[idx >= 0 ? idx : 0] || "boss_forest";
        }
        return "boss";
    }

    const map = REGION_ENEMY_MAP[region];
    if(map && map[type]) return map[type];
    return type;
}

/* =========================================================
GODS
========================================================= */
const GODS = {
    perun: {
        name: { ru:"Перун",   en:"Perun" },
        element: "thunder",
        color: 0x7db9ff,
        desc: {
            ru:"Бог грома и воинов. Молнии, цепные удары.",
            en:"God of thunder. Lightning, chains."
        }
    },
    veles: {
        name: { ru:"Велес",   en:"Veles" },
        element: "beast",
        color: 0x9c6f2a,
        desc: {
            ru:"Бог скота и мёртвых. Яд, призыв, ожог.",
            en:"God of beasts. Poison, summon, burn."
        }
    },
    morana: {
        name: { ru:"Морана",  en:"Morana" },
        element: "death",
        color: 0x6b4fa8,
        desc: {
            ru:"Богиня зимы и смерти. Вампиризм, Doom.",
            en:"Goddess of death. Lifesteal, Doom."
        }
    },
    stribog: {
        name: { ru:"Стрибог", en:"Stribog" },
        element: "wind",
        color: 0x7dd3b3,
        desc: {
            ru:"Бог ветра. Скорость, рывки, дальность.",
            en:"God of wind. Speed, dashes, range."
        }
    },
    lada: {
        name: { ru:"Лада",    en:"Lada" },
        element: "guard",
        color: 0xffb980,
        desc: {
            ru:"Богиня любви и защиты. Щиты, лечение.",
            en:"Goddess of protection. Shields, heals."
        }
    }
};

/* =========================================================
SPIRITS
========================================================= */
const SPIRITS = [
    {
        id:"perun", god:"perun",
        name:{ ru:"Перун", en:"Perun" },
        color:0x7db9ff,
        line:{
            ru:"Гром — это не звук. Гром — это приговор.",
            en:"Thunder is not sound. Thunder is a verdict."
        },
        line2:{
            ru:"Твои герои падут достойно.",
            en:"Your heroes will fall with honor."
        }
    },
    {
        id:"veles", god:"veles",
        name:{ ru:"Велес", en:"Veles" },
        color:0x9c6f2a,
        line:{
            ru:"Каждый зверь помнит моё имя. И ты вспомнишь.",
            en:"Every beast remembers my name. You will too."
        },
        line2:{
            ru:"Ожог — моё дыхание.",
            en:"Burn is my breath."
        }
    },
    {
        id:"morana", god:"morana",
        name:{ ru:"Морана", en:"Morana" },
        color:0x6b4fa8,
        line:{
            ru:"Я приду не за тобой. Я приду за твоими героями.",
            en:"I will come not for you. I will come for your heroes."
        },
        line2:{
            ru:"Кровь — тоже молитва.",
            en:"Blood is also a prayer."
        }
    },
    {
        id:"stribog", god:"stribog",
        name:{ ru:"Стрибог", en:"Stribog" },
        color:0x7dd3b3,
        line:{
            ru:"Ветер помнит все твои пути. И все твои падения.",
            en:"The wind remembers all your paths. And all your falls."
        },
        line2:{
            ru:"Беги — я дам тебе скорость.",
            en:"Run — I will give you speed."
        }
    },
    {
        id:"lada", god:"lada",
        name:{ ru:"Лада", en:"Lada" },
        color:0xffb980,
        line:{
            ru:"Я лечу тех, кто сражается. Но не тех, кто сдаётся.",
            en:"I heal those who fight. But not those who surrender."
        },
        line2:{
            ru:"Щит — это тоже любовь.",
            en:"A shield is also love."
        }
    }
];

/* =========================================================
BLESSINGS
========================================================= */
const BLESSINGS = [
    { id:"edge", god:"perun",
      name:{ ru:"Острый край", en:"Sharp edge" },
      desc:{ ru:"Третья атака +60% урона.", en:"Third attack +60% damage." },
      apply: p => p.comboBonus = .6 },
    { id:"fireDash", god:"stribog",
      name:{ ru:"Огненный шаг", en:"Fire step" },
      desc:{ ru:"Рывок оставляет огонь.", en:"Dash leaves fire." },
      apply: p => p.fireDash = true },
    { id:"bloodKill", god:"morana",
      name:{ ru:"Кровь за кровь", en:"Blood for blood" },
      desc:{ ru:"Убийство лечит 6 HP.", en:"Kills heal 6 HP." },
      apply: p => p.killHeal = 6 },
    { id:"coolEnergy", god:"veles",
      name:{ ru:"Жажда боя", en:"Battle thirst" },
      desc:{ ru:"+50% энергии с ударов.", en:"+50% energy from hits." },
      apply: p => p.energyMult = 1.5 },
    { id:"shieldDash", god:"lada",
      name:{ ru:"Стальной рывок", en:"Steel dash" },
      desc:{ ru:"Рывок даёт щит 25 HP.", en:"Dash gives 25 HP shield." },
      apply: p => p.dashShield = 25 },
    { id:"burn", god:"veles",
      name:{ ru:"Пепельное клеймо", en:"Ash brand" },
      desc:{ ru:"Атаки поджигают.", en:"Attacks ignite." },
      apply: p => p.burn = true },
    { id:"reach", god:"stribog",
      name:{ ru:"Длинная рука", en:"Long reach" },
      desc:{ ru:"Дальность +0.8.", en:"Range +0.8." },
      apply: p => p.range += .8 },
    { id:"vital", god:"lada",
      name:{ ru:"Живая сталь", en:"Living steel" },
      desc:{ ru:"Макс. HP +35.", en:"Max HP +35." },
      apply: p => { p.maxHp += 35; p.hp += 35; } },
    { id:"storm", god:"perun",
      name:{ ru:"Громовой след", en:"Thunder trail" },
      desc:{ ru:"Удары по горящим дают энергию.", en:"Hits on burning grant energy." },
      apply: p => p.storm = true },
    { id:"critBush", god:"morana",
      name:{ ru:"Охотник из тени", en:"Shadow hunter" },
      desc:{ ru:"Первая атака из куста x2.", en:"First attack from bush x2." },
      apply: p => p.bushCrit = true }
];

/* =========================================================
SHOP
========================================================= */
const SHOP = [
    { id:"s1",
      name:{ ru:"Кровавый клык", en:"Blood fang" },
      desc:{ ru:"+10% вампиризма.", en:"+10% lifesteal." },
      cost:30,
      apply: p => p.lifesteal = (p.lifesteal || 0) + .1 },
    { id:"s2",
      name:{ ru:"Рунный щит", en:"Rune shield" },
      desc:{ ru:"Щит 35 HP после попадания.", en:"35 HP shield on hit." },
      cost:35,
      apply: p => p.hitShield = 35 },
    { id:"s3",
      name:{ ru:"Быстрые руки", en:"Quick hands" },
      desc:{ ru:"Скорость атаки +12%.", en:"Attack speed +12%." },
      cost:35,
      apply: p => p.atkCd = Math.max(.13, p.atkCd * .88) },
    { id:"s4",
      name:{ ru:"Оберег", en:"Charm" },
      desc:{ ru:"+25 макс. HP.", en:"+25 max HP." },
      cost:25,
      apply: p => { p.maxHp += 25; p.hp += 25; } },
    { id:"s5",
      name:{ ru:"Искра", en:"Spark" },
      desc:{ ru:"Начальная энергия +20.", en:"Start energy +20." },
      cost:30,
      apply: p => p.energy = Math.min(100, p.energy + 20) },
    { id:"s6",
      name:{ ru:"Каменная кожа", en:"Stone skin" },
      desc:{ ru:"+15% снижение урона.", en:"+15% damage reduction." },
      cost:45,
      apply: p => p.armor = (p.armor || 0) + .15 },
    { id:"s7",
      name:{ ru:"Ярость", en:"Fury" },
      desc:{ ru:"+15% урона.", en:"+15% damage." },
      cost:40,
      apply: p => p.damage = Math.round(p.damage * 1.15) },
    { id:"s8",
      name:{ ru:"Ловкость", en:"Agility" },
      desc:{ ru:"Рывок быстрее на 25%.", en:"Dash 25% faster." },
      cost:40,
      apply: p => p.dashCdBase = .6 }
];

/* =========================================================
CURRENCIES
========================================================= */
const CURRENCIES = {
    shards: { name:{ ru:"Осколки", en:"Shards" }, icon:"ui_shard", color:0x44ffff, where:"meta" },
    gold:   { name:{ ru:"Золото",  en:"Gold" },   icon:"ui_gold",  color:0xffd98d, where:"run" },
    sparks: { name:{ ru:"Искры",   en:"Sparks" }, icon:"ui_spark", color:0xff9b3a, where:"meta" },
    bones:  { name:{ ru:"Кости",   en:"Bones" },  icon:"ui_bone",  color:0xcfc3a7, where:"meta" },
    gifts:  { name:{ ru:"Дары",    en:"Gifts" },  icon:"ui_gift",  color:0xff7bb5, where:"meta" }
};

/* =========================================================
REGIONS — визуальные настройки биомов
========================================================= */
const REGIONS = {
    forest: {
        id: "forest",
        name:  { ru:"Лес",     en:"Forest" },
        desc:  { ru:"Стены, кусты.", en:"Walls, bushes." },
        bg:         "#0a1418",
        wallTint:   0x8a8f9c,
        floorTint:  null,
        hazard:     null
    },
    swamp: {
        id: "swamp",
        name:  { ru:"Болото",  en:"Swamp" },
        desc:  { ru:"Лужи, туман. Замедление.", en:"Puddles, fog. Slow." },
        bg:         "#08121a",
        wallTint:   0x4a5a6a,
        floorTint:  null,
        hazard:     "slow"
    },
    stone: {
        id: "stone",
        name:  { ru:"Камень",  en:"Stone" },
        desc:  { ru:"Колонны, шипы с телеграфом.", en:"Pillars, telegraphed spikes." },
        bg:         "#0e0e12",
        wallTint:   0x7a7a8a,
        floorTint:  null,
        hazard:     "spike"
    },
    ice: {
        id: "ice",
        name:  { ru:"Лёд",     en:"Ice" },
        desc:  { ru:"Скользкие зоны. Инерция.", en:"Slippery zones. Inertia." },
        bg:         "#0a1018",
        wallTint:   0xaacce0,
        floorTint:  null,
        hazard:     "inertia"
    }
};

const REGION_ORDER = ["forest", "swamp", "stone", "ice"];
const TOTAL_REGIONS = REGION_ORDER.length;

/* =========================================================
Phase 2.2 — карты тайлов и декора по региону
---------------------------------------------------------
arena.js и roomManager.js используют:
- REGION_TILE_MAP[region].floorA/floorB — тайлы пола.
- REGION_TILE_MAP[region].bossA/bossB   — тайлы для боссов.
- REGION_TILE_MAP[region].wallTint      — тинт стен арены.
- REGION_DECOR_MAP[region].list         — массив [key, ix, iy].
- REGION_DECOR_MAP[region].density      — 0..1, доля от списка (случайно).
========================================================= */
const REGION_TILE_MAP = {
    forest: {
        floorA: "tile_arena_a",
        floorB: "tile_arena_b",
        darkA:  "tile_arena_dark_a",
        darkB:  "tile_arena_dark_b",
        bossA:  "tile_arena_boss_a",
        bossB:  "tile_arena_boss_b",
        wallTintLeft:  0x727987,
        wallTintRight: 0x5d6674
    },
    swamp: {
        floorA: "tile_swamp_a",
        floorB: "tile_swamp_b",
        darkA:  "tile_swamp_a",
        darkB:  "tile_swamp_b",
        bossA:  "tile_swamp_a",
        bossB:  "tile_swamp_b",
        wallTintLeft:  0x3a5a4a,
        wallTintRight: 0x2a4a3a
    },
    stone: {
        floorA: "tile_stone_a",
        floorB: "tile_stone_b",
        darkA:  "tile_stone_a",
        darkB:  "tile_stone_b",
        bossA:  "tile_stone_a",
        bossB:  "tile_stone_b",
        wallTintLeft:  0x6a6a7a,
        wallTintRight: 0x5a5a6a
    },
    ice: {
        floorA: "tile_ice_a",
        floorB: "tile_ice_b",
        darkA:  "tile_ice_a",
        darkB:  "tile_ice_b",
        bossA:  "tile_ice_a",
        bossB:  "tile_ice_b",
        wallTintLeft:  0x8ab0c8,
        wallTintRight: 0x6a90a8
    }
};

const REGION_DECOR_MAP = {
    forest: {
        density: 1,
        list: [
            ["deco_tree",    -8,  -6],
            ["deco_tree2",    7,   6],
            ["deco_bush",    -6,   4],
            ["deco_bush",     6,  -4]
        ]
    },
    swamp: {
        density: 0.7,
        list: [
            ["deco_reed",     -8,  -5],
            ["deco_reed",      7,   6],
            ["deco_reed",     -6,   7],
            ["deco_reed",      8,  -3],
            ["deco_bush",     -7,   4]
        ]
    },
    stone: {
        density: 0.6,
        list: [
            ["deco_stalagmite", -8, -5],
            ["deco_stalagmite",  7,  6],
            ["deco_rock",       -6,  5],
            ["deco_rock",        6, -5]
        ]
    },
    ice: {
        density: 0.6,
        list: [
            ["deco_icicle", -8, -6],
            ["deco_icicle",  7,  6],
            ["deco_icicle", -6,  6],
            ["deco_rock",    6, -4]
        ]
    }
};

/* =========================================================
ASPECTS
========================================================= */
const ASPECTS = {
    warrior: [
        { id:"warrior_base",
          name:{ ru:"Аспект Воеводы", en:"Voevoda's Aspect" },
          desc:{ ru:"Классический меч. Три удара.", en:"Classic sword. Three hits." },
          unlocked:true },
        { id:"warrior_perun",
          name:{ ru:"Аспект Перуна", en:"Perun's Aspect" },
          desc:{ ru:"Третья атака вызывает молнию.", en:"Third hit calls lightning." },
          requiresCycle:true }
    ],
    assassin: [
        { id:"assassin_base",
          name:{ ru:"Аспект Мары", en:"Mara's Aspect" },
          desc:{ ru:"Четыре быстрых удара.", en:"Four fast hits." },
          unlocked:true },
        { id:"assassin_shadow",
          name:{ ru:"Аспект Тени", en:"Shadow Aspect" },
          desc:{ ru:"Атаки из кустов x3.", en:"Bush attacks x3." },
          requiresCycle:true }
    ],
    archer: [
        { id:"archer_base",
          name:{ ru:"Аспект Лиходея", en:"Likhodei's Aspect" },
          desc:{ ru:"Точные стрелы.", en:"Precise arrows." },
          unlocked:true },
        { id:"archer_storm",
          name:{ ru:"Аспект Бури", en:"Storm Aspect" },
          desc:{ ru:"Стрелы расщепляются.", en:"Arrows split." },
          requiresCycle:true }
    ],
    support: [
        { id:"support_base",
          name:{ ru:"Аспект Идола", en:"Idol's Aspect" },
          desc:{ ru:"Тяжёлый страж.", en:"Heavy guardian." },
          unlocked:true },
        { id:"support_bone",
          name:{ ru:"Аспект Кости", en:"Bone Aspect" },
          desc:{ ru:"Удары лечат союзников.", en:"Hits heal allies." },
          requiresCycle:true }
    ],
    mage: [
        { id:"mage_base",
          name:{ ru:"Аспект Чернокостa", en:"Chernokost's Aspect" },
          desc:{ ru:"Костяные снаряды.", en:"Bone projectiles." },
          unlocked:true },
        { id:"mage_swarm",
          name:{ ru:"Аспект Роя", en:"Swarm Aspect" },
          desc:{ ru:"Снаряды ищут цель.", en:"Projectiles home." },
          requiresCycle:true }
    ]
};

/* =========================================================
LORE
========================================================= */
const LORE = [
    { id:"l1", title:{ ru:"О расколе", en:"On the Schism" },
      text:{ ru:"Мир был единым. Одно божество правила всем.\nНо Триглав раскололся — и осколки разлетелись по реке времени.\nЯ собираю их заново.",
             en:"The world was one. One deity ruled all.\nBut Triglav split — and shards scattered along the river of time.\nI gather them anew." } },
    { id:"l2", title:{ ru:"Река забвения", en:"River of Oblivion" },
      text:{ ru:"Река не разделяет — она помнит.\nКаждый герой, перешедший её, оставил здесь имя.\nИмя врага — самое старое.",
             en:"The river does not divide — it remembers.\nEvery hero who crossed it left a name here.\nThe enemy's name is the oldest." } },
    { id:"l3", title:{ ru:"Первый забег", en:"The First Run" },
      text:{ ru:"Божество не сражается. Божество отправляет героя.\nВ этом — его мудрость и его проклятие.",
             en:"A deity does not fight. A deity sends a hero.\nIn this is his wisdom and his curse." } },
    { id:"l4", title:{ ru:"Перун и Велес", en:"Perun and Veles" },
      text:{ ru:"Перун бьёт молнией. Велес подкрадывается снизу.\nИх спор длится вечность — и ты в нём пешка.",
             en:"Perun strikes with lightning. Veles sneaks from below.\nTheir quarrel lasts an eternity — and you are a pawn in it." } },
    { id:"l5", title:{ ru:"Морана", en:"Morana" },
      text:{ ru:"Морана — не смерть. Морана — зима, что приходит за смертью.\nОна ждёт тебя за рекой.",
             en:"Morana is not death. Morana is winter that comes after death.\nShe waits for you beyond the river." } },
    { id:"l6", title:{ ru:"О домене", en:"On the Domain" },
      text:{ ru:"Домен — это ты.\nКаждая постройка — часть твоей сущности.\nЗабыть домен — забыть себя.",
             en:"The domain is you.\nEvery building is a part of your essence.\nForget the domain — forget yourself." } },
    { id:"l7", title:{ ru:"Герои", en:"Heroes" },
      text:{ ru:"Они приходят. Они умирают. Они возвращаются.\nЭто не жестокость — это их выбор.",
             en:"They come. They die. They return.\nThis is not cruelty — this is their choice." } },
    { id:"l8", title:{ ru:"Тёмный трон", en:"The Dark Throne" },
      text:{ ru:"Вражеское божество растёт.\nКаждый твой провал — трещина в твоём мире.\nКаждая победа — трещина в его.",
             en:"The enemy deity grows.\nEvery failure of yours is a crack in your world.\nEvery victory — a crack in his." } },
    { id:"l9", title:{ ru:"Пещеры", en:"Caves" },
      text:{ ru:"Под доменом — пещеры.\nТам живут те, кто помнит мир до раскола.\nОни говорят только с теми, кто слушает.",
             en:"Below the domain are caves.\nThose who remember the world before the schism live there.\nThey speak only to those who listen." } },
    { id:"l10", title:{ ru:"Конец", en:"The End" },
      text:{ ru:"Осколки соберутся. Триглав пробудится.\nТогда ты узнаешь, зачем всё это было.",
             en:"The shards will gather. Triglav will awaken.\nThen you will know why all this was." } }
];

/* =========================================================
PROPHECIES
========================================================= */
const PROPHECIES = [
    { ru:"Твой домен прогниёт.",    en:"Your domain will rot." },
    { ru:"Мара уже в пути.",        en:"Mara is already on her way." },
    { ru:"Осколки не спасут тебя.", en:"The shards won't save you." },
    { ru:"Твой герой умрёт один.",  en:"Your hero will die alone." },
    { ru:"Река не остановит меня.", en:"The river won't stop me." },
    { ru:"Твой трон треснет.",      en:"Your throne will crack." },
    { ru:"Я уже внутри.",           en:"I am already inside." },
    { ru:"Ты забыл своё имя.",      en:"You have forgotten your name." }
];

/* =========================================================
HEAT
========================================================= */
const HEAT = [
    { id:"hard_labor", name:{ ru:"Тяжёлый труд", en:"Hard Labor" },
      desc:{ ru:"Враги наносят +20% урона.", en:"+20% enemy damage." }, heat:1 },
    { id:"lasting", name:{ ru:"Долгие муки", en:"Lasting Consequences" },
      desc:{ ru:"Лечение слабее на 50%.", en:"Healing -50%." }, heat:1 },
    { id:"fee", name:{ ru:"Пошлина", en:"Convenience Fee" },
      desc:{ ru:"Цены в магазине +30%.", en:"Shop prices +30%." }, heat:1 },
    { id:"jury", name:{ ru:"Присяжные", en:"Jury Summons" },
      desc:{ ru:"+2 врага в каждой комнате.", en:"+2 enemies per room." }, heat:2 },
    { id:"measures", name:{ ru:"Крайние меры", en:"Extreme Measures" },
      desc:{ ru:"Боссы получают новые атаки.", en:"Bosses get new attacks." }, heat:3 }
];

/* =========================================================
META
========================================================= */
const META_DEFAULT = {
    started: false,
    buildVersion: "v10.9.4",
    shards: 0,
    unlocked: {
        warrior:true,
        assassin:false,
        archer:false,
        support:false,
        mage:false
    },
    buildings: { forge:0, shrine:0, ossuary:0, fountain:0 },
    camps:     { hunters:0, alchemists:0, priests:0 },
    heroCycles:{ warrior:false, assassin:false, archer:false, support:false, mage:false },
    runsCount: 0,
    killsTotal: 0,
    bossesTotal: 0,
    enemyThrone: 0,
    regionIndex: 0,
    loreFound: {},
    lastProphecy: 0,
    domainName: "Чертог"
};

function loadMeta(){
    try{
        const parse = key => { try { return JSON.parse(SafeStorage.get(key)); } catch(e){ return null; } };
        const x = parse("triglav_meta_v3") || parse("triglav_meta_v2");
        if(!x) return JSON.parse(JSON.stringify(META_DEFAULT));
        const merged = {
            ...META_DEFAULT, ...x,
            unlocked:   { ...META_DEFAULT.unlocked,    ...(x.unlocked    || {}) },
            buildings:  { ...META_DEFAULT.buildings,   ...(x.buildings   || {}) },
            camps:      { ...META_DEFAULT.camps,       ...(x.camps       || {}) },
            heroCycles: { ...META_DEFAULT.heroCycles,  ...(x.heroCycles  || {}) },
            loreFound:  { ...META_DEFAULT.loreFound,   ...(x.loreFound   || {}) }
        };
        if(!merged.started && (merged.runsCount > 0 || merged.shards > 0)){
            merged.started = true;
        }
        merged.buildVersion = window.BUILD_VERSION;
        return merged;
    }catch(e){
        return JSON.parse(JSON.stringify(META_DEFAULT));
    }
}

window.META = loadMeta();

window.saveMeta = () => {
    META.buildVersion = window.BUILD_VERSION;
    return SafeStorage.set("triglav_meta_v3", JSON.stringify(META));
};

window.resetMeta = () => {
    const fresh = JSON.parse(JSON.stringify(META_DEFAULT));
    fresh.started = true;
    fresh.buildVersion = window.BUILD_VERSION;
    Object.keys(META).forEach(k => { delete META[k]; });
    Object.assign(META,fresh);
    saveMeta();
    return META;
};

/* =========================================================
SETTINGS
========================================================= */
const SETTINGS_DEFAULTS = {
    lang: "ru",
    fullscreen: false,
    particles: 1,
    shake: true,
    volM: 1,
    volMu: .8,
    volS: 1
};

window.SETTINGS = (() => {
    let s = {};
    try{
        s = JSON.parse(SafeStorage.get("triglav_settings_v2")) || {};
    }catch(e){}

    const merged = { ...SETTINGS_DEFAULTS, ...s };

    ["volM", "volMu", "volS"].forEach(k => {
        const v = merged[k];
        if(typeof v !== "number" || !Number.isFinite(v)){
            merged[k] = SETTINGS_DEFAULTS[k];
        } else merged[k] = Math.max(0, Math.min(1,v));
    });

    SafeStorage.set("triglav_settings_v2", JSON.stringify(merged));
    return merged;
})();

LANG.cur = SETTINGS.lang;

/* =========================================================
RUN
========================================================= */
window.RUN = {
    active: false,
    heroId: "warrior",
    rooms: [],
    choices: [],
    maxRooms: 4,
    gold: 0,
    shardsEarned: 0,
    blessings: [],
    items: [],
    hpBonus: 0,
    hpRatio: 1,
    won: false,
    lost: false,
    jungleMode: null,
    revivesLeft: 0,
    reviveInvuln: 0,
    aspectId: null,
    region: "forest",
    regionIndex: 0,
    roomIndex: 0
};

RUN.reset = (h) => {
    RUN.active = true;
    RUN.heroId = h;
    RUN.rooms = [];
    RUN.choices = [];
    RUN.maxRooms = 4;
    RUN.gold = 25;
    RUN.shardsEarned = 0;
    RUN.blessings = [];
    RUN.items = [];
    RUN.hpBonus = 0;
    RUN.hpRatio = 1;
    RUN.won = false;
    RUN.lost = false;
    RUN.jungleMode = null;
    RUN.aspectId = null;
    RUN.playerState = null;
    RUN.priestGiftUsed = false;
    if(META.camps.priests >= 3){
        RUN.blessings.push(BLESSINGS[Math.floor(Math.random()*BLESSINGS.length)].id);
    }

    RUN.regionIndex = 0;
    RUN.region = REGION_ORDER[0];
    RUN.roomIndex = 0;

    RUN.revivesLeft = META.buildings.shrine >= 1
        ? (META.buildings.shrine >= 3 ? 2 : 1)
        : 0;
    RUN.reviveInvuln = 1.5 + (META.buildings.shrine >= 2 ? 2 : 0);

    META.runsCount = (META.runsCount || 0) + 1;
    saveMeta();
};

/* =========================================================
DIALOGUES
========================================================= */
const HERO_DIALOGUES = {
    warrior: ["Мой меч ждёт крови.", "Домен крепнет — я чувствую.", "Веди меня в бой, божество."],
    assassin: ["Тени шепчут твоё имя.", "Я готова.", "Дай мне цель — и я исчезну в ней."],
    archer: ["Стрелы остры.", "Ветер попутный."],
    support: ["Я держу строй.", "Ты — мой щит, я — твой молот."],
    mage: ["Кости помнят всё.", "Дай мне знак."]
};

const NPC_DIALOGUES = {
    merchant: ["Куплю, продам, обману — по-честному.", "Осколки — всему голова."],
    guard: ["Стою. Смотрю. Молчу.", "Ты — божество. Я — твой щит."],
    child: ["А ты правда бог?", "Мама говорит, ты сильный."]
};
