=========================================================
 ТРИГЛАВ: Осколки Мира — как менять графику (v10.6.0)
=========================================================

Вся игра работает по СИСТЕМЕ КЛЮЧЕЙ. В коде используются
имена ("hero_warrior", "bld_forge", "tile_grass_a" и т.д.).
Пока PNG нет — игра рисует процедурную заглушку.

Чтобы заменить заглушку на свою картинку:

1. Положи PNG в папку assets/ по нужному пути:
       assets/sprites/hero_warrior.png
       assets/tiles/grass_a.png
       assets/vfx/slash.png
       assets/ui/shard.png

2. Открой assets/asset-pack.json и убедись, что путь
   в записи { "key": "hero_warrior", "url": "sprites/hero_warrior.png" }
   совпадает с реальным файлом.

3. Перезагрузи игру. Всё.

Если PNG не найден — игра НЕ падает, а рисует заглушку
и пишет в консоль браузера "[assets] missing: <key>".

Формат изображений:
- Все PNG должны иметь прозрачный фон.
- Размеры:
    спрайты героев/врагов   — 64×64
    здания                   — 96×96
    деревья/декор            — 64×64
    тайлы                    — 64×32 (ромб изометрии)
    VFX                      — 64×64 или 128×32 (slash)
    иконки UI                — 32×32

Полная таблица ключей:

  ГЕРОИ
    hero_warrior    — Воевода
    hero_assassin   — Мара
    hero_archer     — Лиходей
    hero_support    — Чёрный Идол
    hero_mage       — Чернокост

  ВРАГИ — базовые (для тренировки и fallback)
    enemy_grunt     — обычный пехотинец
    enemy_shooter   — стрелок
    enemy_charger   — налётчик
    enemy_bomber    — бомбардир
    enemy_boss      — Мара (базовый босс)

  ВРАГИ — БИОМ 1: ЛЕС (тёмно-красные, обычные)
    enemy_grunt_forest    — Лесной дух
    enemy_shooter_forest  — Лучник
    enemy_charger_forest  — Кабан
    enemy_bomber_forest   — Гниль
    enemy_boss_forest     — Мара (фиолетовая)

  ВРАГИ — БИОМ 2: БОЛОТО (зелёные, жирнее/медленнее)
    enemy_grunt_swamp     — Тина (зелёный, капли слизи)
    enemy_shooter_swamp   — Плеватель
    enemy_charger_swamp   — Топляк
    enemy_bomber_swamp    — Гадина
    enemy_boss_swamp      — Тина (зелёная, пузыри)

  ВРАГИ — БИОМ 3: КАМЕНЬ (серые, HP+броня)
    enemy_grunt_stone     — Каменюка (трещины)
    enemy_shooter_stone   — Камнемёт
    enemy_charger_stone   — Обвал
    enemy_bomber_stone    — Осколок
    enemy_boss_stone      — Гранит (рунные трещины)

  ВРАГИ — БИОМ 4: ЛЁД (голубые, быстрые и хрупкие)
    enemy_grunt_ice       — Морозец (кристаллы на голове)
    enemy_shooter_ice     — Ледяной лучник
    enemy_charger_ice     — Стужак
    enemy_bomber_ice      — Сосулька
    enemy_boss_ice        — Вьюга (корона из кристаллов)

  ПЕРСОНАЖИ ХАБА
    god             — божество (игрок в хабе)
    npc_merchant    — торговец
    npc_guard       — стражник
    npc_child       — ребёнок

  ЗДАНИЯ
    bld_throne      — Сердце Домена (трон)
    bld_portal      — Портал Забега
    bld_forge       — Кузня
    bld_shrine      — Святилище
    bld_ossuary     — Обитель Героев
    bld_fountain    — Фонтан
    bld_shop        — Магазин (заглушка)
    bld_tower       — Декоративная башня
    bld_altar       — Алтарь Испытаний
    bld_training    — Тренировочная арена

  ЛАГЕРЯ В ЛЕСУ
    camp_hunters    — Лагерь Охотников
    camp_alchemists — Лагерь Алхимиков
    camp_priests    — Лагерь Жрецов

  ХАБ / ЛОР
    ladder          — Лестница (между слоями хаба)
    spy_shadow      — Вражеский шпион (тень)
    dark_throne     — Тёмный трон врага (в Чертоге)
    lore_scroll     — Лор-записка (свиток)
    spirit_perun    — Дух Перуна
    spirit_veles    — Дух Велеса
    spirit_morana   — Дух Мораны
    spirit_stribog  — Дух Стрибога
    spirit_lada     — Дух Лады
    deco_torch      — Факел (в Пещерах)

  ТАЙЛЫ
    tile_grass_a/b        — обычная трава (2 варианта)
    tile_grass_dark_a/b   — тёмная трава (лес)
    tile_path             — дорожка/линия
    tile_stone            — камень
    tile_boss_a/b         — фиолетовые тайлы босс-арены
    tile_river            — река
    tile_cave_a/b         — тёмные тайлы Пещер
    tile_hall_a/b         — фиолетовые тайлы Чертога
    tile_fog              — слой тумана войны

  ДЕКОР
    deco_tree / deco_tree2  — деревья
    deco_bush               — куст
    deco_rock               — камень
    deco_campfire           — костёр
    deco_flower             — цветок
    deco_hill               — холм
    deco_cliff              — обрыв
    deco_torch              — факел

  ЭФФЕКТЫ
    vfx_slash        — полоса взмаха
    vfx_hit          — вспышка попадания
    vfx_arc          — кольцо способности
    vfx_burn_spark   — искра ожога
    vfx_telegraph    — телеграф атаки врага
    vfx_face_arrow   — стрелка направления
    vfx_shield_aura  — ореол щита

  UI
    ui_logo      — логотип
    ui_shard     — иконка осколков
    ui_gold      — иконка золота
    ui_spark     — иконка искр
    ui_bone      — иконка костей
    ui_gift      — иконка даров
    ui_key_lmb / ui_key_rmb / ui_key_q / ui_key_r / ui_key_space / ui_key_esc

Стиль-ориентир: Cult of the Lamb —
жирные чёрные контуры, плоские яркие заливки,
белые глаза с точкой-зрачком.

Про региональных врагов (Phase 2.1.2):
- Каждый биом имеет свою палитру и декор.
- Forest  — багровые, обычные, с рожками.
- Swamp   — зелёные, жирные, с каплями слизи.
- Stone   — серые, с трещинами по всему телу.
- Ice     — голубые, с кристаллами на голове.
- Боссы дополнительно имеют корону/украшения по биому.
=========================================================