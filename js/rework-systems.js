/* v11: persistent cult, war council and build rules. All save changes are additive. */
(function () {
  "use strict";
  const R = (window.Rework = {
    version: "v11.0.0",
    heroGod: {
      warrior: "perun",
      assassin: "morana",
      archer: "stribog",
      support: "lada",
      mage: "veles",
    },
  });
  R.palette = {
    perun: "#81cbe4",
    veles: "#a0c771",
    morana: "#d78ba5",
    stribog: "#8cceba",
    lada: "#e8cc83",
  };
  R.godName = {
    perun: "Перун",
    veles: "Велес",
    morana: "Морана",
    stribog: "Стрибог",
    lada: "Лада",
  };
  R.godQuote = {
    perun: "Гром — это не звук. Гром — это приговор.",
    veles: "Каждый зверь помнит моё имя. И ты вспомнишь.",
    morana: "Кровь — тоже молитва.",
    stribog: "Ветер помнит все твои падения.",
    lada: "Щит — это тоже любовь.",
  };
  R.jobs = {
    food: "Земледелие",
    wood: "Лесопилка",
    stone: "Каменоломня",
    devotion: "Молитва",
  };
  R.skinNames = {
    warrior: "Клятва грома",
    assassin: "Кровавая луна",
    archer: "Ворон",
    support: "Бронзовый бастион",
    mage: "Глубокая зима",
  };
  const number = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
  R.migrate = function () {
    if (!META.reworkSchema) {
      SafeStorage.set("triglav_meta_before_v11", JSON.stringify(META));
    }
    META.reworkSchema = 1;
    META.renown = Math.max(0, number(META.renown, 2));
    META.favor = {
      perun: 0,
      veles: 0,
      morana: 0,
      stribog: 0,
      lada: 0,
      ...META.favor,
    };
    META.skins = META.skins || {};
    META.equippedSkins = META.equippedSkins || {};
    META.keepsake = META.keepsake || null;
    META.trials = META.trials || [];
    META.war = { focus: "mid", lanes: [50, 50, 50], caught: 0, ...META.war };
    META.war.lanes = META.war.lanes.map((n) => clamp(number(n, 50), 5, 95));
    META.cult = {
      food: 35,
      wood: 30,
      stone: 25,
      devotion: 12,
      faith: 75,
      structures: { farm: 0, dorm: 0, chapel: 0, kitchen: 0 },
      followers: [
        { id: 1, name: "Яромир", job: "wood", trait: "Мастер" },
        { id: 2, name: "Милена", job: "food", trait: "Заботливая" },
        { id: 3, name: "Ратибор", job: "stone", trait: "Упрямый" },
        { id: 4, name: "Вея", job: "devotion", trait: "Верная" },
        { id: 5, name: "Тихон", job: "food", trait: "Терпеливый" },
      ],
      ritualAtRun: -1,
      ...META.cult,
    };
    META.cult.structures = {
      farm: 0,
      dorm: 0,
      chapel: 0,
      kitchen: 0,
      ...META.cult.structures,
    };
    META.journal = META.journal || [];
    META.codex = META.codex || {};
    for (const key of ["food", "wood", "stone", "devotion"])
      META.cult[key] = clamp(number(META.cult[key], 20), 0, 9999);
    META.cult.faith = clamp(number(META.cult.faith, 75), 0, 100);
    saveMeta();
  };
  R.migrate();
  R.log = function (message) {
    META.journal.unshift({ message, run: META.runsCount || 0 });
    META.journal = META.journal.slice(0, 20);
    saveMeta();
  };
  const resetMetaOld = window.resetMeta;
  window.resetMeta = () => {
    resetMetaOld();
    R.migrate();
    return META;
  };
  R.Cult = {
    tick(dt) {
      const c = META.cult;
      for (const f of c.followers) {
        const bonus = f.trait === "Мастер" ? 1.2 : 1;
        if (f.job === "devotion")
          c.devotion = Math.min(
            9999,
            c.devotion + dt * 0.035 * bonus * (0.5 + c.faith / 100),
          );
        else
          c[f.job] = Math.min(
            9999,
            c[f.job] + dt * 0.09 * bonus * (1 + c.structures.farm * 0.15),
          );
      }
    },
    assign(id, job) {
      if (!R.jobs[job]) return false;
      const f = META.cult.followers.find((f) => f.id === id);
      if (!f) return false;
      f.job = job;
      saveMeta();
      return true;
    },
    build(key) {
      const c = META.cult,
        s = c.structures,
        level = s[key];
      if (level == null || level >= 3) return false;
      const wood = 12 + level * 10,
        stone = 8 + level * 8;
      if (c.wood < wood || c.stone < stone) return false;
      c.wood -= wood;
      c.stone -= stone;
      s[key]++;
      R.log(
        "Построено: " +
          {
            farm: "Хозяйство",
            dorm: "Общая обитель",
            chapel: "Часовня",
            kitchen: "Трапезная",
          }[key] +
          " · " +
          s[key],
      );
      return true;
    },
    ritual(kind) {
      const c = META.cult;
      if (c.ritualAtRun === META.runsCount) return false;
      if (kind === "feast") {
        if (c.food < 12) return false;
        c.food -= 12;
        c.faith = Math.min(100, c.faith + 20);
        c.devotion += 4;
      } else if (kind === "sermon") {
        if (c.devotion < 5) return false;
        c.devotion -= 5;
        c.faith = Math.min(100, c.faith + 12);
        META.renown += 1;
      } else {
        if (c.devotion < 8) return false;
        c.devotion -= 8;
        META.war.lanes = META.war.lanes.map((v) => Math.min(95, v + 3));
      }
      c.ritualAtRun = META.runsCount;
      R.log(
        "Проведён обряд: " +
          { feast: "Пир", sermon: "Проповедь", vigil: "Дозор" }[kind],
      );
      return true;
    },
    rescue() {
      const c = META.cult;
      if (c.followers.length >= 8 + c.structures.dorm * 3) return false;
      const names = [
        "Злата",
        "Остромир",
        "Рада",
        "Горан",
        "Люба",
        "Берест",
        "Снегирь",
        "Ясна",
      ];
      const id = Math.max(...c.followers.map((f) => f.id), 0) + 1;
      c.followers.push({
        id,
        name: names[(id - 6) % names.length] || "Странник",
        job: "devotion",
        trait: id % 2 ? "Мастер" : "Верный",
      });
      c.faith = Math.min(100, c.faith + 5);
      R.log("В Домен пришёл новый последователь");
      return true;
    },
    room(kind) {
      this.tick(20);
      const c = META.cult;
      c.food = Math.max(0, c.food - c.followers.length * 0.18);
      if (c.food < 2) c.faith = Math.max(10, c.faith - 3);
      if (kind === "boss") {
        META.renown += 2;
        c.devotion += 5;
        this.rescue();
      }
      saveMeta();
    },
    gift(god) {
      const c = META.cult;
      if (c.devotion < 10 || (META.favor[god] || 0) >= 3) return false;
      c.devotion -= 10;
      META.favor[god]++;
      META.keepsake = god;
      R.log("Покровитель услышал молитву: " + R.godName[god]);
      return true;
    },
    settle(won) {
      if (RUN._settled) return;
      RUN._settled = true;
      const i = { top: 0, mid: 1, bot: 2 }[META.war.focus];
      META.war.lanes[i] = clamp(META.war.lanes[i] + (won ? 12 : -5), 5, 95);
      META.cult.faith = clamp(META.cult.faith + (won ? 8 : -3), 10, 100);
      R.log(
        won
          ? "Поход укрепил границы Домена"
          : "Герой вернулся из-за Реки. Домен ждёт нового похода",
      );
    },
  };
  R.trials = [
    {
      id: "hard_labor",
      name: "Тяжёлый труд",
      desc: "Враги наносят на 20% больше урона",
      heat: 1,
    },
    {
      id: "lasting",
      name: "Голодная земля",
      desc: "Лечение слабее на 30%",
      heat: 1,
    },
    {
      id: "measures",
      name: "Тёмный договор",
      desc: "У врагов на 25% больше здоровья",
      heat: 2,
    },
  ];
  R.heat = () =>
    R.trials
      .filter((t) => META.trials.includes(t.id))
      .reduce((n, t) => n + t.heat, 0);
  R.Boons = {
    rarities: [
      {
        id: "common",
        name: "Обычное",
        color: "#c8c8bb",
        scale: 1,
        weight: 0.6,
      },
      {
        id: "rare",
        name: "Редкое",
        color: "#79c7df",
        scale: 1.3,
        weight: 0.25,
      },
      {
        id: "epic",
        name: "Эпическое",
        color: "#bc8ae3",
        scale: 1.65,
        weight: 0.12,
      },
      {
        id: "heroic",
        name: "Героическое",
        color: "#e6b76c",
        scale: 2,
        weight: 0.03,
      },
    ],
    entry(id) {
      return BLESSINGS.find((b) => b.id === id);
    },
    factor(id, data = RUN.boonRanks?.[id] || { rank: 1, rarity: "common" }) {
      const b = this.entry(id);
      const rare =
        this.rarities.find((r) => r.id === data.rarity) || this.rarities[0];
      return (
        rare.scale *
        (1 + 0.25 * ((data.rank || 1) - 1)) *
        (b?.god === R.heroGod[RUN.heroId] ? 1.3 : 1)
      );
    },
    allowed(b) {
      if (!b) return false;
      if (
        (b.hero ||
          b.duo ||
          ["storm", "burn", "critBush", "fireDash"].includes(b.id)) &&
        RUN.blessings.includes(b.id)
      )
        return false;
      if (b.hero && b.hero !== RUN.heroId) return false;
      if (
        b.duo &&
        !b.duo.every((g) =>
          RUN.blessings.some((id) => this.entry(id)?.god === g),
        )
      )
        return false;
      return (RUN.boonRanks?.[b.id]?.rank || 0) < 3;
    },
    roll() {
      const n = Math.random();
      let total = 0;
      for (const r of this.rarities) {
        total += r.weight;
        if (n < total) return r.id;
      }
      return "common";
    },
    offers(heroic = false) {
      let pool = BLESSINGS.filter(
        (b) =>
          this.allowed(b) && (!b.hero || heroic || META.buildings.ossuary >= 1),
      );
      const count = META.buildings.ossuary >= 1 ? 4 : 3;
      const out = [];
      if (heroic) {
        const h = pool.find(
          (b) => b.hero === RUN.heroId && !RUN.blessings.includes(b.id),
        );
        if (h) {
          out.push({ id: h.id, rarity: "heroic" });
          pool = pool.filter((b) => b !== h);
        }
      }
      while (out.length < count && pool.length) {
        const weighted = pool.flatMap((b) =>
          Array(
            b.god === META.keepsake ? 2 + (META.favor[b.god] || 0) : 1,
          ).fill(b),
        );
        const b = weighted[Math.floor(Math.random() * weighted.length)];
        pool = pool.filter((x) => x !== b);
        let rarity = b.hero ? "heroic" : this.roll();
        const previous = RUN.boonRanks?.[b.id]?.rarity;
        if (
          previous &&
          this.rarities.findIndex((r) => r.id === previous) >
            this.rarities.findIndex((r) => r.id === rarity)
        )
          rarity = previous;
        out.push({ id: b.id, rarity });
      }
      return out;
    },
    take(scene, offer) {
      const b = this.entry(offer.id);
      if (!b || !this.allowed(b)) return false;
      RUN.boonRanks = RUN.boonRanks || {};
      if (b.slot) {
        RUN.blessings = RUN.blessings.filter((id) => {
          const x = this.entry(id);
          const keep = id === b.id || x?.slot !== b.slot;
          if (!keep) delete RUN.boonRanks[id];
          return keep;
        });
      }
      if (!RUN.blessings.includes(b.id)) RUN.blessings.push(b.id);
      const old = RUN.boonRanks[b.id];
      RUN.boonRanks[b.id] = {
        rank: (old?.rank || 0) + 1,
        rarity:
          old &&
          this.rarities.findIndex((r) => r.id === old.rarity) >
            this.rarities.findIndex((r) => r.id === offer.rarity)
            ? old.rarity
            : offer.rarity,
      };
      META.codex[b.id] = true;
      this.rebuild(scene, true);
      R.log("Дар: " + L(b.name));
      captureRunState(scene.p);
      return true;
    },
    rebuild(scene, healDelta = false) {
      const p = scene.p,
        h = HEROES[scene.heroId],
        hp = p.hp,
        oldMax = p.maxHp;
      const c = META.camps;
      Object.assign(p, {
        maxHp:
          120 +
          (RUN.hpBonus || 0) +
          (c.alchemists >= 1 ? 10 : 0) +
          (c.alchemists >= 4 ? 20 : 0),
        damage: Math.round(
          h.damage *
            (1 + (c.hunters >= 1 ? 0.05 : 0) + (c.hunters >= 4 ? 0.05 : 0)),
        ),
        range: h.range,
        atkCd: h.atkCd,
        comboBonus: 0,
        killHeal: 0,
        energyMult: 1,
        lifesteal: 0,
        armor: 0,
        hitShield: 0,
        dashShield: 0,
        dashCdBase: 0.8,
        fireDash: false,
        burn: false,
        storm: false,
        bushCrit: false,
        skillMult: c.hunters >= 2 ? 1.1 : 1,
        healMult: c.alchemists >= 2 ? 1.15 : 1,
        mod: {},
      });
      for (const id of RUN.blessings) {
        const b = this.entry(id);
        if (b) b.apply(p);
      }
      for (const id of RUN.items) {
        const it = SHOP.find((it) => it.id === id);
        if (it) it.apply(p);
      }
      if (META.war.focus === "top") p.damage *= 1.08;
      if (META.war.focus === "bot") p.dashCdBase *= 0.9;
      p.maxHp += META.cult.structures.kitchen * 5;
      p.armor = Math.min(0.65, p.armor + META.cult.structures.chapel * 0.02);
      if (META.trials.includes("lasting")) p.healMult *= 0.7;
      p.hp = clamp(
        hp + (healDelta ? Math.max(0, p.maxHp - oldMax) : 0),
        1,
        p.maxHp,
      );
    },
  };
  R.Boons.describe = function (id, data) {
    const s = this.factor(id, data),
      n = (v) => Math.round(v * 10) / 10,
      p = (v) => n(v * 100) + "%";
    const text = {
      edge: "Завершение комбо: +" + p(0.6 * s) + " урона.",
      p_chain:
        "Молния в соседнюю цель: " + n(16 * s) + " урона. Интервал 0.55 с.",
      p_skill: "Атакующий навык: +" + p(0.25 * s) + " урона.",
      p_crit: "Дополнительный шанс крита: " + p(0.08 * s) + ".",
      p_blast: "Молния по горящим и отравленным: +" + p(0.35 * s) + " урона.",
      coolEnergy: "Энергия от попаданий: +" + p(0.5 * s) + ".",
      v_poison: "Яд: " + n(3 * s) + " урона/с за стак. До пяти стаков на 4 с.",
      v_dot: "Яд и кровотечение: +" + p(0.4 * s) + " урона.",
      v_summon: "Малый дух наносит " + n(12 * s) + " урона раз в 2 с.",
      v_plague:
        "Яд убитого переходит к соседу: " +
        Math.min(5, 2 + Math.floor(2 * s)) +
        " стака.",
      bloodKill:
        "Убийство восстанавливает " +
        n(6 * s) +
        " HP до модификаторов лечения.",
      m_attack: "Атаки возвращают " + p(0.06 * s) + " урона как здоровье.",
      m_execute: "По целям ниже 30% здоровья: +" + p(0.3 * s) + " урона.",
      m_bleed:
        "Завершение комбо вызывает кровотечение: " +
        n(7 * s) +
        " урона/с на 3 с.",
      m_hunger: "Ниже половины здоровья: +" + p(0.2 * s) + " урона.",
      reach: "Дальность базовой атаки: +" + n(0.8 * s) + " клетки.",
      s_attack: "Базовые атаки на " + p(0.15 * s) + " чаще.",
      s_haste:
        "Перезарядки навыков короче на " + p(1 - 1 / (1 + 0.12 * s)) + ".",
      s_multishot:
        "Два боковых снаряда, каждый наносит " +
        p(0.35 * s) +
        " урона основного.",
      s_dash: "Перезарядка рывка короче на " + p(1 - 1 / (1 + 0.2 * s)) + ".",
      shieldDash: "Рывок даёт щит " + n(25 * s) + ".",
      vital: "Максимальное здоровье: +" + n(35 * s) + " HP.",
      l_attack: "Попадание даёт " + n(8 * s) + " щита не чаще раза в секунду.",
      l_block: "Снижение входящего урона: +" + p(0.1 * s) + ".",
      l_recovery: "Эффективность лечения: +" + p(0.25 * s) + ".",
      l_thorns:
        "Получив урон, герой отражает " +
        n(12 * s) +
        " урона ближайшему врагу.",
    };
    return text[id] || L(this.entry(id)?.desc);
  };
  function boon(id, god, name, desc, apply, extra = {}) {
    return {
      id,
      god,
      name: { ru: name, en: name },
      desc: { ru: desc, en: desc },
      apply: (p) => {
        p.mod = p.mod || {};
        apply(p, R.Boons.factor(id));
      },
      ...extra,
    };
  }
  const defs = [
    boon(
      "edge",
      "perun",
      "Острый край",
      "Завершение комбо наносит на 60% больше урона",
      (p, s) => (p.comboBonus = 0.6 * s),
    ),
    boon(
      "storm",
      "perun",
      "Громовой след",
      "Попадания по горящим возвращают энергию",
      (p) => (p.storm = true),
    ),
    boon(
      "p_chain",
      "perun",
      "Громовая цепь",
      "Атака проводит молнию в соседнюю цель: 16 урона",
      (p, s) => (p.mod.chain = 16 * s),
    ),
    boon(
      "p_skill",
      "perun",
      "Рука громовержца",
      "Атакующий навык наносит на 25% больше урона",
      (p, s) => (p.skillMult *= 1 + 0.25 * s),
    ),
    boon(
      "p_crit",
      "perun",
      "Знак приговора",
      "Дополнительный шанс критического удара 8%",
      (p, s) => (p.mod.crit = 0.08 * s),
    ),
    boon(
      "p_blast",
      "perun",
      "Громовой узел",
      "Молния наносит ещё 35% урона горящим и отравленным",
      (p, s) => (p.mod.conduct = 0.35 * s),
    ),
    boon(
      "coolEnergy",
      "veles",
      "Жажда боя",
      "На 50% больше энергии от попаданий",
      (p, s) => (p.energyMult = 1 + 0.5 * s),
    ),
    boon(
      "burn",
      "veles",
      "Пепельное клеймо",
      "Попадания поджигают врага на 3 секунды",
      (p) => (p.burn = true),
    ),
    boon(
      "v_poison",
      "veles",
      "Змеиное слово",
      "Атаки накладывают яд, до 5 стаков",
      (p, s) => (p.mod.poison = 3 * s),
      { slot: "attack" },
    ),
    boon(
      "v_dot",
      "veles",
      "Медленная гибель",
      "Яд и кровотечение наносят на 40% больше урона",
      (p, s) => (p.mod.dot = 1 + 0.4 * s),
    ),
    boon(
      "v_summon",
      "veles",
      "Лесной спутник",
      "Малый дух атакует ближайшего врага раз в 2 секунды",
      (p, s) => (p.mod.spirit = 12 * s),
    ),
    boon(
      "v_plague",
      "veles",
      "Последний выдох",
      "Яд убитого врага переходит на соседнего",
      (p, s) => (p.mod.plague = 2 * s),
    ),
    boon(
      "bloodKill",
      "morana",
      "Кровь за кровь",
      "Убийство восстанавливает 6 здоровья",
      (p, s) => (p.killHeal = 6 * s),
    ),
    boon(
      "critBush",
      "morana",
      "Охотник из тени",
      "Первый удар из укрытия наносит двойной урон",
      (p) => (p.bushCrit = true),
    ),
    boon(
      "m_attack",
      "morana",
      "Алый обет",
      "Атаки возвращают 6% нанесённого урона как здоровье",
      (p, s) => (p.lifesteal += 0.06 * s),
      { slot: "attack" },
    ),
    boon(
      "m_execute",
      "morana",
      "Неизбежность",
      "На 30% больше урона целям ниже 30% здоровья",
      (p, s) => (p.mod.execute = 0.3 * s),
    ),
    boon(
      "m_bleed",
      "morana",
      "Открытая рана",
      "Завершение комбо вызывает кровотечение",
      (p, s) => (p.mod.bleed = 7 * s),
    ),
    boon(
      "m_hunger",
      "morana",
      "На краю",
      "Ниже половины здоровья урон возрастает на 20%",
      (p, s) => (p.mod.desperate = 0.2 * s),
    ),
    boon(
      "fireDash",
      "stribog",
      "Огненный шаг",
      "После рывка остаётся огонь",
      (p) => (p.fireDash = true),
    ),
    boon(
      "reach",
      "stribog",
      "Длинная рука",
      "Дальность базовой атаки увеличена на 0.8",
      (p, s) => (p.range += 0.8 * s),
    ),
    boon(
      "s_attack",
      "stribog",
      "Быстрее ветра",
      "Базовая атака на 15% быстрее",
      (p, s) => (p.atkCd *= 1 / (1 + 0.15 * s)),
      { slot: "attack" },
    ),
    boon(
      "s_haste",
      "stribog",
      "Попутный поток",
      "Перезарядка навыков на 12% короче",
      (p, s) => (p.mod.cooldown = 1 / (1 + 0.12 * s)),
    ),
    boon(
      "s_multishot",
      "stribog",
      "Расщепление",
      "Снаряды героя разделяются на два слабых боковых",
      (p, s) => (p.mod.multishot = 0.35 * s),
    ),
    boon(
      "s_dash",
      "stribog",
      "Сквозняк",
      "Рывок на 20% чаще",
      (p, s) => (p.dashCdBase *= 1 / (1 + 0.2 * s)),
    ),
    boon(
      "shieldDash",
      "lada",
      "Стальной рывок",
      "Рывок даёт щит на 25 здоровья",
      (p, s) => (p.dashShield = 25 * s),
    ),
    boon(
      "vital",
      "lada",
      "Живая сталь",
      "Максимум здоровья увеличен на 35",
      (p, s) => (p.maxHp += 35 * s),
    ),
    boon(
      "l_attack",
      "lada",
      "Хранитель клятвы",
      "Попадание даёт щит 8, не чаще раза в секунду",
      (p, s) => (p.mod.hitWard = 8 * s),
      { slot: "attack" },
    ),
    boon(
      "l_block",
      "lada",
      "Нерушимый круг",
      "Входящий урон ниже на 10%",
      (p, s) => (p.armor += 0.1 * s),
    ),
    boon(
      "l_recovery",
      "lada",
      "Руки целительницы",
      "Лечение эффективнее на 25%",
      (p, s) => (p.healMult *= 1 + 0.25 * s),
    ),
    boon(
      "l_thorns",
      "lada",
      "Терновый венец",
      "Получив урон, герой отражает 12 урона ближайшему врагу",
      (p, s) => (p.mod.thorns = 12 * s),
    ),
    ...Object.keys(HEROES).map((id) =>
      boon(
        "hero_" + id,
        R.heroGod[id],
        {
          warrior: "Двойная дуга",
          assassin: "Теневой след",
          archer: "Лук бури",
          support: "Живой бастион",
          mage: "Костяная орбита",
        }[id],
        {
          warrior: "ПКМ выпускает вторую ударную волну",
          assassin: "ПКМ наносит ещё три завершающих пореза",
          archer: "Все стрелы пробивают врагов",
          support: "Щит после Q испускает три лечащие волны",
          mage: "Усиленные костяные снаряды взрываются при попадании",
        }[id],
        (p) => (p.mod.heroic = id),
        { hero: id },
      ),
    ),
    boon(
      "duo_storm",
      "perun",
      "Грозовая зараза",
      "Молния по отравленной цели на 75% сильнее",
      (p) => (p.mod.duoStorm = true),
      { duo: ["perun", "veles"] },
    ),
    boon(
      "duo_blood",
      "morana",
      "Кровь и сталь",
      "Убийство даёт дополнительно щит 10",
      (p) => (p.mod.duoBlood = true),
      { duo: ["morana", "lada"] },
    ),
    boon(
      "duo_blizzard",
      "stribog",
      "Бегущая гроза",
      "Рывок бьёт молнией ближайшего врага",
      (p) => (p.mod.duoDash = true),
      { duo: ["stribog", "perun"] },
    ),
    boon(
      "duo_decay",
      "veles",
      "Пир ворон",
      "Гибель отравленного врага вызывает взрыв",
      (p) => (p.mod.duoDecay = true),
      { duo: ["veles", "morana"] },
    ),
    boon(
      "duo_halo",
      "lada",
      "Неприкосновенный путь",
      "Неуязвимость рывка длиннее на 0.15 секунды",
      (p) => (p.mod.duoHalo = true),
      { duo: ["lada", "stribog"] },
    ),
  ];
  BLESSINGS.splice(0, BLESSINGS.length, ...defs);
  const runReset = RUN.reset;
  RUN.reset = function (hero) {
    runReset(hero);
    RUN.boonRanks = {};
    RUN.rerolls =
      2 + META.cult.structures.chapel + Math.max(0, META.buildings.ossuary - 1);
    RUN._settled = false;
    RUN.rewardRooms = {};
    RUN.startHeat = R.heat();
    const startPool = BLESSINGS.filter((b) => !b.hero && !b.duo);
    RUN.blessings =
      META.camps.priests >= 3
        ? [startPool[Math.floor(Math.random() * startPool.length)].id]
        : [];
    for (const id of RUN.blessings)
      RUN.boonRanks[id] = { rank: 1, rarity: "common" };
  };
  R.Sound = {
    cache: new Map(),
    last: 0,
    async file(group, name, volume = 0.5) {
      if (!AudioBus.init()) return;
      const key = group + "/" + name;
      try {
        let b = this.cache.get(key);
        if (!b) {
          const r = await fetch("assets/rework/audio/" + key + ".ogg");
          if (!r.ok) return;
          b = await AudioBus.ctx.decodeAudioData(await r.arrayBuffer());
          this.cache.set(key, b);
        }
        const s = AudioBus.ctx.createBufferSource(),
          g = AudioBus.ctx.createGain();
        s.buffer = b;
        g.gain.value = volume;
        s.connect(g);
        g.connect(AudioBus.sfx);
        s.onended = () => {
          s.disconnect();
          g.disconnect();
        };
        s.start();
      } catch (e) {}
    },
    say(text, hero = "warrior") {
      R.UI?.subtitle(text);
      if (SETTINGS.voice === false || !window.speechSynthesis) return;
      const voices = speechSynthesis.getVoices(),
        voice = voices.find((v) => v.lang?.startsWith("ru"));
      if (!voice) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = "ru-RU";
      u.rate = 0.92;
      u.pitch = hero === "assassin" ? 1.1 : hero === "support" ? 0.65 : 0.85;
      u.volume = (SETTINGS.volM ?? 1) * (SETTINGS.volS ?? 1) * 0.6;
      speechSynthesis.speak(u);
    },
  };
  window.BUILD_VERSION = R.version;
  window.BUILD_DATE = "2026-10-28";
})();
